import type { CapabilityComponent } from '../types'

/**
 * `<AnimatedGallery>` — pictures arranged in space: a coverflow, a drum, a
 * helix, a sphere, a dial, a deck, a runway, a fanned hand.
 *
 * WHY CSS 3D AND NOT A SCENE
 *
 * A browser keeps about sixteen live WebGL contexts per renderer and silently
 * kills the oldest past that, which is why `<Scene3D>` is rationed per page
 * (CLAUDE.md, "3D in a generated page"). A gallery is planes in space — exactly
 * what `preserve-3d` draws natively — so it costs no context at all, a picture
 * from another site needs no CORS (it is an <img>, not a texture), and the card
 * the visitor clicks IS the element under the pointer: no ray casting.
 *
 * ONE POSE FUNCTION, TWO WAYS TO DRAW IT
 *
 * Every layout is a function from "how far is item i from the front" to a
 * position and a 3×3 rotation, computed here in the same conventions CSS uses.
 * The live frame writes it as one `matrix3d` inside a shared perspective. The
 * capture shell (`__mockyStill`) gets the SAME pose projected by hand to a 2D
 * `matrix()` with an explicit z-index: html2canvas keeps only the affine part
 * of a matrix3d, ignores `perspective` and `backface-visibility`, and paints in
 * DOM order — measured with the kit lab, a flip card photographed as its back
 * face, mirrored. A thumbnail drawn from the projection is the gallery as the
 * eye saw it, minus the trapezoid.
 *
 * NO CARD IS EVER SEEN FROM BEHIND
 *
 * On a drum or a sphere half the cards face away. Hiding them leaves a sphere
 * that is a bowl; showing their backs mirrors every picture. A card that turns
 * past edge-on is turned half a turn about its own vertical axis — the same
 * plane, so the switch happens while it is a line and nobody sees it — and the
 * far side reads as the inside of the drum, dimmed and softened by distance.
 *
 * THE STILL CONTRACT
 *
 * Decided once at mount (the hooks trap, docs/muse/animations.md): "Sans
 * animation", reduced motion and a hidden document jump every move to its end,
 * stop the drift and the autoplay, and keep every gesture working instantly. A
 * server render — the first frame a capture keeps — already holds the resting
 * pose with every visible card at full strength, so nothing waits for a frame
 * loop to become readable. Motion (the library) is not used: the spring, the
 * inertia and the drift are thirty lines each and work where Motion is absent.
 */
