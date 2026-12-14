// A FREE SCENE: one film scene the model wrote as HTML, drawn frame by frame by
// its own `render(t)` (ADR 002, D6; invariant L5).
//
// Every other film is a validated JSON document drawn by hand-written
// compositions — the founding rule of docs/video-export.md, and a security rule
// as much as a quality one, because the render runs on a server. The user chose
// to reopen films; they reopen HERE and nowhere else, under the same wall as the
// preview:
//
//   - The model's code never touches the compositions: a free scene is not a
//     template, not a block, not a field of a VideoTimeline. It has a request of
//     its own (`POST /render-free`), a page of its own, and only HyperFrames
//     draws it — never Remotion, whose compositions are the catalogue.
//   - It runs in an `<iframe sandbox="allow-scripts">` inside that page: an
//     OPAQUE origin, so it cannot read the page around it, its storage or its
//     cookies, navigate it, open a window, or submit a form.
//   - Two Content-Security-Policies, the page's and the scene's own: nothing may
//     be fetched — `connect-src 'none'`, no image, font or frame but `data:`. The
//     page itself carries no secret: the licence key never reaches a browser.
//   - Time is MOCKY's: the scene is shown a time and must answer within
//     FRAME_BUDGET_MS, or the render fails by name. The worker's own deadline
//     (`renderBudgetMs`) bounds the whole film above that.
//
// The page is plain text built here; this file imports nothing but `node:fs`,
// so the worker's validator and the tests can load it where no engine is installed.

import fs from 'node:fs'

/**
 * The kit every free scene finds in `window.Mocky` (`freeKit.js`): curves, a
 * camera, Mocky's own technical figure as lines that draw themselves, masked
 * words, grain and light. Read once, as text, and put in the scene's own
 * sandboxed document before the model's code — it is Mocky's code, under the
 * scene's policy, reaching nothing the scene could not.
 */
export const FREE_KIT_SOURCE = fs.readFileSync(new URL('./freeKit.js', import.meta.url), 'utf8')

export const FREE_SCENE_KIND = 'free-scene'
/** One scene's code. Large enough for shaders and a hundred lines of canvas, not for a library. */
export const FREE_SCENE_MAX_HTML = 60_000
export const FREE_SCENE_MIN_MS = 2_000
export const FREE_SCENE_MAX_MS = 20_000
export const FREE_SCENE_FPS = 30
/** How long one frame may take to draw, from the seek to the scene's answer. */
export const FRAME_BUDGET_MS = 1_500
export const FREE_SCENE_RATIOS = { '16:9': [1920, 1080], '9:16': [1080, 1920], '1:1': [1080, 1080], '4:5': [1080, 1350] }
/**
 * The page's own pictures a scene may draw (since 2026-11-29: the opening film
 * of a page and a Motion Ultra video background are free scenes, and both used
 * to be BUILT from the page's pictures). They travel beside the scene as bytes,
 * like a timeline's (`collectImages`), and enter its sandbox as `data:` images:
 * the scene still reaches no address.
 */
export const FREE_SCENE_MAX_PICTURES = 6
/** One picture's base64 (about 9 MB of file). Six of them stay under the worker's 80 MB body. */
export const FREE_SCENE_MAX_PICTURE_B64 = 12_000_000
const PICTURE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])

/**
 * The request, refused whole when anything is off: a worker on a network does
 * not trust its caller (`validate.js` says why, for the timeline).
 * @returns {{ok:true, scene:{html:string, durationMs:number, aspectRatio:string, outputFormat:'mp4'|'webm'}} | {ok:false, message:string}}
 */
