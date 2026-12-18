import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import net from 'node:net'
import { fileURLToPath } from 'node:url'
import { stopProcess, removeDir } from '../tests/support/stop.js'

/**
 * The free plan, end to end: a real server, real accounts, and two fake model
 * providers on loopback — one standing for the PAID model, one for the free one.
 *
 * What a unit test of `textTargetFor` cannot prove is that EVERY path a free
 * account's call takes ends at the free provider, and that the paid one hears
 * nothing from it — not even when the free model is left unconfigured. Counting
 * the requests each fake received is that proof.
 */

const here = path.dirname(fileURLToPath(import.meta.url))
let proc, base, dataDir
const fakes = {}

async function freePort() {
  return new Promise((resolve) => {
    const srv = net.createServer()
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address()
      srv.close(() => resolve(port))
    })
  })
}

/**
 * An OpenAI-compatible provider that answers with its own name and counts its
 * calls. With `state.cost` set it also says what the call cost, the way
 * OpenRouter does (`usage.cost`) — which is what the spending ledger believes.
 */
function fakeProvider(name) {
  const state = { name, calls: 0, cost: null, server: null, url: '' }
  state.server = http.createServer((req, res) => {
    let body = ''
    req.on('data', (c) => (body += c))
    req.on('end', () => {
      state.calls++
      res.setHeader('content-type', 'application/json')
      res.end(
        JSON.stringify({
          choices: [{ message: { role: 'assistant', content: `answer from ${name}` }, finish_reason: 'stop' }],
          ...(state.cost == null ? {} : { usage: { prompt_tokens: 10, completion_tokens: 10, cost: state.cost } }),
        }),
      )
    })
  })
  return new Promise((resolve) => {
    state.server.listen(0, '127.0.0.1', () => {
      state.url = `http://127.0.0.1:${state.server.address().port}`
      resolve(state)
    })
  })
}

