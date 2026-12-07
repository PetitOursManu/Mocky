/**
 * Where an export can be SENT instead of downloaded: the applications an account
 * connected. Two kinds, chosen because between them they reach almost anything
 * without Mocky holding an OAuth client for each service:
 *
 * - `webdav`: a folder on a Nextcloud, an ownCloud, a kDrive, a Synology… The
 *   file is put in it, under a free name — never over one that is there;
 * - `webhook`: an address of n8n, Make, Zapier or the person's own. The file is
 *   posted to it as a form, and what happens next is that tool's (post it, mail
 *   it, file it in Drive).
 *
 * Calendy is the third application on offer and not a kind here: it has its own
 * link (server/calendy.js), because what it takes is not a file but a post.
 *
 * The SERVER makes these calls for the reasons Calendy's are made here: most of
 * these services refuse a foreign Origin, and a password that can write to
 * somebody's files has no business in a browser. It is kept in
 * `destinations.json` (0600), never sent back, and only a person's own.
 *
 * Every address goes through the SSRF guard, redirects are not followed: an
 * account types these, so this is NOT one of the administrator-only bypasses,
 * and a Nextcloud that only answers on a private address is refused.
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import express from 'express'
import { assertSafeTargetResolved } from './provider-proxy.js'

export const DESTINATION_KINDS = ['webdav', 'webhook']
export const MAX_DESTINATIONS = 8
/** One file. A project's archive or a layered PSD is tens of megabytes; nothing Mocky exports is more. */
export const MAX_SEND_BYTES = 80 * 1024 * 1024
const TIMEOUT_MS = 120_000
const CHECK_TIMEOUT_MS = 15_000
const USER_AGENT = 'Mocky-Export/1.0'
/** How many names are tried before saying the folder is full of them. */
const MAX_NAMES = 30

const str = (v, n) => String(v ?? '').trim().slice(0, n)

/** An address as it is kept: http(s), no credentials in it, no fragment. Null otherwise. */
export function cleanUrl(raw, kind) {
  let url
  try {
    url = new URL(str(raw, 2000))
  } catch {
    return null
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null
  url.hash = ''
  if (kind === 'webdav') {
    url.search = ''
    if (!url.pathname.endsWith('/')) url.pathname += '/'
  }
  return url.toString()
}

/** A file name safe in a URL path, a form field and a folder. */
export function cleanFilename(raw) {
  const name = String(raw ?? '')
    .normalize('NFC')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[ .]+|[ .]+$/g, '')
    .slice(0, 150)
  return name || 'export'
}

/** `flyer.pdf`, then `flyer (2).pdf`… */
export function nthName(name, n) {
  if (n <= 1) return name
  const dot = name.lastIndexOf('.')
  return dot > 0 ? `${name.slice(0, dot)} (${n})${name.slice(dot)}` : `${name} (${n})`
}

