// The worker's HTTP surface: two routes, and the smallest amount of Express
// that can carry a video back.
//
// The client is `server/video/worker.js` in the Mocky repository, and its
// expectations are the specification for everything here:
//
//   GET  /health   200 {ok, version}   — anything else means "unavailable"
//   POST /render   the video bytes     — an empty body is treated as a failure
//
// It reads at most 300 characters of a non-2xx body straight into the sentence
// the user sees, which is why every refusal below is one line of plain text
// rather than JSON or an Express HTML page.
//
// Nothing here imports Remotion — and neither do `validate.js` and
// `remotion/composition.js`, which is why they can be imported at the top.
// `render.js` does, behind a dynamic import, so that the contract test
// co-located with this file can run inside Mocky's own vitest suite where those
// packages are not installed.
import express from 'express'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { validateRenderRequest } from './validate.js'
import { COMPOSITIONS, LOOP_BLEND_MS, compositionIdFor, filmMetadata } from './remotion/composition.js'
import { checkFilm } from './qc.js'
import { enginesFor, loadEngine, renderWithFallback, warmUpEngines } from './engine.js'
import { freeSceneMetadata, validateFreeImages, validateFreeScene } from './freeScene.js'

const pkg = createRequire(import.meta.url)('./package.json')

export const VERSION = pkg.version
export const DEFAULT_PORT = 3030

/**
 * Images arrive as base64 inside the JSON body — up to MAX_SCENES of them, and
 * base64 costs a third on top. Express defaults to 100 kB, which refuses every
 * real timeline with an HTML error page. The ceiling still exists because an
 * unbounded JSON body is how a worker with a 4 GB memory limit gets killed by
 * something that is not a render.
 */
export const MAX_BODY = '80mb'

/**
 * The floor under a render's deadline.
 *
 * Ten seconds under Mocky's JOB_TIMEOUT_MS, deliberately, and the gap is the
 * point rather than the numbers: whichever side gives up first is the side that
 * gets to explain what happened, and "the worker gave up after 230 s" names the
 * machine an administrator can go and look at, while the queue's own timeout
 * only says the render did not finish.
 */
export const RENDER_TIMEOUT_MS = 230_000

/**
 * Wall-clock allowed per millisecond of finished film, and the fixed allowance
 * on top of it for bundling, booting Chromium and flushing the encoder.
 *
 * A flat ceiling was wrong, and wrong in the direction that loses work.
 * Remotion lays out and paints every frame in a headless browser, so 1080p
 * renders at roughly a quarter of real time: measured here, 6 s of film took
 * 22 s and 30.5 s took 130 s. Against a flat 110 s that meant every film longer
 * than about 28 s was accepted by the schema, queued, watched, and then killed
 * on the clock — while the schema goes on allowing 120 s.
 *
 * 6× against a measured 4.3× is headroom for a slower host. These two constants
 * are Mocky's JOB_BUDGET_* by another name; `worker/` is excluded from Mocky's
 * Docker build context, so neither side can import the other and
 * `tests/video-render-budget.test.js` holds them to the same answer.
 */
export const RENDER_BUDGET_PER_FILM_MS = 6
export const RENDER_BUDGET_BASE_MS = 35_000

/** The deadline for a film of `totalDurationMs`, never below RENDER_TIMEOUT_MS. */
export function renderBudgetMs(totalDurationMs) {
  const film = Math.max(0, Number(totalDurationMs) || 0)
  return Math.max(RENDER_TIMEOUT_MS, RENDER_BUDGET_BASE_MS + film * RENDER_BUDGET_PER_FILM_MS)
}

/**
 * The film's length, from the document the validator already accepted.
 *
 * Not from a field the caller sends: the deadline is the one number a hostile
 * body would most like to choose, and asking the timeline is asking something
 * every bound in `validate.js` has already been applied to.
 */
function filmDurationMs(timeline) {
  const scenes = (timeline?.scenes || []).reduce((sum, scene) => sum + (Number(scene?.durationMs) || 0), 0)
  // Through the LOOP, like the two copies on the Mocky side: a mirrored film is
  // twice as many frames to draw, and a deadline computed from the scenes alone
  // would kill it at about the moment it started playing backwards.
  if (timeline?.loop === 'mirror') return scenes * 2
  if (timeline?.loop === 'blend') return Math.max(1, scenes - LOOP_BLEND_MS)
  return scenes
}

