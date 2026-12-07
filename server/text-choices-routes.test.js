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
 * Models to choose from (server/text/config.js, `choices`), end to end: a real
 * server, three fake providers on loopback — the instance's model, the one on
 * offer, the free one — and a count of what each received.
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

/** An OpenAI-compatible provider that answers with its own name and counts its calls. */
function fakeProvider(name) {
  const state = { name, calls: 0, server: null, url: '' }
  state.server = http.createServer((req, res) => {
    let body = ''
    req.on('data', (c) => (body += c))
    req.on('end', () => {
      state.calls++
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: `answer from ${name}` }, finish_reason: 'stop' }] }))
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
  fakes.offered = await fakeProvider('offered')
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mocky-text-choices-'))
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

const answer = async (who) => (await chat(who)).json?.message?.content
const offer = (access) =>
  admin('PUT', '/api/admin/text/config', {
    choices: [{ id: 'abcdef123456', label: 'Offered', provider: 'openai-compatible', baseUrl: fakes.offered.url, model: 'offered-model', access }],
  })
const pick = (who, id) => who('PUT', '/api/account/text-model', { id })
const seen = async (who) => (await who('GET', '/api/config')).json.textProvider

describe('models to choose from, through the real server', () => {
  beforeAll(async () => {
    expect((await admin('PUT', `/api/admin/users/${newcomerId}/plan`, { plan: 'standard' })).status).toBe(200)
  })

  it('is nothing to an account it is not offered to', async () => {
    expect((await offer({ mode: 'allowlist', userIds: [] })).status).toBe(200)
    expect(await seen(newcomer)).toMatchObject({ choices: [], choice: null })
    expect((await pick(newcomer, 'abcdef123456')).status).toBe(403)
    expect(await answer(newcomer)).toBe('answer from paid')
  })

  it('writes the screens of the account that picked it, and of nobody else', async () => {
    await offer({ mode: 'allowlist', userIds: [newcomerId] })
    expect((await seen(newcomer)).choices).toEqual([{ id: 'abcdef123456', label: 'Offered', model: 'offered-model', provider: 'openai-compatible' }])
    expect(await answer(newcomer)).toBe('answer from paid')
    expect((await pick(newcomer, 'abcdef123456')).status).toBe(200)
    expect(await seen(newcomer)).toMatchObject({ choice: 'abcdef123456', model: 'offered-model', instance: { model: 'paid-model' } })
    expect(await answer(newcomer)).toBe('answer from offered')
    expect(await answer(admin)).toBe('answer from paid')
  })

  it('goes back to the instance the moment the account is taken off the list, and by its own choice', async () => {
    await offer({ mode: 'allowlist', userIds: [] })
    expect(await answer(newcomer)).toBe('answer from paid')
    await offer({ mode: 'all', userIds: [] })
    expect(await answer(newcomer)).toBe('answer from offered')
    expect((await pick(newcomer, null)).status).toBe(200)
    expect(await answer(newcomer)).toBe('answer from paid')
  })

  it('never serves the free plan, whatever the list says (F1)', async () => {
    await pick(newcomer, 'abcdef123456')
    await admin('PUT', `/api/admin/users/${newcomerId}/plan`, { plan: 'free' })
    expect(await answer(newcomer)).toBe('answer from free')
    expect((await seen(newcomer)).choices).toEqual([])
    expect((await pick(newcomer, 'abcdef123456')).status).toBe(403)
    await admin('PUT', `/api/admin/users/${newcomerId}/plan`, { plan: 'standard' })
  })

  it('never hands its key or its address to an account', async () => {
    const raw = JSON.stringify((await newcomer('GET', '/api/config')).json)
    expect(raw).not.toContain(fakes.offered.url)
  })
})
