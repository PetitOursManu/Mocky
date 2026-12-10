import type { CapabilityComponent } from '../types'

/**
 * Gestures and panels: the pieces that make a mockup feel like a phone app or a
 * desktop tool in the hand — a bottom sheet dragged between heights, a row
 * swiped open on its actions, a deck of cards thrown aside, a photo pinched,
 * a ⌘K palette, a right-click menu, a navigation bar whose panel morphs.
 *
 * WHY A PACK
 *
 * Each of these is a few hundred lines of physics and bookkeeping that a model
 * rewrites wrongly every time: a drag that also clicks the button it ended
 * over, a flick whose speed is read from the last two pointer events (zero on
 * a release that paused), a sheet that cannot be dragged down because its list
 * scrolls, a context menu cut off by the right edge, a submenu that closes as
 * the pointer crosses its neighbour on the way to it. The arithmetic lives
 * here, once; the model names a component and fills in its content.
 *
 * NO MOTION LIBRARY
 *
 * Everything moves with the small spring below (`mockyUgMotion`), the Web
 * Animations API or a CSS transition. `window.Motion` is not required: the
 * capture shell never loads it, and a gesture that only works when a script
 * arrived is a gesture that sometimes does nothing.
 *
 * THE STILL CONTRACT
 *
 * "Sans animation", prefers-reduced-motion, a hidden document and a capture
 * frame (`__mockyStill`) are read ONCE, at mount (`mockyUgUseStill`), and every
 * hook is called on every render whatever the answer (the hooks trap,
 * docs/muse/animations.md). Still does not mean dead: a sheet still drags, a
 * row still opens, a card is still thrown — each lands at once instead of
 * travelling. The first frame (a server render, the frame a capture keeps) is
 * always the complete resting state.
 *
 * Top level is `var` and function expressions only: every pack shares one
 * scope with the model's code, and a duplicate `const` there is a SyntaxError
 * that blanks the frame. Private names carry the `mockyUg` prefix.
 */
