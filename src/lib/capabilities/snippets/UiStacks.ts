import type { CapabilityComponent } from '../types'

const quoted = (names: readonly string[]) => names.map((n) => `"${n}"`).join(', ')

/**
 * Lists and stacks whose items ARRIVE and LEAVE: a to-do list, a cart, a feed,
 * an iOS notification pile, a toast region. (A pill that morphs between
 * idle, loading, success and error is ui-feedback's AnimatedButton: one
 * component per idea, so a model is never choosing between two.)
 *
 * WHY A PACK AND NOT A PROMPT
 *
 * Every one of these is the same three problems, and a model writing them by
 * hand gets one of the three wrong each time. An item that is removed from the
 * array is gone from React at once, so there is nothing left to animate out —
 * the "exit animation" a model writes never plays, and the gap snaps shut. A
 * stack laid out with absolute positions has no height, so the page under it
 * collapses onto it. And a timer that dismisses a toast keeps running under the
 * pointer that is reading it. The presence bookkeeping, the stack geometry and
 * the timers live here, once; the model passes data.
 *
 * NO MOTION LIBRARY
 *
 * Nothing here needs `window.Motion`, and the pack does not ask for it: the
 * capture shell that makes thumbnails never loads it, and a presence engine
 * that only works when a script arrived would be a list that sometimes keeps
 * its dead rows. Exits are the Web Animations API on our own rows, springs are
 * CSS `linear()` curves sampled from a real spring (`mockyUsSpring`), and the
 * stack is CSS transitions on transform, opacity and clip-path.
 *
 * THE STILL CONTRACT
 *
 * "Sans animation", a hidden document, reduced motion and a capture frame all
 * decide, at mount, that nothing moves: a removed row is gone at once, a new
 * one is simply there, a toast appears in its place. The BEHAVIOUR stays —
 * dismissing, expanding, the timers — only the travel goes. A server render
 * (the first frame a capture keeps) is the resting stack with no measurement
 * at all: the front card in flow, the others peeking from behind it.
 *
 * html2canvas parses every computed colour of a capture, and throws on
 * `color(srgb …)`, which is what Chrome computes for `color-mix()`. So every
 * neutral tint here is a `currentColor` layer at an opacity, never a mix.
 */
export const UI_STACKS_EXPORTS: string[] = ['AnimatedPresenceList', 'AnimatedNotifications', 'AnimatedToaster', 'animatedToast']

/** `<AnimatedPresenceList effect>` — the snippet's `MOCKY_US_LIST_FX`, restated for the card and the tests. */
export const ANIMATED_PRESENCE_LIST_EFFECTS = ['scale', 'fade', 'slide', 'pop'] as const
/** `<AnimatedToaster position>` — `MOCKY_US_POSITIONS`. */
export const ANIMATED_TOASTER_POSITIONS = ['bottom-right', 'bottom-center', 'bottom-left', 'top-right', 'top-center', 'top-left'] as const
/** `animatedToast({ tone })` — `MOCKY_US_TONES`. */
export const ANIMATED_TOAST_TONES = ['neutral', 'success', 'error', 'warning', 'info', 'loading'] as const
/** `scheme` on the notifications and the toaster — `MOCKY_US_SCHEMES`. */
export const UI_STACKS_SCHEMES = ['auto', 'light', 'dark'] as const