/** A tiny cookie jar per account: the session is all the server knows. */
function client() {
  let cookie = ''
  return async function call(method, url, body, headers = {}) {
    const res = await fetch(base + url, {
      method,
      headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const set = res.headers.get('set-cookie')
    if (set) cookie = set.split(';')[0]
    const text = await res.text()
    let json = null
    try {
      json = JSON.parse(text)
    } catch {
      /* not JSON */
    }
    return { status: res.status, json }
  }
}

const admin = client()
const newcomer = client()
let newcomerId

const chat = (who, purpose = 'generate') =>
  who('POST', '/__provider/api/chat', { model: 'whatever-the-browser-says', stream: false, messages: [{ role: 'user', content: 'hi' }] }, { 'x-mocky-purpose': purpose })

beforeAll(async () => {
  fakes.paid = await fakeProvider('paid')
  fakes.free = await fakeProvider('free')
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mocky-plan-routes-'))
  // Both profiles point at loopback through "Compatible OpenAI": an admin
  // endpoint is trusted past the SSRF guard, which is what lets a test stand in
  // for a real provider.
  const profile = (url, model) => ({ provider: 'openai-compatible', 'openai-compatible': { baseUrl: url, model, apiKey: '' } })
  fs.writeFileSync(
    path.join(dataDir, 'text-config.json'),
    JSON.stringify({ generation: profile(fakes.paid.url, 'paid-model'), free: profile(fakes.free.url, 'free-model:free') }),
  )

  const port = await freePort()
  proc = spawn(process.execPath, [path.join(here, 'index.js')], {
    env: { ...process.env, MOCKY_DATA_DIR: dataDir, MOCKY_PORT: String(port), NODE_ENV: 'test' },
    stdio: 'ignore',
  })
  base = `http://127.0.0.1:${port}`
  const deadline = Date.now() + 15_000
  for (;;) {
    try {
      await fetch(`${base}/api/config`)
      break
    } catch {
      if (Date.now() > deadline) throw new Error('server did not start in time')
      await new Promise((r) => setTimeout(r, 100))
    }
  }

  // The first account is the administrator, and closes sign-ups behind it.
  expect((await admin('POST', '/api/register', { username: 'owner', password: 'correct-horse-battery' })).status).toBe(200)
  expect((await admin('PUT', '/api/admin/config', { allowRegistration: true })).status).toBe(200)
  const r = await newcomer('POST', '/api/register', { username: 'stranger', password: 'another-long-password' })
  expect(r.status).toBe(200)
  const list = await admin('GET', '/api/admin/users')
  newcomerId = list.json.users.find((u) => u.username === 'stranger').id
}, 30_000)

afterAll(async () => {
  await stopProcess(proc)
  for (const f of Object.values(fakes)) await new Promise((r) => f.server.close(r))
  try {
    removeDir(dataDir)
  } catch {
    /* best effort */
  }
})

describe('the free plan, through the real server', () => {
  it('a newcomer starts free; the administrator is on Plus', async () => {
    expect((await newcomer('GET', '/api/me')).json.user.plan).toBe('free')
    expect((await admin('GET', '/api/me')).json.user.plan).toBe('plus')
    const cfg = await admin('GET', '/api/admin/config')
    expect(cfg.json.freePlan).toMatchObject({ newAccounts: 'free', dailyLimit: 20, modelConfigured: true })
  })

  it('a free account reaches the free model and the paid one hears nothing', async () => {
    const before = fakes.paid.calls
    const r = await chat(newcomer)
    expect(r.status).toBe(200)
    expect(r.json.message.content).toBe('answer from free')
    expect(fakes.paid.calls).toBe(before)

    const a = await chat(admin)
    expect(a.json.message.content).toBe('answer from paid')
  })

  it('the account reads its own plan, model and day', async () => {
    const r = await newcomer('GET', '/api/account/plan')
    expect(r.json).toMatchObject({ plan: 'free', model: 'free-model:free', dailyLimit: 20 })
    expect(r.json.used).toBeGreaterThanOrEqual(1)
    // A paid account with no spending limit has nothing more to be told.
    expect((await admin('GET', '/api/account/plan')).json).toEqual({ plan: 'plus', spend: null })
  })

  it('paid generators refuse a free account with a code, and say there is no image model', async () => {
    const img = await newcomer('POST', '/api/images/generate', { prompt: 'a cat' })
    expect(img.status).toBe(403)
    expect(img.json.code).toBe('free-plan')
    expect((await newcomer('POST', '/api/videos/generate', { prompt: 'a cat' })).json.code).toBe('free-plan')
    expect((await newcomer('POST', '/api/video/variants', { imageId: 'a'.repeat(64) })).json.code).toBe('free-plan')
    expect((await newcomer('GET', '/api/images/providers')).json).toEqual({ providers: [] })
  })

  it('of the two films a model writes, a free account has Motion and not Motion Ultra', async () => {
    // The user's decision (2026-12-16). Refused at the composition, the one call that is told which film to write.
    const ultra = await newcomer('POST', '/api/video/free/compose', { brief: 'Un moulin à café', look: 'ultra' })
    expect(ultra.status).toBe(403)
    expect(ultra.json.code).toBe('free-plan')
    expect(ultra.json.error).toMatch(/Motion/)
    // Motion is not refused by the plan: whatever answers next, it is not that door.
    const motion = await newcomer('POST', '/api/video/free/compose', { brief: 'Un moulin à café', look: 'motion' })
    expect(motion.json?.code).not.toBe('free-plan')
    // A paid plan passes the same door with the drawn film.
    const paid = await admin('POST', '/api/video/free/compose', { brief: 'Un moulin à café', look: 'ultra' })
    expect(paid.json?.code).not.toBe('free-plan')
    // And the panels are told, so they do not offer a film whose only outcome is that refusal: with films
    // open to every account, the free one has them (Motion) and not the drawn one.
    expect((await admin('PUT', '/api/admin/video/config', { enabled: true, access: 'all' })).status).toBe(200)
    expect((await newcomer('GET', '/api/video/status')).json).toMatchObject({ freeScene: true, ultraFilm: false })
    expect((await admin('GET', '/api/video/status')).json).toMatchObject({ freeScene: true, ultraFilm: true })
    await admin('PUT', '/api/admin/video/config', { enabled: false })
    // Longer than the default: with films on, /status looks for a render worker, and none answers here.
  }, 30_000)

  it('the daily limit refuses the next generation with a code', async () => {
    expect((await admin('PUT', '/api/admin/config', { freePlan: { dailyLimit: 2 } })).json.freePlan.dailyLimit).toBe(2)
    // One generation was spent above; one left.
    expect((await chat(newcomer)).status).toBe(200)
    const over = await chat(newcomer)
    expect(over.status).toBe(429)
    expect(over.json.code).toBe('free-quota')
    // Every call, not only the counted ones: a planner call would spend the shared key for nothing.
    expect((await chat(newcomer, 'plan')).status).toBe(429)
    // The administrator's own calls are not on the free plan's books.
    expect((await chat(admin)).status).toBe(200)
    await admin('PUT', '/api/admin/config', { freePlan: { dailyLimit: 0 } })
    expect((await chat(newcomer)).status).toBe(200)
  })

  it('an administrator tries the free plan on their own account, and keeps Admin', async () => {
    const on = await admin('PUT', '/api/admin/test-plan', { plan: 'free' })
    expect(on.status).toBe(200)
    expect(on.json.user.plan).toBe('free')
    expect((await admin('GET', '/api/me')).json.user.plan).toBe('free')
    expect((await admin('GET', '/api/admin/config')).json.testPlan).toBe('free')
    // The conditions of a free account: its model, its closed generators, its card.
    const before = fakes.paid.calls
    expect((await chat(admin)).json.message.content).toBe('answer from free')
    expect(fakes.paid.calls).toBe(before)
    expect((await admin('POST', '/api/images/generate', { prompt: 'a cat' })).json.code).toBe('free-plan')
    expect((await admin('GET', '/api/account/plan')).json).toMatchObject({ plan: 'free', model: 'free-model:free' })
    // Still an administrator: Admin answers, and the switch is in the log.
    expect((await admin('GET', '/api/admin/users')).status).toBe(200)
    const log = await admin('GET', '/api/admin/dashboard/audit?group=account')
    expect(log.json.entries.find((e) => e.action === 'account.testPlan')?.detail).toEqual({ plan: 'free' })

    // Standard is a plan to try too: a paid one, so the paid model answers.
    expect((await admin('PUT', '/api/admin/test-plan', { plan: 'standard' })).json.user.plan).toBe('standard')
    expect((await chat(admin)).json.message.content).toBe('answer from paid')
    // Plus is the administrator's own plan: asking for it switches the test off.
    expect((await admin('PUT', '/api/admin/test-plan', { plan: 'plus' })).json.user.plan).toBe('plus')
    expect(JSON.parse(fs.readFileSync(path.join(dataDir, 'users.json'), 'utf8')).find((u) => u.username === 'owner')).not.toHaveProperty('testPlan')
    expect((await admin('PUT', '/api/admin/test-plan', { plan: 'gold' })).status).toBe(400)
    // Someone who is not an administrator has no such switch.
    expect((await newcomer('PUT', '/api/admin/test-plan', { plan: 'standard' })).status).toBe(403)
  })

  it('moving an account between plans is now in the audit log', async () => {
    await admin('PUT', `/api/admin/users/${newcomerId}/plan`, { plan: 'free' })
    const log = await admin('GET', '/api/admin/dashboard/audit?group=user')
    expect(log.json.entries.some((e) => e.action === 'user.plan')).toBe(true)
  })

  // The failure the free plan exists to rule out: an empty free profile must not
  // quietly become the paid one.
  it('with the free model unconfigured, a free account still never reaches the paid one', async () => {
    expect((await admin('PUT', '/api/admin/text/config', { free: { provider: '' } })).status).toBe(200)
    const before = fakes.paid.calls
    const r = await chat(newcomer)
    // No instance model for it: the proxy wants the browser's own provider.
    expect(r.status).toBe(400)
    expect(fakes.paid.calls).toBe(before)
    expect((await newcomer('GET', '/api/config')).json.textProvider).toMatchObject({ configured: false, plan: 'free' })
  })

  it('an administrator moves an account between the three plans; never themselves off Plus', async () => {
    const stored = () => JSON.parse(fs.readFileSync(path.join(dataDir, 'users.json'), 'utf8')).find((u) => u.id === newcomerId)
    expect((await admin('PUT', `/api/admin/users/${newcomerId}/plan`, { plan: 'standard' })).json.user.plan).toBe('standard')
    expect(stored().plan).toBe('standard')
    expect((await chat(newcomer)).json.message.content).toBe('answer from paid')
    // Plus is the absence of the field — what every account had before plans.
    expect((await admin('PUT', `/api/admin/users/${newcomerId}/plan`, { plan: 'plus' })).json.user.plan).toBe('plus')
    expect(stored()).not.toHaveProperty('plan')
    expect((await newcomer('GET', '/api/me')).json.user.plan).toBe('plus')
    expect((await admin('PUT', `/api/admin/users/${newcomerId}/plan`, { plan: 'free' })).json.user.plan).toBe('free')

    const me = (await admin('GET', '/api/admin/users')).json.users.find((u) => u.username === 'owner')
    expect((await admin('PUT', `/api/admin/users/${me.id}/plan`, { plan: 'free' })).status).toBe(400)
    expect((await admin('PUT', `/api/admin/users/${me.id}/plan`, { plan: 'standard' })).status).toBe(400)
    expect((await newcomer('PUT', `/api/admin/users/${newcomerId}/plan`, { plan: 'standard' })).status).toBe(403)
  })

  // Open sign-ups are strangers: a free account whatever the newcomers' plan says.
  it('a public sign-up is a free account even when newcomers start on a paid plan', async () => {
    await admin('PUT', '/api/admin/config', { freePlan: { newAccounts: 'plus' }, allowRegistration: true })
    const stranger = client()
    const r = await stranger('POST', '/api/register', { username: 'walk-in', password: 'long-enough-walkin' })
    expect(r.status).toBe(200)
    expect((await stranger('GET', '/api/me')).json.user.plan).toBe('free')
    // The setting still decides for an account an administrator makes.
    expect((await admin('POST', '/api/admin/users', { username: 'vouched', password: 'long-enough-vouched' })).json.user.plan).toBe('plus')
    await admin('PUT', '/api/admin/config', { freePlan: { newAccounts: 'free' } })
  })

  it('accounts an administrator creates follow the form, then the default', async () => {
    const a = await admin('POST', '/api/admin/users', { username: 'chosen', password: 'long-enough-1', plan: 'standard' })
    expect(a.json.user.plan).toBe('standard')
    expect((await admin('PUT', '/api/admin/config', { freePlan: { newAccounts: 'standard' } })).json.freePlan.newAccounts).toBe('standard')
    const b = await admin('POST', '/api/admin/users', { username: 'defaulted', password: 'long-enough-2' })
    expect(b.json.user.plan).toBe('standard')
    await admin('PUT', '/api/admin/config', { freePlan: { newAccounts: 'plus' } })
    const d = await admin('POST', '/api/admin/users', { username: 'topped', password: 'long-enough-4' })
    expect(d.json.user.plan).toBe('plus')
    await admin('PUT', '/api/admin/config', { freePlan: { newAccounts: 'free' } })
    const c = await admin('POST', '/api/admin/users', { username: 'newbie', password: 'long-enough-3' })
    expect(c.json.user.plan).toBe('free')
  })

  // The welcome a free account is owed once: what the plan is, and that its
  // model may be slow.
  it('a free account owes itself the welcome until it has read it, once per account', async () => {
    expect((await newcomer('GET', '/api/me')).json.user.freeNotice).toBe(true)
    expect((await admin('GET', '/api/me')).json.user.freeNotice).toBe(false)
    expect((await newcomer('POST', '/api/account/free-notice')).json).toEqual({ ok: true })
    expect((await newcomer('GET', '/api/me')).json.user.freeNotice).toBe(false)
    // Moved to a paid plan and back: it has been said, and is not said again.
    await admin('PUT', `/api/admin/users/${newcomerId}/plan`, { plan: 'plus' })
    await admin('PUT', `/api/admin/users/${newcomerId}/plan`, { plan: 'free' })
    expect((await newcomer('GET', '/api/me')).json.user.freeNotice).toBe(false)
  })
})

/**
 * Spending limits (server/plan.js): what an account may cost the instance a
 * day, a week and a month. Measured on the ledger the Spending page reads, so
 * the fake provider REPORTS a price, the way OpenRouter does.
 */
describe('spending limits, through the real server', () => {
  let memberId
  const member = client()
  const limits = (plan) => admin('PUT', '/api/admin/config', { spendLimits: plan })

  beforeAll(async () => {
    await admin('PUT', '/api/admin/text/config', { free: { provider: 'openai-compatible' } })
    const made = await admin('POST', '/api/admin/users', { username: 'member', password: 'long-enough-member', plan: 'standard' })
    memberId = made.json.user.id
    expect((await member('POST', '/api/login', { username: 'member', password: 'long-enough-member' })).status).toBe(200)
    fakes.paid.cost = 0.4
  })
  afterAll(() => {
    fakes.paid.cost = null
  })

  it('nothing is limited until an administrator says so', async () => {
    const cfg = await admin('GET', '/api/admin/config')
    expect(cfg.json.spendLimits.standard).toEqual({ day: 0, week: 0, month: 0 })
    expect((await chat(member)).status).toBe(200) // 0.40 $
    expect((await member('GET', '/api/account/plan')).json).toEqual({ plan: 'standard', spend: null })
  })

  it('a plan’s daily limit closes the instance’s model once it is reached, with a code', async () => {
    const saved = await limits({ standard: { day: 1, month: 100 } })
    expect(saved.json.spendLimits.standard).toEqual({ day: 1, week: 0, month: 100 })
    expect((await chat(member)).status).toBe(200) // 0.80 $
    expect((await chat(member)).status).toBe(200) // 1.20 $ — the call that crosses it still answers
    const calls = fakes.paid.calls
    const over = await chat(member)
    expect(over.status).toBe(429)
    expect(over.json).toMatchObject({ code: 'spend-limit', period: 'day', limit: 1 })
    expect(over.json.error).toMatch(/1 \$ par jour/)
    // Refused at the door: the provider heard nothing, so nothing was spent.
    expect(fakes.paid.calls).toBe(calls)
    // Every call, a planner's too — and every paid generator with it.
    expect((await chat(member, 'plan')).status).toBe(429)
    expect((await member('POST', '/api/images/generate', { prompt: 'a cat' })).json.code).toBe('spend-limit')
    expect((await member('POST', '/api/muse/quality', { code: 'x' })).json.code).toBe('spend-limit')
  })

  it('the account reads its own limits, and only the periods that have one', async () => {
    const view = (await member('GET', '/api/account/plan')).json
    expect(view.plan).toBe('standard')
    expect(Object.keys(view.spend).sort()).toEqual(['day', 'month'])
    expect(view.spend.day).toEqual({ limit: 1, spent: 1.2 })
    expect(view.spend.month.limit).toBe(100)
  })

  it('another plan is another limit: Plus is not held to Standard’s', async () => {
    expect((await chat(admin)).status).toBe(200)
    await admin('PUT', `/api/admin/users/${memberId}/plan`, { plan: 'plus' })
    expect((await chat(member)).status).toBe(200) // 1.60 $, and Plus has no limit
    await admin('PUT', `/api/admin/users/${memberId}/plan`, { plan: 'standard' })
    expect((await chat(member)).status).toBe(429)
  })

  it('an account’s own limit wins over its plan’s, period by period', async () => {
    const raised = await admin('PUT', `/api/admin/users/${memberId}/spend-limits`, { limits: { day: 5 } })
    expect(raised.json.user.spendLimits).toEqual({ day: 5 })
    expect((await chat(member)).status).toBe(200) // 2.00 $ of 5
    expect((await admin('GET', '/api/admin/users')).json.users.find((u) => u.id === memberId).spendLimits).toEqual({ day: 5 })
    // null hands the period back to the plan, where it is over again.
    const back = await admin('PUT', `/api/admin/users/${memberId}/spend-limits`, { limits: { day: null } })
    expect(back.json.user.spendLimits).toBeNull()
    expect((await chat(member)).status).toBe(429)
    // Not an amount: refused, nothing written.
    expect((await admin('PUT', `/api/admin/users/${memberId}/spend-limits`, { limits: { day: 'lots' } })).status).toBe(400)
    expect((await member('PUT', `/api/admin/users/${memberId}/spend-limits`, { limits: { day: 99 } })).status).toBe(403)
  })

  it('a week and a month are limits too, and the refusal names the one reached', async () => {
    await limits({ standard: { day: 0, week: 2, month: 100 } })
    expect((await chat(member)).json).toMatchObject({ code: 'spend-limit', period: 'week', limit: 2 })
    await limits({ standard: { week: 0, month: 2 } })
    expect((await chat(member)).json).toMatchObject({ code: 'spend-limit', period: 'month', limit: 2 })
    await limits({ standard: { month: 0 } })
    expect((await chat(member)).status).toBe(200)
  })

  it('both changes are in the audit log, as figures and nothing else', async () => {
    const config = await admin('GET', '/api/admin/dashboard/audit?group=config')
    const line = config.json.entries.find((e) => e.action === 'config.spendLimits')
    expect(line.detail).toMatchObject({ free: '0/0/0', plus: '0/0/0' })
    const users = await admin('GET', '/api/admin/dashboard/audit?group=user')
    expect(users.json.entries.some((e) => e.action === 'user.spendLimits')).toBe(true)
  })
})