export function validateFreeScene(body) {
  const s = body && typeof body === 'object' ? body.scene : null
  if (!s || typeof s !== 'object' || Array.isArray(s)) return { ok: false, message: 'a free scene is required' }
  const allowed = new Set(['kind', 'html', 'durationMs', 'aspectRatio', 'outputFormat'])
  for (const k of Object.keys(s)) if (!allowed.has(k)) return { ok: false, message: `unknown field "${k}"` }
  if (s.kind !== FREE_SCENE_KIND) return { ok: false, message: `kind must be "${FREE_SCENE_KIND}"` }
  if (typeof s.html !== 'string' || !s.html.trim()) return { ok: false, message: 'html is empty' }
  if (s.html.length > FREE_SCENE_MAX_HTML) return { ok: false, message: `html is longer than ${FREE_SCENE_MAX_HTML} characters` }
  const durationMs = Number(s.durationMs)
  if (!Number.isInteger(durationMs) || durationMs < FREE_SCENE_MIN_MS || durationMs > FREE_SCENE_MAX_MS) {
    return { ok: false, message: `durationMs must be an integer from ${FREE_SCENE_MIN_MS} to ${FREE_SCENE_MAX_MS}` }
  }
  const aspectRatio = s.aspectRatio === undefined ? '16:9' : s.aspectRatio
  if (!Object.hasOwn(FREE_SCENE_RATIOS, aspectRatio)) return { ok: false, message: `aspectRatio must be one of ${Object.keys(FREE_SCENE_RATIOS).join(', ')}` }
  const outputFormat = s.outputFormat === undefined ? 'mp4' : s.outputFormat
  if (outputFormat !== 'mp4' && outputFormat !== 'webm') return { ok: false, message: 'outputFormat must be mp4 or webm' }
  return { ok: true, scene: { html: s.html, durationMs, aspectRatio, outputFormat } }
}

/**
 * The pictures beside a scene, refused whole when anything is off. Absent is
 * none: a scene written in the panel has no pictures.
 * @returns {{ok:true, images:Array<{mime:string, base64:string}>} | {ok:false, message:string}}
 */
export function validateFreeImages(body) {
  const list = body && typeof body === 'object' ? body.images : undefined
  if (list === undefined || list === null) return { ok: true, images: [] }
  if (!Array.isArray(list)) return { ok: false, message: 'images must be a list' }
  if (list.length > FREE_SCENE_MAX_PICTURES) return { ok: false, message: `at most ${FREE_SCENE_MAX_PICTURES} pictures` }
  const images = []
  for (const im of list) {
    if (!im || typeof im !== 'object') return { ok: false, message: 'a picture is not an object' }
    if (!PICTURE_MIMES.has(im.mime)) return { ok: false, message: `a picture's type must be one of ${[...PICTURE_MIMES].join(', ')}` }
    if (typeof im.base64 !== 'string' || !im.base64 || im.base64.length > FREE_SCENE_MAX_PICTURE_B64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(im.base64)) {
      return { ok: false, message: 'a picture is not base64, or is too large' }
    }
    images.push({ mime: im.mime, base64: im.base64 })
  }
  return { ok: true, images }
}

/*
 * The pictures, as the scene finds them: hidden <img> elements that the page's
 * `load` waits for — so `ready` is never said before they are decoded — and
 * `window.MOCKY_PICTURES`, the same elements in order. Before the model's code,
 * so its first line can read them. Only base64 the validator accepted goes in.
 */
export function freePicturesMarkup(images = []) {
  const tags = images.map((im, i) => `<img data-mocky-picture="${i}" alt="" src="data:${im.mime};base64,${im.base64}">`).join('')
  return `<div id="mocky-pictures" hidden aria-hidden="true">${tags}</div>
<script>window.MOCKY_PICTURES=Array.prototype.slice.call(document.querySelectorAll('#mocky-pictures img'));</script>`
}

export function freeSceneMetadata(scene) {
  const [width, height] = FREE_SCENE_RATIOS[scene.aspectRatio] || FREE_SCENE_RATIOS['16:9']
  return { width, height, fps: FREE_SCENE_FPS, durationInFrames: Math.round((scene.durationMs / 1000) * FREE_SCENE_FPS) }
}

/** The scene's own policy: no address but `data:`, no connection, no frame. */
export const SCENE_CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; worker-src 'none'; form-action 'none'; base-uri 'none'"

