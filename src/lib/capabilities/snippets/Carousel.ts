import type { CapabilityComponent } from '../types'

/**
 * The carousel family: a finished carousel, a gallery that opens its pictures
 * full-screen, and a graduated value picker (the "exposure dial" of a camera
 * app, which motion.dev files under carousels because it IS one: a strip that
 * is flicked and snaps).
 *
 * WHY A HIGH-LEVEL COMPONENT AND NOT A TRACK
 *
 * Interact's `useGlideTrack` is the low-level answer, and it is right for a
 * custom 3D shelf. For the ordinary carousel it leaves the model to write the
 * part that goes wrong every time: the transform of each slide from a float
 * position, slides-per-view with a gap, a seamless loop, dots, autoplay that
 * stops when it should, labels for screen readers. A model that is handed a
 * hook writes forty lines of arithmetic around it; a model handed
 * `<AnimatedCarousel items={…} loop autoplay />` writes one line.
 *
 * WHY THIS PACK OWNS ITS TRACK INSTEAD OF REQUIRING 'interact'
 *
 * Three things the glide track does that a carousel must not: its arrow keys
 * listen on `window` (two carousels on a page would both turn, and so would a
 * shelf beside them), it counts in whole steps with no notion of a slide's
 * width, gap or slides-per-view, and it eases exponentially, so a flick's
 * velocity is lost at the moment of release instead of carried into the snap.
 * Requiring it would also prepend the 1,100 lines of Interact and Interact3D to
 * every screen with a carousel. The physics here is a spring that keeps its
 * velocity, measured in slides, with the keyboard scoped to the carousel.
 *
 * WHERE EVERY SLIDE IS, WITHOUT MEASURING
 *
 * Each slide sits in the same grid cell and is translated by
 * `calc(X * (100% + gap))`: a percentage of a translate is a percentage of the
 * slide's OWN width, so X slides away is exact at every size, on the first
 * frame, in a server render and in a capture, before anything has been
 * measured. A loop is the same arithmetic with X wrapped, over enough copies
 * that the wrap always happens off screen.
 *
 * THE STILL CONTRACT
 *
 * "Sans animation", reduced motion, a hidden document and a capture frame are
 * decided once, at mount (the hooks trap: every hook runs on every render).
 * Under any of them nothing moves by itself: autoplay never starts, and every
 * change a visitor asks for — an arrow, a dot, a drag released, a picture
 * opened — arrives at once instead of travelling. The resting state is what the
 * first render draws, so a still is never half a slide.
 *
 * ASCII only in the source (French words are \u escapes): it is a string that
 * `sanitizeSource` runs over, and it is diffed in reviews.
 */

/** The closed vocabularies, restated for the card and held to the source by the tests. */
export const CAROUSEL_EFFECTS = ['slide', 'scale', 'coverflow', 'fade', 'arc'] as const
export const CAROUSEL_PAGINATIONS = ['dots', 'dots-scale', 'count', 'bar', 'none'] as const
export const CAROUSEL_ARROWS = ['below', 'sides', 'none'] as const
export const CAROUSEL_ALIGNS = ['start', 'center'] as const

export const CAROUSEL_EXPORTS: string[] = ['AnimatedCarousel', 'AnimatedLightbox', 'AnimatedRuler']