export const UiStacksSource = `/* ===== ui-stacks: shared ===== */
var mockyUsH = function () { return React.createElement.apply(React, arguments); };
var mockyUsMay = function () {
  try {
    if (window.__mockyAnimations === false || window.__mockyStill) return false;
    if (document.hidden) return false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return true;
  } catch (e) { return false; }
};
var mockyUsStill = function () { try { return !!window.__mockyStill; } catch (e) { return false; } };
var mockyUsNum = function (v, lo, hi, d) {
  var n = typeof v === 'number' ? v : parseFloat(v);
  return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};
/* A layout effect in the browser (measure before paint, or the stack is drawn
   once in the wrong place), a plain effect where there is no DOM — React warns
   about useLayoutEffect in a server render, and a server render is how the
   first frame is tested. */
var mockyUsLayout = (function () {
  try { return typeof window !== 'undefined' && window.document && window.document.createElement ? React.useLayoutEffect : React.useEffect; } catch (e) { return React.useEffect; }
})();

/* A real spring, sampled at 60 Hz into a CSS linear() curve. A cubic-bezier
   cannot overshoot and settle, which is the whole difference between a card
   that lands and a card that stops. */
var mockyUsSpringMemo = {};
var mockyUsSpring = function (stiffness, damping) {
  var key = stiffness + ':' + damping;
  if (mockyUsSpringMemo[key]) return mockyUsSpringMemo[key];
  var x = 0, v = 0, dt = 1 / 600, t = 0, next = 1 / 60, pts = ['0'];
  while (t < 2.5) {
    v += (-stiffness * (x - 1) - damping * v) * dt;
    x += v * dt;
    t += dt;
    if (t >= next) { pts.push(String(Math.round(x * 1000) / 1000)); next += 1 / 60; }
    if (Math.abs(x - 1) < 0.001 && Math.abs(v) < 0.01) break;
  }
  pts.push('1');
  var out = { easing: 'linear(' + pts.join(', ') + ')', ms: Math.round(t * 1000) };
  mockyUsSpringMemo[key] = out;
  return out;
};
/* An engine without linear() drops the whole declaration — a transition
   that jumps — so it gets the nearest cubic-bezier instead. */
var mockyUsLinearOk = null;
var mockyUsEase = function (stiffness, damping) {
  var s = mockyUsSpring(stiffness, damping);
  if (mockyUsLinearOk === null) {
    try { mockyUsLinearOk = !!(window.CSS && window.CSS.supports && window.CSS.supports('transition-timing-function', 'linear(0, 1)')); } catch (e) { mockyUsLinearOk = false; }
  }
  return mockyUsLinearOk ? s : { easing: 'cubic-bezier(0.22, 1, 0.36, 1)', ms: Math.min(560, Math.max(280, s.ms)) };
};

/* Where each card of a pile sits, from the heights alone.
   Collapsed: the front card at the anchor, each one behind it scaled down and
   bottom-aligned — its far edge peek px further out — and clipped to the
   front card's height, so a long message behind a short one does not stick
   out above it. Expanded: a column, gap px apart. Cards past what may show
   sit under the last visible one, hidden, so they slide out from behind it. */
var mockyUsStack = function (heights, expanded, o) {
  var peeks = Math.max(0, o.peeks), max = o.max > 0 ? o.max : Infinity;
  var n = heights.length, h0 = n ? heights[0] : 0, acc = 0, items = [];
  for (var i = 0; i < n; i++) {
    var h = heights[i];
    if (expanded) {
      var shown = i < max;
      items.push({ y: acc, scale: 1, clip: 0, faded: false, hidden: !shown, depth: 0 });
      if (shown) acc += h + o.gap;
    } else {
      var k = Math.min(i, peeks);
      items.push({ y: i ? h0 + k * o.peek - h : 0, scale: 1 - k * o.step, clip: i ? Math.max(0, h - h0) : 0, faded: i > 0, hidden: i > peeks || i >= max, depth: k });
    }
  }
  var height = !n ? 0 : expanded ? acc - o.gap : h0 + Math.min(n - 1, peeks, max - 1) * o.peek;
  return { items: items, height: height };
};

/* Presence: the keys to draw now. Live keys in their new order, and every key
   that just left kept beside the live key it was in front of, so a removed row
   collapses where it was instead of at the end of the list. */
var mockyUsMerge = function (prev, next) {
  var live = {}, before = {}, pending = [], out = [], i;
  for (i = 0; i < next.length; i++) live[next[i]] = 1;
  for (i = 0; i < prev.length; i++) {
    if (live[prev[i]]) { if (pending.length) { before[prev[i]] = pending; pending = []; } }
    else pending.push(prev[i]);
  }
  for (i = 0; i < next.length; i++) {
    var b = before[next[i]];
    if (b) for (var j = 0; j < b.length; j++) out.push(b[j]);
    out.push(next[i]);
  }
  return out.concat(pending);
};
/* What an object with no id SAYS. A model's cart is { name, price } as often
   as not, and with index keys removing the middle row played the exit on the
   LAST one while the clicked row vanished and its neighbour's words jumped up —
   two "Canvas tote" rows for 300 ms. A naming field first, so a row ticked done
   or a cart line whose quantity changed says the same thing; only an object
   with no such field is read off all its plain values. This is only ever the
   FIRST name of a row the list has not met before: see mockyUsAssignKeys for
   why it cannot be the key of a row being edited. Pure. */
var MOCKY_US_NAME_FIELDS = ['name', 'title', 'label', 'text', 'slug', 'sku', 'email', 'href', 'url', 'src', 'value'];
var mockyUsContentKey = function (item) {
  var f, v;
  for (f = 0; f < MOCKY_US_NAME_FIELDS.length; f++) {
    v = item[MOCKY_US_NAME_FIELDS[f]];
    if ((typeof v === 'string' && v) || (typeof v === 'number' && isFinite(v))) return 'c:' + MOCKY_US_NAME_FIELDS[f] + ':' + v;
  }
  var parts = [];
  try {
    for (var k in item) {
      v = item[k];
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') parts.push(k + '=' + v);
    }
  } catch (e) {}
  return parts.length ? 'j:' + parts.join('&') : null;
};
var mockyUsPlainObj = function (x) { return x != null && typeof x === 'object' && !React.isValidElement(x); };
var mockyUsPrim = function (x) { return typeof x === 'string' || typeof x === 'number'; };
/* What the PAGE says an item is called: itemKey, an id, a key, an element's
   key. Null when it says nothing. A string's own value is NOT a name: it is
   the string's WORDS, as an object's text is (mockyUsWords). Read as a name,
   an editable list of strings — poll options, tags, a recipe's ingredients —
   re-keyed its row on every keystroke, and one word typed landed a letter per
   row, exactly the to-do bug mockyUsAssignKeys exists for. */
var mockyUsOwnKey = function (item, i, itemKey) {
  if (typeof itemKey === 'function') { try { var f = itemKey(item, i); if (f != null) return String(f); } catch (e) {} }
  if (item != null && typeof item === 'object') {
    if (React.isValidElement(item)) return item.key != null ? 'k:' + item.key : null;
    if (typeof itemKey === 'string' && item[itemKey] != null) return String(item[itemKey]);
    if (item.id != null) return String(item.id);
    if (item.key != null) return String(item.key);
  }
  return null;
};
/* What a row SAYS: a string's or a number's value, an object's words. */
var mockyUsWords = function (item, contentOf) {
  if (mockyUsPrim(item)) return 's:' + item;
  return mockyUsPlainObj(item) ? contentOf(item) : null;
};
/* One item's key with nothing to remember: its own name, its words, and its
   index only as the last resort — an index key is the one thing presence
   cannot survive (remove the second row and the LAST one animates out). */
var mockyUsKey = function (item, i, itemKey) {
  var k = mockyUsOwnKey(item, i, itemKey);
  if (k != null) return k;
  k = mockyUsWords(item, mockyUsContentKey);
  return k ? k : 'i:' + i;
};
/* Every key of a render, remembering the last one. A row's words cannot be
   its key while somebody is TYPING them: keyed by its text, a to-do whose
   own input was edited left and came back on every keystroke, the focus
   hand-off then moved the caret into the next row's input, and one word
   typed was spread a letter per row down the list. So a row with no id keeps
   the key it was FIRST given, in this order:
   - the same object as last time (identity, through the WeakMap);
   - its words, when they are a key the last render had or what a row of
     the last render said — a page that rebuilds its array every render
     ({...x, time}) still matches, an edited row included;
   - for a string or a number, the same VALUE as last time, at its own index
     first — a value is its own identity, and the WeakMap cannot hold one;
   - with carry, the key of the row that stood at the same index, when the
     array kept its length, that row's item is gone, and the edit is LOCAL:
     setItems(ts.map((x, j) => j === i ? { ...x, text } : x)) leaves exactly
     one row unmatched. A whole list swapped for another of the same length —
     a tab from Fruit to Vegetables over id-less rows — leaves them all
     unmatched; carried, the words changed in place under the old keys, no
     exit and no entrance played, and a row's own state (an open menu, an
     uncontrolled input) moved onto a different item. So the carry needs one
     unmatched row, or fewer than half of them;
   - its words, for a row nobody has seen;
   - its index, for one that says nothing at all.
   Then duplicates get a "~". Pure but for the WeakMap it is handed. */
var mockyUsAssignKeys = function (items, prev, ids, itemKey, contentOf, carry) {
  var n = items.length, keys = [], ck = [], taken = {}, prevKeys = {}, i, k;
  var claim = function (j, key) { keys[j] = key; taken[key] = 1; };
  for (i = 0; i < n; i++) { keys.push(null); k = mockyUsOwnKey(items[i], i, itemKey); if (k != null) claim(i, k); }
  if (ids) for (i = 0; i < n; i++) {
    if (keys[i] != null || !mockyUsPlainObj(items[i])) continue;
    try { k = ids.get(items[i]); } catch (e) { k = null; }
    if (k != null && !taken[k]) claim(i, k);
  }
  var keyable = function (x) { return mockyUsPrim(x) || mockyUsPlainObj(x); };
  if (prev) {
    /* A value is the primitive's identity: the same index first, so a list
       holding "Pizza" twice keeps each one where it was. */
    for (i = 0; i < n; i++) if (keys[i] == null && mockyUsPrim(items[i]) && prev[i] && prev[i].item === items[i] && !taken[prev[i].key]) claim(i, prev[i].key);
    for (i = 0; i < n; i++) {
      if (keys[i] != null || !mockyUsPrim(items[i])) continue;
      for (var pj = 0; pj < prev.length; pj++) if (prev[pj].item === items[i] && !taken[prev[pj].key]) { claim(i, prev[pj].key); break; }
    }
  }
  for (i = 0; i < n; i++) ck.push(keys[i] == null ? mockyUsWords(items[i], contentOf) : null);
  if (prev) {
    /* What each row of the last render SAID, beside the key it had: a row
       carried through an edit has words that are no longer its key, and a
       page that rebuilds its array every render must still find it by them —
       or it counts as unmatched on every later render, and two such rows
       stop the carry below for the one being typed into. */
    var pw = [];
    for (i = 0; i < prev.length; i++) { prevKeys[prev[i].key] = 1; pw.push(mockyUsWords(prev[i].item, contentOf)); }
    /* Words that name the same place first, so a rebuilt array whose row was
       edited INTO a neighbour's words does not steal that neighbour's key. */
    for (i = 0; i < n; i++) {
      if (!ck[i] || keys[i] != null || !prev[i]) continue;
      if (prev[i].key === ck[i] && !taken[ck[i]]) claim(i, ck[i]);
      else if (pw[i] === ck[i] && !taken[prev[i].key]) claim(i, prev[i].key);
    }
    for (i = 0; i < n; i++) if (ck[i] && keys[i] == null && prevKeys[ck[i]] && !taken[ck[i]]) claim(i, ck[i]);
    for (i = 0; i < n; i++) {
      if (!ck[i] || keys[i] != null) continue;
      for (var wj = 0; wj < prev.length; wj++) if (pw[wj] === ck[i] && !taken[prev[wj].key]) { claim(i, prev[wj].key); break; }
    }
    var unmatched = 0;
    for (i = 0; i < n; i++) if (keys[i] == null && keyable(items[i])) unmatched++;
    if (carry && prev.length === n && (unmatched === 1 || unmatched * 2 < n)) for (i = 0; i < n; i++) {
      var was = prev[i];
      if (keys[i] != null || !keyable(items[i]) || taken[was.key] || !keyable(was.item)) continue;
      /* A string never inherits an object's key nor the reverse: that is a
         different list, not an edit. */
      if (mockyUsPrim(items[i]) !== mockyUsPrim(was.item)) continue;
      /* An OBJECT still in the list moved; its key goes with it. A VALUE still
         in the list proves nothing: the two value passes above already gave
         every surviving value a key, so taken[was.key] says whether THIS one's
         went elsewhere. Asked of a value, the guard re-keyed a blank poll
         option on its first keystroke whenever another option was blank too
         ('Add option' pressed twice), and the word typed was split across two
         rows — the to-do bug again. */
      if (mockyUsOwnKey(was.item, i, itemKey) != null || (!mockyUsPrim(was.item) && items.indexOf(was.item) >= 0)) continue;
      claim(i, was.key);
    }
  }
  for (i = 0; i < n; i++) if (keys[i] == null && ck[i] && !taken[ck[i]]) claim(i, ck[i]);
  var seen = {}, out = [];
  for (i = 0; i < n; i++) {
    k = keys[i] != null ? keys[i] : ck[i] ? ck[i] : 'i:' + i;
    while (seen[k]) k = k + '~';
    seen[k] = 1;
    out.push(k);
  }
  if (ids) for (i = 0; i < n; i++) if (mockyUsPlainObj(items[i])) { try { ids.set(items[i], out[i]); } catch (e) {} }
  return out;
};

/* Light or dark, read off the page itself: the first opaque background up the
   tree, else the text colour. A toast that guessed white on a black page is
   the one thing everybody notices. */
var mockyUsRgb = function (s) {
  if (!s || s.indexOf('rgb') !== 0) return null;
  var parts = s.slice(s.indexOf('(') + 1, s.lastIndexOf(')')).split(',').join(' ').split('/').join(' ').split(' ').filter(Boolean).map(parseFloat);
  if (parts.length < 3) return null;
  return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
};
var mockyUsLum = function (c) { return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255; };
/* A colour where it is GOING, not where it is. In "Sans animation" the
   preview gives every element a 0.01 ms transition on every property, so when
   the Tailwind runtime's stylesheet lands, a text-white page still computes
   black for the two frames its transition takes to start: measured, the pile
   was read light at mount, at the stylesheet and on the next two frames, and
   showed white cards on a black page until the third. A running transition's
   last keyframe is the value the page has already decided on, so it is the
   one read — in every mode, since a page fading its own theme has decided too. */
var mockyUsGoing = function (el, cs, prop, cssProp) {
  try {
    var as = el.getAnimations ? el.getAnimations() : [];
    for (var j = 0; j < as.length; j++) {
      var a = as[j];
      if (a.transitionProperty !== cssProp || !a.effect || !a.effect.getKeyframes) continue;
      var kf = a.effect.getKeyframes(), last = kf[kf.length - 1];
      if (last && typeof last[prop] === 'string') return last[prop];
    }
  } catch (e) {}
  return cs[prop];
};
/* The text colour the page settles on: an inherited colour transitions on the
   ancestor that SET it, so the walk goes up while the colour is the parent's. */
var mockyUsInkAt = function (node) {
  var own = window.getComputedStyle(node).color;
  for (var e = node, guard = 0; e && e.nodeType === 1 && guard++ < 40; e = e.parentElement) {
    var cs = window.getComputedStyle(e), going = mockyUsGoing(e, cs, 'color', 'color');
    if (going !== cs.color) return going;
    var up = e.parentElement;
    if (!up || window.getComputedStyle(up).color !== cs.color) break;
  }
  return own;
};
var mockyUsDarkAt = function (node) {
  try {
    var el = node, guard = 0;
    while (el && el.nodeType === 1 && guard++ < 40) {
      var cs = window.getComputedStyle(el);
      var c = mockyUsRgb(mockyUsGoing(el, cs, 'backgroundColor', 'background-color'));
      if (c && c.a > 0.5) return mockyUsLum(c) < 0.5;
      /* A gradient or a photograph has no colour to read: the text laid on
         it is the page's own answer. */
      if (cs.backgroundImage && cs.backgroundImage !== 'none') break;
      el = el.parentElement;
    }
    var t = node && node.nodeType === 1 ? mockyUsRgb(mockyUsInkAt(node)) : null;
    if (t) return mockyUsLum(t) > 0.6;
  } catch (e) {}
  return false;
};

var MOCKY_US_SCHEMES = ['auto', 'light', 'dark'];
/* Opaque, on purpose. A frosted card was tried first: every card behind the
   front one showed through it as a faint second outline, which reads as a
   rendering fault rather than as depth. The depth comes from the cards
   behind, which are smaller and fade into the page.
   The palette travels as CSS variables on the component's root, written
   STRAIGHT onto the node when the page is read (mockyUsPaint): the preview's
   Tailwind runtime styles the page a moment after mount, and a scheme kept in
   React state showed a white card on a black page until the next render. */
var MOCKY_US_PAL = {
  light: { bg: '#ffffff', card: '#ffffff', fg: '#0a0a0a', line: 'rgba(0,0,0,0.08)', shadow: '0 6px 20px rgba(0,0,0,0.09)', cshadow: '0 8px 24px rgba(0,0,0,0.1)', inv: '#0a0a0a', invfg: '#ffffff', success: '#16a34a', error: '#dc2626', warning: '#d97706', info: '#2563eb' },
  dark: { bg: '#202024', card: '#2a2a2f', fg: '#f4f4f5', line: 'rgba(255,255,255,0.1)', shadow: '0 6px 20px rgba(0,0,0,0.45)', cshadow: '0 8px 24px rgba(0,0,0,0.5)', inv: '#f4f4f5', invfg: '#0a0a0a', success: '#4ade80', error: '#f87171', warning: '#fbbf24', info: '#60a5fa' }
};
var mockyUsVars = function (dark) {
  var pal = MOCKY_US_PAL[dark ? 'dark' : 'light'], o = {};
  for (var k in pal) o['--mocky-us-' + k] = pal[k];
  return o;
};
var mockyUsPaint = function (node, dark) {
  if (!node || !node.style) return;
  var v = mockyUsVars(dark);
  for (var k in v) node.style.setProperty(k, v[k]);
  node.setAttribute('data-scheme', dark ? 'dark' : 'light');
};
/* A blurred box-shadow is drawn by html2canvas OVER the card's own face (a
   dark card with a lighter box inside it, in every thumbnail), so a capture
   frame gets the border alone. */
var mockyUsSurface = function (kind) {
  return { background: 'var(--mocky-us-' + kind + ')', color: 'var(--mocky-us-fg)', border: '1px solid var(--mocky-us-line)', boxShadow: mockyUsStill() ? 'none' : kind === 'card' ? 'var(--mocky-us-cshadow)' : 'var(--mocky-us-shadow)' };
};
/* Read the page now, again when a stylesheet lands in <head> (the Tailwind
   runtime's), and twice more for safety; then stop listening.
   Every read is followed by one on each of the next three FRAMES. In "Sans
   animation" the preview gives every element a 0.01 ms transition on all
   properties, so a colour the stylesheet just changed is still the OLD one
   when read in the same task, and stays so until a frame ticks the
   transition over: read only then, the pile and the toast were white cards on
   a black page until the 120 ms read. Painting is a few setProperty calls, so
   three more reads cost nothing, and the timers stay for a hidden document,
   where no frame comes. */
var mockyUsUseScheme = function (ref, scheme, probe, active) {
  mockyUsLayout(function () {
    if (scheme === 'light' || scheme === 'dark' || !active) return;
    var raf = 0, frames = 0;
    var read = function () {
      var node = ref.current;
      if (!node) return;
      try { mockyUsPaint(node, mockyUsDarkAt(probe(node))); } catch (e) {}
    };
    var tick = function () { raf = 0; read(); if (--frames > 0) raf = requestAnimationFrame(tick); };
    var kick = function () {
      read();
      frames = 3;
      try { if (!raf) raf = requestAnimationFrame(tick); } catch (e) {}
    };
    kick();
    var mo = null;
    try { mo = new MutationObserver(kick); mo.observe(document.head, { childList: true, subtree: true, characterData: true }); } catch (e) {}
    var t1 = setTimeout(kick, 120), t2 = setTimeout(kick, 700), t3 = setTimeout(function () { if (mo) mo.disconnect(); }, 4000);
    return function () { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); if (mo) mo.disconnect(); try { if (raf) cancelAnimationFrame(raf); } catch (e) {} };
  }, [scheme, active]);
};

/* Once per document: keyframes, and the few rules an inline style cannot
   say (hover reveal, focus ring, a touch screen with no hover). */
var MOCKY_US_CSS = '@keyframes mocky-us-spin{to{transform:rotate(360deg)}}' +
  '@keyframes mocky-us-draw{from{stroke-dashoffset:var(--mocky-us-len,24)}to{stroke-dashoffset:0}}' +
  '@keyframes mocky-us-fade{from{opacity:0}to{opacity:1}}' +
  '.mocky-us-x{opacity:0;transition:opacity .15s ease}' +
  '.mocky-us-card:hover .mocky-us-x,.mocky-us-card:focus-within .mocky-us-x{opacity:1}' +
  '.mocky-us-x:hover{filter:brightness(0.96)}' +
  '@media (hover:none){.mocky-us-x{opacity:1}}' +
  '.mocky-us-card:focus,.mocky-us-list:focus{outline:none}.mocky-us-btn:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
  '.mocky-us-hit{position:absolute;inset:0;z-index:1;margin:0;padding:0;border:0;background:transparent;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}';
(function () {
  try {
    if (typeof document === 'undefined' || document.getElementById('mocky-us-css')) return;
    var st = document.createElement('style');
    st.id = 'mocky-us-css';
    st.textContent = MOCKY_US_CSS;
    document.head.appendChild(st);
  } catch (e) {}
})();

/* A neutral tint that works on any page: the text colour itself, faint. */
var mockyUsTint = function (alpha) {
  return mockyUsH('span', { 'aria-hidden': true, style: { position: 'absolute', inset: 0, borderRadius: 'inherit', background: 'currentColor', opacity: alpha, pointerEvents: 'none' } });
};
var mockyUsCloseIcon = function (size) {
  return mockyUsH('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', 'aria-hidden': true },
    mockyUsH('path', { d: 'M6.5 6.5l11 11M17.5 6.5l-11 11' }));
};
var MOCKY_US_TONES = ['neutral', 'success', 'error', 'warning', 'info', 'loading'];
var mockyUsSpinner = function (moving) {
  return mockyUsH('svg', { width: '100%', height: '100%', viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true, style: moving ? { animation: 'mocky-us-spin 0.8s linear infinite' } : undefined },
    mockyUsH('circle', { cx: 12, cy: 12, r: 9, stroke: 'currentColor', strokeWidth: 2.6, opacity: 0.22 }),
    mockyUsH('path', { d: 'M21 12a9 9 0 0 0-9-9', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round' }));
};
/* The check and the cross DRAW themselves: a dash the length of the stroke,
   run back to zero. Still, they are simply drawn. */
var mockyUsStroke = function (d, len, moving, delay) {
  return mockyUsH('path', { d: d, stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none',
    style: moving ? { strokeDasharray: len, '--mocky-us-len': len, animation: 'mocky-us-draw 320ms cubic-bezier(0.65,0,0.35,1) ' + (delay || 0) + 'ms both' } : undefined });
};
var mockyUsToneIcon = function (tone, moving) {
  var svg = function () { return mockyUsH.apply(null, ['svg', { width: '100%', height: '100%', viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true }].concat([].slice.call(arguments))); };
  if (tone === 'loading') return mockyUsSpinner(moving);
  if (tone === 'success') return svg(mockyUsH('circle', { cx: 12, cy: 12, r: 10, fill: 'currentColor', opacity: 0.16 }), mockyUsStroke('M7.5 12.5l3 3 6-6.5', 15, moving, 80));
  if (tone === 'error') return svg(mockyUsH('circle', { cx: 12, cy: 12, r: 10, fill: 'currentColor', opacity: 0.16 }), mockyUsStroke('M8.75 8.75l6.5 6.5', 10, moving, 60), mockyUsStroke('M15.25 8.75l-6.5 6.5', 10, moving, 160));
  if (tone === 'warning') return svg(mockyUsH('path', { d: 'M10.3 4.2 2.6 17.6A2 2 0 0 0 4.3 20.6h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z', fill: 'currentColor', opacity: 0.16 }), mockyUsStroke('M12 9.5v4', 5, moving, 60), mockyUsH('circle', { cx: 12, cy: 16.9, r: 1.2, fill: 'currentColor' }));
  if (tone === 'info') return svg(mockyUsH('circle', { cx: 12, cy: 12, r: 10, fill: 'currentColor', opacity: 0.16 }), mockyUsStroke('M12 11v5.5', 6, moving, 60), mockyUsH('circle', { cx: 12, cy: 7.6, r: 1.25, fill: 'currentColor' }));
  return null;
};
var mockyUsFocusable = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/* Focus that was inside a row that leaves goes to the SAME control of the
   neighbour, not to its first one: the first answer sent a keyboard user who
   pressed Delete three times to toggling three checkboxes. Same name first
   (a "Delete" finds the next "Delete"), then the same rank among the row's
   controls, then the first. Pure, over plain descriptors, so it is tested. */
var mockyUsFocusIndex = function (cands, want) {
  if (!cands || !cands.length) return -1;
  if (want && want.label) for (var i = 0; i < cands.length; i++) if (cands[i].label === want.label) return i;
  if (want && want.idx >= 0) return Math.min(want.idx, cands.length - 1);
  return 0;
};
var mockyUsFocusList = function (row) {
  var out = [];
  try {
    var all = row.querySelectorAll(mockyUsFocusable);
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.closest('[inert]') || el.closest('[aria-hidden="true"]')) continue;
      out.push(el);
    }
  } catch (e) {}
  return out;
};
var mockyUsLabelOf = function (el) {
  var l = el.getAttribute && el.getAttribute('aria-label');
  return (l || el.textContent || '').trim().slice(0, 80);
};
/* Read while the row is still in the document: by the time the commit that
   removes it is visible, a still list has already dropped focus to <body>. */
var mockyUsFocusInfo = function (row, active) {
  try {
    if (!row || !active || !row.contains(active)) return null;
    var list = mockyUsFocusList(row);
    return { idx: list.indexOf(active), label: mockyUsLabelOf(active) };
  } catch (e) { return null; }
};
var mockyUsFocusPick = function (row, info) {
  if (!row) return null;
  var list = mockyUsFocusList(row);
  var i = mockyUsFocusIndex(list.map(function (el) { return { label: mockyUsLabelOf(el) }; }), info);
  return i >= 0 ? list[i] : null;
};
var mockyUsActive = function () { try { return document.activeElement; } catch (e) { return null; } };

/* ===== The pile: shared by the notifications and the toaster =====
   Cards are absolutely placed from measured heights (mockyUsStack) and move
   by CSS transitions on transform, opacity and clip-path; the list itself
   carries the pile's height, so the page below follows it. Until the heights
   are known — a server render, the first client pass — the same pile is
   drawn in flow, which needs no measurement. */
var mockyUsStackView = function (p) {
  var entries = p.entries;
  var animate = !!p.animate;
  var dir = p.dir > 0 ? 1 : -1;
  var expanded = !!p.expanded;
  var o = p.opts;
  var cards = React.useRef({});
  var inners = React.useRef({});
  var cache = React.useRef({});
  var order = React.useRef(null);
  var gone = React.useRef({});
  var timers = React.useRef({});
  var exitHow = React.useRef({});
  var looks = React.useRef({});
  var seen = React.useRef(null);
  var settled = React.useRef(false);
  var everMeasured = React.useRef(false);
  var lastHeight = React.useRef(0);
  var drag = React.useRef(null);
  var swallow = React.useRef(0);
  var focusNext = React.useRef(null);
  var ro = React.useRef(null);
  var list = React.useRef(null);
  var hs = React.useState({});
  var heights = hs[0], setHeights = hs[1];
  var bump = React.useReducer(function (x) { return x + 1; }, 0)[1];
  var pRef = React.useRef(p);
  pRef.current = p;

  var keys = [], liveIdx = {};
  for (var i = 0; i < entries.length; i++) { keys.push(entries[i].key); liveIdx[entries[i].key] = i; cache.current[entries[i].key] = entries[i]; }
  if (seen.current === null) { seen.current = {}; for (var s0 = 0; s0 < keys.length; s0++) seen.current[keys[s0]] = 1; }
  var rendered = animate && order.current
    ? mockyUsMerge(order.current, keys).filter(function (k) { return liveIdx[k] !== undefined || !gone.current[k]; })
    : keys;
  /* Vacuously true for an empty pile: its height is then 0, and the last
     card leaves while the list closes, instead of leaving a hole. And an
     empty pile counts as measured: guarded on "keys.length", a toaster that
     mounted empty — every toaster — stayed in its flow mode until the first
     toast, which then appeared with no entrance at all, the one toast most
     pages ever show. */
  var allKnown = keys.every(function (k) { return heights[k] > 0; });
  if (allKnown) everMeasured.current = true;
  var measured = everMeasured.current;
  /* "settled" waits a frame so the switch from the flow frame to the measured
     one does not animate. An empty pile has no such switch to hide, and the
     wait only cost the entrance of a toast raised in that frame. */
  if (animate && measured && !keys.length && !rendered.length) settled.current = true;
  /* A card that just arrived has no height yet. Laying the pile out with a
     guess would flush a wrong frame that every other card then transitions
     out of — so for that one pass the others keep their last pose, the
     newcomer waits at its entering pose, and the pile moves once, right. */
  var measuring = measured && !allKnown;
  var layout = mockyUsStack(keys.map(function (k) { return heights[k] || 0; }), expanded, o);
  var mv = mockyUsEase(380, 34);
  var on = animate && measured && settled.current;
  var trans = on ? 'transform ' + mv.ms + 'ms ' + mv.easing + ', opacity 260ms ease, clip-path ' + mv.ms + 'ms ' + mv.easing : 'none';
  var farPad = Math.min(Math.max(0, keys.length - 1), o.peeks) * o.peek;
  var renderLooks = {};

  var dismiss = function (k, how, by) {
    if (how) exitHow.current[k] = how;
    var info = mockyUsFocusInfo(cards.current[k], mockyUsActive());
    if (info) {
      var at = liveIdx[k];
      focusNext.current = { k: keys[at + 1] !== undefined ? keys[at + 1] : keys[at - 1] !== undefined ? keys[at - 1] : '__list', info: info };
    }
    if (pRef.current.onDismiss) pRef.current.onDismiss(k, by || 'button');
  };

  var nodesOut = rendered.map(function (k) {
    var e = cache.current[k];
    var i = liveIdx[k];
    var live = i !== undefined;
    var L = live ? layout.items[i] : null;
    var style = { position: 'absolute', left: 0, right: 0, transformOrigin: dir > 0 ? '50% 100%' : '50% 0%', borderRadius: p.radius, touchAction: 'pan-y', boxSizing: 'border-box', userSelect: 'none', WebkitUserSelect: 'none' };
    style[dir > 0 ? 'top' : 'bottom'] = 0;
    /* Measured, every card shares ONE grid cell instead of being absolute:
       absolute cards give the list no width, and in any shrink-to-fit parent
       (a lock-screen overlay "absolute left-1/2 -translate-x-1/2", a column
       with items-center) the pile narrowed to its header the moment it was
       measured — "L… On se retrouv…". In the cell, the cards still overlap
       and move only by transform, but their width counts, as it did in the
       first frame. */
    if (measured) {
      style.position = 'relative'; style.left = style.right = style.top = style.bottom = undefined;
      style.gridArea = '1 / 1'; style.alignSelf = dir > 0 ? 'start' : 'end';
    }
    if (p.surface) Object.assign(style, p.surface);
    var faded = false, interactive = false, hidden = false;
    if (live && !measured) {
      /* Flow: the front card holds the place, the others peek from behind it. */
      hidden = i >= o.max;
      faded = (!expanded && i > 0) || hidden;
      interactive = (expanded || i === 0) && !hidden;
      if (expanded && hidden) style.display = 'none';
      else if (expanded || i === 0) { style.position = 'relative'; style.left = style.right = style.top = style.bottom = undefined; }
      else {
        var d = Math.min(i, o.peeks);
        style[dir > 0 ? 'bottom' : 'top'] = farPad;
        style.overflow = 'hidden';
        style.transform = 'translateY(' + (dir * d * o.peek) + 'px) scale(' + (1 - d * o.step) + ')';
        style.opacity = i > o.peeks ? 0 : 1 - d * 0.12;
      }
      style.zIndex = entries.length - i + 1;
    } else if (live && measuring) {
      var kept = heights[k] > 0 && looks.current[k];
      style.transition = trans;
      if (kept) { style.transform = kept.t; style.clipPath = kept.c; style.zIndex = kept.z; style.opacity = kept.o; }
      else { style.transform = p.enter ? p.enter('') : 'none'; style.opacity = 0; style.zIndex = entries.length + 2; }
      faded = kept ? kept.f : false;
      interactive = false;
    } else if (live) {
      var base = 'translateY(' + (dir * L.y) + 'px) scale(' + L.scale + ')';
      var near = L.clip > 0 ? L.clip : -60;
      var clip = dir > 0 ? 'inset(' + near + 'px -60px -60px -60px)' : 'inset(-60px -60px ' + near + 'px -60px)';
      var op = L.hidden ? 0 : 1 - L.depth * 0.12;
      renderLooks[k] = { t: base, c: clip, z: entries.length - i + 1, o: op, f: L.faded };
      style.zIndex = entries.length - i + 1;
      style.clipPath = clip;
      style.transition = trans;
      if (on && !seen.current[k]) { style.transform = p.enter ? p.enter(base) : base; style.opacity = 0; }
      else { style.transform = base; style.opacity = op; }
      if (L.hidden) style.pointerEvents = 'none';
      /* A card past max is invisible but was still in the tab order once the
         pile spread (spread, nothing is "faded"): Tab walked onto Dismiss
         buttons nobody could see. Hidden is faded, for focus and for readers. */
      hidden = L.hidden;
      faded = L.faded || L.hidden;
      interactive = !L.hidden && (expanded || i === 0);
    } else {
      var last = looks.current[k] || { t: 'none', c: 'none', z: 0 };
      var how = exitHow.current[k];
      /* A card that leaves from BEHIND the front one leaves with its words
         still hidden: showing them on the way out drew a ghost of the text
         over the pile. */
      faded = !!last.f;
      style.zIndex = last.z;
      style.clipPath = last.c;
      style.transform = how && how.x ? 'translateX(' + (how.x > 0 ? 115 : -115) + '%) ' + last.t : last.t + ' translateY(' + (-dir * 14) + 'px) scale(0.95)';
      style.opacity = 0;
      style.pointerEvents = 'none';
      style.transition = 'transform 300ms cubic-bezier(0.32,0,0.67,0), opacity 240ms ease-in';
    }

    var handlers = {};
    if (live && interactive) {
      handlers.onPointerDown = function (ev) {
        if (ev.pointerType === 'mouse' && ev.button !== 0) return;
        swallow.current = 0;
        drag.current = { k: k, id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, t: Date.now(), v: 0, axis: null, node: ev.currentTarget };
      };
      handlers.onPointerMove = function (ev) {
        var g = drag.current;
        if (!g || g.id !== ev.pointerId) return;
        var dx = ev.clientX - g.x, dy = ev.clientY - g.y;
        if (!g.axis) {
          if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
          g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
          if (g.axis === 'y') { drag.current = null; return; }
          /* Captured only now: captured at pointerdown, the click a button
             inside the card was about to get would land on the card. */
          try { g.node.setPointerCapture(ev.pointerId); } catch (er) {}
          g.base = g.node.style.transform; g.trans = g.node.style.transition; g.op = g.node.style.opacity;
          g.node.style.transition = 'none';
          g.w = g.node.offsetWidth || 1;
        }
        var now = Date.now();
        g.v = (dx - g.dx) / Math.max(8, now - g.t);
        g.t = now; g.dx = dx;
        g.node.style.transform = 'translateX(' + dx + 'px) ' + g.base;
        g.node.style.opacity = String(Math.max(0.25, 1 - Math.abs(dx) / (g.w * 1.3)));
      };
      var end = function (ev) {
        var g = drag.current;
        if (!g || g.id !== ev.pointerId) return;
        drag.current = null;
        if (!g.axis) return;
        /* The click this release produces arrives AFTER the card has been
           re-rendered as leaving — handler-less — so it is swallowed at the
           list, not at the card, or it opens the pile behind it. */
        swallow.current = Date.now() + 400;
        var out = ev.type === 'pointerup' && (Math.abs(g.dx) > g.w * 0.32 || (Math.abs(g.v) > 0.55 && g.v * g.dx > 0));
        g.node.style.transition = g.trans;
        if (out) dismiss(k, { x: g.dx > 0 ? 1 : -1 }, 'swipe');
        else { g.node.style.transform = g.base; g.node.style.opacity = g.op; }
      };
      handlers.onPointerUp = end;
      handlers.onPointerCancel = end;
      /* Spreading or folding the pile unmounts the control that did it (the
         card's own button exists only while there is something to spread) or
         makes it inert: focus would fall to <body>. It stays on the card. */
      var keepFocus = function (to) {
        if (p.focusable && cards.current[k] && cards.current[k].contains(mockyUsActive())) focusNext.current = { k: to, info: null };
      };
      handlers.onClick = function (ev) {
        if (!expanded && entries.length > 1 && pRef.current.onExpand) { ev.stopPropagation(); keepFocus(k); pRef.current.onExpand(); return; }
        if (e.onOpen) e.onOpen();
      };
      handlers.onKeyDown = function (ev) {
        if (ev.key === 'Escape') { if (pRef.current.onEscape) { ev.preventDefault(); if (expanded) keepFocus(keys[0]); pRef.current.onEscape(k); } return; }
        /* Delete anywhere on the card but in a field the page put there,
           where Backspace is a character. */
        var t = ev.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
        if (!typing && (ev.key === 'Delete' || ev.key === 'Backspace')) { ev.preventDefault(); dismiss(k, { x: 1 }, 'key'); }
      };
    }
    /* What a click on the card does, as a REAL button stretched over it: a
       focusable <li> with a key handler told a screen reader nothing — not
       that it could be pressed, not that it would spread the pile. A role on
       the <li> would have unmade the list, and a button cannot hold the ×. */
    var act = live && interactive && p.focusable ? (!expanded && entries.length > 1 && p.onExpand ? 'expand' : e.onOpen ? 'open' : null) : null;
    var hit = act ? {
      type: 'button', className: 'mocky-us-hit mocky-us-btn', 'data-mocky-hit': '',
      'aria-label': e.label || undefined,
      'aria-expanded': act === 'expand' ? false : undefined,
      style: { borderRadius: p.radius }
    } : null;
    var api = { faded: faded, hit: hit, dismiss: function (how) { dismiss(k, how || { x: 1 }, 'button'); } };
    var inner = mockyUsH('div', {
      ref: function (n) { if (n) inners.current[k] = n; else delete inners.current[k]; },
      inert: faded || !live ? '' : undefined,
      style: { opacity: faded ? 0 : 1, transition: on ? 'opacity 220ms ease' : 'none', pointerEvents: faded ? 'none' : undefined }
    }, e.render(api));
    return mockyUsH('li', Object.assign({
      key: k,
      ref: function (n) { if (n) cards.current[k] = n; else delete cards.current[k]; },
      className: 'mocky-us-card' + (p.cardClass ? ' ' + p.cardClass : ''),
      style: style,
      'aria-hidden': hidden || !live ? 'true' : undefined,
      'data-mocky-stack': live ? (interactive ? 'front' : 'back') : 'out'
    }, handlers), inner);
  });

  mockyUsLayout(function () {
    /* Heights first: every other decision below reads them. */
    var next = null;
    for (var a = 0; a < keys.length; a++) {
      var c = inners.current[keys[a]];
      if (!c) continue;
      /* Never 0: a card that measures nothing must not hold the pile in its
         measuring pass for ever. */
      var h = Math.max(1, c.offsetHeight);
      if (Math.abs((heights[keys[a]] || 0) - h) > 0.5) { if (!next) next = Object.assign({}, heights); next[keys[a]] = h; }
    }
    /* A card that has finished leaving takes its height with it: a feed that
       runs all afternoon kept every one it had ever shown. */
    for (var hk in heights) if (liveIdx[hk] === undefined && rendered.indexOf(hk) < 0) { if (!next) next = Object.assign({}, heights); delete next[hk]; }
    if (ro.current) for (var q in inners.current) { if (!inners.current[q].__mockyUsSeen) { inners.current[q].__mockyUsSeen = 1; try { ro.current.observe(inners.current[q]); } catch (e) {} } }
    if (next) { setHeights(next); return; }
    if (measured) lastHeight.current = layout.height;
    for (var lk in renderLooks) looks.current[lk] = renderLooks[lk];
    order.current = rendered.filter(function (k) { return !gone.current[k]; });
    for (var gk in gone.current) if (rendered.indexOf(gk) < 0) delete gone.current[gk];
    if (measured && animate && !settled.current) {
      window.requestAnimationFrame(function () { settled.current = true; });
    }
    /* A card that arrived was drawn once at its entering pose; flush that
       style, then let it travel to its place in the same frame. */
    var fresh = keys.filter(function (k) { return !seen.current[k]; });
    if (fresh.length && measured) {
      for (var f = 0; f < fresh.length; f++) { var fn = cards.current[fresh[f]]; if (fn) fn.getBoundingClientRect(); seen.current[fresh[f]] = 1; }
      bump();
    }
    rendered.forEach(function (k) {
      if (liveIdx[k] !== undefined) {
        /* Back before its exit finished (an undo, a re-used id): the pending
           "gone" would otherwise fire on a LIVE card, and its next removal
           would have no exit at all. */
        if (timers.current[k]) { clearTimeout(timers.current[k]); delete timers.current[k]; }
        delete gone.current[k];
        return;
      }
      if (timers.current[k]) return;
      timers.current[k] = setTimeout(function () {
        delete timers.current[k]; gone.current[k] = 1;
        /* Forgotten whole, so the same key coming back later is a newcomer
           that slides in, not a card that "was always there". */
        delete exitHow.current[k]; delete looks.current[k]; delete seen.current[k]; delete cache.current[k];
        bump();
      }, 320);
    });
    if (focusNext.current) {
      var want = focusNext.current;
      focusNext.current = null;
      try {
        var to = want.k === '__list' ? null : mockyUsFocusPick(cards.current[want.k], want.info);
        /* The last card gone: back where the reader came from when the owner
           knows it (the toaster), else the list itself — never <body>, which
           sends a screen reader to the top of the page. */
        if (!to && pRef.current.focusOut) to = pRef.current.focusOut();
        if (!to && list.current) { list.current.setAttribute('tabindex', '-1'); to = list.current; }
        if (to) to.focus({ preventScroll: true });
      } catch (e) {}
    }
  });

  /* Its own effect: kept in the observer's cleanup, the exit timers were
     never cleared where ResizeObserver does not exist — that effect returns
     before it registers any cleanup at all. */
  React.useEffect(function () {
    return function () { for (var t in timers.current) clearTimeout(timers.current[t]); timers.current = {}; };
  }, []);
  React.useEffect(function () {
    if (typeof ResizeObserver === 'undefined') return;
    /* A web font that lands after mount, a toast whose text was updated: the
       card changes height without React rendering anything. */
    ro.current = new ResizeObserver(function () { bump(); });
    for (var q in inners.current) { inners.current[q].__mockyUsSeen = 1; ro.current.observe(inners.current[q]); }
    return function () { ro.current.disconnect(); ro.current = null; };
  }, []);

  var lstyle = { position: 'relative', listStyle: 'none', margin: 0, padding: 0 };
  if (measured) {
    /* A fixed row, the list's own height: an auto row grows to the tallest
       card, and a bottom-anchored pile (the toasts) then sat below its box. */
    lstyle.display = 'grid';
    lstyle.gridTemplateRows = '100%';
    lstyle.height = measuring ? lastHeight.current : layout.height;
    lstyle.transition = on ? 'height ' + mv.ms + 'ms ' + mv.easing : 'none';
  } else {
    lstyle.display = 'flex';
    lstyle.flexDirection = dir > 0 ? 'column' : 'column-reverse';
    lstyle.gap = expanded ? o.gap : 0;
    lstyle[dir > 0 ? 'paddingBottom' : 'paddingTop'] = expanded ? 0 : farPad;
  }
  var lp = Object.assign({}, p.listProps);
  lp.ref = list;
  lp.className = 'mocky-us-list';
  lp.style = Object.assign(lstyle, lp.style);
  /* A click on a card behind the front one lands here: it opens the pile. */
  lp.onClickCapture = function (ev) {
    if (swallow.current && Date.now() < swallow.current) { swallow.current = 0; ev.stopPropagation(); ev.preventDefault(); }
  };
  lp.onClick = function (ev) {
    if (p.listProps && p.listProps.onClick) p.listProps.onClick(ev);
    if (!expanded && entries.length > 1 && pRef.current.onExpand) pRef.current.onExpand();
  };
  return mockyUsH('ol', lp, nodesOut);
};

/* ===== AnimatedPresenceList ===== */
var MOCKY_US_LIST_FX = {
  scale: { from: 'scale(0.96)', to: 'scale(0.96)' },
  fade: { from: 'none', to: 'none' },
  slide: { from: 'translateX(-28px)', to: 'translateX(44px)' },
  pop: { from: 'scale(0.8)', to: 'scale(0.9)', spring: [520, 19] }
};
var MOCKY_US_LIST_OWN = { items: 1, children: 1, renderItem: 1, as: 1, gap: 1, effect: 1, itemKey: 1, empty: 1, appear: 1 };
var mockyUsCancel = function (node) {
  try { var a = node.getAnimations ? node.getAnimations() : []; for (var i = 0; i < a.length; i++) a[i].cancel(); } catch (e) {}
};
/* A row of chips, a grid of cards: items side by side. There, a row that
   collapses its HEIGHT leaves its width standing until it is gone and then
   the whole row jumps — so a side-by-side list takes the leaving item out of
   the flow where it stands and lets the others glide into its place. Read
   at each change, not at mount: the Tailwind runtime styles the page a task
   after mount, when every container still computes as a block. */
var mockyUsSideBySide = function (el) {
  try {
    var cs = window.getComputedStyle(el);
    if (cs.display.indexOf('flex') >= 0) return cs.flexDirection.indexOf('row') === 0;
    if (cs.display.indexOf('grid') >= 0) return cs.gridTemplateColumns.split(' ').filter(Boolean).length > 1;
  } catch (e) {}
  return false;
};
/* The same question asked of the classes, for the render that comes before
   any style exists — the server render, the first frame. A row's spacing is
   the container's own gap-*, and the gap prop's padding above every item
   but the first would set a row of chips on a staircase. */
var mockyUsSideClass = function (cls) {
  if (typeof cls !== 'string' || !cls) return false;
  var has = function (re) { return re.test(cls); };
  if (has(/(^|\\s)(inline-)?flex(\\s|$)/)) return !has(/(^|\\s)flex-col(-reverse)?(\\s|$)/);
  return has(/(^|\\s)(inline-)?grid(\\s|$)/) && has(/(^|\\s)grid-cols-([2-9]|1[0-2])(\\s|$)/);
};
/* A column's own spacing, read off its classes: gap-3, gap-y-4, space-y-2,
   gap-[18px]. A model writes "flex flex-col gap-3" for a column out of habit,
   and the rows then carried the gap prop's padding PLUS the class gap — 20 px
   — and, worse, the class gap belongs to no row: a removed row's height glided
   away and then the last 12 px snapped shut when it unmounted. So a column's
   class gap is ADOPTED as the rows' own padding and the container's is set
   to zero inline. Base classes only: md:gap-6 is a breakpoint's, and the
   inline zero neutralises it all the same.
   A divide-y column is spaced by its DIVIDERS: the rule draws a border on
   each <li>, and the default 8 px landed inside it, above the row — every
   row but the first sat 8 px low between its two lines. There the rows' own
   padding is the spacing, and the default is 0. */
var mockyUsColumnGap = function (cls) {
  if (typeof cls !== 'string' || !cls) return null;
  var toks = cls.split(/\\s+/), out = null, divided = false;
  for (var i = 0; i < toks.length; i++) {
    if (/^divide-y(-|$)/.test(toks[i])) divided = true;
    var m = /^(?:gap-y|space-y|gap)-(.+)$/.exec(toks[i]);
    if (!m) continue;
    var v = m[1], px = null;
    if (v === 'px') px = 1;
    else if (/^\\d+(\\.5)?$/.test(v)) px = parseFloat(v) * 4;
    else {
      var a = /^\\[(\\d+(?:\\.\\d+)?)(px|rem)\\]$/.exec(v);
      if (a) px = parseFloat(a[1]) * (a[2] === 'rem' ? 16 : 1);
    }
    if (px != null) out = Math.min(96, px);
  }
  return out == null && divided ? 0 : out;
};
var mockyUsUnpop = function (node) {
  if (!node.__mockyUsPop) return;
  node.__mockyUsPop = false;
  var s = node.style;
  s.position = s.left = s.top = s.width = s.height = s.margin = s.pointerEvents = s.zIndex = '';
};
var AnimatedPresenceList = function (props) {
  var p = props || {};
  var allowed = React.useRef(null);
  if (allowed.current === null) allowed.current = mockyUsMay();
  var nodes = React.useRef({});
  var cache = React.useRef({});
  var order = React.useRef(null);
  var sigRef = React.useRef(null);
  var gone = React.useRef({});
  var box = React.useRef(null);
  var bump = React.useReducer(function (x) { return x + 1; }, 0)[1];
  var sideS = React.useState(false);
  var ids = React.useRef(null);
  if (ids.current === null) ids.current = typeof WeakMap === 'function' ? new WeakMap() : false;
  var prevItems = React.useRef(null);

  /* AnimatePresence's own shape — keyed elements as children, no items — is
     what a brief that says "exit animation" invites, and it drew an EMPTY
     list. Elements written as children are the rows, as they are; with items
     beside them they still win, because they are what was written to show. */
  var kids = p.children != null && typeof p.children !== 'function' ? React.Children.toArray(p.children) : [];
  var items = kids.length ? kids : Array.isArray(p.items) ? p.items : [];
  var render = kids.length ? null : typeof p.children === 'function' ? p.children : typeof p.renderItem === 'function' ? p.renderItem : null;
  var Tag = typeof p.as === 'string' && p.as ? p.as : 'ul';
  var ItemTag = Tag === 'ul' || Tag === 'ol' ? 'li' : 'div';
  var fx = MOCKY_US_LIST_FX[p.effect] || MOCKY_US_LIST_FX.scale;
  var animate = allowed.current === true;
  var side = sideS[0] || mockyUsSideClass(p.className);
  var classGap = side ? null : mockyUsColumnGap(p.className);
  var gap = p.gap != null && p.gap !== '' ? mockyUsNum(p.gap, 0, 96, 8) : classGap != null ? classGap : 8;

  var keys = mockyUsAssignKeys(items, prevItems.current, ids.current || null, p.itemKey, mockyUsContentKey, true), live = {};
  for (var i = 0; i < items.length; i++) {
    live[keys[i]] = 1;
    cache.current[keys[i]] = { item: items[i], index: i };
  }
  var sig = keys.join('\\n');
  /* Only a change in the KEYS moves rows. Re-rendered for anything else — a
     keystroke in the page's own input — the list measured every row twice
     and restarted every glide in flight with a fresh duration. */
  var changed = sigRef.current !== null && sig !== sigRef.current;
  var rendered = animate && order.current
    ? mockyUsMerge(order.current, keys).filter(function (k) { return live[k] || !gone.current[k]; })
    : keys;
  /* Where focus is, if it is in a row that is about to leave: read NOW,
     because a still list unmounts that row in this very commit and the
     browser drops focus to <body> before any effect runs. */
  var leaving = null;
  if (changed && order.current) {
    var act = mockyUsActive();
    for (var lf = 0; lf < order.current.length && !leaving; lf++) {
      var lk = order.current[lf];
      if (live[lk]) continue;
      var linfo = mockyUsFocusInfo(nodes.current[lk], act);
      if (linfo) leaving = { k: lk, info: linfo };
    }
  }
  /* FLIP, first half: where each row is on screen NOW, before this render
     moves it. Read here because a function component has no snapshot hook,
     and by the layout effect the DOM has already moved. */
  var before = null, boxH = null;
  /* The ROW's top, not the <li>'s: a first row carries no gap above it, so
     when the first row changes, an <li> moves by one gap while its content
     stays exactly where it was. */
  if (animate && order.current && changed) {
    before = {};
    for (var nk in nodes.current) { var nd = nodes.current[nk], nr = nd && nd.firstChild && nd.firstChild.firstChild; if (nr && nd.isConnected) { var br = nr.getBoundingClientRect(); before[nk] = { x: br.left, y: br.top }; } }
    if (box.current && box.current.isConnected) boxH = box.current.getBoundingClientRect().height;
  }

  var rows = rendered.map(function (k, idx) {
    var c = cache.current[k];
    var child = render ? render(c.item, c.index) : c.item != null && typeof c.item === 'object' && !React.isValidElement(c.item) ? String(c.item.label || c.item.title || c.item.name || c.item.text || '') : c.item;
    /* The row IS the <li>: a model that returns its own <li> keeps every
       class and handler, inside a <div>, instead of a list item in a list item. */
    if (ItemTag === 'li' && child && child.type === 'li') child = React.createElement('div', child.props);
    return mockyUsH(ItemTag, {
      key: k,
      ref: function (n) { if (n) nodes.current[k] = n; else delete nodes.current[k]; },
      'data-mocky-key': k,
      /* In a column the row's padding is the only spacing (space-y's margin
         zeroed), and a flex column may not squeeze a row nor hold it at its
         content height while it collapses: overflow clip is not a scroll
         container, so min-height:auto would stop the collapse short. */
      style: side ? { listStyle: 'none' } : { listStyle: 'none', marginTop: 0, minHeight: 0, flexShrink: 0 }
    },mockyUsH('div', { style: side ? { height: '100%' } : { paddingTop: idx === 0 ? 0 : gap } }, mockyUsH('div', { 'data-mocky-row': '', style: side ? { height: '100%' } : undefined }, child)));
  });
  if (!rows.length && p.empty != null) {
    rows = [mockyUsH(ItemTag, { key: '__mocky-empty', style: { listStyle: 'none', animation: animate && order.current ? 'mocky-us-fade 280ms ease-out both' : undefined } }, p.empty)];
  }

  mockyUsLayout(function () {
    /* The keys of what was COMMITTED: a render React threw away must not
       become the "last time" the next one is matched against. */
    prevItems.current = items.map(function (it, j) { return { item: it, key: keys[j] }; });
    var prev = order.current;
    order.current = rendered.filter(function (k) { return !gone.current[k]; });
    for (var g in gone.current) if (order.current.indexOf(g) < 0) { delete gone.current[g]; delete cache.current[g]; }
    for (var ck in cache.current) if (!live[ck] && order.current.indexOf(ck) < 0) delete cache.current[ck];
    sigRef.current = sig;
    var measuredSide = box.current ? mockyUsSideBySide(box.current) : false;
    /* Only ever upgraded: a container read before its stylesheet arrived is
       a block, and must not undo what its classes already said. */
    if (measuredSide && !sideS[0]) sideS[1](true);
    /* Focus first, before a leaving row turns inert, and in EVERY mode: it
       lived in the animated exit once, and "Sans animation" or reduced
       motion — the keyboard users, mostly — lost focus to <body>. */
    if (leaving && prev) {
      try {
        var at = prev.indexOf(leaving.k), dest = null;
        for (var j = at + 1; j < prev.length && !dest; j++) if (live[prev[j]] && nodes.current[prev[j]]) dest = nodes.current[prev[j]];
        for (var j2 = at - 1; j2 >= 0 && !dest; j2--) if (live[prev[j2]] && nodes.current[prev[j2]]) dest = nodes.current[prev[j2]];
        var fto = mockyUsFocusPick(dest, leaving.info);
        if (!fto && box.current) { box.current.setAttribute('tabindex', '-1'); fto = box.current; }
        var cur = mockyUsActive();
        if (fto && (!cur || cur === document.body || (nodes.current[leaving.k] && nodes.current[leaving.k].contains(cur)))) fto.focus({ preventScroll: true });
      } catch (e) {}
    }
    if (!animate) return;
    var can = function (n) { return n && typeof n.animate === 'function'; };
    var rowOf = function (n) { return n.firstChild && n.firstChild.firstChild; };
    var clipY = function (n, on) {
      if (on) { n.style.overflow = 'hidden'; n.style.overflowX = 'visible'; n.style.overflowY = 'clip'; }
      else { n.style.overflow = ''; n.style.overflowX = ''; n.style.overflowY = ''; }
    };
    /* A divide-y list draws its lines as borders on OUR rows, and a border is
       not a height: a row collapsed to 0 kept its 1 px line beside its
       neighbour's — two parallel rules until it unmounted. So the borders
       travel with the height, and when the FIRST row comes or goes, the line
       its neighbour gains or loses at that instant (the rule skips a first
       child) travels too. */
    var bw = function (n, side) { try { return parseFloat(window.getComputedStyle(n)[side]) || 0; } catch (e) { return 0; } };
    /* The width alone is not enough: Chrome draws any border between 0 and
       1 px as a full pixel, so a line shrinking with its row stayed whole
       until its last frame. Its COLOUR goes first, faster than the row. */
    var fadeLine = function (n, edge, out, delay) {
      var prop = 'border' + edge + 'Color', c;
      try { c = window.getComputedStyle(n)[prop]; } catch (e) { return null; }
      var kf = [{}, {}];
      kf[out ? 0 : 1][prop] = c; kf[out ? 1 : 0][prop] = 'transparent';
      return n.animate(kf, { duration: out ? 170 : 260, easing: out ? 'ease-out' : 'ease-in', delay: delay, fill: out ? 'forwards' : 'backwards' });
    };
    var undiv = function (gk) {
      for (var dk in nodes.current) {
        var dn = nodes.current[dk], dv = dn && dn.__mockyUsDiv;
        if (dv && (dv.k === gk || rendered.indexOf(dv.k) < 0)) { for (var da = 0; da < dv.a.length; da++) { try { if (dv.a[da]) dv.a[da].cancel(); } catch (e) {} } dn.__mockyUsDiv = null; }
      }
    };
    undiv(null);
    var hm = mockyUsEase(400, 40);
    var sp = fx.spring ? mockyUsEase(fx.spring[0], fx.spring[1]) : mockyUsEase(380, 36);
    var side = measuredSide || mockyUsSideClass(p.className);
    /* Opacity and transform only: no size, so nothing around the row moves. */
    var arrive = function (row, delay, fromO) {
      row.animate([{ opacity: fromO == null ? 0 : fromO }, { opacity: 1 }], { duration: 220, easing: 'ease-out', delay: delay + 40, fill: 'backwards' });
      if (fx.from !== 'none' && fromO == null) row.animate([{ transform: fx.from }, { transform: 'none' }], { duration: sp.ms, easing: sp.easing, delay: delay + 20, fill: 'backwards' });
    };
    /* The first row has no gap above it. When IT comes or goes, the gap below
       it appears or vanishes at the same instant on its neighbour — so the
       row carries a negative margin of one gap through its own travel, and
       the sum moves as one. */
    var enter = function (node, first, hasNext, delay, fromH, fromO, nextNode) {
      var row = rowOf(node);
      if (side) { if (row) arrive(row, delay, fromO); return; }
      var h = node.offsetHeight;
      clipY(node, true);
      var kf = [{ height: (fromH || 0) + 'px' }, { height: h + 'px' }];
      if (first && hasNext && !fromH) { kf[0].marginBottom = -gap + 'px'; kf[1].marginBottom = '0px'; }
      if (!fromH) {
        var bt = bw(node, 'borderTopWidth'), bb = bw(node, 'borderBottomWidth');
        if (bt) { kf[0].borderTopWidth = '0px'; kf[1].borderTopWidth = bt + 'px'; fadeLine(node, 'Top', false, delay + 60); }
        if (bb) { kf[0].borderBottomWidth = '0px'; kf[1].borderBottomWidth = bb + 'px'; fadeLine(node, 'Bottom', false, delay + 60); }
        var nb = first && nextNode && !bt ? bw(nextNode, 'borderTopWidth') : 0;
        if (nb) { nextNode.animate([{ borderTopWidth: '0px' }, { borderTopWidth: nb + 'px' }], { duration: hm.ms, easing: hm.easing, delay: delay, fill: 'backwards' }); fadeLine(nextNode, 'Top', false, delay + 60); }
      }
      var a = node.animate(kf, { duration: hm.ms, easing: hm.easing, delay: delay, fill: 'backwards' });
      a.onfinish = a.oncancel = function () { if (!node.__mockyUsOut) clipY(node, false); };
      if (row) arrive(row, delay, fromO);
    };
    var exit = function (node, k, first, hasNext, geo, nextNode) {
      node.__mockyUsOut = true;
      node.setAttribute('aria-hidden', 'true');
      node.inert = true;
      var row = rowOf(node);
      if (side && geo) {
        /* Out of the flow at the very place it was drawn (measured before
           any item was taken out), so the others can take it while it fades. */
        mockyUsCancel(node);
        if (row) mockyUsCancel(row);
        node.__mockyUsPop = true;
        var s = node.style;
        s.position = 'absolute'; s.left = geo.l + 'px'; s.top = geo.t + 'px'; s.width = geo.w + 'px'; s.height = geo.h + 'px'; s.margin = '0'; s.pointerEvents = 'none'; s.zIndex = '1';
        var pa = (row || node).animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: fx.to === 'none' ? 'scale(0.96)' : fx.to }], { duration: 220, easing: 'cubic-bezier(0.4,0,1,1)', fill: 'forwards' });
        pa.onfinish = function () { gone.current[k] = 1; bump(); };
        return;
      }
      var h = node.getBoundingClientRect().height;
      mockyUsCancel(node);
      if (row) mockyUsCancel(row);
      clipY(node, true);
      if (row) row.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: fx.to }], { duration: 200, easing: 'cubic-bezier(0.4,0,1,1)', fill: 'forwards' });
      var kf = [{ height: h + 'px' }, { height: '0px' }];
      if (first && hasNext) { kf[0].marginBottom = '0px'; kf[1].marginBottom = -gap + 'px'; }
      var ot = bw(node, 'borderTopWidth'), ob = bw(node, 'borderBottomWidth');
      if (ot) { kf[0].borderTopWidth = ot + 'px'; kf[1].borderTopWidth = '0px'; fadeLine(node, 'Top', true, 0); }
      if (ob) { kf[0].borderBottomWidth = ob + 'px'; kf[1].borderBottomWidth = '0px'; fadeLine(node, 'Bottom', true, 0); }
      var nt = first && nextNode && !ot ? bw(nextNode, 'borderTopWidth') : 0;
      if (nt) nextNode.__mockyUsDiv = { k: k, a: [fadeLine(nextNode, 'Top', true, 0), nextNode.animate([{ borderTopWidth: nt + 'px' }, { borderTopWidth: '0px' }], { duration: 300, easing: 'cubic-bezier(0.4,0,0.2,1)', delay: 80, fill: 'forwards' })] };
      var a = node.animate(kf, { duration: 300, easing: 'cubic-bezier(0.4,0,0.2,1)', delay: 80, fill: 'forwards' });
      a.onfinish = function () { gone.current[k] = 1; bump(); };
    };
    if (!prev) {
      /* The rows come in one after the other, in the places they already
         hold: growing their heights at load slid the whole page below them
         down for half a second. The stagger is capped, or row thirty of a
         long feed would wait two seconds to be readable. */
      if (p.appear) rendered.forEach(function (k, n) { var rw = nodes.current[k] && rowOf(nodes.current[k]); if (can(rw)) arrive(rw, Math.min(n, 10) * 45); });
      return;
    }
    if (!changed) return;
    var had = {};
    for (var a = 0; a < prev.length; a++) had[prev[a]] = 1;
    var stay = [], geos = {};
    if (side) {
      /* Every leaving item measured BEFORE the first one is taken out of the
         flow: measured one after the other, the second would be read in the
         row the first had already left. The container becomes the
         reference box for that, unless it already is one. */
      try { if (box.current && window.getComputedStyle(box.current).position === 'static') box.current.style.position = 'relative'; } catch (e) {}
      for (var q = 0; q < rendered.length; q++) {
        var qn = nodes.current[rendered[q]];
        if (live[rendered[q]] || !can(qn) || qn.__mockyUsOut) continue;
        var qs = window.getComputedStyle(qn);
        geos[rendered[q]] = { l: qn.offsetLeft - (parseFloat(qs.marginLeft) || 0), t: qn.offsetTop - (parseFloat(qs.marginTop) || 0), w: qn.offsetWidth, h: qn.offsetHeight };
      }
    }
    for (var r = 0; r < rendered.length; r++) {
      var k = rendered[r], node = nodes.current[k];
      if (!can(node)) { if (!live[k]) { gone.current[k] = 1; bump(); } continue; }
      var first = r === 0, hasNext = r < rendered.length - 1;
      /* The neighbour that becomes, or stops being, the first row — only a
         live one: a leaving neighbour's lines are already its own exit's. */
      var nextK = hasNext ? rendered[r + 1] : null, nextNode = nextK && live[nextK] && can(nodes.current[nextK]) && !nodes.current[nextK].__mockyUsOut ? nodes.current[nextK] : null;
      if (live[k]) {
        if (!had[k]) enter(node, first, hasNext, 0, null, null, nextNode);
        else if (node.__mockyUsOut) {
          /* Came back while leaving: from where it is, not from nothing. */
          var hNow = node.getBoundingClientRect().height, rw = rowOf(node), oNow = rw ? parseFloat(window.getComputedStyle(rw).opacity) : 1;
          mockyUsCancel(node); if (rw) mockyUsCancel(rw);
          mockyUsUnpop(node);
          undiv(k);
          node.__mockyUsOut = false; node.removeAttribute('aria-hidden'); node.inert = false;
          enter(node, false, false, 0, side ? null : hNow, oNow);
        } else stay.push(k);
      } else if (!node.__mockyUsOut) exit(node, k, first, hasNext, geos[k], nextNode);
    }
    /* FLIP, second half: every write above is done; read the new places in
       one pass, then send each row from where it was. */
    if (!before) return;
    /* A grid that loses its last row: its items glide, but the box itself
       would shrink at once and the page below it jump. (A column needs none
       of this — its rows' own heights carry it.) */
    if (side && boxH != null && can(box.current)) {
      if (box.current.__mockyUsH) { box.current.__mockyUsH.cancel(); box.current.__mockyUsH = null; }
      var nowH = box.current.getBoundingClientRect().height;
      if (Math.abs(nowH - boxH) > 1) box.current.__mockyUsH = box.current.animate([{ height: boxH + 'px' }, { height: nowH + 'px' }], { duration: hm.ms, easing: hm.easing });
    }
    for (var s = 0; s < stay.length; s++) { var sn = nodes.current[stay[s]]; if (sn.__mockyUsFlip) { sn.__mockyUsFlip.cancel(); sn.__mockyUsFlip = null; } }
    /* Both axes: a wrapping row of chips closes its gap sideways. */
    var tops = stay.map(function (k) { var rr = rowOf(nodes.current[k]); var b = rr ? rr.getBoundingClientRect() : { left: 0, top: 0 }; return { x: b.left, y: b.top }; });
    var mv = mockyUsEase(380, 34);
    for (var t = 0; t < stay.length; t++) {
      var was = before[stay[t]];
      if (was == null) continue;
      var dx = was.x - tops[t].x, dy = was.y - tops[t].y;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      var fn = nodes.current[stay[t]];
      fn.__mockyUsFlip = fn.animate([{ transform: 'translate(' + dx + 'px, ' + dy + 'px)' }, { transform: 'none' }], { duration: mv.ms, easing: mv.easing });
    }
  });

  var rest = {};
  for (var pk in p) if (!MOCKY_US_LIST_OWN[pk]) rest[pk] = p[pk];
  /* A column's spacing is its rows' own (see mockyUsColumnGap): a flex or
     grid gap here would stand between rows that no longer exist. */
  if (!side) rest.style = Object.assign({}, p.style, { rowGap: 0 });
  rest.ref = box;
  return React.createElement(Tag, rest, rows);
};

/* ===== AnimatedNotifications ===== */
var mockyUsNoteIcon = function (icon, color) {
  if (icon == null || icon === false || icon === '') return null;
  var tile = { flex: 'none', position: 'relative', width: 38, height: 38, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', fontSize: 18, fontWeight: 600, lineHeight: 1 };
  if (color) { tile.background = color; tile.color = '#fff'; }
  var inner = typeof icon === 'string' && (icon.indexOf('http') === 0 || icon.charAt(0) === '/' || icon.indexOf('data:') === 0)
    ? mockyUsH('img', { src: icon, alt: '', style: { width: '100%', height: '100%', objectFit: 'cover' } })
    : mockyUsH('span', { style: { position: 'relative', display: 'inline-flex' } }, icon);
  return mockyUsH('span', { 'aria-hidden': true, style: tile }, color ? null : mockyUsTint(0.1), inner);
};
var mockyUsNoteBody = function (it, api, labels, surface) {
  var x = mockyUsH('button', {
    type: 'button', className: 'mocky-us-x mocky-us-btn', 'aria-label': labels.dismiss, tabIndex: api.faded ? -1 : 0,
    onClick: function (e) { e.stopPropagation(); api.dismiss({ x: 1 }); },
    onPointerDown: function (e) { e.stopPropagation(); },
    style: Object.assign({ position: 'absolute', top: -8, left: -8, width: 22, height: 22, borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, cursor: 'pointer', zIndex: 2 },
      surface ? { background: 'var(--mocky-us-bg)', color: 'var(--mocky-us-fg)', border: '1px solid var(--mocky-us-line)', boxShadow: mockyUsStill() ? 'none' : '0 2px 6px rgba(0,0,0,0.18)' } : { background: 'inherit', color: 'inherit', border: '1px solid rgba(127,127,127,0.3)' })
  }, mockyUsCloseIcon(11));
  /* The card's own button comes first in the tab order and lies over the
     words; the × is last in the DOM and above it, so it stays clickable. */
  return mockyUsH('div', { style: { position: 'relative', display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px' } },
    api.hit ? mockyUsH('button', api.hit) : null,
    mockyUsNoteIcon(it.icon, it.color),
    mockyUsH('div', { style: { flex: 1, minWidth: 0 } },
      mockyUsH('div', { style: { display: 'flex', alignItems: 'baseline', gap: 8 } },
        mockyUsH('div', { style: { flex: 1, minWidth: 0, fontWeight: 600, fontSize: 14, lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, it.title),
        it.time != null ? mockyUsH('div', { style: { flex: 'none', fontSize: 12, opacity: 0.55, fontVariantNumeric: 'tabular-nums' } }, it.time) : null),
      it.body != null ? mockyUsH('div', { style: { marginTop: 2, fontSize: 14, lineHeight: 1.35, opacity: 0.8, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } }, it.body) : null),
    x);
};
var mockyUsPlain = function (node) {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(mockyUsPlain).join('');
  if (node.props) return mockyUsPlain(node.props.children);
  return '';
};
/* What a notification SAYS. It keys an item that has no id — by content,
   not by index: with index keys, a page that drops the dismissed item hands
   its key to the next one, which then vanished as "already dismissed".
   Never its TIME: "2 min" becoming "3 min" is the same notification, and with
   the time in it a lock screen whose clock re-rendered every minute brought
   back every card that had been dismissed. */
var mockyUsNoteSig = function (it) {
  if (it == null || typeof it !== 'object') return String(it);
  return [mockyUsPlain(it.title), mockyUsPlain(it.body), typeof it.icon === 'string' ? it.icon : ''].join('');
};
var mockyUsNoteKey = function (it) {
  return it != null && typeof it === 'object' && it.id == null && it.key == null ? 'c:' + mockyUsNoteSig(it) : null;
};
/* Which dismissed cards still hide something. A key the page has dropped is
   forgotten (the common "id: xs.length + 1" push re-uses it, and the new note
   never showed). A key the page still sends stays dismissed while it says the
   same — and an id the PAGE gave always does (its signature is the constant
   "#id"): the page named it, and only the page can say it is another one. Pure. */
var mockyUsPrune = function (dismissed, sigs) {
  var out = {}, changed = false;
  for (var k in dismissed) {
    if (sigs[k] !== undefined && sigs[k] === dismissed[k]) out[k] = dismissed[k];
    else changed = true;
  }
  return changed ? out : dismissed;
};
var AnimatedNotifications = function (props) {
  var p = props || {};
  var allowed = React.useRef(null);
  if (allowed.current === null) allowed.current = mockyUsMay();
  var ds = React.useState({});
  var dismissed = ds[0], setDismissed = ds[1];
  var es = React.useState(!!p.defaultExpanded);
  var box = React.useRef(null);
  var leaveT = React.useRef(0);
  var pRef = React.useRef(p);
  pRef.current = p;
  mockyUsUseScheme(box, p.scheme, function (n) { return n.parentElement || n; }, true);
  React.useEffect(function () { return function () { clearTimeout(leaveT.current); }; }, []);

  var all = (Array.isArray(p.items) ? p.items : []).filter(function (x) { return x != null; });
  var keyed = [], sigs = {};
  for (var i = 0; i < all.length; i++) {
    var k = mockyUsKey(all[i], i, mockyUsNoteKey);
    while (sigs[k] !== undefined) k = k + '~';
    sigs[k] = mockyUsNoteKey(all[i]) == null && mockyUsPlainObj(all[i]) ? '#id' : mockyUsNoteSig(all[i]);
    if (dismissed[k] !== sigs[k]) keyed.push({ k: k, it: all[i] });
  }
  var sigKey = Object.keys(sigs).map(function (x) { return x + '' + sigs[x]; }).join('');
  React.useEffect(function () {
    setDismissed(function (d) { return mockyUsPrune(d, sigs); });
  }, [sigKey]);
  var n = keyed.length;
  var controlled = typeof p.expanded === 'boolean';
  var expanded = n > 1 && (controlled ? p.expanded : es[0]);
  var setExp = function (v) {
    clearTimeout(leaveT.current);
    if (!controlled) es[1](v);
    if (pRef.current.onExpandedChange) pRef.current.onExpandedChange(v);
  };
  var labels = Object.assign({ expand: 'Show all', collapse: 'Show less', dismiss: 'Dismiss' }, p.labels);
  var surface = p.cardClassName ? null : mockyUsSurface('card');
  var hover = p.expandOn === 'hover';

  var entries = keyed.map(function (x) {
    return {
      key: x.k,
      label: [mockyUsPlain(x.it.title), mockyUsPlain(x.it.body), mockyUsPlain(x.it.time)].filter(Boolean).join(', '),
      onOpen: p.onOpen ? function () { pRef.current.onOpen(x.it); } : null,
      render: function (api) { return mockyUsNoteBody(x.it, api, labels, surface); }
    };
  });
  var onDismiss = function (k) {
    var hit = null;
    for (var j = 0; j < keyed.length; j++) if (keyed[j].k === k) hit = keyed[j].it;
    if (!hit) return;
    var sig = sigs[k];
    setDismissed(function (d) { var o = Object.assign({}, d); o[k] = sig; return o; });
    if (n <= 2) setExp(false);
    if (pRef.current.onDismiss && hit) pRef.current.onDismiss(hit.id != null ? hit.id : k, hit);
  };

  var header = (p.title != null || n > 1) ? mockyUsH('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12, minHeight: 28 } },
    p.title != null ? mockyUsH('div', { style: { fontWeight: 600, fontSize: 15, letterSpacing: '-0.01em' } }, p.title) : mockyUsH('span'),
    n > 1 ? mockyUsH('button', {
      type: 'button', className: 'mocky-us-btn', 'aria-expanded': expanded,
      onClick: function () { setExp(!expanded); },
      style: { position: 'relative', border: 0, background: 'transparent', color: 'inherit', font: 'inherit', fontSize: 12.5, fontWeight: 500, padding: '5px 11px', borderRadius: 999, cursor: 'pointer', whiteSpace: 'nowrap' }
    }, mockyUsTint(0.1), mockyUsH('span', { style: { position: 'relative' } }, expanded ? labels.collapse : labels.expand + ' (' + n + ')')) : null) : null;

  var own = { items: 1, title: 1, labels: 1, expandOn: 1, defaultExpanded: 1, expanded: 1, onExpandedChange: 1, onDismiss: 1, onOpen: 1, scheme: 1, cardClassName: 1, empty: 1, className: 1, style: 1 };
  var rest = {};
  for (var pk in p) if (!own[pk]) rest[pk] = p[pk];
  return mockyUsH('section', Object.assign(rest, {
    ref: box,
    className: p.className,
    'aria-label': rest['aria-label'] || (typeof p.title === 'string' ? p.title : 'Notifications'),
    style: Object.assign(mockyUsVars(p.scheme === 'dark'), { position: 'relative' }, p.style),
    'data-scheme': p.scheme === 'dark' ? 'dark' : 'light',
    onPointerEnter: hover ? function (e) { if (e.pointerType !== 'touch') setExp(true); } : undefined,
    onPointerLeave: hover ? function (e) { if (e.pointerType === 'touch') return; clearTimeout(leaveT.current); leaveT.current = setTimeout(function () { setExp(false); }, 260); } : undefined
  }),
    header,
    mockyUsH(mockyUsStackView, {
      entries: entries, animate: allowed.current, dir: 1, expanded: expanded, focusable: true,
      opts: { peeks: 2, peek: 10, step: 0.05, max: Infinity, gap: 10 },
      radius: 18, surface: surface, cardClass: p.cardClassName,
      enter: function () { return 'translateY(-14px) scale(0.92)'; },
      onDismiss: onDismiss,
      onExpand: function () { setExp(true); },
      onEscape: function () { if (expanded) setExp(false); },
      listProps: { style: { cursor: !expanded && n > 1 ? 'pointer' : undefined } }
    }),
    /* A floor for a pile nobody gave a width. A card's title is clipped with
       an ellipsis, so its narrowest is an icon and three letters, and a
       shrink-to-fit parent — "absolute left-1/2" on a phone, whose available
       width is HALF the phone — took exactly that. In flow, invisible, no
       height: it widens the pile only where nothing else decided, and
       max-width keeps it inside any box narrower than itself. */
    mockyUsH('div', { 'aria-hidden': true, 'data-mocky-us-sizer': '', style: { width: 288, maxWidth: '100%', height: 0, overflow: 'hidden', visibility: 'hidden', pointerEvents: 'none' } }),
    !n && p.empty != null ? mockyUsH('div', { style: { animation: allowed.current ? 'mocky-us-fade 280ms ease-out both' : undefined } }, p.empty) : null);
};

/* ===== Toasts ===== */
/* One store per page, outside React, so animatedToast() works from any
   onClick — and before any toaster exists: the toasts wait in the list. */
var mockyUsToasts = { list: [], subs: [], toasters: [], seq: 0, auto: null };
var mockyUsToastEmit = function () {
  var s = mockyUsToasts.subs.slice();
  for (var i = 0; i < s.length; i++) { try { s[i](); } catch (e) {} }
};
var mockyUsToastOwner = function () {
  var T = mockyUsToasts.toasters;
  for (var i = 0; i < T.length; i++) if (!T[i].auto) return T[i];
  return T[0] || null;
};
/* A page that calls animatedToast() and forgot <AnimatedToaster /> still gets
   its toasts: a toaster mounts itself, and steps aside as soon as the page's
   own one appears. */
var mockyUsToastAuto = function () {
  try {
    var S = mockyUsToasts;
    if (S.toasters.length || S.auto || typeof window === 'undefined' || !window.ReactDOM || !document.body) return;
    S.auto = 'pending';
    setTimeout(function () {
      try {
        if (S.toasters.length) { S.auto = null; return; }
        var el = document.createElement('div');
        el.setAttribute('data-mocky-toaster', 'auto');
        document.body.appendChild(el);
        var node = React.createElement(AnimatedToaster, { __auto: true });
        if (window.ReactDOM.createRoot) window.ReactDOM.createRoot(el).render(node);
        else window.ReactDOM.render(node, el);
        S.auto = el;
      } catch (e) { S.auto = null; }
    }, 30);
  } catch (e) {}
};
var animatedToast = function (input, more) {
  try {
    var S = mockyUsToasts;
    var o = input != null && typeof input === 'object' && !React.isValidElement(input) ? Object.assign({}, input, more) : Object.assign({ title: input }, more);
    var tone = o.tone || o.type || o.variant;
    tone = MOCKY_US_TONES.indexOf(tone) >= 0 ? tone : 'neutral';
    var id = o.id != null ? String(o.id) : 'toast-' + (++S.seq);
    var t = {
      id: id,
      title: o.title != null ? o.title : o.message,
      description: o.description,
      action: o.action && o.action.label != null ? o.action : null,
      tone: tone,
      icon: o.icon,
      duration: tone === 'loading' ? Infinity : typeof o.duration === 'number' && o.duration > 0 ? o.duration : null,
      onDismiss: typeof o.onDismiss === 'function' ? o.onDismiss : null,
      v: 0
    };
    var at = -1;
    for (var i = 0; i < S.list.length; i++) if (S.list[i].id === id) at = i;
    if (at >= 0) { t.v = S.list[at].v + 1; S.list = S.list.slice(); S.list[at] = t; }
    else S.list = [t].concat(S.list).slice(0, 30);
    mockyUsToastEmit();
    mockyUsToastAuto();
    return id;
  } catch (e) { return null; }
};
animatedToast.dismiss = function (id) {
  try {
    var S = mockyUsToasts, out = [], keep = [];
    for (var i = 0; i < S.list.length; i++) (id == null || S.list[i].id === String(id) ? out : keep).push(S.list[i]);
    if (!out.length) return;
    S.list = keep;
    mockyUsToastEmit();
    for (var j = 0; j < out.length; j++) if (out[j].onDismiss) { try { out[j].onDismiss(out[j].id); } catch (e) {} }
  } catch (e) {}
};
(function () {
  var tones = ['success', 'error', 'warning', 'info', 'loading'];
  tones.forEach(function (tone) {
    animatedToast[tone] = function (m, o) { return animatedToast(m, Object.assign({}, o, { tone: tone })); };
  });
})();

var MOCKY_US_POSITIONS = ['bottom-right', 'bottom-center', 'bottom-left', 'top-right', 'top-center', 'top-left'];
var mockyUsToastBody = function (t, api, labels, moving, custom) {
  var toned = t.tone === 'success' || t.tone === 'error' || t.tone === 'warning' || t.tone === 'info';
  var icon = t.icon != null ? t.icon : mockyUsToneIcon(t.tone, moving);
  return mockyUsH('div', { style: { display: 'flex', alignItems: 'flex-start', gap: 11, padding: '13px 12px 13px 15px', fontSize: 14, lineHeight: 1.4 } },
    icon ? mockyUsH('span', { 'aria-hidden': true, style: { flex: 'none', display: 'inline-flex', width: 18, height: 18, marginTop: 1, color: toned ? 'var(--mocky-us-' + t.tone + ')' : 'inherit' } }, icon) : null,
    mockyUsH('div', { style: { flex: 1, minWidth: 0, paddingTop: 0 } },
      t.title != null ? mockyUsH('div', { style: { fontWeight: 600, overflowWrap: 'anywhere' } }, t.title) : null,
      t.description != null ? mockyUsH('div', { style: { marginTop: 2, fontSize: 13, opacity: 0.7, overflowWrap: 'anywhere' } }, t.description) : null),
    t.action ? mockyUsH('button', {
      type: 'button', className: 'mocky-us-btn', tabIndex: api.faded ? -1 : 0,
      onClick: function (e) { e.stopPropagation(); try { if (typeof t.action.onClick === 'function') t.action.onClick(e); } catch (er) { console.error(er); } api.dismiss(null); },
      style: { flex: 'none', alignSelf: 'center', position: 'relative', border: 0, borderRadius: 7, padding: '5px 10px', font: 'inherit', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
        background: custom ? 'transparent' : 'var(--mocky-us-inv)', color: custom ? 'inherit' : 'var(--mocky-us-invfg)' }
    }, custom ? mockyUsTint(0.12) : null, mockyUsH('span', { style: { position: 'relative' } }, t.action.label)) : null,
    mockyUsH('button', {
      type: 'button', className: 'mocky-us-btn', 'aria-label': labels.dismiss, tabIndex: api.faded ? -1 : 0,
      onClick: function (e) { e.stopPropagation(); api.dismiss({ x: 1 }); },
      onPointerDown: function (e) { e.stopPropagation(); },
      style: { flex: 'none', alignSelf: 'flex-start', width: 22, height: 22, marginTop: -1, borderRadius: 6, border: 0, padding: 0, background: 'transparent', color: 'inherit', opacity: 0.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }
    }, mockyUsCloseIcon(13)));
};
var AnimatedToaster = function (props) {
  var p = props || {};
  var S = mockyUsToasts;
  var me = React.useRef(null);
  if (!me.current) me.current = { auto: !!p.__auto };
  var allowed = React.useRef(null);
  if (allowed.current === null) allowed.current = mockyUsMay();
  var bump = React.useReducer(function (x) { return x + 1; }, 0)[1];
  var hov = React.useState(false);
  var foc = React.useState(false);
  var pin = React.useState(false);
  var hid = React.useState(false);
  var region = React.useRef(null);
  var timers = React.useRef({});
  var outside = React.useRef(null);
  var host = React.useState(false);

  mockyUsLayout(function () {
    host[1](true);
    S.toasters.push(me.current);
    S.subs.push(bump);
    mockyUsToastEmit();
    return function () {
      S.toasters = S.toasters.filter(function (x) { return x !== me.current; });
      S.subs = S.subs.filter(function (x) { return x !== bump; });
      if (S.auto && S.auto !== 'pending' && me.current.auto) S.auto = null;
      mockyUsToastEmit();
    };
  }, []);
  React.useEffect(function () {
    var on = function () { hid[1](!!document.hidden); };
    document.addEventListener('visibilitychange', on);
    return function () { document.removeEventListener('visibilitychange', on); };
  }, []);

  var position = MOCKY_US_POSITIONS.indexOf(p.position) >= 0 ? p.position : 'bottom-right';
  var dir = position.indexOf('top') === 0 ? 1 : -1;
  var owner = mockyUsToastOwner();
  var mine = !owner || owner === me.current;
  /* The auto toaster is born for a toast that already exists: drawn empty
     first, that toast arrives as a newcomer and gets its entrance. */
  var list = mine && (host[0] || !me.current.auto) ? S.list : [];
  var max = Math.round(mockyUsNum(p.max, 1, 10, 3));
  var paused = hov[0] || foc[0] || pin[0] || hid[0];
  var expanded = list.length > 1 && (p.expand === true || hov[0] || foc[0] || pin[0]);
  var dur = mockyUsNum(p.duration, 1000, 60000, 4000);
  /* Light or dark from what is under the corner the toasts come out of —
     the region itself takes no pointer, so the point finds the page. */
  mockyUsUseScheme(region, p.scheme, function () {
    var x = position.indexOf('left') > 0 ? 4 : position.indexOf('center') > 0 ? window.innerWidth / 2 : window.innerWidth - 4;
    var y = dir > 0 ? 4 : window.innerHeight - 4;
    return document.elementFromPoint(x, y) || document.body;
    /* A new value once portalled: the region is a NEW node then, and the
       scheme painted on the old one would wait 120 ms for the next read. */
  }, list.length > 0 ? (host[0] ? 2 : 1) : 0);
  var listKey = list.map(function (t) { return t.id + ':' + t.v; }).join('|');

  /* The clock of each toast runs only while nobody is reading the pile: under
     the pointer, with focus inside, or in a hidden tab, it stops where it is. */
  /* Only a toast somebody can SEE is on the clock: the ones past max wait,
     their time intact, instead of expiring unseen behind the pile. */
  React.useEffect(function () {
    if (paused) return;
    var now = Date.now(), T = timers.current, live = {};
    list.forEach(function (t) { live[t.id] = 1; });
    list.slice(0, max).forEach(function (t) {
      var d = t.duration != null ? t.duration : dur;
      if (!isFinite(d)) { delete T[t.id]; return; }
      var r = T[t.id];
      if (!r || r.v !== t.v) r = T[t.id] = { left: d, v: t.v };
      r.since = now;
      r.h = setTimeout(function () { animatedToast.dismiss(t.id); }, Math.max(0, r.left));
    });
    for (var id in T) if (!live[id]) delete T[id];
    return function () {
      var n = Date.now();
      for (var id2 in T) if (T[id2].h) { clearTimeout(T[id2].h); T[id2].h = 0; T[id2].left -= n - T[id2].since; }
    };
  }, [paused, listKey, dur, max]);
  /* An empty pile holds nothing open: focus that ended on it must not keep
     the NEXT toast's clock stopped for ever. */
  React.useEffect(function () { if (!list.length && foc[0]) foc[1](false); }, [list.length, foc[0]]);

  React.useEffect(function () {
    if (!pin[0]) return;
    var off = function (e) { if (region.current && !region.current.contains(e.target)) pin[1](false); };
    document.addEventListener('pointerdown', off);
    return function () { document.removeEventListener('pointerdown', off); };
  }, [pin[0]]);

  if (!mine) return null;
  var labels = Object.assign({ region: 'Notifications', dismiss: 'Dismiss' }, p.labels);
  var custom = !!p.toastClassName;
  var moving = allowed.current && !mockyUsStill();
  var entries = list.map(function (t) {
    return { key: t.id, render: function (api) { return mockyUsToastBody(t, api, labels, moving, custom); } };
  });
  var offset = mockyUsNum(p.offset, 0, 120, 24);
  var width = mockyUsNum(p.width, 240, 640, 360);
  var rs = Object.assign(mockyUsVars(p.scheme === 'dark'), { position: 'fixed', zIndex: 2147483000, width: 'min(' + width + 'px, calc(100vw - ' + (offset * 2) + 'px))', pointerEvents: 'none', fontSize: 14 });
  rs[dir > 0 ? 'top' : 'bottom'] = offset;
  if (position.indexOf('left') > 0) rs.left = offset;
  else if (position.indexOf('center') > 0) { rs.left = '50%'; rs.transform = 'translateX(-50%)'; }
  else rs.right = offset;

  var out = mockyUsH('section', { ref: region, 'aria-label': labels.region, className: p.className, style: Object.assign(rs, p.style), 'data-mocky-toaster': position, 'data-scheme': p.scheme === 'dark' ? 'dark' : 'light' },
    mockyUsH(mockyUsStackView, {
      entries: entries, animate: allowed.current, dir: dir, expanded: expanded, focusable: false,
      opts: { peeks: Math.min(2, max - 1), peek: 12, step: 0.05, max: max, gap: 12 },
      radius: 12, surface: custom ? null : mockyUsSurface('bg'), cardClass: p.toastClassName,
      enter: function () { return 'translateY(' + (-dir * 110) + '%) scale(0.98)'; },
      onDismiss: function (k) { animatedToast.dismiss(k); },
      onExpand: function () { pin[1](true); },
      onEscape: function (k) { animatedToast.dismiss(k); },
      /* The last toast gone under the keyboard: back to whatever the reader
         was on before entering the region (the button that raised it, often),
         not parked on an empty list that then counts as "focused". */
      focusOut: function () { var o = outside.current; try { return o && o.isConnected && o.focus ? o : null; } catch (e) { return null; } },
      listProps: {
        'aria-live': 'polite', 'aria-relevant': 'additions text',
        style: { pointerEvents: list.length ? 'auto' : 'none' },
        onPointerEnter: function (e) { if (e.pointerType !== 'touch') hov[1](true); },
        onPointerLeave: function (e) { if (e.pointerType !== 'touch') hov[1](false); },
        /* KEYBOARD focus holds the pile open and its clocks stopped. A mouse
           that clicked "Undo" also leaves focus inside — on the next toast's
           button — and the pile then stayed spread, its timers frozen, long
           after the pointer had gone. */
        onFocus: function (e) {
          var rel = e.relatedTarget;
          if (rel && region.current && !region.current.contains(rel)) outside.current = rel;
          if (e.target === e.currentTarget) { foc[1](false); return; }
          var kb = true; try { kb = e.target.matches(':focus-visible'); } catch (er) {} if (kb) foc[1](true);
        },
        onBlur: function (e) { if (!e.currentTarget.contains(e.relatedTarget)) foc[1](false); }
      }
    }));
  /* Portalled to <body>: "fixed" is fixed to the viewport only until an
     ancestor has a transform, a filter or will-change — then that box is the
     containing block, and a model's "transform scale-100" card held the
     toasts inside it, a bottom-right corner below the fold. Only once
     mounted: a server render cannot portal, and the first frame of a
     capture is a server render. The auto toaster already lives in its own
     node on <body>. */
  var portal = host[0] && !me.current.auto && typeof ReactDOM !== 'undefined' && ReactDOM && ReactDOM.createPortal && typeof document !== 'undefined' && document.body;
  return portal ? ReactDOM.createPortal(out, document.body) : out;
};
`