/*
 * What runs in the scene BEFORE the model's code, and is its only way out.
 *
 * - The clock is the film's: `Date.now()` and `performance.now()` read the time
 *   the scene was shown, `requestAnimationFrame` calls back once per frame with
 *   it, and every CSS or Web Animation is paused and set to that time. A scene
 *   that animates with keyframes or a rAF loop therefore draws the same frame
 *   for the same time — which a film needs and a live page does not give.
 * - Timers do not fire: a film has no "later", only the next seek.
 * - It talks over ONE private MessageChannel, whose port the PARENT hands it,
 *   once — never over window messages. HyperFrames' runtime listens to the
 *   page's window messages for its own player protocol and swallowed the
 *   scene's (measured: the scene said "ready" four times and the page heard
 *   none, and the render waited 45 s for nothing). A port is between the two
 *   ends that hold it, and nobody else.
 * - Every seek carries a sequence number the parent chose, and the answer names
 *   it — so the scene cannot report a frame it was not asked for.
 *
 * Self-contained and backtick-free: it is inlined into a srcdoc.
 */
export function freeSceneBootstrap(win) {
  var now = 0
  var rafs = []
  var port = null
  var loaded = false
  /* A macrotask that is not a timer: the scene's own timers are switched off,
     and an engine that virtualises time may hold timers back. */
  var tick = new win.MessageChannel()
  var ticks = []
  tick.port1.onmessage = function () { var f = ticks.shift(); if (f) f() }
  function later(f) { ticks.push(f); tick.port2.postMessage(0) }
  try {
    win.Date.now = function () { return now }
    if (win.performance) win.performance.now = function () { return now }
  } catch (e) {}
  win.requestAnimationFrame = function (cb) { rafs.push(cb); return rafs.length }
  win.cancelAnimationFrame = function () {}
  win.setTimeout = function () { return 0 }
  win.setInterval = function () { return 0 }
  function answer(message) {
    try { if (port) port.postMessage(message) } catch (e) {}
  }
  function draw(t) {
    now = t * 1000
    var list = []
    try { list = win.document.getAnimations ? win.document.getAnimations() : [] } catch (e) {}
    for (var i = 0; i < list.length; i++) {
      try { list[i].pause(); list[i].currentTime = now } catch (e) {}
    }
    var pending = rafs
    rafs = []
    for (var j = 0; j < pending.length; j++) pending[j](now)
    if (typeof win.render === 'function') return win.render(t)
    return null
  }
  function onSeek(event) {
    var d = event.data
    if (!d || d.__mockyFree !== 'seek' || typeof d.seq !== 'number') return
    var seq = d.seq
    var failed = function (err) { answer({ __mockyFree: 'error', seq: seq, message: String((err && err.message) || err).slice(0, 300) }) }
    try {
      Promise.resolve(draw(Number(d.t) || 0)).then(
        // A task later, so what render() changed has been laid out.
        function () { later(function () { answer({ __mockyFree: 'drawn', seq: seq }) }) },
        failed,
      )
    } catch (err) {
      failed(err)
    }
  }
  function hello() { if (port && loaded) answer({ __mockyFree: 'ready' }) }
  win.addEventListener('message', function (event) {
    if (port || event.source !== win.parent) return
    var d = event.data
    if (!d || d.__mockyFree !== 'port' || !event.ports || !event.ports[0]) return
    port = event.ports[0]
    port.onmessage = onSeek
    hello()
  })
  win.addEventListener('load', function () { loaded = true; hello() })
}

/*
 * The page's half: hands the scene its port when its frame has loaded, then
 * hands it each seek of the engine and holds the capture until the scene
 * answers — or fails the render when it does not, because a frame drawn late is
 * a frame of the wrong time.
 */