export const Gallery3DSource = `var mockyG3Layouts = ['coverflow', 'barrel', 'helix', 'sphere', 'ring', 'stack', 'runway', 'cards'];
var mockyG3Captions = ['below', 'overlay', 'none'];
/* periodic: the pose repeats every n items, so a loop has no seam to hide.
   drift: autoplay is a slow continuous turn rather than one step at a time. */
var mockyG3Cfg = {
  coverflow: { drift: false, periodic: false, drag: 'x', aspect: 0.75, fade: 'x' },
  barrel: { drift: true, periodic: true, drag: 'x', aspect: 0.72, fade: 'x' },
  helix: { drift: true, periodic: false, drag: 'xy', aspect: 0.75, fade: 'y' },
  sphere: { drift: true, periodic: true, drag: 'sphere', aspect: 0.75, fade: '' },
  ring: { drift: true, periodic: true, drag: 'angle', aspect: 0.75, fade: '' },
  stack: { drift: false, periodic: true, drag: 'throw', aspect: 0.75, fade: '' },
  runway: { drift: false, periodic: false, drag: 'x', aspect: 0.8, fade: 'x' },
  cards: { drift: false, periodic: false, drag: 'x', aspect: 0.7, fade: 'x' }
};
var mockyG3StackTilt = [0.026, -0.03, 0.018, -0.022, 0.03, -0.016, 0.022, -0.026, 0.014];
var mockyG3Num = function (v, lo, hi, d) {
  var n = typeof v === 'number' ? v : parseFloat(v);
  return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};
var mockyG3Clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
var mockyG3Smooth = function (a, b, x) { var t = mockyG3Clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
var mockyG3Mod = function (a, n) { return ((a % n) + n) % n; };
var mockyG3Wrap = function (d, n) { return d - n * Math.round(d / n); };
var mockyG3WrapAngle = function (a) { return a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); };
/* Row-major 3×3 rotations in CSS's own axes (x right, y DOWN, z towards the
   viewer), so rotateY(a) here is the matrix the browser builds for it. */
var mockyG3RX = function (a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
var mockyG3RY = function (a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
var mockyG3RZ = function (a) { var c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
var mockyG3Mul = function (A, B) {
  var o = [];
  for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) o.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]);
  return o;
};
var mockyG3Id = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/* How squarely a card faces the EYE, not the z axis: in perspective a card at
   the rim of a sphere is seen edge-on while its normal still leans towards the
   viewer, and judged on z alone it stayed bright there — a sphere ringed with
   slivers. 1 = square on, 0 = edge-on, < 0 = turned away. */
var mockyG3Facing = function (m, x, y, z, P) {
  var vx = x, vy = y, vz = z - P, l = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1;
  return -(m[2] * vx + m[5] * vy + m[8] * vz) / l;
};
var mockyG3Aspect = function (v, d) {
  if (typeof v === 'string' && v.indexOf('/') > 0) { var p = v.split('/'); v = parseFloat(p[0]) / parseFloat(p[1]); }
  return mockyG3Num(v, 0.3, 3.5, d);
};
/* Two reasons a gallery holds still, read once at mount: the user's (the
   switch, reduced motion, a hidden document) and the capture shell's, which
   also needs the html2canvas-safe drawing. */
var mockyG3Mode = function () {
  if (typeof window === 'undefined') return { live: false, flat: false };
  var flat = false, live = true;
  try {
    flat = !!window.__mockyStill;
    if (flat || window.__mockyAnimations === false) live = false;
    if (typeof document !== 'undefined' && document.hidden) live = false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) live = false;
  } catch (e) { live = false; }
  return { live: live, flat: flat };
};
/* How much of a phone this stage is: 0 at 1000 px and wider, 1 at 400 and
   narrower. Every share of the width grows with it — fixed fractions of a
   390 px stage drew an 84 px coverflow card in a mostly empty box, where a
   phone wants the picture in front to dominate. */
var mockyG3Narrow = function (W) { return mockyG3Smooth(1000, 400, W); };
var mockyG3Height = function (layout, W) {
  var f = { coverflow: [0.44, 0.8], barrel: [0.44, 0.82], helix: [0.62, 1.25], sphere: [0.62, 1.0], ring: [0.62, 1.0], stack: [0.56, 1.15], runway: [0.48, 0.9], cards: [0.5, 0.95] }[layout] || [0.5, 0.9];
  var nar = mockyG3Narrow(W);
  /* 640 and not 720: a helix or a sphere in a 1,216 px column took 720 px,
     and on a 1280 × 800 screen its caption bar and buttons were below the
     fold. 640 plus the fullest bar (~115 px) still fits one. */
  return Math.round(mockyG3Clamp(W * (f[0] + (f[1] - f[0]) * nar), 300, 640));
};
/* Fibonacci points: as even a cover of the sphere as n allows. Then put in
   READING order — latitude bands from the top, each band eastwards, starting
   where the band above ended — so item i + 1 is a neighbour of item i. In raw
   Fibonacci order consecutive points are 137° apart, so "Next" had no
   meaning on the sphere and its buttons did nothing. Latitude is positive
   upwards (rotateX tilts a normal up); eastwards is to the RIGHT on screen. */
var mockyG3SpherePoints = function (n) {
  var raw = [];
  for (var i = 0; i < n; i++) {
    var y = 1 - 2 * (i + 0.5) / n;
    raw.push({ lat: Math.asin(mockyG3Clamp(y, -1, 1)), lon: mockyG3WrapAngle(i * 2.399963229728653) });
  }
  var B = Math.max(1, Math.round(Math.sqrt(n * Math.PI) / 2)), bands = [];
  for (var b = 0; b < B; b++) bands.push([]);
  for (var j = 0; j < n; j++) bands[Math.min(B - 1, Math.floor((Math.PI / 2 - raw[j].lat) / (Math.PI / B)))].push(raw[j]);
  var out = [], at = -Math.PI;
  for (var k = 0; k < B; k++) {
    var band = bands[k].sort(function (p, q) { return p.lon - q.lon; });
    if (!band.length) continue;
    var s0 = 0;
    for (var m = 0; m < band.length; m++) if (band[m].lon >= at) { s0 = m; break; }
    for (var r = 0; r < band.length; r++) out.push(band[(s0 + r) % band.length]);
    at = out[out.length - 1].lon;
  }
  return out;
};
/* Sizes, radii and the camera for one layout in a stage of W × H pixels. */
var mockyG3Geo = function (layout, W, H, n, itemWidth, A) {
  var M = Math.min(W, H), w, g = { layout: layout, W: W, H: H, n: n };
  var N = Math.max(1, n), nar = mockyG3Narrow(W);
  if (layout === 'coverflow') w = Math.min(W * (0.27 + 0.25 * nar), H * 0.8 * A, 400);
  else if (layout === 'barrel') w = Math.min(W * (0.2 + 0.14 * nar), H * 0.72 * A, 340);
  else if (layout === 'helix') w = Math.min(W * (0.15 + 0.13 * nar), H * 0.3 * A, 240);
  else if (layout === 'stack') w = Math.min(W * (0.34 + 0.3 * nar), H * 0.68 * A, 360);
  else if (layout === 'runway') w = Math.min(W * (0.28 + 0.24 * nar), H * 0.72 * A, 380);
  else if (layout === 'cards') w = Math.min(W * (0.18 + 0.16 * nar), H * 0.56 * A, 240);
  else if (layout === 'sphere') { var R0 = M * (0.42 + 0.04 * nar); w = Math.min(R0 * Math.sqrt(4 * Math.PI * A / (Math.max(N, 6) * 1.9)), R0 * 0.8 * A); }
  else { var h0 = M * 0.25; w = Math.min(h0 * A, 2 * Math.PI * (M * 0.44 - h0 * 0.55) / Math.max(N, 3) * 0.8); }
  if (itemWidth) w = mockyG3Num(itemWidth, 40, 900, w);
  w = Math.max(36, Math.round(w));
  var h = Math.round(w / A);
  g.w = w; g.h = h; g.vis = 6;
  if (layout === 'coverflow') { g.P = w * 3.6; g.unit = w * 0.42; g.vis = Math.max(2, Math.min(7, (W / 2 - w * 0.66) / (w * 0.24) + 1)); }
  else if (layout === 'barrel') {
    g.step = 2 * Math.PI / Math.max(N, 3);
    g.R = Math.max(w * 0.62, w * 1.07 / (2 * Math.tan(g.step / 2)));
    if (g.R > w * 3.4) { g.R = w * 3.4; g.step = 2 * Math.atan(w * 1.07 / (2 * g.R)); g.open = true; }
    g.P = Math.max(w * 3.2, g.R * 1.9); g.unit = g.R * g.step;
  } else if (layout === 'helix') {
    g.turn = mockyG3Clamp(Math.round(N / 2.4), 6, 11);
    g.step = 2 * Math.PI / g.turn;
    g.R = w * 1.08 / (2 * Math.sin(g.step / 2));
    g.rise = h * 0.24; g.vis = g.turn * 0.85;
    g.P = Math.max(w * 4, g.R * 2.6); g.unit = g.R * g.step * 0.9; g.unitY = g.rise * 1.6;
  } else if (layout === 'sphere') {
    g.R = itemWidth ? Math.max(w, w * Math.sqrt(Math.max(N, 6) * 1.9 / (4 * Math.PI * A))) : M * (0.42 + 0.04 * nar);
    g.P = g.R * 3.6; g.unit = g.R; g.pts = mockyG3SpherePoints(n);
  } else if (layout === 'ring') {
    g.step = 2 * Math.PI / Math.max(N, 1);
    g.R = Math.max(w * 0.7, M * 0.44 - h * 0.62);
    g.P = M * 1.7; g.tilt = -0.32;
  } else if (layout === 'stack') { g.depth = Math.min(4, Math.max(0, N - 1)); g.P = w * 4.5; g.unit = w * 1.25 * Math.PI; }
  else if (layout === 'runway') { g.P = w * 3.2; g.unit = w * 0.55; g.x0 = -Math.min(W * 0.16, w * 0.6); g.vis = 6; }
  else if (layout === 'cards') {
    g.spread = Math.min(0.105, 1.2 / Math.max(1, N - 1)) * (1 - 0.25 * nar);
    g.vis = Math.min(6.5, 0.62 / g.spread + 1);
    /* The hand is centred on its own bounding box — the raised card's top to
       the lowest corner of the outermost card still drawn — and shrunk when
       that box is taller than the stage: a fan clipped by an invisible edge
       reads as a mistake. */
    var fan = function (hh, v) {
      var tm = Math.max(0, Math.min(v - 1, (N - 1) / 2)) * g.spread;
      var ww = hh * A, Rp = hh * 2.8;
      var low = Rp * (1 - Math.cos(tm)) + hh / 2 * Math.cos(tm) + ww / 2 * Math.sin(tm);
      return { low: low, top: -hh * 0.13 - hh * 0.53, side: Rp * Math.sin(tm) + ww / 2 * Math.cos(tm) + hh / 2 * Math.sin(tm) };
    };
    /* Too wide for the stage (a phone): the hand holds FEWER cards rather than
       smaller ones — a fan of eleven thumbnails is not a hand anyone reads. */
    if (!itemWidth) while (g.vis > 2.5 && fan(h, g.vis).side > W * 0.48) g.vis -= 0.25;
    var F = fan(h, g.vis);
    if (!itemWidth && F.low - F.top > H * 0.86) { h = Math.max(48, Math.floor(h * H * 0.86 / (F.low - F.top))); w = Math.round(h * A); g.w = w; g.h = h; F = fan(h, g.vis); }
    g.y0 = -(F.low + F.top) / 2;
    g.Rp = h * 2.8; g.P = w * 5; g.unit = g.Rp * g.spread;
  }
  g.wheelUnit = (g.unit || w) * 1.6;
  return g;
};
/* Where item i stands: a position in pixels from the stage centre, a rotation,
   a scale, an opacity, a blur, and which way its face points (f < 0: away). */
var mockyG3Pose = function (i, g, s) {
  var n = g.n, L = g.layout, x = 0, y = 0, z = 0, m = mockyG3Id, sc = 1, o = 1, b = 0, f = 1, dk = 0;
  var hov = s.hover[i] || 0;
  if (L === 'sphere') {
    var pt = g.pts[i] || { lat: 0, lon: 0 };
    m = mockyG3Mul(mockyG3RX(s.pitch.x), mockyG3Mul(mockyG3RY(s.yaw.x + pt.lon), mockyG3RX(pt.lat)));
    x = m[2] * g.R; y = m[5] * g.R; z = m[8] * g.R - g.R; f = mockyG3Facing(m, x, y, z, g.P);
    /* Edge-on a card is a line, and a sphere ringed with lines reads as
       broken: the rim is where every card is faintest, on both sides of it. */
    o = f > 0 ? mockyG3Smooth(0.03, 0.55, f) : 0.32 * mockyG3Smooth(0.03, 0.55, -f);
    b = f > 0.4 ? 0 : (0.4 - f) * 2.2;
    sc = 1 + 0.06 * hov;
    return { x: x, y: y, z: z, m: f < 0 ? mockyG3Mul(m, mockyG3RY(Math.PI)) : m, s: sc, o: o, b: g.blurOn ? b : 0, f: f };
  }
  var d = i - s.pos.x;
  if (L === 'stack') d = mockyG3Mod(d + 1, n) - 1;
  else if (g.loop) d = mockyG3Wrap(d, n);
  var ad = Math.abs(d);
  if (L === 'coverflow') {
    var a = mockyG3Clamp(d, -1, 1), r = d - a;
    x = a * g.w * 0.66 + r * g.w * 0.24;
    z = -Math.abs(a) * g.w * 0.5 - Math.abs(r) * g.w * 0.05 + hov * g.w * 0.06;
    m = mockyG3RY(-a * 1.08);
    o = 1 - mockyG3Smooth(g.vis - 1, g.vis + 0.4, ad);
  } else if (L === 'barrel') {
    var ph = d * g.step;
    x = g.R * Math.sin(ph); z = g.R * Math.cos(ph) - g.R + hov * g.w * 0.05;
    m = mockyG3RY(ph); f = mockyG3Facing(m, x, y, z, g.P);
    o = f > 0 ? mockyG3Smooth(0.03, 0.6, f) : 0.34 * mockyG3Smooth(0.03, 0.55, -f);
    b = f > 0.4 ? 0 : (0.4 - f) * 2.2;
    if (g.open) o *= 1 - mockyG3Smooth(n / 2 - 1.4, n / 2 - 0.5, ad);
  } else if (L === 'helix') {
    var hp = d * g.step;
    x = g.R * Math.sin(hp); z = g.R * Math.cos(hp) - g.R; y = -d * g.rise; f = Math.cos(hp);
    m = mockyG3RY(Math.sin(hp) * 0.62);
    sc = 1 + 0.06 * hov;
    /* The far side is DARKER, not thinner: at an opacity under 1 the cards in
       front of it showed through it, their edges and numbers inside its
       picture, which reads as a rendering ghost rather than as depth. Opacity
       is kept for the ends of the visible stretch, where nothing overlaps. */
    o = 1 - mockyG3Smooth(g.vis - 1, g.vis + 0.5, ad);
    dk = 0.5 * (1 - mockyG3Smooth(-0.9, 1, f));
    b = (1 - f) * 1.1;
    if (g.loop) o *= 1 - mockyG3Smooth(n / 2 - 1.4, n / 2 - 0.5, ad);
    f = 1;
  } else if (L === 'ring') {
    var th = d * g.step;
    var px = g.R * Math.sin(th), py = -g.R * Math.cos(th);
    var near = 1 - mockyG3Smooth(0, 1, ad);
    var T = mockyG3RX(g.tilt);
    x = px; y = py * T[4]; z = py * T[7] + near * g.w * 0.12;
    m = mockyG3Mul(T, mockyG3RZ(0.3 * Math.sin(th)));
    sc = 1 + 0.3 * near + 0.06 * hov;
    o = 0.5 + 0.5 * (1 - mockyG3Smooth(0, Math.max(2, n / 4), ad));
  } else if (L === 'stack') {
    var back = function (k) {
      var kk = Math.min(k, g.depth + 1);
      /* Each card further back is darker and still OPAQUE: a deck of
         translucent cards showed the one behind through the strip of each card
         in front. Only the card leaving the rear fades, with nothing behind it. */
      return { y: -kk * g.h * 0.07, z: -kk * g.w * 0.16, k: kk * 0.075, o: k <= g.depth ? 1 : 1 - mockyG3Smooth(g.depth, g.depth + 1, k) };
    };
    /* A loose deck: each card keeps its own small tilt (by identity, so it
       travels with the card), alternating in sign. Turned about its CENTRE, a
       tilted card's lower corner poked out under the front card as a dark
       sliver while the deck fanned upwards; turned about its bottom edge, only
       the top — the part that shows — swings. */
    var jit = mockyG3StackTilt[i % mockyG3StackTilt.length], ja = 0;
    if (d >= 0) {
      var B = back(d);
      y = B.y; z = B.z; o = B.o; dk = B.k;
      ja = jit * mockyG3Smooth(0, 1, d);
      m = mockyG3RZ(ja);
    } else {
      var u = -d, e = Math.sin(Math.PI * u), q = mockyG3Smooth(0, 1, u), E = back(n - 1), side = s.side || 1;
      ja = jit * q;
      x = side * Math.min(g.w * 1.2, g.W * 0.5) * e;
      y = E.y * q - g.h * 0.1 * e;
      z = E.z * q + g.w * 0.22 * e;
      /* Full strength while it is out to the side; it only fades as it tucks in
         behind the last card that is still drawn. */
      o = 1 + (E.o - 1) * mockyG3Smooth(0.7, 1, u);
      dk = E.k * q;
      m = mockyG3Mul(mockyG3RY(side * 0.32 * e), mockyG3RZ(side * 0.22 * e + ja));
    }
    x += Math.sin(ja) * g.h / 2;
    y += (1 - Math.cos(ja)) * g.h / 2 + g.depth * g.h * 0.035;
  } else if (L === 'runway') {
    if (d >= 0) {
      x = g.x0 + d * g.w * 0.34; z = -d * g.w * 0.92;
      o = 1 - mockyG3Smooth(g.vis - 1.5, g.vis + 0.5, d);
      b = Math.min(d, 6) * 1.25;
    } else {
      x = g.x0 + d * g.w * 0.6; z = -d * g.w * 1.25;
      o = mockyG3Clamp(1 + d * 1.6, 0, 1);
      b = -d * 4;
    }
    y = g.h * 0.08;
    m = mockyG3RY(-0.22);
  } else if (L === 'cards') {
    var t = d * g.spread, lift = 1 - mockyG3Smooth(0, 1, ad);
    x = g.Rp * Math.sin(t);
    y = g.Rp * (1 - Math.cos(t)) - g.h * 0.13 * lift - g.h * 0.07 * hov + g.y0;
    z = -ad * 6 + lift * 24;
    m = mockyG3Mul(mockyG3RY(-t * 0.35), mockyG3RZ(t));
    sc = 1 + 0.05 * lift;
    o = 1 - mockyG3Smooth(g.vis - 1, g.vis + 0.5, ad);
  }
  if (g.loop && !g.periodic && L !== 'helix') o *= 1 - mockyG3Smooth(n / 2 - 1.4, n / 2 - 0.5, ad);
  if (f < 0) m = mockyG3Mul(m, mockyG3RY(Math.PI));
  return { x: x, y: y, z: z, m: m, s: sc, o: o, b: g.blurOn ? b : 0, f: f, k: dk };
};
var mockyG3R = function (v) { return Math.round(v * 1000) / 1000; };
/* The pose as CSS. Live: one matrix3d in the shared perspective. Flat (the
   capture shell): the same pose projected to a 2D matrix, sorted by depth. */
var mockyG3Css = function (p, g, flat) {
  var hidden = p.o < 0.005 || p.z > g.P * 0.8;
  var m = p.m, sc = p.s, t;
  if (flat) {
    var k = g.P / Math.max(1, g.P - p.z);
    t = 'matrix(' + [m[0] * sc * k, m[3] * sc * k, m[1] * sc * k, m[4] * sc * k, p.x * k, p.y * k].map(mockyG3R).join(',') + ')';
  } else {
    t = 'matrix3d(' + [m[0] * sc, m[3] * sc, m[6] * sc, 0, m[1] * sc, m[4] * sc, m[7] * sc, 0, m[2] * sc, m[5] * sc, m[8] * sc, 0, p.x, p.y, p.z, 1].map(mockyG3R).join(',') + ')';
  }
  var bl = Math.round(p.b * 2) / 2, dk = Math.round((p.k || 0) * 50) / 50, fl = [];
  if (dk >= 0.02) fl.push('brightness(' + mockyG3R(1 - dk) + ')');
  if (bl >= 0.5) fl.push('blur(' + bl + 'px)');
  return {
    transform: t,
    opacity: hidden ? 0 : mockyG3R(Math.min(1, p.o)),
    visibility: hidden ? 'hidden' : 'visible',
    zIndex: 2000 + Math.round(p.z),
    filter: fl.length ? fl.join(' ') : 'none'
  };
};
var mockyG3NewState = function (layout, n, initial, g) {
  var ax = function (x) { return { x: x, v: 0, t: x }; };
  var s = { layout: layout, n: n, pos: ax(0), yaw: ax(0), pitch: ax(0), side: 1, hover: [], hoverIdx: -1, dragging: false, raf: 0, last: 0, visible: true, cache: [], lastTouch: 0, paused: false, held: false, cur: 0 };
  var i0 = mockyG3Clamp(Math.round(initial), 0, Math.max(0, n - 1));
  if (layout === 'sphere' && g.pts && g.pts[i0]) {
    s.yaw = ax(-g.pts[i0].lon);
    s.pitch = ax(mockyG3Clamp(-g.pts[i0].lat, -1.25, 1.25));
  } else s.pos = ax(i0);
  s.cur = i0;
  return s;
};
/* One axis: a spring towards a target, or — with no target — a velocity that
   eases towards the drift (autoplay's slow turn) or towards rest (inertia).
   Fixed sub-steps, so a long frame cannot make the spring explode. */
var mockyG3Axis = function (a, dt, drift, live, soft) {
  if (a.t !== null) {
    if (!live) { a.x = a.t; a.v = 0; return false; }
    var steps = Math.max(1, Math.ceil(dt * 240)), h = dt / steps;
    var K = soft ? 95 : 170, C = soft ? 18 : 23;
    for (var k = 0; k < steps; k++) { a.v += (-K * (a.x - a.t) - C * a.v) * h; a.x += a.v * h; }
    if (Math.abs(a.x - a.t) < 4e-4 && Math.abs(a.v) < 4e-3) { a.x = a.t; a.v = 0; return false; }
    return true;
  }
  if (!live) { a.v = 0; return false; }
  var goal = drift || 0;
  a.v += (goal - a.v) * (1 - Math.exp(-dt * (goal ? 1.4 : 2.6)));
  a.x += a.v * dt;
  if (!goal && Math.abs(a.v) < 2e-3) { a.v = 0; return false; }
  return true;
};
/* Which item the gallery is ON: where it is going when it is going somewhere,
   else the one nearest the front. Read off the target, the caption changes
   once per click; read off the position, a glide across five cards restarted
   the caption's entrance five times and it was blank for the whole trip. */
var mockyG3Front = function (s, g) {
  var n = g.n;
  if (!n) return 0;
  if (g.layout === 'sphere') {
    if (s.goal != null) return s.goal;
    var best = 0, bf = -2;
    for (var i = 0; i < n; i++) {
      var pt = g.pts[i];
      var m = mockyG3Mul(mockyG3RX(s.pitch.x), mockyG3Mul(mockyG3RY(s.yaw.x + pt.lon), mockyG3RX(pt.lat)));
      if (m[8] > bf) { bf = m[8]; best = i; }
    }
    return best;
  }
  var r = Math.round(s.pos.t !== null ? s.pos.t : s.pos.x);
  return g.loop || g.layout === 'stack' ? mockyG3Mod(r, n) : mockyG3Clamp(r, 0, n - 1);
};
/* On a sphere, the next card in a direction: the nearest one whose bearing,
   seen from the card in front, points that way. */
var mockyG3Neighbour = function (g, c, dx, dy) {
  var P = g.pts, pc = P[c], best = -1, score = 1e9;
  if (!pc) return c;
  var back = mockyG3Mul(mockyG3RX(-pc.lat), mockyG3RY(-pc.lon));
  for (var j = 0; j < P.length; j++) {
    if (j === c) continue;
    var cl = Math.cos(P[j].lat), nj = [cl * Math.sin(P[j].lon), -Math.sin(P[j].lat), cl * Math.cos(P[j].lon)];
    var vx = back[0] * nj[0] + back[1] * nj[1] + back[2] * nj[2];
    var vy = back[3] * nj[0] + back[4] * nj[1] + back[5] * nj[2];
    var vz = back[6] * nj[0] + back[7] * nj[1] + back[8] * nj[2];
    var along = vx * dx + vy * dy, across = Math.abs(vx * dy - vy * dx);
    if (along < 0.04 || across > along * 1.4) continue;
    var sc = Math.acos(mockyG3Clamp(vz, -1, 1)) + across * 1.2;
    if (sc < score) { score = sc; best = j; }
  }
  return best < 0 ? c : best;
};
var mockyG3Css0 = '[data-g3-item]{-webkit-tap-highlight-color:transparent}' +
  '[data-g3-item]:focus{outline:none}' +
  /* A ring on the face, not an outline: an outline on a card in a 3D context
     was painted on two sides of four, measured on the sphere. */
  '[data-g3-item]:focus-visible>span{box-shadow:0 0 0 2px currentColor,0 18px 40px -18px rgba(0,0,0,.5)!important}' +
  '[data-g3-ctl]{transition:opacity .2s}' +
  '[data-g3-ctl]:hover:not([aria-disabled=true]){opacity:1!important}' +
  '[data-g3-ctl]:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
  '@keyframes mockyG3In{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
  '@keyframes mockyG3Pop{from{opacity:0;transform:scale(.95)}to{opacity:1;transform:none}}';
var mockyG3Sheet = function () {
  try {
    if (typeof document === 'undefined' || document.getElementById('mocky-g3-css')) return;
    var st = document.createElement('style');
    st.id = 'mocky-g3-css';
    st.textContent = mockyG3Css0;
    document.head.appendChild(st);
  } catch (e) {}
};
var mockyG3Icon = function (dir) {
  return React.createElement('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
    dir === 'pause' ? React.createElement('path', { d: 'M9 6v12M15 6v12' })
      : dir === 'play' ? React.createElement('path', { d: 'M8 5.5v13l10.5-6.5z' })
      : React.createElement('path', { d: dir === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7' }));
};

/* The dial's centre picture, as large as the hole in the ring allows. The
   hole is MEASURED off the resting poses (each card's projected box, the
   raised front one included), never guessed as a circle: "radius minus a
   card" came out under the threshold on every phone, and the dial was an
   empty ring of thumbnails there. Returns the height of the largest picture
   of aspect A, centred on the stage, that touches no card. */
var mockyG3RingHole = function (g, A) {
  var st = { pos: { x: 0, v: 0, t: 0 }, hover: [], side: 1 }, boxes = [];
  for (var i = 0; i < g.n; i++) {
    var p = mockyG3Pose(i, g, st);
    if (p.o < 0.05) continue;
    var k = g.P / Math.max(1, g.P - p.z), m = p.m, sc = p.s * k;
    boxes.push([p.x * k, p.y * k, (Math.abs(m[0]) * g.w + Math.abs(m[1]) * g.h) / 2 * sc + 8, (Math.abs(m[3]) * g.w + Math.abs(m[4]) * g.h) / 2 * sc + 8]);
  }
  var fits = function (s) {
    for (var j = 0; j < boxes.length; j++) {
      var b = boxes[j];
      if (Math.abs(b[0]) < b[2] + s * A / 2 && Math.abs(b[1]) < b[3] + s / 2) return false;
    }
    return true;
  };
  var lo = 0, hi = g.R * 2;
  for (var it = 0; it < 24; it++) { var mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
  return lo;
};
/* What a model hands the gallery, read generously: a list of addresses, the
   names other libraries use (image, url, img…), or <img> children. Each of
   those drew an empty stage, which a model cannot see and so cannot fix. */
var mockyG3Text = function (o, keys) {
  for (var i = 0; i < keys.length; i++) {
    var v = o[keys[i]];
    if (typeof v === 'string' && v) return v;
    if (typeof v === 'number') return String(v);
  }
  return undefined;
};
var mockyG3Items = function (props) {
  var raw = Array.isArray(props.items) ? props.items : Array.isArray(props.images) ? props.images : [];
  if (!raw.length && props.children != null) {
    try { raw = React.Children.toArray(props.children).map(function (c) { return c && c.props ? c.props : null; }); } catch (e) { raw = []; }
  }
  var out = [];
  for (var i = 0; i < raw.length && out.length < 80; i++) {
    var it = raw[i];
    if (typeof it === 'string') { if (it) out.push({ src: it }); continue; }
    if (!it || typeof it !== 'object') continue;
    var pic = it.src || it.image || it.img || it.url || it.imageUrl || it.image_url || it.photo || it.picture || it.thumbnail;
    if (pic && typeof pic === 'object') pic = pic.src || pic.url;
    var o = Object.assign({}, it, {
      src: typeof pic === 'string' && pic ? pic : undefined,
      title: mockyG3Text(it, ['title', 'name', 'label', 'heading']),
      caption: mockyG3Text(it, ['caption', 'subtitle', 'description', 'text'])
    });
    o.alt = mockyG3Text(it, ['alt']) || o.title;
    if (!o.src && !o.title && !o.caption && typeof props.renderItem !== 'function') continue;
    out.push(o);
  }
  return out;
};
/* What stays in place under the gallery's lists: the loop, the timers and the
   visitor's own choices. A fresh state that forgot them left the old frame
   loop running after unmount (61 frames a second on a dead component), the
   off-screen pause writing to an object nobody read, and Pause undone by a
   filter. */
var mockyG3Carried = ['raf', 'last', 'visible', 'onScreen', 'paused', 'held', 'lastTouch', 'wheelTimer', 'reported', 'dead'];
var mockyG3SphereMin = 7;
var mockyG3MorphCss = 'transform .75s cubic-bezier(.22,1,.36,1), opacity .5s ease, visibility .5s, filter .5s';
var mockyG3FocusTries = 6;
/* A card carries \`transition: none !important\` inline whenever no morph is
   running. The frame loop writes every pose itself, and a transition the PAGE
   puts on it ("Sans animation"'s \`*{transition-duration:.01ms!important}\`, a
   reduced-motion reset, a \`* { transition: all .3s }\`) smoothed those writes a
   second time — and delayed visibility:visible past the focus() that needed
   it, which is how Home and End lost the keyboard in still mode. Only an
   inline !important outranks a stylesheet's !important. */
var mockyG3NoTransition = function (el) {
  try { el.style.setProperty('transition', 'none', 'important'); } catch (e) {}
};

var AnimatedGallery = function (props) {
  props = props || {};
  var items = mockyG3Items(props);
  var n = items.length;
  var layout = mockyG3Layouts.indexOf(props.layout) >= 0 ? props.layout : 'coverflow';
  /* A globe of four is one small card ringed by three faint ones at its rim:
     there are not enough pictures to make a surface. Coverflow says the same
     thing well at any count (a filter that empties the sphere morphs into it). */
  if (layout === 'sphere' && n < mockyG3SphereMin) layout = 'coverflow';
  var cfg = mockyG3Cfg[layout];
  var autoplay = props.autoplay;
  var autoSec = autoplay === true ? 4 : mockyG3Num(autoplay, 1.5, 30, 0);
  /* An autoplay that does not loop reaches the last card and stops for good,
     its Pause button still offered: autoplay turns the loop on unless the page
     said \`loop={false}\`. */
  var loop = cfg.periodic || (layout === 'helix' ? n >= 8 : (props.loop != null ? !!props.loop : autoSec > 0) && n >= 5);
  var aspect = mockyG3Aspect(props.aspect, cfg.aspect);
  var className = typeof props.className === 'string' ? props.className : '';
  var userStyle = props.style && typeof props.style === 'object' ? props.style : null;
  var keys = items.map(function (it, i) { return it.src || it.title || it.caption || String(i); });
  var sig = layout + '\\n' + keys.join('\\n');

  /* EVERY hook below runs on every render: the mode is frozen at mount, and a
     later render that took a shorter path would call fewer hooks and kill the
     frame ("Rendered fewer hooks than expected"). */
  var modeRef = React.useRef(null);
  if (modeRef.current === null) modeRef.current = mockyG3Mode();
  var live = modeRef.current.live, flat = modeRef.current.flat;
  var sizeState = React.useState(null);
  var size = sizeState[0], setSize = sizeState[1];
  var W = size ? size.w : 960;
  var autoH = mockyG3Height(layout, W);
  /* The stage's own measured height whenever it has one: it is laid out with
     a flex basis of autoH, so a gallery with no height of its own (or an
     h-full inside a parent with none) still measures autoH, never 0. */
  var H = size && size.h > 40 ? size.h : autoH;
  var g = mockyG3Geo(layout, W, H, n, props.itemWidth, aspect);
  g.loop = loop; g.periodic = cfg.periodic && !g.open;
  g.blurOn = props.blur != null ? !!props.blur : (layout === 'runway' || layout === 'sphere' || layout === 'barrel' || layout === 'helix');
  var geoRef = React.useRef(g);
  geoRef.current = g;
  var propsRef = React.useRef(props);
  propsRef.current = props;
  var initial = props.index != null ? props.index : props.initial != null ? props.initial
    : (layout === 'coverflow' || layout === 'cards') && !loop ? Math.floor((n - 1) / 2) : layout === 'sphere' ? Math.floor(n / 2) : 0;
  var sRef = React.useRef(null);
  var prevS = sRef.current;
  if (!prevS || prevS.sig !== sig) {
    var i0 = mockyG3Num(initial, 0, 1e4, 0);
    /* A layout switched or a list filtered: the picture that was in front
       stays in front when it is still there — category tabs over one gallery
       are the commonest way a page changes its items. */
    if (prevS && props.index == null) {
      var was = prevS.keys[prevS.cur], at = was != null ? keys.indexOf(was) : -1;
      if (at >= 0) i0 = at;
    }
    var ns = mockyG3NewState(layout, n, i0, g);
    ns.sig = sig; ns.keys = keys;
    if (prevS) {
      for (var ci = 0; ci < mockyG3Carried.length; ci++) ns[mockyG3Carried[ci]] = prevS[mockyG3Carried[ci]];
      prevS.stale = true;
      ns.morph = live && !flat;
    } else ns.reported = ns.cur;
    sRef.current = ns;
  }
  var s = sRef.current;
  /* What the render shows is read off the state itself; React's state is only
     the nudge to render again. Kept as a copy, it went stale whenever the
     state was rebuilt: the caption, aria-current, the tabbable card and the
     disabled arrows all described a card that was no longer in front. */
  var tickState = React.useState(0);
  var setTick = tickState[1];
  var cur = mockyG3Clamp(s.cur, 0, Math.max(0, n - 1));
  var pauseState = React.useState(false);
  var userPaused = pauseState[0], setUserPaused = pauseState[1];
  var stageRef = React.useRef(null);
  var rootRef = React.useRef(null);
  var els = React.useRef([]);
  var kbRef = React.useRef(false);
  var engRef = React.useRef(null);
  var dragEndRef = React.useRef(null);
  var morphRef = React.useRef(0);
  var morphOnRef = React.useRef(false);

  if (!engRef.current) {
    var E = {};
    var paint = function () {
      var st = sRef.current, gg = geoRef.current;
      var act = typeof document !== 'undefined' ? document.activeElement : null, vis = [];
      for (var i = 0; i < gg.n; i++) {
        var el = els.current[i];
        if (!el) continue;
        var c = mockyG3Css(mockyG3Pose(i, gg, st), gg, modeRef.current.flat);
        vis[i] = c.visibility;
        /* The card that holds the focus is never visibility:hidden, however
           far it has turned away: a hidden element drops the focus to <body>,
           and Enter and the arrows then did nothing until the visitor tabbed
           back in. Transparent is enough to hide it. */
        var keep = el === act;
        var key = c.transform + c.opacity + c.filter + (keep ? '#' : '');
        if (st.cache[i] === key) continue;
        st.cache[i] = key;
        el.style.transform = c.transform;
        el.style.opacity = String(c.opacity);
        el.style.visibility = keep ? 'visible' : c.visibility;
        el.style.zIndex = String(c.zIndex);
        el.style.filter = c.filter;
      }
      /* The keyboard's focus goes to the card the keys are taking the gallery
         to (mockyG3Front reads the target), on the first frame that card is
         DRAWN. Home and End start it far out of sight, where focus() does
         nothing: done once when the front changed, the call was lost, the old
         card hid under the focus as it glided away, and focus fell to <body>. */
      /* And the old card hides only once the focus has really LEFT it. focus()
         can refuse in silence: a card whose visibility was flipped this very
         task still computes as hidden wherever a transition applies to it (a
         page's reduced-motion reset, Preview's "Sans animation" stylesheet).
         Hidden anyway, it took the focus down to <body> with it; in still mode
         that was the only frame, so nothing ever retried. Refused, the old card
         stays visible under the focus and the caller asks for another frame. */
      var pending = false;
      if (kbRef.current && act && rootRef.current && rootRef.current.contains(act)) {
        var tg = mockyG3Front(st, gg), tel = els.current[tg];
        if (tel && tel !== act && vis[tg] === 'visible') {
          try { tel.focus({ preventScroll: true }); } catch (e) { tel.focus(); }
          if (document.activeElement === tel) {
            for (var j = 0; j < gg.n; j++) if (els.current[j] === act && vis[j] === 'hidden') { act.style.visibility = 'hidden'; st.cache[j] = null; }
          } else pending = true;
        }
      }
      var f = mockyG3Front(st, gg);
      if (f !== st.cur) {
        st.cur = f;
        setTick(function (t) { return t + 1; });
      }
      if (f !== st.reported && !st.dead) {
        st.reported = f;
        var cb = propsRef.current.onChange;
        if (typeof cb === 'function') { try { cb(f); } catch (e) { console.error(e); } }
      }
      return pending;
    };
    var driftOf = function (st, gg, which) {
      var p = propsRef.current;
      /* A continuous turn only where the turn has no end. A helix of six does
         not loop, and drifting it carried every card off the stage and parked
         the loop on an empty stage for good: that one steps on the timer. */
      if (!modeRef.current.live || !mockyG3Cfg[gg.layout].drift || !gg.loop || !p.autoplay) return 0;
      if (st.paused || st.held || st.dragging || !st.visible) return 0;
      if (performance.now() - st.lastTouch < 2600) return 0;
      var sec = p.autoplay === true ? 4 : mockyG3Num(p.autoplay, 1.5, 30, 4);
      if (gg.layout === 'sphere') return which === 'yaw' ? 0.9 / sec : 0;
      return which === 'pos' ? 1 / sec : 0;
    };
    var frame = function (now) {
      var st = sRef.current, gg = geoRef.current;
      st.raf = 0;
      if (st.dead) return;
      var dt = st.last ? Math.min(0.05, (now - st.last) / 1000) : 1 / 60;
      st.last = now;
      var lv = modeRef.current.live, moving = false;
      if (!st.dragging) {
        /* A drifting layout lets go of its resting target so the drift can
           carry it; a snapping one keeps the target until the next gesture. */
        if (gg.layout === 'sphere') {
          var dy = driftOf(st, gg, 'yaw');
          if (dy && st.yaw.t !== null && st.yaw.v === 0 && st.pitch.v === 0) { st.yaw.t = null; st.pitch.t = null; st.goal = null; }
          moving = mockyG3Axis(st.yaw, dt, dy, lv) || moving;
          moving = mockyG3Axis(st.pitch, dt, 0, lv) || moving;
          var lim = 1.25;
          if (st.pitch.x > lim || st.pitch.x < -lim) { st.pitch.t = mockyG3Clamp(st.pitch.x, -lim, lim); moving = true; }
          if (Math.abs(st.yaw.x) > 8 * Math.PI) { var sh = 2 * Math.PI * Math.round(st.yaw.x / (2 * Math.PI)); st.yaw.x -= sh; if (st.yaw.t !== null) st.yaw.t -= sh; }
        } else {
          var dp = driftOf(st, gg, 'pos');
          if (dp && st.pos.t !== null && st.pos.v === 0) st.pos.t = null;
          if (!dp && st.pos.t === null && mockyG3Cfg[gg.layout].drift && !st.held) {
            /* The drift stopped (hover, focus, pause): settle on the nearest
               card rather than coasting to an arbitrary angle — and on a card
               that exists, when the layout does not loop. */
            if (Math.abs(st.pos.v) < 0.35) {
              var rest0 = Math.round(st.pos.x + st.pos.v * 0.25);
              st.pos.t = gg.loop ? rest0 : mockyG3Clamp(rest0, 0, gg.n - 1);
            }
          }
          /* A thrown card travels a long arc: on the stiff spring it was gone
             before the eye found it. */
          moving = mockyG3Axis(st.pos, dt, dp, lv, gg.layout === 'stack') || moving;
          if (gg.loop && Math.abs(st.pos.x) > gg.n * 4) { var s2 = gg.n * Math.round(st.pos.x / gg.n); st.pos.x -= s2; if (st.pos.t !== null) st.pos.t -= s2; }
        }
      } else moving = true;
      var k = lv ? 1 - Math.exp(-dt * 14) : 1;
      for (var i = 0; i < gg.n; i++) {
        var want = i === st.hoverIdx ? 1 : 0, cur0 = st.hover[i] || 0;
        if (cur0 !== want) {
          var nx = cur0 + (want - cur0) * k;
          if (Math.abs(nx - want) < 0.004) nx = want;
          st.hover[i] = nx;
          moving = true;
        }
      }
      /* A refused hand-off keeps the loop alive a few frames, the keyboard
         flag with it, so the focus is offered again once the card is drawn.
         Bounded: a card that never takes it is left with the focus on the old
         one, visible, which still answers the keys. */
      if (paint()) {
        st.focusTries = (st.focusTries || 0) + 1;
        if (st.focusTries <= mockyG3FocusTries) moving = true;
      } else st.focusTries = 0;
      if (moving && st.visible) st.raf = requestAnimationFrame(frame);
      else { st.last = 0; st.focusTries = 0; kbRef.current = false; }
    };
    E.wake = function () {
      var st = sRef.current;
      if (!st.raf && !st.dead && typeof requestAnimationFrame === 'function') st.raf = requestAnimationFrame(frame);
    };
    E.paint = paint;
    E.touch = function () { sRef.current.lastTouch = performance.now(); };
    E.go = function (i) {
      var st = sRef.current, gg = geoRef.current;
      if (!gg.n) return;
      i = Math.round(i);
      E.touch();
      if (gg.layout === 'sphere') {
        var pt = gg.pts[mockyG3Mod(i, gg.n)];
        st.goal = mockyG3Mod(i, gg.n);
        st.yaw.t = st.yaw.x + mockyG3WrapAngle(-pt.lon - st.yaw.x);
        st.pitch.t = mockyG3Clamp(-pt.lat, -1.25, 1.25);
      } else if (gg.layout === 'stack') {
        var base = st.pos.t !== null ? Math.round(st.pos.t) : Math.round(st.pos.x);
        st.pos.t = base + mockyG3Mod(i - base, gg.n);
      } else if (gg.loop) {
        var from = st.pos.t !== null ? Math.round(st.pos.t) : Math.round(st.pos.x);
        st.pos.t = from + mockyG3Wrap(i - mockyG3Mod(from, gg.n), gg.n);
      } else st.pos.t = mockyG3Clamp(i, 0, gg.n - 1);
      E.wake();
    };
    E.step = function (k) {
      var st = sRef.current, gg = geoRef.current;
      if (!gg.n) return;
      if (gg.layout === 'sphere') {
        /* The points are in reading order (mockyG3SpherePoints), so the next
           item is the next card along its band, and the buttons turn the
           globe one card at a time. */
        E.go((st.goal != null ? st.goal : st.cur) + k);
        return;
      }
      E.touch();
      var base = st.pos.t !== null ? Math.round(st.pos.t) : Math.round(st.pos.x);
      var t = base + k;
      st.pos.t = gg.loop || gg.layout === 'stack' ? t : mockyG3Clamp(t, 0, gg.n - 1);
      E.wake();
    };
    E.toward = function (dx, dy) {
      var st = sRef.current, gg = geoRef.current;
      E.go(mockyG3Neighbour(gg, st.cur, dx, dy));
    };
    engRef.current = E;
  }
  var eng = engRef.current;

  /* A new layout or a new list MORPHS: each card that stays glides from its
     old place to its new one (the cards are keyed by picture, so a filter
     moves the survivors rather than repainting other pictures into them). The
     transition is set after React wrote the new pose but before the browser
     computed it, which is all a CSS transition needs; it is taken off again so
     the frame loop's own writes are never smoothed twice. */
  React.useLayoutEffect(function () {
    var st = sRef.current;
    if (!st.morph) return;
    st.morph = false;
    /* !important, like the none it replaces: a page's own transition reset
       would otherwise squash the glide to nothing. */
    var list = els.current.slice(0, n);
    morphOnRef.current = true;
    for (var i = 0; i < list.length; i++) if (list[i]) { try { list[i].style.setProperty('transition', mockyG3MorphCss, 'important'); } catch (e) {} }
    clearTimeout(morphRef.current);
    morphRef.current = setTimeout(function () {
      morphOnRef.current = false;
      /* The cards there NOW: one mounted during the glide gets its none too. */
      var cur = els.current;
      for (var j = 0; j < cur.length; j++) if (cur[j]) mockyG3NoTransition(cur[j]);
    }, 800);
  });

  /* Measured, never read inside the frame loop. */
  React.useLayoutEffect(function () {
    var el = stageRef.current;
    if (!el) return;
    var read = function () {
      var w = el.clientWidth, h = el.clientHeight, rh = rootRef.current ? rootRef.current.clientHeight : 0;
      if (w > 0) setSize(function (p) { return p && p.w === w && p.h === h && p.rh === rh ? p : { w: w, h: h, rh: rh }; });
    };
    read();
    try { if (window.CSS && CSS.supports && CSS.supports('overflow', 'clip') && !flat) el.style.overflow = 'clip'; } catch (e) {}
    if (typeof ResizeObserver === 'function') { var ro = new ResizeObserver(read); ro.observe(el); if (rootRef.current) ro.observe(rootRef.current); return function () { ro.disconnect(); }; }
    window.addEventListener('resize', read);
    return function () { window.removeEventListener('resize', read); };
  }, []);
  React.useEffect(function () { mockyG3Sheet(); }, []);

  /* Re-sizing or a new list re-poses every card; the cache would hide that. */
  React.useLayoutEffect(function () { s.cache = []; eng.paint(); }, [W, H, s, g.w]);

  /* Pause while off-screen or in a hidden tab: nothing moves that nobody sees. */
  /* Every callback here reads sRef.current when it RUNS: the state object is
     replaced when the list or the layout changes, and a closure over the first
     one cancelled a loop that was no longer the live one. */
  React.useEffect(function () {
    var el = rootRef.current;
    sRef.current.dead = false;
    var onVis = function () {
      var st = sRef.current;
      st.visible = !document.hidden && st.onScreen !== false;
      if (st.visible) eng.wake();
    };
    document.addEventListener('visibilitychange', onVis);
    var io = null;
    if (el && typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(function (es) { for (var i = 0; i < es.length; i++) sRef.current.onScreen = es[i].isIntersecting; onVis(); });
      io.observe(el);
    }
    return function () {
      var st = sRef.current;
      st.dead = true;
      document.removeEventListener('visibilitychange', onVis);
      if (io) io.disconnect();
      if (st.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(st.raf);
      st.raf = 0;
      clearTimeout(st.wheelTimer);
      clearTimeout(morphRef.current);
      /* A drag in progress holds three listeners on window until its pointerup,
         which an unmounted gallery would never see. */
      if (dragEndRef.current) dragEndRef.current();
    };
  }, []);

  /* Autoplay: a drifting layout turns continuously (driftOf), the others step
     on a timer. Neither runs when the gallery may not move. */
  var autoOn = live && autoSec > 0 && n > 1;
  React.useEffect(function () {
    sRef.current.paused = userPaused;
    if (!autoOn) return;
    /* The drift resumes by itself once the visitor has let go for a while;
       a slow poll wakes the loop to notice, and costs one frame when it may not. */
    if (cfg.drift && loop) { eng.wake(); var poll = setInterval(eng.wake, 400); return function () { clearInterval(poll); }; }
    var id = setInterval(function () {
      var st = sRef.current, gg = geoRef.current;
      if (st.paused || st.held || st.dragging || !st.visible) return;
      if (performance.now() - st.lastTouch < autoSec * 1000) return;
      /* Too few cards to loop (or loop={false}): back to the first one, never
         parked on the last with a Pause button that pauses nothing. */
      if (!gg.loop && gg.layout !== 'stack' && gg.layout !== 'sphere' && st.cur >= gg.n - 1) eng.go(0);
      else eng.step(1);
      st.lastTouch = performance.now() - 200;
    }, autoSec * 1000);
    return function () { clearInterval(id); };
  }, [autoOn, autoSec, userPaused, layout, loop]);

  /* Controlled: a new index from the page glides there. */
  React.useEffect(function () {
    if (props.index == null) return;
    var i = mockyG3Num(props.index, 0, n - 1, 0);
    if (Math.round(i) !== sRef.current.cur) eng.go(i);
  }, [props.index]);

  /* The wheel: non-passive, so it may stop the page under the gallery. A
     sideways wheel (trackpads) always turns it, the vertical one only when the
     page asked (\`wheel\`), and never at the end of a gallery that does not loop
     — there the page scrolls on, as the visitor expects. */
  React.useEffect(function () {
    var el = stageRef.current;
    if (!el) return;
    var E2 = eng;
    var onWheel = function (e) {
      var p = propsRef.current, gg = geoRef.current, st = sRef.current;
      if (e.ctrlKey || !gg.n) return;
      var horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!horiz && !p.wheel) return;
      var d = horiz ? e.deltaX : e.deltaY;
      if (e.deltaMode === 1) d *= 33;
      if (!d) return;
      E2.touch();
      if (gg.layout === 'sphere') {
        e.preventDefault();
        st.goal = null;
        var a = horiz ? st.yaw : st.pitch;
        a.t = (a.t !== null ? a.t : a.x) + (horiz ? -d : d) / gg.R * 0.6;
        if (!horiz) a.t = mockyG3Clamp(a.t, -1.25, 1.25);
        E2.wake();
        return;
      }
      var base = st.pos.t !== null ? st.pos.t : st.pos.x;
      var next = base + d / gg.wheelUnit;
      if (!gg.loop && gg.layout !== 'stack') {
        if ((next < 0 && base <= 0.001) || (next > gg.n - 1 && base >= gg.n - 1.001)) return;
        next = mockyG3Clamp(next, 0, gg.n - 1);
      }
      e.preventDefault();
      st.pos.t = next;
      E2.wake();
      clearTimeout(st.wheelTimer);
      st.wheelTimer = setTimeout(function () { var s3 = sRef.current; s3.pos.t = Math.round(s3.pos.t !== null ? s3.pos.t : s3.pos.x); E2.wake(); }, 150);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return function () { el.removeEventListener('wheel', onWheel); };
  }, []);

  var onPointerDown = React.useCallback(function (e) {
    var st = sRef.current, gg = geoRef.current, E3 = engRef.current;
    if (!gg.n || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (dragEndRef.current) dragEndRef.current();
    var drag = mockyG3Cfg[gg.layout].drag;
    var x0 = e.clientX, y0 = e.clientY, t0 = performance.now();
    var rect = stageRef.current ? stageRef.current.getBoundingClientRect() : null;
    var cx = rect ? rect.left + rect.width / 2 : 0, cy = rect ? rect.top + rect.height / 2 : 0;
    var p0 = st.pos.x, yaw0 = st.yaw.x, pitch0 = st.pitch.x;
    var ang0 = Math.atan2(x0 - cx, -(y0 - cy)), angAcc = 0, angLast = ang0;
    var base = Math.round(st.pos.t !== null ? st.pos.t : st.pos.x);
    var on = false, lastT = t0, lastV = 0, lastVy = 0, prevA = p0, prevB = pitch0, prevY = yaw0;
    var move = function (ev) {
      /* The list or the layout changed under the finger: this drag's numbers
         describe a gallery that is gone. */
      if (sRef.current !== st) { end(); return; }
      /* A mouse moving with no button down let go where we did not hear it. */
      if (on && ev.pointerType === 'mouse' && ev.buttons === 0) { up(); return; }
      gg = geoRef.current;
      var dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!on) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        /* Mostly across a sideways gallery: the page's own scroll wins. */
        if ((drag === 'x' || drag === 'throw') && Math.abs(dy) > Math.abs(dx) * 1.2) { end(); return; }
        on = true; st.dragging = true; st.pos.t = null; st.yaw.t = null; st.pitch.t = null; st.goal = null;
        if (drag === 'throw') { p0 = base; if (Math.abs(st.pos.x - base) < 0.02) st.side = dx < 0 ? -1 : 1; }
        if (rootRef.current) rootRef.current.style.cursor = 'grabbing';
        E3.touch();
      }
      var now = performance.now(), dtm = Math.max(1, now - lastT);
      if (drag === 'sphere') {
        st.yaw.x = yaw0 + dx / gg.R;
        var pt = pitch0 - dy / gg.R;
        st.pitch.x = pt > 1.25 ? 1.25 + (pt - 1.25) * 0.3 : pt < -1.25 ? -1.25 + (pt + 1.25) * 0.3 : pt;
        lastV = lastV * 0.5 + (st.yaw.x - prevY) / dtm * 1000 * 0.5;
        lastVy = lastVy * 0.5 + (st.pitch.x - prevB) / dtm * 1000 * 0.5;
        prevY = st.yaw.x; prevB = st.pitch.x;
      } else {
        var np;
        if (drag === 'x') np = p0 - dx / gg.unit;
        else if (drag === 'xy') np = p0 - dx / gg.unit + dy / gg.unitY;
        else if (drag === 'throw') np = p0 + Math.abs(dx) / gg.unit;
        else {
          /* Near the hub the angle swings wildly under a small move: a drag
             that began over the big picture spun the dial half a turn. The
             turn is weighted by how far out the pointer is. */
          var a = Math.atan2(ev.clientX - cx, -(ev.clientY - cy));
          var rr = Math.sqrt((ev.clientX - cx) * (ev.clientX - cx) + (ev.clientY - cy) * (ev.clientY - cy));
          angAcc += mockyG3WrapAngle(a - angLast) * mockyG3Smooth(gg.R * 0.2, gg.R * 0.6, rr); angLast = a;
          np = p0 - angAcc / gg.step;
        }
        if (drag === 'throw' && Math.abs(st.pos.x - p0) < 0.02 && dx !== 0) st.side = dx < 0 ? -1 : 1;
        if (!gg.loop && gg.layout !== 'stack') {
          if (np < 0) np = np * 0.3;
          else if (np > gg.n - 1) np = gg.n - 1 + (np - (gg.n - 1)) * 0.3;
        }
        if (drag === 'throw') np = Math.min(np, p0 + 1);
        lastV = lastV * 0.5 + (np - prevA) / dtm * 1000 * 0.5;
        prevA = np;
        st.pos.x = np; st.pos.v = 0;
      }
      lastT = now;
      E3.wake();
    };
    var end = function () {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('blur', up);
      if (dragEndRef.current === end) dragEndRef.current = null;
      /* A drag that ends without its pointerup (a context menu, a lost focus,
         page code that stopped the event) must not leave \`dragging\` set: the
         frame loop never steps a dragged gallery, so Next and the clicks moved
         the caption while the pictures stood still, and rAF spun at 60 fps. */
      if (on && st.dragging) {
        st.dragging = false;
        if (rootRef.current) rootRef.current.style.cursor = '';
        if (sRef.current === st && !st.dead) {
          var gg2 = geoRef.current;
          if (drag !== 'sphere') { var r0 = Math.round(st.pos.x); st.pos.t = gg2.loop || gg2.layout === 'stack' ? r0 : mockyG3Clamp(r0, 0, gg2.n - 1); }
          E3.wake();
        }
      }
      if (on && sRef.current !== st && rootRef.current) rootRef.current.style.cursor = '';
    };
    var up = function () {
      end();
      if (!on || sRef.current !== st || st.dead) return;
      gg = geoRef.current;
      st.dragging = false;
      st.suppress = true;
      setTimeout(function () { st.suppress = false; }, 0);
      if (rootRef.current) rootRef.current.style.cursor = '';
      if (performance.now() - lastT > 90) { lastV = 0; lastVy = 0; }
      E3.touch();
      if (drag === 'sphere') {
        st.yaw.v = mockyG3Clamp(lastV, -9, 9); st.pitch.v = mockyG3Clamp(lastVy, -6, 6);
        if (Math.abs(st.pitch.x) > 1.25) st.pitch.t = mockyG3Clamp(st.pitch.x, -1.25, 1.25);
      } else if (drag === 'throw') {
        var gone = st.pos.x - p0 > 0.16 || lastV > 0.5;
        st.pos.v = lastV; st.pos.t = gone ? p0 + 1 : p0;
      } else {
        var proj = st.pos.x + mockyG3Clamp(lastV, -14, 14) * 0.24;
        var tgt = Math.round(proj);
        if (!gg.loop) tgt = mockyG3Clamp(tgt, 0, gg.n - 1);
        st.pos.v = lastV; st.pos.t = tgt;
      }
      E3.wake();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', up);
    dragEndRef.current = end;
  }, []);
  /* A drag must not also click the card it ended over. */
  var onClickCapture = React.useCallback(function (e) {
    var st = sRef.current;
    if (st.suppress) { st.suppress = false; e.stopPropagation(); e.preventDefault(); }
  }, []);
  var onItemClick = function (i) {
    var st = sRef.current, gg = geoRef.current, p = propsRef.current;
    var front = st.cur === i;
    if (front) {
      if (typeof p.onOpen === 'function') { try { p.onOpen(items[i], i); } catch (err) { console.error(err); } }
      else if (gg.layout === 'stack') eng.step(1);
    } else eng.go(i);
  };
  var onKeyDown = function (e) {
    var t = e.target;
    if (e.defaultPrevented || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
    var k = e.key, done = true;
    if (layout === 'sphere') {
      if (k === 'ArrowRight') eng.toward(1, 0);
      else if (k === 'ArrowLeft') eng.toward(-1, 0);
      else if (k === 'ArrowUp') eng.toward(0, -1);
      else if (k === 'ArrowDown') eng.toward(0, 1);
      else if (k === 'Home') eng.go(0);
      else if (k === 'End') eng.go(n - 1);
      else done = false;
    } else if (k === 'ArrowRight' || k === 'ArrowDown') eng.step(1);
    else if (k === 'ArrowLeft' || k === 'ArrowUp') eng.step(-1);
    else if (k === 'Home') eng.go(0);
    else if (k === 'End') eng.go(n - 1);
    else done = false;
    if (done) { e.preventDefault(); kbRef.current = true; }
  };
  var hold = function (v) { return function (e) { if (!e || !e.pointerType || e.pointerType === 'mouse') { sRef.current.held = v; if (!v) eng.touch(); eng.wake(); } }; };
  var onFocus = function (e) {
    var vis = false;
    try { vis = e.target.matches(':focus-visible'); } catch (err) {}
    if (vis) { sRef.current.held = true; eng.wake(); }
  };
  var onBlur = function (e) {
    var root = rootRef.current;
    if (root && e.relatedTarget && root.contains(e.relatedTarget)) return;
    sRef.current.held = false; eng.touch(); eng.wake();
  };

  var captionMode = mockyG3Captions.indexOf(props.captions) >= 0 ? props.captions
    : items.some(function (it) { return it.title || it.caption; }) ? 'below' : 'none';
  var controls = props.controls !== false && n > 1;
  var labels = props.labels || {};
  /* A fixed 14 px turns a small dial card into a pill: the default follows the card. */
  var radius = mockyG3Num(props.radius, 0, 80, Math.round(Math.min(14, g.w * 0.07)));
  var cards = [], seen = {};
  for (var i = 0; i < n; i++) {
    /* Keyed by picture, not by place: after a filter the cards that remain are
       the same nodes, so they glide to their new places (the morph above)
       instead of other pictures being painted into them. */
    var rk = keys[i];
    seen[rk] = (seen[rk] || 0) + 1;
    var it = items[i];
    var css = mockyG3Css(mockyG3Pose(i, g, s), g, flat);
    /* The paint loop's rule, again here: a re-render (the front changed) wrote
       visibility:hidden over the card that still held the focus. */
    if (typeof document !== 'undefined' && els.current[i] && els.current[i] === document.activeElement) css.visibility = 'visible';
    var label = String(it.alt || it.title || ('Image ' + (i + 1)));
    var faceKids = [];
    if (typeof props.renderItem === 'function') faceKids.push(React.createElement(React.Fragment, { key: 'r' }, props.renderItem(it, i, i === cur)));
    else if (it.src) faceKids.push(React.createElement('img', { key: 'i', src: it.src, alt: '', draggable: false, decoding: 'async', style: { display: 'block', width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' } }));
    else faceKids.push(React.createElement('span', { key: 't', style: { display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', padding: 12, textAlign: 'center', fontSize: 13, opacity: 0.7 } }, it.title || ''));
    if (captionMode === 'overlay' && (it.title || it.caption)) {
      faceKids.push(React.createElement('span', { key: 'o', style: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: '36px 14px 12px', background: 'linear-gradient(to top, rgba(0,0,0,.66), rgba(0,0,0,0))', color: '#fff', textAlign: 'left', lineHeight: 1.25, pointerEvents: 'none' } },
        it.title ? React.createElement('span', { style: { display: 'block', fontWeight: 600, fontSize: Math.max(11, Math.min(17, g.w / 15)) } }, it.title) : null,
        it.caption ? React.createElement('span', { style: { display: 'block', marginTop: 2, fontSize: Math.max(10, Math.min(13, g.w / 20)), opacity: 0.82 } }, it.caption) : null));
    }
    var reflect = props.reflect && !flat && (layout === 'coverflow' || layout === 'runway' || layout === 'barrel');
    cards.push(React.createElement('button', {
      key: rk + '#' + seen[rk],
      type: 'button',
      'data-g3-item': '',
      ref: (function (k) { return function (el) { els.current[k] = el; if (el && !morphOnRef.current) mockyG3NoTransition(el); }; })(i),
      tabIndex: i === cur ? 0 : -1,
      'aria-label': label + ' (' + (i + 1) + '/' + n + ')',
      'aria-current': i === cur ? 'true' : undefined,
      onClick: (function (k) { return function () { onItemClick(k); }; })(i),
      onPointerEnter: (function (k) { return function (e) { if (e.pointerType === 'mouse') { sRef.current.hoverIdx = k; eng.wake(); } }; })(i),
      onPointerLeave: (function (k) { return function () { if (sRef.current.hoverIdx === k) { sRef.current.hoverIdx = -1; eng.wake(); } }; })(i),
      style: {
        position: 'absolute', left: '50%', top: '50%', width: g.w, height: g.h, marginLeft: -g.w / 2, marginTop: -g.h / 2,
        padding: 0, border: 0, background: 'transparent', color: 'inherit', font: 'inherit', cursor: 'pointer', pointerEvents: 'auto',
        borderRadius: radius, transform: css.transform, opacity: css.opacity, visibility: css.visibility, zIndex: css.zIndex, filter: css.filter,
        willChange: live ? 'transform, opacity' : undefined,
        WebkitBoxReflect: reflect ? 'below 4px linear-gradient(transparent 62%, rgba(255,255,255,.22))' : undefined
      }
    }, React.createElement('span', {
      className: typeof props.itemClassName === 'string' ? props.itemClassName : undefined,
      style: { position: 'relative', display: 'block', width: '100%', height: '100%', overflow: 'hidden', borderRadius: radius, background: 'rgba(127,127,127,.16)', boxShadow: flat ? undefined : '0 18px 40px -18px rgba(0,0,0,.5)' }
    }, faceKids)));
  }

  var fadeAxis = props.fade === false || flat ? '' : cfg.fade;
  var mask = fadeAxis === 'x' ? 'linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)'
    : fadeAxis === 'y' ? 'linear-gradient(to bottom, transparent, #000 12%, #000 88%, transparent)' : undefined;
  var stage = React.createElement('div', {
    ref: stageRef,
    onPointerDown: onPointerDown,
    onClickCapture: onClickCapture,
    onPointerEnter: hold(true),
    onPointerLeave: hold(false),
    style: {
      /* A basis, not a height: with a height of its own (h-[560px], h-screen,
         an h-full whose parent has one) the stage takes what the caption bar
         leaves; with none — h-full or h-auto in a parent of no height, the
         usual case — the flex basis IS the height. A regex guessing which
         classes "give a height" read h-full as one and collapsed the stage to
         0 px, every card being absolutely placed. */
      position: 'relative', flex: '1 1 ' + autoH + 'px', minHeight: 0, overflow: 'hidden',
      /* On a phone the page must still scroll through a gallery it does not
         fill: a sideways layout lets a vertical pan go to the page (a drag
         that starts sideways still gets its vertical part — the helix climbs).
         The sphere and the dial are turned in circles, whose first move is as
         often vertical as not, so they keep every direction. */
      touchAction: cfg.drag === 'sphere' || cfg.drag === 'angle' ? 'none' : 'pan-y',
      cursor: n > 1 ? 'grab' : undefined, userSelect: 'none', WebkitUserSelect: 'none',
      WebkitMaskImage: mask, maskImage: mask
    }
  }, React.createElement('div', {
    /* The container is itself a plane at z = 0 of the 3D context, so every card
       behind it (all but the front one) was hit-tested BEHIND it: clicks on the
       side cards landed on this div. It takes no pointer; the cards do. */
    style: flat
      ? { position: 'absolute', inset: 0, pointerEvents: 'none' }
      : { position: 'absolute', inset: 0, pointerEvents: 'none', perspective: Math.round(g.P) + 'px', perspectiveOrigin: '50% 50%', transformStyle: 'preserve-3d' }
  }, cards));

  /* The dial is a selector: what it selects is shown large in its middle,
     which a ring of thumbnails alone leaves empty. */
  var preview = null;
  var item = items[cur] || {};
  if (layout === 'ring' && n > 0) {
    var hole = mockyG3RingHole(g, aspect);
    if (hole >= 72) {
      var ph = Math.round(hole), pw = Math.round(hole * aspect);
      preview = React.createElement('div', {
        'aria-hidden': true,
        /* The big picture is the dial's natural target: a click there gives
           the keyboard to the card it shows, so the arrows work next. */
        onClick: function () { var el = els.current[sRef.current.cur]; if (el) { try { el.focus({ preventScroll: true }); } catch (e) {} } onItemClick(sRef.current.cur); },
        style: { position: 'absolute', left: '50%', top: '50%', width: pw, height: ph, marginLeft: -pw / 2, marginTop: -ph / 2, borderRadius: Math.round(radius * 1.6), overflow: 'hidden', background: 'rgba(127,127,127,.16)', cursor: 'pointer', boxShadow: flat ? undefined : '0 30px 60px -30px rgba(0,0,0,.55)' }
      }, React.createElement('div', { key: keys[cur], style: { width: '100%', height: '100%', animation: live ? 'mockyG3Pop .6s cubic-bezier(.22,1,.36,1) both' : undefined } },
        typeof props.renderItem === 'function' ? props.renderItem(item, cur, true)
          : item.src ? React.createElement('img', { src: item.src, alt: '', draggable: false, style: { display: 'block', width: '100%', height: '100%', objectFit: 'cover' } }) : null));
    }
  }
  if (preview) stage = React.cloneElement(stage, null, preview, stage.props.children);

  /* aria-disabled, never the attribute: a button that turns disabled under
     the keyboard drops focus to <body>, and the next Tab started outside the
     gallery (in the next one on the page). It stays focusable and does nothing. */
  var showCaption = captionMode === 'below' && n > 0;
  /* In a short box (an h-full inside an aspect-video on a phone) the full
     caption bar kept its ~100 px and the stage was left with cards 60 px tall,
     the counter spilling under the box. Below that, the bar is one line. Judged
     on the ROOT's height against the full bar's, so the compact bar giving the
     stage room back cannot flip it to full again: a gallery with no height of
     its own measures autoH plus its bar and never qualifies. */
  var fullBar = showCaption ? 18 + 24 + (items.some(function (it) { return it.caption; }) ? 48 : 0) + 24 : 58;
  var compact = !!(size && size.rh > 0 && size.rh - fullBar < autoH * 0.55);
  var cb = compact ? 32 : 40;
  var ctl = function (kind, onClick, disabled, text) {
    return React.createElement('button', {
      type: 'button', 'data-g3-ctl': '', onClick: function () { if (!disabled) onClick(); }, 'aria-disabled': disabled ? 'true' : undefined, 'aria-label': text,
      style: { flex: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: cb, height: cb, borderRadius: 999, border: '1px solid currentColor', background: 'transparent', color: 'inherit', padding: 0, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.2 : 0.55 }
    }, mockyG3Icon(kind));
  };
  var atStart = !loop && layout !== 'stack' && cur <= 0, atEnd = !loop && layout !== 'stack' && cur >= n - 1;
  var bar = null;
  var count = String(cur + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
  if (showCaption || controls || autoOn) {
    var capKids = !showCaption ? null : compact ? [
      React.createElement('div', { key: 'l', style: { fontSize: '0.875rem', lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } },
        item.title ? React.createElement('span', { style: { fontWeight: 600 } }, item.title) : null,
        React.createElement('span', { style: { marginLeft: item.title ? 8 : 0, fontSize: '0.75rem', letterSpacing: '0.08em', opacity: 0.5, fontVariantNumeric: 'tabular-nums' } }, count))
    ] : [
      item.title ? React.createElement('div', { key: 't', style: { fontWeight: 600, fontSize: '1.0625rem', lineHeight: 1.3 } }, item.title) : null,
      item.caption ? React.createElement('div', { key: 'c', style: { marginTop: 4, fontSize: '0.875rem', lineHeight: 1.45, opacity: 0.68 } }, item.caption) : null,
      React.createElement('div', { key: 'n', style: { marginTop: 6, fontSize: '0.75rem', letterSpacing: '0.08em', opacity: 0.5, fontVariantNumeric: 'tabular-nums' } }, count)
    ];
    /* The pause button is IN the row, balanced by an empty slot on the other
       side so the caption stays centred. Absolutely placed at the right, on a
       phone it sat exactly over Next and took its taps. */
    bar = React.createElement('div', { 'data-g3-bar': compact ? 'compact' : '', style: { position: 'relative', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: compact ? 8 : W < 520 ? 10 : 18, paddingTop: compact ? 8 : 18, minHeight: compact ? 40 : 58 } },
      autoOn ? React.createElement('span', { 'aria-hidden': true, style: { flex: 'none', width: cb } }) : null,
      controls ? ctl('prev', function () { kbRef.current = false; eng.step(-1); }, atStart, labels.prev || 'Previous') : null,
      React.createElement('div', { style: { flex: '0 1 30rem', minWidth: 0, textAlign: 'center' }, 'aria-live': autoOn && !userPaused ? 'off' : 'polite', className: typeof props.captionClassName === 'string' ? props.captionClassName : undefined },
        showCaption ? React.createElement('div', { key: keys[cur], style: live ? { animation: 'mockyG3In .5s cubic-bezier(.22,1,.36,1) both' } : undefined }, capKids) : null),
      controls ? ctl('next', function () { kbRef.current = false; eng.step(1); }, atEnd, labels.next || 'Next') : null,
      /* Moving content that runs on its own needs a way to stop it (WCAG 2.2.2). */
      autoOn ? ctl(userPaused ? 'play' : 'pause', function () { setUserPaused(!userPaused); eng.touch(); eng.wake(); }, false, userPaused ? (labels.play || 'Play') : (labels.pause || 'Pause')) : null
    );
  }

  var rest = {};
  for (var key in props) if (/^(data-|aria-(?!label$))|^id$/.test(key)) rest[key] = props[key];
  return React.createElement('div', Object.assign(rest, {
    ref: rootRef,
    className: className || undefined,
    role: 'region',
    'aria-roledescription': 'carousel',
    'aria-label': props.label || props['aria-label'] || 'Gallery',
    'data-g3-layout': layout,
    onKeyDown: onKeyDown,
    onFocus: onFocus,
    onBlur: onBlur,
    /* An aspect-ratio box grows to fit its content unless its min-height is
       0, and the stage's basis is content: aspect-video came back taller than
       16:9. The class may sit anywhere in the list ("w-full aspect-video"):
       the backslash is doubled because this source is a template literal, and
       a single one shipped as /(^|s)aspect-/, which only matched at the start. */
    style: Object.assign({ position: 'relative', display: 'flex', flexDirection: 'column' }, /(^|\\s)aspect-/.test(className) && !/(^|\\s)min-h-/.test(className) ? { minHeight: 0 } : null, userStyle)
  }), stage, bar);
};
`

