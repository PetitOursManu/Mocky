/**
 * The headless runner: a generation, and a picture of it, with no tab open.
 *
 * A design asked for from Claude or ChatGPT has to run the pipeline the
 * composer runs, and that pipeline lives in the browser (C1 in
 * plans/mcp-serveur.md). So the server drives a Chromium of its own and opens
 * Mocky's `runner.html` in it: the page runs lib/pipeline/newScreen.ts, writes
 * the screen into the account's project through PUT /api/data (merged, see
 * server/merge.js), and mounts the preview; the server then screenshots that
 * preview with Chromium itself.
 *
 * ── Where the page lives ────────────────────────────────────────────────────
 *
 * At the PUBLIC origin (`MOCKY_ORIGIN`), not at 127.0.0.1. A generated screen
 * embeds absolute image URLs built from `window.location.origin` (M6), and the
 * preview's CSP names that origin: a page at 127.0.0.1 would bake addresses into
 * the screen that the person's browser cannot load. Every request to the public
 * origin is caught by the browser context and answered by THIS process over
 * loopback — so nothing leaves the machine, TLS does not matter, and the reverse
 * proxy is not involved. The job's token is added to those requests on the way
 * (runner-auth.js), never to any other host, and never shown to the page.
 *
 * ── The queue ───────────────────────────────────────────────────────────────
 *
 * In memory, with a JSON journal — the video queue's posture (no Redis, ever).
 * `concurrency` jobs at once instance-wide (a Chromium page and a model call
 * each), ONE per account: a model can loop where a person clicks once, so a
 * second request while one runs gets the running job back, not a second one.
 * A restart fails what was in flight and says so; it does not resume a paid
 * generation nobody asked for twice.
 *
 * ── Degradation ─────────────────────────────────────────────────────────────
 *
 * No Chromium (the image's best-effort install failed, `/app/.no-chromium`), no
 * built `runner.html` (dev without a build): the runner says it is unavailable,
 * with the reason, and nothing else in Mocky changes.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { visitPage } from './visit.js'

/** A generation (Muse included) plus its picture. Past this the page is closed. */
export const JOB_TIMEOUT_MS = 10 * 60 * 1000
/**
 * How many generations' worth of time a job may take: a campaign is up to six
 * pieces, a publication four sheets, a screen with Parcours on up to
 * three more pages. Ten minutes for six generations is a campaign stopped at
 * its third piece with the first two kept and nothing said.
 */
export function jobBudgetFactor(request) {
  if (request?.kind === 'publication') return 4
  if (request?.kind === 'campaign') return 4
  if (request?.flows) return 3
  // Up to two corrections, and three visits of the page to look at them.
  if (request?.kind === 'polish') return 2
  return 1
}
/**
 * How long a "client" job — the assistant's model writes the code (phase 4) —
 * waits for that code, per round, before giving up. An assistant writing a
 * whole component takes a minute or two; ten is the page's patience, not a
 * target.
 */
export const AWAIT_CODE_MS = 10 * 60 * 1000
/** Resubmissions after a render error: the composer's own MAX_FIX_ATTEMPTS. */
export const CLIENT_FIX_ROUNDS = 2
/** A job that is still a job: in the queue, running, or waiting for an assistant's code. */
const LIVE = new Set(['queued', 'running', 'awaiting_code'])
/** The browser is kept warm between jobs, then let go. */
export const BROWSER_IDLE_MS = 5 * 60 * 1000
export const MAX_JOURNAL_JOBS = 100
/** Shots kept on disk for `get_screenshot` (2c) — bounded by count and age. */
export const MAX_SHOTS = 200
export const SHOT_TTL_MS = 7 * 24 * 60 * 60 * 1000
/** How much of a page the assistant's picture shows, from the top. */
export const PREVIEW_MAX_HEIGHT = 2000
/**
 * Files made by `export_screen`, kept behind a signed link like the shots:
 * bounded by count and age. An export is cheap to make again (no model), so a
 * day is plenty; the count keeps a loop of an assistant from filling the disk.
 */
export const MAX_EXPORTS = 100
export const EXPORT_TTL_MS = 24 * 60 * 60 * 1000
/** One export, PDF of a long document included. Past this the page is closed. */
export const EXPORT_TIMEOUT_MS = 3 * 60 * 1000
/** The extensions an export is kept under, and the type each is served with. */
export const EXPORT_TYPES = {
  png: 'image/png',
  zip: 'application/zip',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  pdf: 'application/pdf',
}

/** The screen `check()` photographs: no capability, no picture, no network. */
export const CHECK_SCREEN = `export default function App() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-12 text-white">
      <div className="max-w-xl text-center">
        <p className="text-sm uppercase tracking-widest text-emerald-400">Mocky</p>
        <h1 className="mt-3 text-5xl font-bold">The runner works.</h1>
        <p className="mt-4 text-lg text-slate-300">Chromium started, this build's runner page loaded, and this screen was rendered and photographed on the server.</p>
      </div>
    </main>
  )
}`

