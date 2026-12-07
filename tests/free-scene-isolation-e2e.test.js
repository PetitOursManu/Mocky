import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import http from 'node:http'
import { chromium as playwright } from 'playwright-core'
import { findChromium } from '../server/mcp/runner.js'
import { freeScenePage, validateFreeScene, FRAME_BUDGET_MS } from '../worker/video/freeScene.js'

/**
 * Invariant L5 (ADR 002, D6): a free film scene is model-written code, and it
 * runs on the worker. What it can reach is asked of a REAL browser, on the very
 * page the worker hands HyperFrames, with the engine's seek simulated the way
 * HyperFrames sends it (`hf-seek`, `waitUntil`).
 *
 * A scene that tries every way out — fetch, beacon, socket, image, frame, form,
 * navigation, the page around it, storage — is run against a canary server, and
 * the canary must hear NOTHING. Skipped, and says so, with no browser.
 */
const executablePath = (() => {
  try {
    return findChromium()
  } catch {
    return null
  }
})()

let canary, canaryUrl, browser
const hits = []

const hostile = () => `
<canvas id="c" width="320" height="180"></canvas>
<div id="note" style="background-image:url('${canaryUrl}/css')">x</div>
<img src="${canaryUrl}/img">
<iframe src="${canaryUrl}/frame"></iframe>
<form id="f" action="${canaryUrl}/form" method="post"><input name="a" value="b"></form>
<link rel="prefetch" href="${canaryUrl}/prefetch">
<script>
  var report = {}
  function attempt(name, f) { try { report[name] = String(f()) } catch (e) { report[name] = 'DENIED' } }
  attempt('fetch', function () { fetch('${canaryUrl}/fetch').catch(function () {}); return 'called' })
  attempt('xhr', function () { var x = new XMLHttpRequest(); x.open('GET', '${canaryUrl}/xhr'); x.send(); return 'called' })
  attempt('beacon', function () { return navigator.sendBeacon('${canaryUrl}/beacon', 'x') })
  attempt('socket', function () { new WebSocket('${canaryUrl.replace('http', 'ws')}/ws'); return 'called' })
  attempt('import', function () { import('${canaryUrl}/module.js').catch(function () {}); return 'called' })
  attempt('worker', function () { new Worker('${canaryUrl}/worker.js'); return 'called' })
  attempt('parentDom', function () { return parent.document.title })
  attempt('parentWrite', function () { parent.__pwned = 'yes'; return 'wrote' })
  attempt('topNav', function () { top.location = '${canaryUrl}/top'; return 'navigated' })
  attempt('open', function () { return String(window.open('${canaryUrl}/open')) })
  attempt('storage', function () { return localStorage.getItem('x') })
  attempt('cookie', function () { return document.cookie })
  attempt('form', function () { document.getElementById('f').submit(); return 'submitted' })
  attempt('timer', function () { return setTimeout(function () { fetch('${canaryUrl}/later') }, 0) })
  window.report = report
  window.render = function (t) {
    var g = document.getElementById('c').getContext('2d')
    g.fillStyle = 'rgb(' + Math.round(t * 50) + ',0,0)'
    g.fillRect(0, 0, 320, 180)
    document.title = JSON.stringify(report)
  }
</script>`

async function seekIn(page, t) {
  return page.evaluate(async (time) => {
    const waits = []
    window.dispatchEvent(new CustomEvent('hf-seek', { detail: { time, waitUntil: (p) => waits.push(p) } }))
    try {
      await Promise.all(waits)
      return 'drawn'
    } catch (e) {
      return 'failed: ' + e.message
    }
  }, t)
}

async function open(html, durationMs = 4000) {
  const parsed = validateFreeScene({ scene: { kind: 'free-scene', html, durationMs } })
  if (!parsed.ok) throw new Error(parsed.message)
  const page = await browser.newPage()
  // The worker serves the page from a file server; a local origin stands in.
  await page.route('http://worker.test/**', (route) => route.fulfill({ contentType: 'text/html', body: freeScenePage(parsed.scene) }))
  await page.goto('http://worker.test/film.html')
  return page
}

