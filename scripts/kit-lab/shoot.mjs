#!/usr/bin/env node
/**
 * The kit lab's runner: photographs a demo screen in the REAL preview frame, at
 * chosen instants and after chosen gestures. See README.md beside it.
 *
 *   node scripts/kit-lab/shoot.mjs <pack-id>/<name> [more demos…] --out <dir>
 *        [--w 1280 --h 800] [--dpr 1] [--anim 0|1] [--reduced] [--matrix]
 *        [--times 0,200,600,1500] [--steps <file.json | inline json>]
 *        [--capture [full|thumb|both]] [--caps a,b] [--prefix p-]
 *        [--base http://localhost:5173] [--verbose]
 *   node scripts/kit-lab/shoot.mjs --url <https://…> --out <dir> [same timing flags] [--settle 800]
 *
 * Needs the Vite dev server already running (`npm run dev`); this script never
 * starts or stops it. One browser per invocation, one fresh context per demo
 * and variant, so nothing (hover state, scroll, storage) leaks between shots.
 */
import { chromium } from 'playwright-core'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

// ---------------------------------------------------------------- arguments

const FLAGS_WITH_VALUE = new Set(['out', 'w', 'h', 'dpr', 'anim', 'times', 'steps', 'caps', 'prefix', 'base', 'url', 'settle', 'browser', 'timeout', 'clip'])
function parseArgs(argv) {
  const opts = { demos: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) {
      opts.demos.push(a)
      continue
    }
    let [key, inline] = a.slice(2).split(/=(.*)/s)
    if (FLAGS_WITH_VALUE.has(key)) {
      const v = inline ?? argv[++i]
      if (v === undefined) die(`--${key} needs a value`)
      opts[key] = v
    } else if (key === 'capture') {
      // Optional value: `--capture`, `--capture thumb`, `--capture=both`.
      const next = inline ?? (['full', 'thumb', 'both'].includes(argv[i + 1]) ? argv[++i] : 'full')
      opts.capture = next
    } else if (['reduced', 'matrix', 'verbose', 'help'].includes(key)) {
      opts[key] = inline === undefined ? true : inline !== '0' && inline !== 'false'
    } else {
      die(`unknown flag --${key} (see scripts/kit-lab/README.md)`)
    }
  }
  return opts
}

function die(msg) {
  console.error(`kit-lab: ${msg}`)
  process.exit(2)
}

const opts = parseArgs(process.argv.slice(2))
if (opts.help || (!opts.demos.length && !opts.url)) {
  console.log(readFileSync(new URL('./README.md', import.meta.url), 'utf8'))
  process.exit(opts.help ? 0 : 2)
}
if (!opts.out) die('--out <dir> is required')
if (opts.capture && !['full', 'thumb', 'both'].includes(opts.capture)) die('--capture takes full, thumb or both')

const W = Number(opts.w ?? 1280)
const H = Number(opts.h ?? 800)
const DPR = Number(opts.dpr ?? 1)
const BASE = (opts.base ?? 'http://localhost:5173').replace(/\/+$/, '')
const READY_TIMEOUT = Number(opts.timeout ?? 30000)
const VERBOSE = !!opts.verbose
const OUT = resolve(opts.out)
mkdirSync(OUT, { recursive: true })

function parseSteps(raw) {
  if (!raw) return null
  const text = existsSync(raw) ? readFileSync(raw, 'utf8') : raw
  let steps
  try {
    steps = JSON.parse(text)
  } catch (e) {
    die(`--steps is neither a JSON file nor inline JSON: ${e.message}`)
  }
  if (!Array.isArray(steps)) die('--steps must be a JSON array of step objects')
  return steps
}
const STEPS = parseSteps(opts.steps)
/** `0,200,600` and ranges: `0-1000/100` is every 100 ms from 0 to 1000 inclusive. */
function parseTimes(raw) {
  const out = []
  for (const tok of String(raw).split(',').map((s) => s.trim()).filter(Boolean)) {
    const m = /^(\d+)-(\d+)\/(\d+)$/.exec(tok)
    if (m) {
      const [a, b, step] = m.slice(1).map(Number)
      if (!step || b < a) die(`--times range "${tok}" must be start-end/step with end >= start`)
      for (let t = a; t <= b; t += step) out.push(t)
    } else out.push(Number(tok))
  }
  return out
}
const TIMES = opts.times ? parseTimes(opts.times) : STEPS ? [] : [0, 300, 1500]
if (TIMES.some((t) => !Number.isFinite(t) || t < 0)) die('--times takes non-negative milliseconds, comma-separated (ranges: 0-1000/100)')

