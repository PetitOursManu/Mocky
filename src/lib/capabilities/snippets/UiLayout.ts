import type { CapabilityComponent } from '../types'

/**
 * Shared-layout motion: things that MOVE BETWEEN PLACES on the page rather than
 * appear in one. A tab indicator gliding to the tab that was clicked, a card
 * opening into the view it stands for and closing back onto itself, a list the
 * visitor drags into another order, a grid re-flowing after a filter, an app
 * folder spilling its icons into a panel.
 *
 * WHY THIS IS ITS OWN PACK
 *
 * Every one of these is a FLIP — measure where a thing was, let layout move it,
 * play the difference back as a transform — and every hand-written FLIP fails
 * the same three ways: it measures after the DOM changed (so "where it was" is
 * already where it is, and nothing moves), it animates width/height (so the text
 * inside reflows on every frame and the page below shakes), or it scales a box
 * whose text then stretches. The arithmetic is here once; the model names a
 * component.
 *
 * WHY NOT MOTION'S `layout`
 *
 * Motion is not required and not used. Its layout engine is the one thing in
 * the vendored bundle this pack would need, and the capture shell never loads
 * Motion at all: a screen built on `layoutId` would photograph the same as one
 * built on this, but the code paths would differ between the thumbnail and the
 * preview — the kind of split that ships a bug nobody sees. Everything below is
 * the Web Animations API, with springs sampled into keyframes (`mockyUlFrames`)
 * so a spring needs no per-frame JavaScript and survives a busy main thread.
 *
 * THE STILL CONTRACT
 *
 * The first render of every component is its resting state, complete: no
 * entrance, nothing at opacity 0, the indicator already under the active tab
 * (it is rendered INSIDE that tab, so a server render places it with no
 * measurement). Motion is decided per GESTURE (`mockyUlMay`), not frozen at
 * mount: a preview mounted in a hidden pane must not be denied motion for the
 * rest of its life, and every hook is still called on every render. When
 * nothing may move — "Sans animation", reduced motion, a hidden document, a
 * capture frame — every interaction still WORKS, it just lands at once.
 */
export const UI_LAYOUT_EXPORTS = ['AnimatedTabs', 'AnimatedExpand', 'AnimatedDialog', 'AnimatedFolder', 'AnimatedReorder', 'AnimatedLayoutGrid'] as const

/** The closed enums the card lists, held against the source by UiLayout.test.ts. */
export const UL_TAB_INDICATORS = ['pill', 'underline'] as const
export const UL_TAB_PANELS = ['slide', 'fade', 'none'] as const
export const UL_REORDER_LAYOUTS = ['list', 'row', 'grid'] as const
export const UL_EXPAND_LAYOUTS = ['modal', 'full'] as const