export class DestinationStore {
  constructor(dataDir) {
    this.file = path.join(dataDir, 'destinations.json')
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'))
      this.all = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
    } catch {
      this.all = {}
    }
  }

  /** The records, secrets included — for this module's calls only. */
  list(userId) {
    const l = Object.hasOwn(this.all, userId) ? this.all[userId] : null
    return Array.isArray(l) ? l : []
  }

  get(userId, id) {
    return this.list(userId).find((d) => d.id === id) || null
  }

  /** What the browser may know. */
  view(userId) {
    return this.list(userId).map((d) => {
      let host = ''
      try {
        host = new URL(d.url).host
      } catch {
        /* a kept address is always a URL */
      }
      return { id: d.id, kind: d.kind, name: d.name || host, host }
    })
  }

  /** Throws when it could not be written; the caller says so. */
  save(userId, list) {
    const next = { ...this.all }
    if (list.length) next[userId] = list
    else delete next[userId]
    fs.mkdirSync(path.dirname(this.file), { recursive: true })
    const tmp = `${this.file}.${crypto.randomBytes(6).toString('hex')}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), { mode: 0o600 })
    fs.renameSync(tmp, this.file)
    this.all = next
  }

  /** An account deleted takes its applications with it. */
  forget(userId) {
    if (!Object.hasOwn(this.all, userId)) return
    try {
      this.save(userId, [])
    } catch {
      /* the account is gone either way */
    }
  }
}

function authOf(d) {
  if (d.kind === 'webdav') return { Authorization: `Basic ${Buffer.from(`${d.user}:${d.secret}`).toString('base64')}` }
  return d.secret ? { Authorization: `Bearer ${d.secret}` } : {}
}

/** The answer of the other side as one word: never its body, which could quote what was sent. */
export function failureOf(status) {
  if (status === 401 || status === 403) return 'refused'
  if (status === 404 || status === 409) return 'not-found'
  if (status === 413 || status === 507) return 'too-large'
  if (status >= 300 && status < 400) return 'redirect'
  return 'failed'
}

export function destinationsRouter({ store, requireUser, assertTarget = assertSafeTargetResolved, fetchImpl = fetch }) {
  const router = express.Router()

  async function call(url, init, timeout = TIMEOUT_MS) {
    try {
      await assertTarget(url)
    } catch {
      throw Object.assign(new Error('not allowed'), { code: 'not-allowed' })
    }
    try {
      return await fetchImpl(url, { ...init, redirect: 'manual', headers: { 'User-Agent': USER_AGENT, ...init.headers }, signal: AbortSignal.timeout(timeout) })
    } catch {
      throw Object.assign(new Error('unreachable'), { code: 'unreachable' })
    }
  }

  router.get('/', requireUser, (req, res) => res.json({ destinations: store.view(req.user.id), max: MAX_DESTINATIONS }))

  /** Connect one. A folder is looked at before it is kept; a webhook is not called, since calling it is using it. */
  router.post('/', requireUser, async (req, res) => {
    const b = req.body || {}
    const kind = DESTINATION_KINDS.includes(b.kind) ? b.kind : null
    if (!kind) return res.status(400).json({ code: 'bad-kind', error: 'Unknown application.' })
    const url = cleanUrl(b.url, kind)
    if (!url) return res.status(400).json({ code: 'bad-url', error: 'Invalid address.' })
    const list = store.list(req.user.id)
    if (list.length >= MAX_DESTINATIONS) return res.status(400).json({ code: 'full', error: 'Too many applications.' })
    const d = { id: crypto.randomBytes(8).toString('hex'), kind, name: str(b.name, 40), url, user: kind === 'webdav' ? str(b.user, 200) : '', secret: str(b.secret, 1000), at: Date.now() }
    try {
      if (kind === 'webdav') {
        const r = await call(url, { method: 'PROPFIND', headers: { Depth: '0', ...authOf(d) } }, CHECK_TIMEOUT_MS)
        await r.body?.cancel?.().catch(() => {})
        if (r.status !== 207 && r.status !== 200) return res.status(400).json({ code: failureOf(r.status), error: `HTTP ${r.status}` })
      } else {
        await assertTarget(url)
      }
    } catch (err) {
      return res.status(400).json({ code: err?.code === 'unreachable' ? 'unreachable' : 'not-allowed', error: 'This address cannot be used.' })
    }
    try {
      store.save(req.user.id, [...list, d])
    } catch {
      return res.status(500).json({ code: 'not-saved', error: 'Could not save.' })
    }
    res.json({ destinations: store.view(req.user.id), id: d.id })
  })

  router.delete('/:id', requireUser, (req, res) => {
    try {
      store.save(req.user.id, store.list(req.user.id).filter((d) => d.id !== req.params.id))
    } catch {
      return res.status(500).json({ code: 'not-saved', error: 'Could not save.' })
    }
    res.json({ destinations: store.view(req.user.id) })
  })

  /**
   * Send one file. The body IS the file; what is said about it travels in the
   * query (`filename`, `type`, `title`, `project`), as an upload's does.
   */
  router.post('/:id/send', requireUser, express.raw({ type: () => true, limit: MAX_SEND_BYTES }), async (req, res) => {
    const d = store.get(req.user.id, req.params.id)
    if (!d) return res.status(404).json({ code: 'gone', error: 'No such application.' })
    if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ code: 'empty', error: 'A file is required.' })
    const filename = cleanFilename(req.query.filename)
    const type = /^[\w.+-]+\/[\w.+-]+$/.test(String(req.query.type || '')) ? String(req.query.type) : 'application/octet-stream'
    try {
      if (d.kind === 'webhook') {
        const form = new FormData()
        form.append('file', new Blob([req.body], { type }), filename)
        form.append('filename', filename)
        form.append('type', type)
        form.append('title', str(req.query.title, 200))
        form.append('project', str(req.query.project, 200))
        form.append('sentAt', new Date().toISOString())
        const r = await call(d.url, { method: 'POST', headers: authOf(d), body: form })
        await r.body?.cancel?.().catch(() => {})
        if (r.status < 200 || r.status >= 300) return res.status(502).json({ code: failureOf(r.status), error: `HTTP ${r.status}` })
        return res.json({ ok: true, filename })
      }
      for (let n = 1; n <= MAX_NAMES; n++) {
        const name = nthName(filename, n)
        const target = new URL(encodeURIComponent(name), d.url).toString()
        // `If-None-Match: *` is "only if it is not there". A server that ignores
        // it would overwrite, so the name is asked about first.
        const there = await call(target, { method: 'HEAD', headers: authOf(d) }, CHECK_TIMEOUT_MS)
        if (there.status >= 200 && there.status < 300) continue
        if (there.status === 401 || there.status === 403) return res.status(502).json({ code: 'refused', error: `HTTP ${there.status}` })
        const r = await call(target, { method: 'PUT', headers: { 'Content-Type': type, 'If-None-Match': '*', ...authOf(d) }, body: req.body })
        await r.body?.cancel?.().catch(() => {})
        if (r.status === 412) continue
        if (r.status < 200 || r.status >= 300) return res.status(502).json({ code: failureOf(r.status), error: `HTTP ${r.status}` })
        return res.json({ ok: true, filename: name })
      }
      res.status(502).json({ code: 'failed', error: 'Too many files of that name.' })
    } catch (err) {
      res.status(502).json({ code: err?.code || 'failed', error: 'It could not be sent.' })
    }
  })

  return router
}