// ---------------------------------------------------------------- browser

/**
 * The headless shell Playwright installed, then the full Chromium of the same
 * build, then Edge. playwright-core 1.49.1 would look for its OWN build number,
 * which is not the one installed here, so the path is always given.
 */
function findBrowser() {
  if (opts.browser) return opts.browser
  if (process.env.KIT_LAB_BROWSER) return process.env.KIT_LAB_BROWSER
  const root = join(process.env.LOCALAPPDATA || join(process.env.HOME || '', 'AppData', 'Local'), 'ms-playwright')
  const byBuild = (prefix) => {
    try {
      return readdirSync(root)
        .filter((d) => d.startsWith(prefix + '-'))
        .sort((a, b) => (a.endsWith('-1243') ? -1 : b.endsWith('-1243') ? 1 : Number(b.split('-').pop()) - Number(a.split('-').pop())))
    } catch {
      return []
    }
  }
  const candidates = [
    ...byBuild('chromium_headless_shell').map((d) => join(root, d, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe')),
    ...byBuild('chromium').map((d) => join(root, d, 'chrome-win64', 'chrome.exe')),
    ...byBuild('chromium').map((d) => join(root, d, 'chrome-win', 'chrome.exe')),
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  ]
  const found = candidates.find((p) => existsSync(p))
  if (!found) die(`no browser found (looked in ${root} and for Edge); pass --browser <exe>`)
  return found
}

// ---------------------------------------------------------------- logging

const NOISE = [/cdn\.tailwindcss\.com should not be used in production/i, /^\[vite\]/, /Download the React DevTools/i]
let failed = false

/** A stack of fifty Babel frames buries the one line that matters. */
function clip(text, lines = 8) {
  const all = String(text).split('\n')
  if (VERBOSE || all.length <= lines) return all.join('\n')
  return all.slice(0, lines).join('\n') + `\n    … ${all.length - lines} more lines (--verbose)`
}

function attachLogs(page, label, external) {
  page.on('console', (msg) => {
    const type = msg.type()
    const text = msg.text()
    if (!VERBOSE && (external || !['error', 'warning'].includes(type))) return
    if (!VERBOSE && NOISE.some((re) => re.test(text))) return
    // Playwright does not say which frame logged; the lab's own modules come
    // from Vite's paths, everything else (srcdoc, blob:null, /vendor) is the frame.
    const src = msg.location()?.url || ''
    const where = external ? 'page' : /\/(scripts|src|@vite|@fs|@react-refresh|node_modules)\//.test(src) ? 'lab' : 'frame'
    console.log(`  [${label}] console.${type} (${where}): ${clip(text)}`)
  })
  page.on('pageerror', (err) => {
    console.log(`  [${label}] PAGE ERROR: ${clip(err.message)}`)
    if (!external) failed = true
  })
  page.on('requestfailed', (req) => {
    if (external && !VERBOSE) return
    console.log(`  [${label}] request failed: ${req.url()} — ${req.failure()?.errorText}`)
  })
}

// ---------------------------------------------------------------- steps

/** The preview frame, or the page itself in --url mode. */
async function scopeFor(page, isLab, step) {
  if (isLab) {
    const handle = await page.$('#lab-frame')
    return (await handle?.contentFrame()) ?? page.mainFrame()
  }
  if (step && step.frame) {
    const handle = await page.$(step.frame)
    const f = await handle?.contentFrame()
    if (!f) throw new Error(`no iframe matches ${step.frame}`)
    return f
  }
  return page.mainFrame()
}

/**
 * A target is [x, y] in frame pixels (the frame IS the viewport, at 0,0), a CSS
 * selector inside the frame (its centre), or { sel, at: [fx, fy] } — a point
 * inside the element as fractions of its box.
 */
async function pointOf(target, scope) {
  if (Array.isArray(target)) return { x: Number(target[0]), y: Number(target[1]) }
  const sel = typeof target === 'string' ? target : target && target.sel
  if (!sel) throw new Error(`not a target: ${JSON.stringify(target)}`)
  const box = await scope.locator(sel).first().boundingBox({ timeout: 5000 })
  if (!box) throw new Error(`"${sel}" has no box (hidden, or not in the frame)`)
  const [fx, fy] = (typeof target === 'object' && target.at) || [0.5, 0.5]
  return { x: box.x + box.width * fx, y: box.y + box.height * fy }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let mouseAt = { x: 0, y: 0 }

/** Moves the pointer in real time, one event per ~16 ms, so velocity-based gestures see a real speed. */
async function glide(page, to, ms) {
  const from = mouseAt
  const n = Math.max(1, Math.round(ms / 16))
  const start = Date.now()
  for (let i = 1; i <= n; i++) {
    const k = i / n
    await page.mouse.move(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k)
    const due = start + (ms * i) / n
    const left = due - Date.now()
    if (left > 0) await sleep(left)
  }
  mouseAt = to
}

async function runStep(step, ctx) {
  const { page, isLab, shot } = ctx
  const scope = await scopeFor(page, isLab, step)
  const kind = Object.keys(step).find((k) => !['ms', 'at', 'frame', 'hold', 'dx', 'smooth', 'button'].includes(k))
  const v = step[kind]
  switch (kind) {
    case 'wait':
      return sleep(Number(v))
    case 'shot':
      return shot(String(v))
    case 'hover':
    case 'move':
      return glide(page, await pointOf(v, scope), Number(step.ms ?? 150))
    case 'click': {
      const p = await pointOf(v, scope)
      await glide(page, p, Number(step.ms ?? 120))
      return page.mouse.click(p.x, p.y, { button: step.button || 'left' })
    }
    case 'dblclick': {
      const p = await pointOf(v, scope)
      await glide(page, p, Number(step.ms ?? 120))
      return page.mouse.dblclick(p.x, p.y)
    }
    case 'pointerdown': {
      if (v !== true && v != null) await glide(page, await pointOf(v, scope), Number(step.ms ?? 120))
      return page.mouse.down({ button: step.button || 'left' })
    }
    case 'pointerup': {
      if (v !== true && v != null) await glide(page, await pointOf(v, scope), Number(step.ms ?? 120))
      return page.mouse.up({ button: step.button || 'left' })
    }
    case 'drag': {
      // { drag: { from, to, ms, hold } } or { drag: [from, to], ms, hold }
      const spec = Array.isArray(v) && v.length === 2 && typeof v[0] !== 'number' ? { from: v[0], to: v[1] } : v
      const from = await pointOf(spec.from, scope)
      const to = await pointOf(spec.to, scope)
      await glide(page, from, 80)
      await page.mouse.down()
      await glide(page, to, Number(spec.ms ?? step.ms ?? 400))
      // `hold`: stay still before releasing, so a fling reads zero velocity.
      const hold = Number(spec.hold ?? step.hold ?? 0)
      if (hold) await sleep(hold)
      return page.mouse.up()
    }
    case 'wheel': {
      if (step.at) await glide(page, await pointOf(step.at, scope), 80)
      // In notches of at most 100 px, spread over `ms`: one 800 px event is not
      // what a wheel or a trackpad sends, and smooth-scroll code tells.
      const dy = Number(v)
      const dx = Number(step.dx ?? 0)
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(dy), Math.abs(dx)) / 100))
      const gap = Number(step.ms ?? n * 16) / n
      for (let i = 0; i < n; i++) {
        await page.mouse.wheel(dx / n, dy / n)
        await sleep(gap)
      }
      return
    }
    case 'scroll':
      return scope.evaluate(([y, smooth]) => window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'instant' }), [Number(v), !!step.smooth])
    case 'key':
    case 'press':
      return page.keyboard.press(String(v))
    case 'type':
      return page.keyboard.type(String(v), { delay: Number(step.ms ?? 40) })
    case 'scrollTo':
      // The element to the middle of the viewport, as a reader would bring it.
      return scope.locator(String(v)).first().evaluate((el, smooth) => el.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'instant' }), !!step.smooth)
    case 'waitFor':
      return scope.locator(String(v)).first().waitFor({ state: 'visible', timeout: Number(step.ms ?? 5000) })
    case 'eval': {
      const result = await scope.evaluate(String(v))
      console.log(`    = ${JSON.stringify(result)}`)
      return
    }
    default:
      throw new Error(`unknown step ${JSON.stringify(step)}`)
  }
}