export const UiGesturesSource = String.raw`
/* ================= shared core ================= */

var mockyUgStill = function () {
  try {
    if (typeof window === 'undefined') return true;
    if (window.__mockyAnimations === false || window.__mockyStill) return true;
    if (typeof document !== 'undefined' && document.hidden) return true;
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) { return true; }
};
/* Decided once, at mount: a document that becomes hidden mid-session must not
   change which hooks run, nor stop a sheet half-way. */
var mockyUgUseStill = function () {
  var r = React.useRef(null);
  if (r.current === null) r.current = mockyUgStill();
  return r.current;
};
var mockyUgClamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
var mockyUgNum = function (v, lo, hi, d) {
  var n = typeof v === 'number' ? v : parseFloat(v);
  return isFinite(n) ? mockyUgClamp(n, lo, hi) : d;
};
var mockyUgLerp = function (a, b, t) { return a + (b - a) * t; };

/* iOS's rubber band: each pixel past the edge counts for less, and the result
   never reaches dim — so a pull can go on for ever without the panel leaving. */
var mockyUgRubber = function (over, dim, c) {
  if (!over) return 0;
  var k = c == null ? 0.55 : c, d = Math.max(1, dim), a = Math.abs(over);
  var r = (1 - 1 / (a * k / d + 1)) * d;
  return over < 0 ? -r : r;
};

/* One spring, integrated in 4 ms slices (semi-implicit Euler). Slices and not
   one step per frame: a throttled tab hands over 60 ms frames, and a stiff
   spring stepped that coarsely explodes instead of settling. */
var mockyUgStep = function (s, dt) {
  var left = Math.min(dt, 0.064);
  while (left > 1e-6) {
    var h = Math.min(left, 0.004);
    var a = -s.k * (s.x - s.to) - s.c * s.v;
    s.v += a * h;
    s.x += s.v * h;
    left -= h;
  }
  return s;
};
var mockyUgAtRest = function (s) {
  var e = s.eps || 0.05;
  return Math.abs(s.x - s.to) < e && Math.abs(s.v) < e * 20;
};

/* A set of named springs and one frame loop that runs only while one of them
   moves. jump() is a finger holding the value; to() lets it go, with the
   finger's velocity, so a release never starts from rest. Still: every to()
   lands at once and its callback runs at once. */
var mockyUgMotion = function (apply, still, idle) {
  var vals = {}, raf = 0, last = 0, done = {};
  var frame = function (now) {
    raf = 0;
    var dt = last ? Math.min(0.064, (now - last) / 1000) : 1 / 60;
    last = now;
    var moving = false, finished = [];
    for (var k in vals) {
      var s = vals[k];
      if (s.idle) continue;
      mockyUgStep(s, dt);
      if (mockyUgAtRest(s)) { s.x = s.to; s.v = 0; s.idle = true; if (done[k]) finished.push(k); }
      else moving = true;
    }
    try { apply(vals); } catch (e) {}
    for (var i = 0; i < finished.length; i++) {
      var f = done[finished[i]];
      delete done[finished[i]];
      if (f) f();
    }
    if (moving) raf = requestAnimationFrame(frame);
    else { last = 0; if (idle) { try { idle(); } catch (e) {} } }
  };
  var slot = function (k, x) {
    if (!vals[k]) vals[k] = { x: x, v: 0, to: x, k: 300, c: 30, idle: true };
    return vals[k];
  };
  return {
    vals: vals,
    get: function (k, d) { return vals[k] ? vals[k].x : d; },
    target: function (k, d) { return vals[k] ? vals[k].to : d; },
    moving: function () { return raf !== 0; },
    jump: function (k, x) {
      var s = slot(k, x);
      s.x = x; s.to = x; s.v = 0; s.idle = true;
      delete done[k];
    },
    to: function (k, x, o, cb) {
      o = o || {};
      var s = slot(k, o.from != null ? o.from : x);
      if (o.from != null) s.x = o.from;
      s.to = x;
      if (o.v != null) s.v = o.v;
      s.k = o.k || 380; s.c = o.c || 38; s.eps = o.eps || 0.05;
      delete done[k];
      if (still || mockyUgAtRest(s)) {
        s.x = x; s.v = 0; s.idle = true;
        try { apply(vals); } catch (e) {}
        if (cb) cb();
        return;
      }
      s.idle = false;
      if (cb) done[k] = cb;
      if (!raf) raf = requestAnimationFrame(frame);
    },
    paint: function () { try { apply(vals); } catch (e) {} },
    stop: function () {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; last = 0;
      for (var k in vals) { vals[k].to = vals[k].x; vals[k].v = 0; vals[k].idle = true; }
      done = {};
    }
  };
};
var mockyUgUseMotion = function (apply, still, idle) {
  var r = React.useRef(null);
  if (!r.current) r.current = mockyUgMotion(apply, still, idle);
  React.useEffect(function () { return function () { r.current.stop(); }; }, []);
  return r.current;
};

/* Speed over the last ~100 ms of a gesture, in px/s. Read from the last two
   events it is zero half the time (two events at one timestamp) and enormous
   the rest; and a finger that stopped before lifting has thrown nothing. */
var mockyUgTracker = function () {
  var pts = [];
  return {
    add: function (t, x, y) {
      pts.push([t, x, y]);
      while (pts.length > 2 && t - pts[0][0] > 100) pts.shift();
    },
    v: function (now) {
      if (pts.length < 2) return [0, 0];
      var a = pts[0], b = pts[pts.length - 1];
      if (now - b[0] > 90) return [0, 0];
      var dt = (b[0] - a[0]) / 1000;
      return dt > 0.004 ? [(b[1] - a[1]) / dt, (b[2] - a[2]) / dt] : [0, 0];
    }
  };
};
var mockyUgNow = function () { return typeof performance !== 'undefined' ? performance.now() : Date.now(); };

/* A drag must not also click what it ended over: the next click, in capture,
   anywhere, is eaten — once, and forgotten if none comes. */
var mockyUgSwallowClick = function () {
  var eat = function (e) { e.stopPropagation(); e.preventDefault(); off(); };
  var off = function () { window.removeEventListener('click', eat, true); };
  window.addEventListener('click', eat, true);
  setTimeout(off, 0);
};

/* A panel needs a ground of its own and the page's palette is unknown: white
   with dark ink, unless the className (or style) brings its own ground.
   A ground with no ink of its own is NOT given #18181b: that forced dark ink
   onto "bg-zinc-900" and every palette row on a dark page read black on
   black. It inherits instead (an overlay inherits the ink of the place it was
   written in, MockyUgLayer) and mockyUgInk measures it once painted. A ground
   that exists only under a variant ("dark:bg-zinc-900") gets white from a
   zero-specificity rule the class beats whenever it applies — inline white
   would have beaten the class in dark mode too. */
var mockyUgHas = function (className, re) { return re.test(' ' + (className || '') + ' '); };
var mockyUgOwnInk = function (className, style) {
  return !!(style && style.color) || mockyUgHas(className, /\stext-(?:white|black|inherit|current|\[|[a-z]+-\d)/);
};
var mockyUgOwnGround = function (className, style) {
  return !!(style && (style.background || style.backgroundColor)) || mockyUgHas(className, /\s(?:[\w-]+:)*bg-/);
};
var mockyUgSurface = function (className, style) {
  if (mockyUgOwnGround(className, style)) return {};
  var s = { background: '#ffffff' };
  if (!mockyUgOwnInk(className, style)) s.color = '#18181b';
  return s;
};
var mockyUgSurfaceAttrs = function (className, style) {
  if (!mockyUgOwnGround(className, style)) return null;
  var a = { 'data-ug-surface': '' };
  if (!mockyUgOwnInk(className, style)) a['data-ug-ink'] = '';
  return a;
};
/* WCAG contrast of the computed ink on the computed ground. A colour this
   cannot read (oklch, color()) or a ground that is mostly see-through is left
   alone: guessing there is worse than the page's own choice. */
var mockyUgRgb = function (s) {
  var m = /^rgba?\(([^)]*)\)$/.exec(String(s || '').trim());
  if (!m) return null;
  var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
  if (p.length < 3 || !(isFinite(p[0]) && isFinite(p[1]) && isFinite(p[2]))) return null;
  return [p[0], p[1], p[2], p.length > 3 && isFinite(p[3]) ? p[3] : 1];
};
var mockyUgContrast = function (a, b) {
  var lum = function (c) {
    var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  var x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/* The ink a ground needs: its own if it reads (4.5:1), else near-white or
   near-black, whichever reads better. Pure, so the tests can hold it. */
var mockyUgInkFor = function (ink, ground) {
  if (!ground || ground[3] < 0.6 || !ink) return null;
  if (mockyUgContrast(ink, ground) >= 4.5) return null;
  return mockyUgContrast([250, 250, 250], ground) >= mockyUgContrast([24, 24, 27], ground) ? '#fafafa' : '#18181b';
};
var mockyUgInk = function (el) {
  try {
    el.style.color = '';
    var cs = window.getComputedStyle(el);
    var fix = mockyUgInkFor(mockyUgRgb(cs.color), mockyUgRgb(cs.backgroundColor));
    if (fix) el.style.color = fix;
  } catch (e) {}
};
var mockyUgInkIn = function (root) {
  if (!root || !root.querySelectorAll) return;
  if (root.hasAttribute && root.hasAttribute('data-ug-ink')) mockyUgInk(root);
  var all = root.querySelectorAll('[data-ug-ink]');
  for (var i = 0; i < all.length; i++) mockyUgInk(all[i]);
};
/* After every commit, and again a few times once "key" changes: Tailwind's
   runtime writes a class's CSS a task AFTER the class first reaches the DOM,
   so the first measure of a bg-zinc-900 panel saw no ground at all. */
var mockyUgUseInk = function (ref, key) {
  React.useLayoutEffect(function () { mockyUgInkIn(ref.current); });
  React.useEffect(function () {
    var ts = [90, 400, 1300].map(function (ms) { return setTimeout(function () { mockyUgInkIn(ref.current); }, ms); });
    return function () { ts.forEach(clearTimeout); };
  }, [key]);
};
var MOCKY_UG_SHADOW = '0 0 0 1px rgba(127,127,127,0.16), 0 18px 48px -14px rgba(0,0,0,0.38)';
/* The thumbnail is html2canvas, which draws a panel's shadow as a pale band
   INSIDE it — a blurred one as a second nested card, and even a bare 1 px
   ring as a grey frame twenty pixels wide around a shrunken white face. In
   the capture shell a panel has no shadow at all: its own ground is edge
   enough, and a band across a palette reads as a broken one. */
var mockyUgCapture = function () {
  try { return typeof window !== 'undefined' && !!window.__mockyStill; } catch (e) { return false; }
};
var mockyUgShade = function (css) { return mockyUgCapture() ? 'none' : css; };
var MOCKY_UG_HILITE = 'rgba(127,127,127,0.16)';
var MOCKY_UG_LINE = 'rgba(127,127,127,0.22)';

/* Once per document: focus rings and the few keyframes, in one sheet. */
(function () {
  try {
    if (typeof document === 'undefined' || !document.head || document.getElementById('mocky-ug-css')) return;
    var st = document.createElement('style');
    st.id = 'mocky-ug-css';
    st.textContent =
      '[data-ug-focus]{outline:none}' +
      '[data-ug-focus]:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
      '[data-ug-ring]:focus-visible{outline:2px solid currentColor;outline-offset:-2px}' +
      '@media (hover:hover){[data-ug-press]:hover{background:rgba(127,127,127,0.12)}}' +
      '[data-ug-press]:active{transform:scale(0.94)}' +
      ':where([data-ug-surface]){background-color:#fff}';
    document.head.appendChild(st);
  } catch (e) {}
})();

/* An overlay is portalled to <body>: a fixed panel inside a transformed or
   clipped ancestor (an <Animated> wrapper, an overflow-hidden card) is placed
   and cut by that ancestor instead of the window. It wears the font of the
   place it was written in — Tailwind's font class sits on the page's wrapper,
   not on <body>, and a palette in the browser's serif reads as broken. Its
   INK too: a "bg-zinc-900" sheet written on a dark page expects the page's
   light text, and <body>'s is the browser's black. With no DOM (a server
   render) it is drawn in place, which is the same picture. */
var MockyUgLayer = function (props) {
  var anchor = React.useRef(null), layer = React.useRef(null);
  var f = React.useState(null);
  var font = f[0], setFont = f[1];
  /* Read again after Tailwind's runtime has written the page's classes: read
     once at mount, a sheet open from the first frame kept the serif and the
     black ink the page had before its CSS arrived. */
  var read = function () {
    try {
      var cs = window.getComputedStyle(anchor.current);
      setFont(function (o) {
        return o && o.fontFamily === cs.fontFamily && o.direction === cs.direction && o.color === cs.color ? o
          : { fontFamily: cs.fontFamily, direction: cs.direction, color: cs.color };
      });
    } catch (e) {}
  };
  React.useLayoutEffect(read, [props.show]);
  React.useEffect(function () {
    var ts = [60, 350, 1200].map(function (ms) { return setTimeout(read, ms); });
    return function () { ts.forEach(clearTimeout); };
  }, [props.show]);
  mockyUgUseInk(layer, props.show);
  var content = React.createElement('div', { ref: layer, 'data-mocky-ug-layer': '', style: font || undefined }, props.children);
  var portal = typeof ReactDOM !== 'undefined' && ReactDOM.createPortal && typeof document !== 'undefined' && document.body;
  return React.createElement(React.Fragment, null,
    React.createElement('span', { ref: anchor, hidden: true }),
    props.show ? (portal ? ReactDOM.createPortal(content, document.body) : content) : null);
};

/* The page behind a modal does not scroll; counted, so two overlays release it once. */
var mockyUgLocks = 0, mockyUgLockPrev = '';
var mockyUgLock = function (on) {
  try {
    var el = document.documentElement;
    if (on) { if (mockyUgLocks++ === 0) { mockyUgLockPrev = el.style.overflow; el.style.overflow = 'hidden'; } }
    else if (mockyUgLocks > 0 && --mockyUgLocks === 0) el.style.overflow = mockyUgLockPrev;
  } catch (e) {}
};
var MOCKY_UG_FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
var mockyUgTrap = function (e, root) {
  if (e.key !== 'Tab' || !root) return;
  var list = Array.prototype.filter.call(root.querySelectorAll(MOCKY_UG_FOCUSABLE), function (n) { return n.getClientRects().length > 0; });
  var a = document.activeElement;
  if (!list.length) { e.preventDefault(); root.focus(); return; }
  var first = list[0], last = list[list.length - 1];
  if (e.shiftKey && (a === first || a === root || !root.contains(a))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (a === last || !root.contains(a))) { e.preventDefault(); first.focus(); }
};
var mockyUgRefocus = function (el) {
  try { if (el && el.focus && document.contains(el)) el.focus({ preventScroll: true }); } catch (e) {}
};
/* id, data-* and aria-* reach the root: a page's own anchors, tests and
   labels must not vanish because the element is a kit component. */
var mockyUgPass = function (props, extra) {
  var out = {};
  for (var k in props) if (k === 'id' || /^(data|aria)-/.test(k)) out[k] = props[k];
  return Object.assign(out, extra);
};
var mockyUgIdOf = function (raw) { return 'ug' + String(raw).replace(/[^A-Za-z0-9_-]/g, ''); };

/* Open or closed, held by the parent (open + onOpenChange), or by the
   component (defaultOpen). A model writes open={open} and forgets the
   handler, or names it onClose: either way Escape must still close it — so a
   close the parent does not answer is held here until "open" changes again,
   and so is an open asked by a hotkey or a built-in trigger. */
var mockyUgUseOpen = function (props) {
  var controlled = props.open !== undefined;
  var own = React.useState(!!props.defaultOpen);
  var shut = React.useState(false);
  var forced = React.useState(false);
  var ref = React.useRef(props);
  ref.current = props;
  React.useEffect(function () { shut[1](false); forced[1](false); }, [props.open]);
  var isOpen = controlled ? ((!!props.open || forced[0]) && !shut[0]) : own[0];
  var set = React.useCallback(function (v) {
    var p = ref.current;
    if (typeof p.onOpenChange === 'function') p.onOpenChange(v);
    if (!v && typeof p.onClose === 'function') p.onClose();
    if (p.open === undefined) own[1](v);
    else if (!v) { shut[1](true); forced[1](false); }
    else { shut[1](false); forced[1](true); }
  }, []);
  return [isOpen, set];
};

/* ================= AnimatedSheet ================= */

/* A snap point as pixels of VISIBLE height: "40%" (or 0.4) of the window,
   320 (px), or "auto" — the content's own height, never above 92%. */
var mockyUgSnapPx = function (sp, vh, content) {
  if (sp === 'auto' || sp == null) return mockyUgClamp(content > 0 ? content : vh * 0.5, 80, vh * 0.92);
  if (typeof sp === 'number') return mockyUgClamp(sp <= 1 ? vh * sp : sp, 40, vh);
  var s = String(sp).trim(), n = parseFloat(s);
  if (!isFinite(n)) return vh * 0.5;
  return mockyUgClamp(/(%|vh)$/.test(s) ? vh * n / 100 : n, 40, vh);
};
/* The same as CSS, for the frame no script has measured (a server render). */
var mockyUgSnapCss = function (sp) {
  if (sp === 'auto' || sp == null) return 'auto';
  if (typeof sp === 'number') return sp <= 1 ? (sp * 100) + 'vh' : sp + 'px';
  var s = String(sp).trim(), n = parseFloat(s);
  if (!isFinite(n)) return 'auto';
  return /(%|vh)$/.test(s) ? n + 'vh' : n + 'px';
};
/* Where a release lands: the stop nearest to where the flick would carry it,
   and never against the flick — a quick flick down from the top must not land
   on the top again because it started close to it. y grows downwards. */
var mockyUgPickSnap = function (ys, y, v, project) {
  var p = y + v * (project == null ? 0.2 : project);
  var best = -1, bd = Infinity, i, d;
  for (i = 0; i < ys.length; i++) {
    if (v > 400 && ys[i] < y - 1) continue;
    if (v < -400 && ys[i] > y + 1) continue;
    d = Math.abs(ys[i] - p);
    if (d < bd) { bd = d; best = i; }
  }
  if (best < 0) for (i = 0; i < ys.length; i++) { d = Math.abs(ys[i] - p); if (d < bd) { bd = d; best = i; } }
  return best;
};
/* How dark the page behind gets: most of the dimming is spent reaching the
   lowest stop, the rest on the way to the highest, so a peeking sheet does
   not black out the page it peeks over. */
var mockyUgDim = function (visible, hs) {
  if (!(visible > 0) || !hs.length) return 0;
  var lo = Math.min.apply(null, hs), hi = Math.max.apply(null, hs);
  if (hi - lo < 1) return Math.min(1, visible / lo);
  if (visible <= lo) return 0.55 * visible / lo;
  return 0.55 + 0.45 * Math.min(1, (visible - lo) / (hi - lo));
};

var AnimatedSheet = function (props) {
  var still = mockyUgUseStill();
  var openPair = mockyUgUseOpen(props);
  var isOpen = openPair[0], setOpen = openPair[1];
  var points = Array.isArray(props.snapPoints) && props.snapPoints.length ? props.snapPoints.slice(0, 6) : ['auto'];
  var nPts = points.length;
  var snapS = React.useState(Math.round(mockyUgNum(props.defaultSnap, 0, nPts - 1, 0)));
  var snap = props.snap != null ? Math.round(mockyUgNum(props.snap, 0, nPts - 1, 0)) : snapS[0];
  var presentS = React.useState(isOpen);
  var present = presentS[0], setPresent = presentS[1];
  var modal = props.modal !== false;
  var dismissible = props.dismissible !== false;

  var panel = React.useRef(null), backdrop = React.useRef(null), scroller = React.useRef(null);
  var head = React.useRef(null), body = React.useRef(null);
  var geo = React.useRef(null);
  var live = React.useRef({ dragging: false, closing: false, prevFocus: null, snap: snap });
  live.current.snap = snap;
  var propsRef = React.useRef(props);
  propsRef.current = props;

  var eng = mockyUgUseMotion(function (v) {
    var g = geo.current;
    if (!g || !v.y) return;
    var y = v.y.x;
    if (panel.current) panel.current.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,0)';
    if (backdrop.current) backdrop.current.style.opacity = String(mockyUgDim(g.H - y, g.hs));
  }, still);

  /* Measured, never guessed: "auto" is the content's height, a percentage is
     of THIS window. Runs after every render, because the content (an input
     the visitor types in, a list that grows) is what "auto" follows. */
  var measure = function () {
    var p = panel.current;
    if (!p) return null;
    var vh = window.innerHeight || 800;
    var cs = window.getComputedStyle(p);
    var natural = (head.current ? head.current.offsetHeight : 0) + (body.current ? body.current.offsetHeight : 0) +
      (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    var hs = points.map(function (sp) { return mockyUgSnapPx(sp, vh, natural); });
    var H = Math.max.apply(null, hs);
    var g = { vh: vh, hs: hs, H: H, ys: hs.map(function (h) { return H - h; }), closed: H + 32 };
    /* The panel is ALWAYS the highest stop tall and slides down by H − h.
       Written only when H changed, it was undone by the render's own height
       the first time the snap moved down: a 45vh panel pushed 43vh lower,
       a handle's sliver left over a dimmed, locked page. Asserted every time. */
    if (p.style.height !== H + 'px') p.style.height = H + 'px';
    if (p.style.maxHeight) p.style.maxHeight = '';
    geo.current = g;
    return g;
  };

  var animateClosed = function (v) {
    var g = geo.current;
    live.current.closing = true;
    if (!g) { setPresent(false); return; }
    eng.to('y', g.closed, { v: v || 0, k: 420, c: 42, eps: 0.5 }, function () { setPresent(false); });
  };
  var requestClose = function (v) {
    if (live.current.closing) return;
    animateClosed(v);
    setOpen(false);
  };
  var goSnap = function (i, v) {
    var g = geo.current;
    if (!g) return;
    if (props.snap == null) snapS[1](i);
    if (typeof propsRef.current.onSnapChange === 'function' && i !== live.current.snap) propsRef.current.onSnapChange(i);
    live.current.snap = i;
    syncTouch();
    eng.to('y', g.ys[i], { v: v || 0, k: 380, c: 40, eps: 0.5 });
  };
  /* What a finger on the body does is decided by the browser at touchstart,
     from touch-action, before any listener runs. pan-y on a list that could
     not scroll (the default "auto" sheet, short content) handed every
     vertical drag to a scroll that did not exist: pointercancel, and the
     sheet could only be pulled down by its 24 px handle. So the list asks
     for the gesture only where it has one: scrollable, at the highest stop. */
  var syncTouch = function () {
    var sc = scroller.current;
    if (!sc) return;
    var ta = live.current.snap === live.current.topIdx && sc.scrollHeight > sc.clientHeight + 1 ? 'pan-y' : 'none';
    if (sc.style.touchAction !== ta) sc.style.touchAction = ta;
  };

  React.useEffect(function () {
    if (isOpen && !present) {
      live.current.closing = false;
      /* A sheet opens where it was designed to open, as a phone's does: closed
         from its highest stop, it came back at full height and hid the page
         the person had just been shown. */
      if (props.snap == null) snapS[1](Math.round(mockyUgNum(propsRef.current.defaultSnap, 0, nPts - 1, 0)));
      setPresent(true);
    }
    else if (!isOpen && present && !live.current.closing) animateClosed(0);
    else if (isOpen && present && live.current.closing) {
      /* Re-opened while it was still leaving: turn back from where it is. */
      live.current.closing = false;
      var g = geo.current;
      if (g) eng.to('y', g.ys[snap], { k: 380, c: 40, eps: 0.5 });
    }
  }, [isOpen, present]);

  /* Entrance: measured, put just below the window, then released upwards. */
  React.useLayoutEffect(function () {
    if (!present) return;
    var g = measure();
    if (!g) return;
    live.current.closing = false;
    if (still) eng.jump('y', g.ys[snap]);
    else eng.jump('y', g.closed);
    eng.paint();
    if (!still) eng.to('y', g.ys[snap], { k: 380, c: 40, eps: 0.5 });
    live.current.prevFocus = document.activeElement;
    try { panel.current.focus({ preventScroll: true }); } catch (e) {}
    if (modal) mockyUgLock(true);
    /* Only a real change moves it: a ResizeObserver also calls back once
       when it starts observing, and answering that with a jump cut the
       entrance down to a single frame. */
    var onResize = function () {
      var before = geo.current ? geo.current.ys[live.current.snap] : null;
      var g2 = measure();
      syncTouch();
      if (!g2 || live.current.dragging || live.current.closing) return;
      var y = g2.ys[live.current.snap];
      if (before == null || Math.abs(before - y) > 0.5) eng.to('y', y, { k: 380, c: 40, eps: 0.5 });
    };
    window.addEventListener('resize', onResize);
    var ro = typeof ResizeObserver !== 'undefined' && body.current ? new ResizeObserver(onResize) : null;
    if (ro) ro.observe(body.current);
    return function () {
      window.removeEventListener('resize', onResize);
      if (ro) ro.disconnect();
      eng.stop();
      geo.current = null;
      if (modal) mockyUgLock(false);
      mockyUgRefocus(live.current.prevFocus);
    };
  }, [present]);

  /* A parent that moves the snap itself, and content that changed height. */
  React.useLayoutEffect(function () {
    if (!present || live.current.dragging || live.current.closing) return;
    var before = geo.current;
    var g = measure();
    if (!g || !before) return;
    if (eng.target('y', 0) !== g.ys[snap]) eng.to('y', g.ys[snap], { k: 380, c: 40, eps: 0.5 });
  });
  React.useLayoutEffect(function () { if (present) syncTouch(); });

  /* pan-y at the highest stop still gives the browser a drag DOWN on a list
     already at its top — it overscrolls nothing (overscroll is contained)
     and cancels the pointer, so the sheet never follows. The first move of
     such a touch is refused while it still can be, and the sheet takes it. */
  React.useEffect(function () {
    var sc = scroller.current;
    if (!present || !sc) return;
    var t = null;
    var onStart = function (e) {
      t = e.touches && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, decided: false, own: false } : null;
    };
    var onMove = function (e) {
      if (!t || !e.touches || e.touches.length !== 1) return;
      if (!t.decided) {
        var dx = e.touches[0].clientX - t.x, dy = e.touches[0].clientY - t.y;
        if (!dx && !dy) return;
        t.decided = true;
        t.own = dy > 0 && Math.abs(dy) >= Math.abs(dx) && sc.scrollTop <= 0;
      }
      if ((t.own || live.current.dragging) && e.cancelable) e.preventDefault();
    };
    sc.addEventListener('touchstart', onStart, { passive: true });
    sc.addEventListener('touchmove', onMove, { passive: false });
    return function () {
      sc.removeEventListener('touchstart', onStart);
      sc.removeEventListener('touchmove', onMove);
    };
  }, [present]);

  var onPointerDown = function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var g = geo.current;
    if (!g || live.current.closing) return;
    var t = e.target;
    if (t && t.closest && t.closest('input,textarea,select,[contenteditable="true"],[data-no-drag]')) return;
    var sc = scroller.current;
    var inScroller = !!(sc && sc.contains(t) && sc.scrollHeight > sc.clientHeight + 1);
    var tr = mockyUgTracker();
    var d = { x0: e.clientX, y0: e.clientY, start: 0, live: false, id: e.pointerId };
    tr.add(mockyUgNow(), e.clientX, e.clientY);
    var top = Math.min.apply(null, g.ys), low = Math.max.apply(null, g.ys);
    var move = function (ev) {
      if (ev.pointerId !== d.id) return;
      var dx = ev.clientX - d.x0, dy = ev.clientY - d.y0;
      tr.add(mockyUgNow(), ev.clientX, ev.clientY);
      if (!d.live) {
        if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
        if (Math.abs(dx) > Math.abs(dy)) { end(); return; }
        var cur = eng.get('y', g.ys[snap]);
        /* The list scrolls first: up at the highest stop, or down while it is
           not back at its top. Anywhere else the whole sheet moves. */
        if (inScroller && ((dy < 0 && cur <= top + 1) || (dy > 0 && sc.scrollTop > 0))) { end(); return; }
        d.live = true;
        live.current.dragging = true;
        eng.stop();
        d.start = cur - dy;
        try { panel.current.setPointerCapture(d.id); } catch (er) {}
      }
      if (ev.cancelable) ev.preventDefault();
      var y = d.start + dy;
      if (y < top) y = top + mockyUgRubber(y - top, 120);
      if (!dismissible && y > low) y = low + mockyUgRubber(y - low, 120);
      eng.jump('y', y);
      eng.paint();
    };
    var end = function () {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    var up = function (ev) {
      if (ev.pointerId !== d.id) return;
      end();
      if (!d.live) return;
      live.current.dragging = false;
      mockyUgSwallowClick();
      var v = ev.type === 'pointercancel' ? 0 : tr.v(mockyUgNow())[1];
      var y = eng.get('y', 0);
      var stops = g.ys.slice();
      if (dismissible) stops.push(g.closed);
      var i = mockyUgPickSnap(stops, y, v);
      if (i === g.ys.length) requestClose(v);
      else goSnap(i, v);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  var onKeyDown = function (e) {
    if (e.key === 'Escape' && dismissible) { e.stopPropagation(); requestClose(0); return; }
    if (modal) mockyUgTrap(e, panel.current);
  };
  /* Stops in order of HEIGHT, whatever order they were written in: up is the
     next taller stop, never the next index. */
  var vh0 = 800;
  try { if (typeof window !== 'undefined' && window.innerHeight) vh0 = window.innerHeight; } catch (e) {}
  var estH = geo.current ? geo.current.hs : points.map(function (sp) { return mockyUgSnapPx(sp, vh0, vh0 * 0.5); });
  var order = estH.map(function (h, i) { return i; }).sort(function (a, b) { return estH[a] - estH[b] || a - b; });
  var onHandleKey = function (e) {
    var pos = order.indexOf(snap), next = -2;
    if (e.key === 'ArrowUp') next = order[Math.min(nPts - 1, pos + 1)];
    else if (e.key === 'ArrowDown') next = pos > 0 ? order[pos - 1] : -1;
    else if (e.key === 'Enter' || e.key === ' ') next = order[(pos + 1) % nPts];
    if (next === -2) return;
    e.preventDefault();
    if (next < 0) { if (dismissible) requestClose(0); return; }
    goSnap(next, 0);
  };

  /* The list may only take a touch gesture when it can scroll and the sheet is
     at its highest stop (syncTouch); elsewhere the finger moves the sheet. */
  var topIdx = order[nPts - 1];
  live.current.topIdx = topIdx;
  var className = props.className || '';
  var rounded = mockyUgHas(className, /\s(?:[\w-]+:)*rounded/);
  /* Before any measure (a server render, the capture's frame) the panel is
     drawn at its stop's own height, untransformed; once measured, the render
     repeats the measured height, so a snap change never writes a stop's
     height over it. */
  var staticH = mockyUgSnapCss(points[snap]);
  var measuredH = geo.current ? geo.current.H + 'px' : null;
  var panelStyle = Object.assign(
    { position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 2147482001, display: 'flex', flexDirection: 'column', height: measuredH || staticH, maxHeight: !measuredH && staticH === 'auto' ? '92vh' : undefined, boxShadow: mockyUgShade('0 -10px 40px -12px rgba(0,0,0,0.3)'), outline: 'none', willChange: 'transform', touchAction: 'none' },
    rounded ? null : { borderTopLeftRadius: 18, borderTopRightRadius: 18 },
    mockyUgSurface(className, props.style),
    props.style || null
  );
  /* The dim of the first frame, from heights and not from the index: a model
     that lists ["90%", "40%"] must not get the darkest dim on the low stop. */
  var staticDim = nPts < 2 ? 1 : mockyUgDim(estH[snap], estH);
  var handleLabel = props.handleLabel || 'Resize';
  var title = props.title;

  var sheet = present ? React.createElement(React.Fragment, null,
    modal ? React.createElement('div', {
      ref: backdrop, 'aria-hidden': true,
      onClick: dismissible ? function () { requestClose(0); } : undefined,
      style: { position: 'fixed', inset: 0, zIndex: 2147482000, background: 'rgba(0,0,0,0.5)', opacity: staticDim, touchAction: 'none' }
    }) : null,
    React.createElement('div', mockyUgPass(props, Object.assign({
      ref: panel, role: 'dialog', 'aria-modal': modal ? true : undefined, 'aria-label': props.label || (typeof title === 'string' ? title : undefined),
      tabIndex: -1, className: className || undefined, style: panelStyle,
      onPointerDown: onPointerDown, onKeyDown: onKeyDown, 'data-mocky-sheet': ''
    }, mockyUgSurfaceAttrs(className, props.style))),
      React.createElement('div', { ref: head, style: { flex: 'none', touchAction: 'none', cursor: 'grab' } },
        props.handle === false ? React.createElement('div', { style: { height: 10 } }) : React.createElement('button', {
          type: 'button', 'aria-label': handleLabel, onKeyDown: onHandleKey, 'data-ug-focus': '',
          style: { display: 'flex', width: '100%', height: 24, alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 0, padding: 0, cursor: 'grab', color: 'inherit', borderRadius: 999 }
        }, React.createElement('span', { 'aria-hidden': true, style: { width: 38, height: 5, borderRadius: 999, background: 'currentColor', opacity: 0.22 } })),
        title != null ? React.createElement('h2', { style: { margin: 0, padding: '4px 20px 10px', fontSize: 17, fontWeight: 600, lineHeight: 1.3, textAlign: 'center' } }, title) : null
      ),
      React.createElement('div', {
        ref: scroller,
        style: { flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', touchAction: 'none' }
      }, React.createElement('div', { ref: body, style: { paddingBottom: 'env(safe-area-inset-bottom, 0px)' } }, props.children)),
      /* Below the panel, the same ground: pulled past its highest stop it
         lifts off the bottom edge, and what shows there must be the sheet. */
      React.createElement('div', { 'aria-hidden': true, style: { position: 'absolute', left: 0, right: 0, top: '100%', height: '60vh', background: 'inherit' } })
    )
  ) : null;
  return React.createElement(MockyUgLayer, { show: present }, sheet);
};

/* ================= AnimatedSwipeRow ================= */

var MOCKY_UG_TONES = { danger: '#e5484d', warning: '#f5a524', success: '#30a46c', accent: '#3e63dd', neutral: '#8b8d98' };
/* One open row per group: opening one closes the last. */
var mockyUgRows = {};

/* The inner edge of each action, measured from the row's edge, for a reveal
   of r px: the buttons share it evenly, and on a full swipe the first one
   (the primary) grows over the others by c ∈ [0, 1]. */
var mockyUgRowEdges = function (r, n, c) {
  var out = [];
  for (var i = 0; i < n; i++) out.push(r * (i + 1) / n);
  if (n) out[0] = mockyUgLerp(r / n, r, c || 0);
  return out;
};
/* A row's resting place after a release: open on a side, closed, or the full
   swipe. Projected by the flick, and a flick back towards closed wins over
   the distance already travelled. */
var mockyUgRowPick = function (x, v, openL, openR) {
  var side = x > 0 ? 1 : x < 0 ? -1 : 0;
  if (!side) return 0;
  var open = side > 0 ? openL : openR;
  if (!open) return 0;
  if (v * side < -300) return 0;
  var p = Math.abs(x + v * 0.15);
  if (v * side > 300 && Math.abs(x) > 12) return side;
  return p > open * 0.5 ? side : 0;
};

var AnimatedSwipeRow = function (props) {
  var still = mockyUgUseStill();
  var left = Array.isArray(props.left) ? props.left.filter(Boolean).slice(0, 4) : [];
  var right = Array.isArray(props.right) ? props.right.filter(Boolean).slice(0, 4) : [];
  var aw = mockyUgNum(props.actionWidth, 56, 160, 80);
  var group = props.group == null ? 'default' : String(props.group);
  var full = props.fullSwipe !== false;
  var row = React.useRef(null), fg = React.useRef(null);
  var rects = React.useRef({ l: [], r: [], ll: [], rl: [] });
  var st = React.useRef({ side: 0, w: 0, removing: false, eatTap: false, token: {} });
  var openS = React.useState(0);
  var openSide = openS[0], setOpenSide = openS[1];
  var propsRef = React.useRef(props);
  propsRef.current = props;
  var openL = left.length * aw, openR = right.length * aw;

  /* What each label needs, read once per gesture and never inside the paint. */
  var measureLabels = function () {
    var R = rects.current;
    var read = function (list) { return list.map(function (lb) { var t = lb && lb.firstChild; return t ? t.offsetWidth : 0; }); };
    R.lw = read(R.ll); R.rw = read(R.rl);
  };
  var paintSide = function (list, labels, n, x, c, sign) {
    var widths = (sign < 0 ? rects.current.rw : rects.current.lw) || [];
    var r = Math.max(0, sign * x);
    var e = mockyUgRowEdges(r, n, c);
    for (var i = 0; i < n; i++) {
      var el = list[i], lb = labels[i];
      if (!el) continue;
      var prev = i === 0 ? 0 : e[i - 1];
      var seg = i === 0 ? e[0] : e[i] - prev;
      if (i > 0 && c > 0) seg = Math.max(0, e[i] - e[0]);
      el.style.transform = sign < 0
        ? 'translate3d(calc(100% - ' + e[i].toFixed(2) + 'px),0,0)'
        : 'translate3d(calc(' + e[i].toFixed(2) + 'px - 100%),0,0)';
      if (lb) {
        /* The label sits in the middle of its share, and on a full swipe the
           primary's stays by the content's edge, where the finger is. It
           appears only once its share can hold it: faded on the share alone,
           two half-visible labels ran into each other ("SignalerSupprimer")
           at every partial reveal. */
        var mid = i === 0 ? mockyUgLerp(seg / 2, Math.min(seg / 2, aw / 2), c) : seg / 2;
        var need = Math.min(aw, (widths[i] || aw - 16) + 12);
        var o = mockyUgClamp((seg - need + 14) / 14, 0, 1);
        lb.style.opacity = String(o);
        lb.style.transform = 'translate3d(' + (sign < 0 ? (mid - aw / 2) : -(mid - aw / 2)).toFixed(2) + 'px,0,0) scale(' + (0.82 + 0.18 * o).toFixed(3) + ')';
      }
    }
  };
  var eng = mockyUgUseMotion(function (v) {
    var x = v.x ? v.x.x : 0, c = v.c ? mockyUgClamp(v.c.x, 0, 1) : 0;
    if (fg.current) fg.current.style.transform = x ? 'translate3d(' + x.toFixed(2) + 'px,0,0)' : '';
    paintSide(rects.current.r, rects.current.rl, right.length, x, c, -1);
    paintSide(rects.current.l, rects.current.ll, left.length, x, c, 1);
  }, still);

  var settle = function (side, v) {
    var s = st.current;
    s.side = side;
    measureLabels();
    eng.to('c', 0, { k: 600, c: 50, eps: 0.002 });
    eng.to('x', side > 0 ? openL : side < 0 ? -openR : 0, { v: v || 0, k: 420, c: 40, eps: 0.3 });
    var reg = mockyUgRows[group];
    if (side) {
      if (reg && reg.token !== s.token) reg.close();
      mockyUgRows[group] = { token: s.token, close: function () { settle(0, 0); } };
    } else if (reg && reg.token === s.token) delete mockyUgRows[group];
    setOpenSide(side);
  };
  /* An action that takes the row away slides it out and folds its height
     before the handler runs, so the list closes up instead of jumping. The
     one height animation in this pack, and on purpose: the rows below have to
     move, and only a height moves them. */
  var run = function (action, side, v) {
    var s = st.current;
    if (!action || s.removing) return;
    var fire = function () { if (typeof action.onClick === 'function') action.onClick(); };
    if (!action.remove) { fire(); settle(0, v); return; }
    s.removing = true;
    var w = row.current ? row.current.offsetWidth : 400;
    /* A handler that kept the item (a log, a toast, a confirm the visitor
       refused) leaves a folded row nobody can reach: if the row is still
       mounted a moment later it is given back, closed. */
    var restore = function () {
      setTimeout(function () {
        var el = row.current;
        if (!el) return;
        el.style.transition = ''; el.style.height = ''; el.style.opacity = ''; el.style.overflow = 'clip';
        s.removing = false;
        eng.jump('c', 0);
        eng.jump('x', 0);
        eng.paint();
        settle(0, 0);
      }, 260);
    };
    eng.to('c', 1, { k: 600, c: 50, eps: 0.002 });
    eng.to('x', side * (w + 8), { v: v || 0, k: 300, c: 34, eps: 0.5 }, function () {
      var el = row.current;
      if (!el || still) { fire(); restore(); return; }
      el.style.height = el.offsetHeight + 'px';
      el.style.overflow = 'hidden';
      void el.offsetHeight;
      el.style.transition = 'height 220ms cubic-bezier(.2,.8,.2,1), opacity 180ms ease';
      el.style.height = '0px';
      el.style.opacity = '0';
      setTimeout(function () { fire(); restore(); }, 230);
    });
  };

  React.useEffect(function () {
    var s = st.current;
    return function () {
      var reg = mockyUgRows[group];
      if (reg && reg.token === s.token) delete mockyUgRows[group];
    };
  }, [group]);

  /* Open, it closes on any press elsewhere — as on a phone. */
  React.useEffect(function () {
    if (!openSide) return;
    var onDown = function (e) { if (row.current && !row.current.contains(e.target)) settle(0, 0); };
    document.addEventListener('pointerdown', onDown, true);
    return function () { document.removeEventListener('pointerdown', onDown, true); };
  }, [openSide]);

  var onPointerDown = function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var s = st.current;
    if (s.removing) return;
    if (e.target && e.target.closest && e.target.closest('[data-ug-action]')) return;
    var tr = mockyUgTracker();
    var d = { x0: e.clientX, y0: e.clientY, start: 0, live: false, id: e.pointerId };
    tr.add(mockyUgNow(), e.clientX, e.clientY);
    s.w = row.current ? row.current.offsetWidth : 400;
    var fullAt = Math.max(Math.max(openL, openR) + 56, s.w * 0.58);
    var move = function (ev) {
      if (ev.pointerId !== d.id) return;
      var dx = ev.clientX - d.x0, dy = ev.clientY - d.y0;
      tr.add(mockyUgNow(), ev.clientX, ev.clientY);
      if (!d.live) {
        if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
        /* Mostly vertical: it is the page scrolling, not this row. */
        if (Math.abs(dy) > Math.abs(dx)) { end(); return; }
        d.live = true;
        eng.stop();
        measureLabels();
        d.start = eng.get('x', 0) - dx;
        try { row.current.setPointerCapture(d.id); } catch (er) {}
        if (fg.current) fg.current.style.userSelect = 'none';
      }
      var raw = d.start + dx, x = raw;
      var side = raw > 0 ? 1 : -1, open = side > 0 ? openL : openR, list = side > 0 ? left : right;
      if (!list.length) x = mockyUgRubber(raw, 70);
      else if (!full && Math.abs(raw) > open) x = side * (open + mockyUgRubber(Math.abs(raw) - open, 80));
      else x = side * Math.min(Math.abs(raw), s.w);
      var commit = full && list.length && Math.abs(x) > fullAt ? 1 : 0;
      if (eng.target('c', 0) !== commit) eng.to('c', commit, { k: 520, c: 40, eps: 0.002 });
      eng.jump('x', x);
      eng.paint();
    };
    var end = function () {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    var up = function (ev) {
      if (ev.pointerId !== d.id) return;
      end();
      if (fg.current) fg.current.style.userSelect = '';
      if (!d.live) {
        /* A tap on an open row closes it, and is not also a tap on its content. */
        if (s.side) { settle(0, 0); mockyUgSwallowClick(); }
        return;
      }
      mockyUgSwallowClick();
      var v = ev.type === 'pointercancel' ? 0 : tr.v(mockyUgNow())[0];
      var x = eng.get('x', 0);
      if (eng.target('c', 0) === 1) {
        var side = x > 0 ? 1 : -1;
        run((side > 0 ? left : right)[0], side, v);
        return;
      }
      settle(mockyUgRowPick(x, v, openL, openR), v);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  var makeActions = function (list, sign) {
    return list.map(function (a, i) {
      var bg = a.color || MOCKY_UG_TONES[a.tone] || MOCKY_UG_TONES.neutral;
      var start = sign < 0 ? 'translate3d(100%,0,0)' : 'translate3d(-100%,0,0)';
      return React.createElement('button', {
        key: (sign < 0 ? 'r' : 'l') + i, type: 'button', 'data-ug-action': '', 'data-ug-ring': '',
        'aria-label': typeof a.label === 'string' ? a.label : undefined,
        ref: function (n) { rects.current[sign < 0 ? 'r' : 'l'][i] = n; },
        onClick: function (e) { e.stopPropagation(); run(a, sign, 0); },
        /* Reached with Tab, an action opens its side: hidden buttons that
           take focus would be a keyboard trap nobody can see. */
        onFocus: function () { if (st.current.side !== sign) settle(sign, 0); },
        /* Its label never leaves its own button: the primary sits over the
           others, and a label overflowing it was printed across theirs. */
        style: { position: 'absolute', top: 0, bottom: 0, left: 0, width: '100%', zIndex: 10 - i, transform: start, background: bg, color: a.textColor || '#fff', border: 0, padding: 0, margin: 0, cursor: 'pointer', font: 'inherit', overflow: 'hidden' }
      }, React.createElement('span', {
        ref: function (n) { rects.current[sign < 0 ? 'rl' : 'll'][i] = n; },
        style: { position: 'absolute', top: 0, bottom: 0, width: aw, display: 'flex', alignItems: 'center', justifyContent: 'center', left: sign < 0 ? 0 : 'auto', right: sign < 0 ? 'auto' : 0, opacity: 0, pointerEvents: 'none' }
      }, React.createElement('span', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, fontSize: a.icon ? 12 : 14, fontWeight: 600, lineHeight: 1.1, whiteSpace: 'nowrap' } }, a.icon || null, a.label)));
    });
  };

  return React.createElement('div', mockyUgPass(props, {
    ref: row, className: props.className || undefined,
    /* clip, not hidden: focusing an action that is still translated out of
       view makes the browser SCROLL a hidden-overflow box to show it, and the
       row came apart. onScroll undoes it where clip is not supported. */
    style: Object.assign({ position: 'relative', overflow: 'clip', touchAction: 'pan-y' }, props.style || null),
    onScroll: function (e) { if (e.currentTarget.scrollLeft) e.currentTarget.scrollLeft = 0; },
    onPointerDown: onPointerDown,
    onKeyDown: function (e) { if (e.key === 'Escape' && st.current.side) { e.stopPropagation(); settle(0, 0); } },
    onBlur: function (e) { if (st.current.side && row.current && !row.current.contains(e.relatedTarget)) settle(0, 0); },
    onDragStart: function (e) { e.preventDefault(); },
    'data-mocky-swipe-row': openSide ? (openSide > 0 ? 'left' : 'right') : 'closed'
  }),
    /* The content first: Tab reaches the row, then its actions. */
    React.createElement('div', { ref: fg, style: { position: 'relative', zIndex: 20, willChange: 'transform' } }, props.children),
    makeActions(right, -1),
    makeActions(left, 1)
  );
};

/* ================= AnimatedSwipeDeck ================= */

var MOCKY_UG_DECK_LOOKS = ['pile', 'fan'];
var mockyUgHash = function (s) {
  var h = 2166136261;
  s = String(s);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
};
/* A card's key: its id (or key), else its CONTENT. Keyed by index, a deck
   whose parent removed the thrown item (the usual Tinder pattern) slid every
   later card onto a key already in the history, and two cards out of five
   vanished unseen. By content, an item keeps its key when the list around it
   changes — and, unlike identity, when the parent rebuilds the same literal
   objects on every render. React elements are read without their _owner (a
   fiber, circular); anything that still cannot be read falls back to index.
   Before the content, a field that NAMES the item: a parent that marks the
   thrown card instead of removing it ({ ...p, verdict: dir }) changed its
   content, its key, and the card came straight back on top for ever. */
var MOCKY_UG_DECK_NAMES = ['name', 'title', 'label', 'slug', 'email', 'username', 'src', 'image', 'photo', 'url'];
var mockyUgDeckKeys = function (items) {
  var seen = {};
  return items.map(function (it, i) {
    var base, named = null;
    if (it && typeof it === 'object') {
      for (var n = 0; n < MOCKY_UG_DECK_NAMES.length && named == null; n++) {
        var nv = it[MOCKY_UG_DECK_NAMES[n]];
        if (typeof nv === 'string' && nv || typeof nv === 'number') named = MOCKY_UG_DECK_NAMES[n] + ':' + nv;
      }
    }
    if (it && typeof it === 'object' && (it.id != null || it.key != null)) base = 'k' + String(it.id != null ? it.id : it.key);
    else if (named != null) base = 'n' + named;
    else {
      try {
        var json = JSON.stringify(it, function (k, v) { return k.charAt(0) === '_' ? undefined : typeof v === 'function' ? 'f' : v; });
        base = json === undefined ? 'i' + i : 'c' + Math.floor(mockyUgHash(json) * 4294967296).toString(36);
      } catch (e) { base = 'i' + i; }
    }
    seen[base] = (seen[base] || 0) + 1;
    return seen[base] > 1 ? base + '#' + seen[base] : base;
  });
};
/* Where a card rests at depth n (an integer). A pile shows a band of each
   card behind, smaller and lower; a fan tilts them to alternate sides like
   prints dropped on a table. Past the visible depth a card is transparent,
   waiting to rise. The top card of a fan keeps a slight tilt of its own,
   from its key, so the pile never looks machine-squared.
   A fan's waiting card sits exactly behind the deepest visible one: posed
   one step further out, it was invisible and still the widest box of the
   deck, and a w-full deck on a phone could be panned 26 px sideways onto a
   bare strip. Rising from there still reads, since it goes from that pose
   to its own. (A pile's waiting card stays one band lower: it slides UP
   into view, and below the deck is not a direction a page pans.)
   reach (0–1, default 1) scales the fan's lateral offsets and tilts: the
   room the deck has on the page, measured by the deck (mockyUgFanReach). */
var mockyUgDeckRest = function (look, n, seed, depth, reach) {
  var o = n < depth ? 1 : 0;
  if (look === 'fan') {
    var f = reach == null ? 1 : reach;
    if (n > 0 && n >= depth) { var w = mockyUgDeckRest(look, depth - 1, seed, depth, f); w.o = 0; return w; }
    if (n === 0) return { x: 0, y: 0, r: (seed - 0.5) * 3 * f, s: 1, o: 1 };
    var side = n % 2 ? 1 : -1;
    return { x: side * (10 + 7 * n) * f, y: 4 * n, r: side * (3.5 + 2.6 * n) * f, s: 1 - 0.03 * n, o: o };
  }
  return { x: 0, y: 26 * n, r: 0, s: 1 - 0.05 * n, o: o };
};
/* How far past its own box a fan of "depth" visible cards (w × h each)
   reaches sideways, at reach f: the widest of its rotated, scaled, shifted
   cards. The top card counts too — its own small tilt pokes out. */
var mockyUgFanOverhang = function (w, h, depth, f) {
  var most = -Infinity;
  for (var n = 0; n < Math.max(1, depth); n++) {
    var p = mockyUgDeckRest('fan', n, 1, depth, f);
    var a = Math.abs(p.r) * Math.PI / 180;
    most = Math.max(most, Math.abs(p.x) + (w * Math.cos(a) + h * Math.sin(a)) * p.s / 2 - w / 2);
  }
  return most;
};
/* The largest reach (0–1) at which the fan stays inside "room" px on each
   side. A deck with margin to spare answers 1 and keeps its look; one that
   fills a phone's width draws its fan a little tighter instead of widening
   the page. Bisection, because a tilt does not scale its box linearly. */
var mockyUgFanReach = function (w, h, depth, room) {
  if (!(w > 0) || !(h > 0)) return 1;
  if (mockyUgFanOverhang(w, h, depth, 1) <= room) return 1;
  if (mockyUgFanOverhang(w, h, depth, 0) > room) return 0;
  var lo = 0, hi = 1;
  for (var i = 0; i < 18; i++) {
    var mid = (lo + hi) / 2;
    if (mockyUgFanOverhang(w, h, depth, mid) <= room) lo = mid; else hi = mid;
  }
  return lo;
};
/* A FLOAT depth: while the top card is dragged away, every card behind is
   between two rests by the same fraction, so the next one is already rising
   when the first one leaves. */
var mockyUgDeckPose = function (look, d, seed, depth, reach) {
  d = Math.max(0, d);
  var lo = Math.floor(d), t = d - lo;
  var a = mockyUgDeckRest(look, lo, seed, depth == null ? 3 : depth, reach);
  if (!t) return a;
  var b = mockyUgDeckRest(look, lo + 1, seed, depth == null ? 3 : depth, reach);
  return { x: mockyUgLerp(a.x, b.x, t), y: mockyUgLerp(a.y, b.y, t), r: mockyUgLerp(a.r, b.r, t), s: mockyUgLerp(a.s, b.s, t), o: mockyUgLerp(a.o, b.o, t) };
};
/* Thrown or not: far enough, or fast enough in the same direction. */
var mockyUgDeckThrow = function (dx, vx, w) {
  if (Math.abs(dx) > w * 0.36) return dx > 0 ? 1 : -1;
  if (Math.abs(vx) > 650 && Math.abs(dx) > 12 && (vx > 0) === (dx > 0)) return vx > 0 ? 1 : -1;
  return 0;
};
var MOCKY_UG_ICONS = {
  x: 'M6 6l12 12M18 6L6 18',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  chevron: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  reset: 'M4 4v6h6M20 20v-6h-6M5.6 15a7 7 0 0 0 12.3 2M18.4 9A7 7 0 0 0 6.1 7',
  check: 'M5 12l5 5 9-10'
};
var mockyUgIcon = function (name, size, extra) {
  return React.createElement('svg', Object.assign({ width: size || 16, height: size || 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false' }, extra || null),
    React.createElement('path', { d: MOCKY_UG_ICONS[name] }));
};

/* The throws still in force, given the list as it is now. A throw whose
   item the parent has since removed is history nobody can see: kept, it
   would make undo bring back nothing. But a key can also vanish because the
   parent REWROTE the item it was given (marked it, with nothing that names
   it): the list is as long as it was and the slot the card was thrown from
   holds a key nobody threw — that is the same card, and it stays thrown.
   That slot's key must also be NEW, absent from the last committed render
   (prev): "drop the thrown card, append a fresh one" keeps the length too,
   and the card that merely SHIFTED into the slot was read as the thrown one
   renamed — an endless deck skipped every other card. */
var mockyUgDeckHistory = function (histAll, keyed, prev) {
  var alive = {}, remapped = false;
  keyed.forEach(function (k) { alive[k.key] = 1; });
  var hist = histAll.map(function (h) {
    if (alive[h.key]) return h;
    var k = h.len === keyed.length && keyed[h.index];
    if (!k || (prev && prev[k.key]) || histAll.some(function (o) { return o.key === k.key; })) return null;
    remapped = true;
    return Object.assign({}, h, { key: k.key });
  }).filter(Boolean);
  return { hist: hist, remapped: remapped };
};
/* A thrown card leaves the page's flow for its flight. Its out pose lies
   past the edge of the screen, and a transformed box still counts towards
   the page's scrollable width: a horizontal scrollbar flashed for a second
   on every throw, and on a phone the page could be panned sideways
   mid-flight. A fixed box adds nothing to the page's overflow. It is placed
   by measuring where it landed and correcting, because a transformed
   ancestor makes "fixed" mean "relative to that ancestor". */
var mockyUgUnmoor = function (el) {
  if (!el || el.__mockyUgFixed) return;
  try {
    var before = el.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, s = el.style;
    s.position = 'fixed'; s.right = 'auto'; s.bottom = 'auto'; s.left = '0px'; s.top = '0px';
    s.width = w + 'px'; s.height = h + 'px';
    var after = el.getBoundingClientRect();
    s.left = (before.left - after.left) + 'px'; s.top = (before.top - after.top) + 'px';
    el.__mockyUgFixed = 1;
  } catch (e) {}
};
var mockyUgMoor = function (el) {
  if (!el || !el.__mockyUgFixed) return;
  var s = el.style;
  s.position = 'absolute'; s.left = '0px'; s.top = '0px'; s.right = '0px'; s.bottom = '0px'; s.width = ''; s.height = '';
  el.__mockyUgFixed = 0;
};

var AnimatedSwipeDeck = React.forwardRef(function (props, ref) {
  var still = mockyUgUseStill();
  var items = Array.isArray(props.items) ? props.items : [];
  var look = MOCKY_UG_DECK_LOOKS.indexOf(props.look) >= 0 ? props.look : 'pile';
  var depthN = Math.round(mockyUgNum(props.visible, 1, 5, 3));
  var loop = !!props.loop;
  var histS = React.useState([]);
  var histAll = histS[0], setHist = histS[1];
  var flyS = React.useState([]);
  var fly = flyS[0], setFly = flyS[1];
  var retS = React.useState([]);
  var ret = retS[0], setRet = retS[1];
  var goingS = React.useState({});
  var going = goingS[0], setGoing = goingS[1];

  var keyed = mockyUgDeckKeys(items).map(function (k, i) { return { key: k, item: items[i], index: i }; });
  var alive = {};
  keyed.forEach(function (k) { alive[k.key] = 1; });
  var prevKeys = React.useRef(null);
  var histR = loop ? { hist: histAll, remapped: false } : mockyUgDeckHistory(histAll, keyed, prevKeys.current);
  var hist = histR.hist, remapped = histR.remapped;
  /* Written back, so a later removal elsewhere (which changes the length)
     does not lose a card that was only renamed — and so a removed card's
     entry does not linger, waiting for a new key to land in its old slot
     and be taken for it. */
  React.useLayoutEffect(function () { if (remapped || hist.length !== histAll.length) setHist(hist); prevKeys.current = alive; });
  var stack;
  if (loop) {
    var off = keyed.length ? hist.length % keyed.length : 0;
    stack = keyed.slice(off).concat(keyed.slice(0, off));
  } else {
    var gone = {};
    hist.forEach(function (h) { gone[h.key] = 1; });
    stack = keyed.filter(function (k) { return !gone[k.key]; });
  }
  var shown = stack.slice(0, depthN + (loop ? 2 : 1)).map(function (k, d) { return { key: k.key, item: k.item, index: k.index, depth: d }; });
  var inShown = {};
  shown.forEach(function (c) { inShown[c.key] = 1; });
  /* Loop: a card thrown to the back of a long deck has no slot any more —
     it is drawn on its way behind until it gets there. */
  var back = ret.filter(function (r) { return !inShown[r.key]; }).map(function (r) {
    var k = keyed.filter(function (x) { return x.key === r.key; })[0];
    return k ? { key: k.key, item: k.item, index: k.index, depth: depthN + (loop ? 2 : 1), back: true } : null;
  }).filter(Boolean);
  var flying = fly.filter(function (f) { return !inShown[f.key]; }).map(function (f) { return { key: f.key, item: f.item, index: f.index, depth: 0, flying: f.dir }; });
  var cards = flying.concat(shown, back);

  var deck = React.useRef(null);
  mockyUgUseInk(deck, keyed.length);
  var nodes = React.useRef({});
  var stamps = React.useRef({});
  var initial = React.useRef({});
  var live = React.useRef({ drag: null, w: 320, top: null, cards: cards, hot: {}, reach: 1 });
  live.current.cards = cards;
  live.current.len = keyed.length;
  live.current.top = shown.length ? shown[0] : null;
  var propsRef = React.useRef(props);
  propsRef.current = props;

  /* A looping deck shows one layer more: the card thrown to the back has to
   be SEEN tucking in behind, not fade out on its way there. */
  var poseOf = function (c, d) { return mockyUgDeckPose(look, d == null ? c.depth : d, mockyUgHash(c.key), loop ? depthN + 1 : depthN, live.current.reach); };
  /* The fan's room on the page: the narrower of the two margins between the
     deck and the viewport's edges. Measured here and on resize, never during
     a render; a server render (the thumbnail's first frame) keeps reach 1.
     From the LAYOUT (offsetLeft up the chain), not getBoundingClientRect: a
     deck inside an entrance that slides in from the side is measured while
     it is still 40 px over, and would keep a cramped fan for good. */
  var measureReach = function () {
    var el = deck.current;
    if (look !== 'fan' || !el || !el.offsetWidth || typeof document === 'undefined' || !document.documentElement) return live.current.reach;
    var x = 0;
    for (var n = el; n; n = n.offsetParent) x += n.offsetLeft || 0;
    var vw = document.documentElement.clientWidth || x + el.offsetWidth;
    return mockyUgFanReach(el.offsetWidth, el.offsetHeight, loop ? depthN + 1 : depthN, Math.min(x, vw - x - el.offsetWidth));
  };
  var tickS = React.useState(0), setTick = tickS[1];
  /* Measured again whenever the layout can have moved under it: the page's
     Tailwind runtime writes the classes' CSS a task AFTER mount, so the
     first measure saw a deck with no w-full and no page padding, and kept a
     fan 26 px too wide until the first throw re-rendered it. */
  React.useEffect(function () {
    if (look !== 'fan') return;
    var check = function () { if (Math.abs(measureReach() - live.current.reach) > 0.002) setTick(function (t) { return t + 1; }); };
    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(check) : null;
    if (ro) { if (deck.current) ro.observe(deck.current); ro.observe(document.documentElement); }
    var t1 = setTimeout(check, 60), t2 = setTimeout(check, 600);
    window.addEventListener('resize', check);
    return function () { window.removeEventListener('resize', check); clearTimeout(t1); clearTimeout(t2); if (ro) ro.disconnect(); };
  }, [look, loop, depthN]);
  var eng = mockyUgUseMotion(function (v) {
    var w = live.current.w || 320;
    for (var key in nodes.current) {
      var el = nodes.current[key];
      if (!el) continue;
      var g = function (ch, d) { var s = v[key + '|' + ch]; return s ? s.x : d; };
      var x = g('x', 0);
      el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + g('y', 0).toFixed(2) + 'px,0) rotate(' + g('r', 0).toFixed(3) + 'deg) scale(' + g('s', 1).toFixed(4) + ')';
      el.style.opacity = String(mockyUgClamp(g('o', 1), 0, 1));
      var st = stamps.current[key];
      /* Stamps answer a hand: the card being dragged, or thrown. A card only
         settling (an undo, a spring home) says nothing. */
      if (st && !live.current.hot[key]) { if (st.r) st.r.style.opacity = '0'; if (st.l) st.l.style.opacity = '0'; }
      else if (st) {
        var rest = g('rx', 0);
        var p = (x - rest) / (w * 0.22);
        if (st.r) st.r.style.opacity = String(mockyUgClamp(p, 0, 1));
        if (st.l) st.l.style.opacity = String(mockyUgClamp(-p, 0, 1));
      }
    }
  }, still);
  var CH = ['x', 'y', 'r', 's', 'o'];
  var jumpPose = function (key, p) {
    for (var i = 0; i < CH.length; i++) eng.jump(key + '|' + CH[i], p[CH[i]]);
    eng.jump(key + '|rx', p.x);
  };
  /* rx is where the card's stamps read zero from: its rest, never a flight's
     target — a card thrown right read its distance from the far right and
     flashed the LEFT stamp on its way out. */
  var springPose = function (key, p, o, cb, flight) {
    for (var i = 0; i < CH.length; i++) eng.to(key + '|' + CH[i], p[CH[i]], Object.assign({ eps: CH[i] === 's' || CH[i] === 'o' ? 0.001 : 0.05 }, o), i === 0 ? cb : null);
    if (!flight) eng.jump(key + '|rx', p.x);
  };
  /* The cards behind follow the top card's drag: depth d sits at d − progress. */
  var raise = function (p, spring) {
    var cs = live.current.cards;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      if (c.flying || c.back || c.depth === 0) continue;
      var pose = poseOf(c, c.depth - p);
      if (spring) springPose(c.key, pose, { k: 320, c: 26 });
      else jumpPose(c.key, pose);
    }
  };

  /* After every render: new cards are placed where they belong (or where an
     undo brings them from), and every resting card goes to its depth. */
  React.useLayoutEffect(function () {
    var el = deck.current;
    if (el && el.offsetWidth) live.current.w = el.offsetWidth;
    live.current.reach = measureReach();
    var cs = cards;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      if (c.flying || going[c.key]) continue;
      var known = !!eng.vals[c.key + '|x'];
      var pose = poseOf(c);
      if (!known) { jumpPose(c.key, pose); continue; }
      var dragging = live.current.drag && live.current.drag.key === c.key;
      /* A card coming home from a looping throw is still out of the page's
         flow (fixed, see throwTop); it rejoins the deck once it has landed,
         whether it lands in a slot or, on a long deck, behind them all. */
      var node = nodes.current[c.key];
      var home = c.back || (node && node.__mockyUgFixed) ? function (key, wasBack) { return function () {
        mockyUgMoor(nodes.current[key]);
        if (wasBack) setRet(function (r) { return r.filter(function (x) { return x.key !== key; }); });
      }; }(c.key, c.back) : null;
      if (!dragging) springPose(c.key, pose, { k: c.back ? 170 : 320, c: c.back ? 22 : 26 }, home);
    }
    eng.paint();
  });

  var throwTop = function (dir, vx, vy) {
    var top = live.current.top;
    if (!top) return;
    var w = live.current.w || 320;
    var key = top.key;
    var pr = propsRef.current;
    live.current.drag = null;
    if (loop) delete live.current.hot[key]; else live.current.hot[key] = 1;
    if (loop) {
      /* Back to the end of the pile: out to the side first, still on top,
         then under the others and home — a print slid to the bottom of the
         stack. Pulled straight back, the throw read as a snap. */
      var w2 = live.current.w || 320;
      /* Out of the page's flow for the trip, like a card that is thrown
         away: its turn-around lies 0.92 deck widths to the side, and on a
         phone every throw widened the page by a third of a screen. */
      if (!still) mockyUgUnmoor(nodes.current[key]);
      setGoing(function (g) { var n = Object.assign({}, g); n[key] = 1; return n; });
      springPose(key, { x: dir * (w2 * 0.92 + 30), y: eng.get(key + '|y', 0) + (vy || 0) * 0.08, r: dir * 14, s: 1, o: 1 }, { k: 260, c: 30 }, null, true);
      var sv = eng.vals[key + '|x'];
      if (sv) sv.v = vx || dir * 1400;
      setTimeout(function () { setGoing(function (g) { var n = Object.assign({}, g); delete n[key]; return n; }); }, still ? 0 : 200);
      setRet(function (r) { return r.filter(function (x) { return x.key !== key; }).concat([{ key: key }]); });
    } else {
      setFly(function (f) { return f.concat([{ key: key, item: top.item, index: top.index, dir: dir }]); });
      if (!still) mockyUgUnmoor(nodes.current[key]);
      var y0 = eng.get(key + '|y', 0);
      /* Out and gone: it fades as it flies, because on a wide page "off the
         deck" is still on the screen. */
      var out = { x: dir * (w * 1.3 + 180), y: y0 + (vy || 0) * 0.22, r: dir * 26 + eng.get(key + '|r', 0) * 0.4, s: 1, o: 0 };
      springPose(key, out, { k: 120, c: 20, v: null }, function () {
        setFly(function (f) { return f.filter(function (x) { return x.key !== key; }); });
        delete live.current.hot[key];
        for (var i = 0; i < CH.length; i++) delete eng.vals[key + '|' + CH[i]];
        delete eng.vals[key + '|rx'];
      }, true);
      var sx = eng.vals[key + '|x'];
      if (sx && vx) sx.v = vx;
      if (sx && !vx) sx.v = dir * 1400;
    }
    var len = live.current.len;
    setHist(function (h) { return h.concat([{ key: key, dir: dir, index: top.index, len: len }]); });
    if (typeof pr.onSwipe === 'function') pr.onSwipe(top.item, dir > 0 ? 'right' : 'left');
  };
  var undo = function () {
    var h = hist;
    if (!h.length) return;
    var last = h[h.length - 1];
    delete live.current.hot[last.key];
    var w = live.current.w || 320;
    var start = { x: last.dir * (w * 1.1 + 60), y: 0, r: last.dir * 18, s: 1, o: 1 };
    /* It comes back from the side it left by — from where it is if it is
       still flying, from just off the deck otherwise. */
    if (loop || !eng.vals[last.key + '|x']) jumpPose(last.key, start);
    mockyUgMoor(nodes.current[last.key]);
    setFly(function (f) { return f.filter(function (x) { return x.key !== last.key; }); });
    setRet(function (r) { return r.filter(function (x) { return x.key !== last.key; }); });
    setHist(h.slice(0, -1));
    var back = keyed.filter(function (k) { return k.key === last.key; })[0];
    if (back && typeof propsRef.current.onUndo === 'function') propsRef.current.onUndo(back.item);
  };
  React.useImperativeHandle(ref, function () {
    return { swipe: function (dir) { throwTop(dir === 'left' || dir < 0 ? -1 : 1, 0, 0); }, undo: undo };
  });

  var onPointerDown = function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var top = live.current.top;
    if (!top) return;
    var t = e.target;
    if (t && t.closest && t.closest('button,a,input,select,textarea,[data-no-drag]')) return;
    var el = nodes.current[top.key];
    if (!el) return;
    var r = el.getBoundingClientRect();
    live.current.w = deck.current ? deck.current.offsetWidth : r.width;
    var grabTop = e.clientY - r.top < r.height / 2;
    var tr = mockyUgTracker();
    tr.add(mockyUgNow(), e.clientX, e.clientY);
    var key = top.key, rest = poseOf(top, 0);
    var d = { id: e.pointerId, x0: e.clientX, y0: e.clientY, live: false, bx: 0, by: 0, br: 0 };
    var move = function (ev) {
      if (ev.pointerId !== d.id) return;
      tr.add(mockyUgNow(), ev.clientX, ev.clientY);
      var dx = ev.clientX - d.x0, dy = ev.clientY - d.y0;
      if (!d.live) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        d.live = true;
        live.current.drag = { key: key };
        live.current.hot[key] = 1;
        d.bx = eng.get(key + '|x', rest.x) - dx;
        d.by = eng.get(key + '|y', rest.y) - dy;
        d.br = rest.r;
        try { el.setPointerCapture(d.id); } catch (er) {}
        el.style.cursor = 'grabbing';
        /* Raised while HELD as well as while flying: a card dragged towards
           a neighbouring picture slid under it before it was even let go. */
        if (deck.current) deck.current.style.zIndex = '40';
      }
      if (ev.cancelable) ev.preventDefault();
      var w = live.current.w || 320;
      var x = d.bx + dx, y = d.by + dy;
      /* It turns the way a held card turns: about the hand, so a card held
         by its lower half tips the other way. */
      var rot = d.br + mockyUgClamp((x - rest.x) / w, -1.5, 1.5) * 15 * (grabTop ? 1 : -1);
      eng.jump(key + '|x', x); eng.jump(key + '|y', y); eng.jump(key + '|r', rot);
      eng.jump(key + '|s', 1); eng.jump(key + '|o', 1); eng.jump(key + '|rx', rest.x);
      raise(mockyUgClamp(Math.abs(x - rest.x) / (w * 0.5), 0, 1), false);
      eng.paint();
    };
    var end = function () {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      el.style.cursor = '';
    };
    var up = function (ev) {
      if (ev.pointerId !== d.id) return;
      end();
      if (!d.live) return;
      mockyUgSwallowClick();
      var v = ev.type === 'pointercancel' ? [0, 0] : tr.v(mockyUgNow());
      var dx = eng.get(key + '|x', 0) - rest.x;
      var dir = mockyUgDeckThrow(dx, v[0], live.current.w || 320);
      if (dir) { throwTop(dir, v[0], v[1]); return; }
      live.current.drag = null;
      delete live.current.hot[key];
      /* Not far enough: it springs home with a little play, and the cards
         behind sink back with it. */
      var vals = eng.vals;
      if (vals[key + '|x']) vals[key + '|x'].v = v[0];
      if (vals[key + '|y']) vals[key + '|y'].v = v[1];
      springPose(key, rest, { k: 300, c: 19 }, function () {
        var busy = live.current.drag || live.current.cards.some(function (c) { return c.flying || c.back; });
        if (deck.current && !busy) deck.current.style.zIndex = '';
      });
      raise(0, true);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  var onKeyDown = function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); throwTop(-1, 0, 0); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); throwTop(1, 0, 0); }
    else if ((e.key === 'z' || e.key === 'Z') && (e.metaKey || e.ctrlKey) && props.undo) { e.preventDefault(); undo(); }
  };

  var className = props.className || '';
  var sized = mockyUgHas(className, /\s(?:[\w-]+:)*(?:h-|aspect-|size-)/);
  var wide = mockyUgHas(className, /\s(?:[\w-]+:)*(?:w-|max-w-|size-)/);
  var cardClass = props.cardClassName || '';
  var labels = props.labels && typeof props.labels === 'object' ? props.labels : null;
  /* Two boxes per card: the outer one only MOVES, the inner one is the face
     (clip, radius, ground, shadow). On one box, the thumbnail capture
     (html2canvas) clipped a scaled card's whole content away and drew the
     cards behind the top one as blank white. */
  var shellStyle = { position: 'absolute', inset: 0, touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', willChange: 'transform' };
  var faceAttrs = mockyUgSurfaceAttrs(cardClass);
  var cardStyle = Object.assign(
    { position: 'absolute', inset: 0, overflow: 'hidden' },
    mockyUgHas(cardClass, /\s(?:[\w-]+:)*rounded/) ? null : { borderRadius: 22 },
    mockyUgHas(cardClass, /\s(?:[\w-]+:)*shadow/) ? null : { boxShadow: mockyUgShade('0 0 0 1px rgba(127,127,127,0.14), 0 14px 34px -16px rgba(0,0,0,0.5)') },
    mockyUgSurface(cardClass)
  );
  var stamp = function (key, side, text) {
    var right = side === 'r';
    return React.createElement('span', {
      ref: function (n) { (stamps.current[key] = stamps.current[key] || {})[side] = n; },
      'aria-hidden': true,
      style: { position: 'absolute', top: 22, left: right ? 20 : 'auto', right: right ? 'auto' : 20, zIndex: 3, padding: '4px 10px', border: '3px solid', borderRadius: 8, color: right ? '#30a46c' : '#e5484d', background: 'rgba(255,255,255,0.85)', fontWeight: 800, fontSize: 22, letterSpacing: '0.06em', textTransform: 'uppercase', transform: 'rotate(' + (right ? -14 : 14) + 'deg)', opacity: 0, pointerEvents: 'none' }
    }, text);
  };
  var renderCard = typeof props.renderCard === 'function' ? props.renderCard : function (it) { return it == null ? null : (it.content || it.title || it.label || null); };
  var topKey = shown.length ? shown[0].key : null;
  var cardEls = cards.map(function (c) {
    var z = c.flying || going[c.key] ? 300 : c.back ? 1 : 100 - c.depth;
    if (!initial.current[c.key]) {
      var p0 = poseOf(c);
      initial.current[c.key] = { transform: 'translate3d(' + p0.x + 'px,' + p0.y + 'px,0) rotate(' + p0.r + 'deg) scale(' + p0.s + ')', opacity: p0.o };
    }
    var isTop = c.key === topKey;
    return React.createElement('div', {
      key: c.key,
      ref: function (n) { if (n) nodes.current[c.key] = n; else { delete nodes.current[c.key]; delete stamps.current[c.key]; } },
      'aria-hidden': isTop ? undefined : true,
      'data-mocky-deck-card': isTop ? 'top' : c.flying ? 'thrown' : String(c.depth),
      onPointerDown: isTop ? onPointerDown : undefined,
      style: Object.assign({}, shellStyle, initial.current[c.key], { zIndex: z, pointerEvents: isTop ? 'auto' : 'none', cursor: isTop ? 'grab' : 'default' })
    }, React.createElement('div', Object.assign({ className: cardClass || undefined, style: cardStyle }, faceAttrs),
      renderCard(c.item, c.index),
      labels && labels.right ? stamp(c.key, 'r', labels.right) : null,
      labels && labels.left ? stamp(c.key, 'l', labels.left) : null));
  });
  var empty = !shown.length && !flying.length;
  var btn = function (dir, icon, label, color, size) {
    return React.createElement('button', {
      type: 'button', 'aria-label': label, 'data-ug-press': '', 'data-ug-focus': '',
      onClick: dir === 0 ? undo : function () { throwTop(dir, 0, 0); },
      disabled: dir === 0 ? !hist.length : empty,
      style: { width: size, height: size, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: '1px solid ' + MOCKY_UG_LINE, background: 'rgba(127,127,127,0.08)', color: color || 'inherit', cursor: 'pointer', transition: 'transform 160ms cubic-bezier(.2,.8,.2,1), background-color 160ms', opacity: (dir === 0 ? !hist.length : empty) ? 0.4 : 1 }
    }, mockyUgIcon(icon, size > 50 ? 24 : 18, { strokeWidth: 2.4 }));
  };
  var deckEl = React.createElement('div', mockyUgPass(props, {
    ref: deck, className: className || undefined, tabIndex: 0, role: 'group', 'data-ug-focus': '',
    /* No aria-roledescription, here or on AnimatedPinch: it is read out
       verbatim, and a fixed "card deck" on a French page is worse than the
       plain group a screen reader names from its label. */
    'aria-label': props.label || undefined,
    onKeyDown: onKeyDown, onDragStart: function (e) { e.preventDefault(); },
    /* While a card is in the air the deck rises over what follows it on the
       page: isolated, it flew UNDER the next section, a card slid behind a
       neighbouring photo instead of off the table. The radius is the focus
       ring's, which follows the card's corners rather than a square box. */
    style: Object.assign({ position: 'relative', isolation: 'isolate', zIndex: flying.length || Object.keys(going).length ? 40 : undefined },
      mockyUgHas(className, /\s(?:[\w-]+:)*rounded/) ? null : { borderRadius: mockyUgHas(cardClass, /\s(?:[\w-]+:)*rounded/) ? 18 : 22 },
      sized ? null : { aspectRatio: '3 / 4' }, wide ? null : { width: '100%', maxWidth: 340 }, props.style || null)
  }), cardEls, empty ? (props.empty || null) : null);
  if (!props.controls) return deckEl;
  var lb = labels || {};
  /* Room for the bands a pile shows under its top card. */
  return React.createElement('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: look === 'pile' ? 20 + 13 * Math.min(depthN - 1, 2) : 24 } },
    deckEl,
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 18 } },
      btn(-1, 'x', typeof lb.left === 'string' ? lb.left : 'Skip', '#e5484d', 58),
      props.undo ? btn(0, 'undo', typeof lb.undo === 'string' ? lb.undo : 'Undo', null, 44) : null,
      btn(1, 'heart', typeof lb.right === 'string' ? lb.right : 'Like', '#30a46c', 58)));
});
/* ================= AnimatedPinch ================= */

/* Where the content goes so that the point that was under the fingers'
   midpoint m0 is under m1 after scaling by k and turning by dr (radians).
   Coordinates are from the box's centre, which is the transform's origin. */
var mockyUgPinchSolve = function (t0, m0, m1, k, dr) {
  var px = m0[0] - t0[0], py = m0[1] - t0[1];
  var c = Math.cos(dr), s = Math.sin(dr);
  return [m1[0] - k * (c * px - s * py), m1[1] - k * (s * px + c * py)];
};
/* How far the content may travel at scale s and angle r before an edge of the
   box shows: half of what its turned bounding box overhangs the box. */
var mockyUgPanLimit = function (w, h, s, r) {
  var c = Math.abs(Math.cos(r)), n = Math.abs(Math.sin(r));
  return [Math.max(0, (s * (w * c + h * n) - w) / 2), Math.max(0, (s * (w * n + h * c) - h) / 2)];
};
/* A quarter turn is where a photo wants to stop: within 8° of one, it does. */
var mockyUgSnapTurn = function (r) {
  var q = Math.PI / 2, n = Math.round(r / q);
  return Math.abs(r - n * q) < 0.14 ? n * q : r;
};
var mockyUgEdge = function (v, lim, dim) {
  return v > lim ? lim + mockyUgRubber(v - lim, dim) : v < -lim ? -lim + mockyUgRubber(v + lim, dim) : v;
};

/* Whether anything around an element can scroll: the window, or a box on
   the way up that clips and overflows. */
var mockyUgScrolls = function (el) {
  try {
    var de = document.documentElement, w = window;
    var hidden = function (n) { var o = w.getComputedStyle(n); return /hidden|clip/.test(o.overflowY) && /hidden|clip/.test(o.overflowX); };
    if ((de.scrollHeight > w.innerHeight + 1 || de.scrollWidth > w.innerWidth + 1) && !hidden(de) && !(document.body && hidden(document.body))) return true;
    for (var n = el && el.parentElement; n && n !== document.body && n !== de; n = n.parentElement) {
      var o = w.getComputedStyle(n);
      if (/auto|scroll|overlay/.test(o.overflowY) && n.scrollHeight > n.clientHeight + 1) return true;
      if (/auto|scroll|overlay/.test(o.overflowX) && n.scrollWidth > n.clientWidth + 1) return true;
    }
    return false;
  } catch (e) { return true; }
};

var AnimatedPinch = function (props) {
  var still = mockyUgUseStill();
  var min = mockyUgNum(props.min, 0.25, 1, 1);
  var max = mockyUgNum(props.max, 1, 12, 4);
  var turn = !!props.rotate;
  var dbl = props.doubleTap === false ? 0 : mockyUgNum(props.doubleTap, 1.2, max, Math.min(2.5, max));
  var box = React.useRef(null), content = React.useRef(null);
  var zoomedS = React.useState(false);
  var zoomed = zoomedS[0], setZoomed = zoomedS[1];
  var fullS = React.useState(false);
  var setFull = fullS[1];
  var g = React.useRef({ pts: {}, mode: null, tap: null, wheelT: 0, last: null });
  var propsRef = React.useRef(props);
  propsRef.current = props;

  var eng = mockyUgUseMotion(function (v) {
    var el = content.current;
    if (!el) return;
    var tx = v.tx ? v.tx.x : 0, ty = v.ty ? v.ty.x : 0, s = v.s ? v.s.x : 1, r = v.r ? v.r.x : 0;
    el.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0) rotate(' + r.toFixed(4) + 'rad) scale(' + s.toFixed(4) + ')';
    var z = s > min * 1.01 || Math.abs(r) > 0.01;
    var b = box.current;
    /* Zoomed, one finger pans the picture; at rest it scrolls the page. */
    if (b) {
      b.style.touchAction = z ? 'none' : g.current.rest || 'pan-x pan-y';
      b.style.cursor = g.current.mode === 'pan' ? 'grabbing' : z ? 'grab' : dbl ? 'zoom-in' : '';
    }
    if (z !== g.current.z) { g.current.z = z; setZoomed(z); }
    var full = s >= max * 0.995;
    if (full !== g.current.full) { g.current.full = full; setFull(full); }
  }, still, function () {
    /* At rest the layer is dropped so the browser draws the picture again
       at the scale it is shown at: a permanent will-change kept the raster
       of scale 1 and a zoomed plan read blurred. */
    if (content.current && !g.current.mode) content.current.style.willChange = '';
  });
  var lift = function () { if (content.current) content.current.style.willChange = 'transform'; };
  var cur = function () { return { tx: eng.get('tx', 0), ty: eng.get('ty', 0), s: eng.get('s', 1), r: eng.get('r', 0) }; };
  var size = function () { var b = box.current; return b ? [b.clientWidth, b.clientHeight] : [400, 300]; };
  var rel = function (x, y) {
    var b = box.current.getBoundingClientRect();
    return [x - b.left - b.width / 2, y - b.top - b.height / 2];
  };
  var report = function (s) {
    var cb = propsRef.current.onZoomChange;
    if (typeof cb === 'function') cb(Math.round(s * 100) / 100);
  };
  /* Where a gesture ends: scale back inside [min, max] about the point the
     fingers left, rotation onto a quarter turn when close, translation carried
     by the flick and then pulled inside the edges. */
  var settle = function (m, v) {
    lift();
    var c = cur(), wh = size();
    var s1 = mockyUgClamp(c.s, min, max);
    var tx = m[0] + (c.tx - m[0]) * s1 / c.s, ty = m[1] + (c.ty - m[1]) * s1 / c.s;
    var r1 = turn ? mockyUgSnapTurn(c.r) : 0;
    if (s1 <= min * 1.001 && Math.abs(r1) < 1e-6) { tx = 0; ty = 0; }
    if (v) { tx += v[0] * 0.28; ty += v[1] * 0.28; }
    var lim = mockyUgPanLimit(wh[0], wh[1], s1, r1);
    tx = mockyUgClamp(tx, -lim[0], lim[0]); ty = mockyUgClamp(ty, -lim[1], lim[1]);
    var o = { k: v ? 170 : 300, c: v ? 26 : 32 };
    eng.to('tx', tx, Object.assign({ v: v ? v[0] : null }, o));
    eng.to('ty', ty, Object.assign({ v: v ? v[1] : null }, o));
    eng.to('s', s1, { k: 300, c: 32, eps: 0.0005 });
    eng.to('r', r1, { k: 300, c: 32, eps: 0.0005 }, function () {});
    if (Math.abs(s1 - c.s) > 0.001 || v) report(s1);
    else report(c.s);
  };
  /* Scale to s1 about the point m, animated or not, kept inside the edges. */
  var zoomTo = function (s1, m, r1, animate) {
    lift();
    var c = cur(), wh = size();
    s1 = mockyUgClamp(s1, min, max);
    var rr = r1 == null ? c.r : r1;
    var dr = rr - c.r;
    var t = mockyUgPinchSolve([c.tx, c.ty], m, m, s1 / c.s, dr);
    if (s1 <= min * 1.001 && Math.abs(rr) < 1e-6) t = [0, 0];
    var lim = mockyUgPanLimit(wh[0], wh[1], s1, rr);
    t = [mockyUgClamp(t[0], -lim[0], lim[0]), mockyUgClamp(t[1], -lim[1], lim[1])];
    if (animate) {
      var o = { k: 280, c: 30 };
      eng.to('tx', t[0], o); eng.to('ty', t[1], o);
      eng.to('s', s1, { k: 280, c: 30, eps: 0.0005 }); eng.to('r', rr, { k: 280, c: 30, eps: 0.0005 });
      report(s1);
    } else {
      eng.jump('tx', t[0]); eng.jump('ty', t[1]); eng.jump('s', s1); eng.jump('r', rr);
      eng.paint();
    }
  };

  var begin = function () {
    lift();
    var G = g.current, ids = Object.keys(G.pts);
    var c = cur();
    eng.stop();
    eng.jump('tx', c.tx); eng.jump('ty', c.ty); eng.jump('s', c.s); eng.jump('r', c.r);
    if (ids.length >= 2) {
      var a = G.pts[ids[0]], b = G.pts[ids[1]];
      G.mode = 'pinch';
      G.moved = true;
      G.pinched = true;
      G.ids = [ids[0], ids[1]];
      grab(ids[0]); grab(ids[1]);
      G.m0 = rel((a.x + b.x) / 2, (a.y + b.y) / 2);
      G.d0 = Math.max(10, Math.hypot(b.x - a.x, b.y - a.y));
      G.a0 = Math.atan2(b.y - a.y, b.x - a.x);
      G.base = c;
    } else if (ids.length === 1) {
      var p = G.pts[ids[0]];
      G.mode = c.s > min * 1.01 || Math.abs(c.r) > 0.01 ? 'pan' : 'idle';
      G.panning = false;
      G.ids = [ids[0]];
      G.p0 = [p.x, p.y];
      G.base = c;
      G.tr = mockyUgTracker();
      G.tr.add(mockyUgNow(), p.x, p.y);
    } else G.mode = null;
    eng.paint();
  };
  /* The pointer is captured only once a pan or a pinch has really begun.
     Captured on every press, the click that follows was delivered to the
     box and never to the pin, the room or the link drawn on the plan. */
  var grab = function (id) { try { box.current.setPointerCapture(Number(id)); } catch (er) {} };
  var onDown = function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target && e.target.closest && e.target.closest('[data-ug-ctl]')) return;
    var G = g.current;
    if (!Object.keys(G.pts).length) { G.moved = false; G.pinched = false; }
    G.pts[e.pointerId] = { x: e.clientX, y: e.clientY, t: mockyUgNow(), x0: e.clientX, y0: e.clientY };
    begin();
  };
  var onMove = function (e) {
    var G = g.current, p = G.pts[e.pointerId];
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    var wh = size();
    if (G.mode === 'pinch') {
      var a = G.pts[G.ids[0]], b = G.pts[G.ids[1]];
      if (!a || !b) return;
      var m1 = rel((a.x + b.x) / 2, (a.y + b.y) / 2);
      var raw = G.base.s * Math.max(10, Math.hypot(b.x - a.x, b.y - a.y)) / G.d0;
      /* Past the limits the scale gives, on a log scale, like an edge. */
      var s = raw > max ? max * Math.exp(mockyUgRubber(Math.log(raw / max), 0.5))
        : raw < min ? min * Math.exp(mockyUgRubber(Math.log(raw / min), 0.35)) : raw;
      var dr = turn ? Math.atan2(b.y - a.y, b.x - a.x) - G.a0 : 0;
      var r = G.base.r + dr;
      var t = mockyUgPinchSolve([G.base.tx, G.base.ty], G.m0, m1, s / G.base.s, dr);
      var lim = mockyUgPanLimit(wh[0], wh[1], Math.max(s, min), r);
      eng.jump('tx', mockyUgEdge(t[0], lim[0], wh[0] * 0.5));
      eng.jump('ty', mockyUgEdge(t[1], lim[1], wh[1] * 0.5));
      eng.jump('s', s); eng.jump('r', r);
      G.last = m1;
      eng.paint();
    } else if (G.mode === 'pan') {
      G.tr.add(mockyUgNow(), e.clientX, e.clientY);
      if (!G.panning) {
        /* A press that has not travelled is still a click on what is under it. */
        if (Math.hypot(e.clientX - G.p0[0], e.clientY - G.p0[1]) < 5) return;
        G.panning = true;
        G.moved = true;
        G.p0 = [e.clientX, e.clientY];
        grab(e.pointerId);
      }
      var c = G.base;
      var lim2 = mockyUgPanLimit(wh[0], wh[1], c.s, c.r);
      eng.jump('tx', mockyUgEdge(c.tx + e.clientX - G.p0[0], lim2[0], wh[0] * 0.5));
      eng.jump('ty', mockyUgEdge(c.ty + e.clientY - G.p0[1], lim2[1], wh[1] * 0.5));
      eng.paint();
    }
  };
  var onUp = function (e) {
    var G = g.current, p = G.pts[e.pointerId];
    if (!p) return;
    delete G.pts[e.pointerId];
    var mode = G.mode, panned = !!G.panning, left = Object.keys(G.pts).length;
    var now = mockyUgNow();
    var tap = e.type !== 'pointercancel' && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 8 && now - p.t < 300 && mode !== 'pinch';
    /* A double click on a pin or a button is two clicks on it, not a zoom. */
    if (tap && e.target && e.target.closest && e.target.closest('a,button,input,select,textarea,label,[role="button"],[data-no-zoom]')) tap = false;
    if (left) { begin(); return; }
    G.mode = null;
    if (G.moved) { G.moved = false; mockyUgSwallowClick(); }
    if (tap && dbl) {
      /* Two taps close in time and place: in, or back out. */
      var prev = G.tap;
      if (prev && now - prev.t < 320 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 32) {
        G.tap = null;
        var c = cur(), m = rel(e.clientX, e.clientY);
        if (c.s > min * 1.05 || Math.abs(c.r) > 0.01) zoomTo(min, m, 0, true);
        else zoomTo(dbl, m, null, true);
        return;
      }
      G.tap = { t: now, x: e.clientX, y: e.clientY };
    }
    /* A pinch that ended one finger at a time is in 'pan' by its last lift,
       and still has to come back inside its limits. */
    if (mode === 'pinch' || G.pinched) { G.pinched = false; settle(G.last || [0, 0], null); }
    else if (mode === 'pan' && panned) {
      var v = e.type === 'pointercancel' ? [0, 0] : G.tr.v(now);
      settle([0, 0], v);
    }
    eng.paint();
  };

  /* The wheel: with Ctrl (a trackpad pinch arrives as Ctrl+wheel) it zooms
     about the cursor; without, it pans a zoomed picture and leaves the page's
     own scroll alone at rest. Bound by hand because React's onWheel is
     passive and could not keep the page from scrolling. */
  React.useEffect(function () {
    var b = box.current;
    if (!b) return;
    var onWheel = function (e) {
      var unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1;
      var dx = e.deltaX * unit, dy = e.deltaY * unit;
      var c = cur();
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        eng.stop();
        zoomTo(c.s * Math.exp(-mockyUgClamp(dy, -120, 120) * 0.0045), rel(e.clientX, e.clientY), null, false);
      } else if (c.s > min * 1.01 || Math.abs(c.r) > 0.01) {
        e.preventDefault();
        eng.stop();
        var wh = size(), lim = mockyUgPanLimit(wh[0], wh[1], c.s, c.r);
        eng.jump('tx', mockyUgClamp(c.tx - dx, -lim[0], lim[0]));
        eng.jump('ty', mockyUgClamp(c.ty - dy, -lim[1], lim[1]));
        eng.jump('s', c.s); eng.jump('r', c.r);
        eng.paint();
      } else return;
      clearTimeout(g.current.wheelT);
      g.current.wheelT = setTimeout(function () {
        report(cur().s);
        if (content.current && !eng.moving()) content.current.style.willChange = '';
      }, 160);
    };
    /* At rest the box lets one finger scroll the page (pan-x pan-y), and a
       first finger that starts that scroll before the second lands would
       cancel the pinch. Two fingers down: the browser is told no, while it
       still can be. */
    var onTouch = function (e) { if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault(); };
    /* And that first finger cannot be helped: the browser claims the scroll
       before the second lands, and nothing in a listener takes it back
       (measured: pointercancel, the second finger never even arrives). So
       where nothing scrolls there is no scroll to give, and the box keeps
       every gesture at rest too. Decided at touchstart from the style, so
       it is kept up to date ahead of time, not asked then. */
    var syncRest = function () {
      var rest = mockyUgScrolls(b) ? 'pan-x pan-y' : 'none';
      if (rest === g.current.rest) return;
      g.current.rest = rest;
      if (!g.current.z) b.style.touchAction = rest;
    };
    /* The body is not enough to watch. In an app shell (h-screen,
       overflow-hidden, an inner overflow-y-auto main) content that grows
       later — pictures with no set height loading, data arriving — makes the
       inner box scroll without resizing the body, and the box stayed 'none':
       a finger on the picture no longer scrolled the screen. So the content
       of every scrolling box on the way up is watched as well, new nodes
       anywhere ask again, and so does every picture that finishes loading. */
    var laterT = 0;
    var watch = function () {
      if (!ro) return;
      try {
        for (var n = b.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
          var o = window.getComputedStyle(n);
          if (/auto|scroll|overlay/.test(o.overflowY + ' ' + o.overflowX)) for (var c = n.firstElementChild; c; c = c.nextElementSibling) ro.observe(c);
        }
      } catch (e) {}
    };
    var later = function () {
      if (laterT) return;
      laterT = setTimeout(function () { laterT = 0; watch(); syncRest(); }, 120);
    };
    syncRest();
    var restT = setTimeout(syncRest, 400);
    var ro = typeof ResizeObserver !== 'undefined' && document.body ? new ResizeObserver(later) : null;
    if (ro) ro.observe(document.body);
    watch();
    var mo = typeof MutationObserver !== 'undefined' && document.body ? new MutationObserver(later) : null;
    if (mo) mo.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('load', later, true);
    window.addEventListener('resize', syncRest);
    b.addEventListener('wheel', onWheel, { passive: false });
    b.addEventListener('touchstart', onTouch, { passive: false });
    b.addEventListener('touchmove', onTouch, { passive: false });
    return function () {
      b.removeEventListener('wheel', onWheel);
      b.removeEventListener('touchstart', onTouch);
      b.removeEventListener('touchmove', onTouch);
      window.removeEventListener('resize', syncRest);
      document.removeEventListener('load', later, true);
      if (ro) ro.disconnect();
      if (mo) mo.disconnect();
      clearTimeout(laterT);
      clearTimeout(restT);
      clearTimeout(g.current.wheelT);
    };
  }, []);

  var onKeyDown = function (e) {
    /* Ctrl/⌘ with + or − is the browser's own page zoom: never taken. */
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var c = cur(), k = e.key;
    if (k === '+' || k === '=') { e.preventDefault(); zoomTo(c.s * 1.5, [0, 0], null, true); }
    else if (k === '-' || k === '_') { e.preventDefault(); zoomTo(c.s / 1.5, [0, 0], null, true); }
    else if (k === '0') { e.preventDefault(); zoomTo(min, [0, 0], 0, true); }
    else if (/^Arrow/.test(k) && (c.s > min * 1.01 || Math.abs(c.r) > 0.01)) {
      e.preventDefault();
      var wh = size(), lim = mockyUgPanLimit(wh[0], wh[1], c.s, c.r), step = 80;
      var tx = c.tx + (k === 'ArrowLeft' ? step : k === 'ArrowRight' ? -step : 0);
      var ty = c.ty + (k === 'ArrowUp' ? step : k === 'ArrowDown' ? -step : 0);
      eng.to('tx', mockyUgClamp(tx, -lim[0], lim[0]), { k: 300, c: 32 });
      eng.to('ty', mockyUgClamp(ty, -lim[1], lim[1]), { k: 300, c: 32 });
    }
  };

  var ctl = function (icon, label, onClick, disabled) {
    return React.createElement('button', {
      type: 'button', 'aria-label': label, 'data-ug-ctl': '', 'data-ug-focus': '', disabled: disabled,
      onClick: onClick,
      style: { width: 34, height: 34, borderRadius: 999, border: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(20,20,22,0.74)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', boxShadow: '0 0 0 1px rgba(255,255,255,0.12)', color: '#fff', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.45 : 1, transition: 'opacity 160ms' }
    }, mockyUgIcon(icon, 16, { strokeWidth: 2.2 }));
  };
  var labels = props.labels && typeof props.labels === 'object' ? props.labels : {};
  var className = props.className || '';
  var sized = mockyUgHas(className, /\s(?:[\w-]+:)*(?:h-|aspect-|size-)/);
  return React.createElement('div', mockyUgPass(props, {
    ref: box, className: className || undefined, tabIndex: 0, role: 'group', 'data-ug-focus': '',
    'aria-label': props.label || undefined,
    onPointerDown: onDown, onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onUp,
    onKeyDown: onKeyDown, onDragStart: function (e) { e.preventDefault(); },
    'data-mocky-pinch': zoomed ? 'zoomed' : 'rest',
    style: Object.assign({ position: 'relative', overflow: 'hidden', touchAction: 'pan-x pan-y', userSelect: 'none', WebkitUserSelect: 'none', cursor: dbl ? 'zoom-in' : undefined }, sized ? null : { aspectRatio: '4 / 3' }, props.style || null)
  }),
    React.createElement('div', { ref: content, style: { position: 'absolute', inset: 0, transformOrigin: '50% 50%' } }, props.children),
    props.controls ? React.createElement('div', { style: { position: 'absolute', right: 10, bottom: 10, display: 'flex', gap: 6, zIndex: 2 } },
      ctl('minus', labels.out || 'Zoom out', function () { zoomTo(cur().s / 1.6, [0, 0], null, true); }, !zoomed),
      ctl('plus', labels.in || 'Zoom in', function () { zoomTo(cur().s * 1.6, [0, 0], null, true); }, fullS[0]),
      zoomed ? ctl('reset', labels.reset || 'Reset', function () { zoomTo(min, [0, 0], 0, true); }, false) : null
    ) : null
  );
};
/* ================= AnimatedCommandPalette ================= */

var mockyUgFold = function (s) {
  s = String(s == null ? '' : s).toLowerCase();
  try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
  return s;
};
/* One word of a query against one text: the text's start, then a word's
   start, then anywhere, then its letters in order with few gaps; 0 = no. */
var mockyUgWordScore = function (q, t) {
  var i = t.indexOf(q);
  if (i === 0) return 100 - Math.min(20, t.length - q.length) * 0.5;
  if (i > 0) return /[\s\-_/.:(]/.test(t.charAt(i - 1)) ? 80 - Math.min(10, i) * 0.2 : 60 - Math.min(20, i) * 0.5;
  if (q.length < 2) return 0;
  var j = 0, gaps = 0, last = -1;
  for (var k = 0; k < t.length && j < q.length; k++) {
    if (t.charAt(k) === q.charAt(j)) { if (last >= 0) gaps += k - last - 1; last = k; j++; }
  }
  if (j < q.length || gaps > q.length * 2 + 2) return 0;
  return Math.max(5, 40 - gaps * 3);
};
/* A command against a query: every word must be found — in the label, its
   keywords, its hint or its group, worth less in that order. Accents and
   case never count: "parametres" finds "Paramètres". */
var mockyUgItemScore = function (query, item) {
  var words = mockyUgFold(query).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 1;
  var label = mockyUgFold(item.label), kw = mockyUgFold([].concat(item.keywords || []).join(' ')),
    hint = mockyUgFold(item.hint), group = mockyUgFold(item.group);
  var total = 0;
  for (var w = 0; w < words.length; w++) {
    var q = words[w];
    var best = Math.max(mockyUgWordScore(q, label), mockyUgWordScore(q, kw) * 0.9, mockyUgWordScore(q, hint) * 0.7, mockyUgWordScore(q, group) * 0.6);
    if (!best) return 0;
    total += best;
  }
  return total / words.length;
};
var MOCKY_UG_ROW = 40, MOCKY_UG_HEAD = 30, MOCKY_UG_GAP = 6, MOCKY_UG_PAD = 6;
/* The rows a query leaves, laid out with no DOM: fixed heights, so the
   highlight's place and the list's height are arithmetic, never a read. */
var mockyUgPaletteRows = function (items, query) {
  var scored = [];
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    if (!it || it.label == null) continue;
    var s = query ? mockyUgItemScore(query, it) : 1;
    if (s > 0) scored.push({ item: it, i: i, s: s });
  }
  if (query) scored.sort(function (a, b) { return b.s - a.s || a.i - b.i; });
  var order = [], by = {};
  scored.forEach(function (e) {
    var g = e.item.group == null ? '' : String(e.item.group);
    if (!by[g]) { by[g] = []; order.push(g); }
    by[g].push(e);
  });
  var rows = [], opts = [], y = MOCKY_UG_PAD;
  order.forEach(function (g, gi) {
    if (gi > 0) y += MOCKY_UG_GAP;
    if (g) { rows.push({ t: 'g', label: g, y: y }); y += MOCKY_UG_HEAD; }
    by[g].forEach(function (e) {
      opts.push(rows.length);
      rows.push({ t: 'i', item: e.item, i: e.i, y: y });
      y += MOCKY_UG_ROW;
    });
  });
  return { rows: rows, opts: opts, height: y + MOCKY_UG_PAD };
};
var mockyUgNextOpt = function (rows, opts, from, step) {
  var n = opts.length;
  for (var k = 1; k <= n; k++) {
    var j = ((from + step * k) % n + n) % n;
    if (!rows[opts[j]].item.disabled) return j;
  }
  return from;
};
var mockyUgIsMac = function () {
  try { return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || ''); } catch (e) { return true; }
};
var mockyUgKbd = function (text, key) {
  return React.createElement('kbd', { key: key, style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 20, height: 20, padding: '0 5px', borderRadius: 5, border: '1px solid ' + MOCKY_UG_LINE, background: 'rgba(127,127,127,0.1)', fontFamily: 'inherit', fontSize: 11, fontWeight: 500, lineHeight: 1, opacity: 0.85 } }, text);
};
var mockyUgKeys = function (sc) {
  if (sc == null || sc === '') return null;
  var parts = Array.isArray(sc) ? sc : String(sc).split(/\s+/);
  return React.createElement('span', { style: { display: 'inline-flex', gap: 3, flex: 'none' } }, parts.map(function (p, i) { return mockyUgKbd(p, i); }));
};

var AnimatedCommandPalette = function (props) {
  var still = mockyUgUseStill();
  var items = Array.isArray(props.items) ? props.items.filter(Boolean) : [];
  var inline = !!props.inline;
  var openPair = mockyUgUseOpen(props);
  var isOpen = inline || openPair[0], setOpen = openPair[1];
  var presentS = React.useState(isOpen);
  var present = presentS[0], setPresent = presentS[1];
  var qS = React.useState('');
  var query = qS[0], setQuery = qS[1];
  var actS = React.useState(0);
  var macS = React.useState(true);
  var trig = React.useRef(null), panel = React.useRef(null), input = React.useRef(null), list = React.useRef(null), backdrop = React.useRef(null);
  var live = React.useRef({ closing: false, prevFocus: null, kb: false, fromTrigger: false });
  mockyUgUseInk(panel, present);
  var id = mockyUgIdOf(React.useId());
  var hotkey = props.hotkey === false ? '' : String(props.hotkey || 'k').toLowerCase();

  var lay = mockyUgPaletteRows(items, query);
  var rows = lay.rows, opts = lay.opts;
  var act = opts.length ? mockyUgClamp(actS[0], 0, opts.length - 1) : -1;
  if (act >= 0 && rows[opts[act]].item.disabled) act = mockyUgNextOpt(rows, opts, act, 1);
  var setAct = function (i, kb) { live.current.kb = !!kb; actS[1](i); };
  var maxH = mockyUgNum(props.maxHeight, 160, 640, 340);
  var listH = opts.length ? Math.min(maxH, lay.height) : 96;

  React.useEffect(function () { macS[1](mockyUgIsMac()); }, []);

  /* ⌘K / Ctrl+K anywhere on the page. */
  React.useEffect(function () {
    if (!hotkey) return;
    var onKey = function (e) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || String(e.key).toLowerCase() !== hotkey) return;
      e.preventDefault();
      if (inline) { try { input.current.focus(); } catch (er) {} return; }
      live.current.fromTrigger = false;
      setOpen(!isOpenRef.current);
    };
    window.addEventListener('keydown', onKey);
    return function () { window.removeEventListener('keydown', onKey); };
  }, [hotkey, inline]);
  var isOpenRef = React.useRef(isOpen);
  isOpenRef.current = isOpen;

  var finishClose = function () { live.current.closing = false; setPresent(false); };
  React.useEffect(function () {
    if (inline) return;
    if (isOpen && !present) { live.current.closing = false; setPresent(true); return; }
    if (!isOpen && present && !live.current.closing) {
      live.current.closing = true;
      var p = panel.current;
      if (still || !p || !p.animate) { finishClose(); return; }
      var a = p.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.97)' }], { duration: 130, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
      if (backdrop.current) backdrop.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' });
      a.finished.then(finishClose, finishClose);
    }
  }, [isOpen, present]);

  /* Entrance: out of the trigger it was opened from when there is one, so
     the pill and the palette read as one object; from just above otherwise. */
  React.useLayoutEffect(function () {
    if (!present || inline) return;
    setQuery('');
    setAct(0, false);
    live.current.prevFocus = document.activeElement;
    try { input.current.focus({ preventScroll: true }); } catch (e) {}
    mockyUgLock(true);
    var p = panel.current;
    if (!still && p && p.animate) {
      var t = trig.current, origin = '50% 0%';
      if (t && live.current.fromTrigger && t.getClientRects().length) {
        var tr = t.getBoundingClientRect(), pr = p.getBoundingClientRect();
        origin = (tr.left + tr.width / 2 - pr.left).toFixed(1) + 'px ' + (tr.top + tr.height / 2 - pr.top).toFixed(1) + 'px';
      }
      p.style.transformOrigin = origin;
      p.animate([{ opacity: 0, transform: 'scale(0.94) translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.9,.25,1)' });
      if (backdrop.current) backdrop.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    }
    return function () {
      mockyUgLock(false);
      mockyUgRefocus(live.current.prevFocus);
    };
  }, [present]);

  /* The active row is kept in view when the keyboard moves it, never when
     the pointer does — the list must not scroll under a still mouse. */
  React.useLayoutEffect(function () {
    var l = list.current;
    if (!l || act < 0 || !live.current.kb) return;
    var y = rows[opts[act]].y;
    if (y - MOCKY_UG_PAD < l.scrollTop) l.scrollTop = Math.max(0, y - MOCKY_UG_PAD - (act === 0 ? MOCKY_UG_HEAD : 0));
    else if (y + MOCKY_UG_ROW + MOCKY_UG_PAD > l.scrollTop + l.clientHeight) l.scrollTop = y + MOCKY_UG_ROW + MOCKY_UG_PAD - l.clientHeight;
  }, [act, query]);

  var select = function (j) {
    if (j < 0 || j >= opts.length) return;
    var it = rows[opts[j]].item;
    if (it.disabled) return;
    if (typeof it.onSelect === 'function') it.onSelect(it);
    if (typeof props.onSelect === 'function') props.onSelect(it);
    if (!it.keepOpen && !inline) setOpen(false);
  };
  var onKeyDown = function (e) {
    var k = e.key;
    if (k === 'ArrowDown' || (k === 'n' && e.ctrlKey)) { e.preventDefault(); if (opts.length) setAct(mockyUgNextOpt(rows, opts, act, 1), true); }
    else if (k === 'ArrowUp' || (k === 'p' && e.ctrlKey)) { e.preventDefault(); if (opts.length) setAct(mockyUgNextOpt(rows, opts, act, -1), true); }
    else if (k === 'Home' && opts.length) { e.preventDefault(); setAct(mockyUgNextOpt(rows, opts, -1, 1), true); }
    else if (k === 'End' && opts.length) { e.preventDefault(); setAct(mockyUgNextOpt(rows, opts, opts.length, -1), true); }
    else if (k === 'Enter') { e.preventDefault(); select(act); }
    else if (k === 'Escape' && !inline) { e.preventDefault(); e.stopPropagation(); setOpen(false); }
    else if (k === 'Escape' && inline && query) { e.preventDefault(); setQuery(''); }
    else if (!inline) mockyUgTrap(e, panel.current);
  };

  var className = props.className || '';
  var placeholder = props.placeholder || 'Search…';
  var empty = props.emptyText || 'No results';
  var footer = Array.isArray(props.footer) ? props.footer : null;
  var hasIcons = items.some(function (it) { return it && it.icon; });
  var ease = still ? 'none' : 'transform 170ms cubic-bezier(.2,.8,.2,1), opacity 120ms ease';
  var activeId = act >= 0 ? id + '-o' + act : undefined;

  var rowEls = rows.map(function (r, idx) {
    if (r.t === 'g') {
      return React.createElement('div', { key: 'g' + idx, role: 'presentation', style: { position: 'absolute', top: r.y, left: 0, right: 0, height: MOCKY_UG_HEAD, display: 'flex', alignItems: 'flex-end', padding: '0 12px 7px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', opacity: 0.5, boxSizing: 'border-box' } }, r.label);
    }
    var j = opts.indexOf(idx), it = r.item, on = j === act;
    return React.createElement('div', {
      key: 'i' + r.i, id: id + '-o' + j, role: 'option', 'aria-selected': on, 'aria-disabled': it.disabled ? true : undefined,
      onPointerMove: function () { if (j !== act && !it.disabled) setAct(j, false); },
      onClick: function () { select(j); },
      style: { position: 'absolute', top: r.y, left: 6, right: 6, zIndex: 1, height: MOCKY_UG_ROW, display: 'flex', alignItems: 'center', gap: 10, padding: '0 10px', borderRadius: 8, cursor: it.disabled ? 'default' : 'pointer', opacity: it.disabled ? 0.42 : 1, fontSize: 14, boxSizing: 'border-box' }
    },
      hasIcons ? React.createElement('span', { 'aria-hidden': true, style: { width: 18, height: 18, flex: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', opacity: on ? 0.95 : 0.62, transition: still ? 'none' : 'opacity 120ms' } }, it.icon || null) : null,
      React.createElement('span', { style: { flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, it.label),
      it.hint != null ? React.createElement('span', { style: { flex: 'none', fontSize: 12.5, opacity: 0.5 } }, it.hint) : null,
      mockyUgKeys(it.shortcut));
  });

  var listBox = React.createElement('div', {
    ref: list, id: id + '-list', role: 'listbox', 'aria-label': props.label || placeholder,
    style: { position: 'relative', height: listH, overflowY: 'auto', overscrollBehavior: 'contain', transition: still ? 'none' : 'height 160ms cubic-bezier(.2,.8,.2,1)' }
  },
    opts.length ? React.createElement('div', { style: { position: 'relative', height: lay.height } },
      React.createElement('div', { 'aria-hidden': true, style: { position: 'absolute', left: 6, right: 6, top: 0, height: MOCKY_UG_ROW, borderRadius: 8, background: MOCKY_UG_HILITE, transform: 'translateY(' + (act >= 0 ? rows[opts[act]].y : 0) + 'px)', opacity: act >= 0 ? 1 : 0, transition: ease, pointerEvents: 'none' } }),
      rowEls
    ) : React.createElement('div', { role: 'presentation', style: { height: 96, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, opacity: 0.55 } }, empty)
  );
  var head = React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', height: 52 } },
    React.createElement('span', { style: { display: 'inline-flex', opacity: 0.5, flex: 'none' } }, mockyUgIcon('search', 18)),
    React.createElement('input', {
      ref: input, type: 'text', value: query, placeholder: placeholder, autoComplete: 'off', spellCheck: false,
      role: 'combobox', 'aria-expanded': true, 'aria-controls': id + '-list', 'aria-activedescendant': activeId, 'aria-autocomplete': 'list',
      onChange: function (e) { setQuery(e.target.value); setAct(0, true); },
      onKeyDown: onKeyDown,
      /* Centred by padding, not by a stretched height: the thumbnail capture
         drew a placeholder in a 100%-high input above the box. */
      /* html2canvas draws a placeholder in the input's own ink: in the
         thumbnail an empty search read as a typed query. */
      style: { flex: '1 1 auto', minWidth: 0, height: 52, padding: '16px 0', lineHeight: '20px', boxSizing: 'border-box', border: 0, outline: 'none', background: 'transparent', color: 'inherit', font: 'inherit', fontSize: 15.5, opacity: !query && mockyUgCapture() ? 0.5 : undefined }
    }),
    inline ? null : React.createElement('span', { style: { flex: 'none' } }, mockyUgKbd('esc'))
  );
  var foot = footer ? React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 14, padding: '9px 14px', borderTop: '1px solid ' + MOCKY_UG_LINE, fontSize: 12, opacity: 0.7 } },
    [['↑', '↓'], ['↵'], ['esc']].slice(0, footer.length).map(function (ks, i) {
      return React.createElement('span', { key: i, style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
        React.createElement('span', { style: { display: 'inline-flex', gap: 3 } }, ks.map(function (k, n) { return mockyUgKbd(k, n); })), footer[i]);
    })) : null;
  var panelStyle = Object.assign(
    { position: 'relative', width: inline ? '100%' : 'min(640px, calc(100vw - 24px))', overflow: 'hidden', pointerEvents: 'auto', outline: 'none', textAlign: 'left' },
    mockyUgHas(className, /\s(?:[\w-]+:)*rounded/) ? null : { borderRadius: 14 },
    mockyUgHas(className, /\s(?:[\w-]+:)*shadow/) ? null : { boxShadow: mockyUgShade(inline ? '0 0 0 1px rgba(127,127,127,0.18), 0 10px 30px -14px rgba(0,0,0,0.3)' : MOCKY_UG_SHADOW) },
    mockyUgSurface(className, props.style),
    props.style || null
  );
  var body = React.createElement('div', mockyUgPass(inline ? props : {}, Object.assign({
    ref: panel, className: className || undefined, style: panelStyle,
    role: inline ? 'search' : 'dialog', 'aria-modal': inline ? undefined : true, 'aria-label': props.label || placeholder,
    onKeyDown: inline ? undefined : function (e) { if (e.target !== input.current) onKeyDown(e); }, 'data-mocky-palette': ''
  }, mockyUgSurfaceAttrs(className, props.style))),
    head,
    React.createElement('div', { style: { height: 1, background: MOCKY_UG_LINE } }),
    listBox,
    foot);
  if (inline) return body;

  var showTrigger = props.trigger !== false;
  var triggerLabel = typeof props.trigger === 'string' ? props.trigger : placeholder;
  var tClass = props.triggerClassName || '';
  var trigger = showTrigger ? React.createElement('button', mockyUgPass(props, {
    ref: trig, type: 'button', className: tClass || undefined, 'aria-haspopup': 'dialog', 'aria-expanded': isOpen, 'data-ug-focus': '',
    onClick: function () { live.current.fromTrigger = true; setOpen(true); },
    style: Object.assign({ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', font: 'inherit' },
      tClass ? null : { height: 38, minWidth: 230, padding: '0 8px 0 12px', borderRadius: 10, border: '1px solid ' + MOCKY_UG_LINE, background: 'rgba(127,127,127,0.07)', color: 'inherit', fontSize: 14 })
  }),
    React.createElement('span', { style: { display: 'inline-flex', opacity: 0.55 } }, mockyUgIcon('search', 16)),
    React.createElement('span', { style: { flex: '1 1 auto', textAlign: 'left', opacity: 0.6 } }, triggerLabel),
    hotkey ? React.createElement('span', { style: { display: 'inline-flex', gap: 3 } }, mockyUgKbd(macS[0] ? '⌘' : 'Ctrl', 'm'), mockyUgKbd(hotkey.toUpperCase(), 'k')) : null
  ) : null;
  var overlay = present ? React.createElement(React.Fragment, null,
    React.createElement('div', { ref: backdrop, 'aria-hidden': true, onPointerDown: function () { setOpen(false); }, style: { position: 'fixed', inset: 0, zIndex: 2147482100, background: 'rgba(0,0,0,0.42)' } }),
    React.createElement('div', { style: { position: 'fixed', inset: 0, zIndex: 2147482101, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', paddingTop: '13vh', pointerEvents: 'none' } }, body)
  ) : null;
  return React.createElement(React.Fragment, null, trigger, React.createElement(MockyUgLayer, { show: present }, overlay));
};
/* ================= AnimatedContextMenu ================= */

var MOCKY_UG_MI = 32, MOCKY_UG_MSEP = 9, MOCKY_UG_MHEAD = 28, MOCKY_UG_MPAD = 5;
/* Fixed row heights again, for the same reason as the palette: the
   highlight's place and a submenu's anchor are sums, never reads. */
var mockyUgMenuRows = function (items) {
  var rows = [], y = 0;
  (Array.isArray(items) ? items : []).forEach(function (it) {
    if (!it) return;
    var t = it.separator ? 's' : it.heading != null ? 'h' : 'i';
    rows.push({ t: t, item: it, y: y });
    y += t === 's' ? MOCKY_UG_MSEP : t === 'h' ? MOCKY_UG_MHEAD : MOCKY_UG_MI;
  });
  return { rows: rows, height: y + MOCKY_UG_MPAD * 2 };
};
var mockyUgMenuStep = function (rows, from, step) {
  var n = rows.length;
  for (var k = 1; k <= n; k++) {
    var j = from + step * k;
    j = ((j % n) + n) % n;
    if (rows[j].t === 'i' && !rows[j].item.disabled) return j;
  }
  return from;
};
/* A menu of w × h opened at (x, y): right of and below the point; flipped to
   the other side of it when that side is short of room; then pushed inside
   the window's margin. The origin is the corner nearest the point, so it
   grows out of the pointer whichever way it opened. */
var mockyUgPlace = function (x, y, w, h, vw, vh, m) {
  m = m == null ? 8 : m;
  var left = x, top = y, ox = 'left', oy = 'top';
  if (x + w > vw - m && x - w >= m) { left = x - w; ox = 'right'; }
  if (y + h > vh - m && y - h >= m) { top = y - h; oy = 'bottom'; }
  left = mockyUgClamp(left, m, Math.max(m, vw - m - w));
  top = mockyUgClamp(top, m, Math.max(m, vh - m - h));
  return { left: left, top: top, origin: oy + ' ' + ox };
};
/* A submenu beside its row: to the right of its menu, or to the left when
   the right is short of room; level with the row, then kept in the window. */
var mockyUgPlaceSub = function (row, w, h, vw, vh, m) {
  m = m == null ? 8 : m;
  var left = row.right - 2, ox = 'left';
  if (left + w > vw - m && row.left - w + 2 >= m) { left = row.left - w + 2; ox = 'right'; }
  left = mockyUgClamp(left, m, Math.max(m, vw - m - w));
  var top = mockyUgClamp(row.top - MOCKY_UG_MPAD, m, Math.max(m, vh - m - h));
  return { left: left, top: top, origin: 'top ' + ox };
};
/* Is p in the triangle a b c? The pointer between where it just was and the
   open submenu's near edge is on its way there, and the row it crosses on
   the way must not steal the submenu from under it. */
var mockyUgInTriangle = function (p, a, b, c) {
  var s = function (p1, p2, p3) { return (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]); };
  var d1 = s(p, a, b), d2 = s(p, b, c), d3 = s(p, c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};

var MockyUgMenuPanel = function (props) {
  var el = React.useRef(null);
  var lay = mockyUgMenuRows(props.items);
  React.useLayoutEffect(function () {
    var p = el.current;
    if (!p) return;
    props.reg(props.level, p);
    var vw = window.innerWidth, vh = window.innerHeight;
    var pos = props.at.row ? mockyUgPlaceSub(props.at.row, p.offsetWidth, p.offsetHeight, vw, vh) : mockyUgPlace(props.at.x, props.at.y, p.offsetWidth, p.offsetHeight, vw, vh);
    p.style.left = pos.left + 'px';
    p.style.top = pos.top + 'px';
    p.style.transformOrigin = pos.origin;
    p.style.visibility = 'visible';
    try { p.focus({ preventScroll: true }); } catch (e) {}
    if (!props.still && p.animate) {
      if (props.at.row) {
        var dx = pos.origin.indexOf('right') >= 0 ? 6 : -6;
        p.animate([{ opacity: 0, transform: 'translateX(' + dx + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 150, easing: 'cubic-bezier(.2,.9,.3,1)' });
      } else {
        p.animate([{ opacity: 0, transform: 'scale(0.94)' }, { opacity: 1, transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2,.9,.3,1)' });
        var kids = p.querySelectorAll('[data-ug-mrow]');
        for (var i = 0; i < kids.length; i++) {
          kids[i].animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: 25 + i * 16, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
        }
      }
    }
    return function () { props.reg(props.level, null); };
  }, [props.at]);

  var hasSlot = props.items.some(function (it) { return it && (it.icon || it.checked !== undefined); });
  var act = props.active >= 0 ? lay.rows[props.active] : null;
  var className = props.className || '';
  var rowEls = lay.rows.map(function (r, idx) {
    if (r.t === 's') return React.createElement('div', { key: idx, role: 'separator', 'data-ug-mrow': '', style: { height: MOCKY_UG_MSEP, display: 'flex', alignItems: 'center', padding: '0 6px' } }, React.createElement('div', { style: { height: 1, flex: 1, background: MOCKY_UG_LINE } }));
    if (r.t === 'h') return React.createElement('div', { key: idx, role: 'presentation', 'data-ug-mrow': '', style: { height: MOCKY_UG_MHEAD, display: 'flex', alignItems: 'flex-end', padding: '0 10px 6px', fontSize: 11, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', opacity: 0.5, whiteSpace: 'nowrap', boxSizing: 'border-box' } }, r.item.heading);
    var it = r.item, sub = !!(it.items && it.items.length), on = props.active === idx;
    return React.createElement('div', {
      key: idx, id: props.id + '-' + props.level + '-' + idx, 'data-ug-mrow': '',
      role: it.checked !== undefined ? 'menuitemcheckbox' : 'menuitem',
      'aria-checked': it.checked !== undefined ? !!it.checked : undefined,
      'aria-disabled': it.disabled ? true : undefined,
      'aria-haspopup': sub ? 'menu' : undefined,
      'aria-expanded': sub ? props.sub === idx : undefined,
      onPointerMove: function (e) { props.onHover(props.level, idx, e); },
      onClick: function () { props.onPick(props.level, idx); },
      style: { position: 'relative', zIndex: 1, height: MOCKY_UG_MI, display: 'flex', alignItems: 'center', gap: 8, padding: '0 10px 0 ' + (hasSlot ? 8 : 10) + 'px', fontSize: 13.5, whiteSpace: 'nowrap', cursor: 'default', color: it.danger ? '#e5484d' : undefined, opacity: it.disabled ? 0.42 : 1, boxSizing: 'border-box' }
    },
      hasSlot ? React.createElement('span', { 'aria-hidden': true, style: { width: 16, height: 16, flex: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.7 } },
        it.checked !== undefined ? (it.checked ? mockyUgIcon('check', 14, { strokeWidth: 2.6 }) : null) : (it.icon || null)) : null,
      React.createElement('span', { style: { flex: '1 1 auto' } }, it.label),
      it.shortcut ? React.createElement('span', { style: { marginLeft: 22, fontSize: 12, opacity: 0.5, letterSpacing: '0.02em' } }, it.shortcut) : null,
      sub ? React.createElement('span', { 'aria-hidden': true, style: { marginLeft: 14, display: 'inline-flex', opacity: 0.55 } }, mockyUgIcon('chevron', 14)) : null);
  });
  return React.createElement('div', Object.assign({
    ref: el, role: 'menu', tabIndex: -1, 'aria-orientation': 'vertical', 'aria-label': props.label || undefined,
    'aria-activedescendant': act && act.t === 'i' ? props.id + '-' + props.level + '-' + props.active : undefined,
    className: className || undefined, 'data-mocky-menu': String(props.level),
    onKeyDown: function (e) { props.onKey(props.level, e); },
    onPointerLeave: function () { props.onLeave(props.level); },
    onContextMenu: function (e) { e.preventDefault(); }
  }, mockyUgSurfaceAttrs(className), {
    style: Object.assign(
      { position: 'fixed', left: 0, top: 0, visibility: 'hidden', zIndex: 2147482200 + props.level, minWidth: 200, maxWidth: 340, padding: MOCKY_UG_MPAD, outline: 'none', boxSizing: 'border-box', userSelect: 'none', WebkitUserSelect: 'none' },
      mockyUgHas(className, /\s(?:[\w-]+:)*rounded/) ? null : { borderRadius: 11 },
      mockyUgHas(className, /\s(?:[\w-]+:)*shadow/) ? null : { boxShadow: mockyUgShade(MOCKY_UG_SHADOW) },
      mockyUgSurface(className)
    )
  }),
    React.createElement('div', { 'aria-hidden': true, style: { position: 'absolute', left: MOCKY_UG_MPAD, right: MOCKY_UG_MPAD, top: MOCKY_UG_MPAD, height: MOCKY_UG_MI, borderRadius: 7, pointerEvents: 'none', background: act && act.item.danger ? 'rgba(229,72,77,0.14)' : MOCKY_UG_HILITE, transform: 'translateY(' + (act ? act.y : 0) + 'px)', opacity: act && act.t === 'i' ? 1 : 0, transition: props.still ? 'none' : 'transform 120ms cubic-bezier(.2,.8,.2,1), opacity 90ms ease, background-color 120ms' } }),
    rowEls);
};

var AnimatedContextMenu = function (props) {
  var still = mockyUgUseStill();
  var items = Array.isArray(props.items) ? props.items.filter(Boolean) : [];
  var menusS = React.useState([]);
  var menus = menusS[0], setMenus = menusS[1];
  var menusRef = React.useRef(menus);
  menusRef.current = menus;
  var area = React.useRef(null);
  var nodes = React.useRef([]);
  var L = React.useRef({ prevFocus: null, timer: 0, pending: 0, press: 0, pressedAt: 0, last: [], seq: 0 }).current;
  var id = mockyUgIdOf(React.useId());
  var propsRef = React.useRef(props);
  propsRef.current = props;
  var rowsOf = function (m) { return mockyUgMenuRows(m.items).rows; };
  var tell = function (v) { var cb = propsRef.current.onOpenChange; if (typeof cb === 'function') cb(v); };

  var openAt = function (x, y, kb) {
    clearTimeout(L.timer); clearTimeout(L.pending);
    if (!menusRef.current.length) { L.prevFocus = document.activeElement; tell(true); }
    var rows = mockyUgMenuRows(items).rows;
    setMenus([{ items: items, at: { x: x, y: y }, active: kb ? mockyUgMenuStep(rows, -1, 1) : -1, sub: -1, key: ++L.seq }]);
  };
  var closeAll = function (refocus) {
    clearTimeout(L.timer); clearTimeout(L.pending);
    var ms = menusRef.current;
    if (!ms.length || ms.closing) return;
    var key = ms[0].key;
    var done = function () {
      var now = menusRef.current;
      if (now.length && now[0].key !== key) return;
      setMenus([]);
      tell(false);
      if (refocus) mockyUgRefocus(L.prevFocus);
    };
    var ps = nodes.current.filter(Boolean);
    if (still || !ps.length || !ps[0].animate) { done(); return; }
    ms.closing = true;
    var a = null;
    ps.forEach(function (p) { a = p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, easing: 'ease-in', fill: 'forwards' }); });
    a.finished.then(done, done);
  };
  var focusLevel = function (level) {
    var p = nodes.current[level];
    if (p && document.activeElement !== p) { try { p.focus({ preventScroll: true }); } catch (e) {} }
  };
  var setActive = function (level, idx) {
    setMenus(function (ms) {
      if (!ms[level]) return ms;
      var m = Object.assign({}, ms[level], { active: idx });
      var out = ms.slice(0, level).concat([m]);
      /* The open submenu belongs to its row: kept while that row is active. */
      if (ms[level + 1] && ms[level].sub === idx) out = out.concat(ms.slice(level + 1));
      else m.sub = -1;
      return out;
    });
  };
  var openSub = function (level, idx, kb) {
    var p = nodes.current[level], m = menusRef.current[level];
    if (!p || !m) return;
    var r = rowsOf(m)[idx];
    if (!r || !r.item.items || r.item.disabled) return;
    if (m.sub === idx && menusRef.current[level + 1]) { if (kb) focusLevel(level + 1); return; }
    var pr = p.getBoundingClientRect();
    var top = pr.top + MOCKY_UG_MPAD + r.y;
    var subRows = mockyUgMenuRows(r.item.items).rows;
    setMenus(function (ms) {
      if (!ms[level]) return ms;
      var out = ms.slice(0, level + 1);
      out[level] = Object.assign({}, out[level], { active: idx, sub: idx });
      out.push({ items: r.item.items, at: { row: { left: pr.left, right: pr.right, top: top, bottom: top + MOCKY_UG_MI } }, active: kb ? mockyUgMenuStep(subRows, -1, 1) : -1, sub: -1, key: ++L.seq });
      return out;
    });
  };
  var closeFrom = function (level) {
    setMenus(function (ms) {
      var out = ms.slice(0, level);
      if (out[level - 1]) out[level - 1] = Object.assign({}, out[level - 1], { sub: -1 });
      return out;
    });
    setTimeout(function () { focusLevel(level - 1); }, 0);
  };
  var activateRow = function (level, idx) {
    var m = menusRef.current[level];
    if (!m) return;
    var r = rowsOf(m)[idx];
    clearTimeout(L.timer);
    if (m.active !== idx) setActive(level, r && r.t === 'i' && !r.item.disabled ? idx : -1);
    if (r && r.item.items && !r.item.disabled && m.sub !== idx) {
      L.timer = setTimeout(function () { openSub(level, idx, false); }, still ? 0 : 90);
    }
  };
  var onHover = function (level, idx, e) {
    var ms = menusRef.current, m = ms[level];
    if (!m) return;
    focusLevel(level);
    var p = [e.clientX, e.clientY], prev = L.last[level];
    L.last[level] = p;
    if (m.active === idx) return;
    var subEl = ms[level + 1] ? nodes.current[level + 1] : null;
    if (subEl && m.sub !== idx && prev) {
      var sr = subEl.getBoundingClientRect();
      var near = sr.left >= p[0] ? sr.left : sr.right;
      if (mockyUgInTriangle(p, prev, [near, sr.top - 6], [near, sr.bottom + 6])) {
        clearTimeout(L.pending);
        L.pending = setTimeout(function () { if (L.last[level] === p) activateRow(level, idx); }, 150);
        return;
      }
    }
    clearTimeout(L.pending);
    activateRow(level, idx);
  };
  var onLeave = function (level) {
    clearTimeout(L.pending);
    var m = menusRef.current[level];
    if (m && m.sub < 0 && m.active >= 0) { clearTimeout(L.timer); setActive(level, -1); }
  };
  var pick = function (level, idx) {
    var m = menusRef.current[level];
    if (!m) return;
    var r = rowsOf(m)[idx];
    if (!r || r.t !== 'i' || r.item.disabled) return;
    if (r.item.items) { clearTimeout(L.timer); openSub(level, idx, false); return; }
    if (typeof r.item.onSelect === 'function') r.item.onSelect(r.item);
    if (typeof propsRef.current.onSelect === 'function') propsRef.current.onSelect(r.item);
    if (!r.item.keepOpen) closeAll(true);
  };
  var onKey = function (level, e) {
    var m = menusRef.current[level];
    if (!m) return;
    var rows = rowsOf(m), k = e.key;
    var move = function (j) { e.preventDefault(); clearTimeout(L.timer); setActive(level, j); };
    if (k === 'ArrowDown') move(mockyUgMenuStep(rows, m.active, 1));
    else if (k === 'ArrowUp') move(mockyUgMenuStep(rows, m.active < 0 ? rows.length : m.active, -1));
    else if (k === 'Home') move(mockyUgMenuStep(rows, -1, 1));
    else if (k === 'End') move(mockyUgMenuStep(rows, rows.length, -1));
    else if (k === 'ArrowRight' || k === 'Enter' || k === ' ') {
      var r = rows[m.active];
      e.preventDefault();
      if (r && r.item.items) openSub(level, m.active, true);
      else if (r && k !== 'ArrowRight') pick(level, m.active);
    } else if ((k === 'ArrowLeft' || k === 'Escape') && level > 0) { e.preventDefault(); e.stopPropagation(); closeFrom(level); }
    else if (k === 'Escape' || k === 'Tab') { e.preventDefault(); e.stopPropagation(); closeAll(true); }
    else if (k.length === 1 && /\S/.test(k)) {
      /* Type the first letter of a row to reach it. */
      var c = mockyUgFold(k);
      for (var s = 1; s <= rows.length; s++) {
        var j = (Math.max(m.active, -1) + s) % rows.length, rr = rows[j];
        if (rr.t === 'i' && !rr.item.disabled && mockyUgFold(typeof rr.item.label === 'string' ? rr.item.label : '').charAt(0) === c) { move(j); break; }
      }
    }
  };

  /* Open, it closes on a press anywhere else, on scroll, on resize and when
     the window loses focus — a menu left floating over a moved page points
     at nothing. */
  var openNow = menus.length > 0;
  React.useEffect(function () {
    if (!openNow) return;
    var inside = function (t) { return nodes.current.some(function (n) { return n && t && n.contains(t); }); };
    var onDown = function (e) { if (!inside(e.target)) closeAll(false); };
    var onAway = function () { closeAll(false); };
    var onScroll = function (e) { if (!inside(e.target)) closeAll(false); };
    document.addEventListener('pointerdown', onDown, true);
    window.addEventListener('blur', onAway);
    window.addEventListener('resize', onAway);
    window.addEventListener('scroll', onScroll, true);
    return function () {
      document.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('blur', onAway);
      window.removeEventListener('resize', onAway);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [openNow]);
  React.useEffect(function () { return function () { clearTimeout(L.timer); clearTimeout(L.pending); clearTimeout(L.press); }; }, []);

  /* The menu is portalled, and React bubbles a portal's events through the
     tree it was rendered from: a right click on a row of the open menu
     reached the area and reopened the menu at that row, its submenu gone. */
  var fromMenu = function (e) { return !!(area.current && e.target && e.target.nodeType && !area.current.contains(e.target)); };
  var onContextMenu = function (e) {
    if (fromMenu(e)) { e.preventDefault(); return; }
    if (props.disabled || !items.length) return;
    e.preventDefault();
    /* Android also sends one at the end of the long press we already answered. */
    if (mockyUgNow() - L.pressedAt < 800) return;
    var x = e.clientX, y = e.clientY, kb = false;
    if (!x && !y) {
      /* From the keyboard (Shift+F10, the menu key): at the focused element. */
      var t = e.target && e.target.getBoundingClientRect ? e.target.getBoundingClientRect() : null;
      if (t) { x = t.left + Math.min(24, t.width / 2); y = t.top + Math.min(t.height, 32); }
      kb = true;
    }
    openAt(x, y, kb);
  };
  /* Touch has no right button: a still press of half a second opens it, and
     the click the finger's release would make is not delivered. */
  var onPointerDown = function (e) {
    if (e.pointerType !== 'touch' || props.disabled || !items.length || fromMenu(e)) return;
    var x = e.clientX, y = e.clientY, el = area.current;
    clearTimeout(L.press);
    if (el) { el.style.webkitUserSelect = 'none'; el.style.userSelect = 'none'; }
    var off = function () {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', cancel);
      window.removeEventListener('pointercancel', cancel);
      if (el) { el.style.webkitUserSelect = ''; el.style.userSelect = ''; }
    };
    var cancel = function () { clearTimeout(L.press); off(); };
    var mv = function (ev) { if (Math.hypot(ev.clientX - x, ev.clientY - y) > 10) cancel(); };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', cancel);
    window.addEventListener('pointercancel', cancel);
    L.press = setTimeout(function () {
      off();
      L.pressedAt = mockyUgNow();
      var eat = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
      var release = function () {
        window.removeEventListener('pointerup', release, true);
        setTimeout(function () { window.removeEventListener('click', eat, true); }, 60);
      };
      window.addEventListener('click', eat, true);
      window.addEventListener('pointerup', release, true);
      openAt(x, y, false);
    }, 500);
  };

  var panels = menus.map(function (m, level) {
    return React.createElement(MockyUgMenuPanel, {
      key: m.key, level: level, items: m.items, at: m.at, active: m.active, sub: m.sub, id: id, still: still,
      className: props.menuClassName, label: props.label,
      reg: function (lv, n) { nodes.current[lv] = n; },
      onHover: onHover, onLeave: onLeave, onPick: pick, onKey: onKey
    });
  });
  var className = props.className || '';
  return React.createElement(props.as || 'div', mockyUgPass(props, {
    ref: area, className: className || undefined,
    style: Object.assign({ WebkitTouchCallout: 'none' }, props.style || null),
    onContextMenu: onContextMenu, onPointerDown: onPointerDown, 'data-mocky-context-area': ''
  }), props.children, React.createElement(MockyUgLayer, { show: menus.length > 0 }, panels));
};
/* ================= AnimatedMegaMenu ================= */

/* Where a panel of width w goes under a trigger: centred on it, then kept
   inside the window's margin. Both in window pixels. */
var mockyUgMegaLeft = function (center, w, vw, m) {
  m = m == null ? 8 : m;
  return mockyUgClamp(center - w / 2, m, Math.max(m, vw - m - w));
};
/* A scaled box keeps round corners only if its radius is divided by the
   scale it is drawn at — otherwise a panel growing from 300 px to 600 px
   would have its corners stretched into ovals on the way. */
var mockyUgRadius = function (r, sx, sy) {
  return (r / Math.max(0.05, sx)).toFixed(2) + 'px / ' + (r / Math.max(0.05, sy)).toFixed(2) + 'px';
};

var AnimatedMegaMenu = function (props) {
  var still = mockyUgUseStill();
  var items = Array.isArray(props.items) ? props.items.filter(Boolean) : [];
  var hasPanel = function (i) { return i >= 0 && items[i] && items[i].content != null && items[i].content !== false; };
  var initial = typeof props.defaultOpen === 'number' && hasPanel(props.defaultOpen) ? props.defaultOpen : -1;
  var actS = React.useState(initial);
  var active = actS[0], setActive = actS[1];
  var layersS = React.useState(initial >= 0 ? [{ i: initial, k: 0, dir: 0, out: false }] : []);
  var layers = layersS[0], setLayers = layersS[1];
  var measuredS = React.useState(false);
  var measured = measuredS[0], setMeasured = measuredS[1];
  var nav = React.useRef(null), list = React.useRef(null), pill = React.useRef(null), bg = React.useRef(null), clip = React.useRef(null);
  var trig = React.useRef([]), layerEls = React.useRef({});
  var L = React.useRef({ seq: 0, openT: 0, closeT: 0, hoverAt: 0, bgOn: false, r: 14, W: 1, H: 1, X: 0, lefts: {}, pillOn: false, active: initial }).current;
  L.active = active;
  var id = mockyUgIdOf(React.useId());
  var gap = mockyUgNum(props.gap, 0, 40, 10);

  var eng = mockyUgUseMotion(function (v) {
    var b = bg.current;
    if (b && v.w) {
      var sx = v.w.x / L.W, sy = v.h.x / L.H;
      b.style.transform = 'translate3d(' + (v.x.x - L.X).toFixed(2) + 'px,0,0) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')';
      b.style.borderRadius = mockyUgRadius(L.r, sx, sy);
      /* The contents are cut to the ground as it travels: a panel leaving
         towards a narrower one slid its dark text out over the page, beside
         the white box it belonged to. */
      var c = clip.current;
      if (c) {
        var x0 = v.x.x - 1, x1 = v.x.x + v.w.x + 1, y0 = gap - 1, y1 = gap + v.h.x + 1;
        c.style.clipPath = 'polygon(' + x0.toFixed(1) + 'px ' + y0 + 'px,' + x1.toFixed(1) + 'px ' + y0 + 'px,' + x1.toFixed(1) + 'px ' + y1.toFixed(1) + 'px,' + x0.toFixed(1) + 'px ' + y1.toFixed(1) + 'px)';
      }
    }
    var p = pill.current;
    if (p && v.px) {
      var ph = p.offsetHeight || 34, psx = v.pw.x / 100;
      p.style.transform = 'translate3d(' + v.px.x.toFixed(2) + 'px,0,0) scale(' + psx.toFixed(4) + ',1)';
      p.style.borderRadius = mockyUgRadius(ph / 2, psx, 1);
      p.style.opacity = String(mockyUgClamp(v.po ? v.po.x : 0, 0, 1));
    }
  }, still);

  /* The pill under the trigger the pointer is on, gliding between them. */
  var pillTo = function (i) {
    var t = trig.current[i], l = list.current;
    if (!t || !l) return;
    var x = t.offsetLeft, w = t.offsetWidth;
    if (!L.pillOn) { eng.jump('px', x); eng.jump('pw', w); eng.jump('po', 0); }
    L.pillOn = true;
    eng.to('px', x, { k: 520, c: 44, eps: 0.2 });
    eng.to('pw', w, { k: 520, c: 44, eps: 0.2 });
    eng.to('po', 1, { k: 400, c: 40, eps: 0.005 });
  };
  var pillOff = function () {
    if (!L.pillOn) return;
    if (L.active >= 0) { pillTo(L.active); return; }
    L.pillOn = false;
    eng.to('po', 0, { k: 400, c: 40, eps: 0.005 });
  };

  var show = function (i) {
    clearTimeout(L.openT); clearTimeout(L.closeT);
    if (!hasPanel(i)) { hide(); return; }
    if (i === L.active) return;
    var dir = L.active < 0 ? 0 : i > L.active ? 1 : -1;
    L.active = i;
    setActive(i);
    setLayers(function (ls) {
      return ls.map(function (l) { return l.out ? l : Object.assign({}, l, { out: true, dir: dir }); })
        .concat([{ i: i, k: ++L.seq, dir: dir, out: false }]);
    });
  };
  var hide = function () {
    clearTimeout(L.openT); clearTimeout(L.closeT);
    if (L.active < 0) return;
    L.active = -1;
    setActive(-1);
    setLayers(function (ls) { return ls.map(function (l) { return l.out ? l : Object.assign({}, l, { out: true, dir: 0 }); }); });
  };
  var drop = function (k) { setLayers(function (ls) { return ls.filter(function (l) { return l.k !== k; }); }); };

  /* The open layer, measured and placed under its trigger, and the ground
     sent to its size and place: sprung from wherever it was, or faded in
     where it lands when nothing was open. Called again whenever the content
     changes size — Tailwind's runtime writes an arbitrary class's CSS a task
     AFTER mount, so the first measure of a w-[560px] panel read 207 px. */
  var layersRef = React.useRef(layers);
  layersRef.current = layers;
  var place = function () {
    var l = layersRef.current.filter(function (x) { return !x.out; })[0];
    var el = l && layerEls.current[l.k], n = nav.current, b = bg.current;
    if (!el || !n) return;
    var nr = n.getBoundingClientRect(), vw = window.innerWidth || 1280;
    var w = el.offsetWidth, h = el.offsetHeight, t = trig.current[l.i];
    var tr = t ? t.getBoundingClientRect() : nr;
    var left = mockyUgMegaLeft(tr.left + tr.width / 2, w, vw) - nr.left;
    L.lefts[l.k] = left;
    el.style.left = left + 'px';
    if (still) return;
    if (!b || (L.bgOn && L.W === w && L.H === h && L.X === left)) return;
    if (!L.r0) {
      var r0 = parseFloat(window.getComputedStyle(b).borderTopLeftRadius);
      L.r = isFinite(r0) && r0 > 0 ? r0 : 14;
      L.r0 = true;
    }
    var from = L.bgOn ? { x: eng.get('x', left), w: eng.get('w', w), h: eng.get('h', h) } : null;
    L.W = w; L.H = h; L.X = left;
    b.style.left = left + 'px';
    b.style.width = w + 'px';
    b.style.height = h + 'px';
    if (from && !still) {
      eng.jump('x', from.x); eng.jump('w', from.w); eng.jump('h', from.h);
      var o = { k: 420, c: 40, eps: 0.2 };
      eng.to('x', left, o); eng.to('w', w, o); eng.to('h', h, o);
    } else {
      eng.jump('x', left); eng.jump('w', w); eng.jump('h', h);
      eng.paint();
      if (!from && !still && b.animate) b.animate([{ opacity: 0, transform: 'translate3d(0,-6px,0) scale(0.98)' }, { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }], { duration: 200, easing: 'cubic-bezier(.2,.9,.3,1)' });
    }
    b.style.opacity = '1';
    L.bgOn = true;
  };
  React.useLayoutEffect(function () {
    var incoming = null;
    layers.forEach(function (l) {
      var el = layerEls.current[l.k];
      if (!el || l.placed) return;
      l.placed = true;
      if (!l.out) incoming = { l: l, el: el };
    });
    if (layers.length && !measured) setMeasured(true);
    if (incoming) {
      place();
      var inc = incoming;
      if (!still && inc.el.animate) {
        var dx = inc.l.dir * 28;
        inc.el.animate([{ opacity: 0, transform: dx ? 'translate3d(' + dx + 'px,0,0)' : 'translate3d(0,-4px,0)' }, { opacity: 1, transform: 'none' }], { duration: inc.l.dir ? 300 : 220, delay: inc.l.dir ? 30 : 0, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
      }
    }
    layers.forEach(function (l) {
      if (!l.out || l.leaving) return;
      l.leaving = true;
      var el = layerEls.current[l.k], k = l.k;
      var last = !layers.some(function (x) { return !x.out; });
      if (last && bg.current) {
        L.bgOn = false;
        var b2 = bg.current;
        if (!still && b2.animate) b2.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' }).finished.then(function () { if (!L.bgOn) b2.style.opacity = '0'; b2.getAnimations().forEach(function (a) { a.cancel(); }); }, function () {});
        else b2.style.opacity = '0';
      }
      if (still || !el || !el.animate) { drop(k); return; }
      var dx2 = -l.dir * 28;
      /* Gone in the first half of its slide, the new one arriving 30 ms in:
         faded on an ease-in, the old words stayed opaque while the new ones
         came and mid-way the panel held three menus printed over each other;
         with the new ones held back longer, it was an empty white box. */
      var gone = dx2 ? 'translate3d(' + dx2 + 'px,0,0)' : 'translate3d(0,-4px,0)';
      el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: dx2 ? 'translate3d(' + (dx2 * 0.5) + 'px,0,0)' : gone, offset: 0.5 }, { opacity: 0, transform: gone }], { duration: l.dir ? 220 : 140, easing: 'cubic-bezier(.25,.6,.3,1)', fill: 'forwards' })
        .finished.then(function () { drop(k); }, function () { drop(k); });
    });
  }, [layers]);
  /* The ground and the words are siblings (the cut must not take the
     ground's shadow), so the words cannot inherit the ground's ink: once
     measured, a layer lost panelClass and the default surface and wore the
     <nav>'s colour — white on the white panel under a dark header, dark on a
     "bg-zinc-900 text-white" one. What the ground's class says about TEXT is
     read off the ground, after its ink is checked, and handed to the layers'
     parent. Again a few times after opening, for Tailwind's late CSS. */
  var syncText = function () {
    var b = bg.current, c = clip.current;
    if (!b || !c) return;
    try {
      mockyUgInkIn(b);
      var cs = window.getComputedStyle(b);
      c.style.color = cs.color;
      c.style.fontFamily = cs.fontFamily;
      c.style.fontSize = cs.fontSize;
      c.style.lineHeight = cs.lineHeight;
      c.style.fontWeight = cs.fontWeight;
      c.style.letterSpacing = cs.letterSpacing;
    } catch (e) {}
  };
  React.useLayoutEffect(syncText);
  React.useEffect(function () {
    var ts = [90, 400, 1300].map(function (ms) { return setTimeout(syncText, ms); });
    return function () { ts.forEach(clearTimeout); };
  }, [active >= 0]);
  React.useEffect(function () {
    var l = layers.filter(function (x) { return !x.out; })[0];
    var el = l && layerEls.current[l.k];
    if (!el || typeof ResizeObserver === 'undefined') return;
    var ro = new ResizeObserver(function () { place(); });
    ro.observe(el);
    return function () { ro.disconnect(); };
  }, [layers]);

  React.useEffect(function () {
    if (active < 0) return;
    var onDown = function (e) { if (nav.current && !nav.current.contains(e.target)) hide(); };
    /* Escape from anywhere, not only from the trigger or the panel: a click
       on the panel's plain text leaves focus on <body>, and a panel opened
       by hover never had it — both stayed open under Escape (WCAG 1.4.13
       asks that it close without moving the pointer). Focus goes back to
       the trigger only if it was nowhere or in the menu; a field elsewhere
       on the page keeps it. */
    var onKey = function (e) {
      if (e.key !== 'Escape' || e.defaultPrevented || L.active < 0) return;
      var i = L.active, a = document.activeElement;
      e.preventDefault();
      hide();
      if ((!a || a === document.body || (nav.current && nav.current.contains(a))) && trig.current[i]) trig.current[i].focus();
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return function () { document.removeEventListener('pointerdown', onDown, true); document.removeEventListener('keydown', onKey); };
  }, [active >= 0]);
  React.useEffect(function () { return function () { clearTimeout(L.openT); clearTimeout(L.closeT); }; }, []);
  React.useEffect(function () { if (active >= 0) pillTo(active); else pillOff(); }, [active]);

  var mouse = function (e) { return e.pointerType === 'mouse' || e.pointerType === 'pen'; };
  var focusIn = function (i, last) {
    var l = layers.filter(function (x) { return !x.out && x.i === i; })[0];
    var el = l && layerEls.current[l.k];
    if (!el) return false;
    var f = el.querySelectorAll(MOCKY_UG_FOCUSABLE);
    if (!f.length) return false;
    f[last ? f.length - 1 : 0].focus();
    return true;
  };
  var onTriggerKey = function (i, e) {
    var k = e.key, n = items.length;
    if (k === 'ArrowRight' || k === 'ArrowLeft') {
      e.preventDefault();
      var j = (i + (k === 'ArrowRight' ? 1 : -1) + n) % n;
      if (trig.current[j]) trig.current[j].focus();
      if (L.active >= 0) show(j);
    } else if (k === 'ArrowDown' && hasPanel(i)) {
      e.preventDefault();
      show(i);
      setTimeout(function () { focusIn(i); }, 30);
    } else if (k === 'Tab' && !e.shiftKey && L.active === i) {
      if (focusIn(i)) e.preventDefault();
    } else if (k === 'Escape' && L.active >= 0) { e.preventDefault(); hide(); }
  };
  /* Tab runs through the open panel as if it sat right after its trigger. */
  var onPanelKey = function (e) {
    var i = L.active;
    if (i < 0) return;
    if (e.key === 'Escape') { e.preventDefault(); hide(); if (trig.current[i]) trig.current[i].focus(); return; }
    if (e.key !== 'Tab') return;
    var l = layers.filter(function (x) { return !x.out && x.i === i; })[0];
    var el = l && layerEls.current[l.k];
    if (!el) return;
    var f = el.querySelectorAll(MOCKY_UG_FOCUSABLE);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); trig.current[i].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
      e.preventDefault();
      hide();
      var nx = trig.current[i + 1];
      if (nx) nx.focus(); else if (trig.current[i]) trig.current[i].focus();
    }
  };

  var className = props.className || '';
  var panelClass = props.panelClassName || '';
  var tClass = props.triggerClassName || '';
  var surface = Object.assign(
    {},
    mockyUgHas(panelClass, /\s(?:[\w-]+:)*rounded/) ? null : { borderRadius: 14 },
    mockyUgHas(panelClass, /\s(?:[\w-]+:)*shadow/) ? null : { boxShadow: mockyUgShade(MOCKY_UG_SHADOW) },
    mockyUgSurface(panelClass)
  );
  var surfaceAttrs = mockyUgSurfaceAttrs(panelClass);
  var triggers = items.map(function (it, i) {
    var on = active === i, panel = hasPanel(i);
    var common = {
      ref: function (n) { trig.current[i] = n; },
      className: tClass || undefined, 'data-ug-focus': '',
      onPointerEnter: function (e) {
        if (!mouse(e)) return;
        pillTo(i);
        clearTimeout(L.openT); clearTimeout(L.closeT);
        if (!panel) { if (L.active >= 0) L.openT = setTimeout(hide, 120); return; }
        if (L.active >= 0) show(i);
        else L.openT = setTimeout(function () { L.hoverAt = mockyUgNow(); show(i); }, still ? 0 : 70);
      },
      onPointerLeave: function () { clearTimeout(L.openT); },
      onKeyDown: function (e) { onTriggerKey(i, e); },
      style: Object.assign({ position: 'relative', zIndex: 1, display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer', textDecoration: 'none', whiteSpace: 'nowrap' },
        tClass ? null : { padding: '8px 14px', border: 0, background: 'transparent', color: 'inherit', font: 'inherit', borderRadius: 999, opacity: on ? 1 : 0.78, transition: still ? 'none' : 'opacity 150ms' })
    };
    if (!panel) return React.createElement('li', { key: i, style: { listStyle: 'none' } },
      React.createElement('a', Object.assign({ href: it.href || '#', onClick: it.onClick }, common), it.label));
    return React.createElement('li', { key: i, style: { listStyle: 'none' } },
      React.createElement('button', Object.assign({
        type: 'button', 'aria-expanded': on, 'aria-controls': id + '-panel',
        /* A click right after the hover opened it must not close it again. */
        onClick: function () { if (on) { if (mockyUgNow() - L.hoverAt > 450) hide(); } else { L.hoverAt = 0; show(i); } }
      }, common), it.label,
        React.createElement('span', { 'aria-hidden': true, style: { display: 'inline-flex', opacity: 0.6, transform: on ? 'rotate(180deg)' : 'none', transition: still ? 'none' : 'transform 220ms cubic-bezier(.2,.8,.2,1)' } }, mockyUgIcon('down', 13, { strokeWidth: 2.4 }))));
  });
  /* Still, a layer is its own panel and the ground never shows: there is no
     morph to draw, and a ground sized off a first measure taken before
     Tailwind's late CSS left a row of links hanging under it for 100 ms. */
  var selfGround = still || !measured;
  var layerNodes = layers.map(function (l) {
    var it = items[l.i];
    var inFlow = selfGround;
    return React.createElement('div', Object.assign({
      key: l.k,
      ref: function (n) { if (n) layerEls.current[l.k] = n; else delete layerEls.current[l.k]; },
      role: 'region', 'aria-label': typeof (it && it.label) === 'string' ? it.label : undefined, 'aria-hidden': l.out ? true : undefined,
      style: Object.assign({ position: 'absolute', top: gap, left: L.lefts[l.k] != null ? L.lefts[l.k] : 0, width: 'max-content', maxWidth: 'calc(100vw - 16px)', zIndex: 2, pointerEvents: l.out ? 'none' : 'auto' }, inFlow ? surface : null),
      className: inFlow && panelClass ? panelClass : undefined
    }, inFlow ? surfaceAttrs : null), it ? it.content : null);
  });
  return React.createElement('nav', mockyUgPass(props, {
    ref: nav, className: className || undefined, 'aria-label': props.label || undefined,
    style: Object.assign({ position: 'relative', zIndex: 50 }, props.style || null),
    onPointerEnter: function (e) { if (mouse(e)) clearTimeout(L.closeT); },
    onPointerLeave: function (e) {
      if (!mouse(e)) return;
      clearTimeout(L.openT);
      L.closeT = setTimeout(function () { hide(); pillOff(); }, still ? 0 : 200);
      if (L.active < 0) pillOff();
    },
    /* A press inside the panel on something that cannot take focus (its
       text, its padding, a card that is not a link) blurs the trigger with
       no relatedTarget, and the menu closed under the click. Presses are
       the document listener's business; blur answers the keyboard. */
    onPointerDown: function () { L.pressAt = mockyUgNow(); },
    onPointerUp: function () { L.pressAt = mockyUgNow(); },
    onBlur: function (e) {
      if (!nav.current || nav.current.contains(e.relatedTarget)) return;
      if (!e.relatedTarget && mockyUgNow() - (L.pressAt || -1e9) < 600) return;
      hide();
    }
  }),
    React.createElement('ul', { ref: list, role: 'list', onPointerLeave: function () { if (L.active < 0) pillOff(); }, style: { position: 'relative', display: 'flex', alignItems: 'center', gap: 2, margin: 0, padding: 0, listStyle: 'none' } },
      React.createElement('li', { 'aria-hidden': true, ref: pill, style: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 100, transformOrigin: '0 0', background: MOCKY_UG_HILITE, borderRadius: 999, opacity: 0, pointerEvents: 'none', listStyle: 'none' } }),
      triggers),
    React.createElement('div', { id: id + '-panel', onKeyDown: onPanelKey, style: { position: 'absolute', left: 0, right: 0, top: '100%', height: 0 } },
      /* The gap between the bar and the panel is bridged, or crossing it
         would count as leaving the menu. */
      active >= 0 ? React.createElement('div', { 'aria-hidden': true, style: { position: 'absolute', left: 0, right: 0, top: 0, height: gap + 2 } }) : null,
      /* Always in the tree, invisible until placed: created only once a panel
         was measured, it was missing on the very first opening. */
      React.createElement('div', Object.assign({ ref: bg, className: panelClass || undefined, 'aria-hidden': true }, surfaceAttrs, { style: Object.assign({ position: 'absolute', top: gap, left: 0, width: 1, height: 1, transformOrigin: '0 0', opacity: 0, pointerEvents: 'none', zIndex: 1 }, surface, selfGround ? { display: 'none' } : null) })),
      /* Apart from the ground, so the cut never takes its shadow with it. */
      React.createElement('div', { ref: clip, style: { position: 'absolute', left: 0, right: 0, top: 0, height: 0, zIndex: 2 } }, layerNodes))
  );
};
`

