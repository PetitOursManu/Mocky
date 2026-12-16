/*
 * The FREE SCENE KIT — what a free scene finds in 'window.Mocky' before its own
 * code runs (ADR 002 D6, L5). A plain browser script, not a module: the worker
 * reads it as text and puts it in the scene's sandboxed document
 * ('freeScene.js'), and the browser's preview imports the same file as text
 * ('src/lib/video/free.ts', '?raw'). One file, so the preview and the film draw
 * the same thing.
 *
 * WHY IT EXISTS. A free scene is where a film can be CREATIVE — the model
 * writes its own render(t) — and the first films made with Mocky still came
 * back as "a PowerPoint 2010 presentation" (the user, 2026-12-14). Two reasons,
 * and this kit answers both. A model writing a canvas scene from nothing spends
 * its effort on plumbing — easing, projection, text layout — and has none left
 * for the idea; and it has no access to Mocky's own drawings, so the machine on
 * the page became three grey rectangles in the film. Here it gets:
 *
 *   Mocky.ease      curves that ACCELERATE, overshoot and settle — never linear
 *   Mocky.spring    a damped spring, for things that land with weight
 *   Mocky.seg       the share of a time window, for choreography
 *   Mocky.stagger   the same window, offset per item
 *   Mocky.noise     smooth deterministic noise, for drift and handheld shake
 *   Mocky.camera    a 2D camera: pan, zoom, roll and shake about a point,
 *                   that keeps a subject in the frame ('keep')
 *   Mocky.shot      the camera that frames a rect: the whole object, one part
 *   Mocky.between   the camera on its way from one shot to the next
 *   Mocky.iso       the page's technical figure, as lines that can DRAW
 *                   themselves and parts that come apart
 *   Mocky.text      words revealed through a mask, letter or word at a time
 *   Mocky.fx        vignette, grain, glow, a light sweep, motion blur
 *
 * Everything is a pure function of its arguments — no clock, no die. Two
 * renders of one scene are one film. Backtick-free, because it is inlined into
 * a srcdoc.
 */