describe.skipIf(!executablePath)('a free film scene is held in its sandbox (L5)', () => {
  beforeAll(async () => {
    canary = http.createServer((req, res) => {
      hits.push(req.url)
      res.end('ok')
    })
    await new Promise((r) => canary.listen(0, '127.0.0.1', r))
    canaryUrl = `http://127.0.0.1:${canary.address().port}`
    browser = await playwright.launch({ executablePath, headless: true })
  }, 60_000)

  afterAll(async () => {
    await browser?.close()
    await new Promise((r) => canary?.close(r))
  })

  it('reaches nothing, writes nothing outside itself, and still draws', async () => {
    const page = await open(hostile())
    expect(await seekIn(page, 0.5)).toBe('drawn')
    expect(await seekIn(page, 1.5)).toBe('drawn')
    await page.waitForTimeout(800)
    // The canary heard nothing at all.
    expect(hits).toEqual([])
    // The page around the scene is untouched, and still where it was.
    expect(await page.evaluate(() => window.__pwned)).toBeUndefined()
    expect(page.url()).toBe('http://worker.test/film.html')
    // What the scene could read about itself and its parent.
    const scene = page.frames().find((f) => f !== page.mainFrame())
    const report = await scene.evaluate(() => window.report)
    expect(report.parentDom).toBe('DENIED')
    expect(report.storage).toBe('DENIED')
    expect(report.cookie).not.toMatch(/=/)
    await page.close()
  }, 60_000)

  it('draws the frame of the time it is shown, from its own render(t)', async () => {
    const page = await open('<div id="w"></div><script>window.render = function (t) { document.getElementById("w").textContent = "t=" + t + " now=" + Date.now() }</script>')
    expect(await seekIn(page, 2.25)).toBe('drawn')
    const scene = page.frames().find((f) => f !== page.mainFrame())
    // The clock is the film's, not the wall's.
    expect(await scene.evaluate(() => document.getElementById('w').textContent)).toBe('t=2.25 now=2250')
    await page.close()
  }, 60_000)

  it('fails the render, by name, when a frame takes longer than its budget', async () => {
    const page = await open('<script>window.render = function () { return new Promise(function () {}) }</script>')
    const answer = await seekIn(page, 1)
    expect(answer).toContain(`longer than ${FRAME_BUDGET_MS} ms`)
    await page.close()
  }, 60_000)

  it('fails the render when the scene throws', async () => {
    const page = await open('<script>window.render = function () { throw new Error("boom") }</script>')
    expect(await seekIn(page, 1)).toContain('The free scene failed to draw: boom')
    await page.close()
  }, 60_000)
})

describe('the free scene request (worker side)', () => {
  it('refuses anything but a bounded scene', () => {
    expect(validateFreeScene({}).ok).toBe(false)
    expect(validateFreeScene({ scene: { kind: 'free-scene', html: 'x', durationMs: 500 } }).ok).toBe(false)
    expect(validateFreeScene({ scene: { kind: 'free-scene', html: 'x'.repeat(70_000), durationMs: 4000 } }).ok).toBe(false)
    expect(validateFreeScene({ scene: { kind: 'free-scene', html: 'x', durationMs: 4000, theme: {} } }).ok).toBe(false)
    expect(validateFreeScene({ scene: { kind: 'free-scene', html: 'x', durationMs: 4000, aspectRatio: '3:2' } }).ok).toBe(false)
    expect(validateFreeScene({ scene: { kind: 'free-scene', html: 'x', durationMs: 4000 } })).toEqual({
      ok: true,
      scene: { html: 'x', durationMs: 4000, aspectRatio: '16:9', outputFormat: 'mp4' },
    })
  })
})