export const RESTART_ERROR = 'The server restarted while this design was being made. Ask again.'

/**
 * Where a Chromium might be, in order: what the administrator said, what
 * playwright-core 1.49.1 expects (the Docker image installs exactly that one at
 * /ms-playwright), any other Playwright build on the machine, then an installed
 * Chrome or Edge. The first that exists wins.
 */
export function findChromium({ env = process.env, exists = fs.existsSync, readdir = fs.readdirSync, expected } = {}) {
  if (env.MOCKY_RUNNER_CHROMIUM) return exists(env.MOCKY_RUNNER_CHROMIUM) ? env.MOCKY_RUNNER_CHROMIUM : null
  if (expected && exists(expected)) return expected
  const roots = [
    env.PLAYWRIGHT_BROWSERS_PATH,
    env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'ms-playwright'),
    path.join(os.homedir(), '.cache', 'ms-playwright'),
    path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright'),
  ].filter(Boolean)
  const inner = ['chrome-linux/chrome', 'chrome-win/chrome.exe', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium']
  for (const root of roots) {
    let dirs = []
    try {
      dirs = readdir(root).filter((d) => /^chromium-\d+$/.test(d)).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
    } catch {
      continue
    }
    for (const d of dirs) for (const rel of inner) if (exists(path.join(root, d, rel))) return path.join(root, d, rel)
  }
  const system = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ]
  return system.find((p) => exists(p)) || null
}

/**
 * WebGL for a runner with no GPU — a server, the Docker image (ADR 002, phase 4).
 *
 * Chrome no longer falls back to its software renderer for WebGL on its own:
 * with no GPU, `getContext('webgl')` returns null, three throws, and the native
 * capture of a Libre screen with a 3D scene came out without it. SwiftShader is
 * that renderer, and `--enable-unsafe-swiftshader` lets Chrome use it when no
 * GPU is there; it is not forced where one is.
 *
 * "Unsafe" is Chrome's word, and it is meant: SwiftShader compiles shaders on
 * the CPU, a larger surface for code that reaches it — and this browser runs
 * code written by a model. Decided with the user (2026-11-29) to switch it on,
 * because what holds that code is still the runner's network rule
 * (`openPage`: no address but Mocky's and what the SSRF guard allows), the
 * fresh context per job, and no token outside Mocky's own origin.
 * `MOCKY_RUNNER_SWIFTSHADER=0` turns it off; a screen with WebGL is then
 * photographed without its scene, or by html2canvas.
 */
export function runnerWebglArgs(env = process.env) {
  return env.MOCKY_RUNNER_SWIFTSHADER === '0' ? [] : ['--enable-unsafe-swiftshader']
}

/**
 * @param {object} d
 * @param {string} d.dataDir
 * @param {string} d.distDir               the built frontend (runner.html lives there)
 * @param {string|null} d.publicOrigin     MOCKY_ORIGIN — where the page pretends to be
 * @param {() => string} d.localBase       how this process is reached over loopback
 * @param {{ issue: Function, revokeJob: Function }} d.auth
 * @param {() => { concurrency: number }} d.config
 * @param {(url: string) => Promise<unknown>} d.guard   throws for an address the server must not reach
 * @param {() => Promise<any>} [d.loadPlaywright]   injectable for tests
 * @param {string} [d.appDir]              where `.no-chromium` would be
 * @param {(hash: string) => string|null} [d.filmFile]   a stored film's path (visit.js)
 */
