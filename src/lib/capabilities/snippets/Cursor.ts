import type { CapabilityComponent } from '../types'

/**
 * The cursor pack: effects that answer the MOUSE — a trail, followers on
 * springs, the iPad pointer, a label that rides the pointer, a button that leans
 * towards it, a grid that reacts to it.
 *
 * WHY IT IS ITS OWN PACK, AND WHAT IT DOES NOT DUPLICATE
 *
 * `<Animated preset="magnetic" | "spotlight" | "cursor-parallax">` react only
 * while the pointer is OVER their own element, `AnimatedCursorGlow` is one soft
 * light, and Interact's `PointerRing` is one hand-tuned ring driven by
 * `data-cursor` states. This pack is what those cannot say: things that trail,
 * things that chain, a cursor that morphs into whatever it hovers, and fields.
 * The cards say which to pick, because a model handed seven cursors uses seven.
 *
 * TWO KINDS OF COMPONENT, TWO STILL CONTRACTS
 *
 * - DECORATIVE (Trail, Follow, Target, Field) obey the usual rule: with "Sans
 *   animation", reduced motion, a capture frame (`__mockyStill`) or a touch
 *   screen they do nothing — an overlay draws nothing, and the two that carry
 *   content (Target's children, Field's marks) show it complete at rest.
 * - FUNCTIONAL (Snap, Label) carry information a mouse user reads ("View",
 *   which button is under the pointer). Reduced motion and "Sans animation" do
 *   NOT switch them off — they make them instant: no spring, no scale, the
 *   label simply sits at the pointer. Only a capture frame and a touch screen
 *   remove them.
 *
 * `document.hidden` is deliberately ignored: the hidden-document trap is about
 * an entrance that holds an element at opacity 0 until a frame loop that never
 * runs. Nothing here is held at rest — a hidden document gets no pointer
 * events, so nothing starts, and one that becomes visible later works at once.
 *
 * No Motion: a spring is eight lines, and writing our own keeps the pack
 * working in the capture shell and when the library failed to load.
 *
 * Every top-level name is either exported or starts with `mockyCu`.
 */

export const CURSOR_SCOPES = ['page', 'parent'] as const
export const CURSOR_LAYERS = ['over', 'under'] as const
export const CURSOR_TRAIL_SHAPES = ['dot', 'ring', 'square', 'image'] as const
export const CURSOR_TRAIL_EXITS = ['both', 'fade', 'shrink'] as const
export const CURSOR_SNAP_SHAPES = ['blob', 'brackets'] as const
export const CURSOR_LABEL_VARIANTS = ['pill', 'bare'] as const
export const CURSOR_LABEL_PLACEMENTS = ['center', 'beside'] as const
export const CURSOR_FIELD_VARIANTS = ['filings', 'push', 'swell', 'pixels'] as const
export const CURSOR_FIELD_MARKS = ['line', 'dot', 'plus', 'square'] as const

const list = (a: readonly string[]) => JSON.stringify(a)