// ---------------------------------------------------------------- one run

async function waitReady(page) {
  const deadline = Date.now() + READY_TIMEOUT
  for (;;) {
    try {
      const h = await page.waitForFunction(() => window.__lab && window.__lab.status !== 'loading' && window.__lab.status, null, {
        timeout: Math.max(1000, deadline - Date.now()),
        polling: 'raf',
      })
      return await h.jsonValue()
    } catch (e) {
      // Vite may reload the page once, the first time it optimises a new
      // dependency of the modules the lab imports.
      if (/context was destroyed|navigat/i.test(e.message) && Date.now() < deadline) {
        await page.waitForLoadState('load').catch(() => {})
        continue
      }
      throw e
    }
  }
}

async function run(browser, { label, outDir, prefix, demo, url, anim, reduced, capture }) {
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: DPR,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  })
  const page = await context.newPage()
  const isLab = !url
  attachLogs(page, label, !isLab)
  mouseAt = { x: 0, y: 0 }
  mkdirSync(outDir, { recursive: true })
  const written = []

  let t0
  const shot = async (name) => {
    const file = join(outDir, `${prefix}${name}.png`)
    const at = Math.round(Date.now() - t0)
    if (opts.clip) {
      // One element only (a reference page's live example, a component in a
      // demo): the box at the instant of the shot, never scrolled into view.
      const scope = await scopeFor(page, isLab)
      await scope.locator(opts.clip).first().screenshot({ path: file, animations: 'allow', caret: 'initial', timeout: 5000 })
    } else await page.screenshot({ path: file, animations: 'allow', caret: 'initial' })
    written.push(file)
    console.log(`  shot ${prefix}${name}.png  at ${at} ms (took ${Date.now() - t0 - at} ms)`)
  }
  const checkErrors = async (seen) => {
    if (!isLab) return seen
    const errs = await page.evaluate(() => window.__lab.errors.slice())
    for (const e of errs.slice(seen)) {
      console.log(`  FRAME ERROR: ${clip(e)}`)
      failed = true
    }
    return errs.length
  }

  try {
    if (isLab) {
      const q = new URLSearchParams({ demo, anim: anim ? '1' : '0', w: String(W), h: String(H) })
      if (opts.caps) q.set('caps', opts.caps)
      const target = `${BASE}/scripts/kit-lab/index.html?${q}`
      if (VERBOSE) console.log(`  ${target}`)
      await page.goto(target, { waitUntil: 'load' })
      const status = await waitReady(page)
      const state = await page.evaluate(() => ({ ...window.__lab, lag: window.__lab.readyAt == null ? 0 : performance.now() - window.__lab.readyAt }))
      console.log(`  caps: ${state.caps.join(', ') || '(none)'}`)
      t0 = Date.now() - Math.round(state.lag)
      if (status !== 'ready') {
        console.log(`  FRAME ${status.toUpperCase()}: ${clip(state.error)}`)
        failed = true
        await shot('error')
        return written
      }
    } else {
      await page.goto(url, { waitUntil: 'load', timeout: 60000 })
      await sleep(Number(opts.settle ?? 800))
      t0 = Date.now()
    }

    let seen = 0
    for (const t of TIMES) {
      const left = t0 + t - Date.now()
      if (left > 0) await sleep(left)
      await shot(`t${t}`)
    }
    seen = await checkErrors(seen)
    for (const [i, step] of (STEPS || []).entries()) {
      console.log(`  step ${i + 1}: ${JSON.stringify(step)}`)
      await runStep(step, { page, isLab, shot })
      seen = await checkErrors(seen)
    }

    if (isLab && capture) {
      const kinds = capture === 'both' ? ['full', 'thumb'] : [capture]
      for (const kind of kinds) {
        const name = kind === 'full' ? 'capture' : 'capture-thumb'
        try {
          const dataUrl = await page.evaluate((k) => window.__labCapture(k), kind)
          const file = join(outDir, `${prefix}${name}.png`)
          writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'))
          written.push(file)
          console.log(`  capture ${prefix}${name}.png  (capture.ts → html2canvas over the still copy)`)
        } catch (e) {
          console.log(`  CAPTURE FAILED (${kind}): ${e.message.split('\n')[0]}`)
          failed = true
        }
      }
    }
  } catch (e) {
    console.log(`  RUN FAILED: ${e.message.split('\n')[0]}`)
    failed = true
  } finally {
    await context.close()
  }
  return written
}