/** Plain text, one line, no stack. See the note about the 300-character splice above. */
const fail = (res, status, message) => res.status(status).type('text/plain').send(message)



/**
 * @param {object} [deps]
 * @param {string} [deps.version]
 * @param {(opts:{timeline:object, images:Array<object>, licenseKey:string|null, signal:AbortSignal})=>Promise<{buffer:Buffer, contentType:string}>} [deps.renderVideo]
 * @param {number} [deps.timeoutMs]  fixed deadline, overriding `renderBudgetMs`. Tests only.
 * @param {(opts:{scene:object, signal:AbortSignal})=>Promise<{buffer:Buffer, contentType:string}>} [deps.renderFreeScene]
 *   A free scene, drawn by HyperFrames only (`freeScene.js`).
 * @param {(buffer:Buffer, film:object)=>Promise<object>} [deps.checkVideo]  the look at the finished file (`qc.js`)
 * @param {Console} [deps.log]
 */
export function createApp({ version = VERSION, renderVideo, renderFreeScene, timeoutMs = null, checkVideo = checkFilm, log = console } = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: MAX_BODY }))

  // HyperFrames first, Remotion if it fails — `engine.js` has the order and why.
  const render = renderVideo || ((opts) => renderWithFallback(opts, { log }))
  // Never through `renderWithFallback`: a free scene is never handed to Remotion.
  const renderFree = renderFreeScene || (async (opts) => (await loadEngine('hyperframes')).renderFreeScene(opts))

  /*
   * One render at a time.
   *
   * Mocky's queue already serialises jobs, so on a healthy instance this flag
   * never trips — and that is exactly why it is here. The worker is a plain
   * HTTP service on a network; nothing stops a second Mocky, a retried request
   * or a curl from arriving mid-render, and two Remotion renders on the two
   * cores this container is limited to do not take half the time each, they
   * take rather more than the same total while both look hung.
   */
  let busy = false

  app.get('/health', (_req, res) => {
    res.json({ ok: true, version, engines: enginesFor() })
  })

  app.post('/render', async (req, res) => {
    if (busy) {
      return fail(res, 429, 'The render worker is already rendering. It runs one video at a time; try again when that one finishes.')
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const licenseKey = typeof body.licenseKey === 'string' && body.licenseKey.trim() ? body.licenseKey.trim() : null

    /*
     * Checked here, before the slot is taken, and checked at all because this
     * worker does not trust its caller.
     *
     * Mocky validates the same document against the zod schema before it ever
     * enqueues a job, so on a healthy instance this never refuses anything. It
     * is defence in depth for the case the compose file describes but cannot
     * enforce: a plain HTTP service, no authentication of its own, one internal
     * bridge away from anything that can open a socket. `validate.js` carries
     * the full reasoning.
     *
     * Refusing before `busy = true` matters on its own — a caller sending a
     * malformed body in a loop would otherwise hold the render slot closed
     * against the one request that was correct.
     */
    const parsed = validateRenderRequest(body)
    if (!parsed.ok) {
      return fail(res, 400, `The render request was refused: ${parsed.message}`)
    }

    busy = true

    // Off the accepted timeline, so a two-minute film and a three-second one
    // get deadlines that differ the way their costs differ. An injected
    // `timeoutMs` OVERRIDES rather than floors it: a test that asks for 20 ms
    // and silently gets 110 s is a test that hangs, and clamping it would make
    // the one seam that can exercise this path unusable.
    const budgetMs = typeof timeoutMs === 'number' ? timeoutMs : renderBudgetMs(filmDurationMs(parsed.timeline))

    const controller = new AbortController()
    let timer = null
    const expired = new Promise((resolve) => {
      timer = setTimeout(() => resolve({ timedOut: true }), budgetMs)
      // Unref'd so a pending deadline cannot be the reason the container
      // refuses to stop when an administrator asks it to.
      timer.unref?.()
    })

    try {
      /*
       * Raced rather than awaited, for the reason the queue on the Mocky side
       * races too: aborting is a request, not a guarantee. A renderer that
       * ignores the signal would otherwise hold `busy` for as long as it liked,
       * and every later request would get a 429 explaining that a render is in
       * progress — which is true, and useless, and lasts until a restart.
       */
      const running = Promise.resolve().then(() =>
        // The PARSED timeline and images, never `req.body`. The validator
        // applies the schema's own defaults — `kenBurns: 'zoom-in'`,
        // `transitionOut: 'crossfade'`, `aspectRatio: '16:9'` — and decodes the
        // base64 once, so the renderer never has to decide what an absent field
        // meant.
        render({ timeline: parsed.timeline, images: parsed.images, licenseKey, signal: controller.signal }),
      )
      const outcome = await Promise.race([running.then((value) => ({ value })), expired])

      if (outcome.timedOut) {
        controller.abort()
        return fail(res, 504, `The render did not finish within ${Math.round(budgetMs / 1000)} seconds and was abandoned.`)
      }

      const { buffer, contentType, engine } = outcome.value || {}
      if (!buffer || !buffer.length) {
        return fail(res, 500, 'The render produced no bytes.')
      }

      res.status(200)
      res.type(contentType || 'video/mp4')
      // Which composition produced these bytes. It replaced
      // `x-mocky-worker-phase: test-card`, whose job was to warn that the
      // response was NOT the requested timeline — a worker that renders the
      // timeline has nothing to apologise for, but a developer reading a
      // network trace still wants to know what rendered it without opening the
      // file. It is also the fastest way to catch a container left behind on an
      // older image.
      //
      // Derived from the template rather than fixed, now that there are five of
      // them: a header naming the slideshow on every response would be worse
      // than none at all, since the one question it is asked is which of the
      // five drew this.
      res.set('x-mocky-worker-composition', compositionIdFor(parsed.timeline.template))
      // And which engine drew it, so a film that fell back to Remotion can be
      // told apart in a network trace from one HyperFrames rendered.
      if (engine) res.set('x-mocky-worker-engine', engine)
      // What the finished file looks like (`qc.js`): a header, because the body
      // is the film and the verdict is a few words about it. After the deadline
      // race on purpose — the check has its own ceiling and never fails a render.
      try {
        const meta = filmMetadata(parsed.timeline)
        const checks = await checkVideo(buffer, { format: parsed.timeline.outputFormat, width: meta.width, height: meta.height })
        res.set('x-mocky-worker-checks', JSON.stringify(checks))
      } catch (err) {
        log.warn?.(`mocky-video-worker: the film could not be checked — ${err instanceof Error ? err.message : String(err)}`)
      }
      res.send(buffer)
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err)
      // Logged in full here, sent in one line there. The container's log is
      // where the stack belongs; the user's error message is not.
      log.error?.(`mocky-video-worker: render failed — ${detail}`)
      fail(res, 500, `The render failed: ${detail}`)
    } finally {
      clearTimeout(timer)
      busy = false
    }
  })

  /*
   * A FREE SCENE (`freeScene.js`, ADR 002 D6, invariant L5): the one render
   * whose content is model-written code. Its own route, so nothing of it can
   * reach `/render`'s compositions; its own validator, refused before the slot
   * is taken; HyperFrames ONLY, never the Remotion fallback; the same one-at-a-
   * time slot, deadline and look at the finished file as every film.
   */
  app.post('/render-free', async (req, res) => {
    if (busy) {
      return fail(res, 429, 'The render worker is already rendering. It runs one video at a time; try again when that one finishes.')
    }
    const parsed = validateFreeScene(req.body)
    if (!parsed.ok) return fail(res, 400, `The free scene was refused: ${parsed.message}`)
    const pictures = validateFreeImages(req.body)
    if (!pictures.ok) return fail(res, 400, `The free scene's pictures were refused: ${pictures.message}`)
    busy = true
    const budgetMs = typeof timeoutMs === 'number' ? timeoutMs : renderBudgetMs(parsed.scene.durationMs)
    const controller = new AbortController()
    let timer = null
    const expired = new Promise((resolve) => {
      timer = setTimeout(() => resolve({ timedOut: true }), budgetMs)
      timer.unref?.()
    })
    try {
      const running = Promise.resolve().then(() => renderFree({ scene: parsed.scene, images: pictures.images, signal: controller.signal }))
      const outcome = await Promise.race([running.then((value) => ({ value })), expired])
      if (outcome.timedOut) {
        controller.abort()
        return fail(res, 504, `The free scene did not finish within ${Math.round(budgetMs / 1000)} seconds and was abandoned.`)
      }
      const { buffer, contentType } = outcome.value || {}
      if (!buffer || !buffer.length) return fail(res, 500, 'The render produced no bytes.')
      res.status(200)
      res.type(contentType || 'video/mp4')
      res.set('x-mocky-worker-composition', 'free-scene')
      res.set('x-mocky-worker-engine', 'hyperframes')
      try {
        const meta = freeSceneMetadata(parsed.scene)
        const checks = await checkVideo(buffer, { format: parsed.scene.outputFormat, width: meta.width, height: meta.height })
        res.set('x-mocky-worker-checks', JSON.stringify(checks))
      } catch (err) {
        log.warn?.(`mocky-video-worker: the free scene could not be checked — ${err instanceof Error ? err.message : String(err)}`)
      }
      res.send(buffer)
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err)
      log.error?.(`mocky-video-worker: free scene failed — ${detail}`)
      fail(res, 500, `The free scene failed: ${detail}`)
    } finally {
      clearTimeout(timer)
      busy = false
    }
  })

  // A workerUrl with a path in it (`http://host:3030/api`) is a typo an admin
  // makes once. Express answers it with an HTML "Cannot POST" page, 300
  // characters of which end up quoted inside the user's error message.
  app.use((req, res) => fail(res, 404, `No such route on the render worker: ${req.method} ${req.path}`))

  // Same reasoning for a body Express itself refuses — too large, or not valid
  // JSON. Four arguments, because that is how Express recognises an error
  // handler; `_next` is unused and has to be there.
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const status = Number(err?.status) || 400
    fail(res, status, `The request was refused: ${err?.message || 'malformed body'}`)
  })

  return app
}

