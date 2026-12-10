import type { CapabilityComponent } from '../types'

/**
 * scroll-fx: the behaviours a landing page needs from the scroll and the other
 * scroll components of this catalogue do not have. Five components, each one a
 * thing a model rewrites wrongly when it is left to improvise it:
 *
 * - AnimatedHeader: hides on the way down, returns on the way up.
 * - AnimatedFooterReveal: the page lifts off a footer that was there all along.
 * - AnimatedVelocity: a band driven by how FAST the page scrolls, not where it is.
 * - AnimatedHorizontal: vertical scroll drives a pinned horizontal track.
 * - AnimatedScrollHighlight: lines, not words, lit as they cross the reading line.
 *
 * WHY NO MOTION
 *
 * Everything here is a transform or an opacity written from one rAF, on a scroll
 * that the page already produces. Motion adds nothing to that, and "Motion may
 * be absent" is a case the pack would then have to carry twice. So the pack
 * declares no `requires` and has one engine.
 *
 * THE STILL CONTRACT
 *
 * `mockySfMay()` is decided ONCE, at mount, and every hook runs on every render
 * (a document going hidden mid-session must not change the hook count). When it
 * says no — "Sans animation", a hidden document, reduced motion, a capture frame
 * — each component shows its resting, COMPLETE state: the header never hides,
 * the footer sits in the flow, the band is one still row, the horizontal track
 * WRAPS into a column of panels (so a full-page export sees every one of them,
 * where a horizontal scroller would show only the first), the highlight is
 * plain text. A server render is that same state, except where noted: the
 * horizontal track starts as its pinned layout, which still shows its first
 * panel and is replaced the moment the page measures it.
 *
 * THE STICKY TRAP
 *
 * Generated pages wrap themselves in `overflow-hidden`, which silently cancels
 * `position: sticky` (the pinned track would scroll away over a black section).
 * `mockySfKeepSticky` is ScrollVideo's `mockySeqKeepSticky`, copied under this
 * pack's prefix because the two packs are not always loaded together: it turns
 * hidden ancestors to `overflow: clip` and keeps checking, since Tailwind's
 * runtime writes a class's CSS a task AFTER the element carrying it exists.
 *
 * ASCII only below: `sanitizeSource` runs over this string, and a backslash in
 * the template literal is written twice.
 */

export const SCROLL_HEADER_POSITIONS = ['sticky', 'fixed'] as const
export const SCROLL_HIGHLIGHT_LOOKS = ['ink', 'marker'] as const
export const SCROLL_HIGHLIGHT_MODES = ['fill', 'focus'] as const
export const SCROLL_HIGHLIGHT_UNITS = ['line', 'block'] as const
export const SCROLL_HORIZONTAL_ALIGNS = ['start', 'center', 'end', 'stretch'] as const

export const SCROLL_FX_EXPORTS: string[] = ['AnimatedHeader', 'AnimatedFooterReveal', 'AnimatedVelocity', 'AnimatedHorizontal', 'AnimatedScrollHighlight']