export const CarouselSource = `/* ---------- carousel: shared ---------- */
var MOCKY_CA_EFFECTS = ['slide', 'scale', 'coverflow', 'fade', 'arc'];
var MOCKY_CA_PAGINATIONS = ['dots', 'dots-scale', 'count', 'bar', 'none'];
var MOCKY_CA_ARROWS = ['below', 'sides', 'none'];
var MOCKY_CA_ALIGNS = ['start', 'center'];
/* How many slides an effect shows when the page did not say: a coverflow of
   one full-width slide is a slide that turns, not an album wall. */
var MOCKY_CA_PV = { slide: 1, scale: 1.25, coverflow: 3, fade: 1, arc: 2 };
var MOCKY_CA_BREAKS = [['sm', 640], ['md', 768], ['lg', 1024], ['xl', 1280], ['2xl', 1536]];
var MOCKY_CA_WORDS = {
  en: { carousel: 'Carousel', slide: 'Slide', of: 'of', prev: 'Previous slide', next: 'Next slide', pick: 'Choose a slide', pause: 'Pause the slideshow', play: 'Play the slideshow', where: 'Position in the carousel', open: 'Open the picture', viewer: 'Picture viewer', close: 'Close', zoomIn: 'Zoom in', zoomOut: 'Zoom out', prevPic: 'Previous picture', nextPic: 'Next picture', pics: 'Pictures', value: 'Value' },
  fr: { carousel: 'Carrousel', slide: 'Diapositive', of: 'sur', prev: 'Diapositive pr\\u00e9c\\u00e9dente', next: 'Diapositive suivante', pick: 'Choisir une diapositive', pause: 'Mettre le d\\u00e9filement en pause', play: 'Relancer le d\\u00e9filement', where: 'Position dans le carrousel', open: "Ouvrir l'image", viewer: "Visionneuse d'images", close: 'Fermer', zoomIn: 'Agrandir', zoomOut: 'R\\u00e9duire', prevPic: 'Image pr\\u00e9c\\u00e9dente', nextPic: 'Image suivante', pics: 'Images', value: 'Valeur' }
};
var mockyCaWords = function (lang) {
  return MOCKY_CA_WORDS[String(lang || '').slice(0, 2).toLowerCase() === 'fr' ? 'fr' : 'en'];
};
/* The page's language, for the controls' spoken names. A generated page rarely
   sets one, so the card also offers \`lang\`. */
var mockyCaPageLang = function (el) {
  try {
    var at = el && el.closest ? el.closest('[lang]') : null;
    return (at && at.getAttribute('lang')) || (typeof document !== 'undefined' && document.documentElement.lang) || '';
  } catch (e) { return ''; }
};
var mockyCaMay = function () {
  try {
    if (typeof window === 'undefined') return false;
    if (window.__mockyAnimations === false || window.__mockyStill) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  } catch (e) { return false; }
  return true;
};
var mockyCaNum = function (v, lo, hi, d) {
  var n = typeof v === 'number' ? v : parseFloat(v);
  return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};
var mockyCaPick = function (list, v, d) { return list.indexOf(v) >= 0 ? v : d; };
var mockyCaWrap = function (x, n) { return ((x % n) + n) % n; };
/* The signed distance d brought into (-n/2, n/2]: on a loop the NEAREST copy is
   the one that counts. */
var mockyCaNear = function (d, n) { return d - n * Math.round(d / n); };
var mockyCaRange = function (n) { var out = []; for (var i = 0; i < n; i++) out.push(i); return out; };
var mockyCaId = function (raw) { return 'mca' + String(raw).replace(/[^A-Za-z0-9_-]/g, ''); };
var mockyCaPerView = function (pv, width, d) {
  if (pv && typeof pv === 'object') {
    var out = mockyCaNum(pv.base, 1, 8, d);
    for (var i = 0; i < MOCKY_CA_BREAKS.length; i++) {
      var b = MOCKY_CA_BREAKS[i];
      if (width >= b[1] && pv[b[0]] != null) out = mockyCaNum(pv[b[0]], 1, 8, out);
    }
    return out;
  }
  return mockyCaNum(pv, 1, 8, d);
};
/* The names a model writing blind reaches for instead of \`src\`. With only
   \`src\` accepted, \`{ image, name }\` items were all dropped and the carousel
   was an empty box of zero height that nobody could see had failed. */
var mockyCaWarned = false;
var MOCKY_CA_SRC_KEYS = ['src', 'image', 'img', 'url', 'photo', 'picture', 'imageUrl', 'imageSrc'];
var mockyCaItems = function (raw) {
  if (!Array.isArray(raw)) return null;
  var out = [], lost = 0;
  for (var i = 0; i < raw.length; i++) {
    var it = raw[i];
    if (typeof it === 'string' && it) { out.push({ src: it }); continue; }
    if (!it || typeof it !== 'object') { lost++; continue; }
    var src = '';
    for (var k = 0; k < MOCKY_CA_SRC_KEYS.length && !src; k++) {
      var v = it[MOCKY_CA_SRC_KEYS[k]];
      if (typeof v === 'string' && v) src = v;
      else if (v && typeof v === 'object' && typeof v.src === 'string' && v.src) src = v.src;
    }
    if (!src) { lost++; continue; }
    if (it.src === src && (it.alt != null || it.name == null)) out.push(it);
    else out.push(Object.assign({}, it, { src: src, alt: it.alt != null ? it.alt : (typeof it.name === 'string' ? it.name : it.alt) }));
  }
  /* Once per page: the list is read on every render. */
  if (lost && !mockyCaWarned) { mockyCaWarned = true; try { console.warn('[carousel] ' + lost + ' item(s) without a picture were skipped: give each one a "src".'); } catch (e) {} }
  return out;
};
/* Tailwind's names for the ratios a model reaches for. Anything else that is
   not a ratio is refused here: passed to CSS, "square" or "auto" was dropped
   as invalid, every picture (absolutely positioned) left its figure 0 px tall,
   and the carousel showed nothing but its arrows. */
var MOCKY_CA_NAMED_ASPECTS = { square: '1 / 1', video: '16 / 9', portrait: '3 / 4' };
var mockyCaAspect = function (a) {
  if (typeof a === 'number' && isFinite(a) && a > 0) return String(a);
  if (typeof a !== 'string') return '4 / 3';
  var s = a.trim().toLowerCase().replace(/^aspect-/, '').replace(/^\\[(.*)\\]$/, '$1');
  if (MOCKY_CA_NAMED_ASPECTS.hasOwnProperty(s)) return MOCKY_CA_NAMED_ASPECTS[s];
  var m = /^(\\d*\\.?\\d+)\\s*(?:[\\/:]\\s*(\\d*\\.?\\d+))?$/.exec(s);
  if (!m) return '4 / 3';
  var w = parseFloat(m[1]), h = m[2] != null ? parseFloat(m[2]) : 1;
  return w > 0 && h > 0 ? (m[2] != null ? w + ' / ' + h : String(w)) : '4 / 3';
};
var mockyCaRatio = function (a) {
  var parts = String(mockyCaAspect(a)).split('/');
  var r = parts.length === 2 ? parseFloat(parts[0]) / parseFloat(parts[1]) : parseFloat(parts[0]);
  return isFinite(r) && r > 0 ? r : 4 / 3;
};
var mockyCaRect = function (r) { return { x: r.left, y: r.top, w: r.width, h: r.height }; };
var mockyCaRadius = function (el) {
  try { return parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0; } catch (e) { return 0; }
};
var mockyCaFocus = function (el) { try { if (el) el.focus({ preventScroll: true }); } catch (e) {} };
var MOCKY_CA_FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),summary,[contenteditable="true"],[tabindex]:not([tabindex="-1"])';
/* The slide that inherits the focus when the one holding it leaves the view:
   the one in view nearest to where the strip is going. \`ins(j)\` says whether
   slide j is in view. -1 when none is. */
var mockyCaHeir = function (pos, c, ins) {
  var best = -1, bd = Infinity;
  for (var j = 0; j < c.m; j++) {
    if (!ins(j)) continue;
    var d = j - pos;
    if (c.loop) d = mockyCaNear(d, c.m);
    if (Math.abs(d) < bd - 1e-9) { bd = Math.abs(d); best = j; }
  }
  return best;
};
var mockyCaStill = function () { try { return typeof window !== 'undefined' && !!window.__mockyStill; } catch (e) { return false; } };
/* A picture cropped to its box. html2canvas ignores object-fit and stretches
   an <img> to the box, so a capture frame gets the same crop as a cover-sized
   background, which it does draw: a square thumbnail of a landscape photo
   came out squashed on the home page before this. */
var mockyCaPicture = function (src, alt, style, extra) {
  if (!mockyCaStill()) return React.createElement('img', Object.assign({ src: src, alt: alt, draggable: false, decoding: 'async', style: Object.assign({ objectFit: 'cover', maxWidth: 'none' }, style) }, extra));
  return React.createElement('div', Object.assign({
    role: alt ? 'img' : undefined, 'aria-label': alt || undefined, 'aria-hidden': alt ? undefined : true,
    style: Object.assign({ backgroundImage: 'url("' + String(src).replace(/"/g, '%22') + '")', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }, style)
  }, extra));
};

/* Everything about where slides stand, from the props and two sizes. Pure:
   the render, the frame loop and the tests all read the same object. */
var mockyCaConfig = function (o) {
  var effect = mockyCaPick(MOCKY_CA_EFFECTS, o.effect, 'slide');
  var n = Math.max(0, Math.floor(o.n || 0));
  var pv = effect === 'fade' ? 1 : mockyCaPerView(o.perView, o.width || 1024, MOCKY_CA_PV[effect]);
  /* An effect is centred on the current slide, whatever was asked: a coverflow
     aligned to the left edge has no left half. */
  var align = effect !== 'slide' ? 'center' : mockyCaPick(MOCKY_CA_ALIGNS, o.align, pv % 1 ? 'center' : 'start');
  var a = align === 'center' ? (pv - 1) / 2 : 0;
  var loop = !!o.loop && n > 1;
  var max = loop ? Infinity : (align === 'center' ? Math.max(0, n - 1) : Math.max(0, n - pv));
  var m = n;
  if (loop) {
    /* Enough copies that a slide jumping from one end to the other is always
       out of sight, even with the page bleeding past the carousel's box. */
    var need = Math.ceil(2 * (pv + 3 + a)) + 1;
    /* But a copy of a CHILD is a second React tree with its own state and its
       own ids: three form steps in a loop were nine, the name typed in step one
       stayed in a hidden copy once the loop came round, and a label's htmlFor
       pointed at an inert twin. Pictures have no state, so only children get
       this. Inside a clipped box a slide only has to wrap where the BOX ends,
       not where a bleeding page would: one instance per child is enough as soon
       as half the ring clears the slides in view, the same slide then moving
       from one side to the other out of sight and keeping everything it holds.
       Not with a bleed (the copies are what shows past the box) nor a
       coverflow (its wall shows three neighbours a side, so a short ring would
       wrap on screen); 0.94 is the arc's own step, 0.35 a slide of margin for
       the scale's inward shift and the arc's tilted corners. */
    if (o.kids && !o.bleed && effect !== 'coverflow') {
      var half = effect === 'fade' ? 1 : Math.max(1 + a, pv - a) / (effect === 'arc' ? 0.94 : 1);
      if (n >= 2 * (half + 0.35)) need = n;
    }
    m = n * Math.max(1, Math.ceil(need / n));
  }
  var gap = mockyCaNum(o.gap, 0, 200, effect === 'coverflow' || effect === 'fade' ? 0 : 16);
  var par = o.parallax === true ? 0.2 : mockyCaNum(o.parallax, 0, 0.5, 0);
  return {
    n: n, m: m, pv: pv, gap: gap, align: align, a: a, loop: loop, effect: effect, max: max,
    positions: n < 1 ? 1 : (loop || align === 'center' ? n : Math.ceil(max - 1e-6) + 1),
    vertical: !!o.vertical, rtl: !!o.rtl && !o.vertical, parallax: par, snap: o.snap !== false,
    flat: !!o.flat, unit: o.unit > 0 ? o.unit : 0, bleed: !!o.bleed,
    size: 'calc((100% - ' + ((pv - 1) * gap).toFixed(2) + 'px) / ' + pv + ')'
  };
};

/* The perspective a live coverflow is seen through, in px. */
var mockyCaDepth = function (c) { return Math.round(Math.max(900, (c.unit || 400) * 3.2)); };
/* What the live, turned slide looks like on the screen, as a flat box: its two
   upright edges projected through the perspective give its left and right, and
   their mean height its height. html2canvas draws no 3D, and the capture used
   to get a hand-tuned flat wall that spread twice as wide as the live one
   (128 to 1152 px against 273 to 1007 on a 1280 px frame) with the neighbours
   over the front slide's edges: a thumbnail of a carousel nobody saw.
   Returns the centre in slides and the two scales. */
var mockyCaFlatten = function (shift, rotDeg, z, sc, c) {
  var u = c.unit || 400, step = u + c.gap, P = mockyCaDepth(c);
  var a = rotDeg * Math.PI / 180, half = u * sc / 2;
  var xc = shift * step;
  var x1 = xc - half * Math.cos(a), z1 = z + half * Math.sin(a);
  var x2 = xc + half * Math.cos(a), z2 = z - half * Math.sin(a);
  var f1 = P / (P - z1), f2 = P / (P - z2);
  var p1 = x1 * f1, p2 = x2 * f2;
  return { shift: (p1 + p2) / 2 / step, along: Math.abs(p2 - p1) / u, across: sc * (f1 + f2) / 2 };
};

/* One slide, d slides away from the current position (a float). */
var mockyCaLook = function (d, c) {
  var e = c.effect, ad = Math.abs(d), sg = d < 0 ? -1 : 1;
  var shift = d, cross = 0, rot = 0, z = 0, sc = 1, op = 1, flatScale = null;
  if (e === 'scale') {
    var k = Math.min(ad, 1);
    sc = 1 - 0.14 * k; op = 1 - 0.42 * k; shift = d - sg * 0.07 * k;
  } else if (e === 'coverflow') {
    /* The first neighbour stands just clear of the front slide, every next
       one tucked half behind the one before: an album wall, not a pile. */
    shift = sg * (Math.min(ad, 1) * 0.8 + Math.max(0, Math.min(ad, 3) - 1) * 0.42);
    rot = Math.max(-1, Math.min(1, d)) * 50;
    /* Pushed back by a share of its own width, so the edge that turns towards
       the viewer never comes out larger than the slide in front. */
    z = -Math.min(ad, 2.5) * (c.unit ? c.unit * 0.5 : 80);
    if (!c.unit) sc = 1 - 0.2 * Math.min(ad, 1);
    op = ad > 2.4 ? Math.max(0, 1 - (ad - 2.4) / 0.5) : 1;
    /* html2canvas draws no 3D: the capture gets the same wall, flattened. */
    if (c.flat) {
      var fl = mockyCaFlatten(shift, rot, z, sc, c);
      shift = fl.shift; rot = 0; z = 0; sc = 1; flatScale = [fl.along, fl.across];
    }
  } else if (e === 'fade') {
    shift = 0; op = Math.max(0, 1 - ad); sc = 1 + 0.05 * Math.min(ad, 1);
  } else if (e === 'arc') {
    var q = Math.min(ad, 3);
    shift = d * 0.94; cross = q * q * 14; rot = d * 6; sc = 1 - Math.min(ad, 2) * 0.08; op = Math.max(0, 1 - q * 0.24);
  }
  var pos = shift + c.a;
  var X = c.rtl ? -pos : pos;
  if (c.rtl) rot = -rot;
  var pct = 'calc(' + X.toFixed(4) + ' * (100% + ' + c.gap + 'px))';
  var t = c.vertical
    ? 'translate3d(' + cross.toFixed(2) + 'px, ' + pct + ', 0)'
    : 'translate3d(' + pct + ', ' + cross.toFixed(2) + 'px, 0)';
  if (z) t += ' translateZ(' + z.toFixed(1) + 'px)';
  if (rot) t += e === 'arc' ? ' rotate(' + rot.toFixed(3) + 'deg)' : (c.vertical ? ' rotateX(' + (-rot).toFixed(3) + 'deg)' : ' rotateY(' + rot.toFixed(3) + 'deg)');
  if (flatScale) {
    if (Math.abs(flatScale[0] - 1) > 1e-4 || Math.abs(flatScale[1] - 1) > 1e-4) t += c.vertical ? ' scale(' + flatScale[1].toFixed(4) + ', ' + flatScale[0].toFixed(4) + ')' : ' scale(' + flatScale[0].toFixed(4) + ', ' + flatScale[1].toFixed(4) + ')';
  } else if (sc !== 1) t += ' scale(' + sc.toFixed(4) + ')';
  var hidden = e === 'fade' ? ad >= 1 : (op <= 0 || pos < -3.5 || pos > c.pv + 2.5);
  var inView = e === 'fade' ? ad < 0.5 : (pos > -0.98 && pos < c.pv - 0.02);
  return {
    transform: t, opacity: Math.round(op * 1000) / 1000, z: e === 'slide' ? 0 : Math.round(100 - ad * 10),
    hidden: hidden, inView: inView && !hidden, full: pos >= -0.01 && pos + 1 <= c.pv + 0.01, pos: pos
  };
};
/* The picture inside a slide moving at its own pace: it lags behind its frame,
   and is scaled just enough that the lag never shows an edge. */
var mockyCaDrift = function (d, c) {
  /* Held at one slide either way: past that the slide is leaving the view and
     a larger lag would only cost a deeper crop on every picture. */
  var k = Math.max(-1, Math.min(1, d)) * c.parallax * 50 * (c.rtl ? 1 : -1);
  var s = (1 + c.parallax).toFixed(3);
  return (c.vertical ? 'translate3d(0,' + k.toFixed(3) + '%,0)' : 'translate3d(' + k.toFixed(3) + '%,0,0)') + ' scale(' + s + ')';
};
/* The position that brings a slide d away fully into view: the least travel
   on a strip aligned to its start, the centre everywhere else. */
var mockyCaBring = function (p, d, lk, c) {
  if (c.align === 'start' && c.effect === 'slide') return lk.pos < 0 ? Math.floor(p + lk.pos + 1e-6) : Math.ceil(p + lk.pos + 1 - c.pv - 1e-6);
  return Math.round(p + d);
};
/* A dot of the scaled pagination, \`dist\` slides from the current one. In a
   window of seven over a longer row, \`edge\` is its place from the window's
   middle (-3..3) and \`more\` = [hidden before, hidden after]: a dot at an edge
   tapers only on a side that has more dots behind it, or the first slide's own
   dot would be drawn as a leftover. */
var mockyCaDot = function (dist, edge, more) {
  var s = 0.34 + 0.66 * Math.exp(-Math.abs(dist) * 0.62);
  if (edge != null) {
    var room = more ? (edge < 0 ? more[0] : more[1]) : 1;
    var taper = Math.max(0, Math.min(1, 3.6 - Math.abs(edge)));
    if (Math.abs(edge) > 3.5) s = 0;
    else s *= 1 - (1 - taper) * Math.max(0, Math.min(1, room));
  }
  return { scale: Math.round(s * 1000) / 1000, opacity: Math.round((0.3 + 0.7 * Math.exp(-Math.abs(dist) * 1.2)) * 1000) / 1000 };
};
/* The scrubber's knob, as fractions of the rail: one wide when every slide is
   in view, a slide's share otherwise. On a loop it wraps round the end. */
var mockyCaKnob = function (p, c) {
  var w = Math.max(0.06, Math.min(1, c.pv / Math.max(1, c.n)));
  if (c.loop) {
    var left = mockyCaWrap(p, c.n) / c.n;
    return { left: left, width: w, wrap: left + w > 1 ? left - 1 : null };
  }
  var f = c.max > 0 ? Math.max(0, Math.min(1, p / c.max)) : 0;
  return { left: f * (1 - w), width: w, wrap: null };
};
/* Where a released drag lands. A flick turns at least one slide from where
   the drag BEGAN, a slow drag lands on the nearest, and a throw never crosses
   more than a view's worth. */
var mockyCaRelease = function (p, v, c, from) {
  var reach = Math.max(1, Math.ceil(c.pv));
  var t = Math.round(p + Math.max(-reach, Math.min(reach, v * 0.24)));
  var f = typeof from === 'number' ? from : Math.round(p);
  if (v > 0.5) t = Math.max(t, f + 1);
  else if (v < -0.5) t = Math.min(t, f - 1);
  return c.loop ? t : Math.max(0, Math.min(c.max, t));
};
/* Past the first or the last slide the strip resists more the further it is
   pulled, and never passes half a slide. */
var mockyCaRubber = function (x) { return (1 - 1 / (x * 0.55 + 1)) * 0.5; };
/* A damped spring, sub-stepped: a frame of 60 ms (a tab coming back) must not
   make a stiff spring explode. Returns true once it is at rest. */
var mockyCaSpring = function (st, target, dt, k, zeta, eps) {
  var c = 2 * Math.sqrt(k) * zeta;
  var steps = Math.max(1, Math.ceil(dt * 240));
  var h = dt / steps;
  for (var i = 0; i < steps; i++) {
    st.v += (-k * (st.x - target) - c * st.v) * h;
    st.x += st.v * h;
  }
  if (Math.abs(st.x - target) < eps && Math.abs(st.v) < eps * 10) { st.x = target; st.v = 0; return true; }
  return false;
};

/* One position in slides, and everything that moves it. The frame loop runs
   only while something moves; drags write the position and ask for one frame. */
var mockyCaEngine = function (h) {
  var s = { p: 0, v: 0, target: 0, from: 0, mode: 'idle', raf: 0, last: 0 };
  var stop = function () { if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; } s.last = 0; };
  var frame = function (now) {
    s.raf = 0;
    var dt = s.last ? Math.min(0.064, (now - s.last) / 1000) : 1 / 60;
    s.last = now;
    var c = h.cfg(), done = false;
    if (s.mode === 'spring') {
      var st = { x: s.p, v: s.v };
      done = mockyCaSpring(st, s.target, dt, 210, 1, 0.0004);
      s.p = st.x; s.v = st.v;
    } else if (s.mode === 'free') {
      s.v *= Math.exp(-dt / 0.38);
      s.p += s.v * dt;
      if (!c.loop && (s.p < 0 || s.p > c.max)) { s.target = s.p < 0 ? 0 : c.max; s.mode = 'spring'; }
      else if (Math.abs(s.v) < 0.04) { s.target = s.p; done = true; }
    } else done = s.mode !== 'drag';
    if (done) {
      s.mode = 'idle'; s.v = 0; s.last = 0;
      /* Far from home after many turns: move back by whole loops, so the
         numbers never grow until a float loses the fraction. */
      if (c.loop && c.m && Math.abs(s.p) > c.m * 2) { var sh = c.m * Math.round(s.p / c.m); s.p -= sh; s.target -= sh; }
    }
    h.paint();
    if (!done && s.mode !== 'drag') s.raf = requestAnimationFrame(frame);
    if (done) h.settle();
  };
  var kick = function () { if (!s.raf) s.raf = requestAnimationFrame(frame); };
  var clampT = function (t) { var c = h.cfg(); return c.loop ? t : Math.max(0, Math.min(c.max, t)); };
  var api = {
    s: s,
    place: function (t) { stop(); s.p = s.target = clampT(t); s.v = 0; s.mode = 'idle'; },
    jump: function (t) { api.place(t); h.paint(); h.settle(); },
    hold: function () { stop(); s.mode = 'idle'; s.target = s.p; s.v = 0; },
    to: function (t, v) {
      t = clampT(t);
      if (!h.may()) { api.jump(t); return; }
      s.target = t;
      if (typeof v === 'number') s.v = v;
      s.mode = 'spring';
      kick();
    },
    go: function (i) {
      var c = h.cfg();
      if (!c.loop) { api.to(i); return; }
      var cur = s.mode === 'spring' ? s.target : Math.round(s.p);
      api.to(cur + mockyCaNear(i - mockyCaWrap(cur, c.n), c.n));
    },
    step: function (d) { api.to((s.mode === 'spring' ? s.target : Math.round(s.p)) + d); },
    dragStart: function () { stop(); s.mode = 'drag'; s.v = 0; s.from = Math.round(s.p); },
    dragTo: function (raw) {
      var c = h.cfg(), p = raw;
      if (!c.loop) { if (raw < 0) p = -mockyCaRubber(-raw); else if (raw > c.max) p = c.max + mockyCaRubber(raw - c.max); }
      s.p = p; s.target = p;
      kick();
    },
    release: function (v) {
      var c = h.cfg();
      v = v || 0;
      s.mode = 'idle';
      if (c.snap) { api.to(mockyCaRelease(s.p, v, c, s.from), v); return; }
      if (!h.may()) { api.jump(s.p); return; }
      s.v = v; s.mode = 'free';
      kick();
    }
  };
  return api;
};

var MOCKY_CA_CSS = '.mocky-ca-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:40px;height:40px;border-radius:9999px;border:0;padding:0;margin:0;color:inherit;background:rgba(127,127,127,.16);cursor:pointer;transition:background-color .2s,opacity .2s,transform .2s;-webkit-tap-highlight-color:transparent}' +
  '.mocky-ca-btn:disabled{opacity:.3;cursor:default}' +
  '.mocky-ca-btn:not(:disabled):active{transform:scale(.92)}' +
  '@media (hover:hover){.mocky-ca-btn:not(:disabled):hover{background:rgba(127,127,127,.28)}}' +
  '.mocky-ca-glass{background:rgba(255,255,255,.88);color:#111;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}' +
  '@media (hover:hover){.mocky-ca-glass:not(:disabled):hover{background:#fff}}' +
  '.mocky-ca-night{background:rgba(255,255,255,.12);color:#fff}' +
  '@media (hover:hover){.mocky-ca-night:not(:disabled):hover{background:rgba(255,255,255,.24)}}' +
  '.mocky-ca-dot{display:inline-flex;align-items:center;justify-content:center;flex:none;border:0;margin:0;padding:6px;background:none;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
  '.mocky-ca-thumb{flex:none;border:0;padding:0;margin:0;overflow:hidden;cursor:pointer;color:inherit;background:rgba(127,127,127,.16);transition:opacity .3s,transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .3s;-webkit-tap-highlight-color:transparent}' +
  '@media (hover:hover){.mocky-ca-thumb[aria-current=false]:hover{opacity:.85!important}}' +
  '.mocky-ca-strip{scrollbar-width:none}.mocky-ca-strip::-webkit-scrollbar{display:none}' +
  '.mocky-ca-gthumb img{transition:transform .6s cubic-bezier(.2,.8,.2,1)}' +
  '@media (hover:hover){.mocky-ca-gthumb:hover img{transform:scale(1.045)}}' +
  '.mocky-ca-rail,.mocky-ca-knob{transition:height .2s,margin-top .2s}' +
  '.mocky-ca-bar:hover .mocky-ca-rail,.mocky-ca-bar:hover .mocky-ca-knob,.mocky-ca-bar[data-active] .mocky-ca-rail,.mocky-ca-bar[data-active] .mocky-ca-knob{height:6px;margin-top:-3px}' +
  ':where(.mocky-ca-pic){border-radius:16px;background:rgba(127,127,127,.14)}' +
  ':where(.mocky-ca-root,.mocky-ca-grid,.mocky-ca-ruler){width:100%;box-sizing:border-box}' +
  '.mocky-ca-btn:focus-visible,.mocky-ca-dot:focus-visible,.mocky-ca-thumb:focus-visible,.mocky-ca-bar:focus-visible,.mocky-ca-dial:focus-visible,.mocky-ca-gthumb:focus-visible,.mocky-ca-view:focus-visible{outline:2px solid currentColor;outline-offset:3px}' +
  '.mocky-ca-open:focus-visible{outline:3px solid #fff;outline-offset:-7px;box-shadow:inset 0 0 0 10px rgba(0,0,0,.28)}' +
  '@keyframes mocky-ca-ring{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}';
/* Once per document, at load: focus rings and hover states cannot be inline. */
(function () {
  try {
    if (typeof document === 'undefined' || document.getElementById('mocky-ca-css')) return;
    var st = document.createElement('style');
    st.id = 'mocky-ca-css';
    st.textContent = MOCKY_CA_CSS;
    document.head.appendChild(st);
  } catch (e) {}
})();

var MOCKY_CA_PATHS = {
  prev: 'M15 6l-6 6 6 6', next: 'M9 6l6 6-6 6', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M18 6L6 18', zoomIn: 'M10.5 7.5v6M7.5 10.5h6M15.2 15.2L20 20', zoomOut: 'M7.5 10.5h6M15.2 15.2L20 20',
  pause: 'M9 6.5v11M15 6.5v11', play: 'M9 6.6v10.8l8.4-5.4z'
};
/* Right to left, "previous" points right: the other chevron is drawn rather
   than this one mirrored. A scaleX(-1) on the <svg> was right live and wrong
   in every thumbnail, html2canvas drawing the svg without its transform. */
var mockyCaIconName = function (name, flip) {
  return flip && (name === 'prev' || name === 'next') ? (name === 'prev' ? 'next' : 'prev') : name;
};
var MockyCaIcon = function (props) {
  var name = mockyCaIconName(props.name, props.flip);
  return React.createElement('svg', {
    width: props.size || 20, height: props.size || 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    strokeWidth: name === 'pause' ? 2.4 : 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
    style: { display: 'block' }
  },
    name === 'zoomIn' || name === 'zoomOut' ? React.createElement('circle', { cx: 10.5, cy: 10.5, r: 6 }) : null,
    React.createElement('path', { d: MOCKY_CA_PATHS[name], fill: name === 'play' ? 'currentColor' : 'none' })
  );
};

/* A number that rolls to its next value, in the direction the carousel went. */
var MockyCaRoll = function (props) {
  var v = String(props.value);
  var st = React.useState(function () { return { cur: v, old: null, dir: 1, k: 0 }; });
  var s = st[0], set = st[1];
  if (s.cur !== v) { s = { cur: v, old: s.cur, dir: props.dir < 0 ? -1 : 1, k: s.k + 1 }; set(s); }
  var inRef = React.useRef(null), outRef = React.useRef(null);
  React.useLayoutEffect(function () {
    if (s.old == null) return;
    var k = s.k;
    var done = function () { set(function (x) { return x.k === k ? { cur: x.cur, old: null, dir: x.dir, k: x.k } : x; }); };
    var a = inRef.current, b = outRef.current;
    if (!props.may || !a || !a.animate) { done(); return; }
    var ease = 'cubic-bezier(.2,.8,.2,1)';
    a.animate([{ transform: 'translateY(' + 70 * s.dir + '%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: ease });
    var out = b && b.animate ? b.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(' + -70 * s.dir + '%)', opacity: 0 }], { duration: 260, easing: ease, fill: 'forwards' }) : null;
    if (out) out.finished.then(done, done); else done();
  }, [s.k]);
  return React.createElement('span', { style: { display: 'inline-grid', overflow: 'hidden', verticalAlign: 'bottom' } },
    React.createElement('span', { key: 'n' + s.k, ref: inRef, style: { gridArea: '1 / 1' } }, s.cur),
    s.old != null ? React.createElement('span', { key: 'o' + s.k, ref: outRef, 'aria-hidden': true, style: { gridArea: '1 / 1' } }, s.old) : null
  );
};

/* ---------- AnimatedCarousel ---------- */

var AnimatedCarousel = function (props) {
  var P = props || {};
  var items = mockyCaItems(P.items);
  var kids = items ? [] : React.Children.toArray(P.children);
  var n = items ? items.length : kids.length;

  var allowed = React.useRef(null);
  if (allowed.current === null) allowed.current = mockyCaMay();
  var rootRef = React.useRef(null), viewRef = React.useRef(null), barRef = React.useRef(null);
  var stripRef = React.useRef(null), dotsRef = React.useRef(null);
  var slideEls = React.useRef([]), figEls = React.useRef([]), driftEls = React.useRef([]), dotEls = React.useRef([]), knobEls = React.useRef([]);
  var propsRef = React.useRef(P);
  propsRef.current = P;
  var boxSt = React.useState(function () {
    var w = 1024;
    try { w = window.innerWidth || 1024; } catch (e) {}
    return { vw: w, unit: 0 };
  });
  var box = boxSt[0], setBox = boxSt[1];
  var pageSt = React.useState(null);
  var page = pageSt[0], setPage = pageSt[1];
  var dragSt = React.useState(false);
  var dragging = dragSt[0], setDragging = dragSt[1];
  var heldSt = React.useState({ user: false, hover: false, focus: false, off: false, hidden: false });
  var held = heldSt[0], setHeld = heldSt[1];
  var lbSt = React.useState(null);
  var lb = lbSt[0], setLb = lbSt[1];
  var viewId = mockyCaId(React.useId());

  var flat = false;
  try { flat = !!window.__mockyStill; } catch (e) {}
  var rtl = P.dir ? P.dir === 'rtl' : !!(page && page.rtl);
  var L = mockyCaWords(P.lang || (page ? page.lang : mockyCaPageLang(null)));
  var c = mockyCaConfig({
    n: n, effect: P.effect, perView: P.perView, width: box.vw, gap: P.gap, align: P.align, loop: P.loop,
    vertical: P.vertical, rtl: rtl, parallax: P.parallax, snap: P.snap,
    flat: flat, unit: box.unit, bleed: P.bleed, kids: !items
  });
  var cfgRef = React.useRef(c);
  cfgRef.current = c;
  /* Every slide already in view (three items, four per view) leaves nothing
     to move to: one dot and two greyed arrows under a strip that cannot move
     read as a broken carousel. A loop still turns, so it keeps them. */
  var movable = n > 1 && (c.loop || c.positions > 1);
  var pagination = movable ? mockyCaPick(MOCKY_CA_PAGINATIONS, P.pagination, 'dots') : 'none';
  var pgRef = React.useRef(pagination);
  pgRef.current = pagination;
  var arrows = movable ? mockyCaPick(MOCKY_CA_ARROWS, P.arrows, 'below') : 'none';
  var lightbox = !!(P.lightbox && items && items.length);

  var paintRef = React.useRef(null);
  var engRef = React.useRef(null);
  if (!engRef.current) {
    engRef.current = mockyCaEngine({
      cfg: function () { return cfgRef.current; },
      paint: function () { if (paintRef.current) paintRef.current(); },
      settle: function () {},
      may: function () { return allowed.current === true && !(typeof document !== 'undefined' && document.hidden); }
    });
    var i0 = Math.round(mockyCaNum(P.index != null ? P.index : P.defaultIndex, 0, Math.max(0, n - 1), 0));
    engRef.current.place(i0);
  }
  var eng = engRef.current, s = eng.s;

  var viewOf = function () {
    var cc = cfgRef.current;
    var pos = s.mode === 'spring' ? s.target : s.p;
    var i = cc.loop ? mockyCaWrap(Math.round(pos), cc.n || 1) : Math.max(0, Math.min(cc.positions - 1, Math.round(pos)));
    return { i: i, atStart: !cc.loop && pos <= 0.001, atEnd: !cc.loop && pos >= cc.max - 0.001 };
  };
  var viewSt = React.useState(viewOf);
  var view = viewSt[0], setView = viewSt[1];
  var lastView = React.useRef(view);
  var rollDir = React.useRef(1);

  paintRef.current = function () {
    var cc = cfgRef.current;
    var els = slideEls.current;
    /* A layer per slide only while the strip moves, and only for the slides
       that can be seen: on every slide at all times, a loop of twelve pictures
       three to a view kept twenty-four picture-sized layers alive per carousel. */
    var moving = s.mode !== 'idle';
    var orphan = false;
    for (var j = 0; j < cc.m; j++) {
      var el = els[j];
      if (!el) continue;
      var d = j - s.p;
      if (cc.loop) d = mockyCaNear(d, cc.m);
      var lk = mockyCaLook(d, cc);
      el.style.transform = lk.transform;
      el.style.opacity = String(lk.opacity);
      el.style.zIndex = String(lk.z);
      el.style.visibility = lk.hidden ? 'hidden' : '';
      el.style.willChange = moving && !lk.hidden ? 'transform' : '';
      /* Out of view is out of reach: a link in a slide nobody can see must not
         take the keyboard focus, and a reader must not read it. */
      if (el.__mockyCaIn !== lk.inView) {
        el.__mockyCaIn = lk.inView;
        if (lk.inView) { el.removeAttribute('aria-hidden'); el.removeAttribute('inert'); }
        else {
          /* The arrow keys work from a control inside a slide, so the slide
             holding the focus is the one they send away, and \`inert\` drops
             that focus on <body>: the next arrow then reached nothing and the
             visitor had lost their place. */
          if (!orphan && el.contains(document.activeElement)) orphan = true;
          el.setAttribute('aria-hidden', 'true'); el.setAttribute('inert', '');
        }
      }
      if (cc.parallax) {
        var px = driftEls.current[j];
        if (px) for (var q = 0; q < px.length; q++) { px[q].style.transform = mockyCaDrift(d, cc); px[q].style.willChange = moving && !lk.hidden ? 'transform' : ''; }
      }
    }
    /* So the focus goes to the slide arriving: its first control, the same
       place one slide on, or the view itself when it has none. After this
       frame and not inside it: focusing a slide brings it in (onSlideFocus),
       which inside the frame would start a second frame loop beside this one. */
    if (orphan) {
      var aim = s.mode === 'spring' ? s.target : s.p;
      Promise.resolve().then(function () {
        var ae = document.activeElement;
        var root = rootRef.current;
        if (ae && ae !== document.body && !(ae.closest && ae.closest('[inert]'))) return;
        if (!root || !root.isConnected) return;
        var h = mockyCaHeir(aim, cfgRef.current, function (k) { var e2 = slideEls.current[k]; return !!(e2 && e2.__mockyCaIn); });
        var into = h >= 0 && slideEls.current[h] ? slideEls.current[h].querySelector(MOCKY_CA_FOCUSABLE) : null;
        if (!into) {
          into = viewRef.current;
          if (into && !into.hasAttribute('tabindex')) into.setAttribute('tabindex', '-1');
        }
        mockyCaFocus(into);
      });
    }
    var pg = pgRef.current;
    if (pg === 'dots-scale' && cc.n > 1) {
      var pl = cc.loop ? mockyCaWrap(s.p, cc.n) : Math.max(0, Math.min(cc.positions - 1, s.p));
      var win = cc.positions > 7;
      var off = win ? Math.max(0, Math.min(cc.positions - 7, pl - 3)) : 0;
      if (dotsRef.current) dotsRef.current.style.transform = win ? (cc.vertical ? 'translateY(' : 'translateX(') + (-off * 20 * (cc.rtl ? -1 : 1)).toFixed(2) + 'px)' : '';
      for (var k = 0; k < cc.positions; k++) {
        var dot = dotEls.current[k];
        if (!dot || !dot.firstChild) continue;
        var dl = mockyCaDot(cc.loop ? mockyCaNear(k - pl, cc.n) : k - pl, win ? k - off - 3 : null, [off, cc.positions - 7 - off]);
        dot.firstChild.style.transform = 'scale(' + dl.scale + ')';
        dot.firstChild.style.opacity = String(dl.opacity);
      }
    }
    if (pg === 'bar' && cc.n > 1) {
      var kb = mockyCaKnob(s.p, cc);
      var place = function (node, left) {
        if (!node) return;
        if (left == null) { node.style.display = 'none'; return; }
        node.style.display = '';
        var from = cc.rtl ? 1 - left - kb.width : left;
        if (cc.vertical) { node.style.top = (from * 100).toFixed(3) + '%'; node.style.height = (kb.width * 100).toFixed(3) + '%'; }
        else { node.style.left = (from * 100).toFixed(3) + '%'; node.style.width = (kb.width * 100).toFixed(3) + '%'; }
      };
      place(knobEls.current[0], kb.left);
      place(knobEls.current[1], kb.wrap);
    }
    var nv = viewOf();
    var lv = lastView.current;
    if (nv.i !== lv.i || nv.atStart !== lv.atStart || nv.atEnd !== lv.atEnd) {
      if (nv.i !== lv.i) rollDir.current = (cc.loop ? mockyCaNear(nv.i - lv.i, cc.n) : nv.i - lv.i) < 0 ? -1 : 1;
      lastView.current = nv;
      setView(nv);
      if (nv.i !== lv.i && typeof propsRef.current.onChange === 'function') {
        try { propsRef.current.onChange(nv.i); } catch (e) { console.error(e); }
      }
    }
  };
  /* After every render: the styles React wrote come from the same position the
     frame loop uses, but a render between two frames must not leave a stale
     one standing. */
  var lastMax = React.useRef(c.max);
  React.useLayoutEffect(function () {
    var cc = cfgRef.current;
    /* Fewer positions after a resize (three in view instead of two): a strip
       standing past the new end is brought back to it. Only then: past the end
       is also where a drag's rubber band legitimately is. */
    if (lastMax.current !== cc.max) {
      lastMax.current = cc.max;
      if (!cc.loop && s.mode !== 'drag' && s.target > cc.max) eng.place(cc.max);
    }
    if (cc.parallax) {
      for (var j = 0; j < cc.m; j++) {
        var el = slideEls.current[j];
        driftEls.current[j] = el ? el.querySelectorAll('[data-parallax]') : null;
      }
    }
    paintRef.current();
  });

  /* Sizes: the window's width for the breakpoints (Tailwind's are the
     viewport's), the slide's own for a coverflow's depth. */
  React.useLayoutEffect(function () {
    var v = viewRef.current;
    var measure = function () {
      var cc = cfgRef.current;
      var w = window.innerWidth || 1024;
      var vb = v ? (cc.vertical ? v.clientHeight : v.clientWidth) : 0;
      var unit = vb ? (vb - (cc.pv - 1) * cc.gap) / cc.pv : 0;
      setBox(function (b) { return Math.abs(b.vw - w) < 1 && Math.abs(b.unit - unit) < 1 ? b : { vw: w, unit: unit }; });
    };
    measure();
    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    if (ro && v) ro.observe(v);
    window.addEventListener('resize', measure);
    var lang = P.lang ? null : mockyCaPageLang(rootRef.current);
    var dirRtl = false;
    try { dirRtl = getComputedStyle(rootRef.current).direction === 'rtl'; } catch (e) {}
    setPage({ lang: lang || '', rtl: dirRtl });
    return function () { if (ro) ro.disconnect(); window.removeEventListener('resize', measure); };
  }, []);

  /* A gesture still in progress when the carousel goes away takes its window
     listeners with it. */
  var gesture = React.useRef(null);
  React.useEffect(function () { return function () { eng.hold(); if (gesture.current) gesture.current(); }; }, []);

  /* Wheel and trackpad. Non-passive, or preventDefault throws and the page
     scrolls under the carousel. A horizontal carousel only takes the
     horizontal part: a page scrolled past it with a mouse wheel must not catch.
     A vertical one has no such part to tell apart, and taking every deltaY
     stopped a page dead under the pointer (for good on a loop, which has no
     end to hand the gesture back at). So it takes the wheel only once the
     visitor has pressed inside it, and gives it back when the pointer leaves. */
  var engaged = React.useRef(false);
  React.useEffect(function () {
    var v = viewRef.current;
    if (!v) return;
    var timer = 0, unit = 0, sum = 0, from = 0;
    var onWheel = function (e) {
      var cc = cfgRef.current;
      if (cc.n < 2 || (!cc.loop && cc.positions < 2) || propsRef.current.wheel === false || e.ctrlKey) return;
      if (cc.vertical && !engaged.current) return;
      var d = cc.vertical ? e.deltaY : (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0));
      if (!d) return;
      if (e.deltaMode === 1) d *= 33; else if (e.deltaMode === 2) d *= 400;
      if (cc.rtl) d = -d;
      /* At an end, the gesture belongs to the page. */
      if (!cc.loop && ((s.p <= 0.001 && d < 0) || (s.p >= cc.max - 0.001 && d > 0))) return;
      e.preventDefault();
      if (!timer) {
        var first = v.querySelector('[data-mocky-slide]');
        unit = (first ? (cc.vertical ? first.offsetHeight : first.offsetWidth) : 400) + cc.gap;
        sum = 0;
        from = Math.round(s.p);
        eng.hold();
      }
      sum += d / unit;
      s.p = cc.loop ? s.p + d / unit : Math.max(0, Math.min(cc.max, s.p + d / unit));
      s.target = s.p;
      paintRef.current();
      clearTimeout(timer);
      timer = setTimeout(function () {
        timer = 0;
        s.from = from;
        eng.release(Math.abs(sum) > 0.12 ? (sum > 0 ? 1 : -1) : 0);
      }, 140);
    };
    v.addEventListener('wheel', onWheel, { passive: false });
    return function () { v.removeEventListener('wheel', onWheel); clearTimeout(timer); };
  }, []);

  /* A drag. A finger that lands on a moving strip catches it; a gesture that is
     mostly across the strip is the page's scroll and is let go. */
  var suppress = React.useRef(false);
  var onPointerDown = function (e) {
    var cc = cfgRef.current;
    if (cc.n < 2 || (!cc.loop && cc.positions < 2) || P.drag === false) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var tg = e.target;
    if (tg && tg.closest && tg.closest('input,textarea,select,[contenteditable=true],[data-no-drag]')) return;
    var v = viewRef.current;
    if (!v) return;
    var first = v.querySelector('[data-mocky-slide]');
    var unit = (first ? (cc.vertical ? first.offsetHeight : first.offsetWidth) : 400) + cc.gap;
    var x0 = e.clientX, y0 = e.clientY, p0 = s.p, live = false, samples = [];
    var moving = s.mode === 'spring' || s.mode === 'free';
    if (moving) eng.hold();
    var sign = cc.rtl ? 1 : -1;
    var finish = function () {
      gesture.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    var move = function (ev) {
      var along = cc.vertical ? ev.clientY - y0 : ev.clientX - x0;
      var across = cc.vertical ? ev.clientX - x0 : ev.clientY - y0;
      if (!live) {
        if (Math.abs(along) < 6 && Math.abs(across) < 6) return;
        if (Math.abs(across) > Math.abs(along)) { finish(); if (moving) eng.release(0); return; }
        live = true;
        eng.dragStart();
        s.from = Math.round(p0);
        setDragging(true);
        try { var sel = window.getSelection(); if (sel) sel.removeAllRanges(); } catch (err) {}
      }
      var raw = p0 + sign * along / unit;
      var now = performance.now();
      samples.push([now, raw]);
      while (samples.length > 2 && now - samples[0][0] > 100) samples.shift();
      eng.dragTo(raw);
    };
    var up = function () {
      finish();
      if (!live) { if (moving) eng.release(0); return; }
      /* A drag must not also click the slide it ended over. */
      suppress.current = true;
      setTimeout(function () { suppress.current = false; }, 0);
      var vel = 0;
      if (samples.length > 1) {
        var a = samples[0], b = samples[samples.length - 1];
        if (b[0] - a[0] > 0 && performance.now() - b[0] < 80) vel = (b[1] - a[1]) / ((b[0] - a[0]) / 1000);
      }
      setDragging(false);
      eng.release(vel);
    };
    if (gesture.current) gesture.current();
    gesture.current = finish;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  var onClickCapture = function (e) {
    if (suppress.current) { suppress.current = false; e.stopPropagation(); e.preventDefault(); }
  };

  var go = function (i) { eng.go(c.loop ? i : Math.min(i, c.max)); };
  var advance = function (d) {
    var cc = cfgRef.current;
    if (!cc.loop && d > 0 && lastView.current.atEnd) { eng.to(0); return; }
    eng.step(d);
  };
  var onKeyDown = function (e) {
    var cc = cfgRef.current;
    if (lb || cc.n < 2 || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    var next = cc.vertical ? 'ArrowDown' : (cc.rtl ? 'ArrowLeft' : 'ArrowRight');
    var prev = cc.vertical ? 'ArrowUp' : (cc.rtl ? 'ArrowRight' : 'ArrowLeft');
    if (e.key === next) eng.step(1);
    else if (e.key === prev) eng.step(-1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(cc.positions - 1);
    else return;
    e.preventDefault();
  };

  /* Controlled from outside: \`index\` moves it, \`onChange\` follows it. */
  React.useEffect(function () {
    if (P.index == null) return;
    var i = Math.round(mockyCaNum(P.index, 0, Math.max(0, n - 1), 0));
    if (i !== lastView.current.i) go(i);
  }, [P.index]);

  /* The dot that has the focus follows the slide the arrows chose. */
  React.useEffect(function () {
    var dl = dotsRef.current;
    if (!dl || !dl.contains(document.activeElement)) return;
    var b = dotEls.current[view.i];
    if (b && b !== document.activeElement) mockyCaFocus(b);
  }, [view.i]);

  /* The thumbnail strip keeps the current one in the middle. */
  React.useEffect(function () {
    var st = stripRef.current;
    if (!st) return;
    var b = st.querySelector('[aria-current=true]');
    if (!b) return;
    var left = b.offsetLeft - (st.clientWidth - b.offsetWidth) / 2;
    if (cfgRef.current.rtl) left -= st.scrollWidth - st.clientWidth;
    try { st.scrollTo({ left: left, behavior: allowed.current ? 'smooth' : 'auto' }); } catch (e) { st.scrollLeft = left; }
  }, [view.i]);

  /* Autoplay: paused by every reason a person has to look at a slide, and by
     the ones where nobody can (off screen, another tab). The countdown is
     kept across a pause and restarts whenever the slide changes. */
  var apMs = P.autoplay === true ? 5000 : (P.autoplay ? mockyCaNum(P.autoplay, 1500, 30000, 5000) : 0);
  var apOn = apMs > 0 && allowed.current === true && movable;
  var running = apOn && !held.user && !held.hover && !held.focus && !held.off && !held.hidden && !dragging && !lb;
  var hold = function (key, value) {
    setHeld(function (h) { if (h[key] === value) return h; var o = Object.assign({}, h); o[key] = value; return o; });
  };
  var ap = React.useRef({ elapsed: 0, at: 0, timer: 0, i: -1 });
  React.useEffect(function () {
    var a = ap.current;
    if (a.i !== view.i) { a.i = view.i; a.elapsed = 0; }
    if (!running) return;
    a.at = performance.now();
    a.timer = setTimeout(function () { a.elapsed = 0; advance(1); }, Math.max(0, apMs - a.elapsed));
    return function () { clearTimeout(a.timer); a.elapsed += performance.now() - a.at; };
  }, [running, view.i, apMs]);
  React.useEffect(function () {
    if (!apOn) return;
    var root = rootRef.current;
    var io = root && typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(function (en) { hold('off', !en[en.length - 1].isIntersecting); }, { threshold: 0.25 })
      : null;
    if (io) io.observe(root);
    var vis = function () { hold('hidden', !!document.hidden); };
    document.addEventListener('visibilitychange', vis);
    return function () { if (io) io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, [apOn]);
  var onPointerEnter = function (e) { if (e.pointerType !== 'touch') hold('hover', true); };
  var onPointerLeave = function (e) { engaged.current = false; if (e.pointerType !== 'touch') hold('hover', false); };
  /* Set once the play button has been pressed from the keyboard: the visitor
     asked for the slideshow, so moving the focus among its controls must not
     stop it again until the focus leaves the carousel. */
  var resumed = React.useRef(false);
  var onFocus = function (e) {
    var t = e.target, kb = false;
    try { kb = t.matches(':focus-visible'); } catch (err) {}
    /* A keyboard that enters the carousel stops the slideshow for good, as
       the ARIA pattern asks; the play button starts it again. A mouse that
       clicked an arrow only holds it while it hovers: the focus such a click
       leaves behind would otherwise stop the slideshow until the next click
       somewhere else on the page. */
    if (!kb || resumed.current) return;
    if (apOn) hold('user', true);
    hold('focus', true);
  };
  var onBlur = function (e) {
    var root = rootRef.current;
    if (!root || !root.contains(e.relatedTarget)) { resumed.current = false; hold('focus', false); }
  };

  /* Tabbing into a slide that is partly out of view brings it in, and the
     browser's own scroll of the clipped box is undone (it would shift every
     slide by the amount it scrolled). */
  var onSlideFocus = function (j) {
    var v = viewRef.current;
    if (v) { v.scrollLeft = 0; v.scrollTop = 0; }
    var cc = cfgRef.current;
    var d = j - s.p;
    if (cc.loop) d = mockyCaNear(d, cc.m);
    var lk = mockyCaLook(d, cc);
    if (lk.full) return;
    eng.to(mockyCaBring(s.p, d, lk, cc));
  };
  var onViewScroll = function (e) { var v = e.currentTarget; if (v.scrollLeft || v.scrollTop) { v.scrollLeft = 0; v.scrollTop = 0; } };

  /* The copy of slide i nearest to the current position, brought fully into
     view at once: the lightbox closes onto it. */
  var reveal = function (i) {
    var cc = cfgRef.current;
    var best = -1, bd = 1e9;
    for (var j = i; j < cc.m; j += Math.max(1, cc.n)) {
      var d = j - s.p;
      if (cc.loop) d = mockyCaNear(d, cc.m);
      if (Math.abs(d) < Math.abs(bd)) { bd = d; best = j; }
    }
    if (best < 0) return -1;
    var lk = mockyCaLook(bd, cc);
    if (!lk.full || (cc.effect !== 'slide' && Math.abs(bd) > 0.01)) eng.jump(mockyCaBring(s.p, bd, lk, cc));
    return best;
  };
  var openAt = function (li, j) {
    var fig = figEls.current[j];
    var img = fig && fig.querySelector('img');
    var ratio = img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 0;
    setLb({ i: li, j: j, ratio: ratio });
  };
  /* On an effect that centres, a slide at the side is a way to it: the first
     click brings it to the middle, and only the one in the middle opens. */
  var onSlideClick = function (e, j) {
    var cc = cfgRef.current;
    if (cc.effect === 'slide') return;
    var d = j - s.p;
    if (cc.loop) d = mockyCaNear(d, cc.m);
    if (Math.abs(d) < 0.5) return;
    e.preventDefault();
    e.stopPropagation();
    eng.to(Math.round(s.p + d));
  };

  /* ---- render ---- */
  var aspect = mockyCaAspect(P.aspect);
  var slideAt = function (j) {
    var li = j % Math.max(1, n);
    var d0 = j - s.p;
    if (c.loop) d0 = mockyCaNear(d0, c.m);
    var lk = mockyCaLook(d0, c);
    var inner;
    if (items) {
      var it = items[li];
      var alt = it.alt != null ? String(it.alt) : (it.title ? String(it.title) : '');
      var img = mockyCaPicture(it.src, lightbox ? '' : alt,
        { position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', pointerEvents: 'none', transform: c.parallax ? mockyCaDrift(d0, c) : undefined },
        { 'data-parallax': c.parallax ? '' : undefined });
      var cap = it.title || it.caption ? React.createElement('figcaption', {
        style: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: '40px 20px 16px', color: '#fff', textAlign: 'start', pointerEvents: 'none', background: 'linear-gradient(to top, rgba(0,0,0,.66), rgba(0,0,0,.28) 55%, rgba(0,0,0,0))' }
      },
        it.title ? React.createElement('div', { style: { fontWeight: 600, fontSize: 16, lineHeight: 1.3 } }, it.title) : null,
        it.caption ? React.createElement('div', { style: { fontSize: 13.5, lineHeight: 1.4, opacity: 0.86, marginTop: it.title ? 3 : 0 } }, it.caption) : null
      ) : null;
      var body = lightbox ? React.createElement('button', {
        type: 'button', className: 'mocky-ca-open', 'aria-haspopup': 'dialog',
        'aria-label': L.open + (alt ? ': ' + alt : ' ' + (li + 1)),
        onClick: function () { openAt(li, j); },
        style: { position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', padding: 0, margin: 0, border: 0, background: 'none', cursor: 'zoom-in', color: 'inherit' }
      }, img) : img;
      var fig = React.createElement('figure', {
        ref: function (el) { figEls.current[j] = el; },
        className: 'mocky-ca-pic' + (P.slideClassName ? ' ' + P.slideClassName : ''),
        style: { position: 'relative', margin: 0, overflow: 'hidden', isolation: 'isolate', width: '100%', height: c.vertical ? '100%' : undefined, aspectRatio: c.vertical ? undefined : aspect }
      }, body, cap);
      inner = it.href && !lightbox
        ? React.createElement('a', { href: it.href, draggable: false, style: { display: 'block', color: 'inherit', textDecoration: 'none', height: c.vertical ? '100%' : undefined } }, fig)
        : fig;
    } else inner = kids[li];
    return React.createElement('div', {
      key: j,
      ref: function (el) { slideEls.current[j] = el; },
      'data-mocky-slide': li,
      role: 'group',
      'aria-roledescription': L.slide.toLowerCase(),
      'aria-label': (li + 1) + ' ' + L.of + ' ' + n,
      'aria-hidden': lk.inView ? undefined : true,
      className: items ? undefined : P.slideClassName,
      onFocus: function () { onSlideFocus(j); },
      onClickCapture: c.effect === 'slide' ? undefined : function (e) { onSlideClick(e, j); },
      style: {
        gridArea: '1 / 1', position: 'relative', minWidth: 0, boxSizing: 'border-box',
        justifySelf: 'start', alignSelf: c.vertical ? 'start' : 'stretch',
        width: c.vertical ? '100%' : c.size, height: c.vertical ? c.size : undefined,
        transform: lk.transform, opacity: lk.opacity, zIndex: lk.z, visibility: lk.hidden ? 'hidden' : undefined,
        transformOrigin: '50% 50%', backfaceVisibility: c.effect === 'coverflow' ? 'hidden' : undefined
      }
    }, inner);
  };

  var flipIcons = rtl && !c.vertical;
  var arrowBtn = function (d, extra, style) {
    var isPrev = d < 0;
    return React.createElement('button', {
      key: isPrev ? 'prev' : 'next', type: 'button', className: 'mocky-ca-btn' + (extra || ''),
      'aria-label': isPrev ? L.prev : L.next, 'aria-controls': viewId,
      disabled: isPrev ? view.atStart : view.atEnd,
      onClick: function () { eng.step(d); },
      style: style
    }, React.createElement(MockyCaIcon, { name: c.vertical ? (isPrev ? 'up' : 'down') : (isPrev ? 'prev' : 'next'), flip: flipIcons }));
  };

  var pager = null;
  if (pagination === 'dots' || pagination === 'dots-scale') {
    var scaled = pagination === 'dots-scale';
    var win = scaled && c.positions > 7;
    pager = React.createElement('div', {
      key: 'pager', role: 'group', 'aria-label': L.pick,
      style: { overflow: win ? 'hidden' : undefined, flex: 'none', width: win && !c.vertical ? 140 : undefined, height: win && c.vertical ? 140 : undefined }
    },
      React.createElement('div', { ref: dotsRef, style: { display: 'flex', flexDirection: c.vertical ? 'column' : 'row', alignItems: 'center', willChange: scaled ? 'transform' : undefined, transform: win ? (c.vertical ? 'translateY(' : 'translateX(') + (-Math.max(0, Math.min(c.positions - 7, (c.loop ? mockyCaWrap(s.p, n) : s.p) - 3)) * 20 * (c.rtl ? -1 : 1)).toFixed(2) + 'px)' : undefined } },
        mockyCaRange(c.positions).map(function (k) {
          var on = k === view.i;
          var dotStyle = scaled
            ? { display: 'block', width: 8, height: 8, borderRadius: 9999, background: 'currentColor' }
            : { display: 'block', borderRadius: 9999, background: 'currentColor', opacity: on ? 1 : 0.28, transition: 'width .4s cubic-bezier(.2,.8,.2,1), height .4s cubic-bezier(.2,.8,.2,1), opacity .3s', width: c.vertical ? 8 : (on ? 24 : 8), height: c.vertical ? (on ? 24 : 8) : 8 };
          if (scaled) {
            var pl0 = c.loop ? mockyCaWrap(s.p, n) : Math.max(0, Math.min(c.positions - 1, s.p));
            var off0 = win ? Math.max(0, Math.min(c.positions - 7, pl0 - 3)) : 0;
            var dl = mockyCaDot(c.loop ? mockyCaNear(k - pl0, n) : k - pl0, win ? k - off0 - 3 : null, [off0, c.positions - 7 - off0]);
            dotStyle.transform = 'scale(' + dl.scale + ')';
            dotStyle.opacity = dl.opacity;
          }
          return React.createElement('button', {
            key: k, type: 'button', className: 'mocky-ca-dot',
            ref: function (el) { dotEls.current[k] = el; },
            'aria-label': L.slide + ' ' + (k + 1), 'aria-current': on ? 'true' : undefined, 'aria-controls': viewId,
            tabIndex: on ? 0 : -1,
            onClick: function () { go(k); }
          }, React.createElement('span', { 'aria-hidden': true, style: dotStyle }));
        })
      )
    );
  } else if (pagination === 'count') {
    pager = React.createElement('div', { key: 'pager', style: { fontSize: 14, fontVariantNumeric: 'tabular-nums', letterSpacing: '0.02em', minWidth: 56, textAlign: 'center', opacity: 0.85, flex: 'none' } },
      React.createElement(MockyCaRoll, { value: view.i + 1, dir: rollDir.current, may: allowed.current }),
      ' / ' + c.positions
    );
  } else if (pagination === 'bar') {
    var kb0 = mockyCaKnob(s.p, c);
    var knobStyle = function (left) {
      var st = { position: 'absolute', borderRadius: 9999, background: 'currentColor' };
      if (left == null) st.display = 'none';
      var from = left == null ? 0 : (c.rtl ? 1 - left - kb0.width : left);
      if (c.vertical) Object.assign(st, { left: '50%', width: 4, marginLeft: -2, top: (from * 100) + '%', height: (kb0.width * 100) + '%' });
      else Object.assign(st, { top: '50%', height: 4, marginTop: -2, left: (from * 100) + '%', width: (kb0.width * 100) + '%' });
      return st;
    };
    pager = React.createElement('div', {
      key: 'pager', ref: barRef, className: 'mocky-ca-bar', role: 'slider', tabIndex: 0,
      'aria-label': L.where, 'aria-controls': viewId, 'aria-orientation': c.vertical ? 'vertical' : 'horizontal',
      'aria-valuemin': 1, 'aria-valuemax': c.positions, 'aria-valuenow': view.i + 1,
      'aria-valuetext': L.slide + ' ' + (view.i + 1) + ' ' + L.of + ' ' + c.positions,
      onPointerDown: function (e) { onBarDown(e); },
      style: c.vertical
        ? { position: 'relative', width: 20, flex: '0 1 220px', minHeight: 80, borderRadius: 9999, cursor: 'pointer', touchAction: 'none', userSelect: 'none' }
        : { position: 'relative', height: 20, flex: '0 1 240px', minWidth: 80, borderRadius: 9999, cursor: 'pointer', touchAction: 'none', userSelect: 'none' }
    },
      React.createElement('div', { className: 'mocky-ca-rail', style: c.vertical
        ? { position: 'absolute', top: 0, bottom: 0, left: '50%', width: 4, marginLeft: -2, borderRadius: 9999, background: 'currentColor', opacity: 0.18 }
        : { position: 'absolute', left: 0, right: 0, top: '50%', height: 4, marginTop: -2, borderRadius: 9999, background: 'currentColor', opacity: 0.18 } }),
      React.createElement('div', { className: 'mocky-ca-knob', ref: function (el) { knobEls.current[0] = el; }, style: knobStyle(kb0.left) }),
      React.createElement('div', { className: 'mocky-ca-knob', ref: function (el) { knobEls.current[1] = el; }, style: knobStyle(kb0.wrap) })
    );
  }
  var onBarDown = function (e) {
    var bar = barRef.current, cc = cfgRef.current;
    if (!bar || cc.n < 2) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var r = bar.getBoundingClientRect();
    var at = function (ev) {
      var f = cc.vertical ? (ev.clientY - r.top) / r.height : (ev.clientX - r.left) / r.width;
      if (cc.rtl) f = 1 - f;
      return Math.max(0, Math.min(1, f));
    };
    var kb = mockyCaKnob(s.p, cc), w = kb.width;
    var toP = function (f) {
      if (cc.loop) return s.p + mockyCaNear(f * cc.n - w * cc.n / 2 - mockyCaWrap(s.p, cc.n), cc.n);
      return Math.max(0, Math.min(1, (f - w / 2) / Math.max(1e-6, 1 - w))) * cc.max;
    };
    /* Taken by the knob, it keeps the grip where it was taken; anywhere else
       on the rail, the carousel travels there first. */
    var f0 = at(e);
    var onKnob = !cc.loop && f0 >= kb.left && f0 <= kb.left + w;
    var grip = onKnob ? f0 - (kb.left + w / 2) : 0;
    bar.setAttribute('data-active', '');
    if (!onKnob) eng.to(Math.round(toP(f0)));
    else eng.hold();
    var moved = false;
    var move = function (ev) {
      if (!moved) { moved = true; eng.dragStart(); setDragging(true); }
      eng.dragTo(toP(at(ev) - grip));
    };
    var off = function () {
      gesture.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    var up = function () {
      off();
      bar.removeAttribute('data-active');
      if (moved) { setDragging(false); eng.release(0); }
    };
    if (gesture.current) gesture.current();
    gesture.current = off;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  var playBtn = apOn ? React.createElement('button', {
    key: 'play', type: 'button', className: 'mocky-ca-btn', 'aria-controls': viewId,
    'aria-label': held.user ? L.play : L.pause,
    /* Play must play. It cleared only the visitor's own pause while the
       keyboard focus that had entered the carousel still held it, so the
       button said "Pause" over a slideshow that never moved. */
    onClick: function () {
      if (!held.user) { hold('user', true); return; }
      resumed.current = true;
      setHeld(function (h) { return Object.assign({}, h, { user: false, focus: false }); });
    },
    style: { position: 'relative' }
  },
    held.user ? null : React.createElement('svg', { width: 40, height: 40, viewBox: '0 0 40 40', 'aria-hidden': true, style: { position: 'absolute', inset: 0, transform: 'rotate(-90deg)', pointerEvents: 'none' } },
      React.createElement('circle', { cx: 20, cy: 20, r: 18.5, fill: 'none', stroke: 'currentColor', strokeOpacity: 0.16, strokeWidth: 2 }),
      React.createElement('circle', {
        key: 'r' + view.i, cx: 20, cy: 20, r: 18.5, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', pathLength: 100, strokeDasharray: 100,
        style: { animation: 'mocky-ca-ring ' + apMs + 'ms linear forwards', animationPlayState: running ? 'running' : 'paused' }
      })
    ),
    React.createElement(MockyCaIcon, { name: held.user ? 'play' : 'pause', size: 18 })
  ) : null;

  var below = [];
  if (playBtn) below.push(playBtn);
  if (arrows === 'below') below.push(arrowBtn(-1));
  if (pager) below.push(pager);
  if (arrows === 'below') below.push(arrowBtn(1));

  var thumbs = null;
  var thumbSrc = Array.isArray(P.thumbnails) ? P.thumbnails : (P.thumbnails && items ? items.map(function (it) { return it.thumb || it.src; }) : null);
  if (thumbSrc && thumbSrc.length >= n && movable) {
    var tr = mockyCaRatio(P.aspect);
    var activeSlide = c.loop ? view.i : Math.min(n - 1, view.i);
    /* The row inside is max-content (five to twelve thumbnails, 400 to 800 px)
       and a scroller still hands its content's width up as its MINIMUM: in an
       implicit grid track (grid md:grid-cols-2 on a phone) or a centred column
       the carousel's column grew to the strip, and the picture, the text and
       the buy button beside it ran 30 to 170 px past a 390 px screen. Size
       containment on the inline axis makes the strip take the width it is
       given and scroll the rest, which is all a strip is for. */
    thumbs = React.createElement('div', { key: 'thumbs', ref: stripRef, className: 'mocky-ca-strip', style: { position: 'relative', overflowX: 'auto', overflowY: 'hidden', contain: 'inline-size', marginTop: 14, padding: '4px 2px' } },
      React.createElement('div', { role: 'group', 'aria-label': L.pick, style: { display: 'flex', gap: 8, width: 'max-content', margin: '0 auto', padding: 3 } },
        mockyCaRange(n).map(function (k) {
          var on = k === activeSlide;
          return React.createElement('button', {
            key: k, type: 'button', className: 'mocky-ca-thumb', 'aria-label': L.slide + ' ' + (k + 1), 'aria-current': on ? 'true' : 'false', 'aria-controls': viewId,
            onClick: function () { go(k); },
            style: { width: Math.round(54 * Math.max(0.6, Math.min(2, tr))), height: 54, borderRadius: 8, opacity: on ? 1 : 0.45, transform: on ? 'none' : 'scale(0.9)', boxShadow: on ? '0 0 0 2px currentColor' : 'none' }
          }, mockyCaPicture(thumbSrc[k], '', { display: 'block', width: '100%', height: '100%', pointerEvents: 'none' }));
        })
      )
    );
  }

  var vStyle = {
    position: 'relative', display: 'grid', gridTemplateColumns: '100%', gridTemplateRows: c.vertical ? '100%' : undefined,
    overflow: c.bleed ? 'visible' : 'hidden', minWidth: 0, height: c.vertical ? '100%' : undefined,
    touchAction: movable ? (c.vertical ? 'pan-x' : 'pan-y') : undefined,
    cursor: movable && P.drag !== false ? (dragging ? 'grabbing' : 'grab') : undefined,
    userSelect: 'none', WebkitUserSelect: 'none',
    perspective: c.effect === 'coverflow' && !c.flat ? mockyCaDepth(c) + 'px' : undefined
  };
  /* The strip itself is a tab stop only when nothing else is: the arrow keys
     work from any control inside the carousel, and a second stop before the
     same arrows is one more key press for nothing. */
  var bare = movable && !below.length && arrows !== 'sides' && !thumbs && !lightbox;
  var viewport = React.createElement('div', {
    ref: viewRef, id: viewId, className: 'mocky-ca-view', tabIndex: bare ? 0 : undefined,
    role: bare ? 'group' : undefined, 'aria-label': bare ? L.where : undefined,
    'aria-live': running ? 'off' : 'polite',
    onPointerDown: onPointerDown, onClickCapture: onClickCapture, onScroll: onViewScroll,
    onDragStart: function (e) { e.preventDefault(); },
    style: vStyle
  }, mockyCaRange(c.m).map(slideAt));

  var frameKids = [viewport];
  if (arrows === 'sides') {
    var side = function (d) {
      var isPrev = d < 0;
      var pos = c.vertical
        ? { left: '50%', marginLeft: -20, top: isPrev ? 12 : undefined, bottom: isPrev ? undefined : 12 }
        : { top: '50%', marginTop: -20, insetInlineStart: isPrev ? 12 : undefined, insetInlineEnd: isPrev ? undefined : 12 };
      return arrowBtn(d, ' mocky-ca-glass', Object.assign({ position: 'absolute', zIndex: 300 }, pos));
    };
    frameKids.push(side(-1), side(1));
  }
  var frame = React.createElement('div', { key: 'frame', style: { position: 'relative', minWidth: 0, flex: c.vertical ? '1 1 auto' : undefined, height: c.vertical ? '100%' : undefined } }, frameKids);

  var cls = typeof P.className === 'string' ? P.className : '';
  /* Every slide is a percentage of the view and every picture is absolute, so
     the carousel has no width of its own: in a centred column, a
     place-items-center grid or a flex row it shrank to the width of its dots
     (220 px on a 1280 px page). The default width is the stylesheet's
     zero-specificity rule on mocky-ca-root, never an inline width, which
     would beat the page's own w-* and max-w-* classes. */
  var rootStyle = Object.assign({ position: 'relative', display: 'flex', flexDirection: c.vertical ? 'row' : 'column', minWidth: 0 }, P.style || null);
  if (c.vertical && !/(^|\\s)(?:[\\w-]+:)*(h-|size-|min-h-)/.test(cls) && !(P.style && (P.style.height || P.style.minHeight))) rootStyle.height = 480;

  var lbView = lb ? React.createElement(MockyCaLightbox, {
    key: 'lb', items: items, start: lb.i, ratio: lb.ratio, opener: figEls.current[lb.j] || null, words: L, may: allowed.current === true, rtl: rtl, zoom: !!P.zoom, label: L.viewer,
    origin: function (i) {
      var j = reveal(i);
      return j >= 0 ? figEls.current[j] : null;
    },
    zoomOf: function () { return c.parallax ? 1 + c.parallax : 1; },
    onClosed: function (i) {
      setLb(null);
      var j = reveal(i);
      var fig = j >= 0 ? figEls.current[j] : null;
      mockyCaFocus(fig && fig.querySelector('button'));
    }
  }) : null;

  return React.createElement('div', {
    ref: rootRef, role: 'region', 'aria-roledescription': L.carousel.toLowerCase(), 'aria-label': P.label || L.carousel,
    onPointerDownCapture: function () { engaged.current = true; },
    id: P.id, dir: P.dir, className: 'mocky-ca-root' + (cls ? ' ' + cls : ''), style: rootStyle,
    onKeyDown: onKeyDown, onPointerEnter: onPointerEnter, onPointerLeave: onPointerLeave, onFocus: onFocus, onBlur: onBlur
  },
    frame,
    c.vertical ? null : thumbs,
    below.length ? React.createElement('div', {
      key: 'controls',
      style: c.vertical
        ? { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, marginInlineStart: 16, flex: 'none' }
        : { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: thumbs ? 12 : 18 }
    }, below) : null,
    lbView
  );
};

/* ---------- the full-screen viewer (shared) ---------- */

/* Where a picture may stand on screen: room for the bar at the top, the
   thumbnails and the caption at the bottom, the arrows at the sides. */
var mockyCaArea = function (w, h, o) {
  var side = w >= 700 ? 76 : 12;
  var top = 60, bottom = (o.strip ? 88 : 20) + (o.caption ? 46 : 0);
  return { x: side, y: top, w: Math.max(40, w - side * 2), h: Math.max(40, h - top - bottom) };
};
var mockyCaFit = function (ratio, A) {
  var w = A.w, h = w / ratio;
  if (h > A.h) { h = A.h; w = h * ratio; }
  return { x: A.x + (A.w - w) / 2, y: A.y + (A.h - h) / 2, w: w, h: h };
};
/* The picture between its thumbnail (t = 0) and its place on screen (t = 1),
   with no stretch: one uniform scale, and a clip that crops it exactly as the
   thumbnail's object-fit cover did. \`o\` is the open pose (a swipe, a pull
   down, a zoom), so a close starts from wherever the picture is. */
var mockyCaMorph = function (S, T, t, r0, zoom, o) {
  o = o || { x: 0, y: 0, k: 1 };
  var k0 = Math.max(S.w / T.w, S.h / T.h) * (zoom || 1);
  var u = 1 - t;
  var k = k0 * u + o.k * t;
  var dx = (S.x + S.w / 2 - T.x - T.w / 2) * u + o.x * t;
  var dy = (S.y + S.h / 2 - T.y - T.h / 2) * u + o.y * t;
  var ix = Math.max(0, (T.w - S.w / k0) / 2) * u, iy = Math.max(0, (T.h - S.h / k0) / 2) * u;
  var r = (r0 || 0) / k0 * u;
  return {
    transform: 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0) scale(' + k.toFixed(5) + ')',
    clip: u > 0.0005 ? 'inset(' + iy.toFixed(2) + 'px ' + ix.toFixed(2) + 'px round ' + r.toFixed(2) + 'px)' : ''
  };
};
/* A zoomed picture may be dragged until its edge meets the screen's, never
   further; smaller than the screen on an axis, it stays centred on it. */
var mockyCaPan = function (x, y, z, T, W, H) {
  var cx = T.x + T.w / 2, cy = T.y + T.h / 2;
  var clampAxis = function (v, half, c0, size) {
    var lo = size - (c0 + half), hi = half - c0;
    if (lo > hi) return size / 2 - c0;
    return Math.max(lo, Math.min(hi, v));
  };
  return { x: clampAxis(x, T.w * z / 2, cx, W), y: clampAxis(y, T.h * z / 2, cy, H) };
};

var MockyCaLightbox = function (props) {
  var items = props.items, n = items.length, L = props.words, may = !!props.may, rtl = !!props.rtl;
  var sizeSt = React.useState(function () { return { w: window.innerWidth || 800, h: window.innerHeight || 600 }; });
  var size = sizeSt[0], setSize = sizeSt[1];
  var idxSt = React.useState(props.start);
  var idx = idxSt[0], setIdx = idxSt[1];
  var ratioSt = React.useState(function () { var r = {}; if (props.ratio) r[props.start] = props.ratio; return r; });
  var ratios = ratioSt[0], setRatios = ratioSt[1];
  var zoomSt = React.useState(false);
  var zoomed = zoomSt[0], setZoomed = zoomSt[1];
  var rootRef = React.useRef(null), backRef = React.useRef(null), chromeRef = React.useRef(null), closeRef = React.useRef(null), stripRef = React.useRef(null);
  var slideEls = React.useRef({});
  var S = React.useRef(null);
  if (!S.current) S.current = { t: may ? 0 : 1, tv: 0, tt: 1, p: props.start, pv: 0, pt: props.start, z: 1, zx: 0, zy: 0, zt: { z: 1, x: 0, y: 0 }, zvz: 0, zvx: 0, zvy: 0, oy: 0, ov: 0, cur: props.start, from: null, r0: 0, zoom: 1, closing: false, done: false, hidden: null, raf: 0, last: 0, drag: null, tap: null };
  var st = S.current;
  var hasCaption = items.some(function (it) { return it.caption || it.title; });
  var strip = n > 1;
  var A = mockyCaArea(size.w, size.h, { strip: strip, caption: hasCaption });
  var rectOf = function (j) {
    var it = items[j];
    var r = ratios[j] || (it && it.w && it.h ? it.w / it.h : 0) || 1.5;
    return mockyCaFit(r, A);
  };
  var geom = React.useRef(null);
  geom.current = { rectOf: rectOf, w: size.w, h: size.h };
  var propsRef = React.useRef(props);
  propsRef.current = props;

  var poseOf = function (j) {
    var g = geom.current, T = g.rectOf(j);
    var off = (j - st.p) * (g.w + 40) * (rtl ? -1 : 1);
    var t = Math.max(0, Math.min(1, st.t));
    if (j === st.cur) {
      var os = 1 - Math.min(1, Math.abs(st.oy) / g.h) * 0.32;
      var o = { x: off + st.zx, y: st.oy + st.zy, k: st.z * os };
      if (st.from) {
        var m = mockyCaMorph(st.from, T, t, st.r0, st.zoom, o);
        return { transform: m.transform, clip: m.clip, opacity: 1 };
      }
      return { transform: 'translate3d(' + o.x.toFixed(2) + 'px,' + o.y.toFixed(2) + 'px,0) scale(' + ((0.92 + 0.08 * t) * o.k).toFixed(4) + ')', clip: '', opacity: t };
    }
    return { transform: 'translate3d(' + off.toFixed(2) + 'px,0,0)', clip: '', opacity: t > 0.999 && !st.closing ? 1 : 0 };
  };
  var paint = function () {
    var g = geom.current;
    var t = Math.max(0, Math.min(1, st.t));
    var fade = 1 - Math.min(1, Math.abs(st.oy) / (g.h * 0.55)) * 0.8;
    if (backRef.current) backRef.current.style.opacity = String(t * fade);
    /* Opacity only, never visibility: a hidden close button cannot take the
       focus the dialog gives it on the frame it opens. */
    if (chromeRef.current) chromeRef.current.style.opacity = String(Math.max(0, (t - 0.5) / 0.5) * (st.oy ? fade : 1));
    for (var k in slideEls.current) {
      var el = slideEls.current[k];
      if (!el) continue;
      var ps = poseOf(+k);
      el.style.transform = ps.transform;
      el.style.clipPath = ps.clip;
      el.style.opacity = String(ps.opacity);
    }
  };
  var finish = function () {
    if (st.done) return;
    st.done = true;
    if (st.raf) cancelAnimationFrame(st.raf);
    if (st.hidden) { st.hidden.style.visibility = ''; st.hidden = null; }
    propsRef.current.onClosed(st.cur);
  };
  var frame = function (now) {
    st.raf = 0;
    var dt = st.last ? Math.min(0.064, (now - st.last) / 1000) : 1 / 60;
    st.last = now;
    var busy = false, a;
    a = { x: st.t, v: st.tv };
    if (!mockyCaSpring(a, st.tt, dt, 260, 1, 0.0008)) busy = true;
    st.t = a.x; st.tv = a.v;
    var mode = st.drag && st.drag.mode;
    if (mode !== 'swipe') { a = { x: st.p, v: st.pv }; if (!mockyCaSpring(a, st.pt, dt, 220, 1, 0.0004)) busy = true; st.p = a.x; st.pv = a.v; }
    if (!st.closing && mode !== 'dismiss') { a = { x: st.oy, v: st.ov }; if (!mockyCaSpring(a, 0, dt, 260, 1, 0.05)) busy = true; st.oy = a.x; st.ov = a.v; }
    if (!st.closing && mode !== 'pan' && mode !== 'pinch') {
      a = { x: st.z, v: st.zvz }; if (!mockyCaSpring(a, st.zt.z, dt, 300, 1, 0.0005)) busy = true; st.z = a.x; st.zvz = a.v;
      a = { x: st.zx, v: st.zvx }; if (!mockyCaSpring(a, st.zt.x, dt, 300, 1, 0.05)) busy = true; st.zx = a.x; st.zvx = a.v;
      a = { x: st.zy, v: st.zvy }; if (!mockyCaSpring(a, st.zt.y, dt, 300, 1, 0.05)) busy = true; st.zy = a.x; st.zvy = a.v;
    }
    paint();
    if (st.closing && st.t <= 0.0008 && Math.abs(st.tv) < 0.01) { finish(); return; }
    if (busy) st.raf = requestAnimationFrame(frame); else st.last = 0;
  };
  /* Without motion every target is reached at once, gestures included. */
  var wake = function () {
    if (!may) {
      st.t = st.tt; st.p = st.pt; st.z = st.zt.z; st.zx = st.zt.x; st.zy = st.zt.y; st.oy = st.drag && st.drag.mode === 'dismiss' ? st.oy : 0;
      st.tv = st.pv = st.zvz = st.zvx = st.zvy = st.ov = 0;
      paint();
      if (st.closing) finish();
      return;
    }
    if (!st.raf) st.raf = requestAnimationFrame(frame);
  };
  var zoomTo = function (z, cx, cy) {
    var g = geom.current, T = g.rectOf(st.cur);
    var tcx = T.x + T.w / 2, tcy = T.y + T.h / 2;
    if (cx == null) { cx = g.w / 2; cy = g.h / 2; }
    var u = (cx - tcx - st.zx) / st.z, w = (cy - tcy - st.zy) / st.z;
    var pan = z <= 1.001 ? { x: 0, y: 0 } : mockyCaPan(cx - tcx - u * z, cy - tcy - w * z, z, T, g.w, g.h);
    st.zt = { z: z, x: pan.x, y: pan.y };
    setZoomed(z > 1.01);
    wake();
  };
  var go = function (j) {
    j = Math.max(0, Math.min(n - 1, j));
    if (st.closing) return;
    if (st.z > 1.01 || st.zt.z > 1.01) { st.z = 1; st.zx = st.zy = 0; st.zt = { z: 1, x: 0, y: 0 }; setZoomed(false); }
    st.pt = j; st.cur = j;
    setIdx(j);
    wake();
  };
  var close = function () {
    if (st.closing) return;
    st.closing = true;
    var j = Math.max(0, Math.min(n - 1, Math.round(st.pt)));
    st.cur = j;
    if (st.hidden) { st.hidden.style.visibility = ''; st.hidden = null; }
    var el = null;
    try { el = propsRef.current.origin(j); } catch (e) {}
    st.from = null;
    if (el) {
      var r = el.getBoundingClientRect();
      var g = geom.current;
      if (r.bottom < 0 || r.top > g.h || r.right < 0 || r.left > g.w) {
        try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
        r = el.getBoundingClientRect();
      }
      if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < g.h && r.right > 0 && r.left < g.w) {
        st.from = mockyCaRect(r); st.r0 = mockyCaRadius(el);
        st.zoom = propsRef.current.zoomOf ? propsRef.current.zoomOf(j) : 1;
        el.style.visibility = 'hidden';
        st.hidden = el;
      }
    }
    st.tt = 0;
    wake();
  };

  React.useLayoutEffect(function () {
    var de = document.documentElement;
    var before = de.style.overflow;
    de.style.overflow = 'hidden';
    var el = null;
    try { el = props.opener || props.origin(props.start); } catch (e) {}
    if (el) {
      var r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        st.from = mockyCaRect(r); st.r0 = mockyCaRadius(el);
        st.zoom = props.zoomOf ? props.zoomOf(props.start) : 1;
        /* The picture leaves the page for the viewer: two of it on screen
           during the flight would read as a copy, not a move. */
        el.style.visibility = 'hidden';
        st.hidden = el;
      }
    }
    paint();
    wake();
    mockyCaFocus(closeRef.current);
    var onResize = function () { setSize({ w: window.innerWidth || 800, h: window.innerHeight || 600 }); };
    window.addEventListener('resize', onResize);
    return function () {
      de.style.overflow = before;
      window.removeEventListener('resize', onResize);
      if (st.raf) cancelAnimationFrame(st.raf);
      if (st.hidden) st.hidden.style.visibility = '';
      if (gesture.current) gesture.current();
    };
  }, []);
  React.useLayoutEffect(function () { paint(); });

  React.useEffect(function () {
    var sp = stripRef.current;
    if (!sp) return;
    var b = sp.querySelector('[aria-current=true]');
    if (!b) return;
    var left = b.offsetLeft - (sp.clientWidth - b.offsetWidth) / 2;
    if (rtl) left -= sp.scrollWidth - sp.clientWidth;
    try { sp.scrollTo({ left: left, behavior: may ? 'smooth' : 'auto' }); } catch (e) { sp.scrollLeft = left; }
  }, [idx]);

  /* The wheel: a pinch on a trackpad (ctrl + wheel) zooms, a horizontal swipe
     turns one picture per gesture. */
  React.useEffect(function () {
    var root = rootRef.current;
    if (!root) return;
    var acc = 0, quiet = 0, locked = false;
    var onWheel = function (e) {
      e.preventDefault();
      if (st.closing) return;
      if (e.ctrlKey) {
        if (!props.zoom) return;
        zoomTo(Math.max(1, Math.min(4, st.zt.z * Math.exp(-e.deltaY * 0.01))), e.clientX, e.clientY);
        return;
      }
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      clearTimeout(quiet);
      quiet = setTimeout(function () { acc = 0; locked = false; }, 260);
      if (locked) return;
      acc += e.deltaX * (rtl ? -1 : 1);
      if (Math.abs(acc) > 60) { locked = true; go(Math.round(st.pt) + (acc > 0 ? 1 : -1)); }
    };
    root.addEventListener('wheel', onWheel, { passive: false });
    return function () { root.removeEventListener('wheel', onWheel); clearTimeout(quiet); };
  }, []);

  var pointers = React.useRef({});
  var gesture = React.useRef(null);
  var onPointerDown = function (e) {
    if (st.closing) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var ps = pointers.current;
    ps[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(ps);
    if (ids.length === 2 && props.zoom) {
      var p1 = ps[ids[0]], p2 = ps[ids[1]];
      st.drag = { mode: 'pinch', d0: Math.hypot(p1.x - p2.x, p1.y - p2.y) || 1, z0: st.z, zx0: st.zx, zy0: st.zy, mx: (p1.x + p2.x) / 2, my: (p1.y + p2.y) / 2 };
      return;
    }
    if (ids.length > 1) return;
    var tg = e.target;
    st.drag = { mode: null, x0: e.clientX, y0: e.clientY, p0: st.p, zx0: st.zx, zy0: st.zy, onPic: !!(tg && tg.closest && tg.closest('[data-mocky-pic]')), samples: [], from: Math.round(st.p) };
    var move = function (ev) {
      if (!ps[ev.pointerId]) return;
      ps[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var d = st.drag;
      if (!d) return;
      var g = geom.current;
      if (d.mode === 'pinch') {
        var k = Object.keys(ps);
        if (k.length < 2) return;
        var q1 = ps[k[0]], q2 = ps[k[1]];
        var z = Math.max(1, Math.min(4, d.z0 * Math.hypot(q1.x - q2.x, q1.y - q2.y) / d.d0));
        var T0 = g.rectOf(st.cur), tcx = T0.x + T0.w / 2, tcy = T0.y + T0.h / 2;
        var u = (d.mx - tcx - d.zx0) / d.z0, w = (d.my - tcy - d.zy0) / d.z0;
        var pan = mockyCaPan(d.mx - tcx - u * z, d.my - tcy - w * z, z, T0, g.w, g.h);
        st.z = z; st.zx = pan.x; st.zy = pan.y; st.zt = { z: z, x: pan.x, y: pan.y };
        paint();
        return;
      }
      var dx = ev.clientX - d.x0, dy = ev.clientY - d.y0;
      if (!d.mode) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        d.mode = st.z > 1.01 ? 'pan' : (Math.abs(dy) > Math.abs(dx) ? 'dismiss' : 'swipe');
        if (d.mode === 'swipe' && n < 2) d.mode = 'dismiss';
      }
      if (d.mode === 'pan') {
        var T1 = g.rectOf(st.cur);
        var pp = mockyCaPan(d.zx0 + dx, d.zy0 + dy, st.z, T1, g.w, g.h);
        st.zx = pp.x; st.zy = pp.y; st.zt = { z: st.z, x: pp.x, y: pp.y };
      } else if (d.mode === 'dismiss') {
        st.oy = dy;
        d.samples.push([performance.now(), dy]);
      } else {
        var raw = d.p0 - dx / (g.w + 40) * (rtl ? -1 : 1);
        var p = raw < 0 ? -mockyCaRubber(-raw) : (raw > n - 1 ? n - 1 + mockyCaRubber(raw - n + 1) : raw);
        st.p = p;
        d.samples.push([performance.now(), raw]);
      }
      while (d.samples.length > 2 && performance.now() - d.samples[0][0] > 100) d.samples.shift();
      paint();
    };
    var off = function () {
      gesture.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    var up = function (ev) {
      delete ps[ev.pointerId];
      if (Object.keys(ps).length) return;
      off();
      var d = st.drag;
      st.drag = null;
      if (!d) return;
      var vel = 0;
      if (d.samples && d.samples.length > 1) {
        var a = d.samples[0], b = d.samples[d.samples.length - 1];
        if (b[0] - a[0] > 0 && performance.now() - b[0] < 80) vel = (b[1] - a[1]) / ((b[0] - a[0]) / 1000);
      }
      if (d.mode === 'pinch') { if (st.z < 1.05) zoomTo(1); else setZoomed(true); return; }
      if (d.mode === 'swipe') {
        var tgt = mockyCaRelease(st.p, vel, { loop: false, max: n - 1, pv: 1 }, d.from);
        st.pv = vel;
        go(tgt);
        return;
      }
      if (d.mode === 'dismiss') {
        if (Math.abs(st.oy) > 110 || Math.abs(vel) > 650) close();
        else { st.ov = vel; wake(); }
        return;
      }
      if (d.mode) return;
      /* A tap: twice on the picture zooms there, once outside it closes. */
      var now = performance.now(), last = st.tap;
      if (d.onPic && props.zoom && last && now - last.t < 320 && Math.hypot(ev.clientX - last.x, ev.clientY - last.y) < 30) {
        st.tap = null;
        zoomTo(st.zt.z > 1.01 ? 1 : 2.5, ev.clientX, ev.clientY);
        return;
      }
      st.tap = { t: now, x: ev.clientX, y: ev.clientY };
      if (!d.onPic) close();
    };
    if (gesture.current) gesture.current();
    gesture.current = off;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  var onKeyDown = function (e) {
    var k = e.key;
    if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); if (st.zt.z > 1.01) zoomTo(1); else close(); return; }
    if (k === 'Tab') {
      var f = rootRef.current ? Array.prototype.slice.call(rootRef.current.querySelectorAll('button:not([disabled])')) : [];
      if (!f.length) return;
      var i = f.indexOf(document.activeElement);
      e.preventDefault();
      mockyCaFocus(f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]);
      return;
    }
    var next = rtl ? 'ArrowLeft' : 'ArrowRight', prev = rtl ? 'ArrowRight' : 'ArrowLeft';
    if (k === next) go(Math.round(st.pt) + 1);
    else if (k === prev) go(Math.round(st.pt) - 1);
    else if (k === 'Home') go(0);
    else if (k === 'End') go(n - 1);
    else if (props.zoom && (k === '+' || k === '=')) zoomTo(Math.min(4, st.zt.z * 1.6));
    else if (props.zoom && k === '-') zoomTo(Math.max(1, st.zt.z / 1.6));
    else return;
    e.preventDefault();
  };

  var win = [];
  for (var j = Math.max(0, idx - 1); j <= Math.min(n - 1, idx + 1); j++) win.push(j);
  if (win.indexOf(st.cur) < 0) win.push(st.cur);
  var slides = win.map(function (jj) {
    var T = rectOf(jj), it = items[jj], ps = poseOf(jj);
    return React.createElement('div', {
      key: jj, 'data-mocky-pic': '', 'aria-hidden': jj === idx ? undefined : true,
      ref: function (el) { if (el) slideEls.current[jj] = el; else delete slideEls.current[jj]; },
      style: { position: 'absolute', left: T.x, top: T.y, width: T.w, height: T.h, transformOrigin: '50% 50%', willChange: 'transform', transform: ps.transform, clipPath: ps.clip || undefined, opacity: ps.opacity, cursor: props.zoom ? (zoomed ? 'grab' : 'zoom-in') : undefined }
    },
    /* The thumbnail, already loaded, under the full picture: the flight
       starts at once and the sharper file takes over when it arrives,
       instead of an empty box crossing the screen. */
    it.thumb && it.thumb !== it.src ? React.createElement('img', {
      src: it.thumb, alt: '', 'aria-hidden': true, draggable: false,
      style: { position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', maxWidth: 'none', objectFit: 'cover', pointerEvents: 'none' }
    }) : null,
    React.createElement('img', {
      src: it.src, alt: it.alt != null ? String(it.alt) : (it.title ? String(it.title) : ''), draggable: false,
      onLoad: function (e) {
        var im = e.currentTarget;
        if (!im.naturalWidth) return;
        var r = im.naturalWidth / im.naturalHeight;
        setRatios(function (o) { if (o[jj] && Math.abs(o[jj] - r) / r < 0.01) return o; var x = Object.assign({}, o); x[jj] = r; return x; });
      },
      style: { position: 'relative', display: 'block', width: '100%', height: '100%', maxWidth: 'none', objectFit: 'cover', pointerEvents: 'none', userSelect: 'none' }
    }));
  });

  var item = items[idx] || {};
  var roundBtn = function (key, label, icon, onClick, extra) {
    return React.createElement('button', Object.assign({ key: key, type: 'button', className: 'mocky-ca-btn mocky-ca-night', 'aria-label': label, onClick: onClick }, extra || null),
      React.createElement(MockyCaIcon, { name: icon, flip: rtl && (icon === 'prev' || icon === 'next') }));
  };
  var sideArrows = n > 1 && size.w >= 560;
  var chrome = React.createElement('div', { ref: chromeRef, style: { position: 'absolute', inset: 0, pointerEvents: 'none', opacity: may ? 0 : 1 } },
    React.createElement('div', { style: { position: 'absolute', top: 0, left: 0, right: 0, height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px 0 20px' } },
      React.createElement('div', { style: { fontSize: 14, fontVariantNumeric: 'tabular-nums', letterSpacing: '0.02em', opacity: 0.85 } },
        n > 1 ? React.createElement(MockyCaRoll, { value: idx + 1, dir: 1, may: may }) : null, n > 1 ? ' / ' + n : null),
      React.createElement('div', { style: { display: 'flex', gap: 8, pointerEvents: 'auto' } },
        props.zoom ? roundBtn('zoom', zoomed ? L.zoomOut : L.zoomIn, zoomed ? 'zoomOut' : 'zoomIn', function () { zoomTo(zoomed ? 1 : 2.5); }) : null,
        roundBtn('close', L.close, 'close', function () { close(); }, { ref: closeRef })
      )
    ),
    sideArrows ? roundBtn('prev', L.prevPic, 'prev', function () { go(idx - 1); }, { disabled: idx <= 0, style: { position: 'absolute', top: '50%', marginTop: -20, insetInlineStart: 18, pointerEvents: zoomed ? 'none' : 'auto', opacity: zoomed ? 0 : undefined } }) : null,
    sideArrows ? roundBtn('next', L.nextPic, 'next', function () { go(idx + 1); }, { disabled: idx >= n - 1, style: { position: 'absolute', top: '50%', marginTop: -20, insetInlineEnd: 18, pointerEvents: zoomed ? 'none' : 'auto', opacity: zoomed ? 0 : undefined } }) : null,
    hasCaption ? React.createElement('div', {
      'aria-live': 'polite',
      style: { position: 'absolute', left: 0, right: 0, bottom: strip ? 88 : 18, height: 46, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 24px', textAlign: 'center', fontSize: 14, lineHeight: 1.4, opacity: zoomed ? 0 : 1, transition: 'opacity .25s' }
    },
      item.title ? React.createElement('div', { style: { fontWeight: 600 } }, item.title) : null,
      item.caption ? React.createElement('div', { style: { opacity: 0.78 } }, item.caption) : null
    ) : null,
    strip ? React.createElement('div', { ref: stripRef, className: 'mocky-ca-strip', style: { position: 'absolute', left: 0, right: 0, bottom: 14, overflowX: 'auto', overflowY: 'hidden', pointerEvents: zoomed ? 'none' : 'auto', padding: '4px 12px', opacity: zoomed ? 0 : 1, transition: 'opacity .25s' } },
      React.createElement('div', { role: 'group', 'aria-label': L.pics, style: { display: 'flex', gap: 6, width: 'max-content', margin: '0 auto', padding: 3 } },
        items.map(function (it2, k) {
          var on = k === idx;
          return React.createElement('button', {
            key: k, type: 'button', className: 'mocky-ca-thumb', 'aria-label': L.slide + ' ' + (k + 1), 'aria-current': on ? 'true' : 'false',
            onClick: function () { go(k); },
            style: { width: 56, height: 42, borderRadius: 6, opacity: on ? 1 : 0.42, transform: on ? 'none' : 'scale(0.88)', boxShadow: on ? '0 0 0 2px #fff' : 'none' }
          }, React.createElement('img', { src: it2.thumb || it2.src, alt: '', draggable: false, style: { display: 'block', width: '100%', height: '100%', maxWidth: 'none', objectFit: 'cover', pointerEvents: 'none' } }));
        })
      )
    ) : null
  );

  /* React events climb a portal to the component that opened it: a key or a
     click in the viewer must not also turn the carousel behind it, or reach a
     handler the page put around the gallery. The viewer is modal. */
  var seal = function (e) { e.stopPropagation(); };
  var overlay = React.createElement('div', {
    ref: rootRef, role: 'dialog', 'aria-modal': 'true', 'aria-label': props.label || L.viewer, tabIndex: -1, dir: rtl ? 'rtl' : undefined,
    onKeyDown: function (e) { onKeyDown(e); e.stopPropagation(); },
    onClick: seal, onPointerDown: seal, onFocus: seal, onBlur: seal, onWheel: seal,
    style: { position: 'fixed', inset: 0, zIndex: 2147482600, color: '#fff', overflow: 'hidden', outline: 'none', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }
  },
    React.createElement('div', { ref: backRef, style: { position: 'absolute', inset: 0, background: 'rgba(9,9,11,0.94)', opacity: may ? 0 : 1 } }),
    React.createElement('div', { onPointerDown: onPointerDown, style: { position: 'absolute', inset: 0 } }, slides),
    chrome
  );
  return typeof ReactDOM !== 'undefined' && ReactDOM.createPortal && typeof document !== 'undefined' ? ReactDOM.createPortal(overlay, document.body) : overlay;
};

/* ---------- AnimatedLightbox: a grid that opens ---------- */

var AnimatedLightbox = function (props) {
  var P = props || {};
  var items = mockyCaItems(P.items) || [];
  var allowed = React.useRef(null);
  if (allowed.current === null) allowed.current = mockyCaMay();
  var openSt = React.useState(null);
  var open = openSt[0], setOpen = openSt[1];
  var btnEls = React.useRef([]);
  var L = mockyCaWords(P.lang || mockyCaPageLang(null));
  var thumbCls = typeof P.thumbClassName === 'string' ? P.thumbClassName : 'aspect-square rounded-xl';
  /* Without a height or an aspect the picture keeps its own proportions. */
  var sized = /(^|\\s)(?:[\\w-]+:)*(aspect-|h-|size-)/.test(thumbCls);
  /* The picture's own proportions decide where it lands. A thumbnail that is
     a different file (a square crop) says nothing about them, so the full
     picture is fetched as soon as a pointer or the focus reaches its
     thumbnail: by the click it has usually arrived. When it has not, the
     viewer waits 80 ms at most (under what reads as a delay; a fifth of a
     second did not) and opens on the best guess, which it corrects when the
     picture arrives. */
  var pending = React.useRef(0);
  var warmed = React.useRef({});
  var warm = function (i) {
    var it = items[i];
    if (!it || !it.thumb || it.thumb === it.src || (it.w > 0 && it.h > 0) || warmed.current[i]) return warmed.current[i];
    var pre = new Image();
    pre.decoding = 'async';
    pre.src = it.src;
    warmed.current[i] = pre;
    return pre;
  };
  var onOpen = function (i) {
    var it = items[i], b = btnEls.current[i];
    var img = b && b.querySelector('img');
    var same = !it.thumb || it.thumb === it.src;
    var known = it.w > 0 && it.h > 0 ? it.w / it.h : (same && img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 0);
    if (known) { setOpen({ i: i, ratio: known }); return; }
    var pre = warm(i) || new Image();
    if (pre.complete && pre.naturalWidth) { setOpen({ i: i, ratio: pre.naturalWidth / pre.naturalHeight }); return; }
    /* A thumbnail that is not square is most likely the same picture made
       smaller; a square one is most likely a crop, and says nothing. */
    var tr = img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 0;
    var guess = tr && Math.abs(tr - 1) > 0.02 ? tr : 0;
    var ticket = ++pending.current;
    var go = function () {
      if (ticket !== pending.current) return;
      pending.current++;
      setOpen({ i: i, ratio: pre.naturalWidth ? pre.naturalWidth / pre.naturalHeight : guess });
    };
    pre.addEventListener('load', go);
    pre.addEventListener('error', go);
    if (!pre.src) pre.src = it.src;
    setTimeout(go, 80);
  };
  /* Same reason as the carousel's root: a grid of absolute cover pictures has
     no width of its own, and in a centred column it was 24 px of gaps. */
  var list = React.createElement('ul', {
    role: 'list', className: 'mocky-ca-grid ' + (typeof P.className === 'string' ? P.className : 'grid grid-cols-2 sm:grid-cols-3 gap-3'),
    style: Object.assign({ listStyle: 'none', margin: 0, padding: 0 }, P.style || null)
  }, items.map(function (it, i) {
    var alt = it.alt != null ? String(it.alt) : (it.title ? String(it.title) : '');
    /* A basis for the case where className lays the list out with flex
       (flex flex-wrap gap-4): a cover picture has no width of its own, so
       each item shrank to 0 and the whole gallery with it. A grid or a
       columns layout ignores it. */
    return React.createElement('li', { key: i, style: { margin: 0, minWidth: 0, flex: '1 1 160px' } },
      React.createElement('button', {
        type: 'button', ref: function (el) { btnEls.current[i] = el; },
        className: 'mocky-ca-gthumb ' + thumbCls, 'aria-haspopup': 'dialog',
        'aria-label': L.open + ': ' + (alt || String(i + 1)),
        onClick: function () { onOpen(i); },
        onPointerEnter: function () { warm(i); }, onFocus: function () { warm(i); }, onPointerDown: function () { warm(i); },
        style: { display: 'block', position: 'relative', width: '100%', padding: 0, margin: 0, border: 0, overflow: 'hidden', isolation: 'isolate', cursor: 'zoom-in', color: 'inherit', background: 'rgba(127,127,127,.14)' }
      }, sized
        ? mockyCaPicture(it.thumb || it.src, '', { position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%' })
        : React.createElement('img', { src: it.thumb || it.src, alt: '', draggable: false, decoding: 'async', style: { display: 'block', width: '100%', height: 'auto' } }))
    );
  }));
  return React.createElement(React.Fragment, null, list, open ? React.createElement(MockyCaLightbox, {
    items: items, start: open.i, ratio: open.ratio, opener: btnEls.current[open.i] || null, words: L, may: allowed.current === true, rtl: P.dir === 'rtl', zoom: P.zoom !== false, label: P.label || L.viewer,
    origin: function (i) { return btnEls.current[i] || null; },
    zoomOf: function (i) {
      var b = btnEls.current[i];
      try { return b && allowed.current && b.matches(':hover') && window.matchMedia('(hover: hover)').matches ? 1.045 : 1; } catch (e) { return 1; }
    },
    onClosed: function (i) { setOpen(null); mockyCaFocus(btnEls.current[i]); }
  }) : null);
};

/* ---------- AnimatedRuler: a graduated strip under a needle ---------- */

var mockyCaDecimals = function (step) {
  var s = String(step);
  var i = s.indexOf('.');
  return i < 0 ? 0 : Math.min(6, s.length - i - 1);
};
/* The ticks of a ruler: one per step, unless that is more than 400, then one
   per group of steps so the strip stays a few hundred elements. */
var mockyCaScale = function (min, max, step, spacing) {
  var count = Math.round((max - min) / step);
  var every = Math.max(1, Math.ceil(count / 400));
  return { count: count, every: every, ticks: Math.floor(count / every) + 1, ppu: spacing / (every * step) };
};
var mockyCaSnapTo = function (v, min, max, step) {
  var k = Math.round((v - min) / step);
  var out = min + k * step;
  out = parseFloat(out.toFixed(mockyCaDecimals(step)));
  return Math.max(min, Math.min(max, out));
};
var AnimatedRuler = function (props) {
  var P = props || {};
  var min = mockyCaNum(P.min, -1e9, 1e9, 0);
  var max = mockyCaNum(P.max, -1e9, 1e9, 100);
  if (!(max > min)) max = min + 1;
  var step = mockyCaNum(P.step, 1e-6, max - min, 1);
  var gapPx = mockyCaNum(P.spacing, 4, 40, 10);
  var sc = mockyCaScale(min, max, step, gapPx);
  var major = Math.max(1, Math.round(mockyCaNum(P.majorEvery, 1, 1000, 10)));
  var dec = mockyCaDecimals(step);
  var unit = P.unit != null ? String(P.unit) : '';
  var fmt = function (v) { return (min < 0 && v > 0 ? '+' : '') + v.toFixed(dec); };
  var initial = mockyCaSnapTo(Number(P.value != null ? P.value : (P.defaultValue != null ? P.defaultValue : (min <= 0 && max >= 0 ? 0 : min))) || 0, min, max, step);

  var allowed = React.useRef(null);
  if (allowed.current === null) allowed.current = mockyCaMay();
  var trackRef = React.useRef(null), strips = React.useRef([]);
  var valSt = React.useState(initial);
  var val = valSt[0], setVal = valSt[1];
  var dragSt = React.useState(false);
  var dragging = dragSt[0], setDragging = dragSt[1];
  var g = React.useRef(null);
  g.current = { min: min, max: max, step: step, ppu: sc.ppu, span: (max - min) * sc.ppu, onChange: P.onChange };
  var S = React.useRef(null);
  if (!S.current) S.current = { x: (initial - min) * sc.ppu, v: 0, target: (initial - min) * sc.ppu, mode: 'idle', raf: 0, last: 0, val: initial };
  var st = S.current;

  var paint = function () {
    var gg = g.current;
    var tr = 'translate3d(' + (-st.x).toFixed(2) + 'px,0,0)';
    for (var i = 0; i < strips.current.length; i++) if (strips.current[i]) strips.current[i].style.transform = tr;
    var v = mockyCaSnapTo(gg.min + st.x / gg.ppu, gg.min, gg.max, gg.step);
    if (v !== st.val) {
      st.val = v;
      setVal(v);
      if (typeof gg.onChange === 'function') { try { gg.onChange(v); } catch (e) { console.error(e); } }
    }
  };
  var frame = function (now) {
    st.raf = 0;
    var dt = st.last ? Math.min(0.064, (now - st.last) / 1000) : 1 / 60;
    st.last = now;
    var a = { x: st.x, v: st.v };
    var done = mockyCaSpring(a, st.target, dt, 190, 1, 0.05);
    st.x = a.x; st.v = a.v;
    paint();
    if (!done) st.raf = requestAnimationFrame(frame); else { st.last = 0; st.mode = 'idle'; }
  };
  var toValue = function (v, vel) {
    var gg = g.current;
    var x = (mockyCaSnapTo(v, gg.min, gg.max, gg.step) - gg.min) * gg.ppu;
    st.target = x;
    if (!allowed.current) { st.x = x; st.v = 0; paint(); return; }
    if (typeof vel === 'number') st.v = vel;
    st.mode = 'spring';
    if (!st.raf) st.raf = requestAnimationFrame(frame);
  };
  var stop = function () { if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; } st.last = 0; st.v = 0; st.mode = 'idle'; };
  var gesture = React.useRef(null);
  React.useEffect(function () { return function () { stop(); if (gesture.current) gesture.current(); }; }, []);
  React.useLayoutEffect(function () { paint(); });
  React.useEffect(function () {
    if (P.value == null) return;
    var v = Number(P.value);
    if (isFinite(v) && mockyCaSnapTo(v, min, max, step) !== st.val) toValue(v);
  }, [P.value]);

  var rubberPx = function (x) { return 120 * (1 - 1 / (x * 0.0046 + 1)); };
  var onPointerDown = function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var tr = trackRef.current;
    if (!tr) return;
    stop();
    var gg = g.current, x0 = e.clientX, sx = st.x, live = false, samples = [];
    var r = tr.getBoundingClientRect();
    var move = function (ev) {
      var dx = ev.clientX - x0;
      if (!live) { if (Math.abs(dx) < 3) return; live = true; setDragging(true); }
      var raw = sx - dx;
      st.x = raw < 0 ? -rubberPx(-raw) : (raw > gg.span ? gg.span + rubberPx(raw - gg.span) : raw);
      var now = performance.now();
      samples.push([now, raw]);
      while (samples.length > 2 && now - samples[0][0] > 100) samples.shift();
      paint();
    };
    var off = function () {
      gesture.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    var up = function (ev) {
      off();
      if (!live) {
        /* A tap on a tick goes to it. */
        toValue(gg.min + (st.x + (ev.clientX - (r.left + r.width / 2))) / gg.ppu);
        return;
      }
      setDragging(false);
      var vel = 0;
      if (samples.length > 1) {
        var a = samples[0], b = samples[samples.length - 1];
        if (b[0] - a[0] > 0 && performance.now() - b[0] < 80) vel = (b[1] - a[1]) / ((b[0] - a[0]) / 1000);
      }
      var land = Math.max(0, Math.min(gg.span, st.x + vel * 0.22));
      toValue(gg.min + land / gg.ppu, vel);
    };
    if (gesture.current) gesture.current();
    gesture.current = off;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  React.useEffect(function () {
    var tr = trackRef.current;
    if (!tr) return;
    var timer = 0;
    var onWheel = function (e) {
      var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (!d || e.ctrlKey) return;
      e.preventDefault();
      if (e.deltaMode === 1) d *= 33;
      var gg = g.current;
      stop();
      st.x = Math.max(0, Math.min(gg.span, st.x + d));
      st.target = st.x;
      paint();
      clearTimeout(timer);
      timer = setTimeout(function () { toValue(gg.min + st.x / gg.ppu); }, 120);
    };
    tr.addEventListener('wheel', onWheel, { passive: false });
    return function () { tr.removeEventListener('wheel', onWheel); clearTimeout(timer); };
  }, []);
  var onKeyDown = function (e) {
    var gg = g.current;
    var cur = st.mode === 'spring' ? gg.min + st.target / gg.ppu : st.val;
    var big = gg.step * major * sc.every;
    var v = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v = cur + gg.step;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v = cur - gg.step;
    else if (e.key === 'PageUp') v = cur + big;
    else if (e.key === 'PageDown') v = cur - big;
    else if (e.key === 'Home') v = gg.min;
    else if (e.key === 'End') v = gg.max;
    if (v == null) return;
    e.preventDefault();
    toValue(v);
  };

  var accent = typeof P.accent === 'string' && P.accent ? P.accent : 'currentColor';
  var ticks = function (bright) {
    return mockyCaRange(sc.ticks).map(function (k) {
      var isMajor = k % major === 0;
      var h = isMajor ? 22 : 12;
      return React.createElement('span', { key: k, style: { position: 'absolute', left: k * gapPx, top: '50%', width: 1.5, height: h, marginLeft: -0.75, marginTop: -h / 2, borderRadius: 1, background: 'currentColor', opacity: bright ? 1 : (isMajor ? 0.5 : 0.26) } });
    });
  };
  var x0 = ((initial - min) * sc.ppu);
  var stripStyle = { position: 'absolute', left: '50%', top: 0, bottom: 0, width: 0, transform: 'translate3d(' + (-(st.x != null ? st.x : x0)).toFixed(2) + 'px,0,0)', willChange: 'transform' };
  /* Full width by the stylesheet, not inline: an inline width beat w-80. */
  return React.createElement('div', { className: 'mocky-ca-ruler' + (typeof P.className === 'string' && P.className ? ' ' + P.className : ''), style: Object.assign({ userSelect: 'none', WebkitUserSelect: 'none' }, P.style || null) },
    P.showValue === false ? null : React.createElement('div', {
      'aria-hidden': true,
      style: { position: 'relative', width: 60, height: 60, margin: '0 auto 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 500, fontVariantNumeric: 'tabular-nums' }
    },
      React.createElement('span', { style: { position: 'absolute', inset: 0, borderRadius: 9999, border: '1.5px solid currentColor', opacity: 0.5 } }),
      fmt(val) + unit
    ),
    React.createElement('div', {
      ref: trackRef, className: 'mocky-ca-dial', role: 'slider', tabIndex: 0, dir: 'ltr',
      'aria-label': P.label || mockyCaWords(P.lang || mockyCaPageLang(null)).value,
      'aria-valuemin': min, 'aria-valuemax': max, 'aria-valuenow': val, 'aria-valuetext': fmt(val) + unit, 'aria-orientation': 'horizontal',
      onKeyDown: onKeyDown, onPointerDown: onPointerDown,
      style: { position: 'relative', height: 48, borderRadius: 8, touchAction: 'pan-y', cursor: dragging ? 'grabbing' : 'grab' }
    },
      React.createElement('div', {
        'aria-hidden': true,
        style: { position: 'absolute', inset: 0, overflow: 'hidden', WebkitMaskImage: 'linear-gradient(to right, transparent, #000 22%, #000 78%, transparent)', maskImage: 'linear-gradient(to right, transparent, #000 22%, #000 78%, transparent)' }
      },
        React.createElement('div', { ref: function (el) { strips.current[0] = el; }, style: stripStyle }, ticks(false)),
        React.createElement('div', {
          style: { position: 'absolute', inset: 0, WebkitMaskImage: 'linear-gradient(to right, transparent calc(50% - 64px), #000 calc(50% - 6px), #000 calc(50% + 6px), transparent calc(50% + 64px))', maskImage: 'linear-gradient(to right, transparent calc(50% - 64px), #000 calc(50% - 6px), #000 calc(50% + 6px), transparent calc(50% + 64px))' }
        }, React.createElement('div', { ref: function (el) { strips.current[1] = el; }, style: stripStyle }, ticks(true)))
      ),
      React.createElement('div', { 'aria-hidden': true, style: { position: 'absolute', left: '50%', top: 4, bottom: 4, width: 2, marginLeft: -1, borderRadius: 2, background: accent } })
    )
  );
};`