export const CursorSource: string = `var mockyCuScopes = ${list(CURSOR_SCOPES)};
var mockyCuLayers = ${list(CURSOR_LAYERS)};
var mockyCuTrailShapes = ${list(CURSOR_TRAIL_SHAPES)};
var mockyCuTrailExits = ${list(CURSOR_TRAIL_EXITS)};
var mockyCuSnapShapes = ${list(CURSOR_SNAP_SHAPES)};
var mockyCuLabelVariants = ${list(CURSOR_LABEL_VARIANTS)};
var mockyCuLabelPlacements = ${list(CURSOR_LABEL_PLACEMENTS)};
var mockyCuFieldVariants = ${list(CURSOR_FIELD_VARIANTS)};
var mockyCuFieldMarks = ${list(CURSOR_FIELD_MARKS)};

/* ---------- Deciding whether to exist ---------- */

var mockyCuFine = function () {
  try { return !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches); } catch (e) { return false; }
};
var mockyCuReduced = function () {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
};
/* A decorative effect: a mouse, and nothing that asks the page to hold still. */
var mockyCuLive = function () {
  try { if (window.__mockyStill || window.__mockyAnimations === false) return false; } catch (e) { return false; }
  return !mockyCuReduced() && mockyCuFine();
};
/* A functional one: a mouse, and not a capture frame. It may still be INSTANT. */
var mockyCuServe = function () {
  try { if (window.__mockyStill) return false; } catch (e) { return false; }
  return mockyCuFine();
};
var mockyCuInstant = function () {
  try { if (window.__mockyAnimations === false) return true; } catch (e) {}
  return mockyCuReduced();
};

/* ---------- Small pure helpers ---------- */

var mockyCuNum = function (v, lo, hi, d) {
  var n = typeof v === 'number' ? v : parseFloat(v);
  return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};
var mockyCuPick = function (v, list, d) { return list.indexOf(v) >= 0 ? v : d; };
var mockyCuOut = function (t) { return 1 - Math.pow(1 - t, 3); };

/* A damped spring in the units people tune: stiffness, and a bounce from 0 (no
   overshoot at all) to 0.7. The damping ratio is 1 - bounce, mass is 1. */
var mockyCuSpring = function (stiffness, bounce) {
  var k = mockyCuNum(stiffness, 1, 4000, 300);
  var z = 1 - mockyCuNum(bounce, 0, 0.9, 0);
  return { k: k, c: 2 * z * Math.sqrt(k) };
};
/* Semi-implicit Euler in fixed sub-steps. A closed form is exact only while the
   target stands still, and a pointer's target changes every frame; sub-steps
   stay stable for any frame time, a hidden tab's 800 ms included. */
var mockyCuStep = function (s, target, sp, dt) {
  var n = Math.max(1, Math.ceil(Math.min(dt, 0.1) / 0.008));
  var h = Math.min(dt, 0.1) / n;
  for (var i = 0; i < n; i++) {
    s.v += (sp.k * (target - s.x) - sp.c * s.v) * h;
    s.x += s.v * h;
  }
};
var mockyCuRest = function (s, target, eps) { return Math.abs(target - s.x) < eps && Math.abs(s.v) < eps * 5; };

/* The ink a page writes in, as numbers: the canvas is the one parser that knows
   every colour syntax the engine does (oklch, color-mix…), and getComputedStyle
   hands back whichever the stylesheet used. */
var mockyCuRgb = function (css) {
  try {
    var cv = document.createElement('canvas');
    cv.width = 1; cv.height = 1;
    var cx = cv.getContext('2d');
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = '#000';
    cx.fillStyle = css;
    cx.fillRect(0, 0, 1, 1);
    var d = cx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  } catch (e) { return null; }
};
/* A computed colour with its alpha. getComputedStyle answers rgb()/rgba() for
   almost everything, parsed here with no canvas; a syntax it keeps as written
   (oklch, color-mix) goes to the canvas, which clears first so a transparent
   colour reads as alpha 0. */
var mockyCuRgba = function (css) {
  if (!css) return null;
  var m = /^rgba?\\(\\s*([\\d.]+)[\\s,]+([\\d.]+)[\\s,]+([\\d.]+)(?:\\s*[,/]\\s*([\\d.]+)(%?))?\\s*\\)$/.exec(String(css).trim());
  if (m) {
    var a = m[4] == null ? 1 : parseFloat(m[4]) / (m[5] ? 100 : 1);
    return [+m[1], +m[2], +m[3], a];
  }
  if (String(css).trim() === 'transparent') return [0, 0, 0, 0];
  try {
    var cv = document.createElement('canvas');
    cv.width = 1; cv.height = 1;
    var cx = cv.getContext('2d');
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = css;
    cx.fillRect(0, 0, 1, 1);
    var d = cx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  } catch (e) { return null; }
};
/* What a gradient background is made of, as one colour: the mean of the opaque
   stops it names. A hero written bg-gradient-to-b from-black has NO background
   colour, and reading "transparent" there put a black pointer on a black hero. */
var mockyCuGradientRgb = function (img) {
  if (!img || String(img).indexOf('gradient(') < 0) return null;
  var re = /rgba?\\([^)]*\\)/g, m, n = 0, r = 0, g = 0, b = 0;
  while ((m = re.exec(img))) {
    var c = mockyCuRgba(m[0]);
    if (c && c[3] >= 0.5) { r += c[0]; g += c[1]; b += c[2]; n++; }
  }
  return n ? [r / n, g / n, b / n] : null;
};
/* The colour the page is painted in AROUND an element: the first ancestor with an
   opaque background or a readable gradient. Null is the browser's white canvas. */
var mockyCuBackdrop = function (el) {
  for (var n = el, i = 0; n && i < 60; n = n.parentElement, i++) {
    var cs;
    try { cs = getComputedStyle(n); } catch (e) { return null; }
    var c = mockyCuRgba(cs.backgroundColor);
    if (c && c[3] >= 0.5) return c;
    var gr = mockyCuGradientRgb(cs.backgroundImage);
    if (gr) return gr;
  }
  return null;
};
/* What is PAINTED at a point, not what the element's ancestors say: a hero is
   often an <img>, a dark overlay and the text in three SIBLING layers, and
   walking ancestors skips the two that are painted under the pointer. The stack
   under the point is read from the top; translucent layers are remembered and
   laid over the first thing that is opaque, a gradient, or a picture (whose
   brightness nobody here can know: a mid grey, and the pointer's hairline does
   the rest). "skip" is an element whose own paint is not "around" it. */
var mockyCuBackdropAt = function (x, y, skip, fallbackEl) {
  var stack = null;
  try { stack = document.elementsFromPoint(x, y); } catch (e) {}
  if (!stack || !stack.length) return fallbackEl ? mockyCuBackdrop(fallbackEl) : null;
  var layers = [], base = null;
  for (var i = 0; i < stack.length && i < 80 && !base; i++) {
    var n = stack[i];
    if (skip && skip.contains && skip.contains(n)) continue;
    var tag = n.tagName;
    if (tag === 'IMG' || tag === 'VIDEO' || tag === 'CANVAS' || tag === 'PICTURE') { base = [128, 128, 128]; break; }
    var cs;
    try { cs = getComputedStyle(n); } catch (e) { continue; }
    var c = mockyCuRgba(cs.backgroundColor);
    if (c && c[3] >= 0.98) { base = [c[0], c[1], c[2]]; break; }
    var bi = cs.backgroundImage;
    var gr = mockyCuGradientRgb(bi);
    if (gr) { base = gr; break; }
    if (bi && bi.indexOf('url(') >= 0) { base = [128, 128, 128]; break; }
    if (c && c[3] > 0.01) layers.push(c);
  }
  if (!base) base = [255, 255, 255];
  for (var j = layers.length - 1; j >= 0; j--) {
    var l = layers[j], a = l[3];
    base = [base[0] * (1 - a) + l[0] * a, base[1] * (1 - a) + l[1] * a, base[2] * (1 - a) + l[2] * a];
  }
  return base;
};
/* The pointer's own colour on a page that never said one: black or white,
   whichever reads against what is behind it. Reading the text colour instead
   returned the UA's black on a dark page. */
var mockyCuPageInk = function (x, y, skip, fallbackEl) {
  return mockyCuOnInk(mockyCuBackdropAt(x, y, skip, fallbackEl) || [255, 255, 255]);
};
/* Black or white, whichever reads on this fill: the WCAG crossover. */
var mockyCuOnInk = function (rgb) {
  if (!rgb) return '#ffffff';
  var ch = function (v) { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  var L = 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2]);
  return L > 0.179 ? '#0a0a0a' : '#ffffff';
};

/* The pointer inside a text field keeps the system I-beam: hiding it there is
   how a person ends up typing blind. */
var mockyCuTextSel = 'textarea,[contenteditable=""],[contenteditable="true"],input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=reset]):not([type=range]):not([type=color]):not([type=file])';
/* Where the system cursor is also kept: a slider's thumb and a field marked off
   (a drag handle, a resize edge). A pointer that says "grab" is information. */
var mockyCuKeepSel = 'input[type=range],[role=slider],[data-cursor-snap="off"],[data-cursor-keep]';
var mockyCuIsText = function (el) {
  try { return !!(el && el.closest && (el.closest(mockyCuTextSel) || el.closest(mockyCuKeepSel))); } catch (e) { return false; }
};
/* Hide the system cursor, for a component that REPLACES it, and give it back
   with the component. */
var mockyCuHideCursor = function (selector) {
  var st = document.createElement('style');
  st.setAttribute('data-mocky-cursor-style', '');
  /* Each rule on its own line of the sheet: a pseudo-class this engine does not
     know drops ITS rule and none of the others. A native modal and an open popover
     sit in the browser's top layer, above any z-index, so no overlay of ours can
     draw there: inside them the system cursor stays. */
  st.textContent = '@media (hover:hover) and (pointer:fine){' + selector + '{cursor:none!important}' + mockyCuTextSel + '{cursor:text!important}' +
    mockyCuKeepSel + ',' + mockyCuKeepSel.split(',').join(' *,') + ' *{cursor:auto!important}' +
    'dialog:modal,dialog:modal *{cursor:auto!important}' +
    'dialog:modal :is(a[href],button,summary,[role=button],select,label){cursor:pointer!important}' +
    '[popover]:popover-open,[popover]:popover-open *{cursor:auto!important}' +
    '[popover]:popover-open :is(a[href],button,summary,[role=button],select,label){cursor:pointer!important}}';
  document.head.appendChild(st);
  return function () { if (st.parentNode) st.parentNode.removeChild(st); };
};

/* Pointer plumbing, once. Mouse only: a pen and a finger are not a cursor. */
var mockyCuWatch = function (host, h) {
  var ok = function (e) { return !e.pointerType || e.pointerType === 'mouse'; };
  var offs = [];
  var on = function (t, n, f, o) { t.addEventListener(n, f, o); offs.push(function () { t.removeEventListener(n, f, o); }); };
  if (h.move) on(host, 'pointermove', function (e) { if (ok(e)) h.move(e); }, { passive: true });
  if (h.down) on(host, 'pointerdown', function (e) { if (ok(e)) h.down(e); }, { passive: true });
  if (h.up) {
    on(window, 'pointerup', function (e) { if (ok(e)) h.up(e); }, { passive: true });
    on(window, 'pointercancel', function () { h.up(); }, { passive: true });
  }
  if (h.leave) {
    on(host === window ? document.documentElement : host, 'pointerleave', function (e) { if (ok(e)) h.leave(e); });
    on(window, 'blur', function () { h.leave(); });
  }
  if (h.scroll) on(window, 'scroll', function () { h.scroll(); }, { passive: true, capture: true });
  if (h.resize) on(window, 'resize', function () { h.resize(); });
  return function () { for (var i = 0; i < offs.length; i++) offs[i](); };
};
var mockyCuLayerStyle = function (scope, layer) {
  var parent = scope === 'parent';
  return {
    position: parent ? 'absolute' : 'fixed', left: 0, top: 0, right: 0, bottom: 0,
    overflow: 'hidden', pointerEvents: 'none',
    zIndex: layer === 'under' ? 0 : (parent ? 30 : 2147482000)
  };
};
/* Where the layer's own corner is on the screen. A parent layer is offset by
   its parent; a PAGE layer that was not portalled sits inside whatever the page
   wrapped it in, and a transform on an ancestor (a Tailwind translate-*, a
   fade-up) turns position:fixed into position:absolute-in-that-box — so the
   corner is read, never assumed to be 0,0. */
var mockyCuOrigin = function (root, scope) {
  if (!root) return { l: 0, t: 0 };
  var r = root.getBoundingClientRect();
  return { l: r.left, t: r.top };
};
/* A viewport-sized overlay goes to <body>, out of every ancestor that could
   become its containing block: with the system cursor hidden, a blob drawn 300 px
   off is a mouse user with NO pointer at all. The server render and a frame with
   no ReactDOM keep it in place (a portal cannot be server-rendered). */
var mockyCuPortal = function (node) {
  var ok = typeof ReactDOM !== 'undefined' && ReactDOM && ReactDOM.createPortal && typeof document !== 'undefined' && document.body;
  return ok ? ReactDOM.createPortal(node, document.body) : node;
};
var mockyCuHostOf = function (root, scope) { return scope === 'parent' ? (root && root.parentElement) : window; };
/* A parent-scoped layer is absolutely positioned and needs a positioned parent;
   an unpositioned one is made relative for the life of the component, instead of
   the layer silently covering the whole page. */
var mockyCuClaim = function (host, scope) {
  if (scope !== 'parent' || !host || host === window) return function () {};
  try {
    if (getComputedStyle(host).position === 'static') {
      host.style.position = 'relative';
      return function () { host.style.position = ''; };
    }
  } catch (e) {}
  return function () {};
};
var mockyCuFrame = function () { return typeof window !== 'undefined' && window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : function (f) { return setTimeout(function () { f(Date.now()); }, 16); }; };
/* The other half of the frame loop: a pending frame that outlives its component
   writes to nodes that were already given back. The id space is the one
   mockyCuFrame drew from. */
var mockyCuCancel = function (id) {
  if (!id) return;
  try { if (typeof window !== 'undefined' && window.requestAnimationFrame) window.cancelAnimationFrame(id); else clearTimeout(id); } catch (e) {}
};
var mockyCuUseLayout = typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect;

/* The colour an overlay was WRITTEN in. A page-level overlay is portalled to
   <body>, out of every ancestor that could trap it, and so out of the text colour
   the page set around it: on a dark page its default currentColor was the UA's
   black. An empty marker is left where the component sits, its colour is read
   once, and the portalled layer is given it explicitly. */
var mockyCuUseInk = function () {
  var ref = React.useRef(null);
  var st = React.useState('');
  var set = st[1];
  var read = function () {
    var n = ref.current;
    if (!n) return;
    try { var c = getComputedStyle(n).color; if (c) set(function (prev) { return prev === c ? prev : c; }); } catch (e) {}
  };
  mockyCuUseLayout(read);
  /* Once at mount is too early: Tailwind's runtime writes the page's classes a task
     AFTER React mounts, so the first read saw the UA's black and the overlay kept
     it. It is read again shortly after, and while the pointer moves (throttled),
     which also follows a page that changes its own colour. */
  React.useEffect(function () {
    var t = 0;
    var onMove = function () { var now = Date.now(); if (now - t < 400) return; t = now; read(); };
    window.addEventListener('pointermove', onMove, { passive: true, capture: true });
    var a = setTimeout(read, 80), b = setTimeout(read, 500);
    return function () { window.removeEventListener('pointermove', onMove, { passive: true, capture: true }); clearTimeout(a); clearTimeout(b); };
  }, []);
  return [ref, st[0]];
};
var mockyCuInkMark = function (ref) { return React.createElement('span', { key: 'ink', ref: ref, hidden: true, 'aria-hidden': true, 'data-mocky-cu-ink': '' }); };

/* ---------- AnimatedCursorTrail ---------- */

var mockyCuTrailDefaults = {
  dot: { size: 14, count: 24, life: 800, gap: 0.7 },
  ring: { size: 30, count: 14, life: 900, gap: 0.9 },
  square: { size: 16, count: 16, life: 800, gap: 0.8 },
  image: { size: 120, count: 9, life: 1100, gap: 0.65 }
};

var AnimatedCursorTrail = function (props) {
  var p = props || {};
  var shape = mockyCuPick(p.shape, mockyCuTrailShapes, 'dot');
  var images = [];
  if (Array.isArray(p.images)) {
    for (var q = 0; q < p.images.length && images.length < 12; q++) if (typeof p.images[q] === 'string' && p.images[q]) images.push(p.images[q]);
  }
  /* A picture trail with no pictures is a trail of squares, not an empty one. */
  if (shape === 'image' && !images.length) shape = 'square';
  var d = mockyCuTrailDefaults[shape];
  var velocity = !!p.velocity;
  var size = mockyCuNum(p.size, 4, 400, d.size);
  var aspect = mockyCuNum(p.aspect, 0.4, 2.5, 0.8);
  var count = Math.round(mockyCuNum(p.count, 2, 48, d.count));
  var life = mockyCuNum(p.life, 200, 4000, d.life);
  /* A streak is longer than the dot it came from, so a velocity trail is spaced
     further apart or its marks merge into one brush stroke. */
  var spacing = mockyCuNum(p.spacing, 4, 400, Math.max(5, size * (velocity && shape !== 'image' ? 1.15 : d.gap)));
  var scope = mockyCuPick(p.scope, mockyCuScopes, 'page');
  var layer = mockyCuPick(p.layer, mockyCuLayers, 'over');
  var exitMode = mockyCuPick(p.exit, mockyCuTrailExits, 'both');
  var color = p.color || 'currentColor';
  var w = size;
  var h = shape === 'image' ? size / aspect : size;
  var key = images.join('|');

  var may = React.useRef(null);
  if (may.current === null) may.current = mockyCuLive();
  var root = React.useRef(null);
  var nodes = React.useRef([]);
  var inkHook = mockyCuUseInk();

  React.useEffect(function () {
    if (!may.current) return;
    var el = root.current;
    var host = mockyCuHostOf(el, scope);
    if (!el || !host) return;
    var raf = mockyCuFrame();
    var pool = [];
    for (var i = 0; i < count; i++) {
      var n = nodes.current[i];
      if (n) pool.push({ el: n, img: shape === 'image' ? n.firstChild : null, t: 0, n: 0, x: 0, y: 0, sc: 1, len: 1, ang: 0, on: false });
    }
    if (!pool.length) return;
    var unclaim = mockyCuClaim(host, scope);
    /* Decoded before the first spawn, or the first pictures pop in blank. */
    var warm = [];
    if (shape === 'image') for (var im = 0; im < images.length; im++) { var pre = new Image(); pre.src = images[im]; warm.push(pre); }
    var head = 0, seq = 0, running = 0, lx = null, ly = null, lt = 0, speed = 0, carry = 0;

    var frame = function (now) {
      running = 0;
      var any = false;
      for (var k = 0; k < pool.length; k++) {
        var nd = pool[k];
        if (!nd.on) continue;
        var age = (now - nd.t) / life;
        if (age >= 1) { nd.on = false; nd.el.style.opacity = '0'; continue; }
        any = true;
        /* How old a mark is is a time AND a place in the queue. A pool that is
           recycled every few hundred ms never lets a mark reach its exit by the
           clock, so a moving pointer drew a solid bar with a hard-cut end: the
           exit follows whichever has gone further, and the oldest mark is always
           the one that has nearly gone. */
        var a = Math.max(age, (seq - 1 - nd.n) / pool.length);
        var enter = mockyCuOut(Math.min(1, age / 0.12));
        var x = Math.max(0, (a - 0.3) / 0.7);
        x = x * x;
        var sc = nd.sc * (0.55 + 0.45 * enter) * (exitMode === 'fade' ? 1 : 1 - 0.85 * x);
        var op = enter * (exitMode === 'shrink' ? 1 - x * x * x : 1 - x);
        nd.el.style.opacity = op.toFixed(3);
        nd.el.style.transform = 'translate3d(' + (nd.x - w / 2).toFixed(1) + 'px,' + (nd.y - h / 2).toFixed(1) + 'px,0) rotate(' + nd.ang.toFixed(1) + 'deg) scale(' + (sc * nd.len).toFixed(3) + ',' + sc.toFixed(3) + ')';
      }
      if (any) running = raf(frame);
    };
    var spawn = function (x, y, ang) {
      var nd = pool[head];
      head = (head + 1) % pool.length;
      var v = Math.min(1, speed / 1.4);
      nd.on = true; nd.t = performance.now(); nd.n = seq; nd.x = x; nd.y = y;
      nd.sc = velocity ? 0.5 + 0.95 * v : 1;
      /* A faster pointer stretches a mark along its heading; a picture only
         grows, because a stretched photograph is a broken one. */
      nd.len = velocity && shape !== 'image' ? 1 + 1.9 * v : 1;
      nd.ang = shape === 'image' ? ((seq * 53) % 9) - 4 : (velocity ? ang : 0);
      if (nd.img) {
        var url = images[seq % images.length];
        if (nd.img.getAttribute('src') !== url) nd.img.setAttribute('src', url);
      }
      seq++;
      nd.el.style.zIndex = String(seq);
      if (!running) running = raf(frame);
    };
    var onMove = function (e) {
      var o = mockyCuOrigin(el, scope);
      var x = e.clientX - o.l, y = e.clientY - o.t;
      var now = performance.now();
      if (lx === null) { lx = x; ly = y; lt = now; carry = 0; return; }
      var dx = x - lx, dy = y - ly;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 0.5) return;
      var inst = dist / Math.max(8, now - lt);
      speed += (inst - speed) * 0.35;
      var ang = Math.atan2(dy, dx) * 180 / Math.PI;
      carry += dist;
      var made = 0;
      /* Stamped along the path, not at the event: a fast pointer reports a few
         points a long way apart, and a trail drawn from them is a row of gaps. */
      while (carry >= spacing && made < 8) {
        carry -= spacing;
        var f = 1 - carry / dist;
        spawn(lx + dx * f, ly + dy * f, ang);
        made++;
      }
      if (made === 8) carry = 0;
      lx = x; ly = y; lt = now;
    };
    var off = mockyCuWatch(host, { move: onMove, leave: function () { lx = null; speed = 0; carry = 0; } });
    return function () {
      off(); unclaim(); mockyCuCancel(running); running = 0;
      for (var c = 0; c < pool.length; c++) pool[c].el.style.opacity = '0';
      pool = []; warm = [];
    };
  }, [may.current, shape, key, size, aspect, count, life, spacing, scope, exitMode, velocity]);

  if (!may.current) return null;
  var els = [];
  for (var i = 0; i < count; i++) {
    var st = { position: 'absolute', left: 0, top: 0, width: w, height: h, opacity: 0, willChange: 'transform, opacity', boxSizing: 'border-box' };
    var kids = null;
    if (shape === 'dot') { st.borderRadius = '50%'; st.background = color; }
    else if (shape === 'ring') { st.borderRadius = '50%'; st.border = Math.max(1.5, size / 14) + 'px solid ' + color; }
    else if (shape === 'square') { st.borderRadius = 2; st.background = color; }
    else {
      st.borderRadius = Math.max(2, size / 24); st.overflow = 'hidden';
      kids = React.createElement('img', { src: images[i % images.length], alt: '', draggable: false, style: { display: 'block', width: '100%', height: '100%', objectFit: 'cover' } });
    }
    els.push(React.createElement('div', { key: i, ref: (function (idx) { return function (n) { nodes.current[idx] = n; }; })(i), style: st }, kids));
  }
  var ported = scope === 'page' && layer === 'over';
  var out = React.createElement('div', { ref: root, 'aria-hidden': true, 'data-mocky-cursor': 'trail', className: p.className, style: Object.assign(mockyCuLayerStyle(scope, layer), ported && inkHook[1] ? { color: inkHook[1] } : null, p.style) }, els);
  /* Only an overlay ABOVE the page leaves the tree: "under" must stay among the
     content it is behind, and corrects for its ancestors by reading its origin. */
  return ported ? React.createElement(React.Fragment, null, mockyCuInkMark(inkHook[0]), mockyCuPortal(out)) : out;
};

/* ---------- AnimatedCursorFollow ---------- */

var AnimatedCursorFollow = function (props) {
  var p = props || {};
  var kids = React.Children.toArray(p.children).slice(0, 12);
  var count = kids.length || Math.round(mockyCuNum(p.count, 1, 12, 5));
  var size = mockyCuNum(p.size, 4, 200, 16);
  var stiffness = mockyCuNum(p.stiffness, 8, 1500, 420);
  var falloff = mockyCuNum(p.falloff, 0.3, 1, 0.62);
  var bounce = mockyCuNum(p.bounce, 0, 0.7, 0.12);
  var chain = !!p.chain;
  var replace = !!p.replaceCursor;
  var scope = mockyCuPick(p.scope, mockyCuScopes, 'page');
  var layer = mockyCuPick(p.layer, mockyCuLayers, 'over');
  var ox = Array.isArray(p.offset) ? mockyCuNum(p.offset[0], -400, 400, 0) : 0;
  var oy = Array.isArray(p.offset) ? mockyCuNum(p.offset[1], -400, 400, 0) : 0;
  var color = p.color || 'currentColor';

  var may = React.useRef(null);
  if (may.current === null) may.current = mockyCuLive();
  var root = React.useRef(null);
  var nodes = React.useRef([]);
  var inkHook = mockyCuUseInk();

  React.useEffect(function () {
    if (!may.current) return;
    var el = root.current;
    var host = mockyCuHostOf(el, scope);
    if (!el || !host) return;
    var raf = mockyCuFrame();
    var fl = [];
    for (var i = 0; i < count; i++) {
      if (!nodes.current[i]) continue;
      /* A chain tapers more gently: each link already inherits its leader's lag. */
      fl.push({ el: nodes.current[i], x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, sp: mockyCuSpring(stiffness * Math.pow(chain ? Math.sqrt(falloff) : falloff, i), bounce) });
    }
    if (!fl.length) return;
    var unclaim = mockyCuClaim(host, scope);
    var px = 0, py = 0, shown = false, running = 0, last = 0;
    var showAll = function (on) { for (var k = 0; k < fl.length; k++) fl[k].el.style.opacity = on ? '1' : '0'; };
    var frame = function (now) {
      running = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      var settled = true;
      for (var k = 0; k < fl.length; k++) {
        var f = fl[k];
        var tx = chain && k > 0 ? fl[k - 1].x.x : px;
        var ty = chain && k > 0 ? fl[k - 1].y.x : py;
        mockyCuStep(f.x, tx, f.sp, dt);
        mockyCuStep(f.y, ty, f.sp, dt);
        if (!mockyCuRest(f.x, tx, 0.05) || !mockyCuRest(f.y, ty, 0.05)) settled = false;
        f.el.style.transform = 'translate3d(' + (f.x.x + ox).toFixed(2) + 'px,' + (f.y.x + oy).toFixed(2) + 'px,0)';
      }
      if (settled) last = 0; else running = raf(frame);
    };
    var onMove = function (e) {
      var o = mockyCuOrigin(el, scope);
      px = e.clientX - o.l; py = e.clientY - o.t;
      if (!shown) {
        /* Born at the pointer. A follower that flies in from the corner of the
           window says "something is loading", not "I follow you". */
        shown = true;
        for (var k = 0; k < fl.length; k++) { fl[k].x.x = px; fl[k].y.x = py; fl[k].x.v = 0; fl[k].y.v = 0; }
        showAll(true);
      }
      if (!running) running = raf(frame);
    };
    var offCursor = replace ? mockyCuHideCursor('*') : null;
    var off = mockyCuWatch(host, { move: onMove, leave: function () { shown = false; showAll(false); } });
    return function () { off(); unclaim(); mockyCuCancel(running); running = 0; if (offCursor) offCursor(); showAll(false); };
  }, [may.current, count, stiffness, falloff, bounce, chain, replace, scope, ox, oy]);

  if (!may.current) return null;
  var els = [];
  for (var i = 0; i < count; i++) {
    var s = size * (kids.length ? 1 : 1 - 0.56 * i / count);
    var inner = kids.length
      ? kids[i]
      : React.createElement('div', { style: { width: s, height: s, borderRadius: '50%', background: color, opacity: 1 - 0.5 * i / count } });
    els.push(React.createElement('div', { key: i, ref: (function (idx) { return function (n) { nodes.current[idx] = n; }; })(i), style: { position: 'absolute', left: 0, top: 0, opacity: 0, transition: 'opacity 200ms ease', willChange: 'transform', zIndex: count - i } },
      React.createElement('div', { style: { transform: 'translate(-50%,-50%)' } }, inner)));
  }
  var ported = scope === 'page' && layer === 'over';
  var out = React.createElement('div', { ref: root, 'aria-hidden': true, 'data-mocky-cursor': 'follow', className: p.className, style: Object.assign(mockyCuLayerStyle(scope, layer), ported && inkHook[1] ? { color: inkHook[1] } : null, p.style) }, els);
  return ported ? React.createElement(React.Fragment, null, mockyCuInkMark(inkHook[0]), mockyCuPortal(out)) : out;
};

/* ---------- AnimatedCursorSnap ---------- */

var mockyCuRadiusOf = function (el, w, h, fallback) {
  var r = fallback;
  try {
    var raw = getComputedStyle(el).borderTopLeftRadius || '';
    var n = parseFloat(raw);
    if (isFinite(n)) r = raw.indexOf('%') >= 0 ? n / 100 * Math.min(w, h) : n;
  } catch (e) {}
  return Math.max(0, Math.min(r, Math.min(w, h) / 2));
};

var AnimatedCursorSnap = function (props) {
  var p = props || {};
  var shape = mockyCuPick(p.shape, mockyCuSnapShapes, 'blob');
  var may = React.useRef(null);
  if (may.current === null) may.current = mockyCuServe();
  var root = React.useRef(null), blob = React.useRef(null), dot = React.useRef(null);
  var opts = React.useRef(p);
  opts.current = p;

  React.useEffect(function () {
    if (!may.current) return;
    var bl = blob.current, dt0 = dot.current;
    if (!bl) return;
    /* Two of them would hide the cursor twice and draw two blobs: the first one
       mounted owns the pointer. */
    if (window.__mockyCuSnapOwner && window.__mockyCuSnapOwner.isConnected) return;
    window.__mockyCuSnapOwner = bl;
    var raf = mockyCuFrame();
    var brackets = shape === 'brackets';
    var S = { x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, w: { x: 0, v: 0 }, h: { x: 0, v: 0 }, r: { x: 0, v: 0 }, a: { x: 0, v: 0 }, dx: { x: 0, v: 0 }, dy: { x: 0, v: 0 } };
    var px = -999, py = -999, shown = false, pressed = false, onText = false, jump = true;
    var cur = null, rel = [], lastEl = null, seenT, running = 0, last = 0, dirty = false, sampleX = -999, sampleY = -999;
    var o = function () { return opts.current || {}; };
    var sel = function () {
      return '[data-cursor-snap]' + (o().auto === false ? '' : ',a[href],button:not([disabled]),[role="button"],summary');
    };
    /* The nudge is driven by the SAME kind of spring as the blob, frame by
       frame, and not by a CSS transition: two curves (a spring against a 220 ms
       cubic-bezier) left the halo and the button visibly disagreeing for a few
       frames on every arrival. A released element keeps springing home. */
    /* Another writer of the element's translate (the magnetic preset, a page's own
       script) owns it the moment its value is not the one WE last wrote: handing
       back a value saved before it started would leave the element displaced for
       good. */
    var give = function (el, prev, w) {
      if (w == null || el.style.translate === w) el.style.translate = prev;
    };
    /* What we wrote is remembered as the browser hands it BACK, never as the
       string we built: the CSSOM serialises '7.00px 0.40px' as '7px 0.4px', so a
       comparison with our own text read every frame whose numbers end in a zero
       (the maxShift clamp, always) as another writer — the nudge froze, the
       release gave nothing back, and the element stayed offset for good. */
    var put = function (el, x, y) {
      el.style.translate = x.toFixed(2) + 'px ' + y.toFixed(2) + 'px';
      return el.style.translate;
    };
    var leaveTarget = function () {
      if (!cur) return;
      if (cur.nudge) {
        if (mockyCuInstant()) give(cur.el, cur.prev, cur.w);
        else rel.push({ el: cur.el, prev: cur.prev, sx: cur.sx, sy: cur.sy, w: cur.w });
      }
      cur = null;
    };
    var measure = function () {
      if (!cur) return;
      var r = cur.el.getBoundingClientRect();
      /* The nudge is part of what the box reports; the blob wants the box the
         element would have where it was put. */
      cur.base = { left: r.left - cur.nx, top: r.top - cur.ny, width: r.width, height: r.height };
    };
    var enter = function (el) {
      var r = el.getBoundingClientRect();
      var explicit = el.hasAttribute('data-cursor-snap');
      /* A card-sized link is a region, not a button: morphing the pointer into
         half the page reads as the page lurching. Tag it to force it. */
      if (!explicit && (r.width > 520 || r.height > 360)) return false;
      var cs = getComputedStyle(el);
      /* An element inside an AnimatedCursorTarget already leans by that
         component's hand: both writing the same inline translate would restore
         a stale value. The blob follows it instead (live), and Snap does not push. */
      var back = null;
      for (var j = 0; j < rel.length; j++) if (rel[j].el === el) { back = rel.splice(j, 1)[0]; break; }
      /* An element already moved by someone else's hand (a lean written before the
         pointer's first move here reached us) is followed, not pushed. */
      var tr = el.style.translate;
      var foreign = back ? (back.w != null && tr !== back.w) : (tr !== '' && !/^0(px)?( 0(px)?)?$/.test(tr));
      var live = !!(el.closest && el.closest('[data-mocky-cu-target]')) || foreign;
      var nudges = cs.display !== 'inline' && !live && !mockyCuInstant();
      cur = {
        el: el, prev: back ? back.prev : el.style.translate, nx: back ? back.sx.x : 0, ny: back ? back.sy.x : 0,
        sx: back ? back.sx : { x: 0, v: 0 }, sy: back ? back.sy : { x: 0, v: 0 }, gx: 0, gy: 0, w: back && !foreign ? back.w : null,
        nudge: nudges, live: live, inline: cs.display === 'inline',
        base: { left: r.left, top: r.top, width: r.width, height: r.height }, r: mockyCuRadiusOf(el, r.width, r.height, +o().radius || 10), ink: cs.color
      };
      return true;
    };
    /* The ink of the PAGE around the element, never the element's own: a white
       label on a purple button would make a white halo on a white page, which
       is no halo. The parent's text colour is what the surroundings are read in. */
    var inkOf = function (el, tgt) {
      var c = o().color;
      if (c) return c;
      /* Measured against what is painted behind, not read off the text colour: a
         page that never styles <body> has the UA's black there, and a black
         pointer on a dark page is no pointer. */
      try { return mockyCuPageInk(px, py, tgt, tgt ? (tgt.parentElement || tgt) : el); } catch (e) { return '#ffffff'; }
    };
    /* The system pointer is one ink with a hairline of the other, so it reads on
       anything; the ink is measured at the point, and a picture cannot be
       measured. The hairline is what makes the pointer survive a wrong guess. */
    var paint = function (css) {
      var rim = mockyCuOnInk(mockyCuRgb(css)) === '#ffffff' ? 'rgba(255,255,255,0.85)' : 'rgba(10,10,10,0.7)';
      if (brackets) {
        for (var k = 0; k < bl.children.length; k++) bl.children[k].style.borderColor = css;
        bl.style.filter = 'drop-shadow(0 0 1px ' + rim + ')';
        if (dt0) { dt0.style.background = css; dt0.style.boxShadow = '0 0 0 1px ' + rim; }
      } else { bl.style.background = css; bl.style.boxShadow = '0 0 0 1px ' + rim; }
    };
    var evaluate = function (el) {
      var t = el && el.closest ? el.closest(sel()) : null;
      if (t && t.getAttribute('data-cursor-snap') === 'off') t = null;
      onText = mockyCuIsText(el);
      /* Asked once per change of target, not once per move: a card-sized link
         that is refused would otherwise be measured on every pixel. */
      if (t !== seenT || (cur && !cur.el.isConnected)) {
        seenT = t;
        leaveTarget();
        if (t && !onText) enter(t);
      }
      if (el !== lastEl || Math.abs(px - sampleX) + Math.abs(py - sampleY) > 120) {
        lastEl = el; sampleX = px; sampleY = py;
        paint(inkOf(el, cur ? cur.el : null));
      }
    };
    var nudge = function () {
      if (!cur || !cur.nudge) return;
      var pull = mockyCuNum(o().pull, 0, 0.5, 0.14), mx = mockyCuNum(o().maxShift, 0, 20, 7);
      var cx = cur.base.left + cur.base.width / 2, cy = cur.base.top + cur.base.height / 2;
      cur.gx = Math.max(-mx, Math.min(mx, (px - cx) * pull));
      cur.gy = Math.max(-mx, Math.min(mx, (py - cy) * pull));
    };
    var targets = function () {
      var size = mockyCuNum(o().size, 8, 120, brackets ? 16 : 30), pad = mockyCuNum(o().pad, 0, 24, brackets ? 7 : 8);
      var op = mockyCuNum(o().opacity, 0.04, 0.6, 0.14);
      var t = {};
      if (cur && !onText) {
        var b = cur.base, sc = pressed ? 0.96 : 1;
        var w = (b.width + 2 * pad) * sc, h = (b.height + 2 * pad) * sc;
        t.w = w; t.h = h;
        t.x = b.left + b.width / 2 + cur.nx - w / 2;
        t.y = b.top + b.height / 2 + cur.ny - h / 2;
        t.r = Math.min(cur.r + pad, Math.min(w, h) / 2);
        t.a = brackets ? 1 : op;
      } else {
        var s = size * (pressed ? 0.78 : 1);
        t.w = s; t.h = s; t.x = px - s / 2; t.y = py - s / 2; t.r = s / 2;
        t.a = brackets ? 0 : Math.min(0.85, op * 4);
      }
      if (!shown || onText) t.a = 0;
      return t;
    };
    var frame = function (now) {
      running = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      if (dirty) { dirty = false; measure(); nudge(); }
      if (cur && !cur.el.isConnected) { seenT = undefined; leaveTarget(); }
      var inst = mockyCuInstant();
      var spB = mockyCuSpring(mockyCuNum(o().stiffness, 80, 1500, 460), 0.1);
      var settled = true;
      if (cur && cur.live) {
        var pb = cur.base;
        measure();
        if (Math.abs(pb.left - cur.base.left) > 0.1 || Math.abs(pb.top - cur.base.top) > 0.1) settled = false;
      }
      if (cur && cur.nudge) {
        if (cur.w != null && cur.el.style.translate !== cur.w) {
          /* Someone else wrote it since our last frame: yield, follow it live. */
          cur.nudge = false; cur.live = true; cur.nx = 0; cur.ny = 0; settled = false;
        } else {
          mockyCuStep(cur.sx, cur.gx, spB, dt); mockyCuStep(cur.sy, cur.gy, spB, dt);
          cur.nx = cur.sx.x; cur.ny = cur.sy.x;
          cur.w = put(cur.el, cur.nx, cur.ny);
          if (!mockyCuRest(cur.sx, cur.gx, 0.02) || !mockyCuRest(cur.sy, cur.gy, 0.02)) settled = false;
        }
      }
      for (var ri = rel.length - 1; ri >= 0; ri--) {
        var rl = rel[ri];
        mockyCuStep(rl.sx, 0, spB, dt); mockyCuStep(rl.sy, 0, spB, dt);
        if (rl.w != null && rl.el.style.translate !== rl.w) { rel.splice(ri, 1); continue; }
        if (mockyCuRest(rl.sx, 0, 0.02) && mockyCuRest(rl.sy, 0, 0.02)) { rl.el.style.translate = rl.prev; rel.splice(ri, 1); }
        else { rl.w = put(rl.el, rl.sx.x, rl.sy.x); settled = false; }
      }
      var t = targets();
      var spA = mockyCuSpring(700, 0);
      var spD = mockyCuSpring(1400, 0);
      var keys = ['x', 'y', 'w', 'h', 'r', 'a'];
      for (var k = 0; k < keys.length; k++) {
        var c = keys[k];
        /* Born where it is wanted: the blob grows in place, it does not fly in
           from where the pointer last was. */
        if (inst || (jump && c !== 'a')) { S[c].x = t[c]; S[c].v = 0; }
        else {
          mockyCuStep(S[c], t[c], c === 'a' ? spA : spB, dt);
          if (!mockyCuRest(S[c], t[c], c === 'a' ? 0.004 : 0.25)) settled = false;
        }
      }
      if (inst) { S.a.x = t.a; }
      jump = false;
      if (dt0) {
        var tdx = px - 3, tdy = py - 3;
        if (inst) { S.dx.x = tdx; S.dy.x = tdy; }
        else {
          mockyCuStep(S.dx, tdx, spD, dt); mockyCuStep(S.dy, tdy, spD, dt);
          if (!mockyCuRest(S.dx, tdx, 0.2) || !mockyCuRest(S.dy, tdy, 0.2)) settled = false;
        }
        dt0.style.transform = 'translate3d(' + S.dx.x.toFixed(2) + 'px,' + S.dy.x.toFixed(2) + 'px,0)';
        dt0.style.opacity = shown && !onText ? '1' : '0';
      }
      /* Width, height and radius, not a scale: a non-uniform scale turns the
         corner radius into an ellipse, which is the one thing this must not do.
         The element is out of flow and childless, so the layout costs nothing. */
      bl.style.transform = 'translate3d(' + S.x.x.toFixed(2) + 'px,' + S.y.x.toFixed(2) + 'px,0)';
      bl.style.width = Math.max(0, S.w.x).toFixed(2) + 'px';
      bl.style.height = Math.max(0, S.h.x).toFixed(2) + 'px';
      bl.style.borderRadius = Math.max(0, S.r.x).toFixed(2) + 'px';
      bl.style.opacity = Math.max(0, Math.min(1, S.a.x)).toFixed(3);
      if (!settled) running = raf(frame); else last = 0;
    };
    var kick = function () { if (!running) running = raf(frame); };
    var rescan = function () {
      if (!shown || dead) return;
      var el = document.elementFromPoint(px, py);
      if (el) { evaluate(el); nudge(); }
      kick();
    };
    var offCss = mockyCuHideCursor('*');
    var timer = 0, stimer = 0, dead = false;
    var off = mockyCuWatch(window, {
      move: function (e) {
        px = e.clientX; py = e.clientY;
        if (!shown) { shown = true; jump = true; }
        evaluate(e.target);
        nudge();
        kick();
      },
      down: function () { pressed = true; kick(); },
      up: function () { pressed = false; kick(); },
      leave: function () { shown = false; pressed = false; seenT = undefined; lastEl = null; leaveTarget(); kick(); },
      scroll: function () { dirty = true; kick(); clearTimeout(stimer); stimer = setTimeout(rescan, 60); },
      resize: function () { dirty = true; kick(); }
    });
    var onClick = function () { clearTimeout(timer); timer = setTimeout(function () { dirty = true; rescan(); }, 90); };
    window.addEventListener('click', onClick, true);
    return function () {
      /* In this order: nothing may fire after the element it would write to has
         been handed back, and a rescan queued by a scroll 60 ms ago is exactly
         that. */
      dead = true;
      off(); offCss();
      window.removeEventListener('click', onClick, true);
      clearTimeout(timer); clearTimeout(stimer); mockyCuCancel(running); running = 0;
      if (cur && cur.nudge) give(cur.el, cur.prev, cur.w);
      cur = null;
      for (var i = 0; i < rel.length; i++) give(rel[i].el, rel[i].prev, rel[i].w);
      rel = [];
      if (window.__mockyCuSnapOwner === bl) window.__mockyCuSnapOwner = null;
    };
  }, [may.current, shape]);

  if (!may.current) return null;
  var corner = function (k, pos) {
    var base = { position: 'absolute', width: 9, height: 9, borderStyle: 'solid', borderColor: 'currentColor', borderWidth: 0 };
    return React.createElement('span', { key: k, style: Object.assign(base, pos) });
  };
  var kids = shape === 'brackets' ? [
    corner('a', { left: 0, top: 0, borderLeftWidth: 2, borderTopWidth: 2 }),
    corner('b', { right: 0, top: 0, borderRightWidth: 2, borderTopWidth: 2 }),
    corner('c', { left: 0, bottom: 0, borderLeftWidth: 2, borderBottomWidth: 2 }),
    corner('d', { right: 0, bottom: 0, borderRightWidth: 2, borderBottomWidth: 2 })
  ] : null;
  return mockyCuPortal(React.createElement('div', { ref: root, 'aria-hidden': true, 'data-mocky-cursor': 'snap', style: { position: 'fixed', left: 0, top: 0, right: 0, bottom: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 2147482000 } },
    React.createElement('div', { ref: blob, className: p.className, style: Object.assign({ position: 'absolute', left: 0, top: 0, width: 0, height: 0, opacity: 0, willChange: 'transform, width, height', background: shape === 'brackets' ? 'none' : 'currentColor' }, p.style) }, kids),
    shape === 'brackets' ? React.createElement('div', { ref: dot, style: { position: 'absolute', left: 0, top: 0, width: 6, height: 6, borderRadius: '50%', opacity: 0, background: 'currentColor', willChange: 'transform' } }) : null
  ));
};

/* ---------- AnimatedCursorLabel ---------- */

var AnimatedCursorLabel = function (props) {
  var p = props || {};
  var variant = mockyCuPick(p.variant, mockyCuLabelVariants, 'pill');
  var placement = mockyCuPick(p.placement, mockyCuLabelPlacements, 'center');
  var may = React.useRef(null);
  if (may.current === null) may.current = mockyCuServe();
  var st = React.useState('');
  var key = st[0], setKey = st[1];
  var root = React.useRef(null), pill = React.useRef(null);
  var inkHook = mockyCuUseInk();
  var opts = React.useRef(p);
  opts.current = p;

  React.useEffect(function () {
    if (!may.current) return;
    var pl = pill.current;
    if (!pl) return;
    if (window.__mockyCuLabelOwner && window.__mockyCuLabelOwner.isConnected) return;
    window.__mockyCuLabelOwner = pl;
    var raf = mockyCuFrame();
    var tx = -200, ty = -200, x = -200, y = -200, ptx = -200, vs = 0, rot = 0, offX = 16, offY = 16, flipX = false, flipY = false;
    var want = false, shown = false, running = 0, last = 0, current = '', lastT = null;
    var S = { x: 0, v: 0 };
    var o = function () { return opts.current || {}; };
    var evaluate = function (el) {
      var t = el && el.closest ? el.closest('[data-cursor-label]') : null;
      var k = t ? (t.getAttribute('data-cursor-label') || '') : '';
      if (mockyCuIsText(el)) k = '';
      want = !!k;
      if (want && k !== current) {
        current = k;
        setKey(k);
      }
      if (want && t && t !== lastT) {
        lastT = t;
        /* Read off the element it labels, so the pill has the contrast its
           surroundings have: ink on paper on a light section, the reverse on a
           dark one. */
        var ink = o().background || getComputedStyle(t).color;
        var rgb = o().background ? mockyCuRgb(o().background) : mockyCuRgb(ink);
        if (variant === 'pill') {
          pl.style.background = ink;
          pl.style.color = o().color || mockyCuOnInk(rgb);
        }
      }
    };
    var frame = function (now) {
      running = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      var inst = mockyCuInstant();
      var goal = want && shown ? 1 : 0;
      /* A card that hangs beside the pointer turns to the other side of it where
         the viewport ends: a preview picture cut by the edge is no preview. */
      var tgtX = 16, tgtY = 16;
      if (placement === 'beside') {
        var pw = pl.offsetWidth, ph = pl.offsetHeight;
        flipX = tx + 16 + pw > window.innerWidth - 8 && tx - 16 - pw >= 8;
        flipY = ty + 16 + ph > window.innerHeight - 8 && ty - 16 - ph >= 8;
        tgtX = flipX ? -16 - pw : 16; tgtY = flipY ? -16 - ph : 16;
      }
      if (inst) { x = tx; y = ty; S.x = goal; S.v = 0; rot = 0; offX = tgtX; offY = tgtY; }
      else {
        var k = 1 - Math.exp(-mockyCuNum(o().follow, 4, 60, 16) * dt);
        /* A label that was hidden appears at the pointer, never on its way from
           wherever it last was. */
        if (S.x < 0.02 && goal) { x = tx; y = ty; offX = tgtX; offY = tgtY; }
        x += (tx - x) * k; y += (ty - y) * k;
        offX += (tgtX - offX) * (1 - Math.exp(-18 * dt)); offY += (tgtY - offY) * (1 - Math.exp(-18 * dt));
        mockyCuStep(S, goal, mockyCuSpring(520, 0.22), dt);
        /* The lean follows the pointer's speed in either placement; a card that
           hangs beside the pointer swings from the corner it is held by. */
        if (variant === 'bare') {
          /* The pointer's speed, smoothed, and not the sum of its movements: a sum
             stays at the clamp for as long as it takes to decay, which read as a
             card that would not settle. */
          vs += ((tx - ptx) / dt - vs) * (1 - Math.exp(-18 * dt));
          ptx = tx;
          rot += (Math.max(-14, Math.min(14, vs * 0.012)) - rot) * (1 - Math.exp(-14 * dt));
        }
      }
      var s = Math.max(0, S.x);
      var tf = placement === 'beside'
        ? 'translate3d(' + (x + offX).toFixed(1) + 'px,' + (y + offY).toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + s.toFixed(3) + ')'
        : 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + s.toFixed(3) + ') rotate(' + rot.toFixed(2) + 'deg)';
      pl.style.transform = tf;
      if (placement === 'beside') pl.style.transformOrigin = (flipX ? '100%' : '0') + ' ' + (flipY ? '100%' : '0');
      pl.style.opacity = Math.min(1, s * 1.6).toFixed(3);
      var moving = Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3 || Math.abs(rot) > 0.05 || Math.abs(vs) > 2 || Math.abs(tgtX - offX) > 0.3 || Math.abs(tgtY - offY) > 0.3;
      if (moving || !mockyCuRest(S, goal, 0.004)) running = raf(frame); else last = 0;
    };
    var kick = function () { if (!running) running = raf(frame); };
    var offCss = placement === 'center' ? mockyCuHideCursor('[data-cursor-label],[data-cursor-label] *') : null;
    var timer = 0, stimer = 0, dead = false;
    var rescan = function () {
      if (!shown || dead) return;
      var el = document.elementFromPoint(tx, ty);
      if (el) evaluate(el);
      kick();
    };
    var off = mockyCuWatch(window, {
      move: function (e) {
        if (!running) ptx = tx;
        tx = e.clientX; ty = e.clientY;
        shown = true;
        evaluate(e.target);
        kick();
      },
      leave: function () { shown = false; kick(); },
      scroll: function () { clearTimeout(stimer); stimer = setTimeout(rescan, 60); }
    });
    var onClick = function () { clearTimeout(timer); timer = setTimeout(rescan, 90); };
    window.addEventListener('click', onClick, true);
    return function () { dead = true; off(); if (offCss) offCss(); window.removeEventListener('click', onClick, true); clearTimeout(timer); clearTimeout(stimer); mockyCuCancel(running); running = 0; if (window.__mockyCuLabelOwner === pl) window.__mockyCuLabelOwner = null; };
  }, [may.current, variant, placement]);

  if (!may.current) return null;
  var picked = p.content && key && p.content[key] != null ? p.content[key] : key;
  var look = variant === 'pill'
    ? { padding: '0.7em 1.3em', borderRadius: 999, fontSize: 14, fontWeight: 600, lineHeight: 1, letterSpacing: '0.01em', boxShadow: '0 6px 22px rgba(0,0,0,0.22)' }
    : null;
  return React.createElement(React.Fragment, null, mockyCuInkMark(inkHook[0]), mockyCuPortal(React.createElement('div', { ref: root, 'aria-hidden': true, 'data-mocky-cursor': 'label', style: Object.assign({ position: 'fixed', left: 0, top: 0, right: 0, bottom: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 2147482000 }, inkHook[1] ? { color: inkHook[1] } : null) },
    React.createElement('div', { ref: pill, className: p.className, style: Object.assign({ position: 'absolute', left: 0, top: 0, whiteSpace: 'nowrap', opacity: 0, transform: 'translate3d(-200px,-200px,0) scale(0)', transformOrigin: placement === 'beside' ? '0 0' : '50% 50%', willChange: 'transform, opacity' }, look, p.style) }, picked)
  )));
};

/* ---------- AnimatedCursorTarget ---------- */

/* How strongly a pointer d px from the box edge, inside a reach of r, acts:
   one at the edge, nothing at the reach, and no kink at either end. */
var mockyCuFall = function (d, r) {
  if (d >= r) return 0;
  if (d <= 0) return 1;
  var u = d / r;
  return 1 - u * u * (3 - 2 * u);
};
/* How far, in px, from a box to a point (0 inside). */
var mockyCuGap = function (px, py, l, t, r, b) {
  var dx = Math.max(l - px, 0, px - r), dy = Math.max(t - py, 0, py - b);
  return Math.sqrt(dx * dx + dy * dy);
};

var AnimatedCursorTarget = function (props) {
  var p = props || {};
  var Tag = p.as || 'div';
  var reach = mockyCuNum(p.reach, 20, 600, 140);
  var strength = mockyCuNum(p.strength, 0.03, 0.9, 0.34);
  var depth = mockyCuNum(p.depth, 0, 1.5, 0.5);
  var max = mockyCuNum(p.max, 2, 120, 28);
  var tilt = mockyCuNum(p.tilt, 0, 20, 0);
  var stiffness = mockyCuNum(p.stiffness, 40, 800, 220);
  var bounce = mockyCuNum(p.bounce, 0, 0.7, 0.32);
  var may = React.useRef(null);
  if (may.current === null) may.current = mockyCuLive();
  var ref = React.useRef(null);

  React.useEffect(function () {
    if (!may.current) return;
    var node = ref.current;
    if (!node) return;
    node.setAttribute('data-mocky-cu-target', '');
    var raf = mockyCuFrame();
    var sp = mockyCuSpring(stiffness, bounce);
    var X = { x: 0, v: 0 }, Y = { x: 0, v: 0 }, goalX = 0, goalY = 0;
    var box = null, px = null, py = null, running = 0, last = 0;
    var prevTranslate = node.style.translate, prevRotate = node.style.rotate;
    var measure = function () {
      var r = node.getBoundingClientRect();
      /* Where the box would stand at rest: what is reported includes the lean. */
      box = { l: r.left - X.x, t: r.top - Y.x, r: r.right - X.x, b: r.bottom - Y.x, cx: r.left - X.x + r.width / 2, cy: r.top - Y.x + r.height / 2 };
    };
    var apply = function () {
      node.style.translate = X.x.toFixed(2) + 'px ' + Y.x.toFixed(2) + 'px';
      if (tilt) node.style.rotate = (Math.max(-tilt, Math.min(tilt, X.x * 0.35))).toFixed(2) + 'deg';
      for (var i = 0; i < node.children.length; i++) node.children[i].style.translate = (X.x * depth).toFixed(2) + 'px ' + (Y.x * depth).toFixed(2) + 'px';
    };
    var frame = function (now) {
      running = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      mockyCuStep(X, goalX, sp, dt);
      mockyCuStep(Y, goalY, sp, dt);
      apply();
      if (!mockyCuRest(X, goalX, 0.03) || !mockyCuRest(Y, goalY, 0.03)) running = raf(frame); else last = 0;
    };
    var aim = function () {
      if (!box || px === null) { goalX = 0; goalY = 0; return; }
      var w = mockyCuFall(mockyCuGap(px, py, box.l, box.t, box.r, box.b), reach);
      /* The children travel (1 + depth) times the shell, so the cap is spent on
         the farthest-travelling part: max is the most ANY of it moves. */
      var cap = max / (1 + depth);
      goalX = Math.max(-cap, Math.min(cap, (px - box.cx) * strength * w));
      goalY = Math.max(-cap, Math.min(cap, (py - box.cy) * strength * w));
    };
    var kick = function () { if (!running) running = raf(frame); };
    var remeasure = function () { measure(); aim(); kick(); };
    /* Read live, since a re-render may add one. The direct child ELEMENTS lean further than the shell: that is what makes
       a label sit in a button the way a magnet holds a filing. A wrapper would
       have replaced the author's own flex layout. */
    measure();
    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(remeasure) : null;
    if (ro) ro.observe(node);
    var off = mockyCuWatch(window, {
      move: function (e) {
        px = e.clientX; py = e.clientY;
        if (!box) measure();
        aim(); kick();
      },
      leave: function () { px = null; aim(); kick(); },
      scroll: remeasure,
      resize: remeasure
    });
    return function () {
      off(); mockyCuCancel(running); running = 0;
      node.removeAttribute('data-mocky-cu-target');
      if (ro) ro.disconnect();
      node.style.translate = prevTranslate; node.style.rotate = prevRotate;
      for (var i = 0; i < node.children.length; i++) node.children[i].style.translate = '';
    };
  }, [may.current, reach, strength, depth, max, tilt, stiffness, bounce]);

  var rest = {};
  for (var name in p) if (Object.prototype.hasOwnProperty.call(p, name) && ['as', 'reach', 'strength', 'depth', 'max', 'tilt', 'stiffness', 'bounce', 'children', 'className', 'style'].indexOf(name) < 0) rest[name] = p[name];
  return React.createElement(Tag, Object.assign(rest, { ref: ref, className: p.className, style: p.style }), p.children);
};

/* ---------- AnimatedCursorField ---------- */

var mockyCuFieldDefaults = {
  filings: { mark: 'line', op: 0.42 },
  push: { mark: 'dot', op: 0.5 },
  swell: { mark: 'dot', op: 0.38 },
  pixels: { mark: 'square', op: 0.07 }
};

/* Cells fit a box: as many as the gap allows, centred, and never more than the
   cap — a field of ten thousand nodes is a slideshow, so past the cap the gap
   grows instead. */
var mockyCuGrid = function (w, h, gap, max) {
  w = Math.max(1, w); h = Math.max(1, h);
  var g = Math.max(4, gap);
  var cols = Math.max(1, Math.floor(w / g)), rows = Math.max(1, Math.floor(h / g));
  while (cols * rows > max) {
    g *= 1.08;
    cols = Math.max(1, Math.floor(w / g)); rows = Math.max(1, Math.floor(h / g));
  }
  return { gap: g, cols: cols, rows: rows, ox: (w - (cols - 1) * g) / 2, oy: (h - (rows - 1) * g) / 2 };
};
/* The size of one mark, in px. */
var mockyCuMarkBox = function (mark, variant, gap, size, thick) {
  if (mark === 'line') return { w: size || gap * 0.62, h: thick };
  if (mark === 'plus') { var s = size || gap * 0.5; return { w: s, h: s }; }
  if (mark === 'square') { var q = size || (variant === 'pixels' ? gap - 2 : gap * 0.4); return { w: q, h: q }; }
  var d = size || Math.max(3, gap * 0.2);
  return { w: d, h: d };
};
/* Where one cell wants to be, for a pointer at (px, py) — or nothing, when the
   pointer is away. Pure, so a test can read every variant. The op field is the
   emphasis, 0 (at rest) to 1 (under the pointer). */
var mockyCuFieldTarget = function (variant, cx, cy, px, py, o) {
  var t = { ang: o.rest, sx: 1, sy: 1, dx: 0, dy: 0, op: 0 };
  if (px === null) return t;
  var ex = px - cx, ey = py - cy;
  var dist = Math.sqrt(ex * ex + ey * ey);
  if (dist >= o.radius) return t;
  var f = mockyCuFall(dist, o.radius) * o.strength;
  t.op = f;
  if (variant === 'filings') {
    /* A filing is a line with no head: 180 degrees apart is the same line, so
       the short way round is never more than a quarter turn. */
    var to = Math.atan2(ey, ex) * 180 / Math.PI;
    var delta = ((to - o.rest) % 180 + 270) % 180 - 90;
    t.ang = o.rest + delta * Math.min(1, f * 1.7);
    t.sx = 1 + 0.8 * f;
  } else if (variant === 'push') {
    if (dist > 0.5) {
      var mag = f * o.radius * 0.3;
      t.dx = -ex / dist * mag; t.dy = -ey / dist * mag;
    }
    t.sx = t.sy = 1 - 0.3 * f;
  } else if (variant === 'swell') {
    t.sx = t.sy = 1 + 1.7 * f;
  }
  return t;
};

var AnimatedCursorField = function (props) {
  var p = props || {};
  var Tag = p.as || 'div';
  var variant = mockyCuPick(p.variant, mockyCuFieldVariants, 'filings');
  var def = mockyCuFieldDefaults[variant];
  var mark = mockyCuPick(p.mark, mockyCuFieldMarks, def.mark);
  var gap0 = mockyCuNum(p.gap, 12, 120, variant === 'pixels' ? 26 : 30);
  var thick = mockyCuNum(p.thickness, 1, 6, 2);
  /* Only a filing has a direction to rest in; a swelling dot turned 45 degrees
     would be the same dot, and a swelling square would be a diamond by accident. */
  var rest = variant === 'filings' ? mockyCuNum(p.rest, -180, 180, 45) : 0;
  var base = mockyCuNum(p.opacity, 0.02, 1, def.op);
  var strength = mockyCuNum(p.strength, 0.2, 1, 1);
  var color = p.color || 'currentColor';
  var life = mockyCuNum(p.life, 150, 3000, 650);

  var may = React.useRef(null);
  if (may.current === null) may.current = mockyCuLive();
  var layer = React.useRef(null);
  var els = React.useRef([]);
  /* Until it is measured a field assumes a wide hero; the excess is clipped and
     the real grid replaces it before the first paint. */
  var sz = React.useState({ w: 1200, h: 640 });
  var size = sz[0], setSize = sz[1];
  var grid = mockyCuGrid(size.w, size.h, gap0, 1500);
  var box = mockyCuMarkBox(mark, variant, grid.gap, p.size ? mockyCuNum(p.size, 2, 120, 0) : 0, thick);
  var radius = mockyCuNum(p.radius, 60, 900, Math.max(120, grid.gap * 9));

  mockyCuUseLayout(function () {
    var node = layer.current;
    if (!node) return;
    var read = function () {
      var w = node.clientWidth, h = node.clientHeight;
      if (w > 0 && h > 0) setSize(function (s) { return Math.abs(s.w - w) < 1 && Math.abs(s.h - h) < 1 ? s : { w: w, h: h }; });
    };
    read();
    var ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(read) : null;
    if (ro) ro.observe(node); else window.addEventListener('resize', read);
    return function () { if (ro) ro.disconnect(); else window.removeEventListener('resize', read); };
  }, []);

  React.useEffect(function () {
    if (!may.current) return;
    var node = layer.current;
    if (!node) return;
    var raf = mockyCuFrame();
    var n = grid.cols * grid.rows;
    var cells = [];
    for (var i = 0; i < n; i++) {
      if (!els.current[i]) return;
      cells.push({ el: els.current[i], x: grid.ox + (i % grid.cols) * grid.gap, y: grid.oy + Math.floor(i / grid.cols) * grid.gap, ang: rest, sx: 1, sy: 1, dx: 0, dy: 0, op: 0, v: 0, tf: '', ops: '' });
    }
    var o = { radius: radius, rest: rest, strength: strength };
    var isAct = new Uint8Array(n), act = [];
    var rect = node.getBoundingClientRect(), stale = false;
    var px = null, py = null, lx = null, ly = null, moved = false, running = 0, last = 0;
    var rate = variant === 'swell' ? 14 : variant === 'push' ? 9 : 12;
    /* A layer per mark would be 1,500 of them promoted for good, which defeats
       layer squashing: only the marks that are moving get one. A swelling dot
       is promoted for its opacity alone, since a layer is rasterised once and
       then scaled, and the dot would blur as it grew. */
    var promote = variant === 'swell' ? 'opacity' : 'transform, opacity';
    var wake = function (i) { if (!isAct[i]) { isAct[i] = 1; act.push(i); cells[i].el.style.willChange = promote; } };
    var stamp = function (x, y) {
      var c = Math.round((x - grid.ox) / grid.gap), r = Math.round((y - grid.oy) / grid.gap);
      for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
        var cc = c + dc, rr = r + dr;
        if (cc < 0 || rr < 0 || cc >= grid.cols || rr >= grid.rows) continue;
        var cell = cells[rr * grid.cols + cc];
        var d = Math.sqrt((cell.x - x) * (cell.x - x) + (cell.y - y) * (cell.y - y));
        var hit = d < grid.gap * 0.62 ? 1 : (d < grid.gap * 1.1 ? 0.35 : 0);
        if (hit > cell.v) { cell.v = hit; wake(rr * grid.cols + cc); }
      }
    };
    var frame = function (now) {
      running = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      var k = 1 - Math.exp(-rate * dt);
      if (px !== null && variant !== 'pixels') {
        var c0 = Math.max(0, Math.floor((px - radius - grid.ox) / grid.gap)), c1 = Math.min(grid.cols - 1, Math.ceil((px + radius - grid.ox) / grid.gap));
        var r0 = Math.max(0, Math.floor((py - radius - grid.oy) / grid.gap)), r1 = Math.min(grid.rows - 1, Math.ceil((py + radius - grid.oy) / grid.gap));
        for (var rr = r0; rr <= r1; rr++) for (var cc = c0; cc <= c1; cc++) wake(rr * grid.cols + cc);
      }
      var changed = false, keep = [];
      for (var a = 0; a < act.length; a++) {
        var i = act[a], c = cells[i];
        var t = mockyCuFieldTarget(variant, c.x, c.y, variant === 'pixels' ? null : px, py, o);
        var emph;
        if (variant === 'pixels') {
          c.v = Math.max(0, c.v - dt / (life / 1000));
          emph = c.v;
        } else {
          c.ang += (t.ang - c.ang) * k; c.sx += (t.sx - c.sx) * k; c.sy += (t.sy - c.sy) * k;
          c.dx += (t.dx - c.dx) * k; c.dy += (t.dy - c.dy) * k; c.op += (t.op - c.op) * k;
          emph = c.op;
        }
        var tf = variant === 'pixels' ? '' : 'translate3d(' + c.dx.toFixed(1) + 'px,' + c.dy.toFixed(1) + 'px,0) rotate(' + c.ang.toFixed(1) + 'deg) scale(' + c.sx.toFixed(2) + ',' + c.sy.toFixed(2) + ')';
        /* Written at the precision an eye can tell apart: the tail of every ease
           changes the third decimal for dozens of frames, and each of those is a
           style write on a few hundred nodes in a painted layer. */
        var ops = (base + (1 - base) * Math.min(1, emph)).toFixed(2);
        if (tf !== c.tf) { c.tf = tf; c.el.style.transform = tf; changed = true; }
        if (ops !== c.ops) { c.ops = ops; c.el.style.opacity = ops; changed = true; }
        var settled = variant === 'pixels'
          ? c.v <= 0.001
          : t.op === 0 && Math.abs(c.ang - t.ang) < 0.15 && Math.abs(c.sx - 1) < 0.004 && Math.abs(c.dx) < 0.05 && Math.abs(c.dy) < 0.05 && c.op < 0.004;
        if (settled) {
          isAct[i] = 0;
          c.el.style.willChange = '';
          if (variant === 'pixels') { c.v = 0; c.el.style.opacity = base.toFixed(3); c.ops = base.toFixed(3); }
          else { c.ang = rest; c.sx = 1; c.sy = 1; c.dx = 0; c.dy = 0; c.op = 0; var rt = 'translate3d(0px,0px,0) rotate(' + rest + 'deg) scale(1,1)'; c.el.style.transform = rt; c.tf = rt; c.el.style.opacity = base.toFixed(3); c.ops = base.toFixed(3); }
        } else keep.push(i);
      }
      act = keep;
      /* A pointer resting in the field with every cell where it wants to be
         draws nothing: the loop ends, and the next move starts it again. */
      if (changed || moved) running = raf(frame); else last = 0;
      moved = false;
    };
    var kick = function () { if (!running) running = raf(frame); };
    var off = mockyCuWatch(window, {
      move: function (e) {
        if (stale) { rect = node.getBoundingClientRect(); stale = false; }
        var x = e.clientX - rect.left, y = e.clientY - rect.top;
        var near = x > -radius && y > -radius && x < rect.width + radius && y < rect.height + radius;
        if (!near) { if (px !== null) { px = null; moved = true; kick(); } lx = null; return; }
        if (variant === 'pixels') {
          var sx = lx === null ? x : lx, sy = ly === null ? y : ly;
          var dist = Math.sqrt((x - sx) * (x - sx) + (y - sy) * (y - sy));
          var steps = Math.max(1, Math.ceil(dist / (grid.gap * 0.5)));
          for (var s = 1; s <= steps; s++) stamp(sx + (x - sx) * s / steps, sy + (y - sy) * s / steps);
          lx = x; ly = y;
        }
        px = x; py = y; moved = true; kick();
      },
      leave: function () { px = null; lx = null; moved = true; kick(); },
      scroll: function () { stale = true; },
      resize: function () { stale = true; }
    });
    return function () { off(); mockyCuCancel(running); running = 0; };
  }, [may.current, variant, mark, grid.cols, grid.rows, grid.gap, grid.ox, grid.oy, radius, rest, strength, base, life]);

  var cellsOut = [];
  var n = grid.cols * grid.rows;
  var ink = color;
  for (var i = 0; i < n; i++) {
    var st = {
      position: 'absolute', left: grid.ox + (i % grid.cols) * grid.gap, top: grid.oy + Math.floor(i / grid.cols) * grid.gap,
      width: box.w, height: box.h, marginLeft: -box.w / 2, marginTop: -box.h / 2, opacity: base,
    };
    if (variant === 'filings') st.transform = 'rotate(' + rest + 'deg)';
    if (mark === 'line') { st.background = ink; st.borderRadius = thick; }
    else if (mark === 'dot') { st.background = ink; st.borderRadius = '50%'; }
    else if (mark === 'square') { st.background = ink; st.borderRadius = 1; }
    else { st.background = 'linear-gradient(' + ink + ',' + ink + ') center/100% ' + thick + 'px no-repeat, linear-gradient(' + ink + ',' + ink + ') center/' + thick + 'px 100% no-repeat'; }
    cellsOut.push(React.createElement('div', { key: i, ref: (function (idx) { return function (el) { els.current[idx] = el; }; })(i), style: st }));
  }
  var rest2 = {};
  for (var name in p) if (Object.prototype.hasOwnProperty.call(p, name) && ['as', 'variant', 'mark', 'gap', 'thickness', 'rest', 'opacity', 'strength', 'color', 'life', 'size', 'radius', 'children', 'className', 'style'].indexOf(name) < 0) rest2[name] = p[name];
  /* The cells sit at z-index -1 inside an isolated box: above the box's own
     background, below its in-flow content, with no wrapper that would replace
     the author's layout around the children. */
  /* The box must be a stacking context the CAPTURE also recognises: html2canvas
     ignores the isolation property, hoists a z-index of -1 to the page, and paints the
     marks behind the box's own background — an empty box in the thumbnail. A
     z-index of 0 on a positioned box is understood by every engine. A position
     or z-index the author gave in a class is left alone, since an inline one
     would beat it (a backdrop written absolute inset-0 must stay absolute). */
  var classes = typeof p.className === 'string' ? p.className.split(/\s+/) : [];
  var hasPos = classes.some(function (c) { return c === 'relative' || c === 'absolute' || c === 'fixed' || c === 'sticky'; });
  var hasZ = classes.some(function (c) { return /^-?z-/.test(c); });
  /* A box with no height of its own and nothing in it is a 0 px line: the field
     would draw nothing. A fallback is given only when the author sized it neither
     by class nor by style. */
  var sized = classes.some(function (c) { return /^(h-|min-h-|size-|aspect-|inset-|flex-1$|grow$|basis-)/.test(c.replace(/^[a-z0-9]+:/, '')); }) || (p.style && (p.style.height != null || p.style.minHeight != null || p.style.aspectRatio != null));
  var floor = !sized && !React.Children.count(p.children) ? { minHeight: 320 } : null;
  var shell = Object.assign({ isolation: 'isolate' }, hasPos ? null : { position: 'relative' }, hasZ ? null : { zIndex: 0 }, floor, p.style);
  return React.createElement(Tag, Object.assign(rest2, { className: p.className, style: shell }),
    React.createElement('div', { ref: layer, 'aria-hidden': true, 'data-mocky-cursor': 'field', style: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: -1, pointerEvents: 'none', overflow: 'hidden' } }, cellsOut),
    p.children
  );
};
`

