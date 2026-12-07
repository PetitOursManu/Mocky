import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import express from 'express'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { cleanFilename, cleanUrl, DestinationStore, destinationsRouter, MAX_DESTINATIONS, nthName } from './destinations.js'
import { SEND_FAILURES } from '../src/lib/destinations.ts'

/** A folder (WebDAV) and a webhook on loopback, behind a router whose guard is open — except under /guarded. */
const other = { files: new Map(), hooks: [], server: null, base: '' }
const AUTH = `Basic ${Buffer.from('me:app-pass').toString('base64')}`

let dir, server, base, store
const asUser = (req, _res, next) => {
  req.user = { id: String(req.headers['x-user'] || 'u1') }
  next()
}

beforeAll(async () => {
  other.server = http.createServer((req, res) => {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => {
      const body = Buffer.concat(chunks)
      const p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
      if (p === '/hook') {
        other.hooks.push({ auth: req.headers.authorization, type: req.headers['content-type'], body: body.toString('latin1') })
        return res.writeHead(200).end('secret answer')
      }
      if (p === '/moved') return res.writeHead(302, { location: 'http://169.254.169.254/' }).end()
      if (!p.startsWith('/dav/')) return res.writeHead(404).end()
      if (req.headers.authorization !== AUTH) return res.writeHead(401).end()
      if (req.method === 'PROPFIND') return res.writeHead(207).end('<xml/>')
      if (req.method === 'HEAD') return res.writeHead(other.files.has(p) ? 200 : 404).end()
      if (req.method === 'PUT') {
        other.files.set(p, body)
        return res.writeHead(201).end()
      }
      res.writeHead(405).end()
    })
  })
  await new Promise((r) => other.server.listen(0, '127.0.0.1', r))
  other.base = `http://127.0.0.1:${other.server.address().port}`
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mocky-dest-'))
  store = new DestinationStore(dir)
  const app = express()
  app.use('/api', express.json())
  app.use('/api/d', destinationsRouter({ store, requireUser: asUser, assertTarget: async () => {} }))
  app.use('/api/guarded', destinationsRouter({ store: new DestinationStore(path.join(dir, 'g')), requireUser: asUser }))
  await new Promise((r) => {
    server = app.listen(0, '127.0.0.1', r)
  })
  base = `http://127.0.0.1:${server.address().port}/api`
})
afterAll(() => {
  server.close()
  other.server.close()
  fs.rmSync(dir, { recursive: true, force: true })
})
beforeEach(() => {
  other.files.clear()
  other.hooks.length = 0
  for (const u of ['u1', 'u2']) store.forget(u)
})

const post = async (url, body, headers = {}) => {
  const res = await fetch(base + url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })
  return { status: res.status, json: await res.json() }
}
const addFolder = (over = {}) => post('/d', { kind: 'webdav', name: 'Cloud', url: `${other.base}/dav/Mocky`, user: 'me', secret: 'app-pass', ...over })
const addHook = (over = {}) => post('/d', { kind: 'webhook', name: 'n8n', url: `${other.base}/hook`, secret: 'tok', ...over })
const send = async (id, filename, body = 'bytes', q = '') => {
  const res = await fetch(`${base}/d/${id}/send?filename=${encodeURIComponent(filename)}&type=application/pdf${q}`, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body })
  return { status: res.status, json: await res.json() }
}

