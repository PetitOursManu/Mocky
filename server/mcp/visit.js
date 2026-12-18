/**
 * A VISIT of a screen: the page opened live in the runner's Chromium, scrolled
 * from top to bottom like a visitor would, and photographed at each stop.
 *
 * Polish looks at these pictures (src/lib/visualCheck.ts). A full-page
 * screenshot would not do: it is ONE instant, with the scroll at zero. A clip
 * that advances with the wheel (`ScrollSequence`) stays on its first frame, an
 * entrance that waits for its section never starts, a pinned section shows three
 * empty screens of travel — and a judge shown that picture reports as broken
 * exactly what works. So the page is SCROLLED, in small steps, animations on,
 * and each picture waits for what it shows to have arrived.
 *
 * Nothing here is kept: the pictures are answered and forgotten (M2).
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

/** The most pictures of one page. Past this they are spread over its length. */
export const MAX_STOPS = 12
/** A visit answers with what it has by then: a proxy in front of Mocky often cuts at 100 s. */
export const VISIT_BUDGET_MS = 50_000
/** How long the first picture may wait for the page to have loaded, and each next one. */
const FIRST_QUIET_MS = 8_000
const NEXT_QUIET_MS = 2_500
/** An entrance takes 0.5 to 0.8 s: a picture taken sooner catches it half-way. */
const SETTLE_MS = 800

/**
 * Where to stop. Every 0.9 of a screen — and inside a PINNED stretch (a scroll
 * video, a gallery that slides sideways) three or four stops from its start to
 * its end, whatever its length: the page does not move there, only what the
 * scroll drives does, and a 500vh sequence would otherwise eat every picture.
 *
 * @param {{ height: number, vh: number, pinned?: {top:number,bottom:number}[], max?: number }} p
 * @returns {{ y: number, pinned: number | null }[]}  `pinned`: 0..1 through the stretch
 */
export function planStops({ height, vh, pinned = [], max = MAX_STOPS }) {
  const end = Math.max(0, Math.round(height - vh))
  const merged = []
  for (const p of [...pinned].sort((a, b) => a.top - b.top)) {
    const top = Math.max(0, Math.min(end, p.top))
    const bottom = Math.max(0, Math.min(end, p.bottom))
    if (bottom - top < vh * 0.5) continue
    const last = merged[merged.length - 1]
    if (last && top <= last.bottom) last.bottom = Math.max(last.bottom, bottom)
    else merged.push({ top, bottom })
  }
  const stops = [{ y: 0, pinned: null }]
  /** Walk down to `to`, which is a stop itself. A short last step replaces the stop before it: the bottom is always seen. */
  const walk = (to, through) => {
    let y = stops[stops.length - 1].y
    while (to - y > vh * 1.1) stops.push({ y: Math.round((y += vh * 0.9)), pinned: null })
    const last = stops[stops.length - 1]
    if (to - last.y < vh * 0.2 && last.pinned === null && (last.y > 0 || through !== null)) stops.pop()
    if (stops[stops.length - 1]?.y !== to) stops.push({ y: to, pinned: through })
  }
  for (const p of merged) {
    walk(p.top, 0)
    const n = Math.min(4, Math.max(3, Math.ceil((p.bottom - p.top) / vh) + 1))
    for (let i = 1; i < n; i++) stops.push({ y: Math.round(p.top + ((p.bottom - p.top) * i) / (n - 1)), pinned: i / (n - 1) })
  }
  if (end > stops[stops.length - 1].y) walk(end, null)
  if (stops.length <= max) return stops
  const out = []
  for (let i = 0; i < max; i++) out.push(stops[Math.round((i * (stops.length - 1)) / (max - 1))])
  return out
}

/**
 * Runs IN the page (serialised by Playwright): what scrolls, how tall it is, and
 * the stretches where the page stays still while the scroll drives something.
 * An app shell scrolls in a box of its own, so the largest scrolling box stands
 * in when the document itself does not move.
 */
