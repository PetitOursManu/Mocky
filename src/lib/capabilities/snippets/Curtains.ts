import type { CapabilityComponent } from '../types'

/**
 * `<AnimatedCurtain on={…} variant="…">` — a view that CHANGES behind a curtain.
 *
 * WHAT IT IS FOR
 *
 * A tab, a step of a wizard, a page of a one-page app: the content of an area is
 * replaced by other content. A cross-fade there reads as two layouts smeared
 * into each other for half a second; a curtain reads as a cut. The old view is
 * covered, the content is swapped while nothing of it can be seen, and the new
 * one is uncovered — which is also why the swap may change the area's height
 * without anything visibly jumping.
 *
 * ONE ENGINE, TWO HOSTS
 *
 * The curtain is drawn by `mockyCtEngine`, a plain function that is inlined into
 * the pack with `.toString()` AND imported by the demo player
 * (`components/DemoPlayer.tsx`), which plays the same curtain over the swap of
 * one prototype screen for the next (`<FlowLink transition>`). Two copies of the
 * geometry would be two looks for one name. So the function is self-contained —
 * every helper inside it, no module constant, no backtick — because a reference
 * to anything outside it would be a name the minifier renamed, undefined in the
 * frame.
 *
 * WHY WEB ANIMATIONS AND NOT A FRAME LOOP
 *
 * Every piece is one `element.animate()` with its own delay: the compositor runs
 * the transforms and opacities, a busy main thread (the new view rendering under
 * the curtain) does not stutter them, and an interruption is `reverse()` — the
 * reveal plays backwards from wherever it is to "covered", which no hand-written
 * reversal of a staggered timeline gets right. Two variants animate a
 * `clip-path` instead of a transform, deliberately: an iris as a scaled circle
 * is a layer twice the diagonal of the area (36 MB for a full-HD box opened
 * from a corner), and a curved wipe has no transform at all. Both clip ONE
 * solid layer the size of the area.
 *
 * THE STILL CONTRACT
 *
 * Decided at mount, like every pack: "Sans animation", a hidden document,
 * reduced motion or a capture frame and the area simply shows what it is given,
 * at once — a tab still changes on click, instantly. A server render is the
 * children inside the wrapper: the curtain exists only while it moves.
 */

/* ---------------------------------------------------------------- the engine */

/** A keyframe pair, its place in its half of the transition (0–1) and its easing. */
export interface CurtainKeyframes {
  a: Record<string, string>
  b: Record<string, string>
  at: number
  len: number
  e: string
}

/** One piece of a curtain: its box in the area, its transform-origin, how it covers and how it uncovers. */
export interface CurtainPiece {
  l: number
  t: number
  w: number
  h: number
  /** transform-origin while covering… */
  o?: string
  /** …and while uncovering, when it is not the same edge. */
  vo?: string
  c: CurtainKeyframes
  v: CurtainKeyframes
}

export interface CurtainPlayOptions {
  variant?: string
  direction?: string
  /** Seconds for the whole transition, cover and reveal. */
  duration?: number
  color?: string
  /**
   * Where an iris opens from, in pixels of the host; null → the centre. A
   * function is asked again at each half with the host's size then: the demo
   * player's next screen may be another device, and a point kept in the old
   * screen's pixels reopened the iris from nowhere in particular.
   */
  origin?: number[] | ((w: number, h: number) => number[] | null) | null
  onCovered?: () => void
  onDone?: () => void
}

export interface CurtainController {
  state: () => string
  reveal: (delayMs?: number) => void
  again: () => void
  /** Still covering: go back the way it came and end, the view under it unchanged. */
  retract: () => void
  cancel: () => void
}

export interface CurtainEngine {
  variants: string[]
  directions: string[]
  variantOf: (v: unknown) => string
  dirOf: (variant: string, d: unknown) => string
  msOf: (variant: string, seconds: unknown) => number
  colorOf: (c: unknown) => string
  pieces: (variant: string, dir: string, W: number, H: number, origin: number[] | null, salt: number) => CurtainPiece[]
  play: (host: HTMLElement, o: CurtainPlayOptions) => CurtainController
}

