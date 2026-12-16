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
 *   Mocky.diorama   a PLACE as a model on its block — a town, a landscape — that
 *                   a camera turns round, and that can lie down into its map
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
          details.push({ face: d.face, kind: d.kind, rect: r, n: d.n || 4, m: d.m || 1, accent: d.accent === true, lit: clamp(Number(d.lit) || 0, 0, 1), seed: Number(d.seed) || 0 })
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
          else if (d.kind === 'windows') {
            /* A building's windows: n across, m floors, a share of them LIT in the
               accent. Rows of dots read as rivets, and a town of boxes with rivets
               on them is a warehouse district; lit, the same town is a night. */
            for (var wi = 0; wi < d.n; wi++) for (var wj = 0; wj < d.m; wj++) {
              var wu0 = r[0] + (r[2] - r[0]) * (wi + 0.2) / d.n, wu1 = r[0] + (r[2] - r[0]) * (wi + 0.8) / d.n
              var wv0 = r[1] + (r[3] - r[1]) * (wj + 0.22) / d.m, wv1 = r[1] + (r[3] - r[1]) * (wj + 0.76) / d.m
              var on_ = hash(wi * 7.31 + wj * 13.17 + d.seed * 3.7) < d.lit
              out.push({ pts: [on(q, wu0, wv0), on(q, wu1, wv0), on(q, wu1, wv1), on(q, wu0, wv1)], closed: true, fill: on_ ? pal.accent : fillD, kind: 'detail' })
            }
          }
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
      /* Any point of the object's own space, on screen: where a bus is on a
         street, where a flag stands on a roof. [x, y, z] or { x, y, z }. */
      project: function (p, opts) {
        var v = Array.isArray(p) ? p : [p && p.x, p && p.y, p && p.z]
        return asPoint(frame(opts).P(Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 0))
      },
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

  // ── a place, as a model on its block ────────────────────────────────────
  /*
   * A DIORAMA: a square block of land cut out of the world — relief, water that
   * runs and falls, woods, a town built in quarters, streets, boats — seen by a
   * camera that TURNS round it. Mocky.diorama({ place, seed, season, … }).
   *
   * It replaces a town drawn as a grid of blocks and a landscape drawn as
   * ridges one behind another, both written on 2026-12-16 and both refused the
   * same day ("ce n'est pas à ça que je pensais"). What the user had in mind was
   * the miniature of a place that the skills they had just installed make: a
   * block of terrain you could turn in your hand. Those skills are under
   * non-commercial licences, so nothing of them is here and none of their files
   * was read — they were looked at as pictures. A block diorama is everybody's
   * idea; this drawing is ours.
   *
   * How it holds together:
   *  - The model names a PLACE out of a closed list and the kit builds it, the
   *    same on every frame. Described house by house a town is three hundred
   *    boxes nobody writes; described as what it IS, it is one word.
   *  - Orthographic, so the painter's order is exact and costs no sort: with
   *    the camera's direction on the ground (sin yaw, cos yaw), a cell can only
   *    be hidden by a cell further along BOTH axes, so walking the grid in that
   *    order is right whatever the relief. A thing standing on several cells is
   *    drawn with the LAST of them.
   *  - A town is QUARTERS, and no house is its neighbour: a place lines its
   *    streets with houses of a named cut (CUT) painted from its own table
   *    (TOWN), and sets down what makes a quarter — a market, a works, towers,
   *    a fort, mills, parasols. One house in one list of beiges, three hundred
   *    times, was the first version, and the verdict on it was that it lacked
   *    variety in its buildings and above all in its colours.
   *  - What moves is a function of t alone: the falls, the glints, the mist,
   *    the boats, the shadows of clouds, a mill's sails, a lighthouse's beam.
   *  - A film's moves are numbers on the view. 'rise' lays the relief flat,
   *    'fill' drains the colour down to a surveyor's plan, 'grow' brings the
   *    woods and the houses up in a wave, 'lift' takes the place apart in
   *    layers, 'night' lights the windows.
   */
  ;(function () {
    var S = 100 // the block's side, in world units
    var T = 5 // how thick the block is under its lowest ground

    function h2(i, j, s) { var x = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return x - Math.floor(x) }
    function n2(x, y, s) {
      var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j
      var u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
      return mix(mix(h2(i, j, s), h2(i + 1, j, s), u), mix(h2(i, j + 1, s), h2(i + 1, j + 1, s), u), v)
    }
    function fbm(x, y, s, oct) {
      var a = 0.5, f = 1, sum = 0, norm = 0
      for (var o = 0; o < oct; o++) { sum += a * n2(x * f, y * f, s + o * 13); norm += a; a *= 0.5; f *= 2 }
      return sum / norm
    }
    function sstep(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k) }
    function rgbOf(c) { var v = parseInt(String(c).slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255] }

    var NAT = {
      grass: [[126, 172, 98], [158, 190, 108], [108, 156, 92]],
      dry: [204, 192, 132], floor: [96, 142, 86], rock: [206, 196, 178], rockDark: [172, 162, 146], sand: [230, 214, 172],
      snow: [244, 246, 248], soil: [[128, 98, 72], [182, 150, 114], [204, 182, 150]], bedrock: [176, 166, 152],
      shallow: [138, 214, 204], mid: [62, 166, 190], deep: [36, 108, 154], foam: [244, 252, 251],
      road: [224, 210, 182], plaza: [233, 221, 197], wood: [150, 98, 62], trunk: [108, 80, 58],
      leaf: {
        summer: [[78, 140, 74], [98, 160, 84], [62, 122, 72], [122, 174, 88], [146, 186, 92]],
        autumn: [[214, 120, 48], [196, 74, 48], [232, 168, 56], [150, 150, 70], [176, 56, 44]],
        spring: [[132, 188, 110], [240, 170, 190], [160, 204, 120], [246, 198, 210], [112, 170, 96]],
        winter: [[150, 160, 150], [232, 236, 238], [120, 132, 126], [214, 222, 226], [170, 178, 172]]
      },
      pine: [[44, 98, 74], [56, 112, 80], [36, 84, 70]],
      wall: [[242, 216, 167], [235, 192, 139], [232, 168, 124], [244, 227, 193], [217, 143, 108], [241, 201, 176], [233, 213, 160], [226, 150, 120], [250, 238, 214], [214, 106, 84]],
      roof: [[181, 87, 58], [201, 111, 74], [166, 75, 52], [140, 143, 148], [111, 119, 128], [190, 98, 64]],
      window: [66, 80, 98], lit: [255, 214, 130]
    }

    /* A town's paint, one table per character. Painted from one list of warm
       beiges, the first towns read as one house three hundred times — "les
       bâtiments et les couleurs manquent de diversité" was the verdict on them.
       'wall' is what a house is picked from (never its neighbour's), 'shut' its
       shutters and doors, 'awn' the awning over a shop, 'base' a ground floor
       in its own stone. */
    var TOWN = {
      // A painted harbour: yellows, pinks and reds under slate, green shutters.
      riviera: {
        wall: [[243, 196, 84], [233, 160, 66], [236, 142, 112], [219, 98, 78], [196, 74, 64], [246, 222, 180], [241, 184, 168], [248, 234, 204], [176, 208, 186], [232, 208, 140], [228, 122, 98], [252, 242, 224], [214, 170, 120]],
        roof: [[146, 148, 152], [122, 126, 136], [158, 152, 144], [204, 110, 76], [184, 90, 60], [132, 136, 144]],
        shut: [[58, 112, 82], [44, 92, 72], [78, 128, 98], [110, 76, 54], [46, 96, 126]],
        awn: [[216, 74, 64], [46, 112, 162], [242, 192, 62], [60, 134, 98], [250, 246, 236], [228, 122, 62]],
        base: [[236, 226, 206], [222, 210, 190], [244, 236, 220]]
      },
      // A northern town on its river: brick, mustard, teal and plum, white trim.
      north: {
        wall: [[202, 82, 64], [228, 180, 62], [50, 112, 144], [128, 164, 124], [242, 228, 196], [220, 142, 96], [140, 78, 96], [64, 92, 130], [234, 168, 162], [186, 198, 206], [246, 242, 232], [96, 140, 132], [176, 96, 70], [238, 208, 120]],
        roof: [[94, 102, 114], [142, 76, 60], [204, 114, 78], [80, 92, 84], [66, 74, 86], [116, 88, 74]],
        shut: [[250, 248, 240], [44, 70, 96], [60, 96, 78], [120, 50, 44]],
        awn: [[206, 60, 54], [36, 98, 150], [244, 196, 60], [48, 128, 110], [250, 246, 236], [230, 120, 60], [150, 70, 130]],
        base: [[232, 224, 210], [214, 206, 196], [150, 140, 132]],
        // What an apartment block is painted in: the strong colours are the old town's.
        soft: [[242, 228, 196], [236, 208, 186], [222, 214, 204], [238, 190, 176], [196, 212, 220], [246, 242, 232], [230, 202, 140], [204, 220, 196], [218, 186, 168], [240, 214, 150]]
      },
      // An island village: whitewash, a few pastels, blue wood.
      aegean: {
        wall: [[252, 250, 244], [246, 242, 232], [252, 250, 244], [244, 238, 226], [248, 214, 204], [250, 230, 170], [208, 228, 238], [236, 184, 146], [252, 250, 244]],
        roof: [[244, 240, 230], [236, 230, 218], [204, 110, 76], [52, 114, 178]],
        shut: [[46, 112, 178], [34, 138, 140], [198, 72, 64], [58, 112, 82], [236, 176, 60]],
        awn: [[46, 112, 178], [250, 246, 236], [216, 74, 64], [242, 192, 62], [34, 138, 140]],
        base: [[250, 248, 240]]
      }
    }
    // Parasols, hulls, stalls: the small things that put colour between the houses.
    var BRIGHT = [[216, 74, 64], [46, 112, 162], [242, 192, 62], [60, 134, 98], [250, 246, 236], [228, 122, 62], [34, 138, 140], [226, 120, 150]]
    var BLOOM = [[240, 150, 180], [246, 200, 214], [250, 244, 236], [216, 110, 170], [248, 206, 96]]
    var STONE = [214, 202, 178], BRICK = [176, 96, 70], GLASS = [150, 190, 210]

    /* The cut of a house, by name: what a place asks for when it lines a street.
       Each takes the house's own geometry as given and settles its roof, its
       windows, the foot of its wall and what stands on its roof — from the
       house's own numbers (r), so a town is the same town on every frame. */
    var CUT = {
      // A painted row house: eaves to the street, shutters, a shop or a door at its foot.
      row: function (b, r, T) {
        var q = r(4)
        b.ridge = 'x'; b.roof = q < 0.13 ? 'flat' : q < 0.36 ? 'hip' : 'gable'; b.rh = 1 + r(5) * 0.7
        b.win = r(6) < 0.5 ? 'tall' : 'grid'; b.shut = T.shut[Math.floor(r(7) * T.shut.length)]; b.trim = [252, 246, 232]
        q = r(8); b.base = q < 0.42 ? 'shop' : q < 0.56 ? 'arcade' : 'door'; b.awn = T.awn[Math.floor(r(9) * T.awn.length)]
        if (r(10) < 0.34) b.basec = T.base[Math.floor(r(11) * T.base.length)]
        b.chim = r(12) < 0.5 ? 1 : 0; b.balc = r(13) < 0.4
        if (b.roof === 'flat') b.topk = r(14) < 0.55 ? 'terrace' : 'garden'
      },
      // A wide town house: hipped, corniced, a rusticated ground floor.
      palazzo: function (b, r, T) {
        b.ridge = 'x'; b.roof = r(4) < 0.75 ? 'hip' : 'mansard'; b.rh = 1.5 + r(5) * 0.6
        b.win = 'tall'; b.shut = T.shut[Math.floor(r(7) * T.shut.length)]; b.trim = [252, 246, 232]; b.bands = true
        b.base = r(8) < 0.5 ? 'arcade' : 'door'; b.basec = T.base[Math.floor(r(11) * T.base.length)]; b.gh = 3.2; b.balc = true; b.chim = 2
      },
      // A house in its garden.
      villa: function (b, r, T) {
        var q = r(4)
        b.roof = q < 0.5 ? 'hip' : q < 0.7 ? 'gable' : q < 0.86 ? 'flat' : 'mansard'; b.rh = 1.5 + r(5) * 0.7
        b.win = r(6) < 0.6 ? 'tall' : 'grid'; b.shut = T.shut[Math.floor(r(7) * T.shut.length)]; b.trim = [252, 246, 232]
        b.base = 'door'; b.chim = 1; b.balc = r(13) < 0.5
        if (b.roof === 'flat') b.topk = r(14) < 0.6 ? 'terrace' : 'garden'
      },
      // A narrow merchant's house, its gable to the street; one in five is timber-framed.
      canal: function (b, r, T) {
        b.ridge = 'y'; b.roof = r(4) < 0.86 ? 'gable' : 'hip'; b.rh = 1.7 + r(5) * 1.1
        b.win = 'tall'; b.trim = [250, 248, 240]; b.cw = 1.3
        b.base = r(8) < 0.5 ? 'shop' : 'door'; b.awn = T.awn[Math.floor(r(9) * T.awn.length)]; b.door = T.shut[Math.floor(r(7) * T.shut.length)]
        if (r(10) < 0.2) { b.timber = true; b.wall = [[246, 238, 220], [238, 214, 150], [232, 196, 168]][Math.floor(r(11) * 3)]; b.base = 'door' }
        b.chim = r(12) < 0.4 ? 1 : 0
      },
      // An apartment block on its street: a mansard or a flat roof, shops under awnings.
      block: function (b, r, T) {
        var q = r(4)
        b.ridge = 'x'; b.roof = q < 0.5 ? 'mansard' : q < 0.84 ? 'flat' : 'hip'; b.rh = b.roof === 'mansard' ? 1.9 : 1.3
        b.win = r(6) < 0.6 ? 'tall' : 'grid'; b.trim = [250, 248, 240]; b.bands = true; b.balc = r(13) < 0.6; b.fh = 2.4
        b.base = r(8) < 0.68 ? 'shop' : 'door'; b.awn = T.awn[Math.floor(r(9) * T.awn.length)]; b.gh = 2.8; b.basec = T.base[Math.floor(r(11) * T.base.length)]; b.from = T.soft
        if (b.roof === 'flat') b.topk = ['stair', 'garden', 'terrace', 'tank'][Math.floor(r(14) * 4)]
        else b.chim = 2
      },
      // A tower of offices or flats: ribbons of glass, something on the roof.
      slab: function (b, r) {
        b.roof = 'flat'; b.win = 'strip'; b.fh = 2.3; b.gh = 3.4; b.base = 'lobby'
        b.wall = b.wall || [[236, 234, 228], [214, 220, 226], [226, 214, 196], [196, 208, 214], [248, 246, 240], [92, 112, 134]][Math.floor(r(1) * 6)]
        b.window = [[120, 170, 198], [96, 150, 184], [150, 196, 212], [84, 128, 160]][Math.floor(r(6) * 4)]
        b.accent = BRIGHT[Math.floor(r(9) * BRIGHT.length)]
        b.topk = ['stair', 'tank', 'solar', 'garden'][Math.floor(r(14) * 4)]
      },
      // A brick warehouse on the quay: a big door, few windows.
      ware: function (b, r) {
        b.roof = r(4) < 0.7 ? 'gable' : 'shed'; b.rh = 1.6 + r(5) * 0.8; b.win = 'slit'; b.base = 'gate'; b.gh = 3
        b.wall = b.wall || [BRICK, [196, 112, 80], [150, 84, 66], [206, 168, 120], [120, 132, 140]][Math.floor(r(1) * 5)]
        b.door = BRIGHT[Math.floor(r(9) * BRIGHT.length)]; b.roofc = b.roofc || [[94, 102, 114], [116, 88, 74], [80, 92, 84]][Math.floor(r(3) * 3)]
      },
      // A whitewashed cube: a flat roof behind its parapet, blue wood.
      cube: function (b, r, T) {
        b.roof = 'flat'; b.win = 'few'; b.shut = T.shut[Math.floor(r(7) * T.shut.length)]; b.door = b.shut; b.base = 'door'; b.gh = 2.4
        b.roofc = [[240, 236, 226], [232, 226, 214], [226, 206, 180]][Math.floor(r(3) * 3)]
        b.topk = r(14) < 0.3 ? 'terrace' : r(14) < 0.45 ? 'garden' : undefined
      },
      // A cabin: one chimney, small panes.
      cabin: function (b) { b.chim = 1; b.win = 'few' }
    }

    // ── the places a block can be ───────────────────────────────────────────
    var PLACES = {}
    var LANDMARKS = ['church', 'hall', 'tower', 'lighthouse', 'mill', 'fort', 'market', 'cabin', 'spot']

    // A river that leaves a wooded plateau in two falls, a pool between them, a lake below.
    PLACES.falls = function (seed) {
      function y1(x) { return 40 - 9 * Math.exp(-Math.pow((x - 55) / 16, 2)) }
      function y2(x) { return y1(x) + 15 + 2.5 * Math.sin(x * 0.13) + 5 * Math.exp(-Math.pow((x - 55) / 14, 2)) }
      return {
        sea: 4.3, rock: 'grey', flora: [0.86, 0.1, 0.04], season: 'summer',
        h: function (x, y) {
          var top = sstep(y1(x) + 1.3, y1(x) - 1.3, y), midk = sstep(y2(x) + 1.3, y2(x) - 1.3, y)
          var z = 5.4 + 11.5 * midk + 11 * top
          z += 12 * Math.pow(sstep(22, 52, Math.abs(x - 55)), 1.3) * (1 - top)
          z += (fbm(x / 31, y / 31, seed, 4) - 0.5) * 8 + (fbm(x / 11, y / 11, seed + 5, 3) - 0.5) * 2.4
          return z
        },
        rivers: [{
          pts: [[55, -3], [57, 10], [54, 22], [55, 30], [55, 36], [54, 46], [55, 52], [55, 58], [53, 70], [49, 86], [46, 104]],
          width: function (k) { return k < 0.3 ? 2.7 : k < 0.36 ? 4.5 : k < 0.5 ? 7 : k < 0.56 ? 5 : k < 0.68 ? 7.5 : 5.6 },
          depth: 2.2
        }],
        forest: function (x, y) { return 0.86 },
        // Round the foot of the falls and across the river: a way that climbed the cliffs came back as a ladder.
        way: [[24, 78], [30, 68], [38, 66], [46, 62], [62, 64], [70, 68], [74, 71], [80, 80]],
        build: function (api) {
          var spots = [[33, 40, 0.2], [40, 47, -0.3], [28, 49, 0.5], [70, 41, -0.2], [76, 49, 0.35], [67, 49, 0.1],
            [36, 20, 0.1], [44, 27, -0.25], [28, 27, 0.4], [70, 22, 0.2], [78, 28, -0.3], [66, 13, 0.1], [82, 16, 0.5],
            [30, 64, 0.2], [74, 66, -0.2], [24, 74, 0.3], [80, 76, 0.1]]
          for (var i = 0; i < spots.length; i++) {
            var s = spots[i], big = h2(i, 3, seed) > 0.6
            api.house({ x: s[0], y: s[1], w: big ? 7.6 : 5.6, d: 4.4, h: big ? 5.2 : 3.8, rh: 2.1, rot: s[2], roof: 'hip', stilt: true, chim: 1,
              wall: h2(i, 1, seed) > 0.5 ? [204, 148, 98] : [218, 168, 116], roofc: h2(i, 2, seed) > 0.5 ? [98, 116, 146] : [116, 130, 156], window: [92, 66, 48] })
          }
          api.ribbon([[33, 44], [38, 43.5], [42, 50], [47, 60], [38, 66], [30, 68], [24, 78]], { width: 1.2, kind: 'path' })
          api.ribbon([[70, 45], [72, 54], [66, 62], [74, 70], [80, 80]], { width: 1.2, kind: 'path' })
          api.ribbon([[28, 31], [36, 24], [46, 23], [53, 18], [58, 18], [66, 17], [74, 25], [80, 22]], { width: 1.2, kind: 'path' })
          api.landmark({ id: 'falls', x: 55, y: 31.5, lift: 0 })
          api.landmark({ id: 'pool', x: 54.5, y: 45, lift: 1 })
          api.landmark({ id: 'lake', x: 50, y: 84, lift: 1 })
          api.landmark({ id: 'village', x: 70, y: 41, lift: 6.5 })
        }
      }
    }

    // A round harbour and the painted town that lines it, a wooded hill behind.
    PLACES.bay = function (seed) {
      var bx = 60, by = 66
      function rb(phi) { return 23 * (1 + 0.07 * Math.sin(phi * 3 + seed) + 0.04 * Math.sin(phi * 7 + seed * 2)) }
      function shore(x, y) {
        var dx = x - bx, dy = y - by, phi = Math.atan2(dy, dx)
        return Math.min(Math.hypot(dx, dy) - rb(phi), (160 - (x + y)) / 1.4142)
      }
      return {
        sea: 0, rock: 'grey', flora: [0.7, 0.06, 0.24], season: 'summer', shore: shore, town: 'riviera', bloom: 0.2,
        h: function (x, y) {
          var d = shore(x, y)
          if (d < -1.2) return -0.9 - 7 * sstep(1.2, 15, -d)
          if (d < 2.2) return mix(-0.9, 1.1, sstep(-1.2, 2.2, d))
          return 1.1 + 31 * Math.pow(sstep(5, 62, d), 1.22) + (fbm(x / 26, y / 26, seed, 4) - 0.5) * 9 * sstep(9, 30, d)
        },
        rivers: [],
        forest: function (x, y) { var d = shore(x, y); return d > 31 ? 0.92 : d > 8 ? 0.22 : 0 },
        way: [[68.1, 76.2], [60, 62], [47, 54.5], [40, 51.2], [33.9, 46.5], [26.8, 41.2]],
        build: function (api) {
          var rows = [4.6, 10.4, 16.2, 22.2, 28.6], piazza = -2.5
          for (var r = 0; r < rows.length; r++) {
            var phi = -Math.PI * 1.12
            var n = 0
            while (phi < Math.PI * 0.62 && n < 90) {
              n++
              var rad = rb(phi) + rows[r], q = h2(n, r + 30, seed), hq = h2(n, r + 4, seed)
              // The front is narrow painted houses, a palazzo now and then; the hill behind is villas in their gardens.
              var cut = r >= 3 ? 'villa' : q < (r === 0 ? 0.1 : 0.16) ? 'palazzo' : 'row'
              var w = cut === 'villa' ? 4.6 + h2(n, r, seed) * 2.6 : cut === 'palazzo' ? 6.2 + h2(n, r, seed) * 2.2 : r === 0 ? 2.7 + h2(n, r, seed) * 1.3 : 3 + h2(n, r, seed) * 1.9
              var gap = r === 0 ? 0.06 : r === 1 ? 0.15 + h2(n, r + 9, seed) * 0.5 : r === 2 ? 0.5 + h2(n, r + 9, seed) * 1.9 : 1.4 + h2(n, r + 9, seed) * 3
              var x = bx + Math.cos(phi) * rad, y = by + Math.sin(phi) * rad
              var inPiazza = Math.abs(phi - piazza) < 0.21 && r < 3
              var skip = r > 1 && h2(n, r + 20, seed) < 0.2
              if (!inPiazza && !skip && (160 - (x + y)) / 1.4142 > 5.5) {
                var hb = api.house({ x: x, y: y, w: w, d: cut === 'row' ? 4.3 : cut === 'palazzo' ? 4.9 : 4.3 + hq * 1.3,
                  h: cut === 'villa' ? 4.2 + hq * 2.4 : cut === 'palazzo' ? 6.8 + hq * 1.8 : (r === 0 ? 6 : r === 1 ? 5 : 4.2) + hq * 3.6, rot: phi + Math.PI / 2, as: cut }, 'row')
                // One villa in three has its pool beside it.
                if (hb && cut === 'villa' && h2(n, r + 40, seed) < 0.34) api.prop({ k: 'pool', x: x - Math.sin(phi) * (w / 2 + 2.3), y: y + Math.cos(phi) * (w / 2 + 2.3), w: 3, d: 1.9, rot: phi + Math.PI / 2 })
              }
              phi += (w + gap) / rad
            }
          }
          // A fort on the point across the harbour's mouth from the light.
          var fa = 1.75, fr = rb(fa) + 4.4, fx = bx + Math.cos(fa) * fr, fy = by + Math.sin(fa) * fr
          api.clear(fx, fy, 7.5); api.clear(90.5, 58.5, 5.5)
          api.fort({ id: 'fort', x: fx, y: fy, rot: Math.PI + 0.2 })
          var cr = rb(piazza) + 24.6
          api.church({ id: 'church', x: bx + Math.cos(piazza) * cr, y: by + Math.sin(piazza) * cr, rot: piazza })
          api.plaza(function (x, y) {
            var dx = x - bx, dy = y - by, phi = Math.atan2(dy, dx), d = Math.hypot(dx, dy) - rb(phi)
            return (d > 0 && d < 2.6) || (Math.abs(phi - piazza) < 0.23 && d > 0 && d < 20)
          })
          for (var k = 0; k < 4; k++) {
            var pts = []
            for (var a = -Math.PI * 1.1; a < Math.PI * 0.6; a += 0.1) { var rr = rb(a) + rows[k] + 2.9; pts.push([bx + Math.cos(a) * rr, by + Math.sin(a) * rr]) }
            api.ribbon(pts, { width: 1.35, kind: 'street' })
          }
          api.ribbon([[bx + Math.cos(0.9) * rb(0.9) * 1.02, by + Math.sin(0.9) * rb(0.9) * 1.02], [bx + Math.cos(0.9) * 13, by + Math.sin(0.9) * 13]], { width: 2, kind: 'pier' })
          api.tower({ id: 'light', x: 90.5, y: 58.5, w: 2.4, h: 12, kind: 'lighthouse' })
          // The piazza's fountain and its café tables, parasols along the quay, a row of them on the beach.
          var pr0 = rb(piazza)
          api.prop({ k: 'fountain', x: bx + Math.cos(piazza) * (pr0 + 9), y: by + Math.sin(piazza) * (pr0 + 9) })
          for (var cf = 0; cf < 10; cf++) { var ca2 = piazza + (cf % 2 ? 0.13 : -0.13) + (h2(cf, 3, seed) - 0.5) * 0.05, cd2 = pr0 + 3.6 + cf * 1.45; api.prop({ k: 'parasol', x: bx + Math.cos(ca2) * cd2, y: by + Math.sin(ca2) * cd2, r: 0.9 }) }
          for (var qy = -2.95; qy < 0.5; qy += 0.21) if (Math.abs(qy - piazza) > 0.2) api.prop({ k: 'parasol', x: bx + Math.cos(qy) * (rb(qy) + 1.3), y: by + Math.sin(qy) * (rb(qy) + 1.3), r: 0.75 })
          for (var bp = 0; bp < 9; bp++) api.prop({ k: 'parasol', x: 81.5 + bp * 1.9, y: 156.4 - (81.5 + bp * 1.9), r: 0.85, col: BRIGHT[bp % 2 ? 2 : 0] })
          api.landmark({ id: 'harbour', x: bx, y: by, lift: 2 })
          api.landmark({ id: 'piazza', x: bx + Math.cos(piazza) * (rb(piazza) + 9), y: by + Math.sin(piazza) * (rb(piazza) + 9), lift: 2 })
          api.landmark({ id: 'hill', x: 22, y: 24, lift: 6 })
          for (var b = 0; b < 15; b++) {
            var pa = -2.9 + b * 0.27, pr = rb(pa) - 2.6 - h2(b, 2, seed) * 2.5
            api.boat({ x: bx + Math.cos(pa) * pr, y: by + Math.sin(pa) * pr, heading: pa + Math.PI / 2 + (h2(b, 5, seed) - 0.5), len: 2.3 + h2(b, 7, seed) * 1.4, kind: b % 4 === 1 ? 1 : 0 })
          }
          api.boat({ x: bx + 2, y: by + 3, len: 3.6, kind: 1, loop: 8, speed: 0.22 })
          api.boat({ x: bx + 15, y: by + 17, len: 3.2, kind: 1, loop: 5, speed: -0.3 })
        }
      }
    }


    // A peak under snow, a lake at its foot, fir woods and a few chalets on the shore.
    PLACES.mountain = function (seed) {
      function ridged(x, y) { var n = fbm(x / 24, y / 24, seed + 2, 4); return 1 - Math.abs(n * 2 - 1) }
      return {
        sea: 8.6, rock: 'grey', flora: [0.08, 0.9, 0.02], season: 'summer', snow: 31,
        h: function (x, y) {
          var d = Math.hypot(x - 38, y - 36), peak = 50 * Math.pow(Math.max(0, 1 - d / 58), 1.7)
          var basin = 9 * Math.exp(-(Math.pow((x - 68) / 17, 2) + Math.pow((y - 72) / 13, 2)))
          return 9.5 + peak * (0.62 + 0.5 * ridged(x, y)) + (fbm(x / 13, y / 13, seed, 3) - 0.5) * 4 - basin
        },
        rivers: [{ pts: [[44, 46], [50, 54], [54, 62], [60, 68], [66, 72]], width: function () { return 1.5 }, depth: 1.3 }],
        forest: function (x, y, h) { return h > 31 ? 0 : h > 25 ? 0.3 : 0.9 },
        way: [[30, 90], [24, 78], [34, 68], [26, 58], [36, 52], [28, 44], [36, 40], [38, 36]],
        build: function (api) {
          var spots = [[82, 62, 0.3], [86, 70, -0.2], [79, 84, 0.5], [70, 90, 0.1], [56, 86, -0.3], [88, 80, 0.2], [48, 78, 0.4]]
          for (var i = 0; i < spots.length; i++) api.house({ x: spots[i][0], y: spots[i][1], w: 6.2, d: 4.6, h: 3.4, rh: 2.6, rot: spots[i][2], roof: 'gable', stilt: true, chim: 1, wall: i % 2 ? [176, 122, 80] : [198, 146, 98], roofc: [112, 104, 100], window: [86, 62, 46] })
          api.ribbon([[82, 66], [84, 75], [80, 82], [72, 88], [60, 88], [50, 82]], { width: 1.2, kind: 'path' })
          api.landmark({ id: 'peak', x: 38, y: 36 })
          api.landmark({ id: 'lake', x: 68, y: 72 })
          api.landmark({ id: 'village', x: 84, y: 70, lift: 5 })
          api.landmark({ id: 'woods', x: 20, y: 76, lift: 4 })
          api.boat({ x: 66, y: 73, len: 2.6, kind: 1, loop: 5, speed: 0.2 })
        }
      }
    }

    // An island: a green hill in the sea, a beach, a small port and its lighthouse.
    PLACES.island = function (seed) {
      function edge(phi) { return 34 * (1 + 0.14 * Math.sin(phi * 2 + seed) + 0.09 * Math.sin(phi * 5 + seed * 1.7) + 0.05 * Math.sin(phi * 9)) }
      function inland(x, y) { var dx = x - 50, dy = y - 49; return edge(Math.atan2(dy, dx)) - Math.hypot(dx, dy) }
      return {
        sea: 0, rock: 'grey', flora: [0.62, 0.18, 0.2], season: 'summer', shore: inland, town: 'aegean', bloom: 0.25,
        h: function (x, y) {
          var d = inland(x, y)
          if (d < -1.5) return -0.9 - 8 * sstep(1.5, 16, -d)
          if (d < 3) return mix(-0.9, 1.2, sstep(-1.5, 3, d))
          var hill = 17 * Math.pow(sstep(3, 34, d), 1.25) * (0.75 + 0.5 * fbm(x / 22, y / 22, seed, 3))
          return 1.2 + hill
        },
        rivers: [],
        forest: function (x, y, h) { var d = inland(x, y); return d > 9 ? 0.85 : d > 5 ? 0.25 : 0 },
        way: (function () { var a0 = 0.6, la = a0 + 2.5, c = Math.cos(a0), sn = Math.sin(a0), e0 = edge(a0), lr = edge(la) - 4; return [[50 + c * (e0 + 8), 49 + sn * (e0 + 8)], [50 + c * (e0 - 1.6), 49 + sn * (e0 - 1.6)], [50 + c * (e0 - 19), 49 + sn * (e0 - 19)], [52, 50], [48, 44], [50 + Math.cos(la) * (lr - 8), 49 + Math.sin(la) * (lr - 8)], [50 + Math.cos(la) * (lr - 2), 49 + Math.sin(la) * (lr - 2)]] })(),
        build: function (api) {
          var a0 = 0.6, k
          function P(phi, back) { var rad = edge(phi) - back; return [50 + Math.cos(phi) * rad, 49 + Math.sin(phi) * rad] }
          // The port: three rows of whitewashed cubes, a painted house under tiles among them, an upper room on one roof in three — parted by the lane that climbs from the pier: with no street of its own, a way across the port had the houses to go through.
          for (var r = 0; r < 3; r++) for (var n = 0; n < 9; n++) {
            if (n === 4) continue
            var phi = a0 + (n - 4) * (0.115 + r * 0.01) + (n < 4 ? -0.6 : 0.6) / (edge(a0) - 5.2 - r * 5.6), p = P(phi, 5.2 + r * 5.6), cut = h2(n, r + 11, seed) < 0.64 ? 'cube' : 'row'
            var w = 3 + h2(n, r, seed) * 1.5, up = cut === 'cube' && h2(n, r + 13, seed) < 0.36
            var b = api.house({ x: p[0], y: p[1], w: w, d: 4, h: cut === 'cube' ? 2.9 + h2(n, r + 3, seed) * 1.7 : 4 + h2(n, r + 3, seed) * 2.4, rot: phi + Math.PI / 2, as: cut,
              roofc: cut === 'row' ? (h2(n, r + 9, seed) > 0.45 ? [204, 110, 76] : [52, 114, 178]) : undefined }, 'row')
            if (b && up) { b.items = []; api.house({ x: p[0], y: p[1], w: w * 0.64, d: 2.7, h: 2.5, rot: phi + Math.PI / 2, as: 'cube', wall: b.wall, on: b }, true) }
          }
          api.plaza(function (x, y) { var d = inland(x, y), phi = Math.atan2(y - 49, x - 50); return d > 0.6 && d < 3 && Math.abs(phi - a0) < 0.62 })
          api.ribbon([P(a0, edge(a0) * 0.01), [50 + Math.cos(a0) * (edge(a0) + 9), 49 + Math.sin(a0) * (edge(a0) + 9)]], { width: 2, kind: 'pier' })
          api.ribbon([P(a0, 1.4), P(a0, 10), P(a0, 19)], { width: 1.5, kind: 'street' })
          for (k = 0; k < 2; k++) { var lane = []; for (var lp = -0.56; lp <= 0.561; lp += 0.08) lane.push(P(a0 + lp, 8 + k * 5.6)); api.ribbon(lane, { width: 1.1, kind: 'path' }) }
          var la = a0 + 2.5, lr = edge(la) - 4
          api.tower({ id: 'light', x: 50 + Math.cos(la) * lr, y: 49 + Math.sin(la) * lr, w: 2.4, h: 11, kind: 'lighthouse' })
          api.ribbon([P(a0, 19), [52, 50], [48, 44], [50 + Math.cos(la) * (lr - 8), 49 + Math.sin(la) * (lr - 8)], [50 + Math.cos(la) * lr, 49 + Math.sin(la) * lr]], { width: 1.2, kind: 'path' })
          // Up the hill: a chapel under its blue dome and the hamlet round it, two mills on the ridge, villas above the coves.
          api.chapel({ x: 50, y: 48.6, rot: 0.5 })
          for (k = 0; k < 6; k++) { var ha = k * 1.05 + 0.3, hr = 5.6 + h2(k, 31, seed) * 2.6; api.house({ x: 50 + Math.cos(ha) * hr, y: 48.6 + Math.sin(ha) * hr, w: 2.9 + h2(k, 32, seed), d: 3, h: 2.7 + h2(k, 33, seed) * 1.2, rot: ha + 0.4, as: 'cube' }) }
          var ma = a0 + 3.75
          api.mill({ id: 'mill', x: 50 + Math.cos(ma) * 13, y: 49 + Math.sin(ma) * 13, rot: ma })
          api.mill({ x: 50 + Math.cos(ma + 0.42) * 15.5, y: 49 + Math.sin(ma + 0.42) * 15.5, rot: ma + 0.3 })
          for (k = 0; k < 6; k++) {
            var va = a0 + 1.15 + k * 0.72, vp = P(va, 10.5 + h2(k, 41, seed) * 4.5)
            var vb = api.house({ x: vp[0], y: vp[1], w: 4.6 + h2(k, 42, seed) * 1.4, d: 3.8, h: 3.4 + h2(k, 43, seed) * 1.6, rot: va + Math.PI / 2, as: k % 2 ? 'villa' : 'cube', roofc: k % 2 ? [204, 110, 76] : undefined })
            if (vb && h2(k, 44, seed) < 0.6) { var pl = P(va + 0.13, 9 + h2(k, 41, seed) * 4.5); api.prop({ k: 'pool', x: pl[0], y: pl[1], w: 2.8, d: 1.7, rot: va + Math.PI / 2 }) }
          }
          // Parasols: at the café tables on the quay, in two rows on the beach.
          for (k = 0; k < 7; k++) { var qp = P(a0 + (k - 3) * 0.13, 1.8); api.prop({ k: 'parasol', x: qp[0], y: qp[1], r: 0.8 }) }
          for (k = 0; k < 16; k++) { var bp = P(a0 - 1.6 + ((k >> 1) - 3.5) * 0.058, k % 2 ? 2 : 3.9); api.prop({ k: 'parasol', x: bp[0], y: bp[1], r: 0.8, col: BRIGHT[(k >> 1) % 2 ? 1 : 4] }) }
          api.landmark({ id: 'port', x: 50 + Math.cos(a0) * (edge(a0) - 4), y: 49 + Math.sin(a0) * (edge(a0) - 4), lift: 5 })
          api.landmark({ id: 'hill', x: 50, y: 48.6, lift: 6 })
          api.landmark({ id: 'beach', x: 50 + Math.cos(a0 - 1.6) * (edge(a0 - 1.6) - 1), y: 49 + Math.sin(a0 - 1.6) * (edge(a0 - 1.6) - 1) })
          for (var bt = 0; bt < 9; bt++) { var pa = a0 + (bt - 4) * 0.13, pr = edge(pa) + 2.5 + h2(bt, 2, seed) * 3; api.boat({ x: 50 + Math.cos(pa) * pr, y: 49 + Math.sin(pa) * pr, heading: pa + Math.PI / 2 + (h2(bt, 5, seed) - 0.5), len: 2.3 + h2(bt, 7, seed) * 1.3, kind: bt % 3 === 1 ? 1 : 0 }) }
          api.boat({ x: 50, y: 49, len: 3.6, kind: 1, loop: 44, speed: 0.07 })
          api.boat({ x: 50, y: 49, len: 3.1, kind: 1, loop: 47, speed: -0.05 })
        }
      }
    }

    // A town on a river: blocks of houses round their courtyards, streets, bridges, a hall on its square.
    PLACES.city = function (seed) {
      var ang = 0.16, ca = Math.cos(ang), sa = Math.sin(ang)
      function riverY(x) { return 52 + 9 * Math.sin(x * 0.055 + seed) + 3 * Math.sin(x * 0.13) }
      return {
        sea: null, rock: 'grey', flora: [0.9, 0.02, 0.08], season: 'summer', town: 'north', bloom: 0.22,
        h: function (x, y) { return 3.2 + (fbm(x / 34, y / 34, seed, 3) - 0.5) * 2.6 + 5 * sstep(70, 100, Math.hypot(x - 8, y - 6) < 40 ? 100 - Math.hypot(x - 8, y - 6) * 0.9 : 0) },
        rivers: [{ pts: (function () { var p = []; for (var x = -4; x <= 104; x += 6) p.push([x, riverY(x)]); return p })(), width: function () { return 4.6 }, depth: 2 }],
        // Named by its places, not drawn across the grid: a diagonal through the blocks is what a town's way must never be.
        way: [[88, 86], 'tower', 'hall', 'market', 'park'],
        forest: function (x, y) { return Math.abs(y - riverY(x)) < 10.5 && Math.abs(y - riverY(x)) > 6.6 ? 0.9 : Math.hypot(x - 76, y - 24) < 9 ? 1.1 : 0.06 },
        build: function (api) {
          var bw = 15, bd = 11.5, st = 2.3, n = 0
          function W(u, v) { return [50 + (u - 50) * ca - (v - 50) * sa, 50 + (u - 50) * sa + (v - 50) * ca] }
          // Every block of the grid that is not in the river, and what each one is.
          var blocks = [], gu, gv, k
          for (gv = -1; gv < 9; gv++) for (gu = -1; gu < 8; gu++) {
            var cu = gu * (bw + st) - 6 + bw / 2, cv = gv * (bd + st) - 4 + bd / 2, cw = W(cu, cv), dr = Math.abs(cw[1] - riverY(cw[0]))
            if (dr < bd / 2 + 7.5 || Math.hypot(cw[0] - 76, cw[1] - 24) < 9) continue
            blocks.push({ gu: gu, gv: gv, cu: cu, cv: cv, x: cw[0], y: cw[1], dr: dr, inside: cw[0] > 9 && cw[1] > 8 && cw[0] < 91 && cw[1] < 92 })
          }
          function nearest(x, y, taken) { var best = null, bd2 = 1e9; blocks.forEach(function (b) { if (b.is || !b.inside || (taken && !taken(b))) return; var d = Math.hypot(b.x - x, b.y - y); if (d < bd2) { bd2 = d; best = b } }); return best }
          var hallB = nearest(36, 30); if (hallB) hallB.is = 'square'
          // One block of stalls beside the hall, one of works down the river, towers across it: a town is not one street repeated.
          var marketB = hallB && nearest(hallB.x + 17 * ca, hallB.y + 17 * sa); if (marketB) marketB.is = 'market'
          var worksB = nearest(20, 74); if (worksB) worksB.is = 'works'
          // Towers stand at the back, by the park: in front they were a wall the rest of the town hid behind.
          var tw1 = nearest(60, 12); if (tw1) tw1.is = 'towers'
          var tw2 = nearest(88, 38); if (tw2) tw2.is = 'towers'
          blocks.forEach(function (b) {
            if (b.is) return
            var dh = hallB ? Math.hypot(b.x - hallB.x, b.y - hallB.y) : 99
            b.is = dh < 24 ? 'old' : Math.hypot(b.x - 8, b.y - 6) < 37 ? 'villas' : b.dr < bd / 2 + 21 && h2(b.gu, b.gv, seed + 61) < 0.55 ? 'quay' : 'mid'
          })
          var tallest = null
          blocks.forEach(function (b) {
            var cu = b.cu, cv = b.cv, hs = function (q) { return h2(b.gu + q * 3.1, b.gv - q * 1.7, seed + 62) }
            function inBlock(x, y) { return Math.abs((x - b.x) * ca + (y - b.y) * sa) < bw / 2 + 0.6 && Math.abs(-(x - b.x) * sa + (y - b.y) * ca) < bd / 2 + 0.6 }
            if (b.is === 'square') {
              api.plaza(inBlock)
              api.hall({ id: 'hall', x: b.x, y: b.y - 1, rot: ang })
              var fp = W(cu, cv + 4.3); api.prop({ k: 'fountain', x: fp[0], y: fp[1], r: 1.3 })
              for (k = 0; k < 4; k++) { var pp = W(cu + (k < 2 ? -1 : 1) * (4 + (k % 2) * 1.9), cv + 4.5); api.prop({ k: 'parasol', x: pp[0], y: pp[1], r: 0.85 }) }
              return
            }
            if (b.is === 'market') { api.plaza(inBlock); api.market({ id: 'market', x: b.x, y: b.y, rot: ang }); return }
            if (b.is === 'works') {
              // A works: a saw-tooth shed, its chimney, two silos.
              var wp = W(cu - 1.8, cv + 0.4), sp2 = W(cu + 5.6, cv - 3.4), s1 = W(cu + 5.3, cv + 1.2), s2 = W(cu + 5.3, cv + 4.1)
              api.house({ x: wp[0], y: wp[1], w: 10, d: 6.6, h: 4.2, rh: 1.5, rot: ang, roof: 'saw', wall: BRICK, roofc: [98, 106, 118], win: 'slit', base: 'gate', door: BRIGHT[1], gh: 3 }, true)
              api.round({ x: sp2[0], y: sp2[1], r: 0.8, r1: 0.5, h: 13.5, wall: BRICK, bands: [246, 240, 228] }, true)
              api.round({ x: s1[0], y: s1[1], r: 1.35, h: 5.6, wall: [228, 228, 222], cap: 'dome', roofc: [204, 208, 212] }, true)
              api.round({ x: s2[0], y: s2[1], r: 1.35, h: 5.6, wall: [228, 228, 222], cap: 'dome', roofc: [204, 208, 212] }, true)
              api.landmark({ id: 'works', x: b.x, y: b.y, lift: 6 })
              return
            }
            if (b.is === 'towers') {
              // Two towers on a paved court, a pavilion between them, trees.
              api.plaza(inBlock)
              for (k = 0; k < 2; k++) {
                var tp = W(cu + (k ? 3.9 : -3.7), cv + (k ? -1 : 0.9)), th = 11 + hs(k + 1) * 9, tw = k ? 4.8 : 5.4, td = k ? 5.6 : 5
                var t1 = api.house({ x: tp[0], y: tp[1], w: tw, d: td, h: th, rot: ang, as: 'slab' }, true)
                // A crown set back on one tower in two.
                if (t1 && hs(k + 5) < 0.6) { t1.items = []; api.house({ x: tp[0], y: tp[1], w: tw - 1.5, d: td - 1.5, h: 2.6 + hs(k + 7) * 2.4, rot: ang, roof: 'flat', win: 'strip', fh: 2.3, wall: t1.wall, window: t1.window, topk: 'stair', on: t1 }, true) }
                if (t1 && (!tallest || t1.top > tallest.top)) tallest = t1
              }
              var pv = W(cu + 0.2, cv + 4.3); api.house({ x: pv[0], y: pv[1], w: 4.4, d: 2.4, h: 2.9, rot: ang, roof: 'flat', win: 'none', wall: [246, 242, 232], window: [120, 170, 198], base: 'lobby', gh: 2.6, topk: 'garden' }, true)
              for (k = 0; k < 3; k++) { var tr = W(cu - 6 + k * 6, cv - 4.6); api.tree({ x: tr[0], y: tr[1] }) }
              return
            }
            if (b.is === 'villas') {
              // Four houses in their gardens.
              for (k = 0; k < 4; k++) {
                var vp = W(cu + (k % 2 ? 3.7 : -3.7) + (hs(k) - 0.5) * 1.4, cv + (k < 2 ? -2.7 : 2.7))
                var vb = api.house({ x: vp[0], y: vp[1], w: 4.4 + hs(k + 4) * 1.6, d: 3.8, h: 3.8 + hs(k + 8) * 2.2, rot: ang + (k < 2 ? 0 : Math.PI), as: 'villa' }, 'row')
                var gt = W(cu + (k % 2 ? 0.6 : -0.6) + (k % 2 ? 6.4 : -6.4) * 0.92, cv + (k < 2 ? -0.4 : 0.4)); api.tree({ x: gt[0], y: gt[1], col: hs(k + 12) < 0.4 ? BLOOM[Math.floor(hs(k + 13) * BLOOM.length)] : undefined })
                if (vb && hs(k + 16) < 0.3) { var pl = W(cu, cv + (k < 2 ? -2.7 : 2.7)); api.prop({ k: 'pool', x: pl[0], y: pl[1], w: 2.4, d: 1.6, rot: ang }) }
              }
              return
            }
            // A block lined on its four sides: merchants' houses in the old town, warehouses on the quay, apartments elsewhere.
            var cut = b.is === 'old' ? 'canal' : b.is === 'quay' ? 'ware' : 'block'
            var dep = cut === 'canal' ? 3.9 : 4.3
            var sides = [[0, -1, bw, 0], [1, 0, bd, Math.PI / 2], [0, 1, bw, Math.PI], [-1, 0, bd, -Math.PI / 2]]
            for (var sd = 0; sd < 4; sd++) {
              var len = sides[sd][2], pos = 1.9
              while (pos < len - 1.9 - 2.4) {
                n++
                var hw2 = cut === 'canal' ? 2.4 + h2(n, sd, seed) * 1.5 : cut === 'ware' ? 4.8 + h2(n, sd, seed) * 2.2 : 3.8 + h2(n, sd, seed) * 3
                if (pos + hw2 > len - 1.9 || len - 1.9 - pos - hw2 < 2.2) hw2 = len - 1.9 - pos
                var along = pos + hw2 / 2 - len / 2, off = (sd % 2 === 0 ? bd : bw) / 2 - dep / 2
                var lu = sides[sd][0] * off + (sd % 2 === 0 ? along * (sd === 0 ? 1 : -1) : 0), lv = sides[sd][1] * off + (sd % 2 === 1 ? along * (sd === 1 ? 1 : -1) : 0)
                var p = W(cu + lu, cv + lv), hq = h2(n, sd + 4, seed)
                api.house({ x: p[0], y: p[1], w: hw2, d: dep, h: cut === 'canal' ? 5.2 + hq * 4.4 : cut === 'ware' ? 4.4 + hq * 2.4 : 6.4 + hq * 4.6, rot: sides[sd][3] + ang, as: cut }, 'row')
                pos += hw2 + 0.05
              }
            }
            // The courtyard: a tree or two, sometimes in flower.
            if (hs(2) > 0.3) { var cc = W(cu + (hs(3) - 0.5) * 4, cv); api.tree({ x: cc[0], y: cc[1], col: hs(4) < 0.3 ? BLOOM[Math.floor(hs(5) * BLOOM.length)] : undefined }) }
          })
          for (k = -1; k < 9; k++) { var a = W(-20, k * (bd + st) - 4 - st / 2), b0 = W(120, k * (bd + st) - 4 - st / 2); api.ribbon([a, [(a[0] + b0[0]) / 2, (a[1] + b0[1]) / 2], b0], { width: st * 0.72, kind: 'street' }) }
          for (k = -1; k < 8; k++) { var c = W(k * (bw + st) - 6 - st / 2, -20), d = W(k * (bw + st) - 6 - st / 2, 120); api.ribbon([c, [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2], d], { width: st * 0.72, kind: 'street', bridge: k % 2 === 0 }) }
          api.clear(62, 70, 4.2)
          api.tower({ id: 'tower', x: 62, y: 70, w: 3, h: 15 })
          if (tallest) api.landmark({ id: 'towers', x: tallest.x, y: tallest.y, z: tallest.top })
          api.landmark({ id: 'river', x: 50, y: riverY(50) })
          // The park: a bandstand, a pond, two courts.
          api.round({ x: 76, y: 24, r: 1.7, h: 1.1, wall: [244, 236, 220], cap: 'cone', capH: 1.5, capR: 0.5, roofc: [96, 150, 136] }, true)
          api.prop({ k: 'pool', x: 71.5, y: 27.5, w: 4.6, d: 2.8, rot: 0.5 })
          api.prop({ k: 'court', x: 80.6, y: 20.2, w: 4.4, d: 2.3, rot: ang, col: [60, 134, 98] }); api.prop({ k: 'court', x: 80.2, y: 23.4, w: 4.4, d: 2.3, rot: ang, col: [196, 98, 72] })
          api.landmark({ id: 'park', x: 76, y: 24, lift: 3 })
          api.boat({ x: 30, y: riverY(30), heading: 0.3, len: 3.4, kind: 0 })
          api.boat({ x: 72, y: riverY(72), heading: 2.9, len: 3, kind: 0 })
          api.boat({ x: 52, y: riverY(52), heading: 0.1, len: 2.6, kind: 0 })
          api.boat({ x: 12, y: riverY(12), heading: 3.3, len: 2.8, kind: 0 })
        }
      }
    }

    // A river's bend cut deep into a red plateau.
    PLACES.canyon = function (seed) {
      var pts = [[34, -4], [36, 14], [44, 28], [60, 36], [72, 50], [68, 66], [52, 72], [36, 66], [30, 78], [34, 92], [44, 106]]
      function dist(x, y) { var best = 1e9; for (var k = 0; k < pts.length - 1; k++) { var ax = pts[k][0], ay = pts[k][1], bx = pts[k + 1][0], by = pts[k + 1][1], t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) * (bx - ax) + (by - ay) * (by - ay)), 0, 1); var d = Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t); if (d < best) best = d } return best }
      return {
        sea: null, flora: [1, 0, 0], season: 'summer', bare: true, treeScale: 0.55,
        colors: { grass: [[214, 150, 98], [226, 168, 112], [200, 132, 86]], rock: [206, 112, 72], rockDark: [168, 82, 56], floor: [196, 150, 100], sand: [234, 204, 160] },
        bands: [[206, 112, 72], [226, 148, 96], [176, 86, 60], [238, 176, 122], [190, 100, 66]], leaf: [[150, 160, 96], [128, 146, 90], [170, 170, 104]],
        h: function (x, y) {
          var d = dist(x, y) + (fbm(x / 9, y / 9, seed, 3) - 0.5) * 5
          var wall = sstep(5, 12, d) * 12 + sstep(13, 19, d) * 9 + sstep(21, 27, d) * 6
          return 5 + wall + (fbm(x / 28, y / 28, seed + 3, 3) - 0.5) * 4
        },
        rivers: [{ pts: pts, width: function () { return 3.2 }, depth: 1.6 }],
        forest: function (x, y) { var d = dist(x, y); return d < 7 ? 0.5 : 0.1 },
        way: [[86, 26], [80, 36], [70, 40], [60, 46], [53, 52]],
        build: function (api) {
          api.landmark({ id: 'bend', x: 66, y: 54 })
          api.landmark({ id: 'rim', x: 52, y: 54, lift: 2 })
          api.landmark({ id: 'river', x: 38, y: 16 })
          api.house({ x: 86, y: 22, w: 5.5, d: 4.2, h: 3.4, rh: 0, rot: 0.3, roof: 'flat', wall: [232, 200, 160], roofc: [240, 220, 190] })
          api.ribbon([[86, 26], [80, 36], [70, 40], [60, 46], [53, 52]], { width: 1.1, kind: 'path' })
        }
      }
    }

    // ── the block ───────────────────────────────────────────────────────────
    function diorama(spec) {
      spec = spec || {}
      var seed = spec.seed === undefined ? 3 : spec.seed
      var G = clamp(Math.round(spec.detail || 84), 40, 120), V = G + 1, C = S / G
      var R = (PLACES[spec.place] || PLACES[spec.relief] || PLACES.falls)(seed)
      var season = spec.season || R.season || 'summer'
      var colors = spec.colors || {}
      var INK = rgbOf(colors.ink || '#1B1A17'), ACC = rgbOf(colors.accent || '#F0603A')
      var amp = spec.height === undefined ? 1 : clamp(spec.height, 0.3, 1.6)

      var Hh = new Float32Array(V * V), Ww = new Float32Array(V * V)
      var i, j, c, a
      for (j = 0; j < V; j++) for (i = 0; i < V; i++) { Hh[j * V + i] = R.h(i * C, j * C) * amp; Ww[j * V + i] = -1e9 }

      // Rivers: a bed that only ever goes down, so a step in the land is a fall.
      var falls = []
      R.rivers.forEach(function (rv) {
        var P = [], L = 0, k, n = 160
        for (k = 0; k < rv.pts.length - 1; k++) L += Math.hypot(rv.pts[k + 1][0] - rv.pts[k][0], rv.pts[k + 1][1] - rv.pts[k][1])
        var at = 0, sgi = 0, done = 0
        for (k = 0; k <= n; k++) {
          var want = L * k / n
          while (sgi < rv.pts.length - 2 && done + Math.hypot(rv.pts[sgi + 1][0] - rv.pts[sgi][0], rv.pts[sgi + 1][1] - rv.pts[sgi][1]) < want) { done += Math.hypot(rv.pts[sgi + 1][0] - rv.pts[sgi][0], rv.pts[sgi + 1][1] - rv.pts[sgi][1]); sgi++ }
          var sl = Math.hypot(rv.pts[sgi + 1][0] - rv.pts[sgi][0], rv.pts[sgi + 1][1] - rv.pts[sgi][1]) || 1
          var f = (want - done) / sl
          P.push([mix(rv.pts[sgi][0], rv.pts[sgi + 1][0], f), mix(rv.pts[sgi][1], rv.pts[sgi + 1][1], f), 0])
        }
        for (k = 0; k <= n; k++) { var z = R.h(P[k][0], P[k][1]) * amp - rv.depth; P[k][2] = k ? Math.min(z, P[k - 1][2]) : z }
        for (k = 1; k <= n; k++) if (P[k - 1][2] - P[k][2] > 1.4) falls.push([P[k][0], P[k][1], P[k][2]])
        for (j = 0; j < V; j++) for (i = 0; i < V; i++) {
          var x = i * C, y = j * C, best = 1e9, bk = 0
          for (k = 0; k <= n; k += 2) { var dd = (P[k][0] - x) * (P[k][0] - x) + (P[k][1] - y) * (P[k][1] - y); if (dd < best) { best = dd; bk = k } }
          var dr = Math.sqrt(best), w = rv.width(bk / n), bank = w * 1.9
          if (dr < bank) {
            var q = sstep(bank, w * 0.85, dr), v = j * V + i
            Hh[v] = mix(Hh[v], P[bk][2], q)
            Ww[v] = Math.max(Ww[v], P[bk][2] + rv.depth * 0.72)
          }
        }
      })
      if (R.sea !== null && R.sea !== undefined) for (a = 0; a < V * V; a++) if (Hh[a] < R.sea) Ww[a] = Math.max(Ww[a], R.sea)

      var zmin = 1e9, zmax = -1e9
      for (a = 0; a < V * V; a++) { if (Hh[a] < zmin) zmin = Hh[a]; if (Hh[a] > zmax) zmax = Hh[a] }
      var base = zmin - T

      function hAt(x, y) {
        var fx = clamp(x / C, 0, G - 0.001), fy = clamp(y / C, 0, G - 0.001), ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, o = iy * V + ix
        return mix(mix(Hh[o], Hh[o + 1], u), mix(Hh[o + V], Hh[o + V + 1], u), v)
      }
      function wetAt(x, y) { var o = clamp(Math.round(y / C), 0, G) * V + clamp(Math.round(x / C), 0, G); return Ww[o] > Hh[o] + 0.05 }
      function waterZ(x, y) { var o = clamp(Math.round(y / C), 0, G) * V + clamp(Math.round(x / C), 0, G); return Ww[o] }
      function cellOf(v) { return clamp(Math.floor(v / C), 0, G - 1) }

      // ── what stands on it ─────────────────────────────────────────────────
      var objs = [], ribs = [], marks = {}, places = [], boats = [], extra = []
      var occ = new Uint8Array(G * G), paved = new Uint8Array(G * G)
      function blockCells(x0, x1, y0, y1, v) { for (var jj = cellOf(y0); jj <= cellOf(y1); jj++) for (var ii = cellOf(x0); ii <= cellOf(x1); ii++) occ[jj * G + ii] = v }
      function freeAt(x, y) { return !occ[cellOf(y) * G + cellOf(x)] }

      function faces(b) {
        var hw = b.w / 2, hd = b.d / 2, ov = b.roof === 'flat' || b.roof === 'saw' || b.roof === 'shed' ? 0 : b.roof === 'mansard' ? 0.2 : 0.34, rh = b.rh, list = []
        // The ridge runs along the longer side, unless the house says which way its gable looks.
        var alongX = b.ridge ? b.ridge === 'x' : b.w >= b.d
        // kind: 1 a wall (the gable's triangle), 2 glass, 3 the lighter flat on top of a mansard or inside a parapet.
        function F(pts, n, kind) {
          var cr = Math.cos(b.rot), sr = Math.sin(b.rot), f = { x: [], y: [], b: [], wall: kind === 1, glass: kind === 2, cap: kind === 3, mx: 0, my: 0 }
          for (var p = 0; p < pts.length; p++) { f.x.push(b.x + pts[p][0] * cr - pts[p][1] * sr); f.y.push(b.y + pts[p][0] * sr + pts[p][1] * cr); f.b.push(pts[p][2]); f.mx += f.x[p] / pts.length; f.my += f.y[p] / pts.length }
          var len = Math.hypot(n[0], n[1], n[2]) || 1
          f.nx = (n[0] * cr - n[1] * sr) / len; f.ny = (n[0] * sr + n[1] * cr) / len; f.nz = n[2] / len
          list.push(f)
        }
        function sw(p) { return alongX ? p : [p[1], p[0], p[2]] }
        function swn(n) { return alongX ? n : [n[1], n[0], n[2]] }
        var L = alongX ? hw : hd, Sd = alongX ? hd : hw
        if (b.roof === 'flat') {
          // A parapet: the wall's own colour round the edge, the roof inside it.
          var pi2 = Math.min(0.36, hw * 0.3, hd * 0.3)
          F([[-hw, -hd, 0], [hw, -hd, 0], [hw, hd, 0], [-hw, hd, 0]], [0, 0, 1], b.t === 'b' ? 1 : 0)
          if (b.t === 'b') F([[-hw + pi2, -hd + pi2, 0], [hw - pi2, -hd + pi2, 0], [hw - pi2, hd - pi2, 0], [-hw + pi2, hd - pi2, 0]], [0, 0, 1], 3)
          return list
        }
        if (b.roof === 'mansard') {
          var mi = Math.min(L, Sd) * 0.42
          var B1 = [-L - ov, -Sd - ov, 0], B2 = [L + ov, -Sd - ov, 0], B3 = [L + ov, Sd + ov, 0], B4 = [-L - ov, Sd + ov, 0]
          var T1 = [-L + mi, -Sd + mi, 1], T2 = [L - mi, -Sd + mi, 1], T3 = [L - mi, Sd - mi, 1], T4 = [-L + mi, Sd - mi, 1]
          F([sw(B1), sw(B2), sw(T2), sw(T1)], swn([0, -rh, mi]))
          F([sw(B2), sw(B3), sw(T3), sw(T2)], swn([rh, 0, mi]))
          F([sw(B3), sw(B4), sw(T4), sw(T3)], swn([0, rh, mi]))
          F([sw(B4), sw(B1), sw(T1), sw(T4)], swn([-rh, 0, mi]))
          F([sw(T1), sw(T2), sw(T3), sw(T4)], [0, 0, 1], 3)
          return list
        }
        if (b.roof === 'shed') {
          F([sw([-L, -Sd, 0]), sw([L, -Sd, 0]), sw([L, Sd, 1]), sw([-L, Sd, 1])], swn([0, -rh, 2 * Sd]))
          F([sw([L, -Sd, 0]), sw([L, Sd, 0]), sw([L, Sd, 1])], swn([1, 0, 0]), 1)
          F([sw([-L, -Sd, 0]), sw([-L, Sd, 0]), sw([-L, Sd, 1])], swn([-1, 0, 0]), 1)
          F([sw([-L, Sd, 0]), sw([L, Sd, 0]), sw([L, Sd, 1]), sw([-L, Sd, 1])], swn([0, 1, 0]), 1)
          return list
        }
        if (b.roof === 'saw') {
          // A works' roof: teeth along the long side, each a slope up to a pane of glass.
          var nt = Math.max(2, Math.round(2 * L / 3.2))
          for (var ti = 0; ti < nt; ti++) {
            var ta = -L + 2 * L * ti / nt, tb = -L + 2 * L * (ti + 1) / nt
            F([sw([ta, -Sd, 0]), sw([ta, Sd, 0]), sw([tb, Sd, 1]), sw([tb, -Sd, 1])], swn([-rh, 0, tb - ta]))
            F([sw([tb, -Sd, 0]), sw([tb, Sd, 0]), sw([tb, Sd, 1]), sw([tb, -Sd, 1])], swn([1, 0, 0]), 2)
            F([sw([ta, -Sd, 0]), sw([tb, -Sd, 0]), sw([tb, -Sd, 1])], swn([0, -1, 0]), 1)
            F([sw([ta, Sd, 0]), sw([tb, Sd, 0]), sw([tb, Sd, 1])], swn([0, 1, 0]), 1)
          }
          return list
        }
        if (b.roof === 'gable') {
          var e = -ov / Sd
          F([sw([-L - ov, -Sd - ov, e]), sw([L + ov, -Sd - ov, e]), sw([L + ov, 0, 1]), sw([-L - ov, 0, 1])], swn([0, -rh, Sd]))
          F([sw([-L - ov, Sd + ov, e]), sw([L + ov, Sd + ov, e]), sw([L + ov, 0, 1]), sw([-L - ov, 0, 1])], swn([0, rh, Sd]))
          F([sw([L, -Sd, 0]), sw([L, Sd, 0]), sw([L, 0, 1])], swn([1, 0, 0]), 1)
          F([sw([-L, -Sd, 0]), sw([-L, Sd, 0]), sw([-L, 0, 1])], swn([-1, 0, 0]), 1)
          return list
        }
        var rl = b.roof === 'spire' ? 0 : Math.max(0, (L - Sd)) * 0.92
        var E1 = [-L - ov, -Sd - ov, 0], E2 = [L + ov, -Sd - ov, 0], E3 = [L + ov, Sd + ov, 0], E4 = [-L - ov, Sd + ov, 0], R1 = [-rl, 0, 1], R2 = [rl, 0, 1]
        F([sw(E1), sw(E2), sw(R2), sw(R1)], swn([0, -rh, Sd]))
        F([sw(E2), sw(E3), sw(R2)], swn([rh, 0, L - rl + 0.01]))
        F([sw(E3), sw(E4), sw(R1), sw(R2)], swn([0, rh, Sd]))
        F([sw(E4), sw(E1), sw(R1)], swn([-rh, 0, L - rl + 0.01]))
        return list
      }

      var TW = TOWN[R.town], lastWall = -1
      function house(b, force) {
        b.t = 'b'; b.rot = b.rot || 0
        // The house's own numbers: the same on every frame, different from its neighbour's.
        var rn = function (q) { return h2(b.x * 7.3 + q * 1.7, b.y * 3.1 - q * 0.9, seed + 71) }
        if (b.as && CUT[b.as]) CUT[b.as](b, rn, TW || TOWN.riviera)
        b.rh = b.rh === undefined ? 1.6 : b.rh; b.roof = b.roof || 'gable'
        var cr = Math.cos(b.rot), sr = Math.sin(b.rot), hw = b.w / 2, hd = b.d / 2
        var L = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]], N = [[0, -1], [1, 0], [0, 1], [-1, 0]]
        b.cx = []; b.cy = []; b.nx = []; b.ny = []; b.gz = []
        var lo = 1e9, hi = -1e9, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, k
        for (k = 0; k < 4; k++) {
          var wx = b.x + L[k][0] * cr - L[k][1] * sr, wy = b.y + L[k][0] * sr + L[k][1] * cr
          if (wx < 1 || wy < 1 || wx > S - 1 || wy > S - 1) return null
          if (force !== true && (wetAt(wx, wy) || (force !== 'row' && !freeAt(wx, wy)))) return null
          var gz = hAt(wx, wy)
          b.cx.push(wx); b.cy.push(wy); b.gz.push(gz); b.nx.push(N[k][0] * cr - N[k][1] * sr); b.ny.push(N[k][0] * sr + N[k][1] * cr)
          lo = Math.min(lo, gz); hi = Math.max(hi, gz); x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); y0 = Math.min(y0, wy); y1 = Math.max(y1, wy)
        }
        if (force !== true && (wetAt(b.x, b.y) || (force !== 'row' && !freeAt(b.x, b.y)))) return null
        if (force !== true && hi - lo > (b.stilt ? 9 : 4.2)) return null
        b.z0 = lo; b.z1 = b.stilt ? hi + 0.9 : mix(lo, hi, 0.7)
        b.x0 = x0; b.x1 = x1; b.y0 = y0; b.y1 = y1
        b.seed = h2(b.x, b.y, seed)
        // A storey set back on another house: it stands on that one's walls, and is drawn right after it.
        if (b.on) { b.z0 = b.z1 = b.on.z1 + b.on.h + (b.up || 0); b.x0 = b.on.x0; b.x1 = b.on.x1; b.y0 = b.on.y0; b.y1 = b.on.y1; b.seed = b.on.seed; b.rank = (b.on.rank || 0) + 1 }
        b.keep = force === true
        if (!b.wall) {
          var wl = b.from || (TW ? TW.wall : NAT.wall), wi = Math.floor(rn(1) * wl.length)
          // Never its neighbour's colour: two houses in a row painted alike read as one long house.
          if (wi === lastWall) wi = (wi + 1 + Math.floor(rn(2) * (wl.length - 1))) % wl.length
          lastWall = wi; b.wall = wl[wi]
        }
        if (!b.roofc) { var rl2 = TW ? TW.roof : NAT.roof; b.roofc = rl2[Math.floor(Math.pow(rn(3), 1.4) * rl2.length)] }
        b.faces = faces(b)
        b.top = b.z1 + b.h + (b.roof === 'flat' ? 0 : b.rh)
        b.items = dress(b, rn)
        if (!b.on) blockCells(x0 + 0.3, x1 - 0.3, y0 + 0.3, y1 - 0.3, 1)
        objs.push(b)
        return b
      }

      /* What stands on a roof — chimneys on a pitched one, a stair head, a tank, a
         pergola, a garden or panels on a flat one — as small solids placed once, in
         the house's own frame. */
      function dress(b, rn) {
        var out = [], cr = Math.cos(b.rot), sr = Math.sin(b.rot), hw = b.w / 2, hd = b.d / 2
        function at(lx, ly) { return [b.x + lx * cr - ly * sr, b.y + lx * sr + ly * cr] }
        var pitched = b.roof === 'gable' || b.roof === 'hip'
        if (b.chim && pitched && b.rh > 0.6) {
          var alongX = b.ridge ? b.ridge === 'x' : b.w >= b.d, L = alongX ? hw : hd, Sd = alongX ? hd : hw
          for (var c2 = 0; c2 < b.chim; c2++) {
            var la = L * (b.chim > 1 ? (c2 ? 0.45 : -0.45) : (rn(20) - 0.5) * 0.9), lb = Sd * 0.34 * (rn(21 + c2) < 0.5 ? -1 : 1), p = alongX ? at(la, lb) : at(lb, la)
            out.push({ k: 'box', x: p[0], y: p[1], w: 0.62, d: 0.62, dz: b.rh * 0.5, h: b.rh * 0.5 + 0.75, wall: b.chimc || [176, 110, 84], top: [84, 70, 62] })
          }
        }
        if (b.roof === 'flat' && b.topk && Math.min(b.w, b.d) > 2.4) {
          var k = b.topk, q, sx = hw - 0.8, sy = hd - 0.8, awn = b.awn || BRIGHT[Math.floor(rn(22) * BRIGHT.length)]
          if (k === 'stair') { q = at(sx * 0.4, -sy * 0.3); out.push({ k: 'box', x: q[0], y: q[1], w: Math.min(1.7, b.w * 0.4), d: Math.min(1.5, b.d * 0.4), h: 1.3, wall: b.wall, top: b.roofc, rot: b.rot }); if (b.accent) { q = at(-sx * 0.5, sy * 0.4); out.push({ k: 'box', x: q[0], y: q[1], w: 1, d: 0.8, h: 0.6, wall: [176, 180, 186], top: [150, 154, 160], rot: b.rot }) } }
          else if (k === 'tank') { q = at(-sx * 0.4, sy * 0.3); out.push({ k: 'cyl', x: q[0], y: q[1], r: Math.min(0.8, Math.min(hw, hd) * 0.45), h: 1.3, wall: [168, 124, 88], top: [128, 92, 66], dz: 0.5, legs: true }) }
          else if (k === 'solar') for (var s2 = -1; s2 <= 1; s2 += 2) out.push({ k: 'slab', pts: [at(-sx * 0.85, s2 * sy * 0.5 - sy * 0.32), at(sx * 0.85, s2 * sy * 0.5 - sy * 0.32), at(sx * 0.85, s2 * sy * 0.5 + sy * 0.32), at(-sx * 0.85, s2 * sy * 0.5 + sy * 0.32)], dz: 0.25, col: [52, 78, 124], line: [150, 176, 210] })
          else if (k === 'garden') { out.push({ k: 'slab', pts: [at(-sx, -sy), at(sx, -sy), at(sx, sy), at(-sx, sy)], dz: 0.06, col: [128, 172, 100] }); for (var g2 = 0; g2 < 3; g2++) { q = at(sx * (rn(23 + g2) - 0.5) * 1.5, sy * (rn(26 + g2) - 0.5) * 1.5); out.push({ k: 'bush', x: q[0], y: q[1], r: 0.5 + rn(29 + g2) * 0.3, col: g2 === 1 && rn(32) < 0.6 ? BLOOM[Math.floor(rn(33) * BLOOM.length)] : [86, 148, 84] }) } }
          else if (k === 'terrace') {
            // A pergola over half the roof, a parasol on the other half.
            out.push({ k: 'slab', pts: [at(-sx, -sy), at(0, -sy), at(0, sy), at(-sx, sy)], dz: 1.5, col: awn, posts: true, stripe: rn(34) < 0.5 })
            if (sx > 1.2) { q = at(sx * 0.5, 0); out.push({ k: 'parasol', x: q[0], y: q[1], col: BRIGHT[Math.floor(rn(35) * BRIGHT.length)], r: 0.8 }) }
          }
        }
        if (b.flag) { var fq = at(0, 0); out.push({ k: 'flag', x: fq[0], y: fq[1], dz: b.roof === 'flat' ? 0 : b.rh, h: 2.6, col: b.flag }) }
        if (b.dome) { var dq = at(0, 0); out.push({ k: 'dome', x: dq[0], y: dq[1], r: b.dome, col: b.domec || b.roofc }) }
        return out
      }
      function mark(m) { m.z = m.z === undefined ? hAt(m.x, m.y) + (m.lift || 0) : m.z; if (!marks[m.id]) places.push({ id: m.id, u: m.x / S, v: m.y / S }); marks[m.id] = m }

      /* A round thing — a lighthouse, a mill, a silo, a bandstand — kept as what it
         is, a radius and a height, and drawn as what a cylinder is from any side. A
         box on four corners stood in for the lighthouse until 2026-12-16. */
      function round(c, force) {
        c.t = 'c'
        if (c.x < 2 || c.y < 2 || c.x > S - 2 || c.y > S - 2) return null
        if (force !== true && (wetAt(c.x, c.y) || occ[cellOf(c.y) * G + cellOf(c.x)] === 1)) return null
        c.z = hAt(c.x, c.y); c.r1 = c.r1 === undefined ? c.r : c.r1; c.seed = h2(c.x, c.y, seed); c.keep = force === true
        c.x0 = c.x - c.r; c.x1 = c.x + c.r; c.y0 = c.y - c.r; c.y1 = c.y + c.r
        c.top = c.z + c.h + (c.cap === 'cone' ? (c.capH || 1.5) : c.cap === 'dome' ? c.r1 : 0) + (c.lantern ? 2.3 : 0)
        blockCells(c.x0, c.x1, c.y0, c.y1, 1)
        objs.push(c)
        return c
      }
      /* A small thing on the ground — a parasol, a stall, a fountain, a pool, a
         court: the colour between the houses. Never on a roof's cell, never two
         on one. */
      function prop(p) {
        p.t = 'p'
        if (p.x < 1.5 || p.y < 1.5 || p.x > S - 1.5 || p.y > S - 1.5 || wetAt(p.x, p.y)) return null
        var oc = cellOf(p.y) * G + cellOf(p.x)
        if (occ[oc] === 1 || occ[oc] === 2) return null
        p.z = hAt(p.x, p.y); p.seed = h2(p.x, p.y, seed + 5); p.r = p.r || (p.k === 'fountain' ? 1.7 : 1)
        p.col = p.col || BRIGHT[Math.floor(h2(p.x * 3.1, p.y * 1.7, seed + 44) * BRIGHT.length)]
        var ext = p.r, flat = p.k === 'pool' || p.k === 'court'
        if (flat) {
          var cr = Math.cos(p.rot || 0), sr = Math.sin(p.rot || 0), hw = p.w / 2, hd = p.d / 2, cs = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]], lo = 1e9, hi = -1e9
          p.px = []; p.py = []
          for (var q = 0; q < 4; q++) {
            var wx = p.x + cs[q][0] * cr - cs[q][1] * sr, wy = p.y + cs[q][0] * sr + cs[q][1] * cr
            if (wx < 1 || wy < 1 || wx > S - 1 || wy > S - 1 || wetAt(wx, wy) || occ[cellOf(wy) * G + cellOf(wx)] === 1) return null
            p.px.push(wx); p.py.push(wy); lo = Math.min(lo, hAt(wx, wy)); hi = Math.max(hi, hAt(wx, wy))
          }
          // Water and a court are level: on a slope there is neither.
          if (hi - lo > 1.5) return null
          p.z = hi + 0.08; ext = Math.hypot(hw, hd)
        }
        if (p.k === 'stall') { var c3 = Math.cos(p.rot || 0), s3 = Math.sin(p.rot || 0); p.pts = [[-1.2, -0.85], [1.2, -0.85], [1.2, 0.85], [-1.2, 0.85]].map(function (v) { return [p.x + v[0] * c3 - v[1] * s3, p.y + v[0] * s3 + v[1] * c3] }); p.stripe = true; p.posts = true; ext = 1.3 }
        p.x0 = p.x - ext; p.x1 = p.x + ext; p.y0 = p.y - ext; p.y1 = p.y + ext
        if (flat) { for (var jj = cellOf(p.y0 + 0.5); jj <= cellOf(p.y1 - 0.5); jj++) for (var ii = cellOf(p.x0 + 0.5); ii <= cellOf(p.x1 - 0.5); ii++) if (!occ[jj * G + ii]) occ[jj * G + ii] = 2 } else occ[oc] = 2
        objs.push(p)
        return p
      }

      function clearAt(x, y, r) {
        var q
        for (q = objs.length - 1; q >= 0; q--) if ((objs[q].t === 'b' || objs[q].t === 'c' || objs[q].t === 'p') && !objs[q].keep && Math.hypot(objs[q].x - x, objs[q].y - y) < r) objs.splice(q, 1)
        for (q = objs.length - 1; q >= 0; q--) if (objs[q].on && objs.indexOf(objs[q].on) < 0) objs.splice(q, 1)
      }

      var api = {
        house: house, round: round, prop: prop,
        ribbon: function (pts, o) { ribs.push({ pts: pts, width: o.width || 1.6, kind: o.kind || 'street', bridge: !!o.bridge }) },
        tree: function (tr) { extra.push(tr) },
        plaza: function (fn) { for (var jj = 0; jj < G; jj++) for (var ii = 0; ii < G; ii++) if (fn((ii + 0.5) * C, (jj + 0.5) * C)) { paved[jj * G + ii] = 1; if (!occ[jj * G + ii]) occ[jj * G + ii] = 3 } },
        landmark: mark,
        dry: function (x, y) { return x > 1.5 && y > 1.5 && x < S - 1.5 && y < S - 1.5 && !wetAt(x, y) },
        // Room round a landmark: what stood within r of it goes, and what stood ON that goes with it.
        clear: clearAt,
        boat: function (b) { b.t = 'boat'; b.heading = b.heading || 0; b.col = b.col || BRIGHT[Math.floor(h2(b.x, b.y, seed + 8) * BRIGHT.length)]; b.phase = h2(b.x, b.y, 4) * 6; boats.push(b) },
        // A town hall: an arcade under tall windows, its tower through the roof.
        hall: function (m) {
          var b = house({ x: m.x, y: m.y, w: 11, d: 7, h: 7, rh: 2.6, rot: m.rot || 0, roof: 'hip', ridge: 'x', wall: [246, 234, 210], roofc: ACC.slice(), win: 'tall', base: 'arcade', gh: 3.2, basec: [232, 222, 202], trim: [252, 248, 238], bands: true, balc: true }, true)
          var tw2 = b ? house({ x: m.x, y: m.y, w: 2.8, d: 2.8, h: 5.2, rh: 3.4, rot: m.rot || 0, roof: 'spire', wall: [250, 240, 220], roofc: ACC.slice(), win: 'slit', on: b, up: 1.5, flag: ACC.slice(), trim: [252, 248, 238] }, true) : null
          mark({ id: m.id, label: m.label, x: m.x, y: m.y, z: tw2 ? tw2.top : b ? b.top : undefined })
        },
        // A church in the stone of its town: striped on a painted harbour, brick under copper in the north.
        church: function (m) {
          var cr = Math.cos(m.rot), sr = Math.sin(m.rot), tn = R.town
          var nave = house({ x: m.x, y: m.y, w: 8.4, d: 5, h: 5.4, rh: 2.2, rot: m.rot, roof: 'gable', ridge: 'x', wall: tn === 'north' ? [196, 112, 86] : tn === 'aegean' ? [252, 250, 244] : [246, 226, 168], roofc: tn === 'north' ? [94, 102, 114] : NAT.roof[0], win: 'slit', stripe: tn === 'riviera' ? [252, 246, 230] : undefined, base: 'gate', door: [110, 76, 54], gh: 2.6, trim: [252, 248, 238] }, true)
          var tw = house({ x: m.x + cr * 5.5 + sr * 1, y: m.y + sr * 5.5 - cr * 1, w: 2.8, d: 2.8, h: 12.5, rh: 3.6, rot: m.rot, roof: 'spire', wall: tn === 'north' ? [206, 124, 96] : [248, 238, 216], roofc: tn === 'north' ? [96, 150, 136] : ACC.slice(), win: 'slit', trim: [252, 248, 238] }, true)
          mark({ id: m.id, label: m.label, x: tw ? tw.x : m.x, y: tw ? tw.y : m.y, z: (tw ? tw.top : nave ? nave.top : 0) })
        },
        tower: function (m) {
          if (m.kind === 'lighthouse') {
            var lt = round({ x: m.x, y: m.y, r: (m.w || 2.4) * 0.62, r1: (m.w || 2.4) * 0.42, h: m.h || 12, wall: [250, 247, 240], bands: ACC.slice(), cap: 'cone', capH: 1.1, roofc: ACC.slice(), lantern: true, wins: 3 }, true)
            mark({ id: m.id, label: m.label, x: m.x, y: m.y, z: lt ? lt.top : undefined })
            return
          }
          var b = house({ x: m.x, y: m.y, w: m.w || 3, d: m.w || 3, h: m.h || 12, rh: 2.2, rot: m.rot || 0.4, roof: 'spire', wall: [248, 244, 236], roofc: ACC.slice(), win: 'slit', trim: [252, 248, 238], base: 'gate', door: [110, 76, 54], gh: 2.4 }, true)
          mark({ id: m.id, label: m.label, x: m.x, y: m.y, z: b ? b.top : undefined })
        },
        // A keep, a storey set back on it, a round tower at its corner.
        fort: function (m) {
          var rot = m.rot === undefined ? 0.3 : m.rot, cr = Math.cos(rot), sr = Math.sin(rot)
          var k = house({ x: m.x, y: m.y, w: 6.4, d: 5.6, h: 4.6, rot: rot, roof: 'flat', wall: STONE, roofc: [196, 184, 160], win: 'slit', base: 'gate', door: [110, 76, 54], gh: 2.6, crenel: true }, true)
          if (k) house({ x: m.x - cr * 1.2, y: m.y - sr * 1.2, w: 3.2, d: 3.2, h: 3, rot: rot, roof: 'flat', wall: [224, 212, 190], roofc: [196, 184, 160], win: 'slit', crenel: true, on: k, flag: ACC.slice() }, true)
          round({ x: m.x + cr * 3.7 + sr * 2.5, y: m.y + sr * 3.7 - cr * 2.5, r: 1.6, h: 7.2, wall: [206, 194, 170], cap: 'cone', capH: 2.3, capR: 0.3, roofc: ACC.slice(), wins: 3 }, true)
          mark({ id: m.id, label: m.label, x: m.x, y: m.y, z: k ? k.top + 3 : undefined })
        },
        // A windmill: a white tower, a cap, four sails that turn.
        mill: function (m) {
          // In a clearing: a mill among the trees is a cone on a wood.
          blockCells(m.x - 3.6, m.x + 3.6, m.y - 3.6, m.y + 3.6, 2)
          var c = round({ x: m.x, y: m.y, r: 2, r1: 1.35, h: 6.2, wall: [250, 247, 240], cap: 'cone', capH: 1.9, capR: 0.25, roofc: m.roofc || [150, 110, 80], sails: m.rot === undefined ? 0.6 : m.rot, wins: 2, door: [46, 112, 178] }, true)
          if (m.id) mark({ id: m.id, label: m.label, x: m.x, y: m.y, z: c ? c.top : undefined })
        },
        // A market: a hall under a copper roof, stalls and parasols round it.
        market: function (m) {
          var rot = m.rot || 0, cr = Math.cos(rot), sr = Math.sin(rot)
          var b = house({ x: m.x, y: m.y, w: 9.6, d: 5, h: 3.8, rh: 2.6, rot: rot, roof: 'gable', ridge: 'x', wall: [244, 234, 212], roofc: [96, 150, 136], win: 'none', base: 'arcade', gh: 3.2, trim: [252, 248, 238] }, true)
          for (var s = 0; s < 8; s++) { var lx = -5.6 + (s % 4) * 3.7, ly = s < 4 ? -4.5 : 4.5; prop({ k: s % 3 === 2 ? 'parasol' : 'stall', x: m.x + lx * cr - ly * sr, y: m.y + lx * sr + ly * cr, rot: rot, col: BRIGHT[(s * 3 + 1) % BRIGHT.length] }) }
          mark({ id: m.id, label: m.label, x: m.x, y: m.y, z: b ? b.top : undefined })
        },
        // A whitewashed chapel under a blue dome.
        chapel: function (m) {
          var b = house({ x: m.x, y: m.y, w: 4.6, d: 3.6, h: 3.2, rot: m.rot || 0, roof: 'flat', wall: [252, 250, 244], roofc: [240, 236, 226], win: 'few', base: 'door', door: [46, 112, 178], shut: [46, 112, 178], gh: 2.4, dome: 1.45, domec: [52, 114, 178] }, true)
          if (m.id) mark({ id: m.id, label: m.label, x: m.x, y: m.y, z: b ? b.top + 1.5 : undefined })
        }
      }
      R.build(api)
      // The places the film itself names: a building of a kind, where it says, or a bare spot.
      ;(spec.landmarks || []).slice(0, 8).forEach(function (m, n) {
        if (!m || !m.at || m.at.length < 2) return
        var x = clamp(Number(m.at[0]) || 0, 0.07, 0.93) * S, y = clamp(Number(m.at[1]) || 0, 0.07, 0.93) * S, id = String(m.id || 'place' + (n + 1)), turn = Number(m.turn) || 0
        if (wetAt(x, y) || LANDMARKS.indexOf(m.kind) < 0 || m.kind === 'spot') { mark({ id: id, x: x, y: y }); return }
        // What stood there makes room.
        for (var q = objs.length - 1; q >= 0; q--) if ((objs[q].t === 'b' || objs[q].t === 'c' || objs[q].t === 'p') && Math.hypot(objs[q].x - x, objs[q].y - y) < 7) objs.splice(q, 1)
        for (q = objs.length - 1; q >= 0; q--) if (objs[q].on && objs.indexOf(objs[q].on) < 0) objs.splice(q, 1)
        if (m.kind === 'church') api.church({ id: id, x: x, y: y, rot: turn })
        else if (m.kind === 'hall') api.hall({ id: id, x: x, y: y, rot: turn })
        else if (m.kind === 'lighthouse') api.tower({ id: id, x: x, y: y, w: 2.4, h: 11, kind: 'lighthouse' })
        else if (m.kind === 'tower') api.tower({ id: id, x: x, y: y, w: 3, h: 14 })
        else if (m.kind === 'mill') api.mill({ id: id, x: x, y: y, rot: turn })
        else if (m.kind === 'fort') api.fort({ id: id, x: x, y: y, rot: turn })
        else if (m.kind === 'market') api.market({ id: id, x: x, y: y, rot: turn })
        else { var cb = house({ x: x, y: y, w: 6.4, d: 4.8, h: 4.2, rh: 2.2, rot: turn, roof: 'gable', roofc: ACC.slice(), as: 'cabin' }, true); mark({ id: id, x: x, y: y, z: cb ? cb.top : undefined }) }
      })


      // Streets and paths become ribbons laid on the ground, cut short where they would run into the water.
      var segs = []
      function lay(rb, ri) {
        var pts = rb.pts, L = 0, k, acc = 0
        for (k = 0; k < pts.length - 1; k++) L += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1])
        rb.length = L; rb.id = ri
        var out = []
        for (k = 0; k < pts.length - 1; k++) {
          var sl = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]), n = Math.max(1, Math.round(sl / 1.1))
          for (var q = 0; q < n; q++) out.push([mix(pts[k][0], pts[k + 1][0], q / n), mix(pts[k][1], pts[k + 1][1], q / n), (acc + sl * q / n) / L])
          acc += sl
        }
        out.push([pts[pts.length - 1][0], pts[pts.length - 1][1], 1])
        rb.line = out
        var hw = rb.width / 2
        for (k = 0; k < out.length - 1; k++) {
          var p = out[k], p2 = out[k + 1], pm = out[Math.max(0, k - 1)], pn = out[Math.min(out.length - 1, k + 2)]
          var t1x = p2[0] - pm[0], t1y = p2[1] - pm[1], l1 = Math.hypot(t1x, t1y) || 1, t2x = pn[0] - p[0], t2y = pn[1] - p[1], l2 = Math.hypot(t2x, t2y) || 1
          var sg = { t: 'r', rb: rb, s: p[2], i: k,
            xs: [p[0] - t1y / l1 * hw, p[0] + t1y / l1 * hw, p2[0] + t2y / l2 * hw, p2[0] - t2y / l2 * hw],
            ys: [p[1] + t1x / l1 * hw, p[1] - t1x / l1 * hw, p2[1] - t2x / l2 * hw, p2[1] + t2x / l2 * hw] }
          var over = rb.kind === 'pier' || rb.kind === 'route' || rb.bridge
          var wet = wetAt((p[0] + p2[0]) / 2, (p[1] + p2[1]) / 2)
          if (wet && !over && rb.kind !== 'path') continue
          var mxr = (p[0] + p2[0]) / 2, myr = (p[1] + p2[1]) / 2
          if (mxr < 0.8 || myr < 0.8 || mxr > S - 0.8 || myr > S - 0.8) continue
          sg.zs = []
          // Level across its width, at the height of its own middle: laid corner by corner on a steep slope, a way came back as torn shards (a blank model's film, 2026-12-16).
          // A way on a bridge rides its deck: laid at the water's height it ran under the bridge it was crossing, drawn as a ferry's dashes.
          var dk = rb.kind === 'route' ? deckAt(mxr, myr) : -1e9
          for (var e = 0; e < 4; e++) { var ce = e < 2 ? p : p2, gz = hAt(ce[0], ce[1]); if (wet || over) gz = Math.max(gz, waterZ(ce[0], ce[1]) + (rb.kind === 'pier' ? 0.8 : rb.bridge ? 1.5 : 0.5)); if (dk > -1e8) gz = Math.max(gz, dk + 0.05); sg.zs.push(gz + 0.12) }
          sg.x0 = Math.min.apply(null, sg.xs); sg.x1 = Math.max.apply(null, sg.xs); sg.y0 = Math.min.apply(null, sg.ys); sg.y1 = Math.max.apply(null, sg.ys)
          sg.bridge = wet && dk < -1e8
          segs.push(sg)
          if (rb.kind !== 'route') { var oc = cellOf((p[1] + p2[1]) / 2) * G + cellOf((p[0] + p2[0]) / 2); if (!occ[oc]) occ[oc] = 2 }
        }
      }
      ribs.forEach(lay)

      // Woods: a jittered grid, thinned by the place's own density, kept off water, cliffs, streets and roofs.
      var leafs = R.leaf || NAT.leaf[season] || NAT.leaf.summer, tsc = R.treeScale || 1
      var density = spec.woods === undefined ? 1 : clamp(spec.woods, 0, 1.3)
      var step = 2.35
      for (var ty = 1.5; ty < S - 1; ty += step) for (var tx = 1.5; tx < S - 1; tx += step) {
        var jx = tx + (h2(tx, ty, seed + 3) - 0.5) * step * 0.95, jy = ty + (h2(tx, ty, seed + 4) - 0.5) * step * 0.95
        if (jx < 1.2 || jy < 1.2 || jx > S - 1.2 || jy > S - 1.2) continue
        var dens = R.forest(jx, jy, hAt(jx, jy)) * density * (0.55 + 0.9 * fbm(jx / 17, jy / 17, seed + 6, 2))
        if (h2(tx * 1.7, ty * 1.3, seed + 5) > dens) continue
        if (wetAt(jx, jy) || wetAt(jx + 1.2, jy) || wetAt(jx - 1.2, jy) || wetAt(jx, jy + 1.2) || wetAt(jx, jy - 1.2) || !freeAt(jx, jy)) continue
        var gz0 = hAt(jx, jy), slope = Math.max(Math.abs(hAt(jx + 1, jy) - gz0), Math.abs(hAt(jx, jy + 1) - gz0))
        if (slope > 1.7) continue
        var pick = h2(tx, ty * 2.1, seed + 7), kind = pick < R.flora[0] ? 0 : pick < R.flora[0] + R.flora[1] ? 1 : 2
        var r = kind === 0 ? (1.25 + h2(tx, ty, seed + 9) * 0.95) * tsc : kind === 1 ? 1.1 + h2(tx, ty, seed + 9) * 0.5 : 0.62 + h2(tx, ty, seed + 9) * 0.25
        var ht = kind === 0 ? r * 1.25 + 0.9 * tsc : kind === 1 ? 3.6 + h2(tx, ty, seed + 10) * 2.2 : 4.4 + h2(tx, ty, seed + 10) * 2.4
        // In a town a tree in six is in flower: among the houses, never in the woods behind them.
        var bloom = kind === 0 && R.bloom && season !== 'winter' && season !== 'autumn' && R.forest(jx, jy, gz0) < 0.5 && h2(tx * 1.9, ty * 2.7, seed + 13) < R.bloom ? BLOOM[Math.floor(h2(tx, ty * 1.3, seed + 14) * BLOOM.length)] : null
        objs.push({ t: 't', x: jx, y: jy, z: gz0, r: r, ht: ht, kind: kind, col: bloom, c: Math.floor(h2(tx * 2.3, ty, seed + 11) * (kind === 1 ? NAT.pine.length : leafs.length)), seed: h2(tx, ty, seed + 12),
          x0: jx - r, x1: jx + r, y0: jy - r, y1: jy + r })
      }
      extra.forEach(function (tr) { if (tr.x < 2 || tr.y < 2 || tr.x > S - 2 || tr.y > S - 2 || wetAt(tr.x, tr.y)) return; var r = 1.5 + h2(tr.x, tr.y, seed) * 0.6; objs.push({ t: 't', x: tr.x, y: tr.y, z: hAt(tr.x, tr.y), r: r, ht: r * 1.25 + 0.9, kind: tr.kind || 0, col: tr.col, c: Math.floor(h2(tr.x, tr.y, seed + 2) * leafs.length), seed: h2(tr.x, tr.y, seed + 12), x0: tr.x - r, x1: tr.x + r, y0: tr.y - r, y1: tr.y + r }) })
      // Rocks at the water's edge.
      for (var rk = 0; rk < 260; rk++) {
        var rx = 2 + h2(rk, 1, seed + 20) * (S - 4), ry = 2 + h2(rk, 2, seed + 20) * (S - 4)
        if (wetAt(rx, ry) || !freeAt(rx, ry)) continue
        if (!(wetAt(rx + 1.6, ry) || wetAt(rx - 1.6, ry) || wetAt(rx, ry + 1.6) || wetAt(rx, ry - 1.6))) continue
        if (R.shore && R.shore(rx, ry) < 6) continue
        var rr2 = 0.5 + h2(rk, 3, seed + 20) * 0.8
        objs.push({ t: 'k', x: rx, y: ry, z: hAt(rx, ry), r: rr2, seed: h2(rk, 4, seed), x0: rx - rr2, x1: rx + rr2, y0: ry - rr2, y1: ry + rr2 })
      }
      // Lamps along the streets, for the evening.
      ribs.forEach(function (rb) {
        if (rb.kind !== 'street' && rb.kind !== 'path') return
        for (var k = 3; k < rb.line.length; k += rb.kind === 'street' ? 7 : 9) { var p = rb.line[k]; if (!wetAt(p[0], p[1]) && p[0] > 1.5 && p[1] > 1.5 && p[0] < S - 1.5 && p[1] < S - 1.5) objs.push({ t: 'l', x: p[0], y: p[1], z: hAt(p[0], p[1]), x0: p[0], x1: p[0], y0: p[1], y1: p[1] }) }
      })
      var mists = falls.map(function (f, n) { return { t: 'm', x: f[0], y: f[1] + 1.2, z: f[2] + 1.6, n: n } })

      // ── the ground's own colours, lit once ────────────────────────────────
      var LX = -0.5, LY = -0.56, LZ = 0.66
      var BR = new Float32Array(G * G), BG = new Float32Array(G * G), BB = new Float32Array(G * G), SHD = new Float32Array(G * G)
      var WR = new Float32Array(G * G), WG = new Float32Array(G * G), WB = new Float32Array(G * G), WA = new Float32Array(G * G), WET = new Uint8Array(G * G), FALL = new Int8Array(G * G)
      var LINES = {}
      for (var n = 0; n < objs.length; n++) {
        var ob = objs[n]
        if (ob.t === 't') { var tc = cellOf(ob.y) * G + cellOf(ob.x); SHD[tc] = Math.min(0.34, SHD[tc] + 0.2) }
        if (ob.t === 'c') for (var cd = 0; cd < ob.h * 0.8; cd += C * 0.8) { var ccx = ob.x - LX * cd, ccy = ob.y - LY * cd; if (ccx > 0 && ccy > 0 && ccx < S && ccy < S) SHD[cellOf(ccy) * G + cellOf(ccx)] = Math.max(SHD[cellOf(ccy) * G + cellOf(ccx)], 0.3) }
        if (ob.t === 'b') for (var sdist = 0; sdist < ob.h * 0.95; sdist += C * 0.8) for (var sk = 0; sk < 4; sk++) { var sx = ob.cx[sk] - LX * sdist, sy2 = ob.cy[sk] - LY * sdist; if (sx > 0 && sy2 > 0 && sx < S && sy2 < S) { var scc = cellOf(sy2) * G + cellOf(sx); SHD[scc] = Math.max(SHD[scc], 0.3) } }
      }
      for (j = 0; j < G; j++) for (i = 0; i < G; i++) {
        c = j * G + i; a = j * V + i
        var h00 = Hh[a], h10 = Hh[a + 1], h01 = Hh[a + V], h11 = Hh[a + V + 1], hm = (h00 + h10 + h01 + h11) / 4
        var dzx = ((h10 + h11) - (h00 + h01)) / (2 * C), dzy = ((h01 + h11) - (h00 + h10)) / (2 * C)
        var nl = Math.hypot(dzx, dzy, 1), lam = clamp(0.72 + 0.5 * ((-dzx * LX - dzy * LY + LZ) / nl), 0.66, 1.14)
        var steep = Math.hypot(dzx, dzy), x = (i + 0.5) * C, y = (j + 0.5) * C
        var PC = R.colors || {}, GR = PC.grass || NAT.grass, RK = PC.rock || NAT.rock, RKD = PC.rockDark || NAT.rockDark, FLR = PC.floor || NAT.floor, SND = PC.sand || NAT.sand
        var g1 = sstep(0.3, 0.7, fbm(x / 13, y / 13, seed + 30, 3)), col, fd = Math.min(1, R.forest(x, y, hm))
        var gcol = [mix(GR[2][0], GR[1][0], g1), mix(GR[2][1], GR[1][1], g1), mix(GR[2][2], GR[1][2], g1)]
        col = [mix(gcol[0], FLR[0], 0.25 * fd), mix(gcol[1], FLR[1], 0.25 * fd), mix(gcol[2], FLR[2], 0.25 * fd)]
        var wet = 0, ws = 0, wn = 0
        for (var e = 0; e < 4; e++) { var vv = a + (e & 1) + (e >> 1) * V; if (Ww[vv] > Hh[vv] + 0.02) { wet++; ws += Ww[vv] - Hh[vv] } }
        var nearW = 0, wl = -1e9
        for (var dj = -3; dj <= 3; dj++) for (var di = -3; di <= 3; di++) { var vi = clamp(i + di, 0, G), vj = clamp(j + dj, 0, G); if (Ww[vj * V + vi] > Hh[vj * V + vi] + 0.02) { nearW = 1; if (Ww[vj * V + vi] > wl) wl = Ww[vj * V + vi] } }
        if (nearW && steep < 0.8) { var sk2 = wet ? 0.92 : 0.9 * sstep(1.7, 0.25, hm - wl); col = [mix(col[0], SND[0], sk2), mix(col[1], SND[1], sk2), mix(col[2], SND[2], sk2)] }
        if (steep > 0.85) { var rkk = sstep(0.85, 1.5, steep), rc = h2(i, j, 7) > 0.5 ? RK : RKD; col = [mix(col[0], rc[0], rkk), mix(col[1], rc[1], rkk), mix(col[2], rc[2], rkk)] }
        if (R.bands) { var bi = Math.floor((hm + (fbm(x / 20, y / 20, seed + 50, 2) - 0.5) * 2.5) / 2.6), bc = R.bands[((bi % R.bands.length) + R.bands.length) % R.bands.length], bk2 = sstep(0.25, 0.9, steep); col = [mix(col[0], bc[0], bk2), mix(col[1], bc[1], bk2), mix(col[2], bc[2], bk2)] }
        if (season === 'winter' && R.snow === undefined && !R.bare) { col = [mix(col[0], NAT.snow[0], 0.78), mix(col[1], NAT.snow[1], 0.78), mix(col[2], NAT.snow[2], 0.78)] }
        if (R.snow !== undefined) { var sn = sstep(R.snow - 3, R.snow + 4, hm + (fbm(x / 10, y / 10, seed + 60, 2) - 0.5) * 9) * (steep > 1.6 ? 0.45 : 1); col = [mix(col[0], NAT.snow[0], sn), mix(col[1], NAT.snow[1], sn), mix(col[2], NAT.snow[2], sn)] }
        if (paved[c]) col = [NAT.plaza[0] - ((i + j) % 2) * 9, NAT.plaza[1] - ((i + j) % 2) * 9, NAT.plaza[2] - ((i + j) % 2) * 9]
        var vary = 0.985 + 0.03 * h2(i, j, seed + 33)
        BR[c] = col[0] * lam * vary; BG[c] = col[1] * lam * vary; BB[c] = col[2] * lam * vary
        if (wet) {
          WET[c] = 1
          var dep = ws / 4, kd = sstep(0.2, 2.6, dep), kd2 = sstep(2.2, 6.5, dep)
          WR[c] = mix(mix(NAT.shallow[0], NAT.mid[0], kd), NAT.deep[0], kd2); WG[c] = mix(mix(NAT.shallow[1], NAT.mid[1], kd), NAT.deep[1], kd2); WB[c] = mix(mix(NAT.shallow[2], NAT.mid[2], kd), NAT.deep[2], kd2)
          WA[c] = mix(0.62, 1, sstep(0.1, 1.2, dep))
          var w00 = Math.max(Ww[a], h00), w10 = Math.max(Ww[a + 1], h10), w01 = Math.max(Ww[a + V], h01), w11 = Math.max(Ww[a + V + 1], h11)
          var wdx = (w10 + w11 - w00 - w01) / 2, wdy = (w01 + w11 - w00 - w10) / 2
          if (wet === 4 && (Math.abs(wdx) > 1.1 || Math.abs(wdy) > 1.1)) FALL[c] = Math.abs(wdx) > Math.abs(wdy) ? (wdx > 0 ? 2 : 1) : (wdy > 0 ? 4 : 3)
        }
        if (steep > 0.95 && !paved[c]) {
          var lo2 = Math.min(h00, h10, h01, h11), hi2 = Math.max(h00, h10, h01, h11), arr = []
          for (var lv = Math.ceil(lo2 / 1.7) * 1.7; lv < hi2; lv += 1.7) {
            var pts2 = [], cs = [[0, 0, h00], [1, 0, h10], [1, 1, h11], [0, 1, h01]]
            for (var ed = 0; ed < 4; ed++) { var p1 = cs[ed], p2b = cs[(ed + 1) % 4]; if ((p1[2] - lv) * (p2b[2] - lv) < 0) { var ff = (lv - p1[2]) / (p2b[2] - p1[2]); pts2.push([(i + mix(p1[0], p2b[0], ff)) * C, (j + mix(p1[1], p2b[1], ff)) * C]) } }
            if (pts2.length >= 2) arr.push(pts2[0][0], pts2[0][1], pts2[1][0], pts2[1][1], lv)
          }
          if (arr.length) LINES[c] = arr
        }
      }
      // The map's contour lines.
      var CONT = []
      for (j = 0; j < G; j++) for (i = 0; i < G; i++) {
        a = j * V + i
        var q00 = Hh[a], q10 = Hh[a + 1], q01 = Hh[a + V], q11 = Hh[a + V + 1], qlo = Math.min(q00, q10, q01, q11), qhi = Math.max(q00, q10, q01, q11)
        for (var lv2 = Math.ceil(qlo / 3) * 3; lv2 < qhi; lv2 += 3) {
          var cp2 = [], cq = [[0, 0, q00], [1, 0, q10], [1, 1, q11], [0, 1, q01]]
          for (var ee = 0; ee < 4; ee++) { var a1 = cq[ee], a2 = cq[(ee + 1) % 4]; if ((a1[2] - lv2) * (a2[2] - lv2) < 0) { var fq = (lv2 - a1[2]) / (a2[2] - a1[2]); cp2.push([(i + mix(a1[0], a2[0], fq)) * C, (j + mix(a1[1], a2[1], fq)) * C]) } }
          if (cp2.length >= 2) CONT.push(cp2[0][0], cp2[0][1], cp2[1][0], cp2[1][1], lv2)
        }
      }

      // ── painter's order: one bucket list per quadrant of the turn ─────────
      var statics = objs.concat(segs), buckets = {}, laid = segs.length
      function bucketsFor(ia, ja) {
        var key = (ia ? 1 : 0) | (ja ? 2 : 0)
        if (buckets[key]) return buckets[key]
        var bk = new Array(G * G), dx = ia ? 1 : -1, dy = ja ? 1 : -1
        for (var n2i = 0; n2i < statics.length; n2i++) { var o = statics[n2i], ci = cellOf(ia ? o.x1 : o.x0), cj = cellOf(ja ? o.y1 : o.y0), cc = cj * G + ci; o.key = ((o.x0 + o.x1) * dx + (o.y0 + o.y1) * dy) + (o.t === 'r' ? -1000 : 0) + (o.rank || 0) * 0.001; (bk[cc] || (bk[cc] = [])).push(o) }
        for (var b2 = 0; b2 < bk.length; b2++) if (bk[b2] && bk[b2].length > 1) bk[b2].sort(function (p, q) { return p.key - q.key })
        buckets[key] = bk
        return bk
      }

      var SX = new Float32Array(V * V), SY = new Float32Array(V * V)

      function frame(W, Hp, o) {
        o = o || {}
        var yaw = (o.yaw === undefined ? 35 : o.yaw) * Math.PI / 180, pitch = clamp(o.pitch === undefined ? 40 : o.pitch, 10, 90) * Math.PI / 180
        var f = { yaw: yaw, cy: Math.cos(yaw), sy: Math.sin(yaw), sp: Math.sin(pitch), cp: Math.cos(pitch) }
        f.rise = o.rise === undefined ? 1 : clamp(o.rise, 0, 1)
        var Rr = S * 0.7071, tall = (zmax - base) * f.rise + (1 - f.rise) * 0.01
        f.s0 = Math.min(W * 0.86 / (2 * Rr), Hp * 0.84 / (2 * Rr * f.sp + tall * f.cp))
        f.sc = f.s0 * (o.zoom === undefined ? 1 : o.zoom)
        var at = o.at, ax = S / 2, ay = S / 2
        if (typeof at === 'string' && marks[at]) { ax = marks[at].x; ay = marks[at].y }
        else if (at && at.length >= 2) { ax = at[0] * S; ay = at[1] * S }
        var close = sstep(1, 1.9, o.zoom === undefined ? 1 : o.zoom)
        var az = mix(mix(base, zmax, 0.5), hAt(ax, ay), close) * f.rise + (1 - f.rise) * 0
        f.ax = ax; f.ay = ay; f.az = az
        f.ox = W / 2 + (o.dx || 0); f.oy = Hp / 2 + (o.dy || 0)
        f.zo = 0
        f.X = function (x, y) { return f.ox + ((x - ax) * f.cy - (y - ay) * f.sy) * f.sc }
        f.Y = function (x, y, z) { return f.oy + (((x - ax) * f.sy + (y - ay) * f.cy) * f.sp - (z * f.rise + f.zo - az) * f.cp) * f.sc }
        return f
      }

      function draw(ctx, W, Hp, o) {
        o = o || {}
        var f = frame(W, Hp, o), t = o.t || 0
        var fill = o.fill === undefined ? 1 : clamp(o.fill, 0, 1), grow = o.grow === undefined ? 1 : clamp(o.grow, 0, 1)
        var night = o.night === undefined ? 0 : clamp(o.night, 0, 1), lift = o.lift === undefined ? 0 : clamp(o.lift, 0, 1)
        var reveal = o.draw === undefined ? 1 : clamp(o.draw, 0, 1)
        var paper = rgbOf(o.paper || colors.ground || '#F3EEE4')
        var from = o.from ? [o.from[0] * S, o.from[1] * S] : [S / 2, S / 2]
        var X = f.X, Y = f.Y, sc = f.sc, cy = f.cy, sy = f.sy, sp = f.sp, cp = f.cp
        var inkA = function (al) { return 'rgba(' + INK[0] + ',' + INK[1] + ',' + INK[2] + ',' + clamp(al, 0, 1).toFixed(3) + ')' }
        function tone(c, k, keep) {
          var r = c[0] * k, g = c[1] * k, b = c[2] * k
          if (night > 0) { r = mix(r, r * 0.4 + 14, night); g = mix(g, g * 0.45 + 22, night); b = mix(b, b * 0.62 + 50, night) }
          var fl = keep === undefined ? fill : Math.max(fill, keep)
          if (fl < 1) { r = mix(paper[0], r, fl); g = mix(paper[1], g, fl); b = mix(paper[2], b, fl) }
          return 'rgb(' + (r > 255 ? 255 : r | 0) + ',' + (g > 255 ? 255 : g | 0) + ',' + (b > 255 ? 255 : b | 0) + ')'
        }
        function growOf(ob) {
          if (grow >= 1) return 1
          var d = Math.hypot(ob.x - from[0], ob.y - from[1]) / (S * 0.8) + (ob.seed || 0) * 0.12
          var k = clamp(grow * 2.3 - d * 1.3, 0, 1)
          return k <= 0 ? 0 : M.spring(k, 0.42)
        }
        function shown(x, y) { return reveal >= 1 || Math.hypot(x - from[0], y - from[1]) / (S * 0.75) < reveal * 1.25 }

        var iAsc = sy >= 0, jAsc = cy >= 0, bk = bucketsFor(iAsc, jAsc)
        var a, i, j, c, n
        for (a = 0; a < V * V; a++) { var vx = (a % V) * C, vy = Math.floor(a / V) * C; SX[a] = X(vx, vy); SY[a] = Y(vx, vy, Hh[a]) }

        ctx.save()
        ctx.lineJoin = 'round'; ctx.lineCap = 'round'

        // The block's underside and the shadow it drops on the table.
        var cornersB = [[0, 0], [S, 0], [S, S], [0, S]]
        ctx.save()
        ctx.shadowColor = 'rgba(0,0,0,' + (0.3 * fill * (1 - night * 0.4)).toFixed(3) + ')'; ctx.shadowBlur = 46 * sc / 6; ctx.shadowOffsetY = 20 * sc / 6
        ctx.fillStyle = tone(NAT.soil[0], 0.8)
        ctx.beginPath(); for (n = 0; n < 4; n++) { var bx0 = X(cornersB[n][0], cornersB[n][1]), by0 = f.oy + (((cornersB[n][0] - f.ax) * sy + (cornersB[n][1] - f.ay) * cy) * sp - (base * f.rise - f.az) * cp) * sc; if (n) ctx.lineTo(bx0, by0); else ctx.moveTo(bx0, by0) }
        ctx.closePath(); if (fill > 0.02 && cp > 0.02) ctx.fill()
        ctx.restore()

        // The two cut faces of the block that face the camera: soil, strata, and the water seen through its edge.
        function side(fixX, val) {
          var k, pts = [], wts = []
          for (k = 0; k <= G; k++) { var px = fixX ? val : k * C, py = fixX ? k * C : val, vi = fixX ? k * V + Math.round(val / C) : Math.round(val / C) * V + k; pts.push([px, py, Hh[vi]]); wts.push(Ww[vi] > Hh[vi] + 0.02 ? Ww[vi] : null) }
          var nx = fixX ? (val > 0 ? 1 : -1) : 0, ny = fixX ? 0 : (val > 0 ? 1 : -1)
          var lam = clamp(0.8 + 0.3 * (nx * LX + ny * LY), 0.6, 1.05)
          function band(top, bot, col, k2) {
            ctx.beginPath()
            for (k = 0; k <= G; k++) { var zt = Math.max(base, top(k)); if (k) ctx.lineTo(X(pts[k][0], pts[k][1]), Y(pts[k][0], pts[k][1], zt)); else ctx.moveTo(X(pts[k][0], pts[k][1]), Y(pts[k][0], pts[k][1], zt)) }
            for (k = G; k >= 0; k--) { var zb = Math.max(base, bot(k)); ctx.lineTo(X(pts[k][0], pts[k][1]), Y(pts[k][0], pts[k][1], zb)) }
            ctx.closePath(); ctx.fillStyle = tone(col, lam * k2); ctx.fill()
          }
          band(function (k) { return pts[k][2] }, function () { return base }, NAT.soil[1], 1)
          band(function (k) { return pts[k][2] - 4.5 - 1.2 * Math.sin(k * 0.21) }, function () { return base }, NAT.soil[2], 0.98)
          band(function (k) { return pts[k][2] - 9 - 1.6 * Math.sin(k * 0.13 + 2) }, function () { return base }, NAT.bedrock, 0.96)
          band(function (k) { return pts[k][2] }, function (k) { return pts[k][2] - 1.1 }, NAT.soil[0], 0.95)
          ctx.beginPath()
          var open = false
          for (k = 0; k <= G; k++) {
            if (wts[k] === null) { if (open) { for (var b3 = k - 1; b3 >= 0 && wts[b3] !== null; b3--) ctx.lineTo(X(pts[b3][0], pts[b3][1]), Y(pts[b3][0], pts[b3][1], pts[b3][2])); ctx.closePath(); open = false } continue }
            if (!open) { ctx.moveTo(X(pts[k][0], pts[k][1]), Y(pts[k][0], pts[k][1], wts[k])); open = true } else ctx.lineTo(X(pts[k][0], pts[k][1]), Y(pts[k][0], pts[k][1], wts[k]))
          }
          if (open) { for (var b4 = G; b4 >= 0 && wts[b4] !== null; b4--) ctx.lineTo(X(pts[b4][0], pts[b4][1]), Y(pts[b4][0], pts[b4][1], pts[b4][2])); ctx.closePath() }
          ctx.fillStyle = tone(NAT.mid, 0.9, 0.3); ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1
          if (fill < 1) { ctx.strokeStyle = inkA((1 - fill) * 0.5); ctx.lineWidth = 1.2; ctx.beginPath(); for (k = 0; k <= G; k++) { if (k) ctx.lineTo(X(pts[k][0], pts[k][1]), Y(pts[k][0], pts[k][1], pts[k][2])); else ctx.moveTo(X(pts[k][0], pts[k][1]), Y(pts[k][0], pts[k][1], pts[k][2])) } ctx.stroke() }
        }
        if (cp > 0.02) { side(true, iAsc ? S : 0); side(false, jAsc ? S : 0) }

        // Moving things take their place in the order for this frame only.
        var dyn = {}
        function put(ob) { var cc = cellOf(ob.y + (jAsc ? 1.5 : -1.5)) * G + cellOf(ob.x + (iAsc ? 1.5 : -1.5)); (dyn[cc] || (dyn[cc] = [])).push(ob) }
        for (n = 0; n < boats.length; n++) {
          var bo = boats[n]
          if (bo.loop) { var an = t * bo.speed + bo.phase; put({ t: 'boat', x: bo.x + Math.cos(an) * bo.loop, y: bo.y + Math.sin(an) * bo.loop * 0.7, heading: an + (bo.speed > 0 ? 1 : -1) * Math.PI / 2, len: bo.len, kind: bo.kind, col: bo.col, phase: bo.phase, moving: true }) } else put(bo)
        }
        for (n = 0; n < mists.length; n++) put(mists[n])
        var routes = o.routes || []
        for (n = 0; n < routes.length; n++) if (routes[n].rider && routes[n].route) { var rp = routes[n].route.at(routes[n].at === undefined ? routes[n].progress : routes[n].at); if (wetAt(rp.x, rp.y) && !rp.deck) put({ t: 'boat', x: rp.x, y: rp.y, heading: rp.angle, len: 4.2, kind: 0, col: rgbOf(routes[n].riderColor || '#FFD257'), phase: 1, moving: true }); else put({ t: 'car', x: rp.x, y: rp.y, z: rp.z, heading: rp.angle, color: rgbOf(routes[n].riderColor || '#FFD257'), kind: routes[n].rider }) }
        function progressOf(rb) { if (rb.kind !== 'route') return 1; for (var q = 0; q < routes.length; q++) if (routes[q].route && routes[q].route.rb === rb) return routes[q].progress === undefined ? 1 : routes[q].progress; return 0 }

        var vxs = sy * cp, vys = cy * cp, vzs = sp
        var PASS = lift > 0.001 ? [0, 1, 2, 3] : [-1], LIFTS = [0, 13, 27, 41]

        function quad(xs, ys, zs) { ctx.beginPath(); ctx.moveTo(X(xs[0], ys[0]), Y(xs[0], ys[0], zs[0])); for (var q = 1; q < xs.length; q++) ctx.lineTo(X(xs[q], ys[q]), Y(xs[q], ys[q], zs[q])); ctx.closePath() }

        // One unit of height, on the frame.
        var zpx = f.rise * cp * sc
        /* A wall's own light. The face turned to the left of the frame is the bright
           one, the face turned to the right stands in a cool shade: the convention of
           a model photographed on a table, and it holds all the way round. Lit by the
           land's fixed sun, both walls a camera could see were in shadow for half of
           the turn — the first towns were brown from most sides. */
        function wallLight(nx, ny) { return clamp(0.95 - 0.15 * (nx * cy - ny * sy) + 0.05 * (nx * LX + ny * LY), 0.74, 1.1) }
        function roofLight(nx, ny, nz) { return clamp(0.8 + 0.23 * nz - 0.13 * (nx * cy - ny * sy) + 0.06 * (nx * LX + ny * LY), 0.72, 1.14) }
        // A shade is cooler, not only darker: a yellow wall in shadow stays yellow.
        function lit(c, k) {
          if (k >= 0.92) return tone(c, k)
          var d = 0.92 - k
          return tone([c[0] * (1 - d * 0.3), c[1] * (1 - d * 0.08), c[2] * (1 + d * 0.55)], k + d * 0.3)
        }
        function sideOf(cx0, R, c) { var gr = ctx.createLinearGradient(cx0 - R, 0, cx0 + R, 0); gr.addColorStop(0, lit(c, 1.08)); gr.addColorStop(0.55, lit(c, 0.95)); gr.addColorStop(1, lit(c, 0.76)); return gr }
        // Where a storey set back on another one starts, while the one under it is still growing.
        function baseOf(b) { return b.on ? baseOf(b.on) + (b.on.h + (b.up || 0)) * growOf(b.on) : b.z1 }

        // The wall being drawn: its two feet on the frame, and its height in pixels per unit.
        var wx1 = 0, wx2 = 0, wy1 = 0, wy2 = 0, wgz = 0
        function R4(u0, u1, h0, h1) {
          var xa = wx1 + (wx2 - wx1) * u0, xb = wx1 + (wx2 - wx1) * u1, ya = wy1 + (wy2 - wy1) * u0, yb = wy1 + (wy2 - wy1) * u1
          ctx.moveTo(xa, ya - h0 * wgz); ctx.lineTo(xb, yb - h0 * wgz); ctx.lineTo(xb, yb - h1 * wgz); ctx.lineTo(xa, ya - h1 * wgz); ctx.closePath()
        }
        function HL(u0, u1, h) { ctx.moveTo(wx1 + (wx2 - wx1) * u0, wy1 + (wy2 - wy1) * u0 - h * wgz); ctx.lineTo(wx1 + (wx2 - wx1) * u1, wy1 + (wy2 - wy1) * u1 - h * wgz) }
        function VL(u, h0, h1) { var xx = wx1 + (wx2 - wx1) * u, yy = wy1 + (wy2 - wy1) * u; ctx.moveTo(xx, yy - h0 * wgz); ctx.lineTo(xx, yy - h1 * wgz) }

        // ── the small solids ──────────────────────────────────────────────────
        function prism(x, y, zb, w, d, h, rot, wc, tc) {
          var cr = Math.cos(rot), sr = Math.sin(rot), hw = w / 2, hd = d / 2, q, px = [], py = []
          var LL = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]], NN = [[0, -1], [1, 0], [0, 1], [-1, 0]]
          for (q = 0; q < 4; q++) { px.push(x + LL[q][0] * cr - LL[q][1] * sr); py.push(y + LL[q][0] * sr + LL[q][1] * cr) }
          for (q = 0; q < 4; q++) {
            var nx = NN[q][0] * cr - NN[q][1] * sr, ny = NN[q][0] * sr + NN[q][1] * cr, q2 = (q + 1) % 4
            if (nx * sy + ny * cy <= 0.02) continue
            ctx.beginPath(); ctx.moveTo(X(px[q], py[q]), Y(px[q], py[q], zb)); ctx.lineTo(X(px[q2], py[q2]), Y(px[q2], py[q2], zb)); ctx.lineTo(X(px[q2], py[q2]), Y(px[q2], py[q2], zb + h)); ctx.lineTo(X(px[q], py[q]), Y(px[q], py[q], zb + h)); ctx.closePath()
            ctx.fillStyle = lit(wc, wallLight(nx, ny)); ctx.fill()
          }
          ctx.beginPath(); for (q = 0; q < 4; q++) { if (q) ctx.lineTo(X(px[q], py[q]), Y(px[q], py[q], zb + h)); else ctx.moveTo(X(px[q], py[q]), Y(px[q], py[q], zb + h)) }
          ctx.closePath(); ctx.fillStyle = tone(tc, 1.03); ctx.fill()
        }
        // A cylinder, or a tower that narrows: what it is from any side.
        function drum(x, y, zb, r0, r1, h, col, topc) {
          var cx0 = X(x, y), yb = Y(x, y, zb), yt = Y(x, y, zb + h), R0 = r0 * sc, R1 = r1 * sc
          ctx.fillStyle = sideOf(cx0, R0, col); ctx.beginPath(); ctx.moveTo(cx0 + R1, yt); ctx.lineTo(cx0 + R0, yb); ctx.ellipse(cx0, yb, R0, R0 * sp, 0, 0, Math.PI); ctx.lineTo(cx0 - R1, yt); ctx.closePath(); ctx.fill()
          if (topc) { ctx.fillStyle = tone(topc, 1.03); ctx.beginPath(); ctx.ellipse(cx0, yt, R1, R1 * sp, 0, 0, 6.283); ctx.fill() }
        }
        function cone(x, y, zb, r, h, col) {
          var cx0 = X(x, y), yb = Y(x, y, zb), ya = Y(x, y, zb + h), R = r * sc
          ctx.fillStyle = sideOf(cx0, R, col)
          ctx.beginPath(); ctx.ellipse(cx0, yb, R, R * sp, 0, 0, 6.283); ctx.fill()
          ctx.beginPath(); ctx.moveTo(cx0 - R, yb); ctx.lineTo(cx0, ya); ctx.lineTo(cx0 + R, yb); ctx.closePath(); ctx.fill()
        }
        // Half a ball is a half circle over the ellipse it stands on, whatever the turn.
        function dome(x, y, zb, r, col) {
          var cx0 = X(x, y), yb = Y(x, y, zb), R = r * sc, ry = R * mix(sp, 1, f.rise)
          var gr = ctx.createRadialGradient(cx0 - R * 0.38, yb - ry * 0.55, R * 0.08, cx0, yb - ry * 0.2, R * 1.15)
          gr.addColorStop(0, tone(col, 1.26)); gr.addColorStop(1, tone(col, 0.8))
          ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx0, yb, R, ry, 0, Math.PI, 2 * Math.PI); ctx.ellipse(cx0, yb, R, R * sp, 0, 0, Math.PI); ctx.closePath(); ctx.fill()
        }
        function parasol(x, y, z, col, r, g) {
          var cx0 = X(x, y), y0 = Y(x, y, z), yr = Y(x, y, z + 1.45 * g), ya = Y(x, y, z + 2.05 * g), R = r * sc * g
          ctx.strokeStyle = 'rgba(70,56,46,0.9)'; ctx.lineWidth = Math.max(1, sc * 0.07); ctx.beginPath(); ctx.moveTo(cx0, y0); ctx.lineTo(cx0, yr); ctx.stroke()
          ctx.fillStyle = tone(col, 0.8); ctx.beginPath(); ctx.ellipse(cx0, yr, R, R * sp, 0, 0, 6.283); ctx.fill()
          ctx.fillStyle = tone(col, 1.04); ctx.beginPath(); ctx.moveTo(cx0 - R, yr); ctx.lineTo(cx0, ya); ctx.lineTo(cx0 + R, yr); ctx.ellipse(cx0, yr, R, R * sp, 0, 0, Math.PI); ctx.closePath(); ctx.fill()
          ctx.fillStyle = tone([252, 248, 240], 1); ctx.beginPath(); ctx.moveTo(cx0 - R * 0.36, yr + R * sp * 0.93); ctx.lineTo(cx0, ya); ctx.lineTo(cx0 + R * 0.36, yr + R * sp * 0.93); ctx.closePath(); ctx.fill()
        }
        // A flat sheet held up: a pergola, a stall's canopy, panels, a roof garden.
        function slab(it, zb, up) {
          var q, P = it.pts, z = zb + up
          if (it.posts) { ctx.strokeStyle = 'rgba(70,56,46,0.9)'; ctx.lineWidth = Math.max(1, sc * 0.08); ctx.beginPath(); for (q = 0; q < 4; q++) { ctx.moveTo(X(P[q][0], P[q][1]), Y(P[q][0], P[q][1], zb)); ctx.lineTo(X(P[q][0], P[q][1]), Y(P[q][0], P[q][1], z)) } ctx.stroke() }
          ctx.beginPath(); for (q = 0; q < 4; q++) { if (q) ctx.lineTo(X(P[q][0], P[q][1]), Y(P[q][0], P[q][1], z)); else ctx.moveTo(X(P[q][0], P[q][1]), Y(P[q][0], P[q][1], z)) }
          ctx.closePath(); ctx.fillStyle = tone(it.col, 1); ctx.fill()
          if (it.stripe || it.line) {
            ctx.beginPath()
            for (q = 1; q < 7; q += 2) {
              var u0 = q / 7, u1 = (q + (it.line ? 0.16 : 1)) / 7
              var ax = mix(P[0][0], P[1][0], u0), ay = mix(P[0][1], P[1][1], u0), bx = mix(P[0][0], P[1][0], u1), by = mix(P[0][1], P[1][1], u1), cx2 = mix(P[3][0], P[2][0], u1), cy2 = mix(P[3][1], P[2][1], u1), dx = mix(P[3][0], P[2][0], u0), dy = mix(P[3][1], P[2][1], u0)
              ctx.moveTo(X(ax, ay), Y(ax, ay, z)); ctx.lineTo(X(bx, by), Y(bx, by, z)); ctx.lineTo(X(cx2, cy2), Y(cx2, cy2, z)); ctx.lineTo(X(dx, dy), Y(dx, dy, z)); ctx.closePath()
            }
            ctx.fillStyle = tone(it.line || [252, 248, 240], 1); ctx.fill()
          }
        }
        function pennant(x, y, zb, h, col, sd) {
          var cx0 = X(x, y), y0 = Y(x, y, zb), y1 = Y(x, y, zb + h), fw = 1.6 * sc, fhh = 0.95 * sc, wv = Math.sin(t * 3.1 + sd * 9) * 0.14 * fhh
          ctx.strokeStyle = 'rgba(60,50,44,0.95)'; ctx.lineWidth = Math.max(1, sc * 0.07); ctx.beginPath(); ctx.moveTo(cx0, y0); ctx.lineTo(cx0, y1); ctx.stroke()
          ctx.fillStyle = tone(col, 1.05); ctx.beginPath(); ctx.moveTo(cx0, y1); ctx.quadraticCurveTo(cx0 + fw * 0.5, y1 + fhh * 0.2 + wv, cx0 + fw, y1 + fhh * 0.5 - wv); ctx.quadraticCurveTo(cx0 + fw * 0.5, y1 + fhh * 0.8 + wv, cx0, y1 + fhh); ctx.closePath(); ctx.fill()
        }

        function drawItems(b, g, top) {
          var its = b.items, q
          if (!its || !its.length || g < 0.85) return
          for (q = 0; q < its.length; q++) {
            var it = its[q], zb = top + (it.dz || 0) * g
            if (it.k === 'box') prism(it.x, it.y, zb, it.w, it.d, it.h * g, it.rot === undefined ? b.rot : it.rot, it.wall, it.top)
            else if (it.k === 'cyl') drum(it.x, it.y, zb, it.r, it.r, it.h, it.wall, it.top)
            else if (it.k === 'slab') slab(it, top, it.dz * g)
            else if (it.k === 'bush') { var bx = X(it.x, it.y), by = Y(it.x, it.y, top + 0.3), br = it.r * sc; ctx.fillStyle = tone(it.col, 0.86); ctx.beginPath(); ctx.arc(bx, by, br, 0, 6.283); ctx.fill(); ctx.fillStyle = tone(it.col, 1.1); ctx.beginPath(); ctx.arc(bx - br * 0.25, by - br * 0.25, br * 0.6, 0, 6.283); ctx.fill() }
            else if (it.k === 'parasol') parasol(it.x, it.y, top, it.col, it.r, 1)
            else if (it.k === 'flag') pennant(it.x, it.y, zb, it.h, it.col, b.seed)
            else if (it.k === 'dome') dome(it.x, it.y, zb, it.r, it.col)
          }
        }

        function drawBuilding(b) {
          var isCar = b.t === 'car', g = isCar ? 1 : growOf(b), k, q, z1 = baseOf(b), top = z1 + b.h * g, lw = Math.max(0.5, sc * 0.045)
          // Off the frame: nothing of it is painted.
          var pcx = X(b.x, b.y), pcy = Y(b.x, b.y, z1), pm = (Math.max(b.w, b.d) + b.h + (b.rh || 0) + 5) * sc
          if (pcx < -pm || pcx > W + pm || pcy < -pm || pcy > Hp + pm) return
          if (g <= 0.01) {
            if (b.on || !shown(b.x, b.y)) return
            ctx.beginPath(); for (k = 0; k < 4; k++) { if (k) ctx.lineTo(X(b.cx[k], b.cy[k]), Y(b.cx[k], b.cy[k], b.gz[k])); else ctx.moveTo(X(b.cx[k], b.cy[k]), Y(b.cx[k], b.cy[k], b.gz[k])) } ctx.closePath()
            ctx.fillStyle = tone(b.roof === 'flat' ? b.wall : b.roofc, 1); ctx.fill(); ctx.strokeStyle = inkA(Math.max(0.2, 1 - fill) * 0.8); ctx.lineWidth = lw * 1.4; ctx.stroke(); return
          }
          var edge = 'rgba(40,28,18,' + (0.3 * fill + 0.5 * (1 - fill)).toFixed(3) + ')'
          if (b.stilt) {
            ctx.save(); ctx.strokeStyle = tone(NAT.trunk, 0.8); ctx.lineWidth = Math.max(1, sc * 0.2)
            ctx.beginPath(); for (k = 0; k < 4; k++) { ctx.moveTo(X(b.cx[k], b.cy[k]), Y(b.cx[k], b.cy[k], b.gz[k])); ctx.lineTo(X(b.cx[k], b.cy[k]), Y(b.cx[k], b.cy[k], b.z1)) }
            ctx.moveTo(X((b.cx[0] + b.cx[1]) / 2, (b.cy[0] + b.cy[1]) / 2), Y((b.cx[0] + b.cx[1]) / 2, (b.cy[0] + b.cy[1]) / 2, (b.gz[0] + b.gz[1]) / 2)); ctx.lineTo(X((b.cx[0] + b.cx[1]) / 2, (b.cy[0] + b.cy[1]) / 2), Y((b.cx[0] + b.cx[1]) / 2, (b.cy[0] + b.cy[1]) / 2, b.z1))
            ctx.moveTo(X((b.cx[2] + b.cx[3]) / 2, (b.cy[2] + b.cy[3]) / 2), Y((b.cx[2] + b.cx[3]) / 2, (b.cy[2] + b.cy[3]) / 2, (b.gz[2] + b.gz[3]) / 2)); ctx.lineTo(X((b.cx[2] + b.cx[3]) / 2, (b.cy[2] + b.cy[3]) / 2), Y((b.cx[2] + b.cx[3]) / 2, (b.cy[2] + b.cy[3]) / 2, b.z1))
            ctx.stroke(); ctx.restore()
          }
          var zb = b.stilt || b.on || isCar ? z1 : b.z0
          var gh = b.base ? Math.min(b.h * 0.46, b.gh || 2.8) : 0, win = b.win || 'grid'
          var nf = Math.max(1, Math.round((b.h - gh) / (b.fh || 2.6))), fhh = (b.h - gh) / nf
          var warm = 'rgba(255,214,130,' + fill.toFixed(2) + ')'
          for (k = 0; k < 4; k++) {
            var facing = b.nx[k] * sy + b.ny[k] * cy
            if (facing <= 0.02) continue
            var k2 = (k + 1) % 4, lam = isCar ? clamp(0.8 + 0.3 * (b.nx[k] * LX + b.ny[k] * LY), 0.62, 1.1) : wallLight(b.nx[k], b.ny[k])
            var x1 = X(b.cx[k], b.cy[k]), x2 = X(b.cx[k2], b.cy[k2]), yb1 = Y(b.cx[k], b.cy[k], zb), yb2 = Y(b.cx[k2], b.cy[k2], zb), yt1 = Y(b.cx[k], b.cy[k], top), yt2 = Y(b.cx[k2], b.cy[k2], top)
            ctx.lineWidth = lw; ctx.strokeStyle = edge
            ctx.beginPath(); ctx.moveTo(x1, yb1); ctx.lineTo(x2, yb2); ctx.lineTo(x2, yt2); ctx.lineTo(x1, yt1); ctx.closePath()
            ctx.fillStyle = lit(b.wall, lam); ctx.fill(); ctx.stroke()
            if (g < 0.6) continue
            wx1 = x1; wx2 = x2; wy1 = Y(b.cx[k], b.cy[k], z1); wy2 = Y(b.cx[k2], b.cy[k2], z1); wgz = g * zpx
            var len = k % 2 === 0 ? b.w : b.d, nc = Math.max(1, Math.round(len / (b.cw || 1.55)))
            // Courses of a second stone, a ground floor in its own, battlements: paint, whatever the distance.
            if (b.stripe) { ctx.beginPath(); for (q = 0; q * 0.9 < b.h - 0.4; q += 2) R4(0, 1, q * 0.9, Math.min(b.h, q * 0.9 + 0.9)); ctx.fillStyle = lit(b.stripe, lam); ctx.fill() }
            if (gh && b.basec) { ctx.beginPath(); R4(0, 1, 0, gh); ctx.fillStyle = lit(b.basec, lam); ctx.fill() }
            if (b.crenel) { var nt = Math.max(2, Math.round(len / 1.1)); ctx.beginPath(); for (q = 0; q < nt; q++) R4((q + 0.12) / nt, (q + 0.62) / nt, b.h - 0.02, b.h + 0.55); ctx.fillStyle = lit(b.wall, lam); ctx.fill() }
            if (b.nowin) continue
            // An awning is a block of colour: it stays when the windows have become too small to draw.
            var nsh = Math.max(1, Math.round(len / 2.7))
            if (b.base === 'shop' && sc * gh > 2.2) { ctx.beginPath(); for (q = 0; q < nsh; q++) R4((q + 0.07) / nsh, (q + 0.93) / nsh, gh * 0.64, gh * 0.93); ctx.fillStyle = lit(b.awn || BRIGHT[0], Math.min(1.06, lam + 0.1)); ctx.fill() }
            var pxw = Math.hypot(x2 - x1, wy2 - wy1) / nc
            if (pxw < 2.6) continue
            // Seen from far a window is a grey that dirties its wall: it comes in as the wall comes close.
            ctx.globalAlpha = sstep(2.6, 5.5, pxw)
            var dark = lit(b.window || NAT.window, lam * 0.95), cc, fl, pass, any
            if (b.base === 'shop') {
              ctx.beginPath(); for (q = 0; q < nsh; q++) R4((q + 0.15) / nsh, (q + 0.85) / nsh, 0.12, gh * 0.6)
              ctx.fillStyle = night > 0.35 ? warm : lit([58, 74, 88], lam); ctx.fill()
              if (pxw > 6 && b.seed > 0.42) { ctx.beginPath(); for (q = 0; q < nsh; q++) for (cc = 0; cc < 3; cc++) R4((q + 0.07 + (cc * 2 + 1) * 0.86 / 7) / nsh, (q + 0.07 + (cc * 2 + 2) * 0.86 / 7) / nsh, gh * 0.64, gh * 0.93); ctx.fillStyle = lit([252, 248, 240], lam); ctx.fill() }
            } else if (b.base === 'arcade') {
              var na = Math.max(1, Math.round(len / 2.5))
              ctx.beginPath()
              for (q = 0; q < na; q++) {
                var ua = (q + 0.17) / na, ub = (q + 0.83) / na, um = (ua + ub) / 2
                ctx.moveTo(wx1 + (wx2 - wx1) * ua, wy1 + (wy2 - wy1) * ua); ctx.lineTo(wx1 + (wx2 - wx1) * ua, wy1 + (wy2 - wy1) * ua - gh * 0.5 * wgz)
                ctx.quadraticCurveTo(wx1 + (wx2 - wx1) * um, wy1 + (wy2 - wy1) * um - gh * 1.04 * wgz, wx1 + (wx2 - wx1) * ub, wy1 + (wy2 - wy1) * ub - gh * 0.5 * wgz)
                ctx.lineTo(wx1 + (wx2 - wx1) * ub, wy1 + (wy2 - wy1) * ub); ctx.closePath()
              }
              ctx.fillStyle = night > 0.35 ? warm : lit([78, 68, 72], lam); ctx.fill()
            } else if (b.base === 'gate') {
              var gw = Math.min(0.26, 1.05 / len)
              ctx.beginPath(); R4(0.5 - gw, 0.5 + gw, 0, gh * 0.8); ctx.fillStyle = lit(b.door || [110, 76, 54], lam); ctx.fill()
            } else if (b.base === 'lobby') {
              ctx.beginPath(); R4(0.05, 0.95, 0.15, gh * 0.82); ctx.fillStyle = night > 0.35 ? warm : dark; ctx.fill()
              if (b.accent) { ctx.beginPath(); R4(0.28, 0.72, gh * 0.84, gh); ctx.fillStyle = lit(b.accent, lam); ctx.fill() }
            } else if (b.base === 'door') {
              var dc = (k + Math.floor(b.seed * 7)) % nc
              ctx.beginPath(); for (cc = 0; cc < nc; cc++) if (cc !== dc) R4((cc + 0.3) / nc, (cc + 0.7) / nc, gh * 0.36, gh * 0.76)
              ctx.fillStyle = dark; ctx.fill()
              ctx.beginPath(); R4((dc + 0.3) / nc, (dc + 0.7) / nc, 0, gh * 0.76); ctx.fillStyle = lit(b.door || b.shut || [110, 76, 54], lam); ctx.fill()
            }
            if (win !== 'none') {
              var ncw = win === 'strip' ? 1 : win === 'few' ? Math.max(1, Math.round(nc * 0.55)) : nc
              var ua0 = win === 'strip' ? 0.04 : win === 'slit' ? 0.41 : win === 'tall' ? 0.31 : 0.28, ua1 = 1 - ua0
              var va0 = win === 'tall' ? 0.14 : win === 'strip' ? 0.3 : 0.25, va1 = win === 'tall' ? 0.78 : 0.74
              for (pass = 0; pass < 2; pass++) {
                ctx.beginPath(); any = false
                for (fl = 0; fl < nf; fl++) for (cc = 0; cc < ncw; cc++) {
                  var isLit = night > 0.05 && h2(cc + fl * 7.3, k + b.seed * 31, 5) < night * 0.72
                  if ((pass === 1) !== isLit) continue
                  any = true
                  R4((cc + ua0) / ncw, (cc + ua1) / ncw, gh + (fl + va0) * fhh, gh + (fl + va1) * fhh)
                }
                if (!any) continue
                ctx.fillStyle = pass ? warm : dark; ctx.fill()
              }
              if (win === 'strip' && pxw > 4.5) { ctx.beginPath(); for (cc = 1; cc < nc; cc++) VL(cc / nc, gh, b.h); ctx.strokeStyle = lit(b.wall, lam); ctx.lineWidth = Math.max(1, sc * 0.13); ctx.stroke() }
              if (b.shut && pxw > 6 && (win === 'grid' || win === 'tall' || win === 'few')) {
                ctx.beginPath()
                for (fl = 0; fl < nf; fl++) for (cc = 0; cc < ncw; cc++) { R4((cc + ua0 - 0.15) / ncw, (cc + ua0 - 0.02) / ncw, gh + (fl + va0) * fhh, gh + (fl + va1) * fhh); R4((cc + ua1 + 0.02) / ncw, (cc + ua1 + 0.15) / ncw, gh + (fl + va0) * fhh, gh + (fl + va1) * fhh) }
                ctx.fillStyle = lit(b.shut, lam); ctx.fill()
              }
              if (b.balc && pxw > 5) {
                ctx.beginPath(); for (fl = 0; fl < nf; fl++) if ((fl + Math.floor(b.seed * 5)) % 2 === 0) for (cc = 0; cc < ncw; cc++) HL((cc + ua0 - 0.14) / ncw, (cc + ua1 + 0.14) / ncw, gh + (fl + va0) * fhh - 0.04)
                ctx.strokeStyle = 'rgba(52,46,52,0.85)'; ctx.lineWidth = Math.max(1.2, sc * 0.15); ctx.stroke()
              }
            }
            if (b.timber && pxw > 3.6) {
              ctx.beginPath()
              for (cc = 0; cc <= nc; cc++) VL(cc / nc, gh, b.h)
              for (fl = 0; fl <= nf; fl++) HL(0, 1, gh + fl * fhh)
              ctx.strokeStyle = lit([98, 68, 48], lam); ctx.lineWidth = Math.max(1, sc * 0.11); ctx.stroke()
            }
            if (b.trim && pxw > 3.6) {
              ctx.strokeStyle = lit(b.trim, lam)
              ctx.beginPath(); HL(0, 1, b.h - 0.14); if (gh) HL(0, 1, gh); ctx.lineWidth = Math.max(1, sc * 0.18); ctx.stroke()
              if (b.bands && nf > 1) { ctx.beginPath(); for (fl = 1; fl < nf; fl++) HL(0, 1, gh + fl * fhh); ctx.lineWidth = Math.max(0.8, sc * 0.08); ctx.stroke() }
            }
            ctx.globalAlpha = 1
          }
          ctx.globalAlpha = 1; ctx.lineWidth = lw; ctx.strokeStyle = edge
          var fs = b.faces, ord = []
          for (k = 0; k < fs.length; k++) { var fc = fs[k]; if (fc.nx * vxs + fc.ny * vys + fc.nz * vzs > 0.01) ord.push(fc) }
          // Far faces first: a works' roof is not convex, and its teeth hide one another.
          if (ord.length > 2) ord.sort(function (p, q2) { return (p.mx * sy + p.my * cy) - (q2.mx * sy + q2.my * cy) })
          for (k = 0; k < ord.length; k++) {
            var fc2 = ord[k], lm = isCar ? clamp(0.84 + 0.34 * (fc2.nx * LX + fc2.ny * LY + fc2.nz * LZ - 0.45), 0.62, 1.16) : fc2.nz < 0.3 ? wallLight(fc2.nx, fc2.ny) : roofLight(fc2.nx, fc2.ny, fc2.nz)
            ctx.beginPath(); for (var p = 0; p < fc2.x.length; p++) { var zz = z1 + (b.h + fc2.b[p] * b.rh) * g; if (p) ctx.lineTo(X(fc2.x[p], fc2.y[p]), Y(fc2.x[p], fc2.y[p], zz)); else ctx.moveTo(X(fc2.x[p], fc2.y[p]), Y(fc2.x[p], fc2.y[p], zz)) }
            ctx.closePath()
            ctx.fillStyle = fc2.glass ? (night > 0.35 ? warm : tone(GLASS, 1)) : fc2.wall ? lit(b.roof === 'flat' && b.trim ? b.trim : b.wall, lm) : tone(b.roofc, fc2.cap && b.roof === 'mansard' ? lm * 1.13 : lm)
            ctx.fill(); ctx.stroke()
          }
          if (!isCar) drawItems(b, g, top)
        }

        // A lighthouse, a mill, a silo, a round tower.
        function drawRound(o) {
          var g = growOf(o), cx0 = X(o.x, o.y), y0 = Y(o.x, o.y, o.z), q
          var pm = (o.r + o.h + 8) * sc
          if (cx0 < -pm || cx0 > W + pm || y0 < -pm || y0 > Hp + pm) return
          if (g <= 0.01) {
            if (!shown(o.x, o.y)) return
            ctx.beginPath(); ctx.ellipse(cx0, y0, o.r * sc, o.r * sc * sp, 0, 0, 6.283); ctx.fillStyle = tone(o.roofc || o.wall, 1); ctx.fill(); ctx.strokeStyle = inkA(Math.max(0.2, 1 - fill) * 0.8); ctx.lineWidth = Math.max(0.7, sc * 0.06); ctx.stroke(); return
          }
          var h = o.h * g, zt = o.z + h, R0 = o.r * sc, R1 = o.r1 * sc, full = g > 0.9
          function sails() {
            var fx = Math.cos(o.sails), fy = Math.sin(o.sails), hx = o.x + fx * (o.r1 + 0.3), hy = o.y + fy * (o.r1 + 0.3), hz = o.z + h * 0.84, Ls = o.h * 0.82
            var hpx = X(hx, hy), hpy = Y(hx, hy, hz)
            // A point of a sail: so far along it, so far off its spar, turned by the sail's own angle in the plane the mill faces.
            function SP(al, of, ca, sa) { var a2 = al * ca - of * sa, u2 = al * sa + of * ca, wx = hx - fy * a2, wy = hy + fx * a2; return [X(wx, wy), Y(wx, wy, hz + u2)] }
            for (var s = 0; s < 4; s++) {
              var an = t * 0.9 + s * Math.PI / 2 + o.seed * 6, ca = Math.cos(an), sa = Math.sin(an)
              var e = SP(Ls, 0, ca, sa), a = SP(Ls * 0.24, 0, ca, sa), b2 = e, c2 = SP(Ls, 0.62, ca, sa), d2 = SP(Ls * 0.24, 0.62, ca, sa)
              ctx.fillStyle = tone([246, 238, 220], 0.98); ctx.globalAlpha = 0.92; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]); ctx.lineTo(c2[0], c2[1]); ctx.lineTo(d2[0], d2[1]); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1
              ctx.strokeStyle = tone([96, 70, 52], 1); ctx.lineWidth = Math.max(1.2, sc * 0.11); ctx.beginPath(); ctx.moveTo(hpx, hpy); ctx.lineTo(e[0], e[1]); ctx.stroke()
            }
          }
          var sailsFront = o.sails !== undefined && Math.cos(o.sails) * sy + Math.sin(o.sails) * cy > 0
          if (o.sails !== undefined && full && !sailsFront) sails()
          drum(o.x, o.y, o.z, o.r, o.r1, h, o.wall, o.cap ? null : (o.roofc || o.wall))
          if (o.bands && full) for (q = 0; q < 2; q++) {
            var a0 = q ? 0.6 : 0.16, a1 = a0 + 0.2, Ra = mix(R0, R1, a0), Rb = mix(R0, R1, a1), ya = Y(o.x, o.y, o.z + h * a0), yb = Y(o.x, o.y, o.z + h * a1)
            ctx.fillStyle = sideOf(cx0, R0, o.bands); ctx.beginPath(); ctx.ellipse(cx0, ya, Ra, Ra * sp, 0, 0, Math.PI); ctx.lineTo(cx0 - Rb, yb); ctx.ellipse(cx0, yb, Rb, Rb * sp, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill()
          }
          if (full && sc > 5) {
            ctx.fillStyle = lit(NAT.window, 0.95)
            for (q = 0; q < (o.wins || 0); q++) { var wyy = Y(o.x, o.y, o.z + h * (q + 0.8) / ((o.wins || 1) + 0.8)), wxx = cx0 + (q % 2 ? 0.3 : -0.28) * R0; ctx.fillRect(wxx - Math.max(1, sc * 0.16), wyy - zpx * 0.45, Math.max(2, sc * 0.32), zpx * 0.9) }
            if (o.door) { ctx.fillStyle = lit(o.door, 0.98); ctx.fillRect(cx0 - R0 * 0.3 - sc * 0.3, y0 + R0 * sp * 0.94 - zpx * 1.4, sc * 0.6, zpx * 1.4) }
          }
          if (o.lantern) {
            // A gallery, the lamp behind its glass, a cap; at night a beam that sweeps the bay.
            if (night > 0.3 && full) {
              var ba = t * 1.1 + o.seed * 6, bx = Math.cos(ba), by = Math.sin(ba), lz = zt + 0.9, Lb = 30
              var ex = o.x + bx * Lb, ey = o.y + by * Lb, gr = ctx.createLinearGradient(cx0, Y(o.x, o.y, lz), X(ex, ey), Y(ex, ey, lz))
              gr.addColorStop(0, 'rgba(255,236,170,' + (0.6 * night).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,236,170,0)')
              ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(cx0, Y(o.x, o.y, lz)); ctx.lineTo(X(ex - by * 4, ey + bx * 4), Y(ex - by * 4, ey + bx * 4, lz)); ctx.lineTo(X(ex + by * 4, ey - bx * 4), Y(ex + by * 4, ey - bx * 4, lz)); ctx.closePath(); ctx.fill(); ctx.restore()
            }
            drum(o.x, o.y, zt, o.r1 + 0.4, o.r1 + 0.4, 0.22 * g, [78, 82, 94], [98, 102, 114])
            drum(o.x, o.y, zt + 0.22 * g, o.r1 * 0.72, o.r1 * 0.72, 1.15 * g, night > 0.3 ? [255, 226, 150] : [196, 224, 234], null)
            cone(o.x, o.y, zt + 1.37 * g, o.r1 * 0.72 + 0.28, (o.capH || 1.1) * g, o.roofc)
          } else if (o.cap === 'cone') cone(o.x, o.y, zt, o.r1 + (o.capR === undefined ? 0.35 : o.capR), (o.capH || 1.5) * g, o.roofc)
          else if (o.cap === 'dome') dome(o.x, o.y, zt, o.r1, o.roofc)
          if (o.sails !== undefined && full && sailsFront) sails()
          if (o.flag && full) pennant(o.x, o.y, o.z + (o.top - o.z) * g, 2.4, o.flag, o.seed)
        }

        // A parasol, a stall, a fountain, a pool, a court.
        function drawProp(p) {
          var g = growOf(p), q, cx0 = X(p.x, p.y), y0 = Y(p.x, p.y, p.z)
          if (g < 0.5 || cx0 < -80 || cx0 > W + 80 || y0 < -80 || y0 > Hp + 80) return
          if (p.k === 'parasol') parasol(p.x, p.y, p.z, p.col, p.r, g)
          else if (p.k === 'stall') { prism(p.x, p.y, p.z, 1.9, 1.2, 0.95 * g, p.rot || 0, [226, 214, 194], [236, 226, 208]); slab(p, p.z, 1.6 * g) }
          else if (p.k === 'fountain') {
            drum(p.x, p.y, p.z, p.r, p.r, 0.4 * g, [222, 214, 198], [228, 220, 204])
            var fy = Y(p.x, p.y, p.z + 0.4 * g), R = p.r * sc, jt = Y(p.x, p.y, p.z + 2.6 * g)
            ctx.fillStyle = tone([120, 200, 214], 1); ctx.beginPath(); ctx.ellipse(cx0, fy, R * 0.8, R * 0.8 * sp, 0, 0, 6.283); ctx.fill()
            ctx.strokeStyle = 'rgba(255,255,255,' + (0.9 * fill).toFixed(2) + ')'; ctx.lineWidth = Math.max(1.2, sc * 0.13); ctx.beginPath(); ctx.moveTo(cx0, fy); ctx.lineTo(cx0, jt)
            for (q = 0; q < 6; q++) { var a = q * 1.047 + t * 0.3; ctx.moveTo(cx0, jt); ctx.quadraticCurveTo(cx0 + Math.cos(a) * R * 0.45, jt - R * 0.05, cx0 + Math.cos(a) * R * 0.66, fy + Math.sin(a) * R * 0.66 * sp) }
            ctx.stroke()
          } else if (p.k === 'pool' || p.k === 'court') {
            ctx.beginPath(); for (q = 0; q < 4; q++) { if (q) ctx.lineTo(X(p.px[q], p.py[q]), Y(p.px[q], p.py[q], p.z)); else ctx.moveTo(X(p.px[q], p.py[q]), Y(p.px[q], p.py[q], p.z)) } ctx.closePath()
            if (p.k === 'pool') { ctx.fillStyle = tone([96, 204, 218], 1 + 0.05 * Math.sin(t * 2 + p.seed * 9)); ctx.fill(); ctx.strokeStyle = tone([248, 242, 228], 1); ctx.lineWidth = Math.max(1.5, sc * 0.32); ctx.stroke() }
            else {
              ctx.fillStyle = tone(p.col, 1); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,' + (0.9 * fill).toFixed(2) + ')'; ctx.lineWidth = Math.max(1, sc * 0.09); ctx.stroke()
              var mx0 = (p.px[0] + p.px[1]) / 2, my0 = (p.py[0] + p.py[1]) / 2, mx1 = (p.px[3] + p.px[2]) / 2, my1 = (p.py[3] + p.py[2]) / 2, nx0 = (p.px[0] + p.px[3]) / 2, ny0 = (p.py[0] + p.py[3]) / 2, nx1 = (p.px[1] + p.px[2]) / 2, ny1 = (p.py[1] + p.py[2]) / 2
              ctx.beginPath(); ctx.moveTo(X(mx0, my0), Y(mx0, my0, p.z)); ctx.lineTo(X(mx1, my1), Y(mx1, my1, p.z)); ctx.moveTo(X(nx0, ny0), Y(nx0, ny0, p.z)); ctx.lineTo(X(nx1, ny1), Y(nx1, ny1, p.z)); ctx.stroke()
            }
          }
        }

        function drawTree(tr) {
          var g = growOf(tr)
          if (g <= 0.01) { if (fill < 0.95 && shown(tr.x, tr.y)) { ctx.beginPath(); ctx.arc(X(tr.x, tr.y), Y(tr.x, tr.y, tr.z), Math.max(1, tr.r * sc * 0.5), 0, 6.283); ctx.strokeStyle = inkA((1 - fill) * 0.22); ctx.lineWidth = 1; ctx.stroke() } return }
          var sway = Math.sin(t * 1.3 + tr.seed * 40) * 0.07 * tr.r
          var bx = X(tr.x, tr.y), by = Y(tr.x, tr.y, tr.z), r = tr.r * sc * g, hpx = tr.ht * g * cp * sc
          var tx = bx + sway * sc, ty = by - hpx
          if (tr.kind === 0) {
            var col = tr.col || leafs[tr.c % leafs.length]
            ctx.strokeStyle = tone(NAT.trunk, 0.9); ctx.lineWidth = Math.max(1, r * 0.2); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty + r * 0.2); ctx.stroke()
            var a0 = tr.seed * 6.283
            ctx.fillStyle = tone(col, 0.74); ctx.beginPath()
            ctx.arc(tx + Math.cos(a0) * r * 0.42, ty + Math.sin(a0) * r * 0.2 + r * 0.14, r * 0.74, 0, 6.283); ctx.arc(tx - Math.cos(a0) * r * 0.42, ty - Math.sin(a0) * r * 0.2 + r * 0.14, r * 0.7, 0, 6.283); ctx.fill()
            ctx.fillStyle = tone(col, 0.98); ctx.beginPath()
            ctx.arc(tx - r * 0.1, ty - r * 0.12, r * 0.8, 0, 6.283); ctx.fill()
            ctx.beginPath(); ctx.arc(tx + Math.cos(a0 + 2) * r * 0.5, ty + r * 0.02, r * 0.5, 0, 6.283); ctx.fill()
            ctx.fillStyle = tone(col, 1.16); ctx.beginPath()
            ctx.arc(tx - r * 0.3, ty - r * 0.36, r * 0.44, 0, 6.283); ctx.fill()
            ctx.beginPath(); ctx.arc(tx + r * 0.22, ty - r * 0.3, r * 0.26, 0, 6.283); ctx.fill()
          } else if (tr.kind === 1) {
            var pc = NAT.pine[tr.c % NAT.pine.length]
            ctx.fillStyle = tone(pc, 0.86); ctx.beginPath()
            for (var q = 0; q < 3; q++) { var yb = mix(by - hpx * 0.12, ty + hpx * 0.34, q / 2.4), hw = r * (1 - q * 0.24), yt = yb - hpx * 0.46; ctx.moveTo(bx - hw, yb); ctx.lineTo(bx + hw, yb); ctx.lineTo(tx, yt); ctx.closePath() }
            ctx.fill()
            ctx.fillStyle = tone(pc, 1.12); ctx.beginPath()
            for (q = 0; q < 3; q++) { var yb2 = mix(by - hpx * 0.12, ty + hpx * 0.34, q / 2.4), hw2 = r * (1 - q * 0.24), yt2 = yb2 - hpx * 0.46; ctx.moveTo(bx - hw2, yb2); ctx.lineTo(bx - hw2 * 0.1, yb2); ctx.lineTo(tx, yt2); ctx.closePath() }
            ctx.fill()
          } else {
            var cc2 = NAT.pine[tr.c % NAT.pine.length]
            ctx.fillStyle = tone(cc2, 0.9); ctx.beginPath(); ctx.ellipse(tx, by - hpx * 0.52, r, Math.max(r, hpx * 0.52), 0, 0, 6.283); ctx.fill()
            ctx.fillStyle = tone(cc2, 1.18); ctx.beginPath(); ctx.ellipse(tx - r * 0.3, by - hpx * 0.56, r * 0.5, Math.max(r * 0.6, hpx * 0.4), 0, 0, 6.283); ctx.fill()
          }
        }

        function drawRock(k) {
          var bx = X(k.x, k.y), by = Y(k.x, k.y, k.z), r = k.r * sc * mix(0.4, 1, grow)
          ctx.fillStyle = tone(NAT.rockDark, 0.92); ctx.beginPath(); ctx.ellipse(bx, by - r * 0.2, r, r * 0.62, 0, 0, 6.283); ctx.fill()
          ctx.fillStyle = tone(NAT.rock, 1.06); ctx.beginPath(); ctx.ellipse(bx - r * 0.18, by - r * 0.42, r * 0.66, r * 0.4, 0, 0, 6.283); ctx.fill()
        }

        function drawBoat(b) {
          var wz = waterZ(b.x, b.y); if (wz < -1e8) wz = 0
          var z = wz + 0.1 + Math.sin(t * 2 + b.phase) * 0.07, ch = Math.cos(b.heading), sh = Math.sin(b.heading), L = b.len
          var hull = [[-0.5, -0.2], [0.22, -0.22], [0.52, 0], [0.22, 0.22], [-0.5, 0.2]], q
          function ring(zz, sx2) { ctx.beginPath(); for (q = 0; q < hull.length; q++) { var lx = hull[q][0] * L, ly = hull[q][1] * L * sx2, wx = b.x + lx * ch - ly * sh, wy = b.y + lx * sh + ly * ch; if (q) ctx.lineTo(X(wx, wy), Y(wx, wy, zz)); else ctx.moveTo(X(wx, wy), Y(wx, wy, zz)) } ctx.closePath() }
          if (b.moving) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * fill).toFixed(2) + ')'; ctx.lineWidth = Math.max(1, sc * 0.12); ctx.beginPath(); for (q = -1; q <= 1; q += 2) { var wx0 = b.x - ch * L * 0.5 - sh * q * 0.2 * L, wy0 = b.y - sh * L * 0.5 + ch * q * 0.2 * L, wx1 = b.x - ch * L * 1.7 - sh * q * 0.75 * L, wy1 = b.y - sh * L * 1.7 + ch * q * 0.75 * L; ctx.moveTo(X(wx0, wy0), Y(wx0, wy0, wz + 0.05)); ctx.lineTo(X(wx1, wy1), Y(wx1, wy1, wz + 0.05)) } ctx.stroke() }
          ring(z, 1); ctx.fillStyle = tone([58, 66, 84], 1); ctx.fill()
          ring(z + 0.45, 1); ctx.fillStyle = tone(b.col, 1); ctx.fill(); ctx.strokeStyle = 'rgba(40,28,18,0.4)'; ctx.lineWidth = Math.max(0.5, sc * 0.04); ctx.stroke()
          ring(z + 0.47, 0.62); ctx.fillStyle = tone([250, 244, 230], 1); ctx.fill()
          if (b.kind === 1) {
            var mx = X(b.x, b.y), my = Y(b.x, b.y, z + 0.45), mt = Y(b.x, b.y, z + 0.45 + L * 1.15)
            var ex = b.x - ch * L * 0.46, ey = b.y - sh * L * 0.46
            ctx.fillStyle = tone([252, 250, 244], 1); ctx.beginPath(); ctx.moveTo(mx, mt); ctx.lineTo(mx, my - sc * 0.25 * cp); ctx.lineTo(X(ex, ey), Y(ex, ey, z + 0.8)); ctx.closePath(); ctx.fill()
            ctx.strokeStyle = tone([70, 54, 40], 1); ctx.lineWidth = Math.max(1, sc * 0.07); ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, mt); ctx.stroke()
          }
        }

        function drawMist(m) {
          for (var q = 0; q < 5; q++) {
            var ph = (t * 0.32 + q * 0.2 + m.n * 0.37) % 1, ang = q * 2.4 + m.n
            var x = m.x + Math.cos(ang) * (1.2 + ph * 2.4), y = m.y + Math.sin(ang) * (0.8 + ph * 1.6)
            var mxp = X(x, y), myp = Y(x, y, m.z + ph * 3.4), mr = (1.3 + ph * 2.8) * sc, mg = ctx.createRadialGradient(mxp, myp, 0, mxp, myp, mr)
            mg.addColorStop(0, 'rgba(255,255,255,' + (0.5 * (1 - ph) * fill * grow).toFixed(3) + ')'); mg.addColorStop(1, 'rgba(255,255,255,0)')
            ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mxp, myp, mr, 0, 6.283); ctx.fill()
          }
        }

        function drawLamp(l) {
          if (night < 0.05 || grow < 0.9) return
          var x = X(l.x, l.y), y = Y(l.x, l.y, l.z + 1.5), r = 3.6 * sc
          var gr = ctx.createRadialGradient(x, y, 0, x, y, r)
          gr.addColorStop(0, 'rgba(255,214,140,' + (0.6 * night).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,214,140,0)')
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.restore()
        }

        function drawCar(k) {
          var ch = Math.cos(k.heading), sh = Math.sin(k.heading), L = 3.4, Wd = 1.7, b = { t: 'car', x: k.x, y: k.y, w: L, d: Wd, h: 1.7, rh: 0, rot: k.heading, roof: 'flat', wall: k.color, roofc: [250, 246, 236], z1: k.z + 0.35, z0: k.z + 0.35, cx: [], cy: [], nx: [], ny: [], gz: [], seed: 0.3, window: [50, 62, 80] }
          var Lc = [[-L / 2, -Wd / 2], [L / 2, -Wd / 2], [L / 2, Wd / 2], [-L / 2, Wd / 2]], Nn = [[0, -1], [1, 0], [0, 1], [-1, 0]]
          for (var q = 0; q < 4; q++) { b.cx.push(k.x + Lc[q][0] * ch - Lc[q][1] * sh); b.cy.push(k.y + Lc[q][0] * sh + Lc[q][1] * ch); b.gz.push(k.z); b.nx.push(Nn[q][0] * ch - Nn[q][1] * sh); b.ny.push(Nn[q][0] * sh + Nn[q][1] * ch) }
          b.faces = [{ x: b.cx, y: b.cy, b: [0, 0, 0, 0], nx: 0, ny: 0, nz: 1 }]
          drawBuilding(b)
        }

        function drawRibbon(sg) {
          var rb = sg.rb, pr = progressOf(rb), isRoute = rb.kind === 'route'
          // A way nobody listed, or one that has not set out, leaves nothing on the ground — not even its first step.
          if (sg.s > pr || (isRoute && pr <= 0)) return
          if (isRoute && grow < 0.02) return
          if (isRoute && sg.bridge) {
            if (sg.i % 3) return
            var fx0 = (sg.xs[0] + sg.xs[1]) / 2, fy0 = (sg.ys[0] + sg.ys[1]) / 2, fx1 = (sg.xs[2] + sg.xs[3]) / 2, fy1 = (sg.ys[2] + sg.ys[3]) / 2
            ctx.strokeStyle = tone(rb.color || ACC, 1, 1); ctx.lineWidth = Math.max(2, rb.width * sc * 0.2); ctx.beginPath(); ctx.moveTo(X(fx0, fy0), Y(fx0, fy0, sg.zs[0])); ctx.lineTo(X(fx1, fy1), Y(fx1, fy1, sg.zs[2])); ctx.stroke(); return
          }
          quad(sg.xs, sg.ys, sg.zs)
          var col = isRoute ? (rb.color || ACC) : rb.kind === 'pier' ? NAT.wood : rb.kind === 'path' ? [214, 200, 170] : sg.bridge ? [200, 190, 172] : NAT.road
          var cs = tone(col, 1, isRoute ? 1 : undefined)
          ctx.fillStyle = cs; ctx.fill(); ctx.strokeStyle = cs; ctx.lineWidth = 1; ctx.stroke()
          if (fill < 1 && !isRoute) { ctx.strokeStyle = inkA((1 - fill) * 0.45); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(sg.xs[0], sg.ys[0]), Y(sg.xs[0], sg.ys[0], sg.zs[0])); ctx.lineTo(X(sg.xs[3], sg.ys[3]), Y(sg.xs[3], sg.ys[3], sg.zs[3])); ctx.moveTo(X(sg.xs[1], sg.ys[1]), Y(sg.xs[1], sg.ys[1], sg.zs[1])); ctx.lineTo(X(sg.xs[2], sg.ys[2]), Y(sg.xs[2], sg.ys[2], sg.zs[2])); ctx.stroke() }
          /* A way runs ON a street, and a street is painted cell by cell: the next
             cell's stretch of street came after this cell's stretch of the way, and
             the band was cut by the road it followed at every step. So a street
             that lies under a way paints that way again, inside its own outline
             and nowhere else — what the street may cover at that moment, the way
             on it may too. */
          if (!isRoute && sg.ways && grow >= 0.02) {
            var shown = false, wq
            for (wq = 0; wq < sg.ways.length; wq++) { var wp = progressOf(sg.ways[wq].rb); if (wp > 0 && sg.ways[wq].s <= wp) { shown = true; break } }
            if (shown) {
              var px = [], py = [], mxs = 0, mys = 0
              for (wq = 0; wq < 4; wq++) { px.push(X(sg.xs[wq], sg.ys[wq])); py.push(Y(sg.xs[wq], sg.ys[wq], sg.zs[wq])); mxs += px[wq] / 4; mys += py[wq] / 4 }
              ctx.save(); ctx.beginPath()
              // Two pixels wider than the street: its own outline is under the way too.
              for (wq = 0; wq < 4; wq++) { var ex = px[wq] - mxs, ey = py[wq] - mys, el = Math.hypot(ex, ey) || 1; if (wq) ctx.lineTo(px[wq] + ex / el * 2, py[wq] + ey / el * 2); else ctx.moveTo(px[wq] + ex / el * 2, py[wq] + ey / el * 2) }
              ctx.closePath(); ctx.clip()
              for (wq = 0; wq < sg.ways.length; wq++) drawRibbon(sg.ways[wq])
              ctx.restore()
            }
          }
          if (isRoute && sg.i % 3 === 0) { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1, rb.width * sc * 0.14); ctx.beginPath(); var mx0 = (sg.xs[0] + sg.xs[1]) / 2, my0 = (sg.ys[0] + sg.ys[1]) / 2, mx1 = (sg.xs[2] + sg.xs[3]) / 2, my1 = (sg.ys[2] + sg.ys[3]) / 2; ctx.moveTo(X(mx0, my0), Y(mx0, my0, (sg.zs[0] + sg.zs[1]) / 2)); ctx.lineTo(X(mx1, my1), Y(mx1, my1, (sg.zs[2] + sg.zs[3]) / 2)); ctx.stroke() }
        }

        function drawObj(ob, pass) {
          var tp = ob.t
          if (pass >= 0) { var want = tp === 'r' || tp === 'l' || tp === 'k' ? 0 : tp === 'boat' || tp === 'm' ? 1 : tp === 't' ? 3 : 2; if (want !== pass) return }
          if (tp === 'b') { if (!ob.off && !(ob.on && ob.on.off)) drawBuilding(ob) } else if (tp === 'c') { if (!ob.off) drawRound(ob) } else if (tp === 'p') { if (!ob.off) drawProp(ob) } else if (tp === 't') { if (!ob.off) drawTree(ob) } else if (tp === 'r') drawRibbon(ob); else if (tp === 'k') drawRock(ob)
          else if (tp === 'boat') drawBoat(ob); else if (tp === 'm') drawMist(ob); else if (tp === 'l') drawLamp(ob); else if (tp === 'car') drawCar(ob)
        }

        for (var pi = 0; pi < PASS.length; pi++) {
          var pass = PASS[pi]
          f.zo = pass > 0 ? LIFTS[pass] * lift : 0
          for (var aa = 0; aa < G; aa++) {
            i = iAsc ? aa : G - 1 - aa
            for (var bb = 0; bb < G; bb++) {
              j = jAsc ? bb : G - 1 - bb
              c = j * G + i; a = j * V + i
              if (pass <= 0) {
                var x = (i + 0.5) * C, y = (j + 0.5) * C
                var cloud = 1 - 0.17 * sstep(0.5, 0.7, fbm((x + t * 3.2) / 40, (y + t * 1.3) / 40, 77, 2))
                var k = (1 - SHD[c] * grow) * cloud
                var r = BR[c] * k, g = BG[c] * k, b = BB[c] * k
                if (night > 0) { r = mix(r, r * 0.4 + 14, night); g = mix(g, g * 0.45 + 22, night); b = mix(b, b * 0.62 + 50, night) }
                if (fill < 1) { r = mix(paper[0], r, fill); g = mix(paper[1], g, fill); b = mix(paper[2], b, fill) }
                var cs = 'rgb(' + (r > 255 ? 255 : r | 0) + ',' + (g > 255 ? 255 : g | 0) + ',' + (b > 255 ? 255 : b | 0) + ')'
                ctx.beginPath(); ctx.moveTo(SX[a], SY[a]); ctx.lineTo(SX[a + 1], SY[a + 1]); ctx.lineTo(SX[a + V + 1], SY[a + V + 1]); ctx.lineTo(SX[a + V], SY[a + V]); ctx.closePath()
                ctx.fillStyle = cs; ctx.fill(); ctx.strokeStyle = cs; ctx.lineWidth = 1; ctx.stroke()
                var ln = LINES[c]
                if (ln && fill > 0.3) { ctx.strokeStyle = 'rgba(90,78,62,' + (0.3 * fill).toFixed(3) + ')'; ctx.lineWidth = Math.max(0.6, sc * 0.05); ctx.beginPath(); for (n = 0; n < ln.length; n += 5) { ctx.moveTo(X(ln[n], ln[n + 1]), Y(ln[n], ln[n + 1], ln[n + 4])); ctx.lineTo(X(ln[n + 2], ln[n + 3]), Y(ln[n + 2], ln[n + 3], ln[n + 4])) } ctx.stroke() }
              }
              if (WET[c] && (pass < 0 || pass === 1)) {
                var lv = Math.max(Ww[a], Ww[a + 1], Ww[a + V + 1], Ww[a + V])
                var q00 = Ww[a] > -1e8 ? Ww[a] : lv, q10 = Ww[a + 1] > -1e8 ? Ww[a + 1] : lv, q11 = Ww[a + V + 1] > -1e8 ? Ww[a + V + 1] : lv, q01 = Ww[a + V] > -1e8 ? Ww[a + V] : lv
                var d00 = q00 - Hh[a], d10 = q10 - Hh[a + 1], d11 = q11 - Hh[a + V + 1], d01 = q01 - Hh[a + V]
                var whole = d00 > 0 && d10 > 0 && d11 > 0 && d01 > 0
                var z00 = Math.max(q00, Hh[a]), z10 = Math.max(q10, Hh[a + 1]), z11 = Math.max(q11, Hh[a + V + 1]), z01 = Math.max(q01, Hh[a + V])
                var x0 = i * C, y0 = j * C, x1 = x0 + C, y1 = y0 + C
                var p0x = X(x0, y0), p0y = Y(x0, y0, z00), p1x = X(x1, y0), p1y = Y(x1, y0, z10), p2x = X(x1, y1), p2y = Y(x1, y1, z11), p3x = X(x0, y1), p3y = Y(x0, y1, z01)
                var shim = 1 + 0.07 * Math.sin(t * 1.7 + i * 0.9 + j * 0.7), fl2 = FALL[c], wr = WR[c], wg = WG[c], wb = WB[c]
                if (fl2) { wr = mix(wr, 232, 0.6); wg = mix(wg, 248, 0.6); wb = mix(wb, 250, 0.6) }
                else if (WA[c] < 0.9) { var fo = 0.22 + 0.2 * Math.sin(t * 2.1 + (i + j) * 0.8); wr = mix(wr, 244, fo); wg = mix(wg, 252, fo); wb = mix(wb, 251, fo) }
                ctx.beginPath()
                if (whole || fl2) { ctx.moveTo(p0x, p0y); ctx.lineTo(p1x, p1y); ctx.lineTo(p2x, p2y); ctx.lineTo(p3x, p3y) }
                else {
                  var qx = [p0x, p1x, p2x, p3x], qy = [p0y, p1y, p2y, p3y], qd = [d00, d10, d11, d01], first = true
                  for (n = 0; n < 4; n++) {
                    var n2x = (n + 1) % 4
                    if (qd[n] > 0) { if (first) { ctx.moveTo(qx[n], qy[n]); first = false } else ctx.lineTo(qx[n], qy[n]) }
                    if ((qd[n] > 0) !== (qd[n2x] > 0)) { var ff2 = qd[n] / (qd[n] - qd[n2x]), cxp = mix(qx[n], qx[n2x], ff2), cyp = mix(qy[n], qy[n2x], ff2); if (first) { ctx.moveTo(cxp, cyp); first = false } else ctx.lineTo(cxp, cyp) }
                  }
                }
                ctx.closePath()
                var wcs = tone([wr, wg, wb], shim, 0.34)
                ctx.globalAlpha = fl2 ? 1 : mix(1, WA[c], fill); ctx.fillStyle = wcs; ctx.fill(); if (WA[c] > 0.95 || fl2) { ctx.strokeStyle = wcs; ctx.lineWidth = 1; ctx.stroke() }
                ctx.globalAlpha = 1
                if (fl2 && fill > 0.4) {
                  var ax0, ay0, ax1, ay1, bx0b, by0b, bx1, by1
                  if (fl2 === 1) { ax0 = p0x; ay0 = p0y; ax1 = p3x; ay1 = p3y; bx0b = p1x; by0b = p1y; bx1 = p2x; by1 = p2y }
                  else if (fl2 === 2) { ax0 = p1x; ay0 = p1y; ax1 = p2x; ay1 = p2y; bx0b = p0x; by0b = p0y; bx1 = p3x; by1 = p3y }
                  else if (fl2 === 3) { ax0 = p0x; ay0 = p0y; ax1 = p1x; ay1 = p1y; bx0b = p3x; by0b = p3y; bx1 = p2x; by1 = p2y }
                  else { ax0 = p3x; ay0 = p3y; ax1 = p2x; ay1 = p2y; bx0b = p0x; by0b = p0y; bx1 = p1x; by1 = p1y }
                  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,' + (0.9 * fill).toFixed(2) + ')'
                  for (n = 0; n < 4; n++) { var u = 0.12 + n * 0.25 + (h2(i + n, j, 6) - 0.5) * 0.12, hs = h2(i * 3 + n, j * 5, 2); ctx.lineWidth = Math.max(1.2, sc * (0.16 + hs * 0.2)); ctx.setLineDash([sc * (1.2 + hs * 2.2), sc * (0.5 + hs * 1.1)]); ctx.lineDashOffset = -(t * (11 + hs * 9) + hs * 30) * sc * 0.3; ctx.beginPath(); ctx.moveTo(mix(ax0, ax1, u), mix(ay0, ay1, u)); ctx.lineTo(mix(bx0b, bx1, u), mix(by0b, by1, u)); ctx.stroke() }
                  ctx.restore()
                } else if (!fl2 && fill > 0.6 && h2(i, j, 9) > 0.84) {
                  var gl = Math.max(0, Math.sin(t * 2.2 + h2(i, j, 3) * 20)); gl = gl * gl * gl
                  if (gl > 0.05) { var mx = (p0x + p2x) / 2, my = (p0y + p2y) / 2; ctx.strokeStyle = 'rgba(255,255,255,' + (0.75 * gl * (1 - night * 0.5)).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, sc * 0.1); ctx.beginPath(); ctx.moveTo(mx - sc * 0.5, my); ctx.lineTo(mx + sc * 0.5, my); ctx.stroke() }
                }
              }
              var list = bk[c]
              if (list) for (n = 0; n < list.length; n++) drawObj(list[n], pass)
              var dl = dyn[c]
              if (dl) for (n = 0; n < dl.length; n++) drawObj(dl[n], pass)
            }
          }
        }
        f.zo = 0

        // The map: contour lines over the paper, growing out from one point.
        if (fill < 0.97) {
          for (var hv = 0; hv < 2; hv++) {
          ctx.strokeStyle = inkA((1 - fill) * (hv ? 0.7 : 0.42)); ctx.lineWidth = Math.max(0.8, sc * (hv ? 0.13 : 0.07)); ctx.beginPath()
          for (n = 0; n < CONT.length; n += 5) { if ((Math.round(CONT[n + 4] / 3) % 4 === 0) !== !!hv) continue; if (!shown(CONT[n], CONT[n + 1])) continue; ctx.moveTo(X(CONT[n], CONT[n + 1]), Y(CONT[n], CONT[n + 1], CONT[n + 4])); ctx.lineTo(X(CONT[n + 2], CONT[n + 3]), Y(CONT[n + 2], CONT[n + 3], CONT[n + 4])) }
          ctx.stroke()
          }
          ctx.strokeStyle = inkA((1 - fill) * 0.8); ctx.lineWidth = Math.max(1.2, sc * 0.09); ctx.beginPath()
          for (n = 0; n <= G; n++) { var e0 = n; if (n) ctx.lineTo(SX[e0], SY[e0]); else ctx.moveTo(SX[e0], SY[e0]) }
          for (n = 0; n <= G; n++) ctx.lineTo(SX[n * V + G], SY[n * V + G])
          for (n = G; n >= 0; n--) ctx.lineTo(SX[G * V + n], SY[G * V + n])
          for (n = G; n >= 0; n--) ctx.lineTo(SX[n * V], SY[n * V])
          ctx.stroke()
        }
        ctx.restore()
        return f
      }

      /** Where a place is on the frame: an id, or [u, v] (0…1 across the block), with an optional height above it. */
      function point(W, Hp, o, target, up) {
        var f = frame(W, Hp, o), x, y, z
        if (typeof target === 'string' && marks[target]) { x = marks[target].x; y = marks[target].y; z = marks[target].z }
        else if (target && target.x !== undefined && target.length === undefined) { x = target.x; y = target.y; z = target.z === undefined ? hAt(x, y) : target.z }
        else { x = target[0] * S; y = target[1] * S; z = target[2] === undefined ? hAt(x, y) : target[2] }
        var p = [f.X(x, y), f.Y(x, y, z + (up || 0) / (f.rise || 1))]
        p.x = p[0]; p.y = p[1]
        return p
      }

      /* ── a way finds its own road ──────────────────────────────────────────
         The verdict on the first ways (2026-12-16): "les trajets doivent se faire
         via les routes et les chemins autant que possible plutôt que de traverser
         les bâtiments". A way went straight from stop to stop and whatever stood
         on it made room: across a town it was a band razed through the blocks.
         Asking a model to put its stops on the streets is no guarantee — it
         cannot see them — so the way is ROUTED here. Each leg is the cheapest
         walk over a fine grid where a street, a path, a bridge or a square costs
         one, open ground more, a slope more still, open water a ferry's price,
         and a wall forty times a street: taken only when nothing else leads
         there. */
      var NR = 168, QR = S / NR, WAY = null, ways = {}
      // What a step costs by what it is taken on: open ground, a road, a square, water, a wall, the foot of a wall.
      var STEP = [3.4, 1, 1.35, 13, 42, 7]
      function wayCell(v) { return clamp(Math.floor(v / QR), 0, NR - 1) }
      function wayGrid() {
        if (WAY) return WAY
        var kind = new Uint8Array(NR * NR), side = new Float32Array(NR * NR), high = new Float32Array(NR * NR), deck = new Float32Array(NR * NR)
        var i, j, n, c, x, y
        for (j = 0; j < NR; j++) for (i = 0; i < NR; i++) {
          x = (i + 0.5) * QR; y = (j + 0.5) * QR; c = j * NR + i; deck[c] = -1e9
          if (wetAt(x, y)) { kind[c] = 3; high[c] = waterZ(x, y) } else { high[c] = hAt(x, y); if (paved[cellOf(y) * G + cellOf(x)]) kind[c] = 2 }
        }
        // Every cell within r of a segment (or of a point).
        function near(ax, ay, bx, by, r, fn) {
          var i0 = wayCell(Math.min(ax, bx) - r), i1 = wayCell(Math.max(ax, bx) + r), j0 = wayCell(Math.min(ay, by) - r), j1 = wayCell(Math.max(ay, by) + r), dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy
          for (var jj = j0; jj <= j1; jj++) for (var ii = i0; ii <= i1; ii++) {
            var px = (ii + 0.5) * QR, py = (jj + 0.5) * QR, f = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0
            var d = Math.hypot(px - ax - dx * f, py - ay - dy * f)
            if (d <= r) fn(jj * NR + ii, px, py, d)
          }
        }
        ribs.forEach(function (rb) {
          if (rb.kind === 'route' || !rb.line) return
          var over = rb.kind === 'pier' || rb.bridge, lift = rb.kind === 'pier' ? 0.8 : rb.bridge ? 1.5 : 0.5, r = Math.max(rb.width / 2, QR * 1.05)
          for (var k = 0; k < rb.line.length - 1; k++) {
            var a = rb.line[k], b = rb.line[k + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, wet = wetAt(mx, my)
            // What lay() does not lay is no road: a street ends at the water unless it is a bridge.
            if ((wet && !over && rb.kind !== 'path') || mx < 0.8 || my < 0.8 || mx > S - 0.8 || my > S - 0.8) continue
            near(a[0], a[1], b[0], b[1], r, function (cc, px, py, d) {
              // Dearer towards its edge: a way keeps to the middle of a street, not along the house fronts.
              var off = 0.8 * d / r
              if (kind[cc] !== 1 || off < side[cc]) side[cc] = off
              kind[cc] = 1
              if (wet || over) deck[cc] = Math.max(deck[cc], Math.max(hAt(px, py), waterZ(px, py) + lift))
            })
          }
        })
        for (n = 0; n < objs.length; n++) (function (ob) {
          if (ob.off || ob.on) return
          if (ob.t === 'b') {
            var cr = Math.cos(ob.rot), sr = Math.sin(ob.rot), hw = ob.w / 2, hd = ob.d / 2
            near(ob.x, ob.y, ob.x, ob.y, Math.hypot(hw, hd) + 1.1, function (cc, px, py) {
              var lx = Math.abs((px - ob.x) * cr + (py - ob.y) * sr), ly = Math.abs(-(px - ob.x) * sr + (py - ob.y) * cr)
              // Its footprint is a wall whatever lies there; off the streets the wall is a little wider than the house — a walk between cell centres clipped a villa's corner, and the villa made room.
              if (lx <= hw + 0.05 && ly <= hd + 0.05) { kind[cc] = 4; side[cc] = 0 }
              // A street that brushes a house keeps its far side for the way.
              else if (kind[cc] !== 0 && kind[cc] !== 5) { if (lx <= hw + 0.45 && ly <= hd + 0.45) side[cc] = Math.max(side[cc], 0.9) }
              else if (lx <= hw + 0.45 && ly <= hd + 0.45) kind[cc] = 4
              else if (lx <= hw + 1.05 && ly <= hd + 1.05) kind[cc] = 5
            })
          } else if (ob.t === 'c') {
            near(ob.x, ob.y, ob.x, ob.y, ob.r + 1.05, function (cc, px, py, d) { if (d <= ob.r + 0.05) { kind[cc] = 4; side[cc] = 0 } else if (kind[cc] === 0 || kind[cc] === 5) kind[cc] = d <= ob.r + 0.45 ? 4 : 5 })
          } else if (ob.t === 'p') {
            // A pool, a court and a fountain are walked round; a parasol or a stall only costs a step aside.
            var flat = ob.k === 'pool' || ob.k === 'court' || ob.k === 'fountain'
            near(ob.x, ob.y, ob.x, ob.y, flat ? (ob.x1 - ob.x0) * 0.42 : 0.9, function (cc) { if (flat) { kind[cc] = 4; side[cc] = 0 } else if (kind[cc] !== 4) side[cc] = Math.max(side[cc], 1.2) })
          }
        })(objs[n])
        WAY = { kind: kind, side: side, high: high, deck: deck }
        return WAY
      }
      function deckAt(x, y) { return WAY ? WAY.deck[wayCell(y) * NR + wayCell(x)] : -1e9 }

      // The cheapest walk from one cell to another: [x, y, what it has cost so far] at every cell it steps on.
      function walk(from, to) {
        var g = wayGrid(), kind = g.kind, side = g.side, high = g.high, N = NR * NR
        var cost = new Float32Array(N), prev = new Int32Array(N), shut = new Uint8Array(N), heap = [], hk = [], n
        var tx = to % NR, ty = (to - tx) / NR
        for (n = 0; n < N; n++) { cost[n] = 1e30; prev[n] = -1 }
        function push(c, f) { var i = heap.length; heap.push(c); hk.push(f); while (i > 0) { var p = (i - 1) >> 1; if (hk[p] <= f) break; heap[i] = heap[p]; hk[i] = hk[p]; i = p } heap[i] = c; hk[i] = f }
        function pop() {
          var top = heap[0], c = heap.pop(), f = hk.pop(), len = heap.length, i = 0
          if (len) { for (;;) { var l = i * 2 + 1; if (l >= len) break; if (l + 1 < len && hk[l + 1] < hk[l]) l++; if (hk[l] >= f) break; heap[i] = heap[l]; hk[i] = hk[l]; i = l } heap[i] = c; hk[i] = f }
          return top
        }
        cost[from] = 0; push(from, 0)
        while (heap.length) {
          var c = pop()
          if (shut[c]) continue
          shut[c] = 1
          if (c === to) break
          var ci = c % NR, cj = (c - ci) / NR
          for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
            if (!di && !dj) continue
            var ni = ci + di, nj = cj + dj
            if (ni < 0 || nj < 0 || ni >= NR || nj >= NR) continue
            var d = nj * NR + ni
            if (shut[d]) continue
            // A slope counts off the roads only: a path up a hillside was laid by hand, and a way across open ground must wind as one would. Water has its slope too — with none, the cheapest way up a mountain was up its torrent.
            var len2 = (di && dj ? 1.4142 : 1) * QR, kd = kind[d], slope = kd === 0 || kd === 5 || kd === 3 ? (high[d] - high[c]) / len2 : 0
            var nc = cost[c] + len2 * ((STEP[kind[c]] + STEP[kd]) / 2 + side[d]) * (1 + slope * slope * 4)
            if (nc < cost[d]) { cost[d] = nc; prev[d] = c; push(d, nc + Math.hypot(ni - tx, nj - ty) * QR) }
          }
        }
        var out = []
        for (n = to; n >= 0; n = prev[n]) { out.push([(n % NR + 0.5) * QR, (Math.floor(n / NR) + 0.5) * QR, cost[n]]); if (n === from) break }
        return out.reverse()
      }
      // What the straight line from p to q would cost, walked over the same grid.
      function straight(p, q) {
        var g = wayGrid(), L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(L / (QR * 0.6))), st = L / n, sum = 0, last = -1, lh = 0, lo = false
        for (var s = 0; s <= n; s++) {
          var x = mix(p[0], q[0], s / n), y = mix(p[1], q[1], s / n), c = wayCell(y) * NR + wayCell(x), kd = g.kind[c], off = kd === 0 || kd === 5 || kd === 3, hh = kd === 3 ? waterZ(x, y) : off ? hAt(x, y) : 0
          if (last >= 0) { var slope = off && lo ? (hh - lh) / st : 0; sum += st * ((STEP[g.kind[last]] + STEP[kd]) / 2 + g.side[c]) * (1 + slope * slope * 4) }
          last = c; lh = hh; lo = off
        }
        return sum
      }
      // A walk on a grid is a staircase: every stretch a straight line does as cheaply becomes that line. A street stays a street — the line across its corner costs a wall.
      function pull(cells) {
        var out = [cells[0]], i = 0, last = cells.length - 1
        while (i < last) {
          var best = i + 1
          for (var j = Math.min(last, i + 56); j > i + 1; j--) if (straight(cells[i], cells[j]) <= (cells[j][2] - cells[i][2]) * 1.03 + 0.05) { best = j; break }
          out.push(cells[best]); i = best
        }
        return out
      }
      // Evenly stepped, its corners cut twice: a way turns as a road does, and a straight street stays straight.
      function rounded(pts) {
        var even = [pts[0]], k, q
        for (k = 0; k < pts.length - 1; k++) { var L = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]), n = Math.max(1, Math.round(L / 1.1)); for (q = 1; q <= n; q++) even.push([mix(pts[k][0], pts[k + 1][0], q / n), mix(pts[k][1], pts[k + 1][1], q / n)]) }
        for (var pass = 0; pass < 2; pass++) {
          var cut = [even[0]]
          for (k = 0; k < even.length - 1; k++) { var a = even[k], b = even[k + 1]; cut.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]) }
          cut.push(even[even.length - 1]); even = cut
        }
        // Back to the step it was laid at: four times the quads draw nothing more.
        return even.filter(function (p, n2) { return n2 % 4 === 0 || n2 === even.length - 1 })
      }
      /* Where a stop stands: a place named by its building is reached at its door,
         a point given in a courtyard at the street beside it, a point in a river on
         the bridge across it. A stop left inside its walls sent the way through
         them. */
      function foot(p) {
        var g = wayGrid(), ci = wayCell(p[0]), cj = wayCell(p[1]), k = g.kind[cj * NR + ci]
        if (k === 1 || k === 2) return p
        var wet = k === 3, wall = k === 4, reach = Math.ceil((wall ? 10 : wet ? 9 : 8) / QR), road = -1, rd = 1e9, open = -1, od = 1e9
        for (var j = Math.max(0, cj - reach); j <= Math.min(NR - 1, cj + reach); j++) for (var i = Math.max(0, ci - reach); i <= Math.min(NR - 1, ci + reach); i++) {
          var c = j * NR + i, kc = g.kind[c], d = Math.hypot(i - ci, j - cj)
          if (d > reach) continue
          // From the water only a bridge is a place to stand; from anywhere else, a street or a square.
          if (kc === 1 || kc === 2) { if ((!wet || (g.deck[c] > -1e8 && wetAt((i + 0.5) * QR, (j + 0.5) * QR))) && d < rd) { rd = d; road = c } }
          else if (kc === 0 && d < od) { od = d; open = c }
        }
        var to = road >= 0 ? road : wall ? open : -1
        return to < 0 ? p : [(to % NR + 0.5) * QR, (Math.floor(to / NR) + 0.5) * QR]
      }

      /** A way across the block, laid on its ground and led along its streets and paths: the road a diagram's steps stand on. */
      function route(pts, o) {
        o = o || {}
        // A place nobody built is no stop: read as a point, an unknown name sent the way to the corner of the block.
        var asked = (pts && pts.length ? pts : []).filter(function (p) { return typeof p === 'string' ? !!marks[p] : p && p.length >= 2 })
        // With no places given, the place's own way. Two places are a way too, now that it finds its road between them: a straight bar from a lake to a summit, up the waterfall, is what it was before.
        var own = asked.length < 2
        var w = (own ? R.way : asked).map(function (p) { return typeof p === 'string' ? [marks[p].x, marks[p].y] : own ? [p[0], p[1]] : [clamp(Number(p[0]) || 0, 0.03, 0.97) * S, clamp(Number(p[1]) || 0, 0.03, 0.97) * S] })
        // A way is a street, not a square: asked for six units wide, it came back as a red band that took a third of the town with it.
        var width = clamp(Number(o.width) || 2.6, 1.6, 3.4), color = o.color && /^#[0-9a-f]{6}$/i.test(o.color) ? rgbOf(o.color) : null
        // Asked for twice, it is the same way: made inside render, a way was laid again on every frame.
        var key = w.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1) }).join('|') + '/' + width + '/' + (color || '')
        if (ways[key]) return ways[key]
        wayGrid()
        w = w.map(foot)
        var path = [], reached = [0], k
        for (k = 0; k < w.length - 1; k++) {
          var ca = wayCell(w[k][1]) * NR + wayCell(w[k][0]), cb = wayCell(w[k + 1][1]) * NR + wayCell(w[k + 1][0])
          if (ca !== cb) {
            var leg = pull(walk(ca, cb))
            // From stop to stop, not from the middle of one cell to the middle of another.
            leg[0] = w[k]; leg[leg.length - 1] = w[k + 1]
            for (var q = path.length ? 1 : 0; q < leg.length; q++) path.push([leg[q][0], leg[q][1]])
          }
          reached.push(Math.max(0, path.length - 1))
        }
        // Stops that are all one spot make no way: the place's own, then.
        if (path.length < 2) { if (own) path = [w[0], [w[0][0] + 2, w[0][1] + 2]]; else return route(null, o) }
        // How far along each stop is, measured before the corners are cut.
        var run = [0]
        for (k = 1; k < path.length; k++) run.push(run[k - 1] + Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]))
        var rb = { pts: rounded(path), width: width, kind: 'route', color: color }
        ribs.push(rb); lay(rb, ribs.length - 1)
        for (k = laid; k < segs.length; k++) {
          statics.push(segs[k])
          // The streets this stretch of the way lies on: each paints the way back over itself (drawRibbon).
          for (var u = 0; u < laid; u++) { var sv = segs[u]; if (sv.rb.kind !== 'route' && sv.x0 < segs[k].x1 && sv.x1 > segs[k].x0 && sv.y0 < segs[k].y1 && sv.y1 > segs[k].y0) (sv.ways || (sv.ways = [])).push(segs[k]) }
        }
        laid = segs.length; buckets = {}
        var line = rb.line
        // Nothing stands ON a way. Along a street that is a tree or a parasol; a house goes only when the way had no road round it, and a landmark never.
        for (k = 0; k < objs.length; k++) {
          var ob2 = objs[k], hit = false, q2, q3
          if (ob2.off || ob2.keep || ob2.on || (ob2.t !== 't' && ob2.t !== 'b' && ob2.t !== 'c' && ob2.t !== 'p')) continue
          if (ob2.t === 'b') {
            var cr2 = Math.cos(ob2.rot), sr2 = Math.sin(ob2.rot)
            // Its footprint, not a circle round it: a way down a street took the houses of both sides with it.
            for (q2 = 0; q2 < line.length - 1 && !hit; q2++) for (q3 = 0; q3 < 4; q3++) {
              var lx = mix(line[q2][0], line[q2 + 1][0], q3 / 4) - ob2.x, ly = mix(line[q2][1], line[q2 + 1][1], q3 / 4) - ob2.y
              if (Math.abs(lx * cr2 + ly * sr2) < ob2.w / 2 && Math.abs(-lx * sr2 + ly * cr2) < ob2.d / 2) { hit = true; break }
            }
          } else {
            var flat2 = ob2.t === 'p' && (ob2.k === 'pool' || ob2.k === 'court' || ob2.k === 'fountain')
            var reach = ob2.t === 't' ? rb.width * 0.5 + ob2.r * 0.8 : ob2.t === 'c' ? ob2.r + 0.2 : flat2 ? (ob2.x1 - ob2.x0) * 0.42 : rb.width * 0.5 + 1.1
            for (q2 = 0; q2 < line.length; q2++) if (Math.hypot(ob2.x - line[q2][0], ob2.y - line[q2][1]) < reach) { hit = true; break }
          }
          if (hit) ob2.off = true
        }
        /** The place k of the way along (0…1): { x, y, z, u, v, angle }. */
        function at(kk) {
          var want = clamp(kk, 0, 1), n = 0
          while (n < line.length - 2 && line[n + 1][2] < want) n++
          var a = line[n], b = line[n + 1], f = b[2] > a[2] ? (want - a[2]) / (b[2] - a[2]) : 0
          var x = mix(a[0], b[0], f), y = mix(a[1], b[1], f), dk = deckAt(x, y)
          return { x: x, y: y, z: Math.max(hAt(x, y), waterZ(x, y) + 0.5, dk), deck: dk > -1e8, u: x / S, v: y / S, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) }
        }
        // Where each stop falls along it: the nearest point of the way round the share it was reached at — a way that comes back down the street it went up passes the same place twice.
        var ks = w.map(function (p, n) {
          if (!n) return 0
          if (n === w.length - 1) return 1
          var share = run[reached[n]] / (run[run.length - 1] || 1), best = 1e9, bk = share
          for (var m = 0; m < line.length; m++) { if (Math.abs(line[m][2] - share) > 0.07) continue; var d = Math.hypot(line[m][0] - p[0], line[m][1] - p[1]); if (d < best) { best = d; bk = line[m][2] } }
          return bk
        })
        for (k = 1; k < ks.length; k++) if (ks[k] < ks[k - 1]) ks[k] = ks[k - 1]
        /** n shares spread evenly along it, both ends included: where n stops stand. */
        function even(n) { var out = [], m = Math.max(2, Math.round(n) || 2); for (var q4 = 0; q4 < m; q4++) out.push(q4 / (m - 1)); return out }
        ways[key] = { rb: rb, at: at, even: even, stops: ks, length: rb.length }
        return ways[key]
      }

      /**
       * A flat label for a place: a dot on it, a leader, a tag. 'progress' 0…1 brings it in.
       */
      function label(ctx, W, Hp, o, target, text, opt) {
        opt = opt || {}
        var k = opt.progress === undefined ? 1 : clamp(opt.progress, 0, 1)
        if (k <= 0) return
        var p = point(W, Hp, o, target, opt.up || 0), sz = opt.size || 30, left = opt.side === 'left'
        var ink = opt.ink || colors.ink || '#1B1A17', paper = opt.paper || colors.ground || '#F3EEE4', accent = opt.color || colors.accent || '#F0603A'
        var e = M.ease.outCubic(k), lx = (left ? -1 : 1) * sz * (opt.reach === undefined ? 2.2 : opt.reach) * e, ly = -sz * (opt.rise === undefined ? 2.4 : opt.rise) * e
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineCap = 'round'
        ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2, sz * 0.09); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + lx, p.y + ly); ctx.stroke()
        ctx.fillStyle = paper; ctx.beginPath(); ctx.arc(p.x, p.y, sz * 0.3, 0, 6.283); ctx.fill()
        ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(p.x, p.y, sz * 0.19, 0, 6.283); ctx.fill()
        var a2 = clamp(k * 2 - 0.8, 0, 1)
        if (a2 > 0) {
          ctx.globalAlpha = a2
          ctx.font = '700 ' + sz + 'px system-ui, "Segoe UI", Inter, Helvetica, Arial, sans-serif'; ctx.textBaseline = 'middle'
          var tw = ctx.measureText(text).width, num = opt.number === undefined ? 0 : sz * 1.25, padX = sz * 0.55, hgt = sz * 1.7, wdt = tw + padX * 2 + num
          var bx = left ? p.x + lx - wdt : p.x + lx, by = p.y + ly - hgt / 2, rr = hgt / 2
          ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = sz * 0.5; ctx.shadowOffsetY = sz * 0.14
          ctx.fillStyle = paper; ctx.beginPath(); ctx.moveTo(bx + rr, by); ctx.arcTo(bx + wdt, by, bx + wdt, by + hgt, rr); ctx.arcTo(bx + wdt, by + hgt, bx, by + hgt, rr); ctx.arcTo(bx, by + hgt, bx, by, rr); ctx.arcTo(bx, by, bx + wdt, by, rr); ctx.closePath(); ctx.fill()
          ctx.shadowColor = 'transparent'
          if (num) { ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(bx + rr, by + rr, rr * 0.78, 0, 6.283); ctx.fill(); ctx.fillStyle = paper; ctx.textAlign = 'center'; ctx.font = '800 ' + Math.round(sz * 0.82) + 'px system-ui, "Segoe UI", Inter, Helvetica, Arial, sans-serif'; ctx.fillText(String(opt.number), bx + rr, by + rr + 1); ctx.font = '700 ' + sz + 'px system-ui, "Segoe UI", Inter, Helvetica, Arial, sans-serif' }
          ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.fillText(text, bx + padX + num * 0.86, by + hgt / 2 + 1)
        }
        ctx.restore()
      }

      function spot(v) { return typeof v === 'string' && marks[v] ? [marks[v].x / S, marks[v].y / S] : v && v.length >= 2 ? [v[0], v[1]] : [0.5, 0.5] }
      /** The view between two views: k 0…1, the turn taken the short way round. */
      function between(a, b, k) {
        var out = {}, key
        for (key in a) out[key] = a[key]
        if (a.at !== undefined && b.at === undefined) out.at = spot(a.at)
        for (key in b) {
          var x = a[key], y = b[key]
          if (typeof x === 'number' && typeof y === 'number') { if (key === 'yaw') { var d = ((y - x) % 360 + 540) % 360 - 180; out[key] = x + d * k } else out[key] = mix(x, y, k) }
          else if (key === 'at') { var pa = spot(x), pb = spot(y); out[key] = [mix(pa[0], pb[0], k), mix(pa[1], pb[1], k)] }
          else out[key] = k < 0.5 ? (x === undefined ? y : x) : y
        }
        return out
      }

      return { draw: draw, point: point, label: label, route: route, between: between, places: places, place: PLACES[spec.place] ? spec.place : 'falls', lifts: [0, 13, 27, 41], _objs: objs, _height: hAt, _wet: wetAt }
    }

    diorama.places = Object.keys(PLACES)
    diorama.landmarks = LANDMARKS
    M.diorama = diorama
    })()

  win.Mocky = M
})(window)