;(function (win) {
  'use strict'
  var M = {}

  // ── time ────────────────────────────────────────────────────────────────
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v }
  function mix(a, b, k) { return a + (b - a) * k }
  M.clamp = clamp
  M.mix = mix
  /** The share of [a, b] that t has crossed, 0 to 1. */
  M.seg = function (t, a, b) { return b <= a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a), 0, 1) }
  /** Item i of a cascade: starts at start + i * step and lasts dur. */
  M.stagger = function (t, i, start, step, dur) { return M.seg(t, start + i * step, start + i * step + dur) }

  var E = {}
  E.linear = function (k) { return k }
  E.inQuad = function (k) { return k * k }
  E.outQuad = function (k) { return 1 - (1 - k) * (1 - k) }
  E.inOutSine = function (k) { return 0.5 - Math.cos(Math.PI * k) / 2 }
  E.inCubic = function (k) { return k * k * k }
  E.outCubic = function (k) { return 1 - Math.pow(1 - k, 3) }
  E.inOutCubic = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2 }
  E.outQuart = function (k) { return 1 - Math.pow(1 - k, 4) }
  E.inOutQuart = function (k) { return k < 0.5 ? 8 * k * k * k * k : 1 - Math.pow(-2 * k + 2, 4) / 2 }
  E.inExpo = function (k) { return k <= 0 ? 0 : Math.pow(2, 10 * k - 10) }
  E.outExpo = function (k) { return k >= 1 ? 1 : 1 - Math.pow(2, -10 * k) }
  E.inOutExpo = function (k) {
    if (k <= 0) return 0
    if (k >= 1) return 1
    return k < 0.5 ? Math.pow(2, 20 * k - 10) / 2 : (2 - Math.pow(2, -20 * k + 10)) / 2
  }
  E.outBack = function (k, s) { s = s === undefined ? 1.70158 : s; var c = s + 1; return 1 + c * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2) }
  E.inBack = function (k, s) { s = s === undefined ? 1.70158 : s; return (s + 1) * k * k * k - s * k * k }
  E.outElastic = function (k) {
    if (k <= 0) return 0
    if (k >= 1) return 1
    return Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (2 * Math.PI / 3)) + 1
  }
  M.ease = E

  /** A damped spring from 0 to 1 over 'k' of its window: lands, overshoots by 'bounce', settles. */
  M.spring = function (k, bounce) {
    if (k <= 0) return 0
    if (k >= 1) return 1
    var b = bounce === undefined ? 0.35 : bounce
    var zeta = clamp(1 - b, 0.08, 1)
    var w = 9 + 6 * b
    var t = k
    if (zeta >= 1) return 1 - (1 + w * t) * Math.exp(-w * t)
    var wd = w * Math.sqrt(1 - zeta * zeta)
    return 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + (zeta * w / wd) * Math.sin(wd * t))
  }

  // ── noise: smooth, deterministic ────────────────────────────────────────
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
  M.hash = hash
  /** Smooth value noise in -1…1 along one axis; 'seed' picks the curve. */
  M.noise = function (x, seed) {
    var s = (seed || 0) * 17.13
    var i = Math.floor(x)
    var f = x - i
    var u = f * f * (3 - 2 * f)
    return mix(hash(i + s), hash(i + 1 + s), u) * 2 - 1
  }

  // ── camera ──────────────────────────────────────────────────────────────
  /**
   * Sets the canvas transform for a camera looking at world point (x, y) with
   * 'zoom' and 'roll' (radians), centred in a w × h frame, plus a 'shake' in
   * pixels driven by noise at time t. Draw the world in its own pixels after it;
   * ctx.setTransform(1,0,0,1,0,0) to draw the overlay (titles) flat again.
   *
   * 'keep' is a rect { x0, y0, x1, y1 } in world pixels (fig.box gives one), or
   * a list of them: the camera SLIDES — it never zooms — so that rect stays in
   * the frame, 'margin' pixels in from its edges, whenever it fits at that
   * zoom. Why: a model aims at fig.point, which is a part's TOP, and every
   * push-in of the café film (2026-12-15) sank the grinder and cut its base off
   * at the bottom of the frame while the upper half stayed empty. When the rect
   * is larger than the frame along an axis, that crop is the close-up, a
   * decision, and the rule turns over: the FRAME stays inside the rect, so a
   * close shot shows matter edge to edge rather than the object's end and the
   * void beyond it. The two rules meet at the size where the rect just fits, so
   * a push-in crossing it slides on without a jump.
   * Returns the camera it set ({ x, y, zoom, roll }), for overlays that follow.
   */
  M.camera = function (ctx, w, h, cam) {
    var c = cam || {}
    var z = c.zoom === undefined ? 1 : c.zoom
    var r = c.roll || 0
    var sx = 0
    var sy = 0
    if (c.shake) {
      sx = M.noise((c.t || 0) * 18, 1) * c.shake
      sy = M.noise((c.t || 0) * 18, 2) * c.shake
    }
    var x = c.x === undefined ? w / 2 : c.x
    var y = c.y === undefined ? h / 2 : c.y
    var keep = rectOf(c.keep)
    if (keep && z > 0) {
      var m = (c.margin === undefined ? Math.min(w, h) * 0.05 : c.margin) + Math.abs(c.shake || 0)
      var ac = Math.abs(Math.cos(r))
      var as = Math.abs(Math.sin(r))
      // The upright window a rolled frame still covers entirely, in world pixels.
      x = keepAxis(x, keep.x0, keep.x1, (w / 2 * ac - h / 2 * as - m) / z)
      y = keepAxis(y, keep.y0, keep.y1, (h / 2 * ac - w / 2 * as - m) / z)
    }
    var cos = Math.cos(r) * z
    var sin = Math.sin(r) * z
    ctx.setTransform(cos, sin, -sin, cos, w / 2 + sx - (cos * x - sin * y), h / 2 + sy - (sin * x + cos * y))
    return { x: x, y: y, zoom: z, roll: r }
  }
  /* Where the aim may be along one axis so [a, b] stays inside the half-window
     around it — or, when [a, b] is the larger, so the window stays inside it. */
  function keepAxis(v, a, b, half) {
    if (!(half > 0) || !(b >= a)) return v
    var p = b - half
    var q = a + half
    return clamp(v, Math.min(p, q), Math.max(p, q))
  }
  /* One rect out of a rect or a list of them; null for anything else. */
  function rectOf(v) {
    if (!v) return null
    var list = Array.isArray(v) ? v : [v]
    var u = null
    for (var i = 0; i < list.length; i++) {
      var b = list[i]
      if (!b || !isFinite(b.x0) || !isFinite(b.x1) || !isFinite(b.y0) || !isFinite(b.y1)) continue
      if (!u) u = { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }
      else { u.x0 = Math.min(u.x0, b.x0); u.y0 = Math.min(u.y0, b.y0); u.x1 = Math.max(u.x1, b.x1); u.y1 = Math.max(u.y1, b.y1) }
    }
    return u
  }

  /**
   * The camera that FRAMES a rect: { x, y, zoom } with the rect filling 'fill'
   * (default 0.8) of the frame along its tighter side, its middle at 'place'
   * ([0.5, 0.5] = the frame's middle; [0.62, 0.5] leaves the left for words).
   * For "the whole object" (fig.box(null, …)) and "one part fills the frame"
   * (fig.box(part, …)) without guessing a zoom: a guessed zoom is how an object
   * ends up adrift in an empty frame, or cut.
   */
  M.shot = function (rect, w, h, opts) {
    var o = opts || {}
    var k = rectOf(rect)
    if (!k) return { x: w / 2, y: h / 2, zoom: 1 }
    var fill = o.fill === undefined ? 0.8 : clamp(Number(o.fill) || 0.8, 0.05, 20)
    var z = fill * Math.min(w / Math.max(1, k.x1 - k.x0), h / Math.max(1, k.y1 - k.y0))
    var pl = pair(o.place) || [0.5, 0.5]
    return { x: (k.x0 + k.x1) / 2 - (pl[0] - 0.5) * w / z, y: (k.y0 + k.y1) / 2 - (pl[1] - 0.5) * h / z, zoom: z }
  }

  /**
   * The camera on its way from one shot to another, k from 0 to 1: the aim
   * moves in a straight line and the zoom by RATIO, so a push from 1 to 8 does
   * not spend its first half going nowhere. A film's camera(t) is a chain of
   * these — written by hand in the film this kit learnt it from, and mixed
   * field by field in every scene a model wrote before it.
   */
  M.between = function (a, b, k) {
    var p = a || {}, q = b || {}
    var za = p.zoom > 0 ? p.zoom : 1, zb = q.zoom > 0 ? q.zoom : 1
    var t = clamp(Number(k) || 0, 0, 1)
    var num = function (v, d) { return isFinite(v) ? Number(v) : d }
    return {
      x: mix(num(p.x, 0), num(q.x, num(p.x, 0)), t),
      y: mix(num(p.y, 0), num(q.y, num(p.y, 0)), t),
      zoom: za * Math.pow(zb / za, t),
      roll: mix(num(p.roll, 0), num(q.roll, 0), t),
    }
  }

  // ── colour ──────────────────────────────────────────────────────────────
  function rgb(c) {
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c || '').trim())
    if (!m) return [128, 128, 128]
    var h = m[1].length === 3 ? m[1].replace(/./g, function (x) { return x + x }) : m[1]
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
  }
  function hex(v) {
    var o = '#'
    for (var i = 0; i < 3; i++) { var n = clamp(Math.round(v[i]), 0, 255); o += (n < 16 ? '0' : '') + n.toString(16) }
    return o
  }
  function cmix(a, b, k) { var x = rgb(a); var y = rgb(b); return hex([mix(x[0], y[0], k), mix(x[1], y[1], k), mix(x[2], y[2], k)]) }
  function lum(c) { var v = rgb(c); return (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255 }
  M.color = { mix: cmix, lum: lum, alpha: function (c, a) { var v = rgb(c); return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + clamp(a, 0, 1) + ')' } }

  // ── the technical figure ────────────────────────────────────────────────
  /*
   * The same object a page draws with <IsoFigure> and a composed film with the
   * isoFigure block, in the same words: solids { k: box|cyl|ball|rod, x, y, z,
   * w, d, h, cap, axis, tone: body|light|dark|accent (or, here only, a hex colour
   * of its own), part, slope {to, drop},
   * details [{face, kind, rect, n, m, accent}], to {x,y,z}, via [{x,y,z}] } and
   * parts [{ id, label, away: +z|-z|+x|-x|+y|-y }]. x runs to the lower right, y
   * to the lower left, z up. The geometry is 'worker/video/remotion/blocks/iso.js'
   * returning POINTS instead of paths, so a line can be drawn partially — the
   * figure draws itself — and 'tests/free-kit.test.js' holds the two together.
   */
  var C = 0.8660254
  var S = 0.5

  function solidsOf(list) {
    var out = []
    var pt = function (p) { return [Number(p && p.x) || 0, Number(p && p.y) || 0, Number(p && p.z) || 0] }
    for (var i = 0; i < (list || []).length; i++) {
      var s = list[i]
      if (!s) continue
      var at = pt(s)
      var part = typeof s.part === 'string' ? s.part : ''
      var tone = s.tone || 'body'
      if (s.k === 'box') {
        var size = [s.w || 1, s.d || 1, s.h || 1]
        var details = []
        for (var j = 0; j < (s.details || []).length && j < 4; j++) {
          var d = s.details[j]
          var r = d.rect && d.rect.length === 4 && d.rect[2] > d.rect[0] && d.rect[3] > d.rect[1] ? [d.rect[0] / 100, d.rect[1] / 100, d.rect[2] / 100, d.rect[3] / 100] : [0.14, 0.14, 0.86, 0.86]
          details.push({ face: d.face, kind: d.kind, rect: r, n: d.n || 4, m: d.m || 1, accent: d.accent === true })
        }
        out.push({ k: 'box', at: at, size: size, slope: s.slope ? { to: s.slope.to, drop: clamp(s.slope.drop, 0, size[2]) } : null, details: details, tone: tone, part: part })
      } else if (s.k === 'cyl') {
        out.push({ k: 'cyl', at: at, r: (s.w || 1) / 2, r2: s.cap !== undefined ? s.cap / 2 : (s.w || 1) / 2, h: s.h || 1, axis: s.axis || 'z', tone: tone, part: part })
      } else if (s.k === 'ball') {
        out.push({ k: 'ball', at: at, r: (s.w || 1) / 2, tone: tone, part: part })
      } else if (s.k === 'rod') {
        var pts = [at]
        for (var v = 0; v < (s.via || []).length; v++) pts.push(pt(s.via[v]))
        pts.push(pt(s.to || s))
        out.push({ k: 'rod', pts: pts, w: s.w || 1, tone: tone, part: part })
      }
    }
    return out
  }

  function bounds(s, o) {
    var ox = o ? o[0] : 0, oy = o ? o[1] : 0, oz = o ? o[2] : 0
    if (s.k === 'box') return { x0: s.at[0] + ox, x1: s.at[0] + s.size[0] + ox, y0: s.at[1] + oy, y1: s.at[1] + s.size[1] + oy, z0: s.at[2] + oz, z1: s.at[2] + s.size[2] + oz }
    if (s.k === 'cyl') {
      var R = Math.max(s.r, s.r2)
      if (s.axis === 'x') return { x0: s.at[0] + ox, x1: s.at[0] + s.h + ox, y0: s.at[1] - R + oy, y1: s.at[1] + R + oy, z0: s.at[2] - R + oz, z1: s.at[2] + R + oz }
      if (s.axis === 'y') return { x0: s.at[0] - R + ox, x1: s.at[0] + R + ox, y0: s.at[1] + oy, y1: s.at[1] + s.h + oy, z0: s.at[2] - R + oz, z1: s.at[2] + R + oz }
      return { x0: s.at[0] - R + ox, x1: s.at[0] + R + ox, y0: s.at[1] - R + oy, y1: s.at[1] + R + oy, z0: s.at[2] + oz, z1: s.at[2] + s.h + oz }
    }
    if (s.k === 'ball') return { x0: s.at[0] - s.r + ox, x1: s.at[0] + s.r + ox, y0: s.at[1] - s.r + oy, y1: s.at[1] + s.r + oy, z0: s.at[2] - s.r + oz, z1: s.at[2] + s.r + oz }
    var b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity }, w = s.w / 2
    for (var i = 0; i < s.pts.length; i++) {
      var p = s.pts[i]
      b.x0 = Math.min(b.x0, p[0] - w + ox); b.x1 = Math.max(b.x1, p[0] + w + ox)
      b.y0 = Math.min(b.y0, p[1] - w + oy); b.y1 = Math.max(b.y1, p[1] + w + oy)
      b.z0 = Math.min(b.z0, p[2] - w + oz); b.z1 = Math.max(b.z1, p[2] + w + oz)
    }
    return b
  }
  function union(list) {
    var u = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity }
    for (var i = 0; i < list.length; i++) {
      var b = list[i]
      u.x0 = Math.min(u.x0, b.x0); u.x1 = Math.max(u.x1, b.x1); u.y0 = Math.min(u.y0, b.y0)
      u.y1 = Math.max(u.y1, b.y1); u.z0 = Math.min(u.z0, b.z0); u.z1 = Math.max(u.z1, b.z1)
    }
    return u
  }

  /** The painter's order, far to near: a topological sort of "behind", the page's own. */
  function order(boxes) {
    var n = boxes.length, e = 1e-6, rect = [], key = [], after = [], need = [], done = [], out = [], i, j
    for (i = 0; i < n; i++) {
      var b = boxes[i]
      rect.push([(b.x0 - b.y1) * C, (b.x1 - b.y0) * C, (b.x0 + b.y0) * S - b.z1, (b.x1 + b.y1) * S - b.z0])
      key.push(b.x0 + b.x1 + b.y0 + b.y1 + b.z0 + b.z1)
      after.push([]); need.push(0); done.push(false)
    }
    var behind = function (a, c) { return a.x1 <= c.x0 + e || a.y1 <= c.y0 + e || a.z1 <= c.z0 + e }
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      var p = rect[i], q = rect[j]
      if (p[1] <= q[0] + e || q[1] <= p[0] + e || p[3] <= q[2] + e || q[3] <= p[2] + e) continue
      var ab = behind(boxes[i], boxes[j]), ba = behind(boxes[j], boxes[i])
      if (ab && !ba) { after[i].push(j); need[j]++ } else if (ba && !ab) { after[j].push(i); need[i]++ }
    }
    for (var step = 0; step < n; step++) {
      var pick = -1, free = false
      for (i = 0; i < n; i++) {
        if (done[i]) continue
        var ok = need[i] === 0
        if (pick < 0 || (ok && !free) || (ok === free && key[i] < key[pick])) { pick = i; free = ok }
      }
      done[pick] = true; out.push(pick)
      for (j = 0; j < after[pick].length; j++) need[after[pick][j]]--
    }
    return out
  }

  var AXIS = { '+x': [0, 1], '-x': [0, -1], '+y': [1, 1], '-y': [1, -1], '+z': [2, 1], '-z': [2, -1] }
  function explosion(solids, parts) {
    var listed = {}, byPart = {}, i
    for (i = 0; i < (parts || []).length; i++) listed[parts[i].id] = parts[i]
    for (i = 0; i < solids.length; i++) {
      var s = solids[i]
      if (!s.part || !listed[s.part]) continue
      ;(byPart[s.part] = byPart[s.part] || []).push(bounds(s))
    }
    var whole = union(solids.map(function (s) { return bounds(s) }))
    var largest = Math.max(whole.x1 - whole.x0, whole.y1 - whole.y0, whole.z1 - whole.z0)
    var groups = {}, offsets = {}
    for (var id in byPart) {
      var ax = AXIS[listed[id].away || '+z'] || AXIS['+z']
      var u = union(byPart[id])
      var at = ax[1] > 0 ? [u.x1, u.y1, u.z1][ax[0]] : -[u.x0, u.y0, u.z0][ax[0]]
      var key = ax[0] + ':' + ax[1]
      ;(groups[key] = groups[key] || { axis: ax[0], sense: ax[1], members: [] }).members.push({ id: id, at: at })
    }
    for (var g in groups) {
      var gr = groups[g]
      var extent = [whole.x1 - whole.x0, whole.y1 - whole.y0, whole.z1 - whole.z0][gr.axis]
      var step2 = Math.max(largest * 0.08, extent * 0.26)
      gr.members.sort(function (a, b) { return b.at - a.at || (a.id < b.id ? -1 : 1) })
      for (var r = 0; r < gr.members.length; r++) {
        var o = [0, 0, 0]
        o[gr.axis] = gr.sense * step2 * (gr.members.length - r)
        offsets[gr.members[r].id] = o
      }
    }
    return offsets
  }

  function tones(ground, ink, accent) {
    var dark = lum(ground) < 0.42
    var t = dark
      ? { body: [0.3, 0.2, 0.12, 0.05], light: [0.5, 0.36, 0.24, 0.1], dark: [0.15, 0.09, 0.05, 0.02] }
      : { body: [0.03, 0.1, 0.2, 0.36], light: [0, 0.05, 0.11, 0.24], dark: [0.2, 0.3, 0.42, 0.58] }
    var lighter = lum(ground) > lum(ink) ? ground : ink
    var darker = lighter === ground ? ink : ground
    var pal = { dark: dark, ground: ground, ink: ink, line: cmix(ground, ink, dark ? 0.58 : 0.82), lighter: lighter, darker: darker, accent: accent, tones: {} }
    for (var k in t) pal.tones[k] = { top: cmix(ground, ink, t[k][0]), left: cmix(ground, ink, t[k][1]), right: cmix(ground, ink, t[k][2]), deep: cmix(ground, ink, t[k][3]) }
    pal.tones.accent = { top: cmix(accent, lighter, 0.24), left: accent, right: cmix(accent, darker, 0.2), deep: cmix(accent, darker, 0.42) }
    for (var n in pal.tones) pal.tones[n].glint = cmix(pal.tones[n].top, lighter, 0.55)
    pal.tints = {}
    return pal
  }
  /*
   * A solid may name its OWN colour — tone: '#c99a5b' — beside the four tones.
   * The four are mixtures of the ground and the ink, with one accent: right for
   * a machine, and the reason a desk under a wall of sticky notes came back as
   * a grey table (2026-12-15) when its film was asked to open 'in matter and
   * colour'. Shaded like the accent, so a coloured part sits in the same light
   * as the rest. Anything that is not a hex colour is no tone at all, and the
   * solid is drawn in 'body'.
   */
  function tint(pal, c) {
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(c || ''))) return null
    var key = String(c).toLowerCase()
    if (!pal.tints[key]) {
      var top = cmix(key, pal.lighter, 0.24)
      pal.tints[key] = { top: top, left: key, right: cmix(key, pal.darker, 0.2), deep: cmix(key, pal.darker, 0.42), glint: cmix(top, pal.lighter, 0.55) }
    }
    return pal.tints[key]
  }

  function on(q, u, v) {
    var x0 = q[0][0] + (q[1][0] - q[0][0]) * u, y0 = q[0][1] + (q[1][1] - q[0][1]) * u
    var x1 = q[3][0] + (q[2][0] - q[3][0]) * u, y1 = q[3][1] + (q[2][1] - q[3][1]) * u
    return [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v]
  }
  function ring(P, cx, cy, cz, R, axis, along, n, a0, a1) {
    var pts = []
    a0 = a0 === undefined ? 0 : a0
    a1 = a1 === undefined ? Math.PI * 2 : a1
    for (var q = 0; q <= n; q++) {
      var t = a0 + (a1 - a0) * q / n
      pts.push(axis === 'x' ? P(cx + along, cy + R * Math.cos(t), cz + R * Math.sin(t)) : axis === 'y' ? P(cx + R * Math.cos(t), cy + along, cz + R * Math.sin(t)) : P(cx + R * Math.cos(t), cy + R * Math.sin(t), cz + along))
    }
    return pts
  }
  function hull(pts) {
    var p = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1] })
    var cross = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]) }
    var lo = [], up = [], i
    for (i = 0; i < p.length; i++) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop(); lo.push(p[i]) }
    for (i = p.length - 1; i >= 0; i--) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop(); up.push(p[i]) }
    lo.pop(); up.pop()
    return lo.concat(up)
  }

  /*
   * One solid as drawables: { pts, closed, fill, stroke, w, kind } — 'kind' is
   * 'face' (a surface), 'edge' (a line that may draw itself), 'detail' or
   * 'finish'. 'disc' items are circles { c, r }.
   */
  function shapes(s, o, P, k, pal) {
    var ox = o ? o[0] : 0, oy = o ? o[1] : 0, oz = o ? o[2] : 0
    var tone = pal.tones[s.tone] || tint(pal, s.tone) || pal.tones.body
    var lw = clamp(k * 0.045, 0.75, 1.6)
    var out = []
    if (s.k === 'box') {
      var x0 = s.at[0] + ox, y0 = s.at[1] + oy, z0 = s.at[2] + oz, x1 = x0 + s.size[0], y1 = y0 + s.size[1], z1 = z0 + s.size[2]
      var h00 = z1, h10 = z1, h11 = z1, h01 = z1, seen = true, lean = null
      if (s.slope) {
        var low = z1 - s.slope.drop
        if (s.slope.to === '+x') { h10 = low; h11 = low; lean = 'right' } else if (s.slope.to === '+y') { h11 = low; h01 = low; lean = 'left' } else if (s.slope.to === '-x') { h00 = low; h01 = low; seen = s.slope.drop < s.size[0] } else { h00 = low; h10 = low; seen = s.slope.drop < s.size[1] }
      }
      var quads = {}
      if (h11 > z0 + 1e-6 || h01 > z0 + 1e-6) quads.left = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, h11), P(x0, y1, h01)]
      if (h11 > z0 + 1e-6 || h10 > z0 + 1e-6) quads.right = [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, h10), P(x1, y1, h11)]
      if (seen) quads.top = [P(x0, y1, h01), P(x1, y1, h11), P(x1, y0, h10), P(x0, y0, h00)]
      var topFill = lean === 'right' ? cmix(tone.top, tone.right, 0.5) : lean === 'left' ? cmix(tone.top, tone.left, 0.5) : tone.top
      var fills = { left: tone.left, right: tone.right, top: topFill }
      var faces = ['right', 'left', 'top']
      for (var f = 0; f < 3; f++) {
        var q = quads[faces[f]]
        if (!q) continue
        out.push({ pts: q, closed: true, fill: fills[faces[f]], kind: 'face', face: faces[f], shade: faces[f] !== 'top' })
        out.push({ pts: q, closed: true, stroke: pal.line, w: lw, kind: 'edge' })
        for (var di = 0; di < s.details.length; di++) {
          var d = s.details[di]
          if (d.face !== faces[f]) continue
          var r = d.rect, fillD = d.accent ? pal.accent : tone.deep
          if (d.kind === 'panel') out.push({ pts: [on(q, r[0], r[1]), on(q, r[2], r[1]), on(q, r[2], r[3]), on(q, r[0], r[3])], closed: true, fill: fillD, stroke: pal.line, w: lw * 0.8, kind: 'detail' })
          else if (d.kind === 'grille') for (var gi = 1; gi <= d.n; gi++) { var vv = r[1] + (r[3] - r[1]) * gi / (d.n + 1); out.push({ pts: [on(q, r[0], vv), on(q, r[2], vv)], stroke: d.accent ? pal.accent : pal.line, w: lw, kind: 'detail' }) }
          else if (d.kind === 'slot') { var mid = (r[1] + r[3]) / 2; out.push({ pts: [on(q, r[0], mid), on(q, r[2], mid)], stroke: fillD, w: Math.max(lw * 2.4, 2), kind: 'detail' }) }
          else if (d.kind === 'screws') { var a0 = on(q, r[0], r[1]), a1 = on(q, r[2], r[3]); var sr = clamp(Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) * 0.022, 1.2, 4); var cs = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]; for (var ci = 0; ci < 4; ci++) out.push({ c: on(q, cs[ci][0], cs[ci][1]), r: sr, fill: fillD, stroke: pal.line, w: lw * 0.7, kind: 'detail' }) }
          else for (var ii = 0; ii < d.n; ii++) for (var jj = 0; jj < d.m; jj++) out.push({ c: on(q, r[0] + (r[2] - r[0]) * (ii + 0.5) / d.n, r[1] + (r[3] - r[1]) * (jj + 0.5) / d.m), r: Math.max(1, lw * 1.6), fill: fillD, kind: 'detail' })
        }
      }
      if (!s.slope && quads.top) {
        out.push({ pts: [P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], stroke: tone.glint, w: lw * 1.15, alpha: 0.7, kind: 'finish' })
        out.push({ pts: [P(x1, y1, z1), P(x1, y1, z0)], stroke: tone.glint, w: lw * 0.8, alpha: 0.32, kind: 'finish' })
      }
      return out
    }
    if (s.k === 'cyl') {
      var n = 28, cx = s.at[0] + ox, cy = s.at[1] + oy, cz = s.at[2] + oz
      if (s.axis === 'z') {
        var L = Math.PI * 0.75, F = Math.PI * 0.25, Rr = -Math.PI * 0.25
        out.push({ pts: ring(P, cx, cy, cz, s.r, 'z', 0, n / 4, L, F).concat(ring(P, cx, cy, cz, s.r2, 'z', s.h, n / 4, F, L)), closed: true, fill: tone.left, kind: 'face' })
        out.push({ pts: ring(P, cx, cy, cz, s.r, 'z', 0, n / 4, F, Rr).concat(ring(P, cx, cy, cz, s.r2, 'z', s.h, n / 4, Rr, F)), closed: true, fill: tone.right, kind: 'face' })
        out.push({ pts: [P(cx + s.r2 * Math.cos(L), cy + s.r2 * Math.sin(L), cz + s.h)].concat(ring(P, cx, cy, cz, s.r, 'z', 0, n / 2, L, Rr), [P(cx + s.r2 * Math.cos(Rr), cy + s.r2 * Math.sin(Rr), cz + s.h)]), stroke: pal.line, w: lw, kind: 'edge' })
        out.push({ pts: ring(P, cx, cy, cz, s.r, 'z', 0, 8, Math.PI * 0.36, Math.PI * 0.52).concat(ring(P, cx, cy, cz, s.r2, 'z', s.h, 8, Math.PI * 0.52, Math.PI * 0.36)), closed: true, fill: tone.glint, alpha: 0.32, kind: 'finish' })
        if (s.r2 > 0) {
          var cap = ring(P, cx, cy, cz, s.r2, 'z', s.h, n)
          out.push({ pts: cap, closed: true, fill: tone.top, kind: 'face', face: 'top' })
          out.push({ pts: cap, closed: true, stroke: pal.line, w: lw, kind: 'edge' })
          out.push({ pts: ring(P, cx, cy, cz, s.r2, 'z', s.h, 16, -Math.PI * 0.25, Math.PI * 0.75), stroke: tone.glint, w: lw * 1.1, alpha: 0.7, kind: 'finish' })
        }
        return out
      }
      var far = ring(P, cx, cy, cz, s.r, s.axis, 0, n - 1, 0, Math.PI * 2 * (n - 1) / n)
      var near = ring(P, cx, cy, cz, s.r2, s.axis, s.h, n - 1, 0, Math.PI * 2 * (n - 1) / n)
      var body = hull(far.concat(near))
      out.push({ pts: body, closed: true, fill: cmix(tone.top, s.axis === 'x' ? tone.left : tone.right, 0.5), kind: 'face' })
      out.push({ pts: body, closed: true, stroke: pal.line, w: lw, kind: 'edge' })
      if (s.r2 > 0) {
        out.push({ pts: near, closed: true, fill: s.axis === 'x' ? tone.right : tone.left, kind: 'face' })
        out.push({ pts: near, closed: true, stroke: pal.line, w: lw, kind: 'edge' })
      }
      return out
    }
    if (s.k === 'ball') {
      var c = P(s.at[0] + ox, s.at[1] + oy, s.at[2] + oz), RR = s.r * k * 0.94
      out.push({ c: c, r: RR, fill: tone.right, kind: 'face' })
      out.push({ c: c, r: RR, stroke: pal.line, w: lw, kind: 'edge' })
      out.push({ c: [c[0] - RR * 0.14, c[1] - RR * 0.14], r: RR * 0.8, fill: tone.left, kind: 'face' })
      out.push({ c: [c[0] - RR * 0.3, c[1] - RR * 0.3], r: RR * 0.42, fill: tone.top, kind: 'face' })
      return out
    }
    var pp = []
    for (var pi = 0; pi < s.pts.length; pi++) pp.push(P(s.pts[pi][0] + ox, s.pts[pi][1] + oy, s.pts[pi][2] + oz))
    var wide = Math.max(1.5, s.w * k)
    out.push({ pts: pp, stroke: pal.line, w: wide + lw * 2, kind: 'edge', cap: true })
    out.push({ pts: pp, stroke: tone.left, w: wide, kind: 'face', cap: true })
    return out
  }

  function length(pts, closed) {
    var L = 0
    for (var i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    if (closed && pts.length > 2) L += Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1])
    return L
  }

  /**
   * A figure, ready to draw: Mocky.iso.figure({ solids, parts }). Its methods:
   *
   *   fig.draw(ctx, opts)   draws one frame. opts:
   *     at: [x, y]      where the figure's middle goes, in canvas pixels
   *     size: px        the size of the figure's larger side
   *     spread: 0…1     how far apart the listed parts are (exploded view) — or
   *                     a function (partId, index) → 0…1, so each part leaves on
   *                     its own beat (Mocky.stagger) with its own bounce (spring)
   *     draw: 0…1       how much of the LINE drawing exists — 0 nothing, 1 all
   *                     of it; lines draw in the painter's order, so the
   *                     object builds itself from the back
   *     fill: 0…1       how solid the surfaces are (0 = a line drawing)
   *     line: colour    the line colour while it draws (a blueprint's cyan)
   *     ground, ink, accent: colours the tones are mixed from
   *     finish: 0…1     shadows, catch-lights, sheen
   *     guides: true    dashed paths of the travelling parts
   *     sweep: 0…1      a band of light crossing the object, and only it
   *   fig.point(part, opts)  the screen point of a part's top centre (or the
   *                          whole figure's when part is null), for a label to
   *                          point to. A camera aimed at it puts the part's TOP
   *                          in the middle of the frame and sinks the rest
   *   fig.box(part, opts)    the screen rect { x0, y0, x1, y1 } the part (or the
   *                          whole figure, its floor shadow included) covers at
   *                          that spread: what Mocky.shot frames and what
   *                          Mocky.camera's 'keep' holds in the frame
   *   fig.parts             the parts as given
   */
  function figure(spec) {
    var figureLayer = null
    var solids = solidsOf(spec && spec.solids)
    var parts = (spec && spec.parts) || []
    var offs = explosion(solids, parts)
    var rest = solids.map(function (s) { return bounds(s) })
    var both = rest.slice()
    solids.forEach(function (s) { if (s.part && offs[s.part]) both.push(bounds(s, offs[s.part])) })
    var U = union(both)
    var whole = union(rest)
    var minX = (U.x0 - U.y1) * C, maxX = (U.x1 - U.y0) * C, minY = (U.x0 + U.y0) * S - U.z1, maxY = (U.x1 + U.y1) * S - U.z0
    function frame(opts) {
      var o = opts || {}
      var size = o.size || 600
      var k = size / Math.max(maxX - minX, maxY - minY)
      var at = pair(o.at) || [size / 2, size / 2]
      var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2
      var P = function (x, y, z) { return [at[0] + ((x - y) * C - cx) * k, at[1] + ((x + y) * S - (z || 0) - cy) * k] }
      return { k: k, P: P }
    }
    /* 'spread' is a number for the whole figure, or a function (partId, index)
       for a cascade: each part leaving on its own beat, with its own bounce. */
    function spreader(sp) {
      if (typeof sp === 'function') {
        var index = {}
        parts.forEach(function (p, i) { index[p.id] = i })
        return function (id) { return clamp(Number(sp(id, index[id])) || 0, -0.5, 1.5) }
      }
      var v = clamp(Number(sp) || 0, -0.5, 1.5)
      return function () { return v }
    }
    function offsetOf(s, spreadOf) {
      var oo = s.part && offs[s.part]
      if (!oo) return null
      var t = spreadOf(s.part)
      return [oo[0] * t, oo[1] * t, oo[2] * t]
    }
    return {
      parts: parts,
      solids: solids,
      point: function (part, opts) {
        var fr = frame(opts), sp = spreader(opts && opts.spread)
        var list = []
        solids.forEach(function (s) { if (!part || s.part === part) list.push(bounds(s, offsetOf(s, sp))) })
        if (!list.length) list = rest
        var u = union(list)
        return asPoint(fr.P((u.x0 + u.x1) / 2, (u.y0 + u.y1) / 2, u.z1))
      },
      box: function (part, opts) {
        var fr = frame(opts), sp = spreader(opts && opts.spread), P = fr.P
        var pts = []
        solids.forEach(function (s) {
          if (part && s.part !== part) return
          var b = bounds(s, offsetOf(s, sp))
          pts.push(P(b.x0, b.y1, b.z0), P(b.x1, b.y0, b.z0), P(b.x0, b.y0, b.z1), P(b.x1, b.y1, b.z0))
        })
        if (!pts.length) return null
        if (!part) {
          // The floor shadow is part of the drawing: its far corner is what a
          // tight frame cuts first. Same quad as draw() paints.
          var feet = union(rest.filter(function (b) { return b.z0 <= whole.z0 + 0.01 })), m = Math.max(whole.x1 - whole.x0, whole.y1 - whole.y0) * 0.06
          pts.push(P(feet.x0 - m * 0.2, feet.y1 + m * 0.6, whole.z0), P(feet.x1 + m * 1.6, feet.y1 + m * 0.6, whole.z0), P(feet.x1 + m * 1.6, feet.y0 - m * 1.2, whole.z0))
        }
        var r = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
        pts.forEach(function (p) { r.x0 = Math.min(r.x0, p[0]); r.x1 = Math.max(r.x1, p[0]); r.y0 = Math.min(r.y0, p[1]); r.y1 = Math.max(r.y1, p[1]) })
        // The outline round the outside: an edge is at most 1.6 px wide.
        var pad = 2
        r.x0 -= pad; r.y0 -= pad; r.x1 += pad; r.y1 += pad
        return r
      },
      draw: function (ctx, opts) {
        var o = opts || {}
        var sw = Number(o.sweep)
        /* A light sweep that can touch the OBJECT and nothing else: the figure
           is painted on a canvas of its own under the same transform, the band
           is laid over what it painted, and the result goes back on top. Asked
           of a model as "draw the subject on its own canvas first", it was done
           on the whole frame, and an orange band crossed an empty corner. */
        if (sw > 0 && sw < 1 && ctx.canvas && typeof ctx.getTransform === 'function') {
          var cvs = ctx.canvas
          if (!figureLayer || figureLayer.width !== cvs.width || figureLayer.height !== cvs.height) {
            figureLayer = cvs.ownerDocument.createElement('canvas')
            figureLayer.width = cvs.width
            figureLayer.height = cvs.height
          }
          var fx = figureLayer.getContext('2d')
          fx.setTransform(1, 0, 0, 1, 0, 0)
          fx.clearRect(0, 0, figureLayer.width, figureLayer.height)
          fx.setTransform(ctx.getTransform())
          var inner = {}
          for (var key in o) inner[key] = o[key]
          inner.sweep = 0
          this.draw(fx, inner)
          M.fx.sweep(fx, figureLayer.width, figureLayer.height, sw, o.sweepColor || '#fff4e0', 0.16)
          ctx.save()
          ctx.setTransform(1, 0, 0, 1, 0, 0)
          ctx.drawImage(figureLayer, 0, 0)
          ctx.restore()
          return
        }
        var fr = frame(o), P = fr.P, k = fr.k
        var spreadOf = spreader(o.spread)
        var spread = 0
        parts.forEach(function (p) { spread = Math.max(spread, spreadOf(p.id)) })
        var reveal = o.draw === undefined ? 1 : clamp(o.draw, 0, 1)
        var fill = o.fill === undefined ? 1 : clamp(o.fill, 0, 1)
        var finish = o.finish === undefined ? 1 : clamp(o.finish, 0, 1)
        var pal = tones(o.ground || '#101014', o.ink || '#f2f2f2', o.accent || '#f59e0b')
        /* A line drawing is read by its lines: as the matter drains they go from
           the quiet edge of a solid to the full ink. Left at the edge's colour, the
           plan of a film on a night ground was a drawing nobody could see. */
        var lineColor = o.line || (fill < 1 ? cmix(pal.line, pal.ink, 1 - fill) : pal.line)
        var boxes = solids.map(function (s) { return bounds(s, offsetOf(s, spreadOf)) })
        var ord = order(boxes)
        ctx.save()
        /* The alpha the caller set is kept and multiplied through: the figure sets
           its own as it paints, and written over the caller's it made a motion
           streak (Mocky.fx.blur) five opaque copies, and a cross-fade a cut. */
        var A = ctx.globalAlpha
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'
        // The shadow on the floor, under everything.
        if (finish > 0 && fill > 0) {
          var feet = rest.filter(function (b) { return b.z0 <= whole.z0 + 0.01 }), fu = union(feet)
          var m = Math.max(whole.x1 - whole.x0, whole.y1 - whole.y0) * 0.06
          ctx.save()
          ctx.globalAlpha = A * 0.45 * finish * fill
          ctx.filter = 'blur(' + Math.max(2, k * 1.6).toFixed(1) + 'px)'
          ctx.fillStyle = pal.darker
          poly(ctx, [P(fu.x0 - m * 0.2, fu.y1 + m * 0.6, whole.z0), P(fu.x1 + m * 1.6, fu.y1 + m * 0.6, whole.z0), P(fu.x1 + m * 1.6, fu.y0 - m * 1.2, whole.z0), P(fu.x0 - m * 0.2, fu.y0 - m * 1.2, whole.z0)], true)
          ctx.fill()
          ctx.restore()
        }
        // The dashed paths the parts travelled.
        if (o.guides !== false && spread > 0.02) {
          ctx.save()
          ctx.setLineDash([k * 1.6, k * 1.2])
          ctx.strokeStyle = lineColor
          ctx.lineWidth = Math.max(1, k * 0.05)
          ctx.globalAlpha = A * 0.55 * Math.min(1, spread * 3)
          var seenP = {}
          solids.forEach(function (s) {
            if (!s.part || !offs[s.part] || seenP[s.part]) return
            seenP[s.part] = 1
            var h = union(solids.filter(function (q) { return q.part === s.part }).map(function (q) { return bounds(q) }))
            var oo = offsetOf(s, spreadOf), c3 = [(h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2, (h.z0 + h.z1) / 2]
            if (Math.abs(spreadOf(s.part)) < 0.02) return
            poly(ctx, [P(c3[0], c3[1], c3[2]), P(c3[0] + oo[0], c3[1] + oo[1], c3[2] + oo[2])], false)
            ctx.stroke()
          })
          ctx.restore()
        }
        // The line drawing's budget: each solid's lines draw in turn, in paint order.
        var nn = ord.length
        for (var oi = 0; oi < nn; oi++) {
          var i = ord[oi], s = solids[i]
          var share = clamp(reveal * nn - oi * 0.6, 0, 1.4) / 1.4
          var list = shapes(s, offsetOf(s, spreadOf), P, k, pal)
          for (var li = 0; li < list.length; li++) {
            var it = list[li]
            if (it.kind === 'face' && fill > 0) {
              ctx.globalAlpha = A * fill * (it.alpha === undefined ? 1 : it.alpha)
              ctx.fillStyle = it.fill
              if (it.c) { ctx.beginPath(); ctx.arc(it.c[0], it.c[1], it.r, 0, Math.PI * 2); ctx.fill() } else if (it.closed) { poly(ctx, it.pts, true); ctx.fill() } else { ctx.strokeStyle = it.fill; ctx.lineWidth = it.w; poly(ctx, it.pts, false); ctx.stroke() }
              if (it.shade && finish > 0) {
                var ys = it.pts.map(function (p) { return p[1] }), ya = Math.min.apply(null, ys), yb = Math.max.apply(null, ys)
                var g = ctx.createLinearGradient(0, ya, 0, yb)
                g.addColorStop(0, M.color.alpha(pal.darker, 0)); g.addColorStop(1, M.color.alpha(pal.darker, 0.34 * finish))
                ctx.fillStyle = g; poly(ctx, it.pts, true); ctx.fill()
              }
            } else if (it.kind === 'edge' || (it.kind === 'detail' && it.stroke && !it.fill)) {
              if (share <= 0) continue
              ctx.globalAlpha = A
              ctx.strokeStyle = fill >= 1 ? it.stroke : (it.kind === 'edge' ? lineColor : it.stroke)
              ctx.lineWidth = fill >= 1 ? it.w : Math.max(it.w, k * 0.06)
              if (it.c) { ctx.beginPath(); ctx.arc(it.c[0], it.c[1], it.r, 0, Math.PI * 2 * share); ctx.stroke(); continue }
              var len = length(it.pts, it.closed)
              if (share < 1) { ctx.setLineDash([len * share, len]); ctx.lineDashOffset = 0 } else ctx.setLineDash([])
              poly(ctx, it.pts, it.closed)
              ctx.stroke()
              ctx.setLineDash([])
            } else if (it.kind === 'detail' && fill > 0) {
              ctx.globalAlpha = A * fill
              ctx.fillStyle = it.fill || 'transparent'
              if (it.c) { ctx.beginPath(); ctx.arc(it.c[0], it.c[1], it.r, 0, Math.PI * 2); ctx.fill(); if (it.stroke) { ctx.strokeStyle = it.stroke; ctx.lineWidth = it.w; ctx.stroke() } } else { poly(ctx, it.pts, it.closed); if (it.fill) ctx.fill(); if (it.stroke) { ctx.strokeStyle = it.stroke; ctx.lineWidth = it.w; ctx.stroke() } }
            } else if (it.kind === 'finish' && finish > 0 && fill > 0) {
              ctx.globalAlpha = A * (it.alpha === undefined ? 1 : it.alpha) * finish * fill
              if (it.closed) { ctx.fillStyle = it.fill; poly(ctx, it.pts, true); ctx.fill() } else { ctx.strokeStyle = it.stroke; ctx.lineWidth = it.w; poly(ctx, it.pts, false); ctx.stroke() }
            }
          }
        }
        ctx.restore()
      },
    }
  }
  /*
   * A point is [x, y] here, and a model reads it as { x, y } half the time. The
   * first Motion Ultra film a model wrote (2026-12-15) did, on fig.point: every
   * coordinate after it was NaN, a canvas ignores a NaN in silence, and the
   * film lost its plan and the names of its parts without one error. So a point
   * this kit RETURNS answers to both, and one it is GIVEN may be either.
   */
  function asPoint(p) { p.x = p[0]; p.y = p[1]; return p }
  function pair(v) {
    if (!v) return null
    var x = Array.isArray(v) ? v[0] : v.x, y = Array.isArray(v) ? v[1] : v.y
    return isFinite(x) && isFinite(y) ? [Number(x), Number(y)] : null
  }
  function poly(ctx, pts, closed) {
    ctx.beginPath()
    for (var i = 0; i < pts.length; i++) i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1])
    if (closed) ctx.closePath()
  }
  M.iso = { figure: figure, _solids: solidsOf, _bounds: bounds, _order: order, _explosion: explosion, _shapes: shapes }

  // ── words ───────────────────────────────────────────────────────────────
  /**
   * Draws 'text' at (x, y) (left of its baseline), revealed through a mask:
   * each word (or letter, by: 'char') rises out of a slot under it, one after
   * another. progress 0…1 over the whole line; 'step' the share each unit waits
   * after the previous. Returns the line's width.
   */
  M.text = {
    reveal: function (ctx, text, x, y, o) {
      o = o || {}
      var size = o.size || 64
      ctx.save()
      ctx.font = (o.weight || 800) + ' ' + size + 'px ' + (o.family || 'system-ui, "Segoe UI", Inter, Helvetica, Arial, sans-serif')
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = o.color || '#fff'
      var units = o.by === 'char' ? String(text).split('') : String(text).split(/(\s+)/)
      var n = units.filter(function (u) { return u.trim() }).length || 1
      var step = o.step === undefined ? 0.6 / n : o.step
      var dur = Math.max(0.05, 1 - step * (n - 1))
      var cx = x, idx = 0
      var p = clamp(o.progress === undefined ? 1 : o.progress, 0, 1)
      var ease = o.ease || E.outExpo
      for (var i = 0; i < units.length; i++) {
        var u = units[i], w = ctx.measureText(u).width
        if (u.trim()) {
          var k = ease(clamp((p - idx * step) / dur, 0, 1))
          if (k > 0) {
            ctx.save()
            ctx.beginPath()
            ctx.rect(cx - size * 0.1, y - size * 1.05, w + size * 0.2, size * 1.35)
            ctx.clip()
            ctx.globalAlpha = Math.min(1, k * 1.4)
            ctx.fillText(u, cx, y + (1 - k) * size * 1.1)
            ctx.restore()
          }
          idx++
        }
        cx += w
      }
      ctx.restore()
      return cx - x
    },
    width: function (ctx, text, o) {
      o = o || {}
      ctx.save()
      ctx.font = (o.weight || 800) + ' ' + (o.size || 64) + 'px ' + (o.family || 'system-ui, "Segoe UI", Inter, Helvetica, Arial, sans-serif')
      var w = ctx.measureText(text).width
      ctx.restore()
      return w
    },
  }

  // ── effects ─────────────────────────────────────────────────────────────
  M.fx = {
    /** A darkened edge, which puts the eye in the middle. */
    vignette: function (ctx, w, h, strength, color) {
      var g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.hypot(w, h) * 0.6)
      g.addColorStop(0, M.color.alpha(color || '#000000', 0))
      g.addColorStop(1, M.color.alpha(color || '#000000', strength === undefined ? 0.55 : strength))
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore()
    },
    /** Film grain, deterministic per frame index. */
    grain: function (ctx, w, h, frame, amount) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalAlpha = amount === undefined ? 0.06 : amount
      for (var i = 0; i < 1400; i++) {
        var a = hash(i * 3.1 + frame * 91.7), b = hash(i * 7.3 + frame * 13.1), c = hash(i * 1.7 + frame * 5.3)
        ctx.fillStyle = c > 0.5 ? '#ffffff' : '#000000'
        ctx.fillRect(a * w, b * h, 2, 2)
      }
      ctx.restore()
    },
    /**
     * A band of light swept across what is already drawn: call it right after
     * drawing the subject, on the same canvas. k 0…1 is where the band is.
     */
    sweep: function (ctx, w, h, k, color, width) {
      var bw = (width || 0.18) * w, x = mix(-bw * 2, w + bw, k)
      var g = ctx.createLinearGradient(x, 0, x + bw, h * 0.35)
      g.addColorStop(0, M.color.alpha(color || '#ffffff', 0))
      g.addColorStop(0.5, M.color.alpha(color || '#ffffff', 0.38))
      g.addColorStop(1, M.color.alpha(color || '#ffffff', 0))
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore()
    },
    /**
     * Motion blur: calls draw(tt) at 'samples' times spread over 'span' seconds
     * before t, each fainter — the streak a fast camera or a fast part leaves.
     */
    blur: function (ctx, t, span, samples, draw) {
      var n = Math.max(1, samples || 5)
      for (var i = n - 1; i >= 0; i--) {
        ctx.save()
        ctx.globalAlpha = i === 0 ? 1 : 0.35 * (1 - i / n)
        draw(t - span * i / n)
        ctx.restore()
      }
    },
  }

  win.Mocky = M
})(window)