export const ScrollFxSource = `var mockySfMay = function () {
  try {
    if (window.__mockyAnimations === false) return false;
    if (window.__mockyStill) return false;
    if (document.hidden) return false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  } catch (e) { return false; }
  return true;
};
/* A capture frame has no scroll to follow at all; everything else still listens,
   because a back-office page with animations off still hides nothing but a
   frosted header is state, not motion. */
var mockySfLive = function () {
  try { return !window.__mockyStill && typeof window.requestAnimationFrame === 'function'; } catch (e) { return false; }
};
var mockySfClamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
var mockySfNum = function (v, fallback) {
  var n = Number(v);
  return v === undefined || v === null || v === '' || !isFinite(n) ? fallback : n;
};
/* useLayoutEffect on a real document, useEffect on a server render: React warns
   about the first one where nothing is laid out. Chosen per render, and the
   answer does not change within one environment, so the hook order is stable. */
var mockySfLayout = function (fn, deps) {
  var real = typeof document !== 'undefined' && typeof document.createElement === 'function';
  return (real ? React.useLayoutEffect : React.useEffect)(fn, deps);
};
var mockySfMix = function (pct, fallback) {
  try {
    if (window.CSS && CSS.supports && CSS.supports('color', 'color-mix(in srgb, red 50%, transparent)')) return 'color-mix(in srgb, currentColor ' + pct + '%, transparent)';
  } catch (e) {}
  return fallback;
};
/* The props the component does not own reach the element: an id, an aria-label,
   an onClick. The ones it does own are listed, so they are not written twice. */
var mockySfRest = function (props, own) {
  var out = {};
  for (var k in props) {
    if (own.indexOf(k) < 0 && k !== 'children' && k !== 'className' && k !== 'style') out[k] = props[k];
  }
  return out;
};

/* A ResizeObserver whose callback runs on the NEXT frame. A callback that changes
   the size of something it observes (the horizontal section sets its own height,
   the footer its wrapper's) otherwise ends in "ResizeObserver loop completed with
   undelivered notifications", which the preview reports as a frame error. */
var mockySfWatch = function (nodes, fn) {
  if (typeof ResizeObserver === 'undefined') return function () {};
  var raf = 0;
  var ro = new ResizeObserver(function () {
    if (raf) return;
    raf = window.requestAnimationFrame(function () { raf = 0; fn(); });
  });
  nodes.forEach(function (n) { if (n) ro.observe(n); });
  return function () { ro.disconnect(); if (raf) window.cancelAnimationFrame(raf); };
};

/* One passive listener and one frame however many components follow the scroll.
   The ResizeObserver is for Tailwind's runtime, which moves everything measured
   before it a task after mount. */
var mockySfBus = { subs: [], raf: 0, on: false, ro: null };
var mockySfKick = function () {
  if (mockySfBus.raf) return;
  mockySfBus.raf = window.requestAnimationFrame(function () {
    mockySfBus.raf = 0;
    mockySfBus.subs.slice().forEach(function (fn) { try { fn(); } catch (e) {} });
  });
};
var mockySfJoin = function (fn) {
  mockySfBus.subs.push(fn);
  if (!mockySfBus.on) {
    mockySfBus.on = true;
    window.addEventListener('scroll', mockySfKick, { passive: true });
    window.addEventListener('resize', mockySfKick);
    try { mockySfBus.ro = new ResizeObserver(mockySfKick); mockySfBus.ro.observe(document.documentElement); } catch (e) {}
  }
  mockySfKick();
  return function () {
    var i = mockySfBus.subs.indexOf(fn);
    if (i >= 0) mockySfBus.subs.splice(i, 1);
    if (!mockySfBus.subs.length && mockySfBus.on) {
      mockySfBus.on = false;
      window.removeEventListener('scroll', mockySfKick);
      window.removeEventListener('resize', mockySfKick);
      if (mockySfBus.ro) { mockySfBus.ro.disconnect(); mockySfBus.ro = null; }
    }
  };
};
/* Off the LAYOUT and not getBoundingClientRect: a rect includes the translate
   this very component wrote, and a measure that includes its own displacement
   feeds back into itself. */
var mockySfTop = function (node) {
  var y = 0, n = node;
  while (n && typeof n.offsetTop === 'number') { y += n.offsetTop; n = n.offsetParent; }
  return y;
};
var mockySfDocMax = function () {
  var d = document.documentElement;
  return Math.max(d.scrollHeight, document.body ? document.body.scrollHeight : 0) - (window.innerHeight || 0);
};

/* ---- the sticky trap: see the header of this file ----
   The ancestors that were switched are kept in ONE list shared by every component
   of the pack, each with its owners: a header and a horizontal section under the
   same overflow-hidden wrapper both need it, and the first to unmount must not put
   hidden back under the one that stays. */
var mockySfHeld = [];
function mockySfFreeSticky(el, token) {
  if (!el || typeof getComputedStyle !== 'function') return;
  if (window.CSS && CSS.supports && !CSS.supports('overflow', 'clip')) return;
  mockySfHeld.forEach(function (e) {
    if (e.node.contains(el) && e.owners.indexOf(token) < 0) e.owners.push(token);
  });
  for (var node = el.parentElement; node && node !== document.documentElement; node = node.parentElement) {
    var cs = getComputedStyle(node);
    ['overflowX', 'overflowY'].forEach(function (axis) {
      if (cs[axis] !== 'hidden') return;
      var e = { node: node, axis: axis, orig: node.style[axis], owners: [token] };
      mockySfHeld.push(e);
      node.style[axis] = 'clip';
    });
  }
}
function mockySfKeepSticky(el) {
  var token = {};
  var run = function () { mockySfFreeSticky(el, token); };
  run();
  var raf = window.requestAnimationFrame ? window.requestAnimationFrame(run) : 0;
  var timers = [0, 150, 500, 1500, 4000].map(function (ms) { return setTimeout(run, ms); });
  var mo = null;
  if (typeof MutationObserver === 'function' && document.head) {
    mo = new MutationObserver(run);
    mo.observe(document.head, { childList: true, subtree: true, characterData: true });
  }
  window.addEventListener('scroll', run, { passive: true, once: true });
  return function () {
    if (raf && window.cancelAnimationFrame) window.cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    if (mo) mo.disconnect();
    window.removeEventListener('scroll', run);
    for (var i = mockySfHeld.length - 1; i >= 0; i--) {
      var e = mockySfHeld[i];
      var k = e.owners.indexOf(token);
      if (k >= 0) e.owners.splice(k, 1);
      if (!e.owners.length) { e.node.style[e.axis] = e.orig; mockySfHeld.splice(i, 1); }
    }
  };
}

/* ---- the arithmetic, apart from the DOM so a test can run it ---- */
/* Header: the direction must have lasted a few pixels, or a trackpad's tremor
   flickers the bar. Focus inside it always shows it. */
var mockySfHeaderNext = function (was, y, run, threshold, focusIn) {
  var next = was;
  if (y <= threshold) next = false;
  else if (run > 6) next = true;
  else if (run < -6) next = false;
  if (focusIn) next = false;
  return next;
};
/* A scroll run: the signed distance travelled in the current direction. */
var mockySfRun = function (run, dy) {
  return dy === 0 ? run : ((dy > 0) === (run > 0) ? run + dy : dy);
};
/* The translate that hides a header whose top is off px from the window, plus
   room for the shadow it casts downwards: a shadow-lg left a grey line on the
   window's top edge of a hidden header. */
var mockySfHideBy = function (off) { return '0 calc(-100% - ' + (Math.max(0, off) + 48) + 'px)'; };
/* Does a class string place the element itself on one side? */
var mockySfPlaced = function (cls, side) {
  var c = String(cls || '');
  if (side === 'top') return /(^|[\\s:])-?(top-|inset-(?!x-))/.test(c);
  return /(^|[\\s:])-?(left-|right-|inset-(?!y-))/.test(c);
};
/* WCAG relative luminance and contrast of [r,g,b] colours. */
var mockySfLuma = function (c) {
  var l = c.map(function (v) { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
};
var mockySfContrast = function (a, b) {
  var x = mockySfLuma(a), y = mockySfLuma(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
var mockySfParse = function (css) {
  var str = String(css || '');
  var m = /rgba?\\(([^)]+)\\)/.exec(str);
  var k = 1;
  if (!m) { m = /color\\(srgb ([^)]+)\\)/.exec(str); k = 255; }
  if (!m) return null;
  var n = m[1].split(/[ ,\\/]+/).filter(function (v) { return v !== ''; }).map(parseFloat);
  if (n.length < 3 || n.slice(0, 3).some(function (v) { return !isFinite(v); })) return null;
  return [n[0] * k, n[1] * k, n[2] * k, n.length > 3 && isFinite(n[3]) ? n[3] : 1];
};
/* The tint of the frosted bar: the page's own colour when the header's text
   reads on it, else the opposite of the text. Contrast-safe by construction: a
   dark word is never put on a dark bar, whatever the section behind it. */
var mockySfTone = function (text, page) {
  if (page && mockySfContrast(text, page) >= 4.5) return page;
  return mockySfLuma(text) > 0.4 ? [14, 14, 16] : [250, 250, 250];
};
/* Highlight: how far a line has been read (0..1), from where its middle sits.
   shift is what a page too short to scroll a line up to the reading line
   gives back, spent in proportion to the scroll so the order of the lines holds. */
var mockySfLineQ = function (y, vh, mode) {
  if (mode === 'focus') return mockySfClamp(1 - (Math.abs(y - vh * 0.5) - vh * 0.03) / (vh * 0.15), 0, 1);
  return mockySfClamp((vh * 0.82 - y) / (vh * 0.26), 0, 1);
};
var mockySfReadY = function (mode, vh) { return mode === 'focus' ? vh * 0.5 : vh * 0.56; };
var mockySfShiftY = function (y, scrollY, docMax, vh, mode, last) {
  if (docMax <= 1) return mode === 'focus' ? vh * 0.5 : -1e6;
  var D = y + scrollY;
  /* The mirror of the end of the page: a spotlight line within the first half
     window of the document cannot reach the reading line, the page cannot scroll
     above 0. The scroll is read double-speed until it has covered that distance
     (-readY at the top, readY once there), so the first lines are lit in turn
     instead of staying dim for the life of the page. */
  var ry = mockySfReadY(mode, vh), s = scrollY;
  if (mode === 'focus') {
    /* The same at the other end, so the last lines are lit in turn as well and
       not all at once: the scroll is read double-speed over the last stretch,
       until the reading line has reached the LAST LINE (not the foot of the
       page: a footer under the text would leave the whole text dark). */
    var tail = last === undefined ? vh - ry : Math.max(0, last - docMax - ry);
    if (docMax - tail < ry) {
      /* A page that scrolls only a little: the two stretches overlap, and adding
         both left the end shift unable to bring the last line to the reading line
         (the second paragraph stayed dim at the foot of a 41 px scroll). One
         linear map has the same two ends (-ry at the top, docMax + tail at the
         bottom), and no overlap to get wrong. */
      s = -ry + (docMax + tail + ry) * mockySfClamp(s / docMax, 0, 1);
      return D - s;
    }
    s = s - Math.max(0, ry - s) + Math.max(0, s - (docMax - tail));
    return D - s;
  }
  var extra = Math.max(0, D - docMax - ry);
  return D - s - extra * mockySfClamp(scrollY / docMax, 0, 1);
};
/* A gap or an inset: a number is pixels, a string is a CSS length (2rem, 5vw), so
   a card sized in vw can be spaced in vw. Anything else is the fallback. */
var mockySfLen = function (v, fallback) {
  if (typeof v === 'string') return /^-?\\d*\\.?\\d+(px|rem|em|vw|vh|vmin|vmax|%)$/.test(v.trim()) ? v.trim() : fallback;
  var n = Number(v);
  return v === undefined || v === null || v === '' || !isFinite(n) ? fallback : mockySfClamp(n, 0, 400);
};
var mockySfLenPx = function (v, cw, vw, vh, rem) {
  if (typeof v === 'number') return v;
  var m = /^(-?\\d*\\.?\\d+)([a-z%]*)$/.exec(String(v));
  if (!m) return 0;
  var n = parseFloat(m[1]), u = m[2];
  var k = u === 'rem' || u === 'em' ? rem : u === 'vw' ? vw / 100 : u === 'vh' ? vh / 100 : u === 'vmin' ? Math.min(vw, vh) / 100 : u === 'vmax' ? Math.max(vw, vh) / 100 : u === '%' ? cw / 100 : 1;
  return n * k;
};
/* The first opaque colour up the tree, from a node (excluded). */
var mockySfPageOf = function (node) {
  for (var n = node && node.parentElement; n; n = n.parentElement) {
    var c = mockySfParse(getComputedStyle(n).backgroundColor);
    if (c && c[3] >= 0.95) return c;
  }
  return null;
};
var mockySfBlend = function (c, page) {
  var a = c.length > 3 ? c[3] : 1;
  return [c[0] * a + page[0] * (1 - a), c[1] * a + page[1] * (1 - a), c[2] * a + page[2] * (1 - a)];
};
/* Marker: the ink a LIT word needs on the marker, or null when the text colour
   already reads on it. A light marker under white text was 1.2:1. */
var mockySfMarkerInk = function (text, marker) {
  if (mockySfContrast(text, marker) >= 4.5) return null;
  var dark = [14, 14, 16], light = [250, 250, 250];
  return mockySfContrast(dark, marker) >= mockySfContrast(light, marker) ? dark : light;
};
/* Word i of a line of n is lit when the line's progress has swept past it. */
var mockySfWordFill = function (q, i, n) { return mockySfClamp(q * (n + 1) - i, 0, 1); };
/* Horizontal: the runway is as tall as the track is long, plus one window. */
var mockySfRunway = function (span, pace, vh) {
  if (span < 2) return { total: 0, height: 0 };
  var total = Math.round(span * pace);
  return { total: total, height: total + vh };
};
var mockySfProgress = function (runTop, total) { return total > 0 ? mockySfClamp(-runTop / total, 0, 1) : 0; };
/* In a stack: would the panels overflow the window if laid in one row? */
var mockySfOverflowOf = function (widths, gap, inset, room) {
  var sum = widths.reduce(function (a, b) { return a + b; }, 0);
  return sum + gap * Math.max(0, widths.length - 1) + inset * 2 - room;
};
/* Footer: how much of the wrapper is uncovered, 0..1. */
var mockySfUncovered = function (wrapTop, vh, h) { return mockySfClamp((vh - wrapTop) / h, 0, 1); };
/* Velocity: the page's speed eased towards what it is doing now. */
var mockySfEase = function (v, target, dt) {
  var n = v + (target - v) * (1 - Math.exp(-dt / 110));
  return Math.abs(n) < 0.004 ? 0 : n;
};

/* ======================= AnimatedHeader ======================= */
var AnimatedHeader = function (props) {
  var p = props || {};
  var Tag = p.as || 'header';
  var hide = p.hide !== false;
  var threshold = mockySfClamp(mockySfNum(p.threshold, 96), 0, 800);
  var wantBackdrop = p.backdrop !== false;
  var shrink = !!p.shrink;
  /* A sticky header only sticks inside a parent taller than itself. Written
     inside <div className="max-w-6xl mx-auto"> it scrolled away with the wrapper
     and never came back. The fix is to make the WRAPPER the sticky one
     (wrapRef): it keeps the container's exact horizontal geometry, needs no
     spacer, and a wrapper that is already fixed or sticky is left alone. The
     first version fell back to position:fixed with left/right 0 and stretched a
     centred pill and a max-w-6xl bar across the window. */
  var fixed = p.position === 'fixed';
  var wrapRef = React.useRef(null);
  var may = React.useRef(null);
  if (may.current === null) may.current = mockySfMay();
  var live = React.useRef(null);
  if (live.current === null) live.current = mockySfLive();
  var ref = React.useRef(null);
  var natural = React.useRef(null);
  var hiddenRef = React.useRef(false);
  var focusIn = React.useRef(false);
  var offRef = React.useRef(0);
  var s1 = React.useState(false);
  var scrolled = s1[0], setScrolled = s1[1];
  var s2 = React.useState(false);
  var hidden = s2[0], setHidden = s2[1];
  var s3 = React.useState(null);
  var tone = s3[0], setTone = s3[1];
  var s4 = React.useState(false);
  var rounded = s4[0], setRounded = s4[1];

  /* A header is sticky by default, and the page it sits in is usually wrapped in
     overflow-hidden: without this it scrolls away with the first section. */
  React.useEffect(function () {
    if (!live.current || fixed || !ref.current) return;
    return mockySfKeepSticky(ref.current);
  }, [fixed]);

  React.useEffect(function () {
    if (!live.current || p.position === 'fixed') return;
    var held = null;
    var release = function () {
      if (!held) return;
      held.el.style.position = held.pos; held.el.style.top = held.top;
      held.el.style.zIndex = held.z; held.el.style.transition = held.tr; held.el.style.translate = '';
      held = null; wrapRef.current = null;
    };
    var check = function () {
      var node = ref.current;
      if (!node) return;
      var h = node.offsetHeight;
      if (!(h > 0)) return;
      var el = node, par = node.parentElement;
      var enough = (window.innerHeight || 800) * 0.25;
      while (par && par !== document.body && par !== document.documentElement) {
        /* Judge the element on ITS classes, never on the inline position we wrote:
           the first check ran before Tailwind's runtime had written the CSS, took a
           fixed top-4 wrapper for a static one and overrode it for good. Ours is put
           back for the read, then restored. */
        var pos, mine = held && held.el === par;
        if (mine) {
          var keep = [par.style.position, par.style.top];
          par.style.position = held.pos; par.style.top = held.top;
          pos = getComputedStyle(par).position;
          par.style.position = keep[0]; par.style.top = keep[1];
        } else pos = getComputedStyle(par).position;
        /* Already fixed or sticky (not by us): sticking inside it is correct as it is. */
        if (pos === 'fixed' || pos === 'sticky') { release(); return; }
        /* Room is what the parent leaves around the header, against the window: a
           ratio of the header's own height took an announcement bar + header group
           (32 px of room) for a container. A hero (>= a quarter screen) still stops it. */
        if (par.offsetHeight - el.offsetHeight >= enough) break;
        el = par; par = par.parentElement;
      }
      if (el === node) { release(); return; }
      if (held && held.el === el) return;
      release();
      held = { el: el, pos: el.style.position, top: el.style.top, z: el.style.zIndex, tr: el.style.transition };
      el.style.position = 'sticky';
      el.style.top = '0px';
      if (getComputedStyle(el).zIndex === 'auto') el.style.zIndex = '50';
      if (may.current) el.style.transition = 'translate 420ms cubic-bezier(0.22,1,0.36,1)';
      wrapRef.current = el;
    };
    /* Tailwind's runtime paints a task after mount, so no synchronous check: it
       would judge classes that have no CSS yet. */
    var timers = [50, 150, 450, 1500].map(function (ms) { return setTimeout(check, ms); });
    return function () { timers.forEach(clearTimeout); release(); };
  }, []);

  /* A wrapped header hides by moving its wrapper, which is what is on screen. */
  React.useEffect(function () {
    var w = wrapRef.current;
    if (w) w.style.translate = hidden && hide && may.current ? mockySfHideBy(offRef.current) : '';
  }, [hidden, hide]);

  /* One walk of the scroll position. */
  React.useEffect(function () {
    if (!live.current) return;
    var last = window.pageYOffset || 0, run = 0;
    var step = function () {
      var y = window.pageYOffset || 0;
      var dy = y - last;
      run = mockySfRun(run, dy);
      if (dy !== 0) last = y;
      setScrolled(y > 24);
      if (!hide || !may.current) return;
      var next = mockySfHeaderNext(hiddenRef.current, y, run, threshold, focusIn.current);
      if (next !== hiddenRef.current) {
        /* A header floated at top-4 must travel its own offset too, or its
           bottom edge stays in view. Read when it leaves, not when it renders. */
        if (next && ref.current) offRef.current = parseFloat(getComputedStyle(ref.current).top) || 0;
        hiddenRef.current = next;
        setHidden(next);
      }
    };
    return mockySfJoin(step);
  }, [hide, threshold]);

  /* The frosted bar is tinted from the page, never from the text: a 6% wash of
     the text colour over a giant headline blurred to a dark smudge behind the
     links. The page's own colour when the text reads on it, else its opposite.
     Read again once the page has moved, because Tailwind's runtime paints a
     task after mount. */
  React.useEffect(function () {
    var node = ref.current;
    if (!live.current || !wantBackdrop || !node) return;
    var cs = getComputedStyle(node);
    var text = mockySfParse(cs.color);
    var page = mockySfPageOf(node);
    /* A header with a background of its own (bg-indigo-600, bg-white/80, a
       gradient) keeps it: a frosted tint laid over it turned a branded bar
       near-black. Then the layer only blurs what passes under it. */
    var own = mockySfParse(cs.backgroundColor);
    var hasOwn = (own && own[3] > 0.04) || (cs.backgroundImage && cs.backgroundImage !== 'none');
    var t = text ? mockySfTone(text, page) : null;
    setTone(hasOwn ? 'own' : t ? Math.round(t[0]) + ',' + Math.round(t[1]) + ',' + Math.round(t[2]) : null);
    setRounded(['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'].some(function (k) { return parseFloat(cs[k]) > 0; }));
  }, [scrolled, wantBackdrop]);

  /* The natural padding is read with the transition suppressed, and again when
     the viewport changes (a breakpoint changes py-6 to py-4); the shrunk value is
     a share of it, so whatever padding the class gives is the one that shrinks. */
  var measurePad = function () {
    var node = ref.current;
    if (!node) return;
    var held = [node.style.paddingTop, node.style.paddingBottom, node.style.transition];
    node.style.transition = 'none';
    node.style.paddingTop = '';
    node.style.paddingBottom = '';
    var cs = getComputedStyle(node);
    natural.current = [parseFloat(cs.paddingTop) || 0, parseFloat(cs.paddingBottom) || 0];
    node.style.paddingTop = held[0];
    node.style.paddingBottom = held[1];
    void node.offsetHeight;
    node.style.transition = held[2];
  };
  React.useEffect(function () {
    if (!live.current || !shrink) return;
    var onSize = function () { natural.current = null; };
    window.addEventListener('resize', onSize);
    return function () { window.removeEventListener('resize', onSize); };
  }, [shrink]);
  React.useEffect(function () {
    var node = ref.current;
    if (!live.current || !shrink || !node) return;
    if (scrolled) {
      if (!natural.current) measurePad();
      node.style.paddingTop = Math.round(natural.current[0] * 0.55) + 'px';
      node.style.paddingBottom = Math.round(natural.current[1] * 0.55) + 'px';
    } else {
      node.style.paddingTop = '';
      node.style.paddingBottom = '';
    }
  }, [scrolled, shrink]);

  /* Where the header sits is the model's when it said so, in style or in a
     class (top-4, inset-x-4, left-6): a floating pill flattened against the top
     edge is the most common way this component went wrong. */
  var style = Object.assign({}, p.style);
  style.position = fixed ? 'fixed' : 'sticky';
  if (style.top === undefined && style.bottom === undefined && !mockySfPlaced(p.className, 'top')) style.top = 0;
  if (fixed && style.left === undefined && style.right === undefined && !mockySfPlaced(p.className, 'left')) { style.left = 0; style.right = 0; }
  if (style.zIndex === undefined) style.zIndex = 50;
  style.isolation = 'isolate';
  if (live.current) {
    if (may.current) style.transition = 'translate 420ms cubic-bezier(0.22,1,0.36,1), padding 280ms cubic-bezier(0.22,1,0.36,1)';
    if (hidden && hide && may.current && !wrapRef.current) style.translate = mockySfHideBy(offRef.current);
  }

  var attrs = mockySfRest(p, ['as', 'hide', 'threshold', 'backdrop', 'shrink', 'position']);
  attrs.ref = ref;
  attrs.className = p.className;
  attrs.style = style;
  if (live.current) {
    attrs['data-scrolled'] = scrolled ? 'true' : undefined;
    attrs['data-hidden'] = hidden ? 'true' : undefined;
    attrs.onFocus = function (e) {
      focusIn.current = true;
      if (hiddenRef.current) { hiddenRef.current = false; setHidden(false); }
      if (p.onFocus) p.onFocus(e);
    };
    attrs.onBlur = function (e) { focusIn.current = false; if (p.onBlur) p.onBlur(e); };
  }

  var layer = null;
  if (live.current && wantBackdrop) {
    layer = React.createElement('span', {
      'aria-hidden': true,
      style: {
        position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: -1, pointerEvents: 'none',
        /* The header's own corners: a rounded-full pill turned into a square
           slab the moment the page moved. */
        borderRadius: 'inherit',
        opacity: scrolled ? 1 : 0,
        transition: may.current ? 'opacity 300ms ease' : 'none',
        background: tone === 'own' ? 'transparent' : tone ? 'rgba(' + tone + ',0.86)' : mockySfMix(14, 'rgba(127,127,127,0.2)'),
        borderBottom: tone === 'own' || rounded ? undefined : '1px solid ' + mockySfMix(14, 'rgba(127,127,127,0.25)'),
        WebkitBackdropFilter: 'blur(14px) saturate(1.5)',
        backdropFilter: 'blur(14px) saturate(1.5)'
      }
    });
  }
  return React.createElement(Tag, attrs, layer, p.children);
};

/* ======================= AnimatedFooterReveal ======================= */
/* The wrapper is exactly as tall as the footer and clips to its own box, and the
   footer inside it is FIXED to the bottom of the window: the only part of it
   that can be seen is the part the wrapper has uncovered, so the page lifting
   off looks like a curtain. clip-path clips a fixed descendant (overflow would
   not), and it clips its hit-testing too, so nothing hidden can be clicked. It
   is only true when the wrapper is the last thing in the document; anywhere else
   the fixed footer and the wrapper would never meet, so it stays in the flow. */
var AnimatedFooterReveal = function (props) {
  var p = props || {};
  var Tag = p.as || 'footer';
  var depth = mockySfClamp(mockySfNum(p.depth, 0.18), 0, 0.5);
  var may = React.useRef(null);
  if (may.current === null) may.current = mockySfMay() && typeof ResizeObserver !== 'undefined';
  var wrap = React.useRef(null);
  var inner = React.useRef(null);
  var s = React.useState(0);
  var h = s[0], setH = s[1];

  React.useEffect(function () {
    if (!may.current) return;
    var measure = function () {
      var w = wrap.current, f = inner.current;
      if (!w || !f) return;
      var fh = Math.round(f.offsetHeight);
      var vh = window.innerHeight || 0;
      /* A footer taller than the window could never be shown whole under a
         fixed position, and a document that barely scrolls has no "end" to
         reveal it at. The wrapper must also END the document. */
      var tail = (document.documentElement.scrollHeight) - (mockySfTop(w) + (h ? h : fh));
      var ok = fh > 0 && fh <= vh * 0.92 && mockySfDocMax() > vh * 0.1 && tail < 3;
      setH(ok ? fh : 0);
    };
    measure();
    var unwatch = mockySfWatch([inner.current, document.documentElement], measure);
    window.addEventListener('resize', measure);
    var t = setTimeout(measure, 400);
    return function () { unwatch(); window.removeEventListener('resize', measure); clearTimeout(t); };
  }, [h]);

  React.useEffect(function () {
    if (!h || !may.current) return;
    return mockySfJoin(function () {
      var w = wrap.current, f = inner.current;
      if (!w || !f) return;
      var vis = mockySfUncovered(w.getBoundingClientRect().top, window.innerHeight || 0, h);
      /* Pushed DOWN while uncovered, never up: the footer's own background moves with it, and
         an upward shift leaves a gap of the page behind it along the window's bottom edge. */
      f.style.translate = depth ? '0 ' + ((1 - vis) * depth * h).toFixed(1) + 'px' : '';
    });
  }, [h, depth]);

  var pinned = h > 0;
  var wrapStyle = { position: 'relative' };
  if (pinned) { wrapStyle.height = h; wrapStyle.clipPath = 'inset(0)'; }
  var style = Object.assign({}, p.style);
  if (pinned) { style.position = 'fixed'; style.left = 0; style.right = 0; style.bottom = 0; }
  var attrs = mockySfRest(p, ['as', 'depth']);
  attrs.ref = inner;
  attrs.className = p.className;
  attrs.style = style;
  /* Focus can land on a link nobody can see. A fixed element cannot be scrolled
     into view, so the page goes to its end, which is where it is shown. */
  attrs.onFocus = function (e) {
    if (pinned) window.scrollTo(0, mockySfDocMax());
    if (p.onFocus) p.onFocus(e);
  };
  return React.createElement('div', { ref: wrap, style: wrapStyle, 'data-sf-reveal': pinned ? 'pinned' : 'flow' },
    React.createElement(Tag, attrs, p.children));
};

/* ======================= AnimatedVelocity ======================= */
var AnimatedVelocity = function (props) {
  var p = props || {};
  var base = mockySfClamp(mockySfNum(p.speed, 50), 0, 400);
  var boost = mockySfClamp(mockySfNum(p.boost, 1), 0, 4);
  var skewMax = mockySfClamp(mockySfNum(p.skew, 8), 0, 20);
  var gap = mockySfClamp(mockySfNum(p.gap, 48), 0, 400);
  var reverse = !!p.reverse;
  var may = React.useRef(null);
  if (may.current === null) may.current = mockySfMay();
  var root = React.useRef(null);
  var track = React.useRef(null);
  var group = React.useRef(null);
  var s = React.useState(2);
  var copies = s[0], setCopies = s[1];

  /* Enough copies to cover the row plus one, from what the first one measures. */
  React.useEffect(function () {
    if (!may.current) return;
    var fit = function () {
      var g = group.current, r = root.current;
      if (!g || !r) return;
      var w = g.offsetWidth || 1;
      setCopies(mockySfClamp(Math.ceil((r.offsetWidth || 1) / w) + 1, 2, 12));
    };
    fit();
    return mockySfWatch([root.current, group.current], fit);
  }, [gap]);

  React.useEffect(function () {
    if (!may.current) return;
    var x = 0, v = 0, target = 0, dir = reverse ? -1 : 1, hold = 1, held = false;
    var lastY = window.pageYOffset || 0, lastT = 0, lastScroll = 0, tPrev = 0, raf = 0, visible = true;
    var frame = function (now) {
      raf = 0;
      var node = track.current, g = group.current;
      if (!node || !g) return;
      var dt = tPrev ? Math.min(64, now - tPrev) : 16;
      tPrev = now;
      if (now - lastScroll > 90) target = 0;
      /* The velocity is eased towards what the page is doing, so a flick leans
         the band and lets it settle rather than snapping with every wheel notch. */
      v = mockySfEase(v, target, dt);
      /* The drift (not the lean) stops under the pointer or the keyboard: a band
         that never holds still cannot be read, and cannot be paused otherwise. */
      hold += ((held ? 0 : 1) - hold) * (1 - Math.exp(-dt / 160));
      if (hold < 0.004) hold = 0;
      /* The band's own direction follows the page's: scrolling back runs it back. */
      if (Math.abs(v) > 0.15) dir = (v > 0 ? 1 : -1) * (reverse ? -1 : 1);
      var w = g.offsetWidth || 1;
      x += (base * dir * dt * hold) / 1000 + v * dt * boost * 0.5 * (reverse ? -1 : 1);
      x = ((x % w) + w) % w;
      var lean = mockySfClamp(v / 2.5, -1, 1) * skewMax;
      node.style.transform = 'translate3d(' + (-x).toFixed(2) + 'px,0,0)' + (skewMax ? ' skewX(' + (-lean).toFixed(2) + 'deg)' : '');
      var drifting = base > 0 && !(held && hold === 0);
      if (visible && (drifting || v !== 0 || Math.abs(target) > 0.004)) raf = window.requestAnimationFrame(frame);
      else tPrev = 0;
    };
    var go = function () { if (!raf && visible) raf = window.requestAnimationFrame(frame); };
    var onScroll = function (e) {
      var now = (e && e.timeStamp) || Date.now();
      var y = window.pageYOffset || 0;
      var dt = lastT ? Math.max(4, now - lastT) : 16;
      var inst = (y - lastY) / dt;
      lastY = y; lastT = now; lastScroll = window.performance ? window.performance.now() : now;
      target = mockySfClamp(inst, -6, 6);
      go();
    };
    var r = root.current;
    var hoverOn = function (e) { if (!e.pointerType || e.pointerType === 'mouse') { held = true; } };
    var hoverOff = function () { held = false; go(); };
    /* The one tabbable copy drifts: bring the focused element inside the band, or
       its ring is somewhere nobody can see. */
    var focusOn = function (e) {
      held = true;
      var t = e && e.target;
      if (t && t.getBoundingClientRect) {
        var tr = t.getBoundingClientRect(), rr = r.getBoundingClientRect();
        if (tr.left < rr.left || tr.right > rr.right) {
          /* Never below 0: the focusable copy is the first of the group, and a
             negative x wraps to a whole group to the LEFT, where an inert copy
             would sit in its place and the focused link would be off-screen. The
             drift is cut at once, so nothing carries it away afterwards. */
          x = Math.max(0, x + tr.left - rr.left - 16);
          hold = 0;
          go();
        }
      }
    };
    var boxScroll = function () { if (r.scrollLeft) r.scrollLeft = 0; };
    r.addEventListener('scroll', boxScroll);
    r.addEventListener('pointerenter', hoverOn);
    r.addEventListener('pointerleave', hoverOff);
    r.addEventListener('focusin', focusOn);
    r.addEventListener('focusout', hoverOff);
    window.addEventListener('scroll', onScroll, { passive: true });
    var io = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible) go();
      });
      io.observe(r);
    }
    go();
    return function () {
      window.removeEventListener('scroll', onScroll);
      r.removeEventListener('pointerenter', hoverOn);
      r.removeEventListener('pointerleave', hoverOff);
      r.removeEventListener('focusin', focusOn);
      r.removeEventListener('scroll', boxScroll);
      r.removeEventListener('focusout', hoverOff);
      if (io) io.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [base, boost, skewMax, reverse]);

  var kids = typeof p.children === 'string' || typeof p.children === 'number'
    ? React.createElement('span', { style: { whiteSpace: may.current ? 'nowrap' : 'normal' } }, p.children)
    : p.children;
  var groupStyle = { display: 'flex', alignItems: 'center', flexShrink: 0, gap: gap, paddingRight: gap, whiteSpace: 'nowrap' };
  /* Still: one wrapped block, never a row cut off at the edge of the box. */
  if (!may.current) { groupStyle.flexWrap = 'wrap'; groupStyle.whiteSpace = 'normal'; groupStyle.paddingRight = 0; groupStyle.flexShrink = 1; }
  var rows = [];
  var n = may.current ? copies : 1;
  for (var i = 0; i < n; i++) {
    /* The repeats are for the eye only: aria-hidden hides them from a reader and
       inert takes their links and buttons out of the tab order, which aria-hidden
       alone does not. */
    var extra = i === 0 ? { ref: group } : { 'aria-hidden': true, inert: '' };
    rows.push(React.createElement('div', Object.assign({ key: i, style: groupStyle }, extra), kids));
  }
  var attrs = mockySfRest(p, ['speed', 'boost', 'skew', 'gap', 'reverse']);
  attrs.ref = root;
  attrs.className = p.className;
  attrs.style = Object.assign({ overflow: 'hidden' }, p.style);
  return React.createElement('div', attrs,
    React.createElement('div', { ref: track, style: may.current ? { display: 'flex', width: 'max-content', willChange: 'transform' } : { display: 'block' } }, rows));
};

/* ======================= AnimatedHorizontal ======================= */
/* section > runway > view > track. The RUNWAY carries the height (the track's
   length plus one window), not the section: a section with py-24 put its padding
   inside the height, so the pin started 96px after the progress had begun and
   let go before it reached 1. The view sticks for the length of the runway and
   the runway's position is the track's position. */
var mockySfAligns = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch' };
var mockySfAlign = function (v) { return Object.prototype.hasOwnProperty.call(mockySfAligns, v) ? mockySfAligns[v] : 'center'; };
var AnimatedHorizontal = function (props) {
  var p = props || {};
  var Tag = p.as || 'section';
  var pace = mockySfClamp(mockySfNum(p.pace, 1), 0.3, 4);
  var gap = mockySfLen(p.gap, 0);
  var inset = mockySfLen(p.inset, 0);
  var align = mockySfAlign(p.align);
  var may = React.useRef(null);
  if (may.current === null) may.current = mockySfMay();
  var section = React.useRef(null);
  var runway = React.useRef(null);
  var view = React.useRef(null);
  var track = React.useRef(null);
  var bar = React.useRef(null);
  var pinRef = React.useRef(may.current);
  var s = React.useState(may.current ? 'pin' : 'stack');
  var mode = s[0], setMode = s[1];
  var pinned = may.current && mode === 'pin';

  React.useEffect(function () {
    if (!may.current) return;
    var el = section.current, ru = runway.current, vw = view.current, tr = track.current;
    if (!el || !ru || !vw || !tr) return;
    var free = mockySfKeepSticky(ru);
    var span = 0, total = 0, blocked = false, trying = false;
    var update = function () {
      var pr = mockySfProgress(ru.getBoundingClientRect().top, total);
      tr.style.transform = 'translate3d(' + (-pr * span).toFixed(2) + 'px,0,0)';
      el.style.setProperty('--sf-progress', pr.toFixed(4));
      if (bar.current) bar.current.style.transform = 'scaleX(' + pr.toFixed(4) + ')';
    };
    var toStack = function () {
      ru.style.height = '';
      total = 0; span = 0;
      if (pinRef.current) { pinRef.current = false; if (trying) blocked = true; setMode('stack'); }
      trying = false;
      tr.style.transform = '';
    };
    /* A stack never overflows, so it is judged by the panels' own widths: what
       would a single row need? That is also what rescues a first measure taken
       before Tailwind's runtime had given the panels a width. */
    var measure = function () {
      var vh = window.innerHeight || 1;
      var cw = vw.clientWidth;
      if (!pinRef.current) {
        if (blocked) return;
        var ws = Array.prototype.map.call(tr.children, function (c) { return c.offsetWidth; });
        var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        var vwid = window.innerWidth || cw;
        if (mockySfOverflowOf(ws, mockySfLenPx(gap, cw, vwid, vh, rem), mockySfLenPx(inset, cw, vwid, vh, rem), cw) < 2) return;
        pinRef.current = true; trying = true;
        setMode('pin');
        window.requestAnimationFrame(measure);
        return;
      }
      span = Math.max(0, tr.scrollWidth - cw);
      var rw = mockySfRunway(span, pace, vh);
      if (!rw.total) { toStack(); return; }
      trying = false;
      total = rw.total;
      ru.style.height = rw.height + 'px';
      update();
    };
    measure();
    var leave = mockySfJoin(update);
    var unwatch = mockySfWatch([tr], measure);
    var onResize = function () { blocked = false; measure(); };
    window.addEventListener('resize', onResize);
    var late = setTimeout(measure, 300);
    /* The window is overflow:hidden, and a browser still scrolls a hidden box to
       show a focused element. Undo that and move the PAGE instead, which is what
       moves the track. */
    var onBoxScroll = function () { if (vw.scrollLeft) vw.scrollLeft = 0; };
    vw.addEventListener('scroll', onBoxScroll);
    var onFocus = function (e) {
      if (!total) return;
      var t = e.target;
      if (!t || !t.getBoundingClientRect) return;
      var left = t.getBoundingClientRect().left - tr.getBoundingClientRect().left;
      var want = mockySfClamp(left - (vw.clientWidth - t.offsetWidth) / 2, 0, span);
      window.scrollTo(0, Math.round(mockySfTop(ru) + (want / span) * total));
    };
    el.addEventListener('focusin', onFocus);
    return function () {
      leave(); free();
      unwatch();
      window.removeEventListener('resize', onResize);
      clearTimeout(late);
      vw.removeEventListener('scroll', onBoxScroll);
      el.removeEventListener('focusin', onFocus);
      ru.style.height = '';
      el.style.removeProperty('--sf-progress');
    };
  }, [pace, gap, inset]);

  var viewStyle = pinned
    ? { position: 'sticky', top: 0, height: '100vh', overflow: 'hidden' }
    : { position: 'relative' };
  var trackStyle = { display: 'flex', alignItems: align, gap: gap };
  /* The inset belongs to the pinned row. In a stack it only pushed w-screen
     panels past the right edge of the window. */
  if (pinned) { trackStyle.paddingLeft = inset; trackStyle.paddingRight = inset; trackStyle.width = 'max-content'; trackStyle.height = '100%'; trackStyle.willChange = 'transform'; }
  else trackStyle.flexWrap = 'wrap';
  var attrs = mockySfRest(p, ['as', 'pace', 'indicator', 'gap', 'inset', 'align']);
  attrs.ref = section;
  attrs.className = p.className;
  attrs.style = p.style;
  attrs['data-sf-horizontal'] = pinned ? 'pinned' : 'stack';
  var kids = [React.createElement('div', { key: 'track', ref: track, style: trackStyle }, p.children)];
  if (pinned && p.indicator) {
    kids.push(React.createElement('div', { key: 'bar', 'aria-hidden': true, style: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, pointerEvents: 'none' } },
      React.createElement('div', { ref: bar, style: { height: '100%', background: 'currentColor', opacity: 0.55, transformOrigin: '0 50%', transform: 'scaleX(0)' } })));
  }
  return React.createElement(Tag, attrs,
    React.createElement('div', { ref: runway, style: { position: 'relative' } },
      React.createElement('div', { ref: view, style: viewStyle }, kids)));
};

/* ======================= AnimatedScrollHighlight ======================= */
var mockySfWordsOf = function (text) {
  return String(text).split(/\\s+/).filter(function (w) { return w; });
};
var AnimatedScrollHighlight = function (props) {
  var p = props || {};
  var paras = null;
  if (Array.isArray(p.paragraphs) && p.paragraphs.length && p.paragraphs.every(function (t) { return typeof t === 'string' || typeof t === 'number'; })) {
    paras = p.paragraphs.map(String);
  } else if (typeof p.children === 'string' || typeof p.children === 'number') {
    paras = [String(p.children)];
  } else if (Array.isArray(p.children) && p.children.every(function (c) { return typeof c === 'string' || typeof c === 'number'; })) {
    paras = [p.children.join('')];
  }
  var several = !!paras && Array.isArray(p.paragraphs);
  var Tag = p.as || (several ? 'div' : 'p');
  /* A paragraph inside a <p> is invalid markup and the browser closes the outer
     one early: when the container is itself a p, the paragraphs are blocks of span. */
  var Item = Tag === 'p' ? 'span' : 'p';
  var itemStyle = Tag === 'p' ? { display: 'block' } : undefined;
  var look = p.look === 'marker' ? 'marker' : 'ink';
  var mode = p.mode === 'focus' ? 'focus' : 'fill';
  var unit = p.unit === 'block' ? 'block' : 'line';
  var dim = mockySfClamp(mockySfNum(p.dim, 0.25), 0.05, 0.8);
  /* Whether it MAY move is the page's; whether the children are text is this
     render's, because they can change from one to the other. */
  var may = React.useRef(null);
  if (may.current === null) may.current = mockySfMay();
  var ref = React.useRef(null);
  var key = paras ? paras.join('|') : '';

  mockySfLayout(function () {
    if (!may.current) return;
    var root = ref.current;
    if (!root) return;
    var spans = Array.prototype.slice.call(root.querySelectorAll('[data-sf]'));
    var lines = [];
    var group = function () {
      lines = [];
      var cur = null, curTop = 0, curPara = -1;
      spans.forEach(function (w) {
        var para = w.getAttribute('data-sf') | 0;
        var top = w.offsetTop;
        var newLine = !cur || para !== curPara || (unit === 'line' && Math.abs(top - curTop) > Math.max(4, w.offsetHeight * 0.5));
        if (newLine) { cur = { ws: [] }; lines.push(cur); curTop = top; curPara = para; }
        cur.ws.push(w);
      });
    };
    var write = function (w, f) {
      var v = look === 'marker' ? (f * 100).toFixed(1) + '% 100%' : String(Math.round((dim + (1 - dim) * f) * 1000) / 1000);
      var ink = look === 'marker' && inkSwap && f >= 0.5 ? inkSwap : '';
      if (w.__sf === v + ink) return;
      w.__sf = v + ink;
      if (look === 'marker') { w.style.backgroundSize = v; w.style.color = ink; } else w.style.opacity = v;
    };
    /* A marker the text colour cannot be read on (white words, a lime sweep):
       the words take a dark or a light ink as the marker reaches them. */
    var inkSwap = '';
    var resolveInk = function () {
      inkSwap = '';
      if (look !== 'marker' || !p.color) return;
      try {
        var probe = document.createElement('span');
        probe.style.color = p.color;
        root.appendChild(probe);
        var mk = mockySfParse(getComputedStyle(probe).color);
        root.removeChild(probe);
        var tx = mockySfParse(getComputedStyle(root).color);
        if (mk && tx) {
          var pg = mockySfPageOf(root) || (mockySfLuma(tx) > 0.4 ? [14, 14, 16] : [255, 255, 255]);
          var ik = mockySfMarkerInk(tx, mockySfBlend(mk, pg));
          if (ik) inkSwap = 'rgb(' + ik.join(',') + ')';
        }
      } catch (e) {}
    };
    var apply = function () {
      var vh = window.innerHeight || 1;
      var sy = window.pageYOffset || 0, max = mockySfDocMax();
      /* Every rect is read first and every style written after: a read between
         two writes would flush the style recalc once per line. */
      var ys = lines.map(function (l) {
        var a = l.ws[0].getBoundingClientRect(), b = l.ws[l.ws.length - 1].getBoundingClientRect();
        var y = (a.top + b.bottom) / 2;
        if (unit === 'block' && mode === 'focus') y = mockySfClamp(vh * 0.5, a.top, b.bottom);
        else if (unit === 'block') y = a.top + a.height / 2;
        return y;
      });
      var last = ys.reduce(function (m, y) { return Math.max(m, y + sy); }, 0);
      /* A line too near either end of the page to reach the reading line is
         brought to it as the scroll runs out, so the first and last words are lit. */
      var qs = ys.map(function (y) { return mockySfLineQ(mockySfShiftY(y, sy, max, vh, mode, last), vh, mode); });
      lines.forEach(function (l, li) {
        var n = l.ws.length;
        /* A spotlight is whole lines: the left-to-right sweep left lit fragments
           beside dim words, a ragged band. */
        l.ws.forEach(function (w, i) { write(w, mode === 'focus' ? qs[li] : mockySfWordFill(qs[li], i, n)); });
      });
    };
    /* Read again after Tailwind's runtime has painted: at mount a text-white on
       the wrapper is not applied yet, and the first reading found black on lime. */
    var again = function () { resolveInk(); group(); apply(); };
    resolveInk();
    group();
    apply();
    var leave = mockySfJoin(apply);
    var late = setTimeout(again, 450);
    var unwatch = mockySfWatch([root], again);
    var fonts = false;
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!fonts) again(); }); } catch (e) {}
    return function () { fonts = true; clearTimeout(late); leave(); unwatch(); };
  }, [key, look, mode, unit, dim, p.color]);

  var attrs = mockySfRest(p, ['as', 'look', 'mode', 'unit', 'dim', 'color', 'paragraphs']);
  attrs.className = p.className;
  attrs.style = p.style;
  if (!may.current || !paras) {
    if (paras && several) return React.createElement(Tag, attrs, paras.map(function (t, i) { return React.createElement(Item, { key: i, style: itemStyle }, t); }));
    return React.createElement(Tag, attrs, p.children);
  }
  attrs.ref = ref;
  var tint = p.color || mockySfMix(22, 'rgba(127,127,127,0.3)');
  var blocks = paras.map(function (t, pi) {
    var ws = mockySfWordsOf(t);
    var inner = ws.map(function (w, i) {
      var st = look === 'marker'
        ? { backgroundImage: 'linear-gradient(' + tint + ',' + tint + ')', backgroundRepeat: 'no-repeat', backgroundSize: '0% 100%', WebkitBoxDecorationBreak: 'clone', boxDecorationBreak: 'clone' }
        : undefined;
      return React.createElement('span', { key: i, 'data-sf': pi, style: st }, i < ws.length - 1 ? w + ' ' : w);
    });
    return several ? React.createElement(Item, { key: pi, style: itemStyle }, inner) : inner;
  });
  return React.createElement(Tag, attrs, blocks);
};
`