export const UI_GESTURES_EXPORTS: string[] = [
  'AnimatedSheet',
  'AnimatedSwipeRow',
  'AnimatedSwipeDeck',
  'AnimatedPinch',
  'AnimatedCommandPalette',
  'AnimatedContextMenu',
  'AnimatedMegaMenu',
]

/** The closed vocabularies, restated for the card and held to the source by the tests. */
export const UG_DECK_LOOKS = ['pile', 'fan'] as const
export const UG_SWIPE_TONES = ['danger', 'warning', 'success', 'accent', 'neutral'] as const

const q = (xs: readonly string[]) => xs.map((x) => `"${x}"`).join(', ')

/**
 * Written for a model that uses these blind: what each is for, what it is NOT
 * for, which props it cannot do without, and every closed list in full.
 */
export const UI_GESTURES_COMPONENTS: CapabilityComponent[] = [
  {
    name: 'AnimatedSheet',
    signature: '<AnimatedSheet open={open} onOpenChange={setOpen} snapPoints={["45%", "90%"]} title="Partager" className="mx-auto max-w-lg">…</AnimatedSheet>',
    description:
      'A phone bottom sheet over a dim page, dragged by its handle or body between `snapPoints` ("40%" or 0.4 of the window, 320 = px, "auto" = its content\'s height, the default); a flick picks the stop, below the lowest it closes. `open` + `onOpenChange` (or `onClose`) REQUIRED; the button that opens it is yours. Escape or a tap on the dim closes it (`dismissible={false}` stops that); `modal={false}`: no dim. `defaultSnap` (index), or `snap` + `onSnapChange`; `title`; `handle={false}`; `handleLabel` names the handle, in the page\'s language. className styles the panel (white by default). Children scroll; give them padding. Not a centred dialog.',
    tags: ['sheet', 'bottom sheet', 'drawer', 'modal', 'mobile', 'drag', 'snap'],
  },
  {
    name: 'AnimatedSwipeRow',
    signature: '<AnimatedSwipeRow left={[{ label: "Archiver", icon: <Icon.Download />, tone: "accent", onClick }]} right={[{ label: "Supprimer", tone: "danger", remove: true, onClick: () => remove(m.id) }, { label: "Plus", onClick }]}>{row}</AnimatedSwipeRow>',
    description:
      `A list row swiped sideways to reveal actions (mail, to-dos), one per <li>; its child is the row (full width, padded, with a background). \`right\` actions show when swiping left, \`left\` when swiping right, up to 4 a side; the FIRST of each sits at the edge and a long swipe runs it. Action: \`label\` (short), \`icon\`, \`onClick\`, \`tone\` one of ${q(UG_SWIPE_TONES)} (or \`color: "#hex"\`), \`remove: true\` when it takes the row away: the row slides out and folds BEFORE onClick, which must then delete the item from your state. One row open at a time (\`group\` separates lists). \`fullSwipe={false}\`, \`actionWidth\` (80).`,
    tags: ['swipe', 'list', 'row', 'delete', 'archive', 'mobile', 'actions'],
  },
  {
    name: 'AnimatedSwipeDeck',
    signature: '<AnimatedSwipeDeck items={people} renderCard={(p) => <img src={p.photo} alt="" className="h-full w-full object-cover" />} onSwipe={(p, dir) => …} labels={{ left: "Non", right: "Oui" }} controls className="h-[460px] w-80" />',
    description:
      `Cards thrown left or right (dating, flashcards, picks): the card follows the finger and turns, the next rises. \`items\` (each with an \`id\` or a \`name\`) and \`renderCard(item, index)\` REQUIRED; its result fills the card (h-full). \`onSwipe(item, "left" | "right")\`. \`look\` is one of ${q(UG_DECK_LOOKS)}: peeking below, or tilted like prints on a table. \`loop\` sends a thrown card to the back. \`labels\` ({ left, right, undo }, in the page's language) stamps the dragged card and names the buttons; \`controls\` adds skip and like buttons, \`undo\` a back button. \`empty\` shows when none is left. Arrow keys throw. Size it with className; cardClassName styles each card (white by default). A ref has swipe("left" | "right") and undo().`,
    tags: ['swipe', 'cards', 'deck', 'tinder', 'stack', 'mobile', 'drag'],
  },
  {
    name: 'AnimatedPinch',
    signature: '<AnimatedPinch max={4} rotate controls className="h-96 rounded-2xl"><img src="…" alt="…" className="h-full w-full object-cover" /></AnimatedPinch>',
    description:
      'A picture (photo, map, floor plan) to zoom into: two fingers pinch (and turn it with `rotate`), Ctrl+wheel or a trackpad pinch zooms at the cursor, a double tap zooms in there and back, a drag pans once zoomed; it springs back inside its edges and between `min` (1) and `max` (4). `doubleTap`: the zoom it reaches (2.5; false = off). `controls` adds − + reset buttons, named by `labels` { in, out, reset } in the page\'s language; keys + − 0 and arrows; `onZoomChange(scale)`. Size the box (h-96, aspect-video), the child h-full w-full. Pins, buttons and links inside stay clickable. Never a whole page.',
    tags: ['zoom', 'pinch', 'image', 'photo', 'map', 'gesture', 'rotate'],
  },
  {
    name: 'AnimatedCommandPalette',
    signature: '<AnimatedCommandPalette items={[{ group: "Navigation", label: "Tableau de bord", icon: <Icon.Home />, shortcut: "G D", keywords: ["accueil"], onSelect: () => … }]} placeholder="Rechercher…" emptyText="Aucun résultat" footer={["naviguer", "ouvrir", "fermer"]} />',
    description:
      'A ⌘K / Ctrl+K palette. Renders its own search button (labelled `placeholder`), opening out of it over a dimmed page; typing filters (typos forgiven), arrows move a gliding highlight, Enter runs `onSelect`, Escape closes. Item: `label` (REQUIRED), `group` (heading), `icon`, `shortcut` ("⌘ N" becomes key caps), `hint` (muted, right), `keywords`, `disabled`, `keepOpen`. Write `placeholder`, `emptyText`, `footer` (3 words: navigate, select, close) in the page\'s language. `trigger={false}` hides the button (then hotkey, or `open` + `onOpenChange`), a string relabels it, `triggerClassName` restyles it; `hotkey` ("k", false = none). `inline` draws it open in the page. className styles the panel (white by default).',
    tags: ['command', 'palette', 'search', 'cmdk', 'keyboard', 'shortcut', 'spotlight'],
  },
  {
    name: 'AnimatedContextMenu',
    signature: '<AnimatedContextMenu items={[{ label: "Copier", shortcut: "⌘C", onSelect }, { separator: true }, { label: "Organiser", items: [{ label: "Premier plan", onSelect }] }, { label: "Supprimer", danger: true, onSelect }]} className="rounded-xl border p-10">{area}</AnimatedContextMenu>',
    description:
      'A right-click menu for one area (a file, a card, a canvas): a right click, a long press on touch or Shift+F10 opens it at the pointer, inside the window. Rows: { label, icon, shortcut, onSelect, disabled, danger, checked } (checked: true or false, a tick), { separator: true }, { heading: "…" }, and `items: [...]` for a submenu, which stays open while the pointer travels to it. Children are the area; className, style, `as` ("div") go on it; menuClassName styles the menu (white by default). Escape, a click elsewhere, a scroll close it. Never on the whole page.',
    tags: ['menu', 'context menu', 'right click', 'long press', 'submenu'],
  },
  {
    name: 'AnimatedMegaMenu',
    signature: '<AnimatedMegaMenu items={[{ label: "Produits", content: <div className="grid w-[560px] grid-cols-2 gap-2 p-5">…</div> }, { label: "Tarifs", href: "#tarifs" }]} panelClassName="bg-white text-zinc-900" />',
    description:
      'A site\'s top navigation whose dropdowns share ONE panel: hovering or clicking an item opens it below, moving to the next morphs the panel to its size and place, the content sliding in from the side the pointer came from; a pill glides behind the hovered item. Items: { label, content } (the panel\'s inside, with its own width and padding) or { label, href }. className goes on the <nav>, panelClassName styles the panel (white by default), triggerClassName the top buttons (they inherit the header\'s font, colour). `defaultOpen` (index) shows one open. Desktop only: hide it below md behind your own phone menu.',
    tags: ['navigation', 'mega menu', 'dropdown', 'header', 'nav', 'menu'],
  },
]