export const UiLayoutSource = `var mockyUlE = React.createElement;
var mockyUlLayoutEffect = (typeof window !== 'undefined' && window.document) ? React.useLayoutEffect : React.useEffect;
var mockyUlIndicators = ['pill', 'underline'];
var mockyUlPanels = ['slide', 'fade', 'none'];
var mockyUlLayouts = ['list', 'row', 'grid'];
var mockyUlSheets = ['modal', 'full'];
var mockyUlNone = [];

/* Asked at the moment something is about to move, never frozen at mount: the
   reasons not to move belong to the visitor and can change while a page is
   open. WAAPI is checked because a still copy of the page (the capture) has
   html2canvas walking a frame that never plays anything. */
var mockyUlMay = function () {
  try {
    if (window.__mockyAnimations === false || window.__mockyStill || document.hidden) return false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return typeof document.documentElement.animate === 'function';
  } catch (e) { return false; }
};

/* Defaults a Tailwind class must be able to override. FIRST in <head>, so the
   play runtime's own sheet (utilities AND preflight) comes after it and wins a
   tie: a model's px-6 on a tab beats the default padding, while the default
   padding still beats preflight's "button { padding: 0 }" on specificity. */
(function () {
  try {
    if (typeof document === 'undefined' || !document.head || document.getElementById('mocky-ul-css')) return;
    var st = document.createElement('style');
    st.id = 'mocky-ul-css';
    st.textContent =
      '[data-ul-focus]:focus{outline:none}[data-ul-focus]:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
      /* A track SCROLLS sideways rather than pushing the page: six tabs at 375 px
         made the whole screen 527 px wide, the last two reachable by keyboard only.
         The edges fade (--ul-fl/--ul-fr, set while there is more to see). */
      '[data-ul-tablist]{max-width:100%;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior-x:contain}[data-ul-tablist]::-webkit-scrollbar{display:none}' +
      '[data-ul-fade]{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 var(--ul-fl,0px),#000 calc(100% - var(--ul-fr,0px)),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 var(--ul-fl,0px),#000 calc(100% - var(--ul-fr,0px)),transparent 100%)}' +
      '[data-ul-tablist=pill]{display:inline-flex;align-items:center;gap:2px;padding:3px;border:1px solid rgba(127,127,127,.28);border-radius:9999px}' +
      /* The hairline is INSIDE the scroll box: a border sits outside it, where the
         scroll clip cut the underline that used to overlap it. A 1 px background
         and not an inset shadow, which the thumbnail's renderer filled solid. */
      '[data-ul-tablist=underline]{display:flex;gap:28px}[data-ul-tablist=underline]:not([class*="border"]){background-image:linear-gradient(rgba(127,127,127,.3),rgba(127,127,127,.3));background-size:100% 1px;background-position:0 100%;background-repeat:no-repeat}' +
      '[data-ul-tab]{-webkit-appearance:none;appearance:none;background:transparent;border:0;margin:0;font:inherit;color:inherit;cursor:pointer;white-space:nowrap;line-height:1.25;-webkit-tap-highlight-color:transparent;transition:color .25s ease}' +
      '[data-ul-tab=pill]{padding:8px 16px;border-radius:9999px}[data-ul-tab]:focus-visible{outline-offset:-2px}' +
      '[data-ul-ind=pill]{border-radius:inherit}' +
      '[data-ul-tab=underline]{padding:12px 4px;border-radius:6px}' +
      '[data-ul-tab][disabled]{cursor:not-allowed;opacity:.4}' +
      '@media (hover:hover){[data-ul-tab][aria-selected=false]:not([disabled]):hover [data-ul-dim]{opacity:.92!important}}' +
      /* The card's defaults live HERE and not inline: inline, width:100% beat a
         model's w-60 and a row of fixed-width cards came out one card per row; the
         title's 1.5em/700 beat its text-4xl font-light. A flex column, because a
         button centres its content and the title belongs at the top, where the
         open view has it. */
      '[data-ul-card]{position:relative;display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;width:100%;padding:0;margin:0;border:0;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent;border-radius:24px;font:inherit;color:inherit;text-align:left;transition:transform .3s cubic-bezier(.22,1,.36,1)}' +
      '[data-ul-card]:active{transform:scale(.97)}[data-ul-sheet]{border-radius:28px}[data-ul-dialog]{border-radius:20px}' +
      '[data-ul-title]{display:block;margin:0;font-size:1.5em;font-weight:700;line-height:1.12;letter-spacing:-.012em;max-width:24ch}' +
      /* The hairline is for an UNFILLED trigger only: a filled brand button
         (bg-indigo-600) came out with a grey ring nobody asked for. :where() keeps
         the rule at one attribute's weight, so a model's border-0 still wins. */
      '[data-ul-trigger]{display:inline-flex;align-items:center;gap:.5em;padding:.625em 1.125em;border-radius:9999px;border:0;color:inherit;font:inherit;cursor:pointer}' +
      '[data-ul-trigger]:where(:not([data-ul-filled])){border:1px solid rgba(127,127,127,.38)}' +
      '[data-ul-reorder=list]{display:flex;flex-direction:column;gap:8px}[data-ul-reorder=row]{display:flex;gap:8px}' +
      '[data-ul-reorder=grid]{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px}' +
      '[data-ul-plain]{padding:12px 16px;border-radius:12px;background:rgba(127,127,127,.12)}' +
      '[data-ul-sortitem] [data-reorder-handle]{cursor:grab;touch-action:none}' +
      '[data-ul-sort=dragging],[data-ul-sort=dragging] *{cursor:grabbing!important}' +
      '[data-ul-sort=picked]{outline:2px solid currentColor!important;outline-offset:3px;box-shadow:0 16px 36px -14px rgba(0,0,0,.4)!important;position:relative;z-index:5}' +
      '[data-ul-srclose]:not(:focus-visible){position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}' +
      '[data-ul-app]:focus-visible{outline-offset:4px}';
    document.head.insertBefore(st, document.head.firstChild);
    /* :has() on its own: an engine without it drops the WHOLE rule it sits in. */
    var hs = document.createElement('style');
    hs.textContent = '[data-ul-sortitem]:not(:has([data-reorder-handle])){cursor:grab;touch-action:none}';
    document.head.insertBefore(hs, st.nextSibling);
  } catch (e) {}
})();

/* ---------- arithmetic (pure, tested) ---------- */

var mockyUlNum = function (v, lo, hi, d) {
  var n = typeof v === 'number' ? v : parseFloat(v);
  return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};
var mockyUlLerp = function (a, b, e) { return a + (b - a) * e; };
var mockyUlLerpRect = function (a, b, e) {
  return { left: mockyUlLerp(a.left, b.left, e), top: mockyUlLerp(a.top, b.top, e), width: mockyUlLerp(a.width, b.width, e), height: mockyUlLerp(a.height, b.height, e) };
};
var mockyUlRect = function (el) {
  var r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};
/* A damped spring as a function of normalised time, settled (to 0.1 %) at 1.
   bounce 0 is critically damped; 0.15 overshoots by about 1 %, which is the
   difference between "arrives" and "lands". The frequency is solved so the
   envelope has died by t = 1, or the last keyframe would snap the remainder. */
var mockyUlSpring = function (bounce) {
  var z = 1 - mockyUlNum(bounce, 0, 0.8, 0);
  if (z >= 0.999) {
    var wc = 9.23;
    return function (t) { return t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-wc * t) * (1 + wc * t); };
  }
  var d = Math.sqrt(1 - z * z), w = Math.log(1000 * (1 + z / d)) / z, wd = w * d;
  return function (t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z / d) * Math.sin(wd * t));
  };
};
/* Closing is not a spring: a view going home should not bounce off its card. */
var mockyUlEaseClose = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
/* Every motion with a size change is sampled: WAAPI interpolates each keyframe
   pair linearly, so a scale and its inverse (or a radius corrected for a scale)
   only stay exact when the curve is in the frames themselves. */
var mockyUlFrames = function (n, f, make) {
  var out = [];
  for (var i = 0; i <= n; i++) {
    var t = i / n, fr = make(f(t), t);
    fr.offset = t;
    out.push(fr);
  }
  return out;
};
var mockyUlMove = function (arr, from, to) {
  var out = arr.slice();
  var it = out.splice(from, 1)[0];
  out.splice(to, 0, it);
  return out;
};
/* Where the dragged item would land: in a list or a row, after every other item
   whose centre it has passed; in a grid, the nearest cell. Centres of the slots
   as they were when the drag began — measuring the shifted ones would let the
   items the drag pushed aside vote on where it goes. */
var mockyUlTarget = function (layout, slots, from, cx, cy) {
  if (layout === 'grid') {
    var best = from, bd = Infinity;
    for (var i = 0; i < slots.length; i++) {
      var s = slots[i], d = Math.pow(s.left + s.width / 2 - cx, 2) + Math.pow(s.top + s.height / 2 - cy, 2);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  var x = layout === 'row', n = 0;
  for (var j = 0; j < slots.length; j++) {
    if (j === from) continue;
    var c = x ? slots[j].left + slots[j].width / 2 : slots[j].top + slots[j].height / 2;
    if (c < (x ? cx : cy)) n++;
  }
  return n;
};
/* How far each OTHER item must move to show the order that dropping now would
   make. A grid moves between cells; a list re-stacks, because its items need not
   be the same height and a tall one leaving a slot frees more than one row. */
var mockyUlShifts = function (layout, slots, from, to) {
  var n = slots.length, order = [];
  for (var i = 0; i < n; i++) order.push(i);
  order = mockyUlMove(order, from, to);
  var out = [];
  for (var k = 0; k < n; k++) out.push([0, 0]);
  if (layout === 'grid') {
    for (var j = 0; j < n; j++) {
      var was = order[j];
      out[was] = [slots[j].left - slots[was].left, slots[j].top - slots[was].top];
    }
    return out;
  }
  var x = layout === 'row';
  var lo = function (s) { return x ? s.left : s.top; }, len = function (s) { return x ? s.width : s.height; };
  var gap = n > 1 ? Math.max(0, lo(slots[1]) - lo(slots[0]) - len(slots[0])) : 0;
  var pos = lo(slots[0]);
  for (var m = 0; m < n; m++) {
    var idx = order[m];
    var dd = pos - lo(slots[idx]);
    out[idx] = x ? [dd, 0] : [0, dd];
    pos += len(slots[idx]) + gap;
  }
  return out;
};
/* Columns of a grid, read off the layout: the items sharing the first row. */
var mockyUlCols = function (rects) {
  if (!rects.length) return 1;
  var n = 0;
  for (var i = 0; i < rects.length; i++) if (Math.abs(rects[i].top - rects[0].top) < 2) n++;
  return Math.max(1, n);
};
/* An object's identity, for the objects nothing else tells apart. Stable across
   a reorder, because the list holds the same references in its new order. */
var mockyUlObjIds = typeof WeakMap === 'function' ? new WeakMap() : null;
var mockyUlObjN = 0;
var mockyUlObjKey = function (it) {
  if (!mockyUlObjIds) return null;
  var k = mockyUlObjIds.get(it);
  if (!k) { k = 'o' + (++mockyUlObjN).toString(36); mockyUlObjIds.set(it, k); }
  return k;
};
/* An object with no id named by what it SAYS: its plain fields, hashed. Not its
   index — items={[{ title: 'Write brief' }, …]} keyed by position made a move
   hand the item's key to its neighbour, and the keyboard pick jumped to another
   task on every arrow. Not its identity first either: a literal array is new
   objects on every render of the page, and identity keys would remount the
   whole list each time. */
var mockyUlContentKey = function (it) {
  var names = Object.keys(it).sort(), parts = [];
  for (var i = 0; i < names.length; i++) {
    var v = it[names[i]], t = typeof v;
    if (t === 'string' || t === 'number' || t === 'boolean') parts.push(names[i] + '=' + String(v));
  }
  if (!parts.length) return null;
  var str = parts.join('\\u0001'), h = 5381;
  for (var j = 0; j < str.length; j++) h = ((h * 33) ^ str.charCodeAt(j)) >>> 0;
  return 'c' + h.toString(36) + str.length.toString(36);
};
/* An object's plain fields, name → value: what an edit in place changes. */
var mockyUlPlain = function (it) {
  var out = Object.create(null), names = Object.keys(it);
  for (var i = 0; i < names.length; i++) {
    var v = it[names[i]], t = typeof v;
    if (t === 'string' || t === 'number' || t === 'boolean') out[names[i]] = v;
  }
  return out;
};
/* How far one object is from another: plain values changed (a field added or
   dropped counts as one) and plain values kept. */
var mockyUlDiff = function (a, b) {
  var pa = mockyUlPlain(a), pb = mockyUlPlain(b), once = Object.create(null), changed = 0, kept = 0;
  Object.keys(pa).concat(Object.keys(pb)).forEach(function (n) {
    if (once[n]) return;
    once[n] = 1;
    if (n in pa && n in pb && pa[n] === pb[n]) kept++; else changed++;
  });
  return { changed: changed, kept: kept };
};
/* Keys for the objects with no id, kept PER LIST from one render to the next
   (memo, the component's own). Content alone was not enough: a todo of
   { title, done } edited in place — a box ticked, a letter typed — says
   something new, so a key read off what it says changed on every edit, React
   remounted the item, the field lost its focus after one letter and the row
   played its exit and entrance as if it had been deleted and added. So an
   object is followed, in this order:
   (1) the same reference as an item of the last render keeps its key — a
       reorder;
   (1b) a reference this list has keyed at ANY earlier render gets its key back
       (memo.seen) — cards from a constant array going out through a filter and
       coming back;
   (2) the same words as an item of the last render keep that item's key —
       literals re-created on every render of the page;
   (2b) words this list has keyed before get that key back (memo.hist) — the
       same filter, over objects re-created on every render;
   (3) an object at a place whose previous occupant is gone, by reference AND
       by words, inherits that occupant's key — the edit in place,
       { ...x, done: !x.done };
   (4) the rest is new. Without a memo (the first render) every object is (4).
   Rule (3) alone read a FILTER as an edit: Nature → City handed Bridge the key
   Fern had, React kept Fern's node and swapped its words in place, and the
   gallery's headline use — the filter — played no exit and no entrance. A
   vacancy is not enough, so (3) asks whether the newcomer LOOKS like an edit of
   the occupant: never for an object (1b) knows (it is somebody, and not the
   occupant), and only when at most one plain value differs — a tick or a typed
   letter changes one field, a filter swap changes the title, the category and
   the rest. An object of ONE plain field shares nothing with its occupant either
   way, edit or swap; it inherits only when it is the only such change of the
   render and the list kept its length — one field typed into, not a whole view
   replaced. */
var mockyUlLoose = function (items, idx, raw, memo) {
  if (memo) {
    if (!memo.hist) { memo.hist = Object.create(null); memo.histN = 0; }
    if (!memo.seen && typeof WeakMap === 'function') memo.seen = new WeakMap();
  }
  var prev = (memo && memo.prev) || [], at = (memo && memo.at) || {};
  var hist = (memo && memo.hist) || Object.create(null), seenRef = (memo && memo.seen) || null;
  var ck = {}, ckCount = {}, taken = {}, used = {}, known = {};
  idx.forEach(function (i) {
    var c = mockyUlContentKey(items[i]);
    ck[i] = c;
    if (c) ckCount[c] = (ckCount[c] || 0) + 1;
  });
  prev.forEach(function (e) { used[e.key] = 1; });
  idx.forEach(function (i) {
    for (var j = 0; j < prev.length; j++) {
      if (prev[j].item === items[i] && !taken[prev[j].key]) { raw[i] = prev[j].key; taken[prev[j].key] = 1; return; }
    }
  });
  if (seenRef) idx.forEach(function (i) {
    if (raw[i] != null) return;
    var k = seenRef.get(items[i]);
    if (k == null) return;
    known[i] = 1;
    if (!taken[k]) { raw[i] = k; taken[k] = 1; }
  });
  idx.forEach(function (i) {
    if (raw[i] != null || !ck[i]) return;
    for (var j = 0; j < prev.length; j++) {
      if (prev[j].ck === ck[i] && !taken[prev[j].key]) { raw[i] = prev[j].key; taken[prev[j].key] = 1; return; }
    }
  });
  /* Twins are left to identity, as in (4): one remembered key for two objects
     would follow whichever came first. */
  idx.forEach(function (i) {
    if (raw[i] != null || !ck[i] || ckCount[ck[i]] > 1) return;
    var k = hist[ck[i]];
    if (k != null && !taken[k]) { raw[i] = k; taken[k] = 1; }
  });
  /* Still unclaimed after (1) and (2) is what "gone" means: an occupant whose
     reference or words are still in the list was claimed by them — and a twin
     whose words live on in the OTHER twin is not, which is right: it is the one
     that was edited. An object with no plain field at all has nothing to compare
     and keeps following its place, as before: there is no other thread. */
  var cand = [], bare = 0;
  idx.forEach(function (i) {
    if (raw[i] != null || known[i]) return;
    var e = at[i];
    if (!e || taken[e.key]) return;
    var plainless = !ck[i] && !e.ck;
    var d = plainless ? { changed: 0, kept: 1 } : mockyUlDiff(e.item, items[i]);
    if (d.changed > 1) return;
    if (d.kept === 0) bare++;
    cand.push({ i: i, e: e, bare: d.kept === 0 });
  });
  cand.forEach(function (c) {
    if (c.bare && (bare > 1 || items.length !== prev.length)) return;
    if (taken[c.e.key]) return;
    raw[c.i] = c.e.key; taken[c.e.key] = 1;
  });
  idx.forEach(function (i) {
    if (raw[i] != null) return;
    var c = ck[i], k;
    /* Two objects saying the same thing are told apart by identity — every one
       of them, not the second only, which would hand the plain key to whichever
       came first and follow positions again. A key some gone item had is never
       handed out again: React would reuse its node for a stranger. */
    if (c && ckCount[c] === 1 && !taken[c] && !used[c]) k = c;
    else k = (c || 'o') + '#' + (mockyUlObjKey(items[i]) || 'i' + i);
    var b = k, n = 1;
    while (taken[k] || used[k]) k = b + '~' + (n++);
    raw[i] = k; taken[k] = 1;
  });
  if (memo) {
    memo.prev = []; memo.at = {};
    /* The words remembered grow by one entry per letter typed; past a bound the
       memory starts again from what is on screen, which is all (2b) needs. */
    if (memo.histN > 2000) { memo.hist = Object.create(null); memo.histN = 0; }
    idx.forEach(function (i) {
      var e = { key: raw[i], item: items[i], ck: ck[i] };
      memo.prev.push(e); memo.at[i] = e;
      if (ck[i] && memo.hist[ck[i]] !== raw[i]) { memo.hist[ck[i]] = raw[i]; memo.histN++; }
      if (memo.seen) memo.seen.set(items[i], raw[i]);
    });
  }
};
var mockyUlKeyed = function (items, by, memo) {
  var seen = {}, out = [], raw = [], count = {}, loose = [], isLoose = {};
  for (var i = 0; i < items.length; i++) {
    var it = items[i], k = null;
    if (typeof by === 'function') { try { var v = by(it, i); if (v != null) k = String(v); } catch (e) {} }
    else if (typeof by === 'string' && it && typeof it === 'object' && it[by] != null) k = String(it[by]);
    if (k === null) {
      if (it == null) k = 'i' + i;
      else if (typeof it !== 'object') k = 'v' + String(it);
      else if (it.id != null) k = String(it.id);
      else if (it.key != null) k = String(it.key);
      else { loose.push(i); isLoose[i] = 1; }
    }
    raw.push(k);
  }
  mockyUlLoose(items, loose, raw, memo);
  for (var m = 0; m < raw.length; m++) count[raw[m]] = (count[raw[m]] || 0) + 1;
  for (var j = 0; j < items.length; j++) {
    var one = items[j], key = raw[j];
    /* Two items with the same id would share one DOM node and one animation;
       the objects are told apart by identity, which a move keeps. */
    if (count[key] > 1 && !isLoose[j] && one && typeof one === 'object') {
      var ok = mockyUlObjKey(one);
      if (ok) key = key + '#' + ok;
    }
    var base = key, c = 1;
    while (seen[key]) key = base + '#' + (c++);
    seen[key] = 1;
    out.push({ key: key, item: one });
  }
  return out;
};
var mockyUlIdOf = function (raw) { return 'ul' + String(raw).replace(/[^A-Za-z0-9_-]/g, ''); };
var mockyUlRgb = function (c) {
  var m = String(c || '').match(/rgba?[(]([^)]+)[)]/);
  if (!m) return null;
  var v = m[1].split(/[ ,\\/]+/).filter(Boolean).map(parseFloat);
  if (v.length < 3 || v.some(function (x) { return !isFinite(x); })) return null;
  return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1];
};
var mockyUlLum = function (c) { return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; };
var mockyUlMix = function (a, b, e) {
  return 'rgba(' + Math.round(mockyUlLerp(a[0], b[0], e)) + ',' + Math.round(mockyUlLerp(a[1], b[1], e)) + ',' + Math.round(mockyUlLerp(a[2], b[2], e)) + ',' + mockyUlLerp(a[3], b[3], e).toFixed(3) + ')';
};
/* WCAG contrast of two computed colours (alpha ignored: the caller only asks
   about an opaque fill). */
var mockyUlContrast = function (a, b) {
  var L = function (c) {
    var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  var x = L(a), y = L(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/* The ink a chosen tab needs over a filled indicator the page painted, or null
   when the label is already legible there (or the fill is not a solid colour to
   measure). A model's bg-white pill on a dark page, with no activeTabClassName,
   left the chosen word white on white. How legible is "already legible" depends
   on who chose the label's colour: an ink the page gave the tabs is kept down to
   3:1 (white on a blue-500 button is a design, not an accident), an INHERITED
   one was never chosen for the pill and is replaced below 4.5:1 — dark body text
   on indigo-600 read at 2.9:1. The answer is always the ink of higher contrast,
   which is what lets the class guess below agree with it. */
var mockyUlInkFor = function (fill, label, strict) {
  var f = mockyUlRgb(fill), l = mockyUlRgb(label);
  if (!f || f[3] < 0.6 || !l) return null;
  if (mockyUlContrast(f, l) >= (strict ? 4.5 : 3)) return null;
  return mockyUlContrast(f, [9, 9, 11]) >= mockyUlContrast(f, [255, 255, 255]) ? '#09090b' : '#ffffff';
};
/* The same answer read off the CLASS, for the frames that come before any
   colour can be measured: a server render (the first frame a capture keeps)
   and a live page's first paint, which comes before Tailwind's runtime has
   written bg-white at all. Measuring alone left the chosen word white on a
   white pill until the first check, and dark on bg-indigo-600 in the first
   frames. Every shade of the palette is placed on the side of the measured
   crossover (a fill of relative luminance 0.186 is as far from black as from
   white): every 50 to 400 is light, every 700 to 950 dark, and the 500s and
   600s split by hue — the two lists, computed from Tailwind 3's palette, are
   the exceptions. With an ink the page gave the tabs, only the shades that are
   light or dark whatever the label is answer: a mid-tone then depends on that
   ink, which the measurement reads a frame later. */
var mockyUlDark500 = ['slate', 'gray', 'zinc', 'neutral', 'stone', 'indigo'];
var mockyUlLight600 = ['orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky'];
var mockyUlGuessInk = function (cls, strict) {
  var parts = String(cls || '').split(/\\s+/), m = null;
  for (var i = parts.length - 1; i >= 0 && !m; i--) {
    if (parts[i].indexOf(':') >= 0) continue;
    m = parts[i].match(/^!?bg-(?:(white|black)|([a-z]+)-(50|[1-9]00|950)|\\[#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\\])(?:\\/(\\d+))?$/);
  }
  if (!m || (m[5] && +m[5] < 60)) return null;
  var light = null;
  if (m[1]) light = m[1] === 'white';
  else if (m[2]) {
    var n = +m[3];
    if (n <= 400) light = true;
    else if (n >= 700) light = false;
    else if (strict) light = n === 500 ? mockyUlDark500.indexOf(m[2]) < 0 : mockyUlLight600.indexOf(m[2]) >= 0;
    /* The hues light at 600 are VERY light at 500 (0.33 and up: no white label
       reaches 3:1 there), and the greys VERY dark at 600 (0.09: no dark one
       does), so those two answers hold whatever ink the page gave. */
    else if (n === 500 && mockyUlLight600.indexOf(m[2]) >= 0) light = true;
    else if (n === 600 && mockyUlDark500.indexOf(m[2]) >= 0 && m[2] !== 'indigo') light = false;
  } else if (m[4]) {
    var h = m[4].length === 3 ? m[4].replace(/(.)/g, '$1$1') : m[4];
    var L = mockyUlLum([parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
    light = L > 0.6 ? true : L < 0.3 ? false : null;
  }
  return light === null ? null : light ? '#09090b' : '#ffffff';
};
/* Where a sideways track must scroll to so the tab [l, r] is in view with some
   air, or x itself when it already is. */
var mockyUlRevealX = function (l, r, x, w, pad) {
  if (l - pad < x) return Math.max(0, l - pad);
  if (r + pad > x + w) return r + pad - w;
  return x;
};
/* Writes a style for the length of a motion and records how to put it back.
   LONGHANDS only, and the caller's list holds it: a shorthand reads back as ''
   whenever its longhands differ, and writing that '' back clears them all. React
   had written overflowY alone on the open view's scroller; the morph saved
   "overflow" as '', restored '', and the view never scrolled again. */
var mockyUlSetter = function (undo) {
  return function (el, k, v) {
    if (!el) return;
    var was = el.style[k];
    el.style[k] = v;
    undo.push(function () { el.style[k] = was; });
  };
};
var mockyUlHasBg = function (cls) { return /(^|\\s)(?:[\\w-]+:)*bg-/.test(cls || ''); };
/* A text COLOUR class, as opposed to a size or an alignment. */
var mockyUlHasInk = function (cls) { return /(^|\\s)(?:[\\w-]+:)*!?text-(?!(?:xs|sm|base|lg|xl|[2-9]xl|left|right|center|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip)(?:\\s|$))/.test(cls || ''); };
var mockyUlWords = function () {
  var fr = false;
  try { fr = /^fr/i.test(document.documentElement.lang || ''); } catch (e) {}
  return fr ? {
    close: 'Fermer',
    hint: 'Espace pour saisir un élément, flèches pour le déplacer, Espace pour le déposer, Échap pour annuler.',
    picked: '{item} saisi. Position {i} sur {n}.', moved: '{item} : position {i} sur {n}.',
    dropped: '{item} déposé en position {i} sur {n}.', cancel: 'Déplacement annulé. {item} revient en position {i}.',
    folder: '{name}, dossier, {n} éléments'
  } : {
    close: 'Close',
    hint: 'Press Space to pick up an item, the arrow keys to move it, Space again to drop it, Escape to cancel.',
    picked: 'Picked up {item}. Position {i} of {n}.', moved: '{item}: position {i} of {n}.',
    dropped: 'Dropped {item} at position {i} of {n}.', cancel: 'Move cancelled. {item} is back at position {i}.',
    folder: '{name}, folder, {n} items'
  };
};
var mockyUlSay = function (tpl, o) { return String(tpl).replace(/[{](\\w+)[}]/g, function (_, k) { return o[k] != null ? o[k] : ''; }); };
var mockyUlX = function () {
  return mockyUlE('svg', { width: 14, height: 14, viewBox: '0 0 14 14', fill: 'none', 'aria-hidden': true },
    mockyUlE('path', { d: 'M2.5 2.5l9 9M11.5 2.5l-9 9', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' }));
};

/* ---------- playing a move ---------- */

var mockyUlRuns = typeof WeakMap === 'function' ? new WeakMap() : null;
var mockyUlStop = function (el) {
  var a = el && mockyUlRuns && mockyUlRuns.get(el);
  if (!a) return;
  mockyUlRuns.delete(el);
  try { a.cancel(); } catch (e) {}
};
var mockyUlPlay = function (el, frames, opts) {
  mockyUlStop(el);
  var a = el.animate(frames, opts);
  if (mockyUlRuns) {
    mockyUlRuns.set(el, a);
    a.finished.then(function () { if (mockyUlRuns.get(el) === a) mockyUlRuns.delete(el); }, function () {});
  }
  return a;
};
/* FLIP: el was SEEN at F and layout now puts it at R. The size part is a scale,
   never a width: a width reflows the text inside on every frame. With
   o.correct its first child is scaled back the other way, so the words in a
   card that grows keep their shape; with o.radius the corners are re-solved per
   frame, so a pill stretched to the next tab stays a pill instead of an oval. */
var mockyUlFlip = function (el, F, R, o) {
  o = o || {};
  if (!el || !F || !R || !el.animate) return null;
  var dx = F.left - R.left, dy = F.top - R.top;
  var sx = R.width > 0 ? F.width / R.width : 1, sy = R.height > 0 ? F.height / R.height : 1;
  var scaled = Math.abs(sx - 1) > 0.008 || Math.abs(sy - 1) > 0.008;
  if (!scaled) { sx = 1; sy = 1; }
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && !scaled) return null;
  var f = o.curve || mockyUlSpring(o.bounce == null ? 0.15 : o.bounce);
  var n = o.steps || 36, dur = o.duration || 560, r = o.radius;
  var frames = mockyUlFrames(n, f, function (e) {
    var k = 1 - e, cx = sx + (1 - sx) * e, cy = sy + (1 - sy) * e;
    var fr = { transformOrigin: '0 0', transform: 'translate(' + (dx * k).toFixed(2) + 'px,' + (dy * k).toFixed(2) + 'px)' + (scaled ? ' scale(' + cx.toFixed(4) + ',' + cy.toFixed(4) + ')' : '') };
    if (r != null && (scaled || o.sync)) {
      var v = Math.max(0, Math.min(r, R.width * cx / 2, R.height * cy / 2));
      fr.borderRadius = (v / cx).toFixed(2) + 'px / ' + (v / cy).toFixed(2) + 'px';
    }
    return fr;
  });
  var a = mockyUlPlay(el, frames, { duration: dur, easing: 'linear', delay: o.delay || 0 });
  var kid = o.correct && scaled ? el.firstElementChild : null;
  if (kid && kid.animate) {
    mockyUlPlay(kid, mockyUlFrames(n, f, function (e) {
      var cx = sx + (1 - sx) * e, cy = sy + (1 - sy) * e;
      return { transformOrigin: '0 0', transform: 'scale(' + (1 / cx).toFixed(4) + ',' + (1 / cy).toFixed(4) + ')' };
    }), { duration: dur, easing: 'linear', delay: o.delay || 0 });
  }
  return a;
};

/* ---------- AnimatedTabs ---------- */

var mockyUlTabsEnd = function (s, active) {
  var run = s.run;
  s.run = null;
  if (!run) return;
  run.anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
  var old = s.panels[run.from];
  if (old) {
    /* Only hidden again if it is not the tab that was just chosen back: React
       has already shown THAT one, and hiding it here would blank the panel. */
    if (run.from !== active) old.hidden = true;
    old.removeAttribute('aria-hidden');
    var os = old.style;
    os.position = ''; os.left = ''; os.right = ''; os.top = ''; os.pointerEvents = '';
  }
  if (s.wrap) { s.wrap.style.overflow = ''; s.wrap.style.overflowClipMargin = ''; }
};

var mockyUlTabReveal = function (list, tab, smooth) {
  try {
    if (!list || !tab || list.scrollWidth <= list.clientWidth + 1) return;
    var x = list.scrollLeft, to = mockyUlRevealX(tab.offsetLeft, tab.offsetLeft + tab.offsetWidth, x, list.clientWidth, 28);
    if (Math.abs(to - x) < 1) return;
    if (smooth && list.scrollTo) list.scrollTo({ left: to, behavior: 'smooth' });
    else list.scrollLeft = to;
  } catch (e) {}
};

var AnimatedTabs = function (props) {
  var p = props || {};
  var tabs = (Array.isArray(p.tabs) ? p.tabs : []).filter(function (t) { return t && typeof t === 'object'; });
  var ids = tabs.map(function (t, i) { return t.id != null ? String(t.id) : String(i); });
  var first = 0;
  while (first < tabs.length - 1 && tabs[first].disabled) first++;
  var base = mockyUlIdOf(React.useId());
  var st = React.useRef(null);
  if (!st.current) st.current = { shown: null, snap: null, list: null, wrap: null, ind: null, tabs: {}, panels: {}, run: null };
  var s = st.current;
  var own = React.useState(function () {
    var d = p.defaultValue != null ? String(p.defaultValue) : '';
    return ids.indexOf(d) >= 0 ? d : (ids[first] || '');
  });
  var controlled = p.value != null;
  var active = controlled ? String(p.value) : own[0];
  if (ids.indexOf(active) < 0) active = ids[first] || '';
  var kind = mockyUlIndicators.indexOf(p.indicator) >= 0 ? p.indicator : 'pill';
  var mode = mockyUlPanels.indexOf(p.panel) >= 0 ? p.panel : 'slide';
  var hasPanels = tabs.some(function (t) { return t.content != null; });
  var autoInk = React.useState(function () {
    return kind === 'pill' && p.indicatorClassName && !p.activeTabClassName ? mockyUlGuessInk(p.indicatorClassName, !mockyUlHasInk(p.tabClassName)) : null;
  });
  if (s.shown === null) s.shown = active;
  /* Where the indicator IS, read during the render that moves it — the only
     moment the DOM still shows the previous tab. Read in an effect, "before" is
     already "after" and nothing glides. A glide that is interrupted is read
     mid-flight (the rect includes the running transform), so it turns from where
     the eye sees it rather than restarting from the old tab. */
  if (s.shown !== active && !s.snap && s.ind && s.ind.isConnected) {
    try {
      s.snap = { ind: mockyUlRect(s.ind), h: s.wrap ? s.wrap.getBoundingClientRect().height : 0 };
    } catch (e) {}
  }

  mockyUlLayoutEffect(function () {
    var from = s.shown, snap = s.snap;
    s.shown = active;
    s.snap = null;
    if (from === active) return;
    mockyUlTabsEnd(s, active);
    mockyUlTabReveal(s.list, s.tabs[active], !!snap && mockyUlMay());
    if (!snap || !mockyUlMay()) return;
    var ind = s.ind;
    if (ind && ind.isConnected) {
      var R = mockyUlRect(ind);
      var rad = kind === 'pill' ? (parseFloat(getComputedStyle(ind).borderTopLeftRadius) || 0) : null;
      /* sync: the radius is written on every frame even when nothing scales, which
         keeps the glide on the main thread with the label clips below. A pure
         transform is handed to the compositor and runs ahead of them: measured,
         the pill was half a word past the letters it had turned dark. */
      mockyUlFlip(ind, snap.ind, R, { radius: rad, bounce: 0.14, duration: 620, sync: inked });
      /* Each label's chosen-colour copy is cut to where the pill is, frame by
         frame, on the pill's own curve: the words turn dark exactly as the white
         pill passes under them, instead of one tab going black on black. */
      if (inked) {
        var fc = mockyUlSpring(0.14), Fi = snap.ind;
        ids.forEach(function (id) {
          var c = s.copies[id];
          if (!c || !c.animate || !c.isConnected) return;
          var L = mockyUlRect(c);
          mockyUlPlay(c, mockyUlFrames(36, fc, function (e) {
            var W = mockyUlLerpRect(Fi, R, e), v = Math.max(0, Math.min(rad || 0, W.width / 2, W.height / 2));
            return { visibility: 'visible', clipPath: 'inset(' + (W.top - L.top).toFixed(2) + 'px ' + (L.left + L.width - W.left - W.width).toFixed(2) + 'px ' + (L.top + L.height - W.top - W.height).toFixed(2) + 'px ' + (W.left - L.left).toFixed(2) + 'px round ' + v.toFixed(2) + 'px)' };
          }), { duration: 620, easing: 'linear' });
        });
      }
    }
    if (!hasPanels || mode === 'none') return;
    var wrap = s.wrap, oldP = s.panels[from], newP = s.panels[active];
    if (!wrap || !oldP || !newP || !newP.animate) return;
    var dir = ids.indexOf(active) > ids.indexOf(from) ? 1 : -1;
    var h0 = snap.h, h1 = wrap.getBoundingClientRect().height;
    var dist = mode === 'slide' ? Math.round(Math.min(48, Math.max(18, wrap.clientWidth * 0.06))) : 0;
    /* The panel that leaves stays on screen, out of the flow, for the length of
       its exit; the wrapper's height travels between the two so the page under
       the tabs slides instead of jumping. Height and not a transform here: the
       CONTENT BELOW has to move, and only layout moves it. */
    oldP.hidden = false;
    oldP.setAttribute('aria-hidden', 'true');
    var os = oldP.style;
    os.position = 'absolute'; os.left = '0'; os.right = '0'; os.top = '0'; os.pointerEvents = 'none';
    wrap.style.overflow = 'clip';
    wrap.style.overflowClipMargin = '24px';
    var ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
    var anims = [
      /* The two barely overlap: two paragraphs crossfading on top of each other
         read as a glitch, one leaving fast and the other arriving after it
         reads as a page turning. */
      oldP.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: dist ? 'translateX(' + Math.round(-dir * dist * 0.6) + 'px)' : 'translateY(-4px)' }], { duration: 150, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }),
      newP.animate([{ opacity: 0, transform: dist ? 'translateX(' + (dir * dist) + 'px)' : 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 110, easing: ease, fill: 'backwards' })
    ];
    if (Math.abs(h1 - h0) > 1) anims.push(wrap.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 520, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }));
    var run = s.run = { anims: anims, from: from };
    Promise.all(anims.map(function (a) { return a.finished; })).then(function () { if (s.run === run) mockyUlTabsEnd(s, s.shown); }, function () {});
  }, [active]);
  React.useEffect(function () { return function () { mockyUlTabsEnd(s, null); }; }, []);
  /* The track's fades, and the chosen tab brought into view on the first frame
     (a defaultValue at the far end of six tabs on a phone). Written on the DOM,
     not through React: a scroll must not re-render the tabs. */
  mockyUlLayoutEffect(function () {
    var l = s.list;
    if (!l) return;
    var upd = function () {
      var max = l.scrollWidth - l.clientWidth, x = l.scrollLeft;
      var a = max > 1 && x > 1, b = max > 1 && x < max - 1;
      l.style.setProperty('--ul-fl', a ? '28px' : '0px');
      l.style.setProperty('--ul-fr', b ? '28px' : '0px');
      if (a || b) l.setAttribute('data-ul-fade', ''); else l.removeAttribute('data-ul-fade');
    };
    mockyUlTabReveal(l, s.tabs[active], false);
    upd();
    l.addEventListener('scroll', upd, { passive: true });
    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(upd) : null;
    if (ro) ro.observe(l);
    return function () { l.removeEventListener('scroll', upd); if (ro) ro.disconnect(); };
  }, []);
  /* The ink of the chosen label over a filled indicator, when the page gave the
     fill and no ink. Asked again a little later: Tailwind's runtime writes a
     class's CSS after the element mounts, so the first answer can be about an
     indicator that has no background yet — and while the fill cannot be
     measured, the class's own answer stands instead of none. */
  mockyUlLayoutEffect(function () {
    var timers = [], raf = 0;
    var auto = kind === 'pill' && !!p.indicatorClassName && !p.activeTabClassName;
    var strict = !mockyUlHasInk(p.tabClassName);
    var guess = auto ? mockyUlGuessInk(p.indicatorClassName, strict) : null;
    var check = function () {
      var want = guess;
      try {
        if (auto && s.ind && s.ind.isConnected && s.ind.parentNode) {
          /* The tab's own colour TRANSITIONS (the pack's .25s, the page's
             transition-colors) from the browser's default to the page's ink the
             moment the runtime writes text-white: read mid-way it was still
             near-black, "legible on white", and the chosen word stayed white on
             white until the 300 ms check. A colour still moving is no answer;
             the guess holds until a later check. */
          var tab = s.ind.parentNode;
          if (typeof tab.getAnimations === 'function' && tab.getAnimations().some(function (a) { return a.transitionProperty === 'color' && a.playState === 'running'; })) return;
          var fill = getComputedStyle(s.ind).backgroundColor, f = mockyUlRgb(fill);
          if (f && f[3] >= 0.6) want = mockyUlInkFor(fill, getComputedStyle(s.ind.parentNode).color, strict);
        }
      } catch (e) {}
      autoInk[1](want);
    };
    check();
    try { raf = requestAnimationFrame(check); } catch (e) {}
    [60, 300, 1200].forEach(function (ms) { timers.push(setTimeout(check, ms)); });
    return function () { timers.forEach(clearTimeout); if (raf) cancelAnimationFrame(raf); };
  }, [kind, p.indicatorClassName, p.activeTabClassName, p.tabClassName]);

  var select = function (id, focus) {
    var i = ids.indexOf(id);
    if (i < 0 || tabs[i].disabled) return;
    if (focus && s.tabs[id]) s.tabs[id].focus();
    if (id === active) return;
    if (!controlled) own[1](id);
    if (typeof p.onChange === 'function') p.onChange(id, i);
  };
  var onKey = function (e) {
    var n = ids.length, i = ids.indexOf(active), step = 0;
    if (!n) return;
    if (e.key === 'ArrowRight') step = 1;
    else if (e.key === 'ArrowLeft') step = -1;
    else if (e.key === 'Home') { i = -1; step = 1; }
    else if (e.key === 'End') { i = n; step = -1; }
    else return;
    e.preventDefault();
    for (var k = 0; k < n; k++) {
      i = (i + step + n) % n;
      if (!tabs[i].disabled) break;
    }
    select(ids[i], true);
  };
  /* Idle tabs are dimmed unless the page gave them a colour of its own: a
     model that wrote text-white/60 must not get them faded twice. */
  var dim = !mockyUlHasInk(p.tabClassName);
  var ink = !p.activeTabClassName ? autoInk[0] : null;
  var inked = kind === 'pill' && (!!p.activeTabClassName || !!ink);
  if (!s.copies) s.copies = {};
  var indStyle = kind === 'underline'
    ? { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, zIndex: 0 }
    : { position: 'absolute', inset: 0, zIndex: 0 };
  if (!p.indicatorClassName) Object.assign(indStyle, kind === 'underline' ? { background: 'currentColor', borderRadius: 2 } : { background: 'currentColor', opacity: 0.11 });

  var list = mockyUlE('div', {
    role: 'tablist', 'aria-label': p.label || undefined, 'aria-orientation': 'horizontal',
    ref: function (n) { s.list = n; }, onKeyDown: onKey, className: p.listClassName,
    'data-ul-tablist': kind, style: { position: 'relative', isolation: 'isolate' }
  }, tabs.map(function (t, i) {
    var id = ids[i], on = id === active;
    return mockyUlE('button', {
      key: id, type: 'button', role: 'tab', id: base + 't' + i, 'aria-selected': on,
      'aria-controls': hasPanels ? base + 'p' + i : undefined, tabIndex: on ? 0 : -1,
      disabled: t.disabled ? true : undefined,
      ref: function (n) { if (n) s.tabs[id] = n; },
      onClick: function () { select(id, false); },
      className: p.tabClassName || undefined,
      'data-ul-tab': kind, 'data-ul-focus': '', 'data-state': on ? 'active' : 'inactive',
      style: { position: 'relative' }
    },
      /* The indicator lives INSIDE the active tab: a server render, a still and
         a thumbnail place it with no measurement at all. Moving is the FLIP's
         job, and the FLIP starts from where the old one was seen. */
      on ? mockyUlE('span', { 'aria-hidden': true, 'data-ul-ind': kind, className: p.indicatorClassName, ref: function (n) { if (n) s.ind = n; }, style: indStyle }) : null,
      /* The chosen tab's classes go on its LABEL, not on the button: a colour
         there then beats the idle colour inherited from tabClassName, instead
         of the two fighting over one element in an order nobody chose. */
      inked
        ? mockyUlE('span', { 'data-ul-label': '', style: { position: 'relative', zIndex: 1, display: 'inline-flex' } },
            mockyUlE('span', { 'data-ul-dim': dim && !on ? '' : undefined, style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '.5em', opacity: dim && !on ? 0.6 : 1, transition: 'opacity .2s ease' } }, t.icon || null, t.label),
            mockyUlE('span', { 'aria-hidden': true, className: p.activeTabClassName, ref: function (n) { if (n) s.copies[id] = n; },
              /* Hidden as well as clipped at rest: the thumbnail's renderer ignores
                 clip-path, and drew every idle tab's dark copy over its label. */
              style: { color: ink || undefined, position: 'absolute', inset: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '.5em', whiteSpace: 'nowrap', pointerEvents: 'none', clipPath: on ? 'none' : 'inset(0 0 0 100%)', visibility: on ? undefined : 'hidden' } }, t.icon || null, t.label))
        : mockyUlE('span', { 'data-ul-label': '', 'data-ul-dim': dim && !on ? '' : undefined, className: on ? p.activeTabClassName : undefined, style: { position: 'relative', zIndex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '.5em', opacity: dim && !on ? 0.6 : 1, transition: 'opacity .2s ease, color .25s ease' } }, t.icon || null, t.label)
    );
  }));
  var panels = hasPanels ? mockyUlE('div', { ref: function (n) { s.wrap = n; }, className: p.panelClassName, style: { position: 'relative' } },
    tabs.map(function (t, i) {
      var id = ids[i];
      return mockyUlE('div', {
        key: id, role: 'tabpanel', id: base + 'p' + i, 'aria-labelledby': base + 't' + i, tabIndex: 0,
        hidden: id !== active, 'data-ul-focus': '',
        ref: function (n) { if (n) s.panels[id] = n; }
      }, t.content);
    })) : null;
  return mockyUlE('div', { className: p.className, style: p.style }, list, panels);
};

/* ---------- a view that opens out of the element that called it ---------- */

var mockyUlLocks = 0, mockyUlLockWas = null;
var mockyUlLock = function (on) {
  try {
    var b = document.body, de = document.documentElement;
    if (on) {
      if (mockyUlLocks++ > 0) return;
      /* The scrollbar's width goes back as padding, or the page behind a
         dialog jumps sideways the moment it stops scrolling. */
      var sw = window.innerWidth - de.clientWidth;
      /* Longhands, saved and put back one by one — mockyUlSetter's rule again: a
         page that set body.style.overflowX = 'hidden' alone reads back '' through
         the shorthand, and restoring that '' wiped its overflowX on the first
         close. */
      mockyUlLockWas = [b.style.overflowX, b.style.overflowY, b.style.paddingRight];
      b.style.overflowX = 'hidden';
      b.style.overflowY = 'hidden';
      if (sw > 0) b.style.paddingRight = ((parseFloat(getComputedStyle(b).paddingRight) || 0) + sw) + 'px';
    } else if (mockyUlLocks > 0 && --mockyUlLocks === 0 && mockyUlLockWas) {
      b.style.overflowX = mockyUlLockWas[0];
      b.style.overflowY = mockyUlLockWas[1];
      b.style.paddingRight = mockyUlLockWas[2];
      mockyUlLockWas = null;
    }
  } catch (e) {}
};
var mockyUlFirstField = function (root) {
  var all = root.querySelectorAll('input:not([type=hidden]):not([disabled]),select:not([disabled]),textarea:not([disabled])');
  for (var i = 0; i < all.length; i++) if (all[i].getClientRects().length) return all[i];
  return null;
};
/* The element a view grew from, while the view is up: hidden, and with its
   transitions OFF in the same write. A model's transition-all on a card made
   "hidden" a 300 ms transition, during which the card still showed under the
   opening window. */
var mockyUlHide = function (on) { return on ? { visibility: 'hidden', transition: 'none' } : null; };
/* Focus back to that element once it shows again. focus() is refused while its
   COMPUTED visibility is still hidden, and a transition on visibility (the same
   transition-all, or "Sans animation"'s 0.01 ms on every element) keeps it hidden
   for a frame: focus fell to <body>. So the transitions stay off until two frames
   later, and focus is retried while nobody else has taken it. */
var mockyUlRefocus = function (el) {
  try {
    if (!el || !el.isConnected) return;
    var es = el.style, was = es.transition, tries = 0;
    es.transition = 'none';
    getComputedStyle(el).visibility;
    var go = function () {
      if (!el.isConnected) return;
      var a = document.activeElement;
      if (a && a !== document.body && a !== document.documentElement && a !== el) return;
      try { el.focus({ preventScroll: true }); } catch (e) {}
      if (document.activeElement !== el && ++tries < 30) requestAnimationFrame(go);
    };
    go();
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (es.transition === 'none') es.transition = was; }); });
  } catch (e) {}
};
var mockyUlFocusables = function (root) {
  if (!root) return [];
  var all = root.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])');
  return Array.prototype.filter.call(all, function (n) { return n.getClientRects().length > 0; });
};
/* The colours a portalled view needs, read off the element it grows from. A
   view mounted in <body> inherits nothing from the section it belongs to, and
   a white sheet on a black page is the look of a page that broke. */
var mockyUlLook = function (el) {
  var out = { ink: '', font: '', surface: '#ffffff', dark: false, ownInk: '', ownBg: '', ownBgImage: '' };
  try {
    var cs = getComputedStyle(el), up = el.parentElement ? getComputedStyle(el.parentElement) : cs;
    out.ink = up.color; out.font = up.fontFamily;
    out.ownInk = cs.color; out.ownBg = cs.backgroundColor; out.ownBgImage = cs.backgroundImage;
    var ink = mockyUlRgb(up.color);
    out.dark = !!ink && mockyUlLum(ink) > 0.55;
    for (var n = el.parentElement; n; n = n.parentElement) {
      var b = mockyUlRgb(getComputedStyle(n).backgroundColor);
      if (b && b[3] > 0.9) {
        out.surface = 'rgb(' + Math.round(b[0]) + ',' + Math.round(b[1]) + ',' + Math.round(b[2]) + ')';
        out.dark = mockyUlLum(b) < 0.45;
        return out;
      }
    }
    out.surface = out.dark ? '#18181b' : '#ffffff';
  } catch (e) {}
  return out;
};

/* One motion out (or home): a WINDOW travels from the origin's rectangle to the
   panel's, and the panel is drawn through it. A clip and not a scale, so the
   text inside is laid out once at its final size and never stretches; and on a
   stage the size of the viewport, so a card in the left column can open into a
   panel in the middle without the panel's own box cutting the first frames.
   "Pairs" are the elements that exist on both sides (a picture, a title, the
   icons of a folder): they travel inside the window from where they were to
   where they are. Everything else of the panel fades in once the window is
   mostly open. */
var mockyUlMorph = function (s, spec, dir) {
  var opening = dir === 'open';
  var stage = s.stage, panel = s.panel, scroller = s.scroller, inner = s.inner;
  var anims = [], undo = [];
  var set = mockyUlSetter(undo);
  var pcs = getComputedStyle(panel);
  var surface = pcs.backgroundColor;
  var blur = pcs.backdropFilter || pcs.webkitBackdropFilter || '';
  var rP = parseFloat(pcs.borderTopLeftRadius) || 0;
  var top = scroller ? scroller.scrollTop : 0;
  try {
  set(panel, 'overflowX', 'visible');
  set(panel, 'overflowY', 'visible');
  set(panel, 'backgroundColor', 'transparent');
  set(panel, 'backgroundImage', 'none');
  set(panel, 'boxShadow', 'none');
  set(panel, 'borderTopColor', 'transparent');
  set(panel, 'borderRightColor', 'transparent');
  set(panel, 'borderBottomColor', 'transparent');
  set(panel, 'borderLeftColor', 'transparent');
  if (blur && blur !== 'none') { set(panel, 'backdropFilter', 'none'); set(panel, 'webkitBackdropFilter', 'none'); set(stage, 'backdropFilter', blur); set(stage, 'webkitBackdropFilter', blur); }
  /* Turning the scroller off below throws its offset away; a close turned back
     into an opening must find the reader where they were. */
  if (scroller && top) undo.push(function () { try { scroller.scrollTop = top; } catch (e) {} });
  set(scroller, 'overflowX', 'visible');
  set(scroller, 'overflowY', 'visible');
  /* A panel scrolled down: turning its scroller off would jump the content to
     the top. Opening, the offset is simply held. Closing, it is played back to
     0 in the first moments while the body fades: held for the whole close, the
     picture and the title (which live in that content) started hundreds of
     pixels above the window and only dropped into it half-way, the card's
     neighbours covered meanwhile by an empty dark slab. The pairs are measured
     UNSCROLLED, so they land on the card exactly as the offset reaches 0. */
  if (inner && top && opening) set(inner, 'transform', 'translateY(' + (-top) + 'px)');
  var P = mockyUlRect(panel);
  var vw = stage.clientWidth || window.innerWidth, vh = stage.clientHeight || window.innerHeight;
  /* Radii as DRAWN: rounded-full computes to 9999px, and lerped from that the
     window spent most of its flight as a lens — a radius of 1,600 px on a box
     of 300 is clamped into an ellipse — before snapping square at the end. A
     pill's radius is half its height, and that is what grows into the card's. */
  var C = spec.from, rC = Math.min(spec.radius || 0, C.width / 2, C.height / 2);
  rP = Math.min(rP, P.width / 2, P.height / 2);
  var f = opening ? mockyUlSpring(spec.bounce == null ? 0.12 : spec.bounce) : mockyUlEaseClose;
  var ms = opening ? (spec.ms || 640) : (spec.closeMs || 440);
  var A = opening ? C : P, B = opening ? P : C;
  var rA = opening ? rC : rP, rB = opening ? rP : rC;
  var cS = mockyUlRgb(surface), cO = mockyUlRgb(spec.bgFrom || surface);
  if (!cS) set(stage, 'backgroundColor', surface);
  var cA = opening ? cO : cS, cB = opening ? cS : cO;
  var N = 40;
  anims.push(stage.animate(mockyUlFrames(N, f, function (e, t) {
    var W = mockyUlLerpRect(A, B, e), r = Math.max(0, mockyUlLerp(rA, rB, e));
    var fr = { clipPath: 'inset(' + W.top.toFixed(1) + 'px ' + (vw - W.left - W.width).toFixed(1) + 'px ' + (vh - W.top - W.height).toFixed(1) + 'px ' + W.left.toFixed(1) + 'px round ' + r.toFixed(1) + 'px)' };
    /* The colour changes while the window is SMALL: a black button opening a
       white dialog is white by the time it is large, and closing, it turns
       black only near the button. The other way round, a dialog-sized black
       slab crossed the page on every close. */
    if (cA && cB) {
      var c = opening ? Math.min(1, t / 0.45) : Math.max(0, Math.min(1, (t - 0.5) / 0.45));
      fr.backgroundColor = mockyUlMix(cA, cB, opening ? 1 - Math.pow(1 - c, 2) : c * c);
    }
    return fr;
  }), { duration: ms, easing: 'linear', fill: 'both' }));
  (spec.pairs || []).forEach(function (pr) {
    var el = pr && pr.el;
    if (!el || !pr.rect || !el.animate) return;
    mockyUlStop(el);
    var R = mockyUlRect(el);
    if (!R.width || !R.height) return;
    var X = opening ? pr.rect : R, Y = opening ? R : pr.rect, fr;
    if (pr.mode === 'cover') {
      /* A picture keeps its proportions: scaled to COVER the window and cropped
         to it, never squeezed into it. Its radius is clamped at 0: the opening
         spring overshoots past 1, a radius heading for 0 went negative, and Chrome
         refused every such keyframe with a warning. */
      var rX = opening ? (pr.radius || 0) : 0, rY = opening ? 0 : (pr.radius || 0);
      fr = mockyUlFrames(N, f, function (e) {
        var W = mockyUlLerpRect(X, Y, e);
        var k = Math.max(W.width / R.width, W.height / R.height, 0.001);
        var tx = W.left + W.width / 2 - (R.left + R.width / 2), ty = W.top + W.height / 2 - (R.top + R.height / 2);
        var ix = Math.max(0, (R.width * k - W.width) / 2 / k), iy = Math.max(0, (R.height * k - W.height) / 2 / k);
        return {
          transformOrigin: '50% 50%',
          transform: 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + k.toFixed(4) + ')',
          clipPath: 'inset(' + iy.toFixed(2) + 'px ' + ix.toFixed(2) + 'px round ' + (Math.max(0, mockyUlLerp(rX, rY, e)) / k).toFixed(2) + 'px)'
        };
      });
    } else {
      var s0 = pr.scale != null && isFinite(pr.scale) && pr.scale > 0 ? pr.scale : pr.rect.width / R.width;
      var sX = opening ? s0 : 1, sY = opening ? 1 : s0;
      fr = mockyUlFrames(N, f, function (e, t) {
        var W = mockyUlLerpRect(X, Y, e);
        var o = { transformOrigin: '0 0', transform: 'translate(' + (W.left - R.left).toFixed(2) + 'px,' + (W.top - R.top).toFixed(2) + 'px) scale(' + mockyUlLerp(sX, sY, e).toFixed(4) + ')' };
        if (pr.fade) o.opacity = opening ? Math.min(1, t * 2.5) : Math.max(0, 1 - t * 2.5);
        return o;
      });
    }
    anims.push(mockyUlPlay(el, fr, { duration: ms, easing: 'linear', fill: 'both' }));
  });
  (spec.fades || []).forEach(function (el) {
    if (!el || !el.animate) return;
    anims.push(mockyUlPlay(el, opening
      ? [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }]
      : [{ opacity: 1 }, { opacity: 0 }],
      opening
        ? { duration: 460, delay: Math.round(ms * 0.3), easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' }
        : { duration: 150, easing: 'ease-out', fill: 'both' }));
  });
  /* Started only now that the pairs are measured: an animation applies its
     first frame the moment it is created, and measured under it the picture
     was read 757 px up and landed 757 px under its card. */
  if (inner && top && !opening && inner.animate) {
    var back = Math.min(0.45, 240 / ms);
    anims.push(mockyUlPlay(inner, mockyUlFrames(N, function (t) { var u = Math.min(1, t / back); return 1 - Math.pow(1 - u, 3); }, function (e) {
      return { transform: 'translateY(' + (-top * (1 - e)).toFixed(1) + 'px)' };
    }), { duration: ms, easing: 'linear', fill: 'both' }));
  }
  /* The origin as it looked, held for a moment inside the window: the label of
     a button does not vanish on the first frame of its dialog. */
  if (spec.ghost && spec.ghost.cloneNode) {
    var g = spec.ghost.cloneNode(true);
    g.removeAttribute('id');
    Array.prototype.forEach.call(g.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
    g.setAttribute('aria-hidden', 'true');
    g.setAttribute('tabindex', '-1');
    var gs = g.style;
    gs.position = 'absolute'; gs.left = C.left + 'px'; gs.top = C.top + 'px'; gs.width = C.width + 'px'; gs.height = C.height + 'px';
    gs.margin = '0'; gs.visibility = 'visible'; gs.pointerEvents = 'none'; gs.boxSizing = 'border-box'; gs.transform = 'none';
    stage.appendChild(g);
    undo.push(function () { if (g.parentNode) g.parentNode.removeChild(g); });
    anims.push(g.animate(opening ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }],
      opening ? { duration: 170, easing: 'linear', fill: 'both' } : { duration: 170, delay: Math.max(0, ms - 170), easing: 'linear', fill: 'both' }));
  }
  if (s.dim && s.dim.animate) {
    anims.push(mockyUlPlay(s.dim, opening ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }],
      { duration: opening ? 340 : ms, easing: opening ? 'ease-out' : 'ease-in-out', fill: 'both' }));
  }
  } catch (err) {
    /* Half a motion is worse than none: a panel left transparent and unclipped
       is a broken page, a panel that simply appears is not. */
    anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    for (var u = undo.length - 1; u >= 0; u--) undo[u]();
    throw err;
  }
  return {
    anims: anims, dir: dir, ms: ms + 600, P: P,
    cleanup: function () {
      anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
      for (var i = undo.length - 1; i >= 0; i--) undo[i]();
      undo = [];
    }
  };
};
var mockyUlRunWait = function (s, run) {
  var token = run.token = (run.token || 0) + 1;
  /* A hidden document never finishes an animation: the guard ends it, so a
     dialog cannot stay half-closed behind a tab the visitor came back to. */
  var guard = setTimeout(function () { run.anims.forEach(function (a) { try { a.finish(); } catch (e) {} }); }, run.ms);
  Promise.all(run.anims.map(function (a) { return a.finished; })).then(function () {
    clearTimeout(guard);
    if (s.run !== run || run.token !== token) return;
    mockyUlUnwatch(s);
    s.run = null;
    if (run.dir !== 'close') { run.cleanup(); s.onEnd(run.dir); return; }
    /* A close ends with the view GONE in the same frame: cancelling the motion
       first put the open view back, full size and unclipped over its backdrop,
       for the one frame before React's update unmounted it — every close ended
       in a blink of the open view. So the layer is hidden and the origin shown
       by hand, React's update is flushed, and only then is the motion undone. */
    try { if (s.layer) s.layer.style.visibility = 'hidden'; if (s.origin) s.origin.style.visibility = ''; } catch (e) {}
    s.onEnd('close', true);
    run.cleanup();
  }, function () { clearTimeout(guard); });
};
/* Turned back mid-way: every part plays backwards from where it is. Not a new
   motion from a re-measured start — the eye would see the view jump to
   wherever the new motion begins. updatePlaybackRate and not reverse() on a
   running one: reverse() on an animation still pending jumps to its end first. */
var mockyUlRunTurn = function (s, run, dir) {
  mockyUlUnwatch(s);
  run.dir = dir;
  run.anims.forEach(function (a) {
    try { if (a.playState === 'finished') a.reverse(); else a.updatePlaybackRate(-(a.playbackRate || 1)); } catch (e) {}
  });
  mockyUlRunWait(s, run);
};
var mockyUlAlive = function (run) {
  return !!run && run.anims.some(function (a) { return a.playState === 'running' || a.pending; });
};
/* The panel is measured in the layout effect that mounts it, one step too early
   on a page's FIRST open: Tailwind's runtime writes the CSS of a class new to the
   page (a form's fields, an mt-3) from a MutationObserver, after the commit and
   before the next frame. Every form dialog flew toward its unstyled box —
   smaller, re-centred, the close button and the last row outside the window for
   the whole opening — then jumped 30 px a side when the window let go; the
   second open was right, because by then the CSS existed. So an OPENING is
   re-aimed while it runs: the panel is read again on the next frame (before it
   paints) and whenever its size changes, and the motion is rebuilt toward the
   real box at the time it had reached, so the eye sees no restart. */
var mockyUlAim = function (s) {
  var run = s.run;
  if (!run || run.dir !== 'open' || !run.P || !s.panel || !s.panel.isConnected || !mockyUlAlive(run)) return;
  var Q = mockyUlRect(s.panel), P = run.P;
  if (Math.abs(Q.left - P.left) + Math.abs(Q.top - P.top) + Math.abs(Q.width - P.width) + Math.abs(Q.height - P.height) < 1) return;
  /* A panel whose content keeps growing (a typing effect) is followed a few
     times, then left to land: re-aiming forever is a window that never settles. */
  if ((s.aims = (s.aims || 0) + 1) > 6) return;
  var t = 0;
  try { t = run.anims[0].currentTime || 0; } catch (e) {}
  run.cleanup();
  s.run = null;
  try {
    var next = mockyUlMorph(s, s.build('open', s), 'open');
    next.anims.forEach(function (a) { try { a.currentTime = t; } catch (e) {} });
    s.run = next;
    mockyUlRunWait(s, next);
  } catch (e) {}
};
var mockyUlUnwatch = function (s) { if (s.unwatch) s.unwatch(); };
var mockyUlWatch = function (s) {
  mockyUlUnwatch(s);
  s.aims = 0;
  var panel = s.panel, raf = 0, ro = null;
  var go = function () {
    mockyUlAim(s);
    if (!s.run || s.run.dir !== 'open') mockyUlUnwatch(s);
  };
  try {
    raf = requestAnimationFrame(function () { raf = 0; go(); });
    if (typeof ResizeObserver === 'function' && panel) { ro = new ResizeObserver(go); ro.observe(panel); }
  } catch (e) {}
  s.unwatch = function () {
    s.unwatch = null;
    if (raf) cancelAnimationFrame(raf);
    if (ro) ro.disconnect();
  };
};

var mockyUlUseSheet = function (open, build) {
  var st = React.useRef(null);
  if (!st.current) st.current = { was: false, closing: false, run: null, layer: null, stage: null, panel: null, scroller: null, inner: null, dim: null, origin: null, look: null, back: null, locked: false, refocus: false };
  var s = st.current;
  var tick = React.useReducer(function (x) { return x + 1; }, 0)[1];
  if (s.was && !open && s.layer) s.closing = true;
  if (open) s.closing = false;
  s.was = open;
  var mounted = open || s.closing;
  if (mounted && !s.look && s.origin) s.look = mockyUlLook(s.origin);
  s.build = build;
  s.onEnd = function (dir, flush) {
    if (dir === 'open') return;
    s.closing = false;
    s.look = null;
    if (s.locked) { mockyUlLock(false); s.locked = false; }
    s.refocus = true;
    if (flush) { try { if (typeof ReactDOM !== 'undefined' && ReactDOM.flushSync) { ReactDOM.flushSync(tick); return; } } catch (e) {} }
    tick();
  };
  mockyUlLayoutEffect(function () {
    /* A view that is open on the page's first frame is its resting state, not
       an entrance: a screen designed with its dialog showing must not replay
       the opening every time the preview is rebuilt. */
    var first = !s.seen;
    s.seen = true;
    if (open) {
      /* Hidden by the end of a close whose unmount had not landed yet. */
      if (s.layer) s.layer.style.visibility = '';
      if (!s.locked) { mockyUlLock(true); s.locked = true; }
      var r = s.run;
      if (r && r.dir === 'close' && mockyUlAlive(r)) mockyUlRunTurn(s, r, 'open');
      else if (!r && !first && s.panel && s.origin && mockyUlMay()) {
        try { s.run = mockyUlMorph(s, s.build('open', s), 'open'); mockyUlRunWait(s, s.run); mockyUlWatch(s); } catch (e) { mockyUlUnwatch(s); if (s.run) s.run.cleanup(); s.run = null; }
      }
      var pn = s.panel, ae = document.activeElement;
      /* An element React already focused (autoFocus) keeps it. Then what the page
         marked, then — for a form dialog — its first field, then ×. */
      if (pn && !(ae && ae !== pn && pn.contains(ae))) {
        var f = pn.querySelector('[data-autofocus],[data-ul-autofocus]') || (s.fieldFirst && mockyUlFirstField(pn)) || pn.querySelector('[data-ul-close]') || pn;
        try { f.focus({ preventScroll: true }); } catch (e) {}
      }
      return;
    }
    if (!s.closing) return;
    mockyUlUnwatch(s);
    var c = s.run;
    if (c && c.dir === 'open' && mockyUlAlive(c)) { mockyUlRunTurn(s, c, 'close'); return; }
    if (c) { c.cleanup(); s.run = null; }
    if (s.panel && s.origin && s.origin.isConnected && mockyUlMay()) {
      try { s.run = mockyUlMorph(s, s.build('close', s), 'close'); mockyUlRunWait(s, s.run); return; } catch (e) { if (s.run) s.run.cleanup(); s.run = null; }
    }
    s.onEnd('close');
  }, [open]);
  /* Focus goes back to what opened the view — once it is visible again, which
     is the render AFTER the view is gone. */
  mockyUlLayoutEffect(function () {
    /* Open on the first render, the origin had no element yet to read colours
       from: read them now and draw once more, before the first paint. */
    if (mounted && !s.look && s.origin) { s.look = mockyUlLook(s.origin); tick(); return; }
    if (!s.refocus || mounted) return;
    s.refocus = false;
    mockyUlRefocus(s.origin);
  });
  React.useEffect(function () {
    if (!mounted) return;
    var onKey = function (e) {
      var layers = document.querySelectorAll('[data-ul-layer]');
      if (layers[layers.length - 1] !== s.layer) return;
      if (e.key === 'Escape') { e.preventDefault(); if (s.requestClose) s.requestClose(); return; }
      if (e.key !== 'Tab' || !s.panel) return;
      var list = mockyUlFocusables(s.panel);
      if (!list.length) { e.preventDefault(); s.panel.focus(); return; }
      var i = list.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); list[list.length - 1].focus(); }
      else if (!e.shiftKey && (i === list.length - 1 || i < 0)) { e.preventDefault(); list[0].focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return function () { document.removeEventListener('keydown', onKey, true); };
  }, [mounted]);
  React.useEffect(function () {
    return function () {
      mockyUlUnwatch(s);
      if (s.run) { s.run.cleanup(); s.run = null; }
      if (s.locked) { mockyUlLock(false); s.locked = false; }
    };
  }, []);
  s.mounted = mounted;
  return s;
};

var mockyUlLayer = function (p) {
  var s = p.sheet, look = s.look || {};
  var node = mockyUlE('div', { 'data-ul-layer': '', ref: function (n) { s.layer = n; }, style: { position: 'fixed', inset: 0, zIndex: 2147481000, color: look.ink || undefined, fontFamily: look.font || undefined } },
    mockyUlE('div', { ref: function (n) { s.dim = n; }, 'aria-hidden': true, onClick: s.requestClose, style: Object.assign({ position: 'absolute', inset: 0 }, p.dim) }),
    mockyUlE('div', { ref: function (n) { s.stage = n; }, style: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: p.full ? 0 : 'clamp(12px, 4vw, 48px)', boxSizing: 'border-box', pointerEvents: 'none' } },
      mockyUlE('div', Object.assign({
        ref: function (n) { s.panel = n; }, role: 'dialog', 'aria-modal': true, 'aria-labelledby': p.labelledBy, tabIndex: -1,
        className: p.className, onClick: p.onPanelClick,
        style: Object.assign({ position: 'relative', pointerEvents: 'auto', maxHeight: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', outline: 'none', boxSizing: 'border-box' }, p.style)
      }, p.attrs),
        mockyUlE('div', { ref: function (n) { s.scroller = n; }, style: { overflowY: 'auto', overscrollBehavior: 'contain', minHeight: 0, flex: '1 1 auto' } },
          mockyUlE('div', { ref: function (n) { s.inner = n; } }, p.children)),
        p.extra || null)));
  try { if (typeof ReactDOM !== 'undefined' && ReactDOM.createPortal && document.body) return ReactDOM.createPortal(node, document.body); } catch (e) {}
  return node;
};
/* id, data-* and aria-* reach the element the page sees as the component: a
   page that anchors, tests or labels it by those must not lose them. */
var mockyUlPass = function (p, onto) {
  for (var k in p) if ((k === 'id' || /^(data|aria)-/.test(k)) && !(k in onto)) onto[k] = p[k];
  return onto;
};
var mockyUlFont = function (el) { try { return parseFloat(getComputedStyle(el).fontSize) || 16; } catch (e) { return 16; } };
var mockyUlRadius = function (el) { try { return parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0; } catch (e) { return 0; } };
var mockyUlOpenState = function (p) {
  var ctl = typeof p.open === 'boolean';
  var own = React.useState(!!p.defaultOpen);
  var open = ctl ? p.open : own[0];
  var set = function (v) {
    if (!ctl) own[1](v);
    if (typeof p.onOpenChange === 'function') p.onOpenChange(v);
  };
  return [open, set];
};

/* ---------- AnimatedExpand ---------- */

var AnimatedExpand = function (props) {
  var p = props || {};
  var os = mockyUlOpenState(p), open = os[0], setOpen = os[1];
  var base = mockyUlIdOf(React.useId());
  var parts = React.useRef({}).current;
  var img = typeof p.image === 'string' && p.image ? p.image : null;
  var sheet = mockyUlUseSheet(open, function () {
    var o = sheet.origin, C = mockyUlRect(o), rc = mockyUlRadius(o);
    var pairs = [{ el: parts.pm, rect: C, mode: 'cover', radius: rc }];
    if (parts.ph && parts.ch && parts.ct && parts.pt) {
      /* Aligned on the TITLE, not on the block around it: the block's padding
         is in em and a titleClassName can size the title in px, and the eye
         follows the words. */
      var k = mockyUlFont(parts.ct) / mockyUlFont(parts.pt);
      var R = mockyUlRect(parts.ph), T = mockyUlRect(parts.pt), c = mockyUlRect(parts.ct);
      pairs.push({ el: parts.ph, mode: 'scale', scale: k, rect: { left: c.left - (T.left - R.left) * k, top: c.top - (T.top - R.top) * k, width: R.width * k, height: R.height * k } });
    }
    return { from: C, radius: rc, bounce: 0.14, ms: 700, closeMs: 470, pairs: pairs, fades: [parts.body, parts.close] };
  });
  sheet.requestClose = function () { setOpen(false); };
  var look = sheet.look || {};
  var cls = p.className || '';
  var sized = /(^|\\s)(?:[\\w-]+:)*(aspect-|h-|min-h-|size-)/.test(cls);
  var layout = mockyUlSheets.indexOf(p.layout) >= 0 ? p.layout : 'modal';
  var full = layout === 'full';
  var head = function (inPanel) {
    var ink = img ? '#fff' : (inPanel ? look.ownInk : undefined);
    return mockyUlE(inPanel ? 'div' : 'span', {
      ref: function (n) { parts[inPanel ? 'ph' : 'ch'] = n; },
      style: { position: inPanel ? 'absolute' : 'relative', left: 0, top: 0, right: 0, display: 'block', padding: '1.15em 1.3em', fontSize: inPanel ? '1.25rem' : '1rem', color: ink, textShadow: img ? '0 1px 14px rgba(0,0,0,.28)' : undefined, textAlign: 'left' }
    },
      p.eyebrow ? mockyUlE('span', { style: { display: 'block', fontSize: '.7em', fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', opacity: 0.88, marginBottom: '.4em' } }, p.eyebrow) : null,
      mockyUlE(inPanel ? 'h2' : 'span', { id: inPanel ? base + 'h' : undefined, ref: function (n) { parts[inPanel ? 'pt' : 'ct'] = n; }, className: p.titleClassName, 'data-ul-title': '' }, p.title),
      p.summary ? mockyUlE('span', { style: { display: 'block', marginTop: '.55em', fontSize: '.85em', lineHeight: 1.4, opacity: 0.88, maxWidth: '40ch' } }, p.summary) : null
    );
  };
  var media = function (inPanel) {
    /* Under a picture, a neutral dark: the title is set in white over it, and a
       picture that has not loaded (or a capture, whose policy refuses remote
       ones) must not leave white words on a white card. */
    var bg = img ? { backgroundColor: '#3f3f46' } : inPanel ? { backgroundColor: look.ownBg, backgroundImage: look.ownBgImage } : null;
    return mockyUlE('span', { ref: function (n) { parts[inPanel ? 'pm' : 'cm'] = n; }, 'aria-hidden': true, style: Object.assign({ position: 'absolute', inset: 0, display: 'block', overflow: 'hidden' }, bg) },
      img ? mockyUlE('img', { src: img, alt: '', draggable: false, style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block', maxWidth: 'none' } }) : null,
      img ? mockyUlE('span', { style: { position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,.5) 0%, rgba(0,0,0,.18) 36%, rgba(0,0,0,0) 62%)' } }) : null
    );
  };
  var card = mockyUlE('button', mockyUlPass(p, {
    type: 'button', ref: function (n) { sheet.origin = n; }, className: cls || undefined,
    'aria-haspopup': 'dialog', 'aria-expanded': open, 'data-ul-card': '', 'data-ul-focus': '',
    onClick: function () { setOpen(true); },
    /* Nothing inline but the default proportion and the hiding: every other
       default is in the pack's sheet, where the page's classes beat it. */
    style: Object.assign({}, sized ? null : { aspectRatio: '4 / 3' }, p.style, mockyUlHide(sheet.mounted))
  }), media(false), head(false));
  if (!sheet.mounted) return card;
  var C = null;
  try { if (sheet.origin) C = sheet.origin.getBoundingClientRect(); } catch (e) {}
  var ar = C && C.width && C.height ? C.width / C.height : 4 / 3;
  var headerStyle = img
    ? { position: 'relative', width: '100%', aspectRatio: String(ar), maxHeight: full ? '62vh' : '56vh', flex: 'none' }
    : { position: 'relative', width: '100%', height: C ? Math.round(C.height) : 220, flex: 'none' };
  var panelBg = mockyUlHasBg(p.panelClassName) ? null : { background: look.surface || '#fff' };
  var layer = mockyUlE(mockyUlLayer, {
    sheet: sheet, labelledBy: base + 'h', full: full, className: p.panelClassName,
    attrs: { 'data-ul-sheet': '' },
    dim: { background: 'rgba(0,0,0,.45)', WebkitBackdropFilter: 'blur(6px)', backdropFilter: 'blur(6px)' },
    style: Object.assign(full
      ? { width: '100%', height: '100%', borderRadius: 0 }
      : { width: 'min(46rem, 100%)', boxShadow: '0 40px 100px -24px rgba(0,0,0,.5)' }, panelBg),
    extra: mockyUlE('button', {
      type: 'button', 'data-ul-close': '', 'data-ul-focus': '', 'aria-label': p.closeLabel || mockyUlWords().close,
      ref: function (n) { parts.close = n; }, onClick: sheet.requestClose,
      style: { position: 'absolute', top: 14, right: 14, zIndex: 2, width: 36, height: 36, display: 'grid', placeItems: 'center', padding: 0, border: 0, borderRadius: 9999, background: 'rgba(0,0,0,.45)', color: '#fff', WebkitBackdropFilter: 'blur(10px)', backdropFilter: 'blur(10px)', cursor: 'pointer' }
    }, mockyUlX())
  },
    mockyUlE('div', { style: headerStyle }, media(true), head(true)),
    mockyUlE('div', { ref: function (n) { parts.body = n; }, className: p.bodyClassName, style: p.bodyClassName ? undefined : { padding: 'clamp(20px, 4vw, 36px)', lineHeight: 1.6 } }, p.children)
  );
  return mockyUlE(React.Fragment, null, card, layer);
};

/* ---------- AnimatedDialog ---------- */

var AnimatedDialog = function (props) {
  var p = props || {};
  var os = mockyUlOpenState(p), open = os[0], setOpen = os[1];
  var base = mockyUlIdOf(React.useId());
  var parts = React.useRef({}).current;
  var sheet = mockyUlUseSheet(open, function () {
    var o = sheet.origin;
    var bg = null;
    try { var b = mockyUlRgb(getComputedStyle(o).backgroundColor); if (b && b[3] > 0.5) bg = getComputedStyle(o).backgroundColor; } catch (e) {}
    return { from: mockyUlRect(o), radius: mockyUlRadius(o), bgFrom: bg, ghost: o, bounce: 0.1, ms: 560, closeMs: 400, fades: [parts.content] };
  });
  sheet.requestClose = function () { setOpen(false); };
  sheet.fieldFirst = true;
  var look = sheet.look || {};
  var filled = !!p.triggerClassName && mockyUlHasBg(p.triggerClassName);
  var trigger = mockyUlE('button', mockyUlPass(p, {
    type: 'button', ref: function (n) { sheet.origin = n; }, className: p.triggerClassName,
    'aria-haspopup': 'dialog', 'aria-expanded': open, 'data-ul-trigger': '', 'data-ul-focus': '',
    'data-ul-filled': filled ? '' : undefined,
    onClick: function () { setOpen(true); },
    style: Object.assign({ background: filled ? undefined : 'transparent' }, mockyUlHide(sheet.mounted))
  }), p.trigger != null ? p.trigger : p.title);
  if (!sheet.mounted) return trigger;
  var panelBg = mockyUlHasBg(p.className) ? null : { background: look.surface || '#fff' };
  var layer = mockyUlE(mockyUlLayer, {
    sheet: sheet, labelledBy: p.title ? base + 'h' : undefined, className: p.className,
    attrs: { 'data-ul-dialog': '', 'aria-label': p.title ? undefined : (typeof p.trigger === 'string' ? p.trigger : undefined) },
    dim: { background: 'rgba(0,0,0,.4)', WebkitBackdropFilter: 'blur(4px)', backdropFilter: 'blur(4px)' },
    style: Object.assign({ width: 'min(30rem, 100%)', boxShadow: '0 30px 80px -20px rgba(0,0,0,.45)' }, panelBg),
    /* A button inside the dialog marked data-close closes it: "Cancel", "Done",
       a form's submit — without the page holding the open state itself. */
    onPanelClick: function (e) { var t = e.target; if (t && t.closest && t.closest('[data-close]')) setOpen(false); }
  },
    mockyUlE('div', { ref: function (n) { parts.content = n; }, style: { padding: 'clamp(20px, 4vw, 28px)' } },
      mockyUlE('div', { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 } },
        p.title ? mockyUlE('h2', { id: base + 'h', style: { margin: 0, fontSize: '1.2rem', fontWeight: 650, lineHeight: 1.25 } }, p.title) : mockyUlE('span'),
        mockyUlE('button', {
          type: 'button', 'data-ul-close': '', 'data-ul-focus': '', 'aria-label': p.closeLabel || mockyUlWords().close, onClick: sheet.requestClose,
          style: { flex: 'none', width: 32, height: 32, margin: '-4px -6px 0 0', display: 'grid', placeItems: 'center', padding: 0, border: 0, borderRadius: 9999, background: 'rgba(127,127,127,.14)', color: 'inherit', cursor: 'pointer' }
        }, mockyUlX())),
      p.description ? mockyUlE('p', { style: { margin: '.5rem 0 0', opacity: 0.72, lineHeight: 1.5 } }, p.description) : null,
      p.children != null ? mockyUlE('div', { style: { marginTop: 18 } }, p.children) : null)
  );
  return mockyUlE(React.Fragment, null, trigger, layer);
};

/* ---------- AnimatedFolder ---------- */

var mockyUlIcon = 60;
/* One app icon, always drawn at its OPEN size and scaled down for the tile:
   an icon given as <Icon.Mail className="w-7 h-7"/> keeps its proportions in a
   16 px mini cell instead of spilling out of it. */
var mockyUlApp = function (it, px, ref) {
  var bg = it && it.color ? it.color : 'rgba(127,127,127,.24)';
  var icon = it ? (it.image ? mockyUlE('img', { src: it.image, alt: '', draggable: false, style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' } }) : it.icon) : null;
  var face = mockyUlE('span', { ref: ref, 'aria-hidden': true, style: {
    position: 'absolute', left: 0, top: 0, width: mockyUlIcon, height: mockyUlIcon, transformOrigin: '0 0',
    transform: px === mockyUlIcon ? undefined : 'scale(' + (px / mockyUlIcon).toFixed(4) + ')',
    display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: Math.round(mockyUlIcon * 0.24),
    background: bg, color: it && it.color ? '#fff' : 'inherit', fontSize: Math.round(mockyUlIcon * 0.5), lineHeight: 1,
    boxShadow: '0 1px 2px rgba(0,0,0,.12)'
  } }, icon);
  return mockyUlE('span', { style: { position: 'relative', display: 'block', width: px, height: px, flex: 'none' } }, face);
};
var AnimatedFolder = function (props) {
  var p = props || {};
  var items = (Array.isArray(p.items) ? p.items : []).filter(function (x) { return x && typeof x === 'object'; });
  var n = items.length;
  var os = mockyUlOpenState(p), open = os[0], setOpen = os[1];
  var base = mockyUlIdOf(React.useId());
  var parts = React.useRef({ tile: [], pan: [], labels: [] }).current;
  var size = Math.round(mockyUlNum(p.size, 56, 180, 96));
  var pad = Math.round(size * 0.12), gap = Math.round(size * 0.08);
  var cell = (size - pad * 2 - gap) / 2;
  var big = n <= 4 ? n : 3;
  var mgap = Math.max(2, Math.round(gap * 0.6)), mini = (cell - mgap) / 2;
  var sheet = mockyUlUseSheet(open, function () {
    var o = sheet.origin, C = mockyUlRect(o);
    var pairs = [];
    for (var i = 0; i < n; i++) {
      var el = parts.pan[i];
      if (!el) continue;
      var t = parts.tile[i];
      /* Past the seventh, an icon has no mini to come from: it rises out of the
         middle of the tile, small, and fades in on the way. */
      if (t) pairs.push({ el: el, rect: mockyUlRect(t), mode: 'scale' });
      else pairs.push({ el: el, rect: { left: C.left + C.width / 2 - mini / 2, top: C.top + C.height / 2 - mini / 2, width: mini, height: mini }, mode: 'scale', fade: true });
    }
    var bg = null;
    try { bg = getComputedStyle(o).backgroundColor; } catch (e) {}
    return { from: C, radius: mockyUlRadius(o), bgFrom: bg, bounce: 0.16, ms: 720, closeMs: 460, pairs: pairs, fades: parts.labels.concat([parts.title]) };
  });
  sheet.requestClose = function () { setOpen(false); };
  var look = sheet.look || {};
  var tileCls = p.tileClassName || '';
  var cellOf = function (i, px) {
    return mockyUlApp(items[i], px, function (el) { parts.tile[i] = el; });
  };
  var cells = [];
  for (var i = 0; i < Math.min(n, big); i++) cells.push(mockyUlE('span', { key: i, style: { display: 'block' } }, cellOf(i, cell)));
  if (n > 4) {
    var minis = [];
    for (var j = 3; j < Math.min(n, 7); j++) minis.push(mockyUlE('span', { key: j, style: { display: 'block' } }, cellOf(j, mini)));
    cells.push(mockyUlE('span', { key: 'm', style: { display: 'grid', gridTemplateColumns: mini + 'px ' + mini + 'px', gap: mgap, alignContent: 'start' } }, minis));
  }
  for (var x = n; x < 7; x++) parts.tile[x] = null;
  var words = mockyUlWords();
  var tile = mockyUlE('button', {
    type: 'button', ref: function (el) { sheet.origin = el; }, className: tileCls || undefined, 'data-ul-focus': '', 'data-ul-tile': '',
    'aria-haspopup': 'dialog', 'aria-expanded': open, 'aria-label': mockyUlSay(words.folder, { name: p.name || '', n: n }),
    onClick: function () { setOpen(true); },
    style: Object.assign({
      display: 'grid', gridTemplateColumns: cell + 'px ' + cell + 'px', gridAutoRows: cell + 'px', gap: gap, padding: pad,
      width: size, height: size, boxSizing: 'border-box', border: 0, margin: 0, borderRadius: Math.round(size * 0.24), cursor: 'pointer',
      font: 'inherit', color: 'inherit', alignContent: 'start', WebkitTapHighlightColor: 'transparent'
    }, mockyUlHasBg(tileCls) ? null : { background: 'rgba(127,127,127,.2)', WebkitBackdropFilter: 'blur(12px)', backdropFilter: 'blur(12px)' }, mockyUlHide(sheet.mounted))
  }, cells);
  var wrap = mockyUlE('div', { id: p.id, className: p.className, style: Object.assign({ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 8 }, p.style) },
    tile,
    p.name ? mockyUlE('span', { 'aria-hidden': true, style: { fontSize: 13, lineHeight: 1.2, maxWidth: size * 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'center' } }, p.name) : null);
  if (!sheet.mounted) return wrap;
  var vw = 1024;
  try { vw = window.innerWidth || vw; } catch (e) {}
  var colW = vw < 420 ? 76 : 88;
  var cols = Math.max(2, Math.min(Math.round(mockyUlNum(p.columns, 2, 6, Math.min(4, Math.max(n, 1)))), Math.floor((vw - 72) / colW)));
  var dark = !!look.dark;
  parts.labels = [];
  var grid = items.map(function (it, k) {
    var Tag = it.href ? 'a' : 'button';
    return mockyUlE(Tag, {
      key: k, href: it.href || undefined, type: it.href ? undefined : 'button', 'data-ul-focus': '', 'data-ul-app': '', 'data-ul-autofocus': k === 0 ? '' : undefined,
      onClick: function (e) { if (typeof it.onClick === 'function') it.onClick(it, e); },
      style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, width: colW, padding: '6px 0', margin: 0, border: 0, background: 'transparent', color: 'inherit', font: 'inherit', textDecoration: 'none', cursor: 'pointer', borderRadius: 16 }
    },
      mockyUlApp(it, mockyUlIcon, function (el) { parts.pan[k] = el; }),
      mockyUlE('span', { ref: function (el) { if (el) parts.labels.push(el); }, style: { fontSize: 12.5, lineHeight: 1.25, maxWidth: colW - 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, it.label));
  });
  var layer = mockyUlE(mockyUlLayer, {
    sheet: sheet, labelledBy: base + 'h', className: p.panelClassName, attrs: { 'data-ul-folder': '' },
    dim: { background: dark ? 'rgba(0,0,0,.4)' : 'rgba(255,255,255,.4)', WebkitBackdropFilter: 'blur(18px) saturate(1.2)', backdropFilter: 'blur(18px) saturate(1.2)' },
    style: Object.assign({ maxWidth: '100%', borderRadius: 36, boxShadow: '0 30px 80px -24px rgba(0,0,0,.35)', border: '1px solid ' + (dark ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.55)') },
      mockyUlHasBg(p.panelClassName) ? null : { background: dark ? 'rgba(38,38,42,.72)' : 'rgba(255,255,255,.66)', WebkitBackdropFilter: 'blur(28px) saturate(1.6)', backdropFilter: 'blur(28px) saturate(1.6)' }),
    extra: mockyUlE('button', { type: 'button', 'data-ul-srclose': '', 'data-ul-close': '', onClick: sheet.requestClose, style: { position: 'absolute', top: 10, right: 10, padding: '4px 10px', borderRadius: 9999, border: 0, background: 'rgba(127,127,127,.2)', color: 'inherit', font: 'inherit', fontSize: 13 } }, p.closeLabel || words.close)
  },
    mockyUlE('div', { style: { padding: '22px 24px 24px' } },
      mockyUlE('h2', { id: base + 'h', ref: function (el) { parts.title = el; }, style: { margin: '0 0 18px', textAlign: 'center', fontSize: '1.25rem', fontWeight: 600, lineHeight: 1.2 } }, p.name),
      mockyUlE('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(' + cols + ', ' + colW + 'px)', gap: '14px 6px', justifyContent: 'center' } }, grid))
  );
  return mockyUlE(React.Fragment, null, wrap, layer);
};

/* ---------- a list whose items move: re-flow, enter, leave, reorder ---------- */

var mockyUlMeasure = function (s) {
  var out = { box: null, rects: {} };
  if (!s.el) return out;
  var b = s.el.getBoundingClientRect();
  out.box = { left: b.left + s.el.clientLeft - s.el.scrollLeft, top: b.top + s.el.clientTop - s.el.scrollTop };
  out.h = b.height;
  for (var k in s.nodes) {
    var n = s.nodes[k];
    if (n && n.isConnected) out.rects[k] = mockyUlRect(n);
  }
  return out;
};
var mockyUlAnnounce = function (s, text) {
  var el = s.p && s.p.live && s.p.live.current;
  if (!el) return;
  el.textContent = '';
  setTimeout(function () { el.textContent = text; }, 30);
};
var mockyUlLabelOf = function (el) {
  var t = (el && (el.getAttribute('aria-label') || el.textContent) || '').replace(/\\s+/g, ' ').trim();
  return t.length > 60 ? t.slice(0, 57) + '…' : (t || '•');
};

/* Every box that scrolls the list along the axis, innermost first: the list
   itself (a max-h-96 overflow-y-auto column), a kanban column around it, a
   panel around that. A drag measured against the window alone could not reach
   the items below a column's fold — the column never scrolled. */
var mockyUlScrollers = function (el, x) {
  var out = [];
  try {
    for (var n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      var ov = x ? getComputedStyle(n).overflowX : getComputedStyle(n).overflowY;
      if (ov === 'auto' || ov === 'scroll' || ov === 'overlay') out.push(n);
    }
  } catch (e) {}
  return out;
};
/* How far the page AND every box around the list have scrolled: the drag's
   arithmetic lives in that frame, so an item keeps following the pointer while
   the column under it moves. */
var mockyUlScrolled = function (chain) {
  var x = window.scrollX || 0, y = window.scrollY || 0;
  for (var i = 0; i < chain.length; i++) { x += chain[i].scrollLeft; y += chain[i].scrollTop; }
  return [x, y];
};
/* How far each of those boxes, then the window, could scroll when the drag
   began. Read ONCE: the dragged item's transform is scrollable overflow, so a
   box measured mid-drag grows by however far the item was carried — held at the
   bottom of a column, the column scrolled into its own growth, 1,400 px past its
   last item, the item still under the pointer and the list gone off the top. */
var mockyUlScrollEnds = function (chain, axisY) {
  var out = chain.map(function (sc) { return Math.max(0, axisY ? sc.scrollHeight - sc.clientHeight : sc.scrollWidth - sc.clientWidth); });
  var de = document.documentElement;
  out.push(Math.max(0, axisY ? de.scrollHeight - (window.innerHeight || 0) : de.scrollWidth - (window.innerWidth || 0)));
  return out;
};
/* Where holding the pointer near an edge scrolls, and by how much this frame:
   the innermost box that can still move that way and whose visible edge the
   pointer is near, else the window. Speed grows toward the edge and is capped,
   or a pointer dragged far past the edge flung the column to its end; and it
   stops at the end the box had when the drag began. */
var mockyUlEdgeScroll = function (chain, axisY, at, ends) {
  var vw = window.innerWidth || 0, vh = window.innerHeight || 0;
  var pick = function (lo, hi, pos, max) {
    var edge = Math.max(16, Math.min(56, (hi - lo) / 4)), v = 0;
    if (at < lo + edge && pos > 0) v = -(lo + edge - at) / 3;
    else if (at > hi - edge && pos < max - 0.5) v = (at - (hi - edge)) / 3;
    v = Math.max(-28, Math.min(28, v));
    return Math.max(-pos, Math.min(max - pos, v));
  };
  for (var i = 0; i < chain.length; i++) {
    var sc = chain[i], r = sc.getBoundingClientRect(), max = ends[i];
    if (!(max > 1)) continue;
    var lo = axisY ? r.top + sc.clientTop : r.left + sc.clientLeft;
    var len = axisY ? sc.clientHeight : sc.clientWidth;
    var v = pick(Math.max(lo, 0), Math.min(lo + len, axisY ? vh : vw), axisY ? sc.scrollTop : sc.scrollLeft, max);
    if (v) return { el: sc, v: v };
  }
  var w = pick(0, axisY ? vh : vw, axisY ? window.scrollY || 0 : window.scrollX || 0, ends[chain.length] || 0);
  return w ? { el: null, v: w } : null;
};

var mockyUlDragBegin = function (s, d) {
  d.live = true;
  var keys = s.p.entries.map(function (e) { return e.key; });
  keys.forEach(function (k) { var n = s.nodes[k]; if (n) { mockyUlStop(n); if (n.firstElementChild) mockyUlStop(n.firstElementChild); } });
  var o = mockyUlScrolled(d.chain), sx = o[0], sy = o[1];
  d.keys = keys;
  d.from = keys.indexOf(d.key);
  d.to = d.from;
  d.slots = keys.map(function (k) { var r = s.nodes[k].getBoundingClientRect(); return { left: r.left + sx, top: r.top + sy, width: r.width, height: r.height }; });
  d.may = mockyUlMay();
  var el = d.el, es = el.style;
  d.was = { z: es.zIndex, pos: es.position, shadow: es.boxShadow, tr: es.transition, wc: es.willChange };
  if (getComputedStyle(el).position === 'static') es.position = 'relative';
  es.zIndex = '20';
  es.transition = d.may ? 'box-shadow .25s ease' : 'none';
  es.boxShadow = '0 22px 44px -14px rgba(0,0,0,.38), 0 6px 14px -6px rgba(0,0,0,.2)';
  es.willChange = 'transform';
  el.setAttribute('data-ul-sort', 'dragging');
  keys.forEach(function (k) {
    if (k === d.key) return;
    var o = s.nodes[k].style;
    o.transition = d.may ? 'transform .34s cubic-bezier(.2,.9,.25,1)' : 'none';
    o.willChange = 'transform';
  });
  try {
    d.select = document.body.style.userSelect;
    document.body.style.userSelect = 'none';
    document.body.style.webkitUserSelect = 'none';
    var sel = window.getSelection && window.getSelection();
    if (sel) sel.removeAllRanges();
  } catch (e) {}
};
var mockyUlDragMove = function (s, d) {
  var o = mockyUlScrolled(d.chain);
  var lay = s.p.layout;
  var dx = d.lastX + o[0] - (d.x0 + d.o0[0]), dy = d.lastY + o[1] - (d.y0 + d.o0[1]);
  if (lay === 'list') dx = 0;
  else if (lay === 'row') dy = 0;
  var me = d.slots[d.from];
  var to = mockyUlTarget(lay, d.slots, d.from, me.left + me.width / 2 + dx, me.top + me.height / 2 + dy);
  d.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)' + (d.may ? ' scale(1.025)' : '');
  if (to !== d.to) {
    d.to = to;
    var sh = mockyUlShifts(lay, d.slots, d.from, to);
    d.keys.forEach(function (k, i) {
      if (i === d.from) return;
      var n = s.nodes[k];
      if (n) n.style.transform = sh[i][0] || sh[i][1] ? 'translate(' + sh[i][0] + 'px,' + sh[i][1] + 'px)' : '';
    });
  }
  /* A long list: holding the item near an edge scrolls whatever holds it — its
     column, then the page — and the same arithmetic runs again because the
     list moved under the pointer. */
  if (!d.auto) {
    var axisY = lay !== 'row';
    var go = mockyUlEdgeScroll(d.chain, axisY, axisY ? d.lastY : d.lastX, d.ends);
    if (go) d.auto = requestAnimationFrame(function () {
      d.auto = 0;
      if (!d.live) return;
      var before = mockyUlScrolled(d.chain).join(',');
      if (go.el) { if (axisY) go.el.scrollTop += go.v; else go.el.scrollLeft += go.v; }
      else window.scrollBy(axisY ? 0 : go.v, axisY ? go.v : 0);
      if (mockyUlScrolled(d.chain).join(',') !== before) mockyUlDragMove(s, d);
    });
  }
};
var mockyUlDragEnd = function (s, d, cancel) {
  if (d.auto) cancelAnimationFrame(d.auto);
  d.live = false;
  var keys = d.keys, to = cancel ? d.from : d.to;
  /* Measured as SEEN, transforms included, so the drop starts where the eye is. */
  var snap = mockyUlMeasure(s);
  keys.forEach(function (k) {
    var n = s.nodes[k];
    if (!n || n === d.el) return;
    n.style.transform = ''; n.style.transition = ''; n.style.willChange = '';
  });
  var el = d.el, es = el.style, w = d.was;
  es.transform = '';
  es.willChange = w.wc;
  es.transition = 'box-shadow .35s ease';
  es.boxShadow = w.shadow;
  el.removeAttribute('data-ul-sort');
  setTimeout(function () { es.zIndex = w.z; es.position = w.pos; es.transition = w.tr; }, 700);
  try { document.body.style.userSelect = d.select || ''; document.body.style.webkitUserSelect = ''; } catch (e) {}
  s.drag = null;
  s.suppress = true;
  setTimeout(function () { s.suppress = false; }, 0);
  if (to !== d.from) {
    s.snap = snap;
    s.lifted = d.key;
    var next = mockyUlMove(keys, d.from, to);
    s.p.onOrder(next);
    mockyUlAnnounce(s, mockyUlSay(s.p.words.dropped, { item: mockyUlLabelOf(el), i: to + 1, n: keys.length }));
    return;
  }
  /* Nothing changed for React to re-render: the items fly home by hand. */
  if (!mockyUlMay()) return;
  keys.forEach(function (k) {
    var n = s.nodes[k];
    if (n && snap.rects[k]) mockyUlFlip(n, snap.rects[k], mockyUlRect(n), { bounce: 0.18, duration: 560 });
  });
};
/* Whether a press inside an item belongs to a control in it rather than to the
   drag. A field always keeps it. A link or a button keeps it when it is a part
   of the item — a "remove" cross, a "more" link — and not when it IS the item:
   a list of links ({(t) => <a className="block …">}) had every press land on an
   excluded element and could not be dragged at all. Such an item still follows
   its link on a plain click; a drag needs six pixels, and the click that ends a
   drag is swallowed. */
var mockyUlKeepsPress = function (el, t) {
  if (!t || !t.closest) return false;
  if (t.closest('input,textarea,select,[contenteditable],[data-reorder-ignore]')) return true;
  var c = t.closest('button,a,[role=button]');
  if (!c || c === el || !el.contains(c)) return false;
  try {
    var a = c.getBoundingClientRect(), b = el.getBoundingClientRect();
    return a.width * a.height < 0.6 * b.width * b.height;
  } catch (e) { return true; }
};
/* A picture or a link inside an item is natively draggable: Chrome starts its
   own drag about six pixels into the move and cancels the pointer, which ended
   the gesture before the item lifted — a photo grid could not be reordered with
   a mouse at all. The item refuses that drag; the visitor's is the only one. */
var mockyUlNoNativeDrag = function (e) { e.preventDefault(); };
var mockyUlSorter = function (s) {
  return {
    down: function (e) {
      var p = s.p;
      if (!p.sortable || s.drag || s.kbd) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var el = e.currentTarget, t = e.target;
      var handle = el.querySelector('[data-reorder-handle]');
      if (handle ? !handle.contains(t) : mockyUlKeepsPress(el, t)) return;
      var d = { key: el.getAttribute('data-ul-item'), el: el, id: e.pointerId, x0: e.clientX, y0: e.clientY, lastX: e.clientX, lastY: e.clientY, live: false, auto: 0 };
      d.chain = mockyUlScrollers(s.el, p.layout === 'row');
      d.o0 = mockyUlScrolled(d.chain);
      d.ends = mockyUlScrollEnds(d.chain, p.layout !== 'row');
      s.drag = d;
      var move = function (ev) {
        if (ev.pointerId !== d.id) return;
        d.lastX = ev.clientX; d.lastY = ev.clientY;
        if (!d.live) {
          if (Math.abs(ev.clientX - d.x0) + Math.abs(ev.clientY - d.y0) < 6) return;
          mockyUlDragBegin(s, d);
        }
        mockyUlDragMove(s, d);
      };
      var up = function (ev) {
        if (ev.pointerId !== d.id) return;
        off();
        if (d.live) mockyUlDragEnd(s, d, ev.type === 'pointercancel');
        else s.drag = null;
      };
      var esc = function (ev) { if (ev.key === 'Escape' && d.live) { ev.preventDefault(); off(); mockyUlDragEnd(s, d, true); } };
      var off = function () {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        window.removeEventListener('keydown', esc, true);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
      window.addEventListener('keydown', esc, true);
      s.offDrag = off;
    },
    click: function (e) { if (s.suppress) { s.suppress = false; e.stopPropagation(); e.preventDefault(); } },
    key: function (e) {
      var p = s.p, el = e.currentTarget;
      if (!p.sortable || e.target !== el || s.drag) return;
      var key = el.getAttribute('data-ul-item');
      var keys = p.entries.map(function (x) { return x.key; }), i = keys.indexOf(key), n = keys.length, w = p.words;
      var k = e.key;
      if (k === ' ' || k === 'Enter') {
        e.preventDefault();
        if (s.kbd && s.kbd.key === key) {
          s.kbd = null;
          mockyUlAnnounce(s, mockyUlSay(w.dropped, { item: mockyUlLabelOf(el), i: i + 1, n: n }));
        } else {
          s.kbd = { key: key, origin: keys.slice() };
          mockyUlAnnounce(s, mockyUlSay(w.picked, { item: mockyUlLabelOf(el), i: i + 1, n: n }));
        }
        s.tick();
        return;
      }
      if (!s.kbd || s.kbd.key !== key) return;
      if (k === 'Escape') {
        e.preventDefault();
        var o = s.kbd.origin;
        s.kbd = null;
        mockyUlAnnounce(s, mockyUlSay(w.cancel, { item: mockyUlLabelOf(el), i: o.indexOf(key) + 1 }));
        if (o.join('\\u0001') !== keys.join('\\u0001')) { s.snap = mockyUlMeasure(s); s.focusKey = key; s.moving = true; p.onOrder(o); }
        else s.tick();
        return;
      }
      var step = 0, lay = p.layout;
      if (lay === 'grid') {
        var cols = mockyUlCols(keys.map(function (kk) { return s.nodes[kk] ? mockyUlRect(s.nodes[kk]) : { top: 0 }; }));
        step = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : k === 'ArrowUp' ? -cols : k === 'ArrowDown' ? cols : 0;
      } else if (lay === 'row') step = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0;
      else step = k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0;
      if (!step) return;
      e.preventDefault();
      var j = Math.max(0, Math.min(n - 1, i + step));
      if (j === i) return;
      s.snap = mockyUlMeasure(s);
      s.focusKey = key;
      s.moving = true;
      p.onOrder(mockyUlMove(keys, i, j));
      mockyUlAnnounce(s, mockyUlSay(w.moved, { item: mockyUlLabelOf(el), i: j + 1, n: n }));
    },
    blur: function (e) {
      var key = e.currentTarget.getAttribute('data-ul-item');
      /* React moving the node to its new place blurs it for an instant; that is
         not the visitor leaving, so a pick survives its own move. */
      if (s.moving || !s.kbd || s.kbd.key !== key) return;
      s.kbd = null;
      s.tick();
    }
  };
};

var mockyUlOffsets = function (el) { return [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]; };
var mockyUlSame = function (a, b) {
  for (var i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 0.5) return false;
  return true;
};
/* The container's own height travels too: the tiles glide but the page below
   jumped a whole row the moment a filter emptied it. Height and not a
   transform, because the CONTENT BELOW has to move, and only layout moves it.
   Its tracks are packed at the start meanwhile, or a grid's rows would stretch
   to the travelling height and every tile would jump; and it is lifted over what
   follows it, which otherwise slid OVER the tiles still arriving or leaving.
   Shrinking, it waits for the leavers to be mostly gone. */
var mockyUlGrow = function (box, h0, h1) {
  if (h0 == null || Math.abs(h1 - h0) <= 1) return null;
  var hc = mockyUlSpring(0);
  return mockyUlPlay(box, mockyUlFrames(24, hc, function (e) { return { height: mockyUlLerp(h0, h1, e).toFixed(2) + 'px', alignContent: 'start', zIndex: 1 }; }), { duration: 620, delay: h1 < h0 ? 110 : 0, easing: 'linear', fill: 'backwards' });
};
var mockyUlReaim = function (s, aim) {
  var box = s.el;
  if (!box || !box.isConnected) return;
  var b = aim.box ? mockyUlRect(box) : null;
  var shifted = !!b && Math.abs(b.left - aim.box.left) + Math.abs(b.top - aim.box.top) > 0.5;
  var any = false;
  aim.items.forEach(function (it) {
    var el = it.el;
    if (!el.isConnected || (!shifted && mockyUlSame(mockyUlOffsets(el), it.at))) return;
    /* No move at all is the case that matters most: measured before the CSS, a
       card about to be featured had not grown yet, so it got no FLIP. */
    var run = mockyUlRuns && mockyUlRuns.get(el);
    var t = run ? run.currentTime || 0 : 0;
    mockyUlStop(el);
    if (el.firstElementChild) mockyUlStop(el.firstElementChild);
    var a = mockyUlFlip(el, it.F, mockyUlRect(el), it.o);
    var kid = el.firstElementChild && mockyUlRuns && mockyUlRuns.get(el.firstElementChild);
    try { if (a) a.currentTime = t; if (kid) kid.currentTime = t; } catch (e) {}
    any = true;
  });
  if (!any) return;
  var grow = mockyUlRuns && mockyUlRuns.get(box), tg = grow ? grow.currentTime || 0 : null;
  mockyUlStop(box);
  var g = mockyUlGrow(box, aim.h0, box.getBoundingClientRect().height);
  try { if (g && tg != null) g.currentTime = tg; } catch (e) {}
};

var mockyUlFlow = function (p) {
  var st = React.useRef(null);
  if (!st.current) st.current = { sig: null, entries: [], nodes: {}, refs: {}, snap: null, gone: [], drag: null, kbd: null, focusKey: null, el: null, moving: false, lifted: null };
  var s = st.current;
  var tick = React.useReducer(function (x) { return x + 1; }, 0)[1];
  s.tick = tick;
  s.p = p;
  if (!s.h) s.h = mockyUlSorter(s);
  var keys = p.entries.map(function (e) { return e.key; });
  /* The classes are watched with the keys: featuring a card (col-span-2 in
     itemClassName) keeps every key where it was and still moves every tile after
     it — on keys alone, those tiles jumped to their new cells. */
  var sig = keys.join('\\u0001') + '\\u0002' + p.entries.map(function (e) { return e.cls || ''; }).join('\\u0001');
  /* The order or the membership changed: this render is the last moment the
     DOM shows the OLD layout, so it is measured now (unless a drag or a key
     already measured it, as the eye saw it). Items that left stay, out of the
     flow at the place they were, for the length of their exit. */
  if (sig !== s.sig) {
    var may = s.sig !== null && mockyUlMay();
    if (may && !s.snap) s.snap = mockyUlMeasure(s);
    if (may && s.snap && s.snap.box) {
      var now = {};
      keys.forEach(function (k) { now[k] = 1; });
      s.gone = s.gone.filter(function (g) { return !now[g.key]; });
      var goneKeys = {};
      s.gone.forEach(function (g) { goneKeys[g.key] = 1; });
      var box = s.snap.box;
      s.entries.forEach(function (e) {
        var r = s.snap.rects[e.key];
        if (now[e.key] || goneKeys[e.key] || !r) return;
        s.gone.push({ key: e.key, entry: e, fresh: true, rect: { left: r.left - box.left, top: r.top - box.top, width: r.width, height: r.height } });
      });
    } else s.gone = [];
    s.sig = sig;
  }
  s.entries = p.entries;

  mockyUlLayoutEffect(function () {
    var snap = s.snap;
    s.snap = null;
    var lifted = s.lifted;
    s.lifted = null;
    if (s.focusKey) {
      var fe = s.nodes[s.focusKey];
      s.focusKey = null;
      if (fe && document.activeElement !== fe) { try { fe.focus({ preventScroll: true }); } catch (e) {} }
    }
    s.moving = false;
    if (!snap) return;
    if (!mockyUlMay()) { if (s.gone.length) { s.gone = []; tick(); } return; }
    var here = [], box = s.el;
    /* A height still travelling from the last change is stopped BEFORE anything
       is measured, or the new end would be read off the old motion. */
    if (box) mockyUlStop(box);
    keys.forEach(function (k) {
      var el = s.nodes[k];
      if (!el) return;
      mockyUlStop(el);
      if (el.firstElementChild) mockyUlStop(el.firstElementChild);
    });
    keys.forEach(function (k) { var el = s.nodes[k]; if (el) here.push([k, el, mockyUlRect(el)]); });
    var h1 = box ? box.getBoundingClientRect().height : 0;
    if (box && box.animate) mockyUlGrow(box, snap.h, h1);
    var aim = { box: box ? mockyUlRect(box) : null, h0: snap.h, items: [] };
    here.forEach(function (h) {
      var F = snap.rects[h[0]], el = h[1];
      if (F) {
        var o = { bounce: h[0] === lifted ? 0.22 : 0.16, duration: 620, correct: h[0] !== lifted };
        mockyUlFlip(el, F, h[2], o);
        aim.items.push({ el: el, F: F, o: o, at: mockyUlOffsets(el) });
      }
      else mockyUlPlay(el, [{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 90, easing: 'cubic-bezier(0.34, 1.3, 0.64, 1)', fill: 'backwards' });
    });
    s.aim = aim;
    /* The end of every move was read in this effect, before Tailwind's runtime
       has written the CSS of a class the change brought (a col-span-2 on the
       card being featured, a new tag's colours on a card added): read again on
       the next frame, before it paints, and a move whose end has shifted is
       rebuilt toward the real place at the time it had reached. Offsets, not
       rects: they ignore the transforms the moves are applying. */
    requestAnimationFrame(function () { if (s.aim === aim) { s.aim = null; mockyUlReaim(s, aim); } });
    s.gone.forEach(function (g) {
      if (!g.fresh) return;
      g.fresh = false;
      var el = s.nodes[g.key];
      var drop = function () { var i = s.gone.indexOf(g); if (i >= 0) { s.gone.splice(i, 1); tick(); } };
      if (!el || !el.animate) { drop(); return; }
      mockyUlStop(el);
      var a = mockyUlPlay(el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.82)' }], { duration: 240, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
      a.finished.then(drop, function () {});
      setTimeout(drop, 900);
    });
  });
  /* Unmounted mid-drag (a tab switched, a filter emptied the list): the
     listeners go, AND the page gets its text selection back — it was left
     unselectable for the rest of its life. */
  React.useEffect(function () {
    return function () {
      if (s.offDrag) s.offDrag();
      var d = s.drag;
      s.drag = null;
      if (d && d.live) {
        d.live = false;
        if (d.auto) cancelAnimationFrame(d.auto);
        try { document.body.style.userSelect = d.select || ''; document.body.style.webkitUserSelect = ''; } catch (e) {}
      }
    };
  }, []);

  var item = function (e, g) {
    var ref = s.refs[e.key] || (s.refs[e.key] = function (n) {
      if (n) s.nodes[e.key] = n;
      else if (s.nodes[e.key] && !s.nodes[e.key].isConnected) delete s.nodes[e.key];
    });
    var a = { key: e.key, ref: ref, className: e.cls || undefined, 'data-ul-item': e.key };
    if (!e.cls && p.plain && !e.styled) a['data-ul-plain'] = '';
    if (g) {
      a.style = { position: 'absolute', left: g.rect.left, top: g.rect.top, width: g.rect.width, height: g.rect.height, margin: 0, boxSizing: 'border-box', pointerEvents: 'none', zIndex: -1 };
      a['aria-hidden'] = true;
    } else if (p.sortable) {
      a.tabIndex = 0;
      a.role = p.itemRole;
      a['aria-describedby'] = p.hintId;
      a['data-ul-focus'] = '';
      a['data-ul-sortitem'] = '';
      if (s.kbd && s.kbd.key === e.key) a['data-ul-sort'] = 'picked';
      a.onPointerDown = s.h.down;
      a.onDragStart = mockyUlNoNativeDrag;
      a.onClickCapture = s.h.click;
      a.onKeyDown = s.h.key;
      a.onBlur = s.h.blur;
    } else if (p.itemRole) a.role = p.itemRole;
    return mockyUlE(p.itemTag || 'div', a, e.node);
  };
  var cls = p.className || '';
  var placed = /(^|\\s)(?:[\\w-]+:)*(absolute|fixed|sticky|relative)(\\s|$)/.test(cls);
  return mockyUlE(p.tag || 'div', Object.assign({
    ref: function (n) { s.el = n; }, className: cls || undefined,
    style: Object.assign(placed ? { isolation: 'isolate' } : { position: 'relative', isolation: 'isolate' }, p.style)
  }, p.listProps), p.entries.map(function (e) { return item(e, null); }).concat(s.gone.map(function (g) { return item(g.entry, g); })));
};

/* ---------- AnimatedLayoutGrid ---------- */

var AnimatedLayoutGrid = function (props) {
  var p = props || {};
  var icls = function (it, i) { return typeof p.itemClassName === 'function' ? p.itemClassName(it, i) : p.itemClassName; };
  /* Called on every render, whichever form the children take: a hook. */
  var memo = React.useRef(null);
  if (!memo.current) memo.current = {};
  var entries;
  if (typeof p.children === 'function') {
    var items = Array.isArray(p.items) ? p.items : [];
    entries = mockyUlKeyed(items, p.itemKey, memo.current).map(function (k, i) { return { key: k.key, node: p.children(k.item, i), cls: icls(k.item, i) }; });
  } else {
    /* The form a model writes without thinking: the mapped list, each child
       keyed. The child's own key is the item's identity. */
    entries = React.Children.toArray(p.children).filter(React.isValidElement).map(function (c, i) { return { key: String(c.key != null ? c.key : i), node: c, cls: icls(null, i) }; });
  }
  var tag = p.as === 'ul' || p.as === 'ol' ? p.as : 'div';
  return mockyUlE(mockyUlFlow, {
    entries: entries, className: p.className, style: p.style, tag: tag, itemTag: tag === 'div' ? 'div' : 'li',
    listProps: { 'data-ul-grid': '', 'aria-label': p.label || undefined, 'aria-live': p.announce ? 'polite' : undefined }
  });
};

/* ---------- AnimatedReorder ---------- */

/* A child the page already drew as a card (its own fill, border, shadow, corners
   or padding): the neutral box around it would draw a second card outside the
   first. */
var mockyUlStyled = function (node) {
  var c = node && React.isValidElement(node) && node.props ? node.props.className : null;
  return typeof c === 'string' && /(^|\\s)(?:[\\w-]+:)*!?(?:bg-|border(?:-|\\s|$)|shadow|rounded|ring(?:-|\\s|$)|p[xytblr]?-)/.test(c);
};

var AnimatedReorder = function (props) {
  var p = props || {};
  var items = Array.isArray(p.items) ? p.items : mockyUlNone;
  var layout = mockyUlLayouts.indexOf(p.layout) >= 0 ? p.layout : 'list';
  var base = mockyUlIdOf(React.useId());
  var live = React.useRef(null);
  var rs = React.useRef(null);
  if (!rs.current) rs.current = { prop: null, sig: null, keys: [], by: Object.create(null), memo: {} };
  var r = rs.current;
  var tick = React.useReducer(function (x) { return x + 1; }, 0)[1];
  /* Uncontrolled by default (the list keeps its own order), and a page that
     holds the order in state and passes it back is followed. What counts as the
     page speaking is a different ORDER of keys from the last one it gave: a
     literal items={["a", "b"]} is a new array on every render of the page, and
     reading that as "reset" undid the visitor's drag whenever anything else on
     the screen changed. The order is kept as KEYS and the objects are always
     taken fresh, so an edited item is drawn edited where the visitor put it —
     which needs an edited item to keep its key (mockyUlLoose): read off its
     words, ticking a box was a new key, a new order, and the drag was lost. */
  if (r.prop !== items) {
    var kp = mockyUlKeyed(items, p.itemKey, r.memo);
    var sigP = kp.map(function (k) { return k.key; }).join('');
    if (r.sig !== sigP || r.keys.length !== kp.length) r.keys = kp.map(function (k) { return k.key; });
    r.by = Object.create(null);
    kp.forEach(function (k) { r.by[k.key] = k.item; });
    r.prop = items;
    r.sig = sigP;
  }
  var keyed = r.keys.filter(function (k) { return k in r.by; }).map(function (k) { return { key: k, item: r.by[k] }; });
  var render = typeof p.children === 'function' ? p.children : function (it) {
    return it != null && typeof it === 'object' ? (it.label != null ? it.label : it.title != null ? it.title : it.name != null ? it.name : '') : String(it);
  };
  var entries = keyed.map(function (k, i) {
    var node = render(k.item, i);
    return { key: k.key, node: node, styled: mockyUlStyled(node), cls: typeof p.itemClassName === 'function' ? p.itemClassName(k.item, i) : p.itemClassName };
  });
  var onOrder = function (next) {
    var keys = next.filter(function (k) { return k in r.by; });
    var out = keys.map(function (k) { return r.by[k]; });
    r.keys = keys;
    tick();
    if (typeof p.onReorder === 'function') p.onReorder(out);
  };
  var words = mockyUlWords();
  var sr = { position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 };
  return mockyUlE(React.Fragment, null,
    mockyUlE(mockyUlFlow, {
      entries: entries, className: p.className, style: p.style, sortable: true, layout: layout, onOrder: onOrder,
      hintId: base + 'h', itemRole: 'listitem', words: words, live: live, plain: !p.itemClassName,
      listProps: { role: 'list', 'aria-label': p.label || undefined, 'data-ul-reorder': layout }
    }),
    mockyUlE('span', { id: base + 'h', hidden: true }, p.hint || words.hint),
    mockyUlE('span', { ref: live, 'aria-live': 'assertive', 'aria-atomic': true, style: sr }));
};
`