export function mockyCtEngine(): CurtainEngine {
  var VARIANTS = ['wipe', 'clip-wipe', 'stagger-wipe', 'blinds', 'shutter', 'doors', 'iris', 'iris-click', 'pixels', 'fade']
  var DIRECTIONS = ['right', 'left', 'up', 'down']
  /* The way each one travels when nothing is said: the motion.dev originals. */
  var DIR: Record<string, string> = {
    wipe: 'right', 'clip-wipe': 'right', 'stagger-wipe': 'up', blinds: 'down', shutter: 'down',
    doors: 'right', iris: 'right', 'iris-click': 'right', pixels: 'down', fade: 'right',
  }
  /* Whole transitions, cover + reveal. A pixel dissolve and a staggered wipe
     spend a third of their time in their stagger, so they get more of it. */
  var MS: Record<string, number> = {
    wipe: 1000, 'clip-wipe': 1100, 'stagger-wipe': 1200, blinds: 1150, shutter: 1000,
    doors: 1000, iris: 1100, 'iris-click': 1100, pixels: 1200, fade: 760,
  }
  var IN_OUT = 'cubic-bezier(0.65,0,0.35,1)'
  var QUART = 'cubic-bezier(0.76,0,0.24,1)'
  var OUT = 'cubic-bezier(0.33,1,0.68,1)'

  function clamp(n: number, lo: number, hi: number) { return n < lo ? lo : n > hi ? hi : n }
  function variantOf(v: unknown): string { return VARIANTS.indexOf(v as string) >= 0 ? (v as string) : 'fade' }
  function dirOf(variant: string, d: unknown): string { return DIRECTIONS.indexOf(d as string) >= 0 ? (d as string) : DIR[variantOf(variant)] }
  function msOf(variant: string, seconds: unknown): number {
    var s = Number(seconds)
    /* duration={800} is how a model that thinks in milliseconds writes 0.8 s,
       and read as seconds it was the 3 s ceiling: the area stayed blocked for
       a second and a half and the change read as broken. Nobody means a
       twenty-second curtain. */
    if (s >= 20) s = s / 1000
    return s > 0 ? Math.round(clamp(s, 0.3, 3) * 1000) : MS[variantOf(variant)]
  }
  /* Deterministic: a server render, a test and the frame draw the same grid. */
  function rnd(i: number, salt: number) {
    var x = Math.sin((i + 1) * 12.9898 + (salt + 1) * 78.233) * 43758.5453
    return x - Math.floor(x)
  }
  function r1(n: number) { return Math.round(n * 10) / 10 }
  function kf(a: Record<string, string>, b: Record<string, string>, at: number, len: number, e: string): CurtainKeyframes {
    return { a: a, b: b, at: at, len: len, e: e }
  }
  /* Piece k of n along a length, overlapping its neighbour by one pixel: two
     anti-aliased edges that meet exactly leave a hairline of the old view
     showing through a "closed" curtain. */
  function cut(k: number, n: number, total: number) {
    var s = Math.floor((k * total) / n)
    var e = k === n - 1 ? total : Math.floor(((k + 1) * total) / n) + 1
    return [s, e - s]
  }

  function pieces(variant: string, dir: string, W: number, H: number, origin: number[] | null, salt: number): CurtainPiece[] {
    variant = variantOf(variant)
    dir = dirOf(variant, dir)
    var out: CurtainPiece[] = []
    var horiz = dir === 'right' || dir === 'left'
    var fwd = dir === 'right' || dir === 'down'
    var LA = horiz ? W : H
    var LC = horiz ? H : W
    var SA = horiz ? 'scaleX' : 'scaleY'
    var start = horiz ? (fwd ? 'left' : 'right') : fwd ? 'top' : 'bottom'
    var end = horiz ? (fwd ? 'right' : 'left') : fwd ? 'bottom' : 'top'
    /* A box given along / across the travel, written as left/top/width/height. */
    function box(as: number, al: number, cs: number, cl: number) {
      return horiz ? { l: as, t: cs, w: al, h: cl } : { l: cs, t: as, w: cl, h: al }
    }
    function put(b: { l: number; t: number; w: number; h: number }, o: string | undefined, c: CurtainKeyframes, v: CurtainKeyframes, vo?: string) {
      var piece: CurtainPiece = { l: b.l, t: b.t, w: b.w, h: b.h, c: c, v: v }
      if (o) piece.o = o
      if (vo) piece.vo = vo
      out.push(piece)
    }
    var zero: Record<string, string> = {}
    var one: Record<string, string> = {}
    zero.transform = SA + '(0)'
    one.transform = SA + '(1)'

    if (variant === 'fade') {
      put({ l: 0, t: 0, w: W, h: H }, undefined, kf({ opacity: '0' }, { opacity: '1' }, 0, 1, 'cubic-bezier(0.45,0,0.55,1)'), kf({ opacity: '1' }, { opacity: '0' }, 0, 1, 'cubic-bezier(0.45,0,0.55,1)'))
    } else if (variant === 'doors') {
      /* Two leaves that meet in the middle of the travel axis and part again. */
      var half = Math.ceil(LA / 2)
      var tr = horiz ? 'translateX' : 'translateY'
      for (var d = 0; d < 2; d++) {
        var from = d === 0 ? tr + '(-100%)' : tr + '(100%)'
        put(box(d === 0 ? 0 : LA - half - 1, half + 1, 0, LC), undefined, kf({ transform: from }, { transform: tr + '(0)' }, 0, 1, QUART), kf({ transform: tr + '(0)' }, { transform: from }, 0, 1, QUART))
      }
    } else if (variant === 'wipe') {
      /* One panel with a slanted leading edge. It is wider than the area by the
         slant on each side, so at rest the skewed panel still covers every
         corner; it enters from the start edge and leaves by the far one. */
      var sl = clamp(0.2 * Math.min(W, H), 24, 200)
      var deg = (Math.atan(sl / Math.max(1, LC)) * 180) / Math.PI * (fwd ? 1 : -1)
      var T = LA + 2 * sl
      var sgn = fwd ? 1 : -1
      var tw = horiz ? 'translateX(' : 'translateY('
      var sk = (horiz ? ' skewX(' : ' skewY(') + r1(deg) + 'deg)'
      var at0 = tw + r1(-T * sgn) + 'px)' + sk
      var at1 = tw + '0px)' + sk
      var at2 = tw + r1(T * sgn) + 'px)' + sk
      put(box(-sl, LA + 2 * sl, 0, LC), undefined, kf({ transform: at0 }, { transform: at1 }, 0, 1, IN_OUT), kf({ transform: at1 }, { transform: at2 }, 0, 1, IN_OUT))
    } else if (variant === 'clip-wipe') {
      /* A curved edge: the leading edge bulges forward, and so does the trailing
         one, so the new view is uncovered by a convex front. A polygon of 17
         points per edge, because polygon() interpolates in every engine that
         clips at all, and the two keyframes differ only by a translation of
         each edge, which is what a linear interpolation of the points does. */
      var bulge = clamp(0.2 * LA, 24, 420)
      var poly = function (L: number, Tr: number) {
        var pts: string[] = []
        var m = 16
        var mapPt = function (u: number, v: number) {
          var x = horiz ? (fwd ? u : W - u) : v
          var y = horiz ? v : fwd ? u : H - u
          return r1(x) + 'px ' + r1(y) + 'px'
        }
        for (var i = 0; i <= m; i++) { var s = i / m; pts.push(mapPt(L + 4 * bulge * s * (1 - s), LC * s)) }
        for (var j = m; j >= 0; j--) { var s2 = j / m; pts.push(mapPt(Tr + 4 * bulge * s2 * (1 - s2), LC * s2)) }
        return 'polygon(' + pts.join(',') + ')'
      }
      var far = -3 * bulge - 2
      put({ l: 0, t: 0, w: W, h: H }, undefined,
        kf({ clipPath: poly(-bulge - 1, far) }, { clipPath: poly(LA, far) }, 0, 1, IN_OUT),
        kf({ clipPath: poly(LA, -bulge - 1) }, { clipPath: poly(LA, LA + 1) }, 0, 1, IN_OUT))
    } else if (variant === 'iris' || variant === 'iris-click') {
      var ox = variant === 'iris-click' && origin && isFinite(origin[0]) ? origin[0] : W / 2
      var oy = variant === 'iris-click' && origin && isFinite(origin[1]) ? origin[1] : H / 2
      /* The radius that reaches the farthest corner from the origin, which may
         lie outside the area (the tab clicked above it). */
      var R = Math.ceil(Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy))) + 2
      var at = ' at ' + r1(ox) + 'px ' + r1(oy) + 'px)'
      put({ l: 0, t: 0, w: W, h: H }, undefined,
        kf({ clipPath: 'circle(0px' + at }, { clipPath: 'circle(' + R + 'px' + at }, 0, 1, 'cubic-bezier(0.7,0,0.3,1)'),
        kf({ clipPath: 'circle(' + R + 'px' + at }, { clipPath: 'circle(0px' + at }, 0, 1, 'cubic-bezier(0.7,0,0.3,1)'))
    } else if (variant === 'pixels') {
      /* A dissolve in squares: each cell pops in at its own moment, early near
         the start edge and late near the far one, with enough chance in it to
         read as a dissolve rather than as a wipe drawn in squares. */
      var cell = clamp(Math.sqrt((W * H) / 150), 24, 140)
      var cols = Math.max(1, Math.round(W / cell))
      var rows = Math.max(1, Math.round(H / cell))
      while (cols * rows > 260) { cols = Math.max(1, cols - 1); rows = Math.max(1, Math.round((rows * cols) / (cols + 1))) }
      var len = 0.24
      for (var ry = 0; ry < rows; ry++) {
        for (var cx = 0; cx < cols; cx++) {
          var idx = ry * cols + cx
          var fr = horiz ? (cols > 1 ? cx / (cols - 1) : 0) : rows > 1 ? ry / (rows - 1) : 0
          var along = fwd ? fr : 1 - fr
          var xs = cut(cx, cols, W)
          var ys = cut(ry, rows, H)
          var b = { l: xs[0], t: ys[0], w: xs[1], h: ys[1] }
          put(b, undefined,
            kf({ opacity: '0' }, { opacity: '1' }, (0.62 * along + 0.38 * rnd(idx, salt)) * (1 - len), len, OUT),
            kf({ opacity: '1' }, { opacity: '0' }, (0.62 * along + 0.38 * rnd(idx, salt + 7)) * (1 - len), len, OUT))
        }
      }
    } else {
      /* The three strip curtains.
         blinds: slats stacked ALONG the travel, each growing along it, one
         after the other from the start edge.
         stagger-wipe: columns ACROSS the travel, all growing the same way, one
         after the other across.
         shutter: columns across, every other one coming from the far edge, so
         the two sets close like teeth. */
      var acrossCut = variant !== 'blinds'
      var n = variant === 'blinds' ? clamp(Math.round(LA / 40), 6, 18) : variant === 'shutter' ? clamp(Math.round(LC / 72), 6, 18) : clamp(Math.round(LC / 80), 6, 16)
      var spread = variant === 'blinds' ? 0.5 : variant === 'shutter' ? 0.22 : 0.55
      for (var k = 0; k < n; k++) {
        var g = acrossCut ? k : fwd ? k : n - 1 - k
        var seg = cut(g, n, acrossCut ? LC : LA)
        var bx = acrossCut ? box(0, LA, seg[0], seg[1]) : box(seg[0], seg[1], 0, LC)
        var flip = variant === 'shutter' && k % 2 === 1
        var at2s = n > 1 ? (k / (n - 1)) * spread : 0
        /* The reveal shrinks each piece TOWARDS the far edge (or, for a
           shutter tooth from the far edge, back towards the start): the
           curtain keeps travelling instead of rolling back the way it came. */
        put(bx, flip ? end : start, kf(zero, one, at2s, 1 - spread, IN_OUT), kf(one, zero, at2s, 1 - spread, IN_OUT), flip ? start : end)
      }
    }
    return out
  }

  /* A colour the browser can paint, else the text colour. A model writes a
     Tailwind token ("indigo-600") as readily as a hex, and a background the
     browser drops is a curtain nobody sees: the old view stayed in sight, the
     clicks were blocked for the cover time, and the content then cut half a
     second late. "transparent" is the same invisible curtain, spelt validly. */
  function colorOf(c: unknown): string {
    if (typeof c !== 'string') return 'currentColor'
    var s = c.trim()
    if (!s || /^transparent$/i.test(s)) return 'currentColor'
    try {
      if (typeof CSS !== 'undefined' && CSS.supports && !CSS.supports('color', s)) return 'currentColor'
    } catch (e) { /* no CSS object: take it as written */ }
    return s
  }

  function play(host: HTMLElement, o: CurtainPlayOptions): CurtainController {
    var variant = variantOf(o.variant)
    var dir = dirOf(variant, o.direction)
    var halfMs = msOf(variant, o.duration) / 2
    var color = colorOf(o.color)
    var origin = o.origin || null
    var state = 'covering'
    var gen = 0
    var anims: Animation[] = []
    var timer: ReturnType<typeof setTimeout> | 0 = 0
    var noop = function () {}

    function clear() {
      for (var i = 0; i < anims.length; i++) { try { anims[i].cancel() } catch (e) { /* gone */ } }
      anims = []
      while (host.firstChild) host.removeChild(host.firstChild)
    }
    function run(phase: 'c' | 'v', then: () => void) {
      var my = ++gen
      clear()
      /* Measured at the start of EACH half: the content swapped while covered
         may have changed the area's height, and a reveal laid out for the old
         one would uncover a band of the new view at once. */
      var W = host.clientWidth || 1
      var H = host.clientHeight || 1
      var list = pieces(variant, dir, W, H, typeof origin === 'function' ? origin(W, H) : origin, phase === 'v' ? 1 : 0)
      var els: HTMLElement[] = []
      var doc = host.ownerDocument || document
      for (var i = 0; i < list.length; i++) {
        var p = list[i]
        var el = doc.createElement('div')
        var s = el.style
        s.position = 'absolute'
        s.left = p.l + 'px'
        s.top = p.t + 'px'
        s.width = p.w + 'px'
        s.height = p.h + 'px'
        s.background = color
        s.willChange = variant === 'iris' || variant === 'iris-click' || variant === 'clip-wipe' ? 'clip-path' : variant === 'pixels' || variant === 'fade' ? 'opacity' : 'transform'
        var org = phase === 'v' && p.vo ? p.vo : p.o
        if (org) s.transformOrigin = org
        var k = phase === 'c' ? p.c : p.v
        for (var key in k.a) (s as unknown as Record<string, string>)[key] = k.a[key]
        host.appendChild(el)
        els.push(el)
      }
      var canAnimate = els.length > 0 && typeof els[0].animate === 'function'
      if (!canAnimate) {
        for (var j = 0; j < els.length; j++) {
          var kb = phase === 'c' ? list[j].c.b : list[j].v.b
          for (var key2 in kb) (els[j].style as unknown as Record<string, string>)[key2] = kb[key2]
        }
        timer = setTimeout(function () { if (my === gen) then() }, 0)
        return
      }
      for (var m = 0; m < els.length; m++) {
        var spec = phase === 'c' ? list[m].c : list[m].v
        anims.push(els[m].animate([spec.a, spec.b], { duration: Math.max(1, halfMs * spec.len), delay: halfMs * spec.at, easing: spec.e, fill: 'both' }))
      }
      Promise.all(anims.map(function (a) { return a.finished })).then(function () { if (my === gen) then() }, noop)
    }
    function covered() {
      state = 'covered'
      /* A solid ground under the pieces while closed: whatever sub-pixel seam
         a scale leaves between two slats, the old view is not behind it. */
      host.style.background = color
      host.style.pointerEvents = 'auto'
      if (o.onCovered) o.onCovered()
    }
    function done() {
      state = 'done'
      clear()
      host.style.background = ''
      host.style.pointerEvents = 'none'
      if (o.onDone) o.onDone()
    }
    /* A covered view must not take a click that was meant for the next one. */
    host.style.pointerEvents = 'auto'
    run('c', covered)
    return {
      state: function () { return state },
      reveal: function (delayMs?: number) {
        if (state !== 'covered') return
        if (timer) clearTimeout(timer)
        timer = setTimeout(function () {
          timer = 0
          if (state !== 'covered') return
          state = 'revealing'
          host.style.pointerEvents = 'none'
          run('v', done)
          host.style.background = ''
        }, Math.max(0, delayMs || 0))
      },
      /* The content changed again. Covering or closed: the swap will take the
         newest view anyway. Opening: close again from where it is. */
      again: function () {
        if (state === 'covered') {
          if (timer) { clearTimeout(timer); timer = 0 }
          if (o.onCovered) o.onCovered()
        } else if (state === 'revealing') {
          var my = ++gen
          state = 'covering'
          host.style.pointerEvents = 'auto'
          for (var i = 0; i < anims.length; i++) anims[i].reverse()
          Promise.all(anims.map(function (a) { return a.finished })).then(function () { if (my === gen) covered() }, noop)
        }
      },
      /* The key went back to the view on show before the curtain closed (a
         tab clicked and clicked back): playing on would cover and uncover the
         same view for nothing. Reversed from where it is, like again(). */
      retract: function () {
        if (state !== 'covering') return
        var my = ++gen
        if (timer) { clearTimeout(timer); timer = 0 }
        state = 'revealing'
        host.style.pointerEvents = 'none'
        if (!anims.length) { done(); return }
        for (var i = 0; i < anims.length; i++) anims[i].reverse()
        Promise.all(anims.map(function (a) { return a.finished })).then(function () { if (my === gen) done() }, noop)
      },
      cancel: function () {
        gen++
        if (timer) { clearTimeout(timer); timer = 0 }
        clear()
        host.style.background = ''
        host.style.pointerEvents = 'none'
        state = 'done'
      },
    }
  }

  return { variants: VARIANTS.slice(), directions: DIRECTIONS.slice(), variantOf: variantOf, dirOf: dirOf, msOf: msOf, colorOf: colorOf, pieces: pieces, play: play }
}