// ---------------------------------------------------------------- main

const executablePath = findBrowser()

if (!opts.url) {
  // Before a browser: a missing dev server is the commonest failure, and its
  // Playwright error ("net::ERR_CONNECTION_REFUSED") says nothing about Vite.
  try {
    const r = await fetch(`${BASE}/scripts/kit-lab/index.html`)
    if (!r.ok) die(`${BASE}/scripts/kit-lab/index.html answered ${r.status}`)
  } catch {
    die(`the Vite dev server is not reachable at ${BASE} — start it with \`npm run dev\` (this script never does)`)
  }
}

const variants = opts.matrix
  ? [
      { name: 'anim', anim: true, reduced: false },
      { name: 'still', anim: false, reduced: false },
      { name: 'reduced', anim: true, reduced: true },
    ]
  : [{ name: '', anim: opts.anim !== '0', reduced: !!opts.reduced }]

const started = Date.now()
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: [
    '--disable-dev-shm-usage',
    // server/mcp/runner.js's flags: without them Chromium's Local Network
    // Access checks refuse the opaque frame's /vendor scripts on localhost,
    // and every frame dies with "React failed to load".
    '--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights,PrivateNetworkAccessRespectPreflightResults',
    '--enable-unsafe-swiftshader',
  ],
})
console.log(`kit-lab: ${executablePath.split(/[\\/]/).slice(-2).join('/')}  ${W}×${H}@${DPR}  → ${OUT}`)

try {
  const targets = opts.url ? [{ url: opts.url }] : opts.demos.map((d) => ({ demo: d.replace(/\.jsx$/, '') }))
  for (const t of targets) {
    // Several demos in one call: each gets a folder of its own under --out.
    const outDir = targets.length > 1 ? join(OUT, t.demo.replace(/[\\/]/g, '__')) : OUT
    for (const [vi, v] of variants.entries()) {
      const prefix = (opts.prefix ?? '') + (v.name ? `${v.name}-` : '')
      const label = `${t.demo ?? 'url'}${v.name ? ' ' + v.name : ''}`
      console.log(`\n${label}${v.reduced ? ' (prefers-reduced-motion)' : ''}${t.demo ? `  anim=${v.anim ? 1 : 0}` : `  ${t.url}`}`)
      // The still is the same whatever the variant: taken once, on the first.
      await run(browser, { label, outDir, prefix, demo: t.demo, url: t.url, anim: v.anim, reduced: v.reduced, capture: vi === 0 ? opts.capture : undefined })
    }
  }
} finally {
  await browser.close()
}
console.log(`\n${failed ? 'FAILED' : 'ok'} in ${((Date.now() - started) / 1000).toFixed(1)} s`)
process.exit(failed ? 1 : 0)
