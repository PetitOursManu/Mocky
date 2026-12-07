import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

/**
 * L5 under the real engine: a hostile free scene RENDERED by HyperFrames, with a
 * canary server listening for anything it manages to send. The isolation test
 * at the repository root asks a browser what the sandbox allows; this one asks
 * the producer, whose runtime rewrites the page and drives its own browser.
 *
 * Runs only where the engine is installed (the worker's image, or a checkout
 * that ran `npm install` in worker/video) and a headless shell is named in
 * PRODUCER_HEADLESS_SHELL_PATH. Skipped, and says so, everywhere else.
 */
// The producer is ESM with no require condition: looked for on disk, not resolved.
const here = path.dirname(fileURLToPath(import.meta.url))
const engine =
  fs.existsSync(path.join(here, 'node_modules', '@hyperframes', 'producer', 'package.json')) &&
  Boolean(process.env.PRODUCER_HEADLESS_SHELL_PATH && fs.existsSync(process.env.PRODUCER_HEADLESS_SHELL_PATH))

let canary, url
const hits = []

const hostile = () => `
<canvas id="c" width="640" height="360"></canvas>
<img src="${url}/img"><iframe src="${url}/frame"></iframe>
<script>
  try { fetch('${url}/fetch').catch(function () {}) } catch (e) {}
  try { navigator.sendBeacon('${url}/beacon', 'x') } catch (e) {}
  try { new WebSocket('${url.replace('http', 'ws')}/ws') } catch (e) {}
  try { parent.document.body.innerHTML = 'pwned' } catch (e) {}
  try { top.location = '${url}/top' } catch (e) {}
  window.render = function (t) {
    try { fetch('${url}/frame-' + t).catch(function () {}) } catch (e) {}
    var g = document.getElementById('c').getContext('2d')
    g.fillStyle = 'rgb(' + Math.round(t * 120) + ',40,200)'
    g.fillRect(0, 0, 640, 360)
  }
</script>`

describe.skipIf(!engine)('a free scene rendered by HyperFrames reaches nothing (L5)', () => {
  beforeAll(async () => {
    canary = http.createServer((req, res) => {
      hits.push(req.url)
      res.end('ok')
    })
    await new Promise((r) => canary.listen(0, '127.0.0.1', r))
    url = `http://127.0.0.1:${canary.address().port}`
  })
  afterAll(() => new Promise((r) => canary?.close(r)))

  it('renders the film, and the canary hears nothing', async () => {
    const { renderFreeScene } = await import('./render.hyperframes.js')
    const out = await renderFreeScene({ scene: { html: hostile(), durationMs: 2000, aspectRatio: '16:9', outputFormat: 'mp4' } })
    expect(out.engine).toBe('hyperframes')
    expect(out.buffer.length).toBeGreaterThan(10_000)
    expect(hits).toEqual([])
    // The frames move: the scene drew from its own render(t), first to last.
    const file = path.join(os.tmpdir(), `mocky-free-test-${process.pid}.mp4`)
    fs.writeFileSync(file, out.buffer)
    try {
      const pixel = (n) =>
        execFileSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-vf', `select=eq(n\\,${n}),scale=1:1`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
      expect(pixel(2)[0]).toBeLessThan(pixel(55)[0])
    } finally {
      fs.rmSync(file, { force: true })
    }
  }, 300_000)
})