/* ---------------------------------------------------------------- the pack */

export const CurtainsSource: string = `var mockyCt = (${mockyCtEngine.toString()})();

/* Animate at all? Decided once per curtain, at mount — the same four reasons
   as every pack, plus a capture frame, where a curtain caught half-closed is a
   picture of a screen that does not exist. */
var mockyCtMayAnimate = function () {
  try {
    if (window.__mockyAnimations === false) return false;
    if (window.__mockyStill) return false;
    if (document.hidden) return false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  } catch (e) { return false; }
  return true;
};

/* Two keys are the same view when they are equal, or when they are arrays or
   plain objects whose items are. A model with two keys writes on={[tab, step]}
   as readily as a string, and compared by identity that array is new on every
   render: the curtain played on any unrelated state change — forever, on a
   page with a ticking clock. */
var mockyCtSame = function (a, b) {
  if (a === b || (a !== a && b !== b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  var arr = Array.isArray(a);
  if (arr !== Array.isArray(b)) return false;
  if (!arr) {
    var pa = Object.getPrototypeOf(a), pb = Object.getPrototypeOf(b);
    if ((pa !== Object.prototype && pa !== null) || (pb !== Object.prototype && pb !== null)) return false;
  }
  var ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (var i = 0; i < ka.length; i++) {
    var x = a[ka[i]], y = b[ka[i]];
    if (!Object.prototype.hasOwnProperty.call(b, ka[i]) || !(x === y || (x !== x && y !== y))) return false;
  }
  return true;
};

/* Where the last press landed, for an iris that opens from the click. Read by
   the whole page because the button that changes a tab is usually OUTSIDE the
   area that changes; counted so the listener lives only while a curtain does. */
var mockyCtPointer = { x: 0, y: 0, t: 0, users: 0, fn: null };
var mockyCtTrack = function (on) {
  var p = mockyCtPointer;
  if (on) {
    if (p.users++ === 0) {
      p.fn = function (e) { p.x = e.clientX; p.y = e.clientY; p.t = Date.now(); };
      window.addEventListener('pointerdown', p.fn, true);
    }
  } else if (--p.users === 0 && p.fn) {
    window.removeEventListener('pointerdown', p.fn, true);
    p.fn = null;
  }
};
/* The click point in the CURTAIN's pixels: the press of the last second and a
   half, else the focused control (a tab chosen with the keyboard), else null —
   the centre. Measured against the curtain itself and not the area: a
   fullscreen curtain is fixed to the window, and measured against the area the
   iris opened the height of the header above it away from the click. */
var mockyCtOrigin = function (node) {
  try {
    var r = node.getBoundingClientRect();
    var p = mockyCtPointer;
    if (p.t && Date.now() - p.t < 1500) return [p.x - r.left, p.y - r.top];
    var a = document.activeElement;
    if (a && a !== document.body && a.getBoundingClientRect) {
      var f = a.getBoundingClientRect();
      if (f.width || f.height) return [f.left + f.width / 2 - r.left, f.top + f.height / 2 - r.top];
    }
  } catch (e) {}
  return null;
};

/* The corners of the box's PADDING box, where the curtain is laid. inherit
   gives it the outer radius, and with a border-8 rounded-3xl box the old view
   showed in slivers at the four inner corners. A percentage is left to
   inherit: it resolves against a box this one cannot see. */
var mockyCtInnerRadius = function (box) {
  try {
    var cs = window.getComputedStyle(box);
    var px = function (v) { return parseFloat(v) || 0; };
    var b = [px(cs.borderTopWidth), px(cs.borderRightWidth), px(cs.borderBottomWidth), px(cs.borderLeftWidth)];
    if (!(b[0] || b[1] || b[2] || b[3])) return null;
    var corners = [[cs.borderTopLeftRadius, 3, 0], [cs.borderTopRightRadius, 1, 0], [cs.borderBottomRightRadius, 1, 2], [cs.borderBottomLeftRadius, 3, 2]];
    var out = [];
    for (var i = 0; i < 4; i++) {
      var v = String(corners[i][0] || '0');
      if (v.indexOf('%') >= 0) return null;
      var parts = v.split(' ');
      var h = px(parts[0]), w = parts.length > 1 ? px(parts[1]) : h;
      out.push(Math.max(0, h - b[corners[i][1]]) + 'px ' + Math.max(0, w - b[corners[i][2]]) + 'px');
    }
    return out;
  } catch (e) { return null; }
};

/* A fullscreen curtain is a child of the page's body. Laid inside the area, its
   z-index was counted wherever the model had put the area: under a relative
   z-10 main, a filter or a backdrop-blur it was trapped, and a sticky header
   painted over a curtain that covered it on a bare page. The server render
   and a frame without ReactDOM keep it in place. */
var mockyCtPortal = function (node) {
  var ok = typeof ReactDOM !== 'undefined' && ReactDOM && ReactDOM.createPortal && typeof document !== 'undefined' && document.body;
  return ok ? ReactDOM.createPortal(node, document.body) : node;
};

/* "transition" is what <FlowLink> and MockyFlow.go call the same choice, so a
   model writes it here too; read as a synonym rather than leaked to the DOM. */
var mockyCtOwn = { on: 1, variant: 1, transition: 1, color: 1, direction: 1, duration: 1, fullscreen: 1, as: 1, children: 1, className: 1, style: 1 };

/* A page change behind a closed fullscreen curtain starts at the top, as a new
   page does. "instant", because a one-page app often sets scroll-behavior:
   smooth on <html>, and a smooth scroll would still be sliding when the
   curtain opens. */
var mockyCtToTop = function () {
  try {
    if (!(window.scrollY > 0)) return;
    try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); }
  } catch (e) {}
};

var AnimatedCurtain = function (props) {
  var p = props || {};
  var on = p.on;
  var Tag = typeof p.as === 'string' && p.as ? p.as : 'div';

  /* Every hook, every render — see the hooks trap in the animation pack. */
  var allowed = React.useRef(null);
  if (allowed.current === null) allowed.current = mockyCtMayAnimate();
  var boxRef = React.useRef(null);
  var hostRef = React.useRef(null);
  var ctl = React.useRef(null);
  var shown = React.useRef(null);
  var latest = React.useRef(null);
  var propsRef = React.useRef(p);
  var busyState = React.useState(false);
  var busy = busyState[0], setBusy = busyState[1];
  var swapState = React.useState(0);
  var swaps = swapState[0], setSwaps = swapState[1];
  propsRef.current = p;
  /* The box's own className and style travel with its content: a tab that
     tints its panel must not tint the OLD panel while the curtain is still
     closing over it. */
  latest.current = { key: on, children: p.children, className: p.className || '', style: p.style };
  if (shown.current === null) shown.current = latest.current;
  var animating = allowed.current === true;
  /* The view on screen is what was given NOW whenever its key is the one being
     shown (so a counter inside a tab keeps counting); under a curtain that has
     not closed yet, it is the old view, frozen as it was last rendered. */
  if (!animating || mockyCtSame(shown.current.key, on)) shown.current = latest.current;

  var start = React.useCallback(function () {
    var host = hostRef.current;
    if (!host) { setBusy(true); return; }
    var q = propsRef.current;
    if (ctl.current) ctl.current.cancel();
    var variant = q.variant || q.transition;
    if (!q.fullscreen && boxRef.current) {
      var radii = mockyCtInnerRadius(boxRef.current);
      if (radii) {
        host.style.borderTopLeftRadius = radii[0];
        host.style.borderTopRightRadius = radii[1];
        host.style.borderBottomRightRadius = radii[2];
        host.style.borderBottomLeftRadius = radii[3];
      }
    }
    ctl.current = mockyCt.play(host, {
      variant: variant,
      direction: q.direction,
      duration: q.duration,
      color: q.color,
      origin: variant === 'iris-click' ? mockyCtOrigin(host) : null,
      onCovered: function () {
        shown.current = latest.current;
        if (propsRef.current.fullscreen) mockyCtToTop();
        setSwaps(function (n) { return n + 1; });
      },
      onDone: function () {
        ctl.current = null;
        if (!mockyCtSame(shown.current.key, latest.current.key)) start();
        else setBusy(false);
      }
    });
  }, []);

  React.useEffect(function () {
    if (!animating) return;
    if (mockyCtSame(shown.current.key, on)) {
      if (ctl.current && ctl.current.state() === 'covering') ctl.current.retract();
      return;
    }
    if (ctl.current && ctl.current.state() !== 'done') { ctl.current.again(); return; }
    start();
  }, [on]);

  /* The host mounts with the first change; the curtain starts once it exists. */
  React.useEffect(function () {
    if (busy && !ctl.current && animating && !mockyCtSame(shown.current.key, latest.current.key)) start();
  }, [busy]);

  /* The new view is committed under a closed curtain: open it after a beat, so
     the cut reads as one. */
  React.useEffect(function () {
    if (swaps && ctl.current) ctl.current.reveal(90);
  }, [swaps]);

  React.useEffect(function () {
    if (!animating) return;
    mockyCtTrack(true);
    return function () { mockyCtTrack(false); };
  }, []);

  /* The curtain stops the pointer, not the keyboard: a focused "Next" in the
     view being covered still took Enter, and ran its handler on a view nobody
     could see — harmless when it is idempotent, a double order when it is not.
     So an activation inside the area is dropped while the curtain covers it.
     Not inert: inert takes the focus away, and a keyboard user would come out
     of every change of step at the top of the page. Tab still moves.
     Typing is dropped too: the covered view is the OLD element, frozen, so a
     controlled field in it was handed its old value back on every keystroke
     and the letters typed under the curtain were half lost. None reaching it
     is the honest version of that. */
  React.useEffect(function () {
    var box = boxRef.current;
    if (!animating || !box || !box.addEventListener) return;
    var guard = function (e) {
      var c = ctl.current;
      var s = c && c.state();
      if (s !== 'covering' && s !== 'covered') return;
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
    };
    var keys = function (e) {
      var k = e.key;
      if (k === 'Tab' || k === 'Shift' || k === 'Control' || k === 'Alt' || k === 'Meta') return;
      guard(e);
    };
    var kinds = ['click', 'submit', 'beforeinput', 'paste', 'drop'];
    for (var i = 0; i < kinds.length; i++) box.addEventListener(kinds[i], guard, true);
    box.addEventListener('keydown', keys, true);
    return function () {
      for (var j = 0; j < kinds.length; j++) box.removeEventListener(kinds[j], guard, true);
      box.removeEventListener('keydown', keys, true);
    };
  }, []);
  React.useEffect(function () {
    return function () { if (ctl.current) { ctl.current.cancel(); ctl.current = null; } };
  }, []);

  var rest = {};
  for (var k in p) if (!mockyCtOwn[k]) rest[k] = p[k];
  var className = shown.current.className;
  var style = Object.assign({}, shown.current.style);
  /* The curtain is laid over the box, so the box is its positioning context —
     unless the screen already positioned it. */
  if (!style.position && !/(^|\\s)(relative|absolute|fixed|sticky)(\\s|$)/.test(className)) style.position = 'relative';
  /* While it plays, the box is a stacking context of its own, so the curtain's
     z-index is counted inside the area and not against the page: without it, a
     panel scrolled under a sticky header (z-30) was covered by a curtain (z-40)
     that painted over the header and the very tabs just clicked. Only while it
     plays, because isolating the box for good would also trap a dropdown of
     the area under the page's next positioned block. Never for a fullscreen
     curtain, which must rise above the whole page. */
  if (busy && !p.fullscreen && !style.isolation) style.isolation = 'isolate';
  rest.ref = boxRef;
  rest.className = className || undefined;
  rest.style = style;
  if (busy) rest['aria-busy'] = true;

  var host = busy
    ? React.createElement('div', {
        ref: hostRef,
        'aria-hidden': true,
        'data-mocky-curtain': '',
        style: p.fullscreen
          ? { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 2147483000, overflow: 'hidden', pointerEvents: 'none', margin: 0, border: 0, padding: 0 }
          : { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40, overflow: 'hidden', pointerEvents: 'none', borderRadius: 'inherit', margin: 0, border: 0, padding: 0 }
      })
    : null;
  return React.createElement(Tag, rest, shown.current.children, host && p.fullscreen ? mockyCtPortal(host) : host);
};
`