const q = (names: readonly string[]) => names.map((n) => `"${n}"`).join(', ')

export const SCROLL_FX_COMPONENTS: CapabilityComponent[] = [
  {
    name: 'AnimatedHeader',
    signature: '<AnimatedHeader position="sticky" hide threshold={96} backdrop shrink className="px-6 py-5 flex items-center justify-between">…nav…</AnimatedHeader>',
    description:
      'The site header that gets out of the way: it slides up when the reader scrolls DOWN and returns the moment they scroll UP; once the page has moved it gains a frosted backdrop (tinted from the page colour, so the links stay readable on a dark page and a light one) and, with `shrink`, its padding tightens by about half. Padding, background and layout go on `className` as for any <header>; the children are your logo, links and buttons. ' +
      `\`position\` is ${q(SCROLL_HEADER_POSITIONS)}: "sticky" (default, stays in the flow) or "fixed" (floats over the content, so give the first section top padding). ` +
      'A floating pill is yours to place: top-4, inset-x-4, mx-auto max-w-3xl, rounded-full on `className` are respected (the top is 0 only if you say nothing). `hide={false}` keeps it always visible (backdrop only), `threshold` is the pixels from the top before it may hide (default 96), `backdrop={false}` removes the frosted layer, `as` changes the tag. Its own background (bg-indigo-600, bg-white/80) and corners are kept; it only gains the blur. It never hides while a link inside has focus. ONCE per page, as the top bar. Make it a direct child of the page root, the max-w container INSIDE it (in a short wrapper the wrapper is made sticky).',
    tags: ['header', 'navbar', 'nav', 'sticky', 'hide on scroll', 'scroll', 'backdrop', 'blur', 'headroom'],
  },
  {
    name: 'AnimatedFooterReveal',
    signature: '<AnimatedFooterReveal className="bg-neutral-950 text-white px-8 py-20" depth={0.18}>…footer…</AnimatedFooterReveal>',
    description:
      'The footer that was there all along: it waits fixed at the bottom of the window and the last section scrolls up OFF it like a curtain. It must be the LAST element of the page, directly in the page root and followed by nothing; the section above needs its OWN opaque background (bg-white, bg-neutral-900…) so the page reads as a sheet lifting, and the footer a solid background of its own and a height under about 90% of the window. Content as children, classes on `className`; the tag is "footer" (`as` changes it). `depth` (0–0.5, default 0.18) is how far the content drifts as it is uncovered, 0 for none. A page too short to scroll, or a footer too tall, simply keeps a normal footer. Once, for a big closing footer, never a small link strip.',
    tags: ['footer', 'reveal', 'curtain', 'scroll', 'sticky', 'parallax'],
  },
  {
    name: 'AnimatedVelocity',
    signature: '<AnimatedVelocity speed={50} boost={1} skew={8} gap={48} reverse className="text-7xl font-semibold uppercase">Words · or items</AnimatedVelocity>',
    description:
      'A band driven by HOW FAST the page scrolls: it drifts slowly alone, speeds up and LEANS (skews) while the reader flicks the page, runs back when they scroll back, settles when they stop, and holds still under the pointer or keyboard focus. A giant statement line or a row of logos between sections; one or two per screen. Children are plain text or a few inline items, written ONCE: the row repeats itself to fill the width, so give content for about half the width or more. `speed` is the drift in px/s (0–400, default 50; 0 moves only with the scroll), `boost` what the scroll velocity adds (0–4, default 1), `skew` the maximum lean in degrees (0–20, default 8), `gap` the pixels between repeats (default 48), `reverse` flips the drift. Type size through className. Not for reading text, nor a plain loop (Ticker), nor a band following the scroll position (AnimatedScrollText). With animations off it is one still, wrapped block.',
    tags: ['marquee', 'velocity', 'scroll', 'band', 'ticker', 'skew', 'text'],
  },
  {
    name: 'AnimatedHorizontal',
    signature: '<AnimatedHorizontal className="bg-neutral-950 text-white py-24" gap={32} inset={48} align="center" pace={1} indicator>{panels}</AnimatedHorizontal>',
    description:
      'A pinned section where scrolling DOWN moves a row of panels sideways: it holds the window while the track slides, then lets the page go on. Children are the PANELS, each giving itself a size: className="min-h-screen w-screen shrink-0" for full-window slides, "w-[70vw] shrink-0" to let the next one peek in, "w-[40vw] h-[60vh] shrink-0" for cards. Section background and padding on `className` (padding is fine). The spacing is the section\'s, not the panels\': `gap` between panels (default 0), `inset` before the first and after the last (default 0), both a number of pixels or a CSS length ("2rem", "5vw"; use vw when the panels are vw), `align` of panels shorter than the window is ' + q(SCROLL_HORIZONTAL_ALIGNS) + ' (default "center"). `pace` is the page scroll one pixel of sideways travel costs (0.3–4, default 1; higher is slower), `indicator` draws a thin progress line at the bottom. --sf-progress (0 to 1) is set on the section. Once per page, 3–6 panels, nothing scrolling sideways inside a panel. Tab moves the page to a panel. With animations off or reduced motion the panels WRAP into a normal stack (a thumbnail shows the pinned first screen).',
    tags: ['horizontal scroll', 'pinned', 'sticky', 'panels', 'gallery', 'timeline', 'slides', 'scroll'],
  },
  {
    name: 'AnimatedScrollHighlight',
    signature: '<AnimatedScrollHighlight as="p" look="ink" mode="fill" unit="line" className="text-4xl font-medium leading-snug">One long paragraph of plain text…</AnimatedScrollHighlight>',
    description:
      'A long statement lit LINE BY LINE as it crosses the reading line (just below the middle of the window): each line sweeps left to right as if read, and the last lines of a page end lit however little page is left. Children must be PLAIN TEXT; for several paragraphs pass `paragraphs={["…", "…"]}` instead and give the container the spacing (space-y-6). `look` is ' + q(SCROLL_HIGHLIGHT_LOOKS) + ': "ink" (default: faint text comes to full colour) or "marker" (a highlighter sweeps behind the text; `color` sets it, default a soft tint of the text; unreadable text on it turns dark or light). `mode` is ' + q(SCROLL_HIGHLIGHT_MODES) + ': "fill" (default: a line stays lit once read) or "focus" (only the lines at the reading line are lit, a spotlight; the first lines of the page are lit in turn too). `unit` is ' + q(SCROLL_HIGHLIGHT_UNITS) + ': "line" (default) or "block" (a whole paragraph at once). `dim` is the faint opacity of an unlit line (0.05–0.8, default 0.25). ONE manifesto or intro per page, large type, generous leading. To fade words across a block use <AnimatedText preset="scroll-fill">. With animations off it is the plain text.',
    tags: ['text', 'highlight', 'scroll', 'reading', 'lines', 'marker', 'manifesto', 'reveal'],
  },
]