export function freeSceneDriver(win, budgetMs) {
  var seq = 0
  var waiting = {}
  var channel = null
  var markReady
  var ready = new Promise(function (resolve) { markReady = resolve })
  function onReply(event) {
    var d = event.data
    if (!d || typeof d !== 'object') return
    if (d.__mockyFree === 'ready') { markReady(); return }
    var w = waiting[d.seq]
    if (!w) return
    delete waiting[d.seq]
    if (d.__mockyFree === 'drawn') w.resolve()
    else w.reject(new Error('The free scene failed to draw: ' + String(d.message || 'unknown error').slice(0, 300)))
  }
  function connect() {
    var el = win.document.getElementById('mocky-free-scene')
    if (channel || !el || !el.contentWindow) return
    channel = new win.MessageChannel()
    channel.port1.onmessage = onReply
    el.contentWindow.postMessage({ __mockyFree: 'port' }, '*', [channel.port2])
  }
  /* On the DOCUMENT, in the capture phase, and never on the element: HyperFrames'
     runtime puts a new iframe in place of this one after this script has run
     (measured: the scene loaded three times and the element this script held
     never fired once). A load does not bubble, but it is captured on the way down. */
  win.document.addEventListener('load', function (event) {
    var t = event.target
    if (t && t.id === 'mocky-free-scene') { channel = null; connect() }
  }, true)
  /* And at once: the runtime may run this script AFTER the scene has loaded
     (measured), and then no load is left to wait for. A port sent to a frame
     that has not loaded yet is lost with its first document, and the load above
     sends another. */
  connect()
  function seek(t) {
    return ready.then(function () {
      return new Promise(function (resolve, reject) {
        var s = ++seq
        waiting[s] = { resolve: resolve, reject: reject }
        channel.port1.postMessage({ __mockyFree: 'seek', t: t, seq: s })
        win.setTimeout(function () {
          if (!waiting[s]) return
          delete waiting[s]
          reject(new Error('The free scene took longer than ' + budgetMs + ' ms to draw one frame.'))
        }, budgetMs)
      })
    })
  }
  win.__mockyFreeSeek = seek
  win.__hf = win.__hf || {}
  win.__hf.buildReady = Object.assign({}, win.__hf.buildReady || {}, { 'mocky-free': seek(0) })
  win.addEventListener('hf-seek', function (event) {
    event.detail.waitUntil(seek(Number(event.detail.time) || 0))
  })
}

const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

/** The scene's own document: its policy, the bootstrap, the pictures, then the model's code. */
export function freeSceneDocument(scene, images = []) {
  const { width, height } = freeSceneMetadata(scene)
  return `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${SCENE_CSP}">
<style>html,body{margin:0;padding:0;width:${width}px;height:${height}px;overflow:hidden;background:#000}</style>
<script>(${freeSceneBootstrap.toString()})(window);</script>
<script>${FREE_KIT_SOURCE}</script>
</head><body>
${freePicturesMarkup(images)}
${scene.html}
</body></html>`
}

/** The page HyperFrames renders: a root it can read, the sandboxed scene, the driver. */
export function freeScenePage(scene, images = []) {
  const meta = freeSceneMetadata(scene)
  const seconds = meta.durationInFrames / meta.fps
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<meta name="viewport" content="width=${meta.width}, height=${meta.height}">
<style>
html, body { margin: 0; padding: 0; background: #000; }
#root { position: relative; width: ${meta.width}px; height: ${meta.height}px; overflow: hidden; }
#mocky-free-scene { position: absolute; inset: 0; width: ${meta.width}px; height: ${meta.height}px; border: 0; }
</style>
</head>
<body>
<div id="root" data-composition-id="mocky-free" data-start="0" data-duration="${seconds}" data-width="${meta.width}" data-height="${meta.height}" data-fps="${meta.fps}">
<iframe id="mocky-free-scene" sandbox="allow-scripts" referrerpolicy="no-referrer" srcdoc="${escapeAttr(freeSceneDocument(scene, images))}"></iframe>
</div>
<script>(${freeSceneDriver.toString()})(window, ${FRAME_BUDGET_MS});</script>
</body>
</html>
`
}