export const CURSOR_EXPORTS = [
  'AnimatedCursorTrail',
  'AnimatedCursorFollow',
  'AnimatedCursorSnap',
  'AnimatedCursorLabel',
  'AnimatedCursorTarget',
  'AnimatedCursorField',
] as const

const quoted = (a: readonly string[]) => a.map((x) => `"${x}"`).join(', ')

export const CURSOR_COMPONENTS: CapabilityComponent[] = [
  {
    name: 'AnimatedCursorTrail',
    signature: '<AnimatedCursorTrail shape="image" images={[url1, url2, url3]} velocity scope="parent" size={120} life={1100} />',
    description:
      `Marks left behind the pointer, tapering and fading. Mouse only, decorative; render ONCE. \`shape\` is one of ${quoted(CURSOR_TRAIL_SHAPES)} ("image" needs \`images\`, an array of URLs you were GIVEN — never invent one — and cycles through them; without any it draws squares). \`velocity\` makes a faster pointer leave larger marks, stretched along its heading (pictures only grow). \`scope\` is "page" (default, the whole window) or "parent" (only over its parent element, made relative if it is not). \`size\` px, \`count\` (2–48, how many live at once), \`life\` ms, \`spacing\` px between marks, \`exit\` ${quoted(CURSOR_TRAIL_EXITS)}, \`color\` (default the text colour), \`layer\` ${quoted(CURSOR_LAYERS)} ("under" puts it behind your content: give the content \`relative z-10\`). Not with a centred Label (same point, same ink).`,
    tags: ['cursor', 'trail', 'pointer', 'mouse', 'hero', 'images', 'velocity'],
  },
  {
    name: 'AnimatedCursorFollow',
    signature: '<AnimatedCursorFollow stiffness={420} falloff={0.62} chain><div className="size-6 rounded-full bg-white" /></AnimatedCursorFollow>',
    description:
      'Elements that chase the pointer on springs, each softer than the last: a comet, a cursor with a lag. Mouse only, decorative; render once. With NO children it draws `count` (1–12, default 5) tapering dots in `color` and `size` px; each CHILD you give it (one per follower, up to 12) becomes a follower, centred on the point, so pass the same element several times for a chain. `stiffness` 8–1500 is the lead\'s spring and `falloff` (0.3–1) what each next one keeps; `bounce` 0–0.7 lets them overshoot. `chain` makes each follow the one before it (a snake) instead of the pointer. `offset={[x, y]}` shifts them, `scope` and `layer` as in AnimatedCursorTrail. `replaceCursor` hides the system cursor only when the lead IS the cursor, never with text fields. One soft light: AnimatedCursorGlow; a ring that changes with what it hovers: PointerRing. Not with a centred Label (same point, same ink).',
    tags: ['cursor', 'follow', 'spring', 'pointer', 'chain', 'comet'],
  },
  {
    name: 'AnimatedCursorSnap',
    signature: '<AnimatedCursorSnap shape="blob" pull={0.14} /> … <a data-cursor-snap href="#">Pricing</a>',
    description:
      `The iPad pointer: a soft translucent dot that, over a link or a button, morphs into that element's own rounded rectangle and nudges the element a few px towards the pointer. Render ONCE at the end, mouse only; it REPLACES the system cursor (not over text fields): when the page's feel is the point, never on a form-heavy app. Links, buttons and summaries snap by themselves (\`auto={false}\` limits it to elements marked \`data-cursor-snap\`; "off" excludes one and keeps the system cursor, as on sliders; a card-sized link snaps only if marked). \`shape\` is ${quoted(CURSOR_SNAP_SHAPES)} ("brackets" is a small dot with four corner marks that lock on the element). \`size\` (30), \`pad\` px around the element (8), \`opacity\` of the fill (0.14), \`pull\` 0–0.5 and \`maxShift\` px of the nudge, \`stiffness\`, \`color\` (default black or white, measured against what is under the pointer). Over <Animated preset="magnetic"> the halo follows, no double push. Never with PointerRing or a centred AnimatedCursorLabel.`,
    tags: ['cursor', 'ipad', 'ios', 'pointer', 'magnetic', 'snap', 'button', 'morph'],
  },
  {
    name: 'AnimatedCursorLabel',
    signature: '<AnimatedCursorLabel content={{ play: <PlayIcon /> }} /> … <figure data-cursor-label="View">…</figure>',
    description:
      `A pill that rides the pointer while it is over an element marked \`data-cursor-label="View"\` (the attribute's text is the label), scaling in and out. Render ONCE at the end, mouse only; the pill is an extra, the element keeps its accessible name. \`content\` maps a label to a node to show instead of the text (an icon, a small picture): \`data-cursor-label="play"\` with content={{ play: … }}. \`variant\` is ${quoted(CURSOR_LABEL_VARIANTS)} ("bare" has no chrome and leans with the pointer's speed, for a picture or an icon). \`placement\` is ${quoted(CURSOR_LABEL_PLACEMENTS)}: "center" hides the system cursor over labelled elements and the pill takes its place, "beside" keeps both. The pill takes the element's text colour as its fill; \`background\`, \`color\`, \`className\` override; \`follow\` is the tracking speed (16). A few big things (a project card, a video), never every link; rows that preview a picture: pictures in \`content\`, placement "beside" (it flips at the screen edge).`,
    tags: ['cursor', 'label', 'pill', 'pointer', 'view', 'hover', 'preview'],
  },
  {
    name: 'AnimatedCursorTarget',
    signature: '<AnimatedCursorTarget reach={140} strength={0.34} depth={0.5} className="inline-flex …"><button>…</button></AnimatedCursorTarget>',
    description:
      'A wrapper whose content leans towards the pointer BEFORE it arrives and wobbles back after: a call-to-action, a badge, a floating icon. Unlike <Animated preset="magnetic">, which reacts only once the pointer is over the element, this reacts from `reach` px away (20–600, default 140) with a smooth fall-off. `strength` 0.03–0.9 is how much of the distance it follows, `max` px caps the lean of ANY part (content included), `depth` 0–1.5 makes its direct child ELEMENTS lean further than the shell (the label inside a button), `tilt` 0–20 degrees turns it, `stiffness` and `bounce` tune the spring. `as` is the tag (default "div"); props reach it, children render normally. One or two per section.',
    tags: ['cursor', 'magnetic', 'button', 'attract', 'floating', 'proximity', 'cta'],
  },
  {
    name: 'AnimatedCursorField',
    signature: '<AnimatedCursorField variant="filings" mark="line" color="#a3a3a3" className="h-[420px] w-full">{content}</AnimatedCursorField>',
    description:
      `A decorative grid of small marks that reacts to the pointer, as a hero backdrop or a section on its own: it fills the box you size with className (give it a height), draws its marks in \`color\` (default the box's text colour, which children inherit: give them their own), and rests complete on touch, with animations off and in stills. Children are laid over it, in the layout you wrote. \`variant\` is ${quoted(CURSOR_FIELD_VARIANTS)}: "filings" lines that turn to point at the pointer, like iron filings on a magnet; "push" marks shoved away from it; "swell" marks that grow near it; "pixels" square cells that light up where it passes and fade. \`mark\` is ${quoted(CURSOR_FIELD_MARKS)}. \`gap\` px between marks (12–120, default 30; ~1,500 marks at most, the gap grows to fit), \`size\` px of a mark, \`thickness\`, \`radius\` of its reach, \`rest\` the resting angle of a line (default 45), \`opacity\` the resting opacity, \`strength\`, \`life\` ms of a pixel's fade. Keep text over it large.`,
    tags: ['cursor', 'grid', 'filings', 'magnetic', 'field', 'background', 'hover', 'pixels', 'bobble'],
  },
]