function readPage() {
  const vh = window.innerHeight
  const vw = window.innerWidth
  const root = document.scrollingElement || document.documentElement
  let el = root
  if (root.scrollHeight <= vh + 8) {
    let area = 0.35 * vw * vh
    for (const n of document.querySelectorAll('body, body *')) {
      if (n.scrollHeight <= n.clientHeight + 40) continue
      const o = getComputedStyle(n).overflowY
      if (o !== 'auto' && o !== 'scroll') continue
      if (n.clientWidth * n.clientHeight > area) {
        area = n.clientWidth * n.clientHeight
        el = n
      }
    }
  }
  window.__mockyVisitScroller = el
  const box = el === root ? 0 : el.getBoundingClientRect().top
  const view = el === root ? vh : el.clientHeight
  const pinned = []
  for (const n of document.querySelectorAll('body *')) {
    if (getComputedStyle(n).position !== 'sticky' || !n.parentElement) continue
    const r = n.getBoundingClientRect()
    // Full-width and most of a screen tall: a section that holds the page, not
    // a header and not a sidebar — which is pinned for the whole page.
    if (r.height < view * 0.6 || r.width < vw * 0.6) continue
    const p = n.parentElement.getBoundingClientRect()
    const top = p.top - box + el.scrollTop
    if (p.height - r.height > view * 0.5) pinned.push({ top, bottom: top + p.height - r.height })
  }
  return { height: el.scrollHeight, vh: view, pinned: pinned.slice(0, 20) }
}

/** Runs IN the page: scroll to `y`, at once — a smooth scroll would still be on its way. */
function scrollToIn(y) {
  const el = window.__mockyVisitScroller || document.scrollingElement || document.documentElement
  el.scrollTo({ top: y, behavior: 'instant' })
  return el.scrollTop
}