const q = (xs: readonly string[]) => xs.map((x) => `"${x}"`).join(', ')

export const UI_LAYOUT_COMPONENTS: CapabilityComponent[] = [
  {
    name: 'AnimatedTabs',
    signature: '<AnimatedTabs tabs={[{ id: "a", label: "Overview", content: <div>…</div> }, …]} indicator="pill" panel="slide" defaultValue="a" onChange={(id) => {}} label="Sections" listClassName="…" tabClassName="…" activeTabClassName="…" indicatorClassName="…" panelClassName="mt-6" />',
    description:
      `Tabs whose indicator GLIDES to the tab clicked, the panel below switching with it. \`tabs\` is REQUIRED: \`label\` (text or node), optional \`id\`, \`icon\`, \`content\` (the panel), \`disabled\`. With no \`content\` at all it is a segmented control: read \`onChange(id, index)\`. \`indicator\` is exactly ${q(UL_TAB_INDICATORS)} (default "pill"); \`panel\` exactly ${q(UL_TAB_PANELS)} ("slide" follows the direction of travel). \`defaultValue\`, or \`value\` + \`onChange\`. Defaults use your text colour (light and dark pages). \`indicatorClassName\` REPLACES the indicator's look ("bg-white shadow"; the chosen label then takes a legible ink by itself), \`activeTabClassName\` colours the chosen label ("text-black"; the words change colour exactly where the pill passes), \`tabClassName\` every tab ("flex-1" to share the width), \`listClassName\` the track. Too many tabs for the width: the track scrolls sideways, never the page. Arrows, Home, End. Not for navigation between screens. Use it as is; never declare your own AnimatedTabs.`,
    tags: ['tabs', 'segmented', 'switch', 'filter', 'indicator', 'layout'],
  },
  {
    name: 'AnimatedExpand',
    signature: '<AnimatedExpand image="https://…" eyebrow="Travel" title="5 apps for your trip" summary="…" className="h-80 rounded-3xl">{…long content…}</AnimatedExpand>',
    description:
      `The App Store card: it OPENS into a large view growing out of its own rectangle, picture and title travelling continuously, and closes back onto itself (×, Escape, a click outside; the page does not scroll meanwhile). \`title\` is REQUIRED; \`image\` (fills the card, title over it in white), \`eyebrow\`, \`summary\`; children are the open view's long content. Size it with className (default 4:3); without \`image\`, give it a background class and it opens in that colour. \`layout\` is exactly ${q(UL_EXPAND_LAYOUTS)} (default "modal"). \`titleClassName\`, \`bodyClassName\`, \`panelClassName\` (a bg- class replaces the colour read from the page), \`open\` + \`onOpenChange\`. For a grid of stories, products, projects, people; no link or button inside the card.`,
    tags: ['card', 'expand', 'modal', 'detail', 'app store', 'shared layout'],
  },
  {
    name: 'AnimatedDialog',
    signature: '<AnimatedDialog trigger="Book a demo" triggerClassName="rounded-full bg-black px-5 py-3 text-white" title="Book a demo" description="…">{content; <button data-close>Cancel</button>}</AnimatedDialog>',
    description:
      'A button that GROWS into a dialog from its own place and shrinks back into it. `trigger` is REQUIRED (the button\'s content), `triggerClassName` styles it; `title` (the accessible name), `description`, children. Any element with `data-close` inside closes it; ×, Escape and a click outside too. Focus goes to an element marked \`data-autofocus\`, else the first field, else ×; it is kept inside and returns to the button. Never declare your own AnimatedDialog. `className` styles the panel (30rem wide; a bg- class replaces the page colour), `open` + `onOpenChange`. A card opening into a big picture view is AnimatedExpand.',
    tags: ['dialog', 'modal', 'popup', 'button', 'form', 'shared layout'],
  },
  {
    name: 'AnimatedFolder',
    signature: '<AnimatedFolder name="Tools" items={[{ label: "Notes", icon: <Icon.FileText className="h-8 w-8" />, color: "#f59e0b" }, { label: "Photos", image: "https://…" }, …]} size={96} />',
    description:
      'The iOS app folder: a rounded tile of small icons (three large and four tiny past four items) above its name; clicked, every icon flies out into a panel of full-size icons with labels over a blurred page, and flies home on Escape or a click outside. `name` and `items` are REQUIRED; an item has `label`, an `icon` (node or emoji, centred in a 60 px rounded square) or an `image` filling it, an optional `color` (the square; the icon is then white), and `href` or `onClick(item)`. `size` is the tile in px (56–180, default 96), `columns` the open grid (2–6). For a launcher or a group of tools; a few per screen at most.',
    tags: ['folder', 'ios', 'apps', 'icons', 'launcher', 'group'],
  },
  {
    name: 'AnimatedReorder',
    signature: '<AnimatedReorder items={tasks} onReorder={setTasks} layout="list" label="Priorities" className="flex flex-col gap-2" itemClassName="rounded-xl bg-white p-4 shadow-sm">{(task) => <span>{task.title}</span>}</AnimatedReorder>',
    description:
      `A list the visitor DRAGS into a new order: the item lifts and follows the pointer, the others slide aside, it settles when dropped. \`items\` is REQUIRED (strings or objects; an \`id\`, or the field named by \`itemKey\`, is best; without one an object is followed through a reorder and an edit of ONE field); children is (item, index) => content (strings render themselves). \`layout\` is exactly ${q(UL_REORDER_LAYOUTS)} (default "list"). \`onReorder(newItems)\` gets the new array (pass your setter); without it the list keeps its own order. Each item is a div styled by \`itemClassName\` (string or function of the item; a neutral card when neither it nor your child has a fill). A \`data-reorder-handle\` element inside makes only that grip drag — use one on long lists so phones can still scroll. Pictures drag; inputs and small buttons inside keep working; an item that is one link drags and still follows it on a click. Keyboard: Space picks up, arrows move, Space drops, Escape cancels, announced to screen readers. Never declare your own AnimatedReorder.`,
    tags: ['reorder', 'drag', 'sortable', 'list', 'grid', 'drag and drop'],
  },
  {
    name: 'AnimatedLayoutGrid',
    signature: '<AnimatedLayoutGrid className="grid grid-cols-2 gap-4 md:grid-cols-4">{visible.map((p) => <Card key={p.id} … />)}</AnimatedLayoutGrid>',
    description:
      'A grid or list that RE-FLOWS smoothly when its items change: after a filter, sort, shuffle, add or remove, staying items glide to their new places, new ones scale in, removed ones fade out where they stood. Children are the mapped elements, each with a stable `key` (the id, never the index) — or `items` + a function child with `itemKey` (no id: an edit of ONE field keeps the card). `className` lays it out. Each child is wrapped in a div: grid placement (col-span-2) goes in `itemClassName` (string or function), not on the child; changing it (a card featured on click) re-flows the grid too. `as="ul"` makes a list. Under filter buttons, on a gallery, a product grid, a kanban column. The first render does not animate.',
    tags: ['grid', 'filter', 'shuffle', 'layout', 'flip', 'sort', 'gallery'],
  },
]