export const UI_STACKS_COMPONENTS: CapabilityComponent[] = [
  {
    name: 'AnimatedPresenceList',
    signature: '<AnimatedPresenceList items={todos} effect="slide" gap={8} className="…" empty={<p>Nothing left</p>}>{(todo) => <div className="…">…</div>}</AnimatedPresenceList>',
    description:
      'A list whose rows ANIMATE IN AND OUT when the page changes the array it owns: an added item grows in, a removed one collapses away while the rows below close the gap, a moved one glides to its new place. For a to-do list, a cart, a feed, search results. `items` + a child FUNCTION (item, index) returning the row\'s content is the normal shape; give every item a stable `id` (or itemKey="sku", or a function) — an id-less row, a plain string included, keeps the key it was first given, so editing it in place (setItems(items.map(…))) is safe; a whole array swapped for another (a tab) plays out and in. AnimatePresence-style keyed elements as children also work: they are the rows, and `items` is then ignored. The list draws each <li> itself (as="ul" default, "ol" or "div"), so return a <div>, not an <li>. The page keeps the array in useState and removes with setItems(items.filter(…)): the list holds the leaving row long enough to animate it. ' +
      `\`effect\`: ${quoted(ANIMATED_PRESENCE_LIST_EFFECTS)} — scale is the default, slide comes in from the left and leaves to the right (a task done, an item deleted), pop is springy (chips, small cards). ` +
      '`gap` is the space between the rows of a VERTICAL list in px (default 8; a gap-* or space-y-* class on the column is read as that value; with divide-y it is 0 — pad the rows, py-3). Side by side — className="flex flex-wrap gap-2" (chips) or "grid grid-cols-3 gap-4" (cards) — the class gap spaces them, and a leaving item fades while the others slide into its place. `empty` is shown when the array is empty; `appear` brings the first rows in one by one at load. Not for a list that never changes (a plain map) nor for an entrance on scroll (<Animated>).',
    tags: ['list', 'todo', 'cart', 'feed', 'presence', 'exit', 'add', 'remove'],
  },
  {
    name: 'AnimatedNotifications',
    signature: '<AnimatedNotifications title="Notifications" className="w-full max-w-sm" items={[{ id: 1, icon: "💬", color: "#22c55e", title: "Léa", body: "On se voit à 19 h ?", time: "2 min" }]} labels={{ expand: "Tout voir", collapse: "Réduire", dismiss: "Ignorer" }} />',
    description:
      'An iOS-style PILE of notifications. Collapsed, the first item is the front card and the next two peek out behind it, smaller; a click (or hovering, with expandOn="hover") spreads the pile into a list, and the header button folds it back. Each card is dismissed by swiping it sideways, by its × (on hover) or with Delete, and the pile re-settles. `items` is REQUIRED, newest FIRST: { id, title, body, time, icon (an emoji, a letter, an image URL or a node), color (the icon tile\'s background) }. Dismissing works on its own; `onDismiss(id, item)` lets the page drop it too, `onOpen(item)` fires on a click once spread. `labels` in the page\'s language. ' +
      `\`scheme\`: ${quoted(UI_STACKS_SCHEMES)} — auto reads the page behind it. \`cardClassName\` replaces the card surface (an opaque card, light or dark). With no width of its own it takes its box's, at least 288 px. A handful of items on a phone screen or in a dashboard corner — a long inbox is an AnimatedPresenceList.`,
    tags: ['notification', 'stack', 'ios', 'pile', 'dismiss', 'swipe'],
  },
  {
    name: 'AnimatedToaster',
    signature: '<AnimatedToaster position="bottom-right" duration={4000} labels={{ region: "Notifications", dismiss: "Fermer" }} />',
    description:
      'Where toasts appear: render it ONCE, anywhere in the page — it draws itself on the body, fixed to a corner of the screen, whatever its parent. ' +
      `\`position\`: ${quoted(ANIMATED_TOASTER_POSITIONS)} — bottom-right by default. ` +
      'Toasts pile up newest in front with the older ones peeking behind, spread into a list under the pointer or the focus, and leave after `duration` ms (default 4000; the clock stops while the pile is hovered or focused, or the tab hidden). Swipe sideways, × or Escape dismisses one. `max` shown at once (3), `expand` keeps them spread, `scheme` as above, `toastClassName` replaces the toast surface. Read out politely to screen readers.',
    tags: ['toast', 'snackbar', 'notification', 'sonner', 'feedback'],
  },
  {
    name: 'animatedToast',
    signature: 'animatedToast({ title: "Enregistré", description: "Vos changements sont en ligne", tone: "success", action: { label: "Annuler", onClick: undo } })',
    description:
      'Shows a toast from ANY event handler — onClick, onSubmit, a timeout — never during render. `animatedToast("Copied")`, or the options `title`, `description`, `action` { label, onClick } (dismisses after), `duration` ms, `id`, and ' +
      `\`tone\`: ${quoted(ANIMATED_TOAST_TONES)} — loading spins and stays until replaced. ` +
      'Calling it again with the SAME `id` updates that toast in place: a "loading" toast that becomes "success" when the work is done. Returns the id; `animatedToast.dismiss(id)` removes one, with no id all of them. Shortcuts: animatedToast.success(title, options), .error, .warning, .info, .loading. Never throws, even before <AnimatedToaster /> has mounted.',
    tags: ['toast', 'notify', 'feedback', 'success', 'error'],
  },
]