const enumList = (xs: readonly string[]) => xs.map((x) => `"${x}"`).join(', ')

export const CAROUSEL_COMPONENTS: CapabilityComponent[] = [
  {
    name: 'AnimatedCarousel',
    signature:
      '<AnimatedCarousel items={[{ src, alt, title, caption, href }]} perView={{ base: 1, md: 2, lg: 3 }} gap={16} effect="slide" loop autoplay={5000} pagination="dots" arrows="below" thumbnails lightbox parallax aspect="4/3" label="Nos projets" lang="fr" onChange={(i) => …} className="…" />',
    description:
      'A finished carousel: drag/swipe with inertia and snapping, trackpad, arrow keys, screen-reader labels — nothing to compute, never build one by hand. Give `items` (pictures: `src` required, `alt`, optional `title`/`caption` printed over the picture, `href`, `thumb`) OR children (each child is one slide; give it h-full to match heights; with `loop` plus `bleed`, `effect="coverflow"` or fewer than twice `perView` plus one children, children are drawn more than once, so keep a field\'s value in the screen\'s state and give no id inside a slide). ' +
      '`perView` slides in view (1–8; a fraction like 1.2 lets the neighbours peek; {base, sm, md, lg, xl} is responsive), `gap` in px (16). ' +
      `\`effect\` is EXACTLY one of ${enumList(CAROUSEL_EFFECTS)}: "scale" shrinks and dims the neighbours, "coverflow" is a 3D album wall (for a coverflow alone, AnimatedGallery is the dedicated stage when it is listed; this one when the row also needs dots, thumbnails, autoplay or a lightbox), "fade" cross-fades one at a time, "arc" lays cards on a curve; every effect but "slide" centres the current slide. ` +
      `\`align\` ${enumList(CAROUSEL_ALIGNS)}. \`loop\` wraps round seamlessly. \`snap={false}\` scrolls freely with momentum. ` +
      '`autoplay` (true = 5000, or ms) advances by itself with a pause button, and stops on hover, keyboard focus, drag, off screen and under reduced motion. ' +
      `\`pagination\` is one of ${enumList(CAROUSEL_PAGINATIONS)} ("dots-scale": dots shrink with distance; "count": "3 / 12"; "bar": a scrubber the visitor can drag). \`arrows\` is one of ${enumList(CAROUSEL_ARROWS)} ("sides" floats them over the slides). ` +
      '`thumbnails` (with items, or an array of srcs; not with `vertical`) adds a clickable strip; `lightbox` (items only, `zoom` optional) opens a picture full-screen, growing out of it. `parallax` (true or 0.1–0.5) slides each picture inside its frame (on children, mark the element with data-parallax). `aspect` of the pictures ("4/3", "16/9", "square", "video", "portrait"). ' +
      '`vertical` stacks the slides (give the carousel a height class; the mouse wheel turns it only after a click inside it, so a page still scrolls past it). It fills the width of its container wherever it is put; a w-* or max-w-* class narrows it. `bleed` lets slides show past its box (put it in an overflow-hidden section). `dir="rtl"`; `lang` "fr" or "en" names the controls; `label` names the carousel, always give one; `defaultIndex` picks the first slide shown; `index` + `onChange(i)` drive it from outside (a caption, a counter). `slideClassName` styles each picture or slide (pictures default to 16 px corners: "rounded-none" removes them). `drag={false}`, `wheel={false}` turn those gestures off. The controls take the text colour (text-white on a dark section). ' +
      'A value outside a list falls back to its default and an item without `src` is skipped, so nothing throws; with motion off every change lands at once and autoplay never starts.',
    tags: ['carousel', 'slider', 'slideshow', 'gallery', 'swipe', 'coverflow', 'thumbnails', 'autoplay'],
  },
  {
    name: 'AnimatedLightbox',
    signature:
      '<AnimatedLightbox items={[{ src, alt, caption, thumb }]} className="grid grid-cols-2 md:grid-cols-4 gap-3" thumbClassName="aspect-square rounded-xl" lang="fr" />',
    description:
      'A grid of pictures that open full-screen by growing out of their thumbnail; inside: swipe, arrows or the thumbnail strip for the others, a counter, the caption, double-tap / pinch / button zoom (`zoom={false}` removes it); Escape, a tap outside or a swipe down closes it back onto the thumbnail of the picture shown. `className` lays out the grid (default 2–3 columns; a grid, flex-wrap or columns class), `thumbClassName` styles each thumbnail (default "aspect-square rounded-xl"; without an aspect or height class a picture keeps its own proportions). Each item needs `src`. For a portfolio, a product\'s photos, a gallery page; for one scrolling row use AnimatedCarousel with `lightbox`.',
    tags: ['lightbox', 'gallery', 'grid', 'photos', 'zoom', 'fullscreen'],
  },
  {
    name: 'AnimatedRuler',
    signature: '<AnimatedRuler min={-100} max={100} step={1} defaultValue={0} unit="%" label="Exposition" onChange={(v) => …} />',
    description:
      'A value picker like a camera\'s exposure dial: a graduated strip dragged (with momentum, snapping to `step`) under a fixed needle, the value shown above it. Keyboard (arrows, Page Up/Down, Home/End), trackpad and a tap on a tick also set it. `majorEvery` ticks between long ticks (10), `accent` colours the needle (default the text colour), `showValue={false}` hides the number, `value` controls it. For a setting on a range (exposure, temperature, a tip, an angle), never for a choice between named options.',
    tags: ['slider', 'dial', 'ruler', 'picker', 'range', 'exposure'],
  },
]