/** Runs IN the page: where the scroll is, and the films in view that show nothing. */
function readView() {
  const el = window.__mockyVisitScroller || document.scrollingElement || document.documentElement
  const vw = window.innerWidth
  const vh = window.innerHeight
  const unplayed = []
  for (const v of document.querySelectorAll('video')) {
    const r = v.getBoundingClientRect()
    if (r.width < 40 || r.height < 40 || r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue
    if (v.readyState >= 2 && !v.error) continue
    // In hundredths of the picture: the judge sees it at another size.
    unplayed.push({
      left: Math.max(0, Math.round((r.left / vw) * 100)),
      top: Math.max(0, Math.round((r.top / vh) * 100)),
      right: Math.min(100, Math.round((r.right / vw) * 100)),
      bottom: Math.min(100, Math.round((r.bottom / vh) * 100)),
    })
  }
  return { y: Math.round(el.scrollTop), unplayed }
}

/** Whether this Chromium can play an .mp4: Playwright's own builds leave H.264 out. */
function playsMp4() {
  return document.createElement('video').canPlayType('video/mp4; codecs="avc1.42E01E"') !== ''
}

const FILM_PATH = /^\/api\/video\/([a-f0-9]{64})$/

/**
 * A film as WebM, for a Chromium that cannot play the .mp4 (see `playsMp4`): a
 * small, short copy made with the ffmpeg the image already has, so the picture
 * shows the film instead of the black box a judge would report as broken.
 * Null when it cannot be made; the judge is then told which area to ignore.
 */
export async function filmAsWebm(file, dir, exec = execFileAsync) {
  const out = path.join(dir, `${crypto.randomBytes(8).toString('hex')}.webm`)
  try {
    await exec(
      'ffmpeg',
      ['-hide_banner', '-loglevel', 'error', '-nostdin', '-i', file, '-t', '10', '-an', '-vf', 'fps=12,scale=w=min(960\\,iw):h=-2',
        '-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '1500k', '-y', out],
      { timeout: 25_000, maxBuffer: 1024 * 1024 },
    )
    return fs.readFileSync(out)
  } catch {
    return null
  } finally {
    fs.rmSync(out, { force: true })
  }
}

/** The window a visitor would have at this width: a page is read through it, whatever its own height. */
export function visitViewport(w, h, page) {
  // A document is read a page at a time.
  if (page) return { width: w, height: Math.min(Math.max(h, 400), 1600) }
  return { width: w, height: w >= 1000 ? 900 : w >= 600 ? 1024 : 844 }
}

/**
 * One visit.
 *
 * @param {object} d
 * @param {(opts: object) => Promise<{context: any, page: any}>} d.open   a page of the runner's browser, no token
 * @param {(page: any) => Promise<void>} d.ready    loads runner.html in it
 * @param {(hash: string) => string|null} [d.filmFile]   a stored film's path
 * @param {string} d.tmpDir
 * @param {{ code: string, caps: string[], w: number, h: number, page?: boolean, animations?: boolean }} spec
 * @param {{ signal?: AbortSignal, forceWebm?: boolean }} [opts]
 * @returns {Promise<{ height: number, viewport: {width:number,height:number}, shots: {jpeg: Buffer, y: number, pinned: number|null, unplayed: object[]}[] }>}
 */
export async function visitPage(d, spec, opts = {}) {
  // Left while it waited for another visit to end.
  if (opts.signal?.aborted) throw Object.assign(new Error('aborted'), { code: 'aborted' })
  const viewport = visitViewport(spec.w, spec.h, spec.page)
  let webm = false
  const films = new Map()
  const answer = async (url) => {
    const m = webm && d.filmFile ? FILM_PATH.exec(url.pathname) : null
    const file = m ? d.filmFile(m[1]) : null
    if (!file) return null
    if (!films.has(m[1])) films.set(m[1], filmAsWebm(file, d.tmpDir))
    const body = await films.get(m[1])
    return body ? { status: 200, contentType: 'video/webm', body } : null
  }
  /*
   * At ONE device pixel per CSS pixel, whatever size the pictures end up.
   *
   * The pictures used to be made small here, with a device scale factor of
   * 1040 / width (0.8125 for a desktop). Chrome does not agree with itself on
   * what that means: Chrome for Testing 158 shrinks the picture of a 1280 × 900
   * page, the Chrome stable of CI's Ubuntu laid the PAGE out larger instead —
   * about 1575 × 1108 CSS px in a 1280 × 900 window. The visit then looked at a
   * screen at a width it was never asked for, past its breakpoints, and stopped
   * 209 px short of its foot (tests/mcp-runner-e2e.test.js failed on main with
   * 3191 for 3400, the bottom of a 900-tall window over 4300 px). The pictures
   * are made small where nothing is laid out: in the browser that composes them
   * (src/lib/visit.ts, `SHOT_MAX_WIDTH`).
   */
  const { context, page } = await d.open({ answer })
  const abort = () => void context.close().catch(() => {})
  opts.signal?.addEventListener('abort', abort, { once: true })
  try {
    fs.mkdirSync(d.tmpDir, { recursive: true })
    const inflight = new Set()
    page.on('request', (r) => inflight.add(r))
    page.on('requestfinished', (r) => inflight.delete(r))
    page.on('requestfailed', (r) => inflight.delete(r))
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    /** Until nothing has been loading for 400 ms, or `max`. A film streams for as long as it plays: it is not waited for. */
    const quiet = async (max) => {
      const until = Date.now() + max
      let since = Date.now()
      while (Date.now() < until) {
        if ([...inflight].some((r) => r.resourceType() !== 'media')) since = Date.now()
        else if (Date.now() - since >= 400) return
        await wait(80)
      }
    }
    await page.setViewportSize(viewport)
    await d.ready(page)
    webm = opts.forceWebm === true || !(await page.evaluate(playsMp4))
    await page.evaluate((x) => window.__mockyRunner.visit(x), { code: spec.code, caps: spec.caps || [], animations: spec.animations !== false })
    const frame = await (await page.waitForSelector('#visit')).contentFrame()
    const started = Date.now()
    await quiet(FIRST_QUIET_MS)
    await wait(SETTLE_MS)
    const read = await frame.evaluate(readPage)
    const stops = planStops(read)
    const shots = []
    let at = 0
    let last = ''
    for (const stop of stops) {
      if (shots.length && Date.now() - started > VISIT_BUDGET_MS) break
      // In steps, like a wheel: a page that answers the scroll is given one.
      const steps = Math.min(12, Math.ceil(Math.abs(stop.y - at) / (read.vh * 0.12)))
      for (let i = 1; i <= steps; i++) {
        await frame.evaluate(scrollToIn, at + ((stop.y - at) * i) / steps)
        await wait(35)
      }
      at = stop.y
      if (steps) {
        await wait(SETTLE_MS)
        await quiet(NEXT_QUIET_MS)
      }
      const view = await frame.evaluate(readView)
      const jpeg = await page.screenshot({ type: 'jpeg', quality: 72, timeout: 15_000 })
      // The same picture twice says nothing more (a page that does not scroll that far).
      const hash = crypto.createHash('sha256').update(jpeg).digest('hex')
      if (hash === last) continue
      last = hash
      shots.push({ jpeg, y: view.y, pinned: stop.pinned, unplayed: view.unplayed })
    }
    return { height: Math.round(read.height), viewport, shots }
  } finally {
    opts.signal?.removeEventListener('abort', abort)
    await context.close().catch(() => {})
  }
}