export const CURTAINS_EXPORTS: string[] = ['AnimatedCurtain']

/** The closed vocabulary, restated for the card and held to the engine by the tests. */
export const CURTAIN_VARIANTS = ['wipe', 'clip-wipe', 'stagger-wipe', 'blinds', 'shutter', 'doors', 'iris', 'iris-click', 'pixels', 'fade'] as const
export const CURTAIN_DIRECTIONS = ['right', 'left', 'up', 'down'] as const

const q = (xs: readonly string[]) => xs.map((x) => `"${x}"`).join(', ')

export const CURTAINS_COMPONENTS: CapabilityComponent[] = [
  {
    name: 'AnimatedCurtain',
    signature: '<AnimatedCurtain on={tab} variant="wipe" direction="right" color={accent} duration={1} className="…">{view for tab}</AnimatedCurtain>',
    description:
      'Wraps an area whose CONTENT is replaced — the panel of tabs, the steps of a wizard, the pages of a one-page app — and when `on` changes it covers the old view with a curtain, swaps it, and uncovers the new one. `on` is REQUIRED: the key of what is shown, a string or a number (the tab, the step); render the content for that key as its children, e.g. {tab === "plans" ? <Plans /> : <Team />}. Your state changes at once; only the picture waits under the curtain, and clicks inside the area wait with it. The buttons that change `on` may sit outside it (tabs) or inside the view (a wizard\'s "Next"). ' +
      `\`variant\` is EXACTLY one of ${q(CURTAIN_VARIANTS)} (anything else is a "fade"; \`transition\` is accepted as its synonym): "wipe" a panel with a slanted edge crosses the area; "clip-wipe" the same with a curved edge; "stagger-wipe" columns rising one after another; "blinds" slats closing one after another; "shutter" strips closing from both edges like teeth; "doors" two leaves meeting in the middle; "iris" a circle from the centre; "iris-click" a circle from the point clicked (or the control focused); "pixels" a dissolve in squares; "fade" a flat colour. ` +
      `\`direction\` is ${q(CURTAIN_DIRECTIONS)}, the way it travels (doors: "left"/"right" side leaves, "up"/"down" top and bottom); pass the opposite when going back, e.g. direction={goingBack ? "left" : "right"}. \`color\`: PASS IT — your accent or brand colour as a CSS colour ("#4f46e5", "rgb(…)", a named colour), never a Tailwind class (an unknown value becomes the text colour). Without it the curtain is the area's text colour: a white slab on a dark page. Never a colour close to the area's background. \`duration\` is seconds for the whole cover and reveal (0.3–3, about 1 by default). \`fullscreen\` covers the whole window, over every header, instead of the area, and scrolls back to the top while covered: for the pages of a one-page app. \`as\` picks the tag; other props (id, aria-*) reach it. ` +
      'It is `relative` unless your className positions it, and follows its rounded corners. Use it on the ONE area that changes, never on each card of a list and never for a first entrance (it plays only when `on` changes). With animations off the content simply changes.',
    tags: ['transition', 'curtain', 'tabs', 'wizard', 'steps', 'page', 'wipe', 'iris', 'view'],
  },
]