/**
 * Start listening. Separate from `createApp` so tests build the app without
 * binding a port, and so the warm-up can run after the socket is open rather
 * than before it — a container that answers `/health` while it is still
 * fetching Chromium is far easier to diagnose than one that answers nothing.
 */
export async function start({ port = Number(process.env.PORT) || DEFAULT_PORT, log = console } = {}) {
  const app = createApp({ log })

  await new Promise((resolve) => {
    // 0.0.0.0, not loopback: inside a container, listening on 127.0.0.1 would
    // make the service reachable only by itself. The equivalent protection is
    // on the compose side — an internal network with no published port.
    app.listen(port, '0.0.0.0', resolve)
  })

  log.log?.(
    `mocky-video-worker ${VERSION} listening on 0.0.0.0:${port} — compositions ${Object.values(COMPOSITIONS).join(', ')}`,
  )

  // Caught, including the import itself. `warmUp` already degrades on its own,
  // but a renderer that will not even load — a half-finished `npm install`, a
  // platform Remotion has no binary for — would otherwise take down the one
  // thing an administrator has to work with. A container answering /health and
  // failing every render is diagnosable; a container that exits on boot is a
  // restart loop and a log line nobody catches.
  try {
    await warmUpEngines({ log })
    log.log?.('mocky-video-worker: ready')
  } catch (err) {
    log.error?.(
      'mocky-video-worker: the renderer could not be loaded — /health answers, every /render will fail. ' +
        (err instanceof Error ? err.message : String(err)),
    )
  }
}

// Only when run directly, so importing this file from a test costs nothing.
// `pathToFileURL` rather than string concatenation: on Windows a developer's
// path is `C:\...`, which never equals a `file://` URL built by hand, and the
// worker would silently refuse to start when run from a checkout.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  start().catch((err) => {
    console.error(`mocky-video-worker: could not start — ${err instanceof Error ? err.message : String(err)}`)
    process.exit(1)
  })
}