export function createRunner(d) {
  const journalFile = path.join(d.dataDir, 'mcp-jobs.json')
  const shotsDir = path.join(d.dataDir, 'mcp-shots')
  const exportsDir = path.join(d.dataDir, 'mcp-exports')
  const loadPlaywright = d.loadPlaywright || (() => import('playwright-core'))
  /** @type {Map<string, any>} */
  const jobs = new Map()
  const queue = []
  let running = 0
  let browser = null
  let launching = null
  let idleTimer = null

  // ---- journal ---------------------------------------------------------------
  try {
    const saved = JSON.parse(fs.readFileSync(journalFile, 'utf8'))
    for (const j of Array.isArray(saved) ? saved : []) {
      if (LIVE.has(j.status)) Object.assign(j, { status: 'failed', error: RESTART_ERROR, endedAt: Date.now() })
      jobs.set(j.id, j)
    }
  } catch {
    /* no journal yet */
  }

  function persist() {
    const list = [...jobs.values()].sort((a, b) => b.createdAt - a.createdAt).slice(0, MAX_JOURNAL_JOBS)
    for (const j of jobs.values()) if (!list.includes(j)) jobs.delete(j.id)
    try {
      fs.mkdirSync(d.dataDir, { recursive: true })
      const tmp = `${journalFile}.${crypto.randomBytes(6).toString('hex')}.tmp`
      // Never the contract (tens of kilobytes of prompt) nor a template (every
      // screen's code, up to 6 MB): a restart fails the job anyway.
      fs.writeFileSync(tmp, JSON.stringify(list, (k, v) => (k === 'contract' || k === 'template' || k === 'inspirations' ? undefined : v)), { mode: 0o600 })
      fs.renameSync(tmp, journalFile)
    } catch (err) {
      console.error(`mocky: could not write the runner journal — ${err?.message || err}`)
    }
  }

  // ---- availability ------------------------------------------------------------
  function availability() {
    if (!d.publicOrigin) return { available: false, reason: 'no-origin' }
    if (d.appDir && fs.existsSync(path.join(d.appDir, '.no-chromium')) && !process.env.MOCKY_RUNNER_CHROMIUM) {
      return { available: false, reason: 'no-chromium' }
    }
    if (!fs.existsSync(path.join(d.distDir, 'runner.html'))) return { available: false, reason: 'no-build' }
    return { available: true }
  }

  async function ensureBrowser() {
    if (browser?.isConnected()) return browser
    if (launching) return launching
    launching = (async () => {
      const { chromium } = await loadPlaywright()
      let expected = null
      try {
        expected = chromium.executablePath()
      } catch {
        /* not installed where playwright expects it */
      }
      const executablePath = findChromium({ expected })
      if (!executablePath) throw Object.assign(new Error('No Chromium found for the runner.'), { code: 'no-chromium' })
      browser = await chromium.launch({
        executablePath,
        headless: true,
        args: [
          '--disable-dev-shm-usage',
          // Replaced by the stricter rule in openPage(), which sees every request.
          '--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights,PrivateNetworkAccessRespectPreflightResults',
          ...runnerWebglArgs(),
        ],
      })
      browser.on('disconnected', () => {
        browser = null
      })
      return browser
    })()
    try {
      return await launching
    } finally {
      launching = null
    }
  }

  function armIdle() {
    if (idleTimer) clearTimeout(idleTimer)
    idleTimer = setTimeout(() => {
      if (running === 0 && browser) void browser.close().catch(() => {})
    }, BROWSER_IDLE_MS)
    idleTimer.unref?.()
  }

  // ---- shots -------------------------------------------------------------------
  /** Both pictures under one name: `<hash>.png` (whole page) and `<hash>.jpg` (the assistant's). */
  function saveShot(png, jpeg, html) {
    const hash = crypto.createHash('sha256').update(png).digest('hex')
    fs.mkdirSync(shotsDir, { recursive: true })
    const file = path.join(shotsDir, `${hash}.png`)
    if (!fs.existsSync(file)) fs.writeFileSync(file, png, { mode: 0o600 })
    if (jpeg && !fs.existsSync(path.join(shotsDir, `${hash}.jpg`))) fs.writeFileSync(path.join(shotsDir, `${hash}.jpg`), jpeg, { mode: 0o600 })
    // The live view's document (phase 5), kept beside the picture it moves in
    // and pruned with it: one key for both, so a link to one is a link to both.
    if (html && !fs.existsSync(path.join(shotsDir, `${hash}.html`))) fs.writeFileSync(path.join(shotsDir, `${hash}.html`), html, { mode: 0o600 })
    pruneShots()
    return hash
  }

  function pruneShots() {
    try {
      const files = fs
        .readdirSync(shotsDir)
        .filter((f) => /^[a-f0-9]{64}\.png$/.test(f))
        .map((f) => ({ f, t: fs.statSync(path.join(shotsDir, f)).mtimeMs }))
        .sort((a, b) => b.t - a.t)
      const now = Date.now()
      files.forEach((x, i) => {
        if (i >= MAX_SHOTS || now - x.t > SHOT_TTL_MS) {
          fs.rmSync(path.join(shotsDir, x.f), { force: true })
          fs.rmSync(path.join(shotsDir, x.f.replace(/\.png$/, '.jpg')), { force: true })
          fs.rmSync(path.join(shotsDir, x.f.replace(/\.png$/, '.html')), { force: true })
        }
      })
    } catch {
      /* nothing to prune */
    }
  }

  /**
   * A shot by its hash — the whole page (`png`), the assistant's JPEG (`jpg`)
   * or the live view's document (`html`) — or null. The hash is the only key; ownership is the caller's check.
   */
  function readShot(hash, kind = 'png') {
    if (!/^[a-f0-9]{64}$/.test(String(hash)) || !['png', 'jpg', 'html'].includes(kind)) return null
    try {
      return fs.readFileSync(path.join(shotsDir, `${hash}.${kind}`))
    } catch {
      return null
    }
  }

  // ---- exports -------------------------------------------------------------------
  /**
   * A file `export_screen` made: `<hash>.<ext>` and its `<hash>.json` (name,
   * type, pages, notices). The hash is of the screen and the format, so asking
   * twice for an unchanged screen costs nothing.
   */
  function saveExport(hash, ext, bytes, meta) {
    fs.mkdirSync(exportsDir, { recursive: true })
    fs.writeFileSync(path.join(exportsDir, `${hash}.${ext}`), bytes, { mode: 0o600 })
    fs.writeFileSync(path.join(exportsDir, `${hash}.json`), JSON.stringify({ ...meta, ext }), { mode: 0o600 })
    pruneExports()
  }

  function pruneExports() {
    try {
      const metas = fs
        .readdirSync(exportsDir)
        .filter((f) => /^[a-f0-9]{64}\.json$/.test(f))
        .map((f) => ({ f, t: fs.statSync(path.join(exportsDir, f)).mtimeMs }))
        .sort((a, b) => b.t - a.t)
      const now = Date.now()
      metas.forEach((x, i) => {
        if (i < MAX_EXPORTS && now - x.t <= EXPORT_TTL_MS) return
        const hash = x.f.slice(0, 64)
        for (const ext of [...Object.keys(EXPORT_TYPES), 'json']) fs.rmSync(path.join(exportsDir, `${hash}.${ext}`), { force: true })
      })
    } catch {
      /* nothing to prune */
    }
  }

  /** An export by its hash: `{ bytes, filename, mime, ext, pages, notices }`, or null. */
  function readExport(hash) {
    if (!/^[a-f0-9]{64}$/.test(String(hash))) return null
    try {
      const meta = JSON.parse(fs.readFileSync(path.join(exportsDir, `${hash}.json`), 'utf8'))
      if (!EXPORT_TYPES[meta?.ext]) return null
      const bytes = fs.readFileSync(path.join(exportsDir, `${hash}.${meta.ext}`))
      return { bytes, filename: String(meta.filename || `export.${meta.ext}`), mime: EXPORT_TYPES[meta.ext], ext: meta.ext, pages: meta.pages || 1, notices: meta.notices || [] }
    } catch {
      return null
    }
  }

  /** What existing screens were last photographed as, so asking twice costs nothing. */
  const codeShots = new Map()
  /** The pre-export checks already measured, by what they measured. */
  const checks = new Map()
  /** One photograph of an existing screen at a time: they share the warm browser. */
  let photoQueue = Promise.resolve()
  /** Visits (Polish looking at its screen) wait for each other, not for a photograph: one lasts half a minute. */
  let visitQueue = Promise.resolve()

  // ---- a page at the public origin --------------------------------------------------
  /**
   * A fresh context (empty storage, nothing shared with another job) whose
   * requests to the public origin are answered by this process over loopback,
   * carrying `token` when there is one. Nothing else ever gets the token.
   *
   * `opts.scale`: device pixels per CSS pixel. `opts.answer`: a chance to answer
   * a request to the origin with other bytes (a visit's films, visit.js).
   */
  async function openPage(token, locale = 'fr-FR', opts = {}) {
    const origin = d.publicOrigin
    const local = d.localBase()
    const b = await ensureBrowser()
    const context = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: opts.scale || 1, locale })
    /*
     * The network policy of a browser that runs MODEL-WRITTEN code on the server.
     *
     * Every request is decided here, in one place:
     *  - to the public origin: answered by this process over loopback, with the
     *    job's token — the only requests that ever carry it;
     *  - anywhere else: only if the SSRF guard lets it through, DNS resolution
     *    included (the same `assertSafeTargetResolved` the provider proxy uses).
     *    A generated page may show a font or an image from the Internet; it may
     *    not make this server fetch 169.254.169.254 or a neighbour on the LAN;
     *  - WebSockets: none (`routeWebSocket` below).
     *
     * This is also why Chromium's own Local Network Access checks are switched
     * off at launch: they refused the preview's /vendor scripts whenever the
     * origin was a loopback address (an opaque-origin frame asking for
     * "loopback"), and they are strictly weaker than this rule, which applies to
     * every frame and every address.
     */
    await context.route('**/*', async (route) => {
      const req = route.request()
      const raw = req.url()
      if (raw.startsWith(`${origin}/`) || raw === origin) {
        const url = new URL(raw)
        try {
          const other = opts.answer ? await opts.answer(url) : null
          if (other) return await route.fulfill(other)
          const response = await route.fetch({
            url: `${local}${url.pathname}${url.search}`,
            headers: token ? { ...req.headers(), 'x-mocky-runner': token } : req.headers(),
            // No timeout of its own: Playwright's default is 30 s, and a model
            // rewriting a whole screen (/__provider) takes longer — every
            // edit_design and polish_design died as "Failed to fetch" at 30 s.
            // The job's own budget (`execute`) closes the context instead.
            timeout: 0,
          })
          await route.fulfill({ response })
        } catch {
          await route.abort().catch(() => {})
        }
        return
      }
      if (!/^https?:/i.test(raw)) return route.continue()
      try {
        await d.guard(raw)
        await route.continue()
      } catch {
        await route.abort('blockedbyclient').catch(() => {})
      }
    })
    if (typeof context.routeWebSocket === 'function') {
      await context.routeWebSocket(/.*/, (ws) => ws.close())
    }
    return { context, page: await context.newPage() }
  }

  async function ready(page) {
    await page.goto(`${d.publicOrigin}/runner.html`, { waitUntil: 'load' })
    await page.waitForFunction(() => document.documentElement.dataset.runner === 'ready', null, { timeout: 30_000 })
  }

  /** Mount a screen's preview and photograph it with Chromium. Returns { png, height }. */
  async function photograph(page, spec) {
    await page.setViewportSize({ width: spec.w, height: Math.max(600, spec.h) })
    const shown = await page.evaluate((x) => window.__mockyRunner.show(x), spec)
    await page.setViewportSize({ width: spec.w, height: Math.max(600, shown.height) })
    const frame = page.locator('#shot iframe')
    const png = await frame.screenshot({ type: 'png', animations: 'disabled', timeout: 30_000 })
    // The picture an ASSISTANT gets: a JPEG of the top of the page. A full
    // 1440×6000 PNG is megabytes of base64 in a conversation, and a vision model
    // shrinks it to a strip anyway; the top 2,000 px is what it can read, and the
    // link has the rest.
    const box = await frame.boundingBox()
    const jpeg = await page.screenshot({
      type: 'jpeg',
      quality: 72,
      animations: 'disabled',
      timeout: 30_000,
      clip: { x: box?.x ?? 0, y: box?.y ?? 0, width: spec.w, height: Math.min(shown.height, PREVIEW_MAX_HEIGHT) },
    })
    // The same screen, alive, for an assistant whose host shows MCP Apps. A
    // failure costs the live view, never the picture.
    const html = await page.evaluate((x) => window.__mockyRunner.document?.(x) ?? null, { code: spec.code, caps: spec.caps || [] }).catch(() => null)
    return { png, jpeg, html: typeof html === 'string' ? html : null, height: shown.height }
  }

  // ---- one job -------------------------------------------------------------------
  /** Jobs whose page is waiting for an assistant's code: id → how to hand it over. */
  const pendingCode = new Map()

  /**
   * Called BY THE PAGE (exposeFunction) when the pipeline reaches the point where
   * a model writes the code and the writer is the assistant's: publish the two
   * turns it must answer, and resolve with its code when submit_screen brings it.
   */
  function awaitCode(job, contract) {
    const c = contract && typeof contract === 'object' ? contract : {}
    return new Promise((resolve, reject) => {
      job.contract = {
        system: String(c.system || '').slice(0, 300_000),
        user: String(c.user || '').slice(0, 20_000),
        round: Math.max(0, Math.floor(Number(c.round) || 0)),
        ...(c.renderError ? { renderError: String(c.renderError).slice(0, 2000) } : {}),
      }
      job.status = 'awaiting_code'
      job.progress = 'awaiting_code'
      const timer = setTimeout(() => {
        pendingCode.delete(job.id)
        delete job.contract
        reject(new Error('No code was submitted in time.'))
      }, AWAIT_CODE_MS)
      timer.unref?.()
      pendingCode.set(job.id, { resolve, timer })
      persist()
    })
  }

  async function execute(job) {
    const client = job.request.engine === 'client'
    // A client job spends most of its life waiting for somebody else's model.
    const generating = JOB_TIMEOUT_MS * jobBudgetFactor(job.request)
    const budget = client ? generating + (CLIENT_FIX_ROUNDS + 1) * AWAIT_CODE_MS : generating
    const token = d.auth.issue(job.userId, job.id, budget + 60_000)
    let context = null
    const timeout = setTimeout(() => {
      job.error = 'This design took too long and was stopped.'
      void context?.close().catch(() => {})
    }, budget)
    timeout.unref?.()
    try {
      const opened = await openPage(token, job.request.lang === 'en' ? 'en-US' : 'fr-FR')
      context = opened.context
      const page = opened.page
      await page.exposeFunction('__mockyRunnerProgress', (phase) => {
        job.progress = String(phase || '').slice(0, 80)
      })
      if (client) await page.exposeFunction('__mockyRunnerAwaitCode', (contract) => awaitCode(job, contract))
      await ready(page)
      job.status = 'running'
      job.progress = 'starting'

      const result = await page.evaluate((req) => window.__mockyRunner.run(req), job.request)
      job.result = {
        projectId: result.projectId,
        screenId: result.screenId,
        w: result.w,
        h: result.h,
        notices: result.notices || [],
        picture: result.picture || 'none',
        ...(result.error ? { warning: result.error } : {}),
        // A pass on an existing screen (edit, polish, audit): what it did, as
        // the page summarised it — names and scores, never source.
        ...(result.kind && result.kind !== 'new' ? { kind: result.kind, changed: result.changed === true } : {}),
        ...(result.polish ? { polish: result.polish } : {}),
        ...(result.audit ? { audit: result.audit } : {}),
        ...(result.auditFix ? { auditFix: result.auditFix } : {}),
        // The rewrites without a layout: counts, field labels and the captions —
        // the captions are what the person asked for, so they travel whole.
        ...(result.translate ? { translate: cleanTranslate(result.translate) } : {}),
        ...(result.fill ? { fill: cleanFill(result.fill) } : {}),
        ...(result.pack ? { pack: cleanPack(result.pack) } : {}),
        // Several screens made by one job: ids, names and roles — never code.
        ...(Array.isArray(result.screens) && result.screens.length
          ? {
              collection: ['flow', 'campaign', 'publication', 'series'].includes(result.collection) ? result.collection : 'flow',
              screens: result.screens.slice(0, 16).map((x) => ({
                screenId: String(x?.screenId || '').slice(0, 64),
                name: String(x?.name || '').slice(0, 120),
                role: String(x?.role || '').slice(0, 60),
              })),
            }
          : {}),
      }

      // A pass that changed nothing has nothing new to show: the screen's picture
      // is get_screenshot's, and photographing it here would cost seconds for a
      // report that is about rule names.
      const unchanged = job.result.kind && !job.result.changed
      if (!unchanged) {
        job.progress = 'picture'
        try {
          const shot = await photograph(page, { code: result.code, w: result.w, h: result.h, caps: result.caps })
          job.result.shot = saveShot(shot.png, shot.jpeg, shot.html)
          job.result.live = Boolean(shot.html)
          job.result.shotHeight = shot.height
        } catch (err) {
          // The screen exists and is saved; only its picture failed. Said, not fatal (X7-to-be).
          job.result.notices.push(`No picture of the result: ${String(err?.message || err).slice(0, 160)}`)
        }
      }
      job.status = 'done'
    } catch (err) {
      job.status = 'failed'
      job.error = job.error || String(err?.message || err).slice(0, 300)
    } finally {
      clearTimeout(timeout)
      const pending = pendingCode.get(job.id)
      if (pending) clearTimeout(pending.timer)
      pendingCode.delete(job.id)
      delete job.contract
      d.auth.revokeJob(job.id)
      job.endedAt = Date.now()
      await context?.close().catch(() => {})
    }
  }

  async function pump() {
    while (running < Math.max(1, d.config().concurrency || 1) && queue.length) {
      const job = queue.shift()
      running++
      job.startedAt = Date.now()
      persist()
      execute(job)
        .catch(() => {})
        .finally(() => {
          running--
          persist()
          armIdle()
          void pump()
        })
    }
  }

  // ---- the public face ------------------------------------------------------------
  return {
    availability,

    /**
     * Queue a generation for `userId`. Returns the job — the one already running
     * for this account when there is one, which is the "one at a time" rule.
     */
    enqueue(userId, request) {
      const mine = [...jobs.values()].find((j) => j.userId === userId && LIVE.has(j.status))
      if (mine) return { job: view(mine), existing: true }
      const job = {
        id: crypto.randomBytes(12).toString('hex'),
        userId,
        request,
        status: 'queued',
        progress: 'queued',
        createdAt: Date.now(),
      }
      jobs.set(job.id, job)
      queue.push(job)
      persist()
      void pump()
      return { job: view(job), existing: false }
    },

    /**
     * The assistant's code for a job waiting for it (submit_screen). The page
     * takes it from here: the same extraction, sanitising and motion guard as a
     * screen Mocky's model wrote, then a render, then the rest of the pipeline.
     */
    submit(id, userId, code) {
      const j = jobs.get(id)
      if (!j || j.userId !== userId) return { ok: false, reason: 'not-found' }
      const pending = pendingCode.get(id)
      if (j.status !== 'awaiting_code' || !pending) return { ok: false, reason: 'not-awaiting' }
      pendingCode.delete(id)
      clearTimeout(pending.timer)
      delete j.contract
      j.status = 'running'
      j.progress = 'checking'
      pending.resolve(String(code).slice(0, 300_000))
      persist()
      return { ok: true }
    },

    /** A job of `userId`'s, or null — someone else's answers like a missing one. */
    get(id, userId) {
      const j = jobs.get(id)
      return j && j.userId === userId ? view(j) : null
    },

    /** Resolve when the job ends or `ms` passes, whichever first. */
    async wait(id, userId, ms) {
      const deadline = Date.now() + ms
      for (;;) {
        const j = jobs.get(id)
        if (!j || j.userId !== userId) return null
        // Waiting for the assistant's code is an answer too: the contract it must write to.
        if (j.status === 'done' || j.status === 'failed' || j.status === 'awaiting_code' || Date.now() >= deadline) return view(j)
        await new Promise((r) => setTimeout(r, 400))
      }
    },

    /** Jobs that ended today for `userId` — for the optional daily quota. */
    countToday(userId) {
      const start = new Date()
      start.setHours(0, 0, 0, 0)
      // An audit changes nothing and its rule half costs nothing, and a fill calls
      // no model at all: neither is a design.
      return [...jobs.values()].filter((j) => j.userId === userId && j.createdAt >= start.getTime() && !FREE_KINDS.has(j.request?.kind)).length
    },

    readShot,

    /**
     * The free check an administrator can run: Chromium starts, this build's
     * runner page loads, a fixed screen renders and is photographed. No model,
     * no account, no token — it costs nothing and proves every part that is not
     * a model call. Returns the PNG.
     */
    async check() {
      const why = availability()
      if (!why.available) throw Object.assign(new Error(why.reason), { code: why.reason })
      let context = null
      try {
        const opened = await openPage(null)
        context = opened.context
        await ready(opened.page)
        return (await photograph(opened.page, { code: CHECK_SCREEN, w: 960, h: 540, caps: [] })).png
      } finally {
        await context?.close().catch(() => {})
        armIdle()
      }
    },

    /**
     * Photograph a screen that already exists (`get_screenshot`). The caller
     * has read the code from the account's own data; nothing here needs a
     * token — the preview loads /vendor and the image library's public bytes,
     * and the network rule still applies to everything else. Returns the shot's
     * hash; a screen photographed before, unchanged, costs nothing.
     */
    async photographCode(spec) {
      const why = availability()
      if (!why.available) throw Object.assign(new Error(why.reason), { code: why.reason })
      const key = crypto
        .createHash('sha256')
        .update(JSON.stringify([spec.code, spec.w, spec.h, spec.caps || []]))
        .digest('hex')
      const known = codeShots.get(key)
      if (known && readShot(known, 'jpg')) return known
      const run = photoQueue.then(async () => {
        let context = null
        try {
          const opened = await openPage(null)
          context = opened.context
          await ready(opened.page)
          const shot = await photograph(opened.page, { code: spec.code, w: spec.w, h: spec.h, caps: spec.caps || [] })
          const hash = saveShot(shot.png, shot.jpeg, shot.html)
          codeShots.set(key, hash)
          if (codeShots.size > MAX_SHOTS) codeShots.delete(codeShots.keys().next().value)
          return hash
        } finally {
          await context?.close().catch(() => {})
          armIdle()
        }
      })
      photoQueue = run.catch(() => {})
      return run
    },

    /**
     * Visit a screen that exists, from top to bottom (visit.js), for Polish to
     * look at. Like `photographCode`: no token, no model, the network rule on
     * everything — and nothing kept.
     */
    async visitCode(spec, opts = {}) {
      const why = availability()
      if (!why.available) throw Object.assign(new Error(why.reason), { code: why.reason })
      const run = visitQueue.then(async () => {
        try {
          return await visitPage(
            { open: (o) => openPage(null, 'fr-FR', o), ready, filmFile: d.filmFile, tmpDir: path.join(d.dataDir, 'mcp-visits') },
            spec,
            opts,
          )
        } finally {
          armIdle()
        }
      })
      visitQueue = run.catch(() => {})
      return run
    },

    readExport,

    /**
     * One file of a screen that exists (`export_screen`): the Download dialog's
     * own exporters, run in the runner's page. No model, no token — like
     * `photographCode`, the capture needs only /vendor and the library's public
     * bytes. Shares the photographs' queue: one page of the warm browser at a
     * time. Returns the export's hash; an unchanged screen asked for twice in
     * the same format costs nothing.
     */
    async exportCode(spec) {
      const why = availability()
      if (!why.available) throw Object.assign(new Error(why.reason), { code: why.reason })
      const screen = spec.screen || {}
      const key = crypto
        .createHash('sha256')
        .update(JSON.stringify(['export', spec.kind, spec.lang || 'fr', screen.code, screen.name, screen.page, screen.fold, screen.w, screen.h, screen.caps || []]))
        .digest('hex')
      if (readExport(key)) return key
      const run = photoQueue.then(async () => {
        let context = null
        const timer = setTimeout(() => void context?.close().catch(() => {}), EXPORT_TIMEOUT_MS)
        timer.unref?.()
        try {
          const opened = await openPage(null, spec.lang === 'en' ? 'en-US' : 'fr-FR')
          context = opened.context
          await ready(opened.page)
          const out = await opened.page.evaluate((x) => window.__mockyRunner.exportScreen(x), { screen, kind: spec.kind, lang: spec.lang })
          const ext = String(out?.filename || '').split('.').pop()?.toLowerCase()
          if (!EXPORT_TYPES[ext] || typeof out?.base64 !== 'string') throw new Error('the export made no file')
          saveExport(key, ext, Buffer.from(out.base64, 'base64'), {
            filename: String(out.filename).slice(0, 160),
            pages: Number(out.pages) || 1,
            notices: Array.isArray(out.notices) ? out.notices.map((n) => String(n).slice(0, 40)).slice(0, 20) : [],
          })
          return key
        } finally {
          clearTimeout(timer)
          await context?.close().catch(() => {})
          armIdle()
        }
      })
      photoQueue = run.catch(() => {})
      return run
    },

    /**
     * The pre-export check of a document that exists (`check_document`): the
     * Download dialog's own measurement, run in the runner's page. No model, no
     * token, no file, nothing written — like `exportCode`, and on the same
     * queue. An unchanged document asked twice is measured once.
     */
    async checkCode(spec) {
      const why = availability()
      if (!why.available) throw Object.assign(new Error(why.reason), { code: why.reason })
      const screen = spec.screen || {}
      const key = crypto
        .createHash('sha256')
        .update(JSON.stringify(['check', spec.lang || 'fr', screen.code, screen.page, screen.fold, screen.caps || []]))
        .digest('hex')
      const known = checks.get(key)
      if (known) return known
      const run = photoQueue.then(async () => {
        let context = null
        const timer = setTimeout(() => void context?.close().catch(() => {}), EXPORT_TIMEOUT_MS)
        timer.unref?.()
        try {
          const opened = await openPage(null, spec.lang === 'en' ? 'en-US' : 'fr-FR')
          context = opened.context
          await ready(opened.page)
          const out = cleanCheck(await opened.page.evaluate((x) => window.__mockyRunner.checkDocument(x), { screen, lang: spec.lang }))
          checks.set(key, out)
          if (checks.size > MAX_SHOTS) checks.delete(checks.keys().next().value)
          return out
        } finally {
          clearTimeout(timer)
          await context?.close().catch(() => {})
          armIdle()
        }
      })
      photoQueue = run.catch(() => {})
      return run
    },

    /** Whether this account has a design being made right now — the admin's "MCP" chip. */
    isBusy(userId) {
      for (const j of jobs.values()) if (j.userId === userId && LIVE.has(j.status)) return true
      return false
    },

    /**
     * The browser itself, for the one caller that is not a job: Muse's site
     * reader (server/muse/fetch/site-reader.js), which opens pages of the WEB
     * through a proxy of its own and never Mocky's. Unlike a job it needs no
     * HTTPS origin and no build — only a Chromium.
     */
    browser: ensureBrowser,
    browserDone: armIdle,

    status: () => ({ ...availability(), running, queued: queue.length, browser: Boolean(browser?.isConnected()) }),
    async shutdown() {
      if (idleTimer) clearTimeout(idleTimer)
      await browser?.close().catch(() => {})
    },
  }
}

