// POST /api/muse/project-audit — the audit of a project (audit.js).
//
// The browser sends the pages it shows (their code is in its working copy,
// which may be ahead of the server's), the grid it kept from the last run, and
// that run, so what moved can be said. Nothing is stored here: the run comes
// back and the browser files it on the project, beside its grid — the same
// place an assistant's audit reads it from (server/mcp/tools.js, audit_project).
//
// Credentials follow /muse/quality: the admin's text model wins over the
// browser's own headers for the grid, the synthesis and the fallback; the
// decision model is the instance's alone, and only for accounts allowed to
// spend the instance's money (`decisionTarget`, F1).
import express from 'express'
import { credsFromReq, makeLlm } from '../muse/llm.js'
import { makeDecider } from './decide.js'
import { runProjectAudit } from './audit.js'
import { langOf } from './grid.js'
import { composerInputFrom, decideComposer } from './composer.js'
import { diagramInputFrom, rankDiagrams } from './diagrams.js'
import { filingInputFrom, fileProjects } from './folders.js'

const clip = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '')

/** The project fields an audit reads, out of a request body — nothing else travels. */
export function auditInputFrom(body) {
  const b = body && typeof body === 'object' ? body : {}
  const p = b.project && typeof b.project === 'object' ? b.project : {}
  return {
    lang: langOf(b.lang),
    project: {
      name: clip(p.name, 200),
      goal: clip(p.goal, 600),
      direction: clip(p.direction, 20_000),
      rules: clip(p.rules, 4000),
    },
    pages: Array.isArray(b.pages) ? b.pages : [],
    grid: b.newGrid === true ? null : b.grid,
    // A line the person typed, or a campaign fact ({label, detail: its value}).
    expected: Array.isArray(b.expected)
      ? b.expected
          .filter((x) => typeof x === 'string' || (x && typeof x === 'object' && typeof x.label === 'string'))
          .map((x) => (typeof x === 'string' ? x : { label: x.label, ...(typeof x.detail === 'string' ? { detail: x.detail } : {}) }))
          .slice(0, 24)
      : undefined,
    previous: b.newGrid === true ? null : b.previous,
  }
}

/**
 * @param {object} deps
 * @param {(profile:string, req:object)=>object|null} deps.resolveTarget  the text model for this account
 * @param {(req:object)=>object|null} deps.decisionTarget  the decision model for this account
 * @param {(req:object, profile:string)=>((u:object)=>void)|undefined} [deps.meter]
 * @param {(req:object)=>((u:object)=>void)|undefined} [deps.decisionMeter]
 * @param {typeof fetch} [deps.fetchImpl]
 */