export const GALLERY3D_EXPORTS: string[] = ['AnimatedGallery']

/** The closed `layout` vocabulary — the snippet's `mockyG3Layouts`, restated for the card and the tests. */
export const GALLERY3D_LAYOUTS = ['coverflow', 'barrel', 'helix', 'sphere', 'ring', 'stack', 'runway', 'cards'] as const
/** The closed `captions` vocabulary — the snippet's `mockyG3Captions`. */
export const GALLERY3D_CAPTIONS = ['below', 'overlay', 'none'] as const

const q = (names: readonly string[]) => names.map((n) => `"${n}"`).join(', ')

/**
 * The card a model reads blind. Every enum value is printed from the lists the
 * tests hold against the source, and each layout says what it LOOKS like and
 * what it is for: a name alone ("barrel") is how a model picks the wrong one.
 */
export const GALLERY3D_COMPONENTS: CapabilityComponent[] = [
  {
    name: 'AnimatedGallery',
    signature: '<AnimatedGallery layout="coverflow" items={[{ src: "…", alt: "…", title: "…", caption: "…" }]} autoplay={4} onOpen={(item, i) => openDetail(i)} labels={{ prev: "…", next: "…", pause: "…", play: "…" }} className="h-[560px]" />',
    description:
      'Pictures arranged in 3D space, drawn in CSS (no WebGL, so it costs no 3D budget). The visitor drags, flicks, swipes sideways or uses the arrow keys to turn it, with inertia and a snap to the nearest card; clicking a card brings it to the front; clicking (or Enter on) the FRONT card calls `onOpen(item, index)`, where you open your own detail view. For a portfolio, a collection, a product range, a set of covers: 5 to 40 pictures. NOT for a plain row of cards (a grid reads faster), not for text-heavy content, at most one per screen. ' +
      '`items` is REQUIRED: [{ src, alt, title, caption }] (title and caption optional). Filtering or reordering `items` later is fine: the picture in front stays in front if it is still there, and the cards glide to their new places. ' +
      `\`layout\` is EXACTLY one of ${q(GALLERY3D_LAYOUTS)}, any other value draws "coverflow": "coverflow" (the default; the centre card flat, its neighbours turned and stacked on each side), "barrel" (a drum turning on its vertical axis, the far side seen dimmed through the gaps; 6 or more pictures), "helix" (a spiral of small cards climbing as it turns; wants a tall stage; 8 or more), "sphere" (cards over a globe, dragged in any direction; 12 or more, under 7 it draws "coverflow"), "ring" (a dial of small cards, the chosen one at the top and shown large in the middle; 5 or more), "stack" (a deck in depth: a click, a sideways drag or → throws the front card to the back), "runway" (cards receding along a floor with depth of field; the passed one flies past the viewer), "cards" (a fanned hand of cards, the chosen one raised). ` +
      'Barrel, sphere, ring and stack always loop, helix from 8 pictures; coverflow, runway and cards loop with `loop` or `autoplay` (from 5 pictures; `loop={false}` keeps the ends). ' +
      '`autoplay` = seconds per card (true = 4): barrel, sphere, ring and a looping helix turn slowly and continuously, the others step (back to the first card after the last); it pauses under the pointer, on keyboard focus, after a gesture, and with the pause button it adds. ' +
      `\`captions\` is ${q(GALLERY3D_CAPTIONS)}: "below" (the front card's title, caption and "03 / 12" under the gallery; the default when items have a title or caption), "overlay" (each card's title over the bottom of its picture), "none". ` +
      '`controls` (default true) adds previous/next buttons (on the sphere they turn it card by card). Write `labels` and `label` (the region\'s accessible name, default "Gallery") in the PAGE\'S language. ' +
      'Optional: `initial` (index), controlled `index` with `onChange(i)`, `wheel` (the vertical mouse wheel turns it: only when the gallery IS the screen, never on a long page; a sideways swipe always turns it), `reflect` (a mirror under the cards, for dark pages; coverflow, runway, barrel), `blur` (false removes the depth of field), `aspect` (card width / height; default 0.75, barrel 0.72, runway 0.8, cards 0.7; 1.5 for landscape pictures), `itemWidth` (px; otherwise sized from the stage), `radius` (px; default follows the card, at most 14), `itemClassName` (classes for each card face), `captionClassName`, `renderItem={(item, i, isFront) => node}` to draw a card face yourself instead of the picture. ' +
      'Height: a height class (h-[560px], h-screen) sets it; without one it takes a height in proportion to its width, taller on a phone, never zero. The caption bar below takes about 60-100 px of that height: in a box under about 360 px tall it shrinks to one line, so there prefer captions="none" or "overlay". Text and buttons take the page\'s text colour, so set the section\'s background and text colour around it. With animations off it holds a still pose and every gesture still works, instantly.',
    tags: ['gallery', '3d', 'coverflow', 'carousel', 'sphere', 'helix', 'stack', 'portfolio', 'drag', 'images'],
  },
]
