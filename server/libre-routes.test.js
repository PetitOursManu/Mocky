import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import net from 'node:net'
import { fileURLToPath } from 'node:url'
import { stopProcess, removeDir } from '../tests/support/stop.js'

/**
 * Libre access end to end (server/libre.js, ADR 002 §3): a real server, an
 * administrator and a second account. The list starts closed — the
 * administrator included — opens per account, and the audit records how many,
 * never who.
 */

const here = path.dirname(fileURLToPath(import.meta.url))
let proc, base, dataDir

async function freePort() {
  return new Promise((resolve) => {
    const srv = net.createServer()
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address()
      srv.close(() => resolve(port))
    })
  })
}

function client() {
  let cookie = ''
  return async function call(method, url, body) {
    const res = await fetch(base + url, {
      method,
      headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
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
const other = client()
let adminId, otherId

beforeAll(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mocky-libre-routes-'))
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
  const first = await admin('POST', '/api/register', { username: 'owner', password: 'correct-horse-battery' })
  expect(first.status).toBe(200)
  adminId = first.json.user.id
  expect((await admin('PUT', '/api/admin/config', { allowRegistration: true })).status).toBe(200)
  const second = await other('POST', '/api/register', { username: 'stranger', password: 'another-long-password' })
  expect(second.status).toBe(200)
  otherId = second.json.user.id
}, 30_000)

afterAll(async () => {
  await stopProcess(proc)
  try {
    removeDir(dataDir)
  } catch {
    /* best effort */
  }
})

describe('Libre access', () => {
  it('is closed to everyone at first, the administrator included', async () => {
    expect((await admin('GET', '/api/me')).json.user.libre).toBe(false)
    expect((await other('GET', '/api/me')).json.user.libre).toBe(false)
    expect((await admin('GET', '/api/admin/config')).json.libre).toEqual({ access: { mode: 'allowlist', userIds: [] } })
  })

  it('opens for the accounts the administrator names, and only them', async () => {
    const saved = await admin('PUT', '/api/admin/config', { libre: { access: { mode: 'allowlist', userIds: [adminId] } } })
    expect(saved.json.libre.access).toEqual({ mode: 'allowlist', userIds: [adminId] })
    expect((await admin('GET', '/api/me')).json.user.libre).toBe(true)
    expect((await other('GET', '/api/me')).json.user.libre).toBe(false)
  })

  it('records how many accounts, never which', async () => {
    const log = await admin('GET', '/api/admin/dashboard/audit?group=config')
    const entry = log.json.entries.find((e) => e.action === 'config.libre')
    expect(entry?.detail).toEqual({ mode: 'allowlist', accounts: 1 })
    // The actor is the administrator; the list itself is not in the record.
    expect(JSON.stringify(entry.detail)).not.toContain(adminId)
  })

  it('leaves the list alone on a malformed scope, and refuses a non-administrator', async () => {
    await admin('PUT', '/api/admin/config', { libre: { access: { mode: 'open-sesame' } } })
    expect((await admin('GET', '/api/admin/config')).json.libre.access.userIds).toEqual([adminId])
    expect((await other('PUT', '/api/admin/config', { libre: { access: { mode: 'all' } } })).status).toBe(403)
    expect((await other('GET', '/api/me')).json.user.libre).toBe(false)
  })

  it('opens to every account with "all"', async () => {
    await admin('PUT', '/api/admin/config', { libre: { access: { mode: 'all', userIds: [] } } })
    expect((await other('GET', '/api/me')).json.user.libre).toBe(true)
    expect(otherId).toBeTruthy()
  })
})

describe('native capture (phase 4)', () => {
  const screen = { code: 'export default function App(){ return <div>x</div> }', caps: ['icons', 'libre'], w: 1440, h: 900 }

  it('is refused to an account off the list, and for a screen that is not Libre', async () => {
    await admin('PUT', '/api/admin/config', { libre: { access: { mode: 'allowlist', userIds: [adminId] } } })
    expect((await other('POST', '/api/capture/native', screen)).status).toBe(403)
    expect((await admin('POST', '/api/capture/native', { ...screen, caps: ['icons'] })).status).toBe(400)
    expect((await admin('POST', '/api/capture/native', { ...screen, w: 50 })).status).toBe(400)
  })

  it('says there is no runner rather than failing, so the browser falls back', async () => {
    // No MOCKY_ORIGIN here: the runner is unavailable, which is an answer.
    const r = await admin('POST', '/api/capture/native', screen)
    expect(r.status).toBe(503)
    expect(r.json.reason).toBe('no-origin')
  })
})