export function createDecisionRouter({ resolveTarget, decisionTarget, meter, decisionMeter, fetchImpl }) {
  const router = express.Router()

  router.post('/muse/project-audit', async (req, res) => {
    const input = auditInputFrom(req.body)
    if (!input.pages.length) return res.status(400).json({ error: 'pages' })

    let admin = null
    try {
      admin = resolveTarget ? resolveTarget('inspiration', req) : null
    } catch {
      admin = null
    }
    const creds = admin ? { ...admin, trusted: true } : credsFromReq(req)
    if (creds && meter) creds.onUsage = meter(req, 'inspiration')
    const llm = creds ? makeLlm(creds) : null

    const notices = []
    const decider = makeDecider({
      target: decisionTarget(req),
      llm,
      fetchImpl,
      onUsage: decisionMeter?.(req),
      onNotice: (m) => notices.push(m),
    })
    // Closing the panel stops paying for answers nobody will read.
    const ctrl = new AbortController()
    res.on('close', () => {
      if (!res.writableEnded) ctrl.abort()
    })
    try {
      const run = await runProjectAudit(input, { decider, llm, signal: ctrl.signal })
      res.json({ ...run, notices: [...new Set([...notices, ...run.notices])] })
    } catch (err) {
      if (ctrl.signal.aborted) return
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) })
    }
  })

  /*
   * The composer's Auto mode (composer.js). Offered only where the DECISION
   * model is — "when Jev is used", the user's words — so the status answers on
   * the decision target alone, and a free account or one on its own key sees
   * no Auto at all (F1, F4). A failed Jev call still falls back to the text
   * model like every other decision: the person asked for Auto and gets an
   * answer, and `engines` says who gave it.
   */
  router.get('/muse/composer-auto', (req, res) => {
    res.json({ available: !!decisionTarget(req) })
  })

  router.post('/muse/composer-auto', async (req, res) => {
    const target = decisionTarget(req)
    if (!target) return res.status(403).json({ error: 'unavailable' })
    const input = composerInputFrom(req.body)
    if (!input.text) return res.status(400).json({ error: 'text' })

    let admin = null
    try {
      admin = resolveTarget ? resolveTarget('inspiration', req) : null
    } catch {
      admin = null
    }
    const creds = admin ? { ...admin, trusted: true } : credsFromReq(req)
    if (creds && meter) creds.onUsage = meter(req, 'inspiration')
    const notices = []
    const decider = makeDecider({
      target,
      llm: creds ? makeLlm(creds) : null,
      fetchImpl,
      onUsage: decisionMeter?.(req),
      onNotice: (m) => notices.push(m),
    })
    const ctrl = new AbortController()
    res.on('close', () => {
      if (!res.writableEnded) ctrl.abort()
    })
    try {
      const out = await decideComposer(input, { decider, signal: ctrl.signal })
      res.json({ ...out, notices })
    } catch (err) {
      if (ctrl.signal.aborted) return
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) })
    }
  })

  /*
   * The diagrams this request could be drawn as, ranked, for the person to
   * pick before the generation (diagrams.js, G6). Unlike Auto it answers on
   * EVERY account: the decision model where the account may use it, else the
   * text model, the same fallback as every decision — the choice is the
   * person's, and a list nobody could rank is an empty one, which the composer
   * shows as the whole catalogue.
   */
  router.post('/muse/visual-families', async (req, res) => {
    const input = diagramInputFrom(req.body)
    if (!input.text) return res.status(400).json({ error: 'text' })
    const target = decisionTarget(req)
    let admin = null
    try {
      admin = resolveTarget ? resolveTarget('inspiration', req) : null
    } catch {
      admin = null
    }
    const creds = admin ? { ...admin, trusted: true } : credsFromReq(req)
    if (creds && meter) creds.onUsage = meter(req, 'inspiration')
    const notices = []
    const decider = makeDecider({
      target,
      llm: creds ? makeLlm(creds) : null,
      fetchImpl,
      onUsage: target ? decisionMeter?.(req) : undefined,
      onNotice: (m) => notices.push(m),
    })
    const ctrl = new AbortController()
    res.on('close', () => {
      if (!res.writableEnded) ctrl.abort()
    })
    try {
      res.json({ ...(await rankDiagrams(input, { decider, signal: ctrl.signal })), notices })
    } catch (err) {
      if (ctrl.signal.aborted) return
      // A ranking that failed is the catalogue shown whole, not an error to read.
      res.json({ families: [], engines: [], notices: [...notices, err instanceof Error ? err.message : String(err)] })
    }
  })

  /*
   * Which folder a project belongs in (folders.js). Two callers, told apart by
   * `auto`:
   *
   *  - a project filed ON ITS OWN, when its first screen is written, is the
   *    decision model's alone — like the composer's Auto, and for its reason:
   *    nobody asked, so it must not spend a text model's call, least of all on
   *    a person's own key (F4). The GET says whether that exists here.
   *  - "File automatically" is a button somebody pressed: it answers on every
   *    account, the decision model where the account may use it, else the text
   *    model — the same fallback as every decision.
   */
  router.get('/muse/project-folders', (req, res) => {
    res.json({ available: !!decisionTarget(req) })
  })

  router.post('/muse/project-folders', async (req, res) => {
    const input = filingInputFrom(req.body)
    const target = decisionTarget(req)
    if (input.auto && !target) return res.status(403).json({ error: 'unavailable' })
    if (!input.folders.length || !input.projects.length) return res.json({ filed: [], asked: 0, engines: [], notices: [] })
    let admin = null
    try {
      admin = resolveTarget ? resolveTarget('inspiration', req) : null
    } catch {
      admin = null
    }
    // On its own, never the text model: a failed decision files nothing.
    const creds = input.auto ? null : admin ? { ...admin, trusted: true } : credsFromReq(req)
    if (creds && meter) creds.onUsage = meter(req, 'inspiration')
    const notices = []
    const ctrl = new AbortController()
    res.on('close', () => {
      if (!res.writableEnded) ctrl.abort()
    })
    const decider = makeDecider({
      target,
      llm: creds ? makeLlm(creds, { signal: ctrl.signal }) : null,
      fetchImpl,
      onUsage: target ? decisionMeter?.(req) : undefined,
      onNotice: (m) => notices.push(m),
    })
    try {
      res.json({ ...(await fileProjects(input, { decider, signal: ctrl.signal })), notices })
    } catch (err) {
      if (ctrl.signal.aborted) return
      // Nothing filed is an answer: every project is where it was.
      res.json({ filed: [], asked: input.projects.length, engines: [], notices: [...notices, err instanceof Error ? err.message : String(err)] })
    }
  })

  return router
}