describe('connecting an application', () => {
  it('looks at a folder before keeping it, and says why not', async () => {
    expect((await addFolder()).json.destinations).toMatchObject([{ kind: 'webdav', name: 'Cloud' }])
    expect((await addFolder({ secret: 'wrong' })).json.code).toBe('refused')
    expect((await addFolder({ url: `${other.base}/nowhere` })).json.code).toBe('not-found')
  })
  it('never sends a password back, and keeps it out of every other account', async () => {
    const { json } = await addFolder()
    expect(JSON.stringify(json)).not.toContain('app-pass')
    const theirs = await (await fetch(`${base}/d`, { headers: { 'x-user': 'u2' } })).json()
    expect(theirs.destinations).toEqual([])
    const res = await fetch(`${base}/d/${json.id}/send?filename=x`, { method: 'POST', headers: { 'x-user': 'u2', 'content-type': 'application/octet-stream' }, body: 'x' })
    expect(res.status).toBe(404)
  })
  it('does not call a webhook to add it: calling it is using it', async () => {
    expect((await addHook()).status).toBe(200)
    expect(other.hooks).toEqual([])
  })
  it('refuses an address inside, on the way in (SSRF)', async () => {
    for (const kind of ['webdav', 'webhook']) {
      expect((await post('/guarded', { kind, url: `${other.base}/dav/`, user: 'me', secret: 'app-pass' })).json.code).toBe('not-allowed')
    }
  })
  it('holds a bounded list', async () => {
    for (let i = 0; i < MAX_DESTINATIONS; i++) await addHook()
    expect((await addHook()).json.code).toBe('full')
  })
})

describe('sending a file', () => {
  it('puts it in the folder, and never over one that is there', async () => {
    const { id } = (await addFolder()).json
    expect((await send(id, 'Menu d’été.pdf', 'one')).json).toEqual({ ok: true, filename: 'Menu d’été.pdf' })
    expect((await send(id, 'Menu d’été.pdf', 'two')).json.filename).toBe('Menu d’été (2).pdf')
    expect(String(other.files.get('/dav/Mocky/Menu d’été.pdf'))).toBe('one')
    expect(String(other.files.get('/dav/Mocky/Menu d’été (2).pdf'))).toBe('two')
  })
  it('cannot be named out of its folder', async () => {
    const { id } = (await addFolder()).json
    await send(id, '../../etc/passwd')
    expect([...other.files.keys()].every((k) => k.startsWith('/dav/Mocky/') && !k.includes('..'))).toBe(true)
  })
  it('posts it to the webhook as a form, with what it is', async () => {
    const { id } = (await addHook()).json
    expect((await send(id, 'a.pdf', 'PDFBYTES', '&title=Flyer&project=Fest')).status).toBe(200)
    const [hook] = other.hooks
    expect(hook.auth).toBe('Bearer tok')
    expect(hook.type).toMatch(/^multipart\/form-data/)
    for (const part of ['name="file"; filename="a.pdf"', 'PDFBYTES', 'Flyer', 'Fest']) expect(hook.body).toContain(part)
  })
  it('follows no redirect, and repeats nothing the other side said', async () => {
    const { id } = (await addHook({ url: `${other.base}/moved` })).json
    const out = await send(id, 'a.pdf')
    expect(out).toMatchObject({ status: 502, json: { code: 'redirect' } })
  })
  it('refuses an empty body', async () => {
    const { id } = (await addHook()).json
    expect((await send(id, 'a.pdf', '')).status).toBe(400)
  })
})

describe('the pure parts', () => {
  it('cleanUrl', () => {
    expect(cleanUrl('https://c.test/dav/Mocky', 'webdav')).toBe('https://c.test/dav/Mocky/')
    expect(cleanUrl('https://u:p@c.test/', 'webdav')).toBeNull()
    expect(cleanUrl('file:///etc', 'webhook')).toBeNull()
    expect(cleanUrl('https://h.test/x?token=1', 'webhook')).toBe('https://h.test/x?token=1')
  })
  it('cleanFilename and nthName', () => {
    expect(cleanFilename('a/b\\c:d.pdf')).toBe('a b c d.pdf')
    expect(cleanFilename('..')).toBe('export')
    expect(nthName('a.tar.gz', 2)).toBe('a.tar (2).gz')
    expect(nthName('noext', 3)).toBe('noext (3)')
  })
  it('the interface has a sentence for every failure the routes answer', () => {
    const src = fs.readFileSync(new URL('./destinations.js', import.meta.url), 'utf8')
    const said = [...src.matchAll(/return '([a-z-]+)'/g)].map((m) => m[1])
    for (const code of said.filter((c) => /^(refused|not-found|too-large|redirect|failed)$/.test(c))) expect(SEND_FAILURES).toContain(code)
  })
})