/** The kinds that do not count as a design against the daily quota. */
const FREE_KINDS = new Set(['audit', 'fill'])

const str = (v, n) => String(v ?? '').slice(0, n)
const strs = (v, n, each) => (Array.isArray(v) ? v.slice(0, n).map((x) => str(x, each)) : [])
const count = (v) => Math.max(0, Math.floor(Number(v) || 0))

/** What a page reports, re-read as data: shapes and lengths the tools can print. */
export function cleanTranslate(t) {
  return { lang: str(t?.lang, 10), total: count(t?.total), written: count(t?.written), kept: count(t?.kept) }
}
export function cleanFill(f) {
  return { into: f?.into === 'here' ? 'here' : 'copy', written: strs(f?.written, 40, 80), refused: strs(f?.refused, 20, 200), unknown: strs(f?.unknown, 20, 60) }
}
export function cleanPack(p) {
  const captions = {}
  for (const n of ['instagram', 'facebook', 'linkedin']) {
    const c = p?.captions?.[n]
    if (c && typeof c.text === 'string' && c.text.trim()) captions[n] = { text: str(c.text, 3000), hashtags: strs(c.hashtags, 30, 61) }
  }
  return { captions, alts: count(p?.alts), pieces: count(p?.pieces) }
}
export function cleanCheck(c) {
  const STATUS = new Set(['ok', 'info', 'warn', 'na'])
  return {
    pages: count(c?.pages),
    checks: (Array.isArray(c?.checks) ? c.checks : []).slice(0, 12).map((x) => ({
      id: str(x?.id, 20),
      label: str(x?.label, 80),
      status: STATUS.has(x?.status) ? x.status : 'info',
      notes: strs(x?.notes, 12, 400),
    })),
  }
}

/** What leaves the runner: never the request's internals beyond what the caller sent. */
function view(j) {
  return {
    id: j.id,
    status: j.status,
    progress: j.progress,
    // The language the request was written in, so a later get_design answers in it.
    lang: j.request?.lang === 'en' ? 'en' : 'fr',
    screenType: j.request?.screenType || null,
    // What the job does, so get_design answers an edit or an audit as one.
    kind: j.request?.kind || 'new',
    engine: j.request?.engine === 'client' ? 'client' : 'mocky',
    // What the assistant must answer, while the page waits for it.
    ...(j.status === 'awaiting_code' && j.contract ? { contract: j.contract } : {}),
    createdAt: j.createdAt,
    startedAt: j.startedAt,
    endedAt: j.endedAt,
    ...(j.result ? { result: j.result } : {}),
    ...(j.error ? { error: j.error } : {}),
  }
}
