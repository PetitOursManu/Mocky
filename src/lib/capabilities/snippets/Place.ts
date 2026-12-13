/**
 * `<PlaceScene place="<hash>" …>` — a real neighbourhood drawn in relief.
 *
 * The scene is read off OpenStreetMap by the server (server/places/osm.js) and
 * named by its hash. What is drawn here is arithmetic over that scene: every
 * outline, every street and every height the map gave is the map's, and the
 * only things added are the ones a drawing needs and a map does not hold — the
 * windows on a wall, the pitch of a small roof, the trees of a wood, the
 * shadows. Those are illustration, and the user doc says so.
 *
 * WHY A COMPONENT THAT LOADS ITS DATA
 *
 * A scene is a hundred kilobytes of coordinates. Written in the screen's code
 * it would be rewritten by a model at every edit, which is how a street loses
 * a corner; so the code carries the HASH and the frame is handed the scene as
 * a script from Mocky's origin (`/api/places/<hash>.js`), the way a visual is
 * handed its icons — the frame's CSP refuses fetch. An exported project
 * carries the scene in the component file instead (lib/export), and the loader
 * finds it already there.
 *
 * THE VIEW
 *
 * An oblique plan: the ground is turned, then flattened to half its depth, and
 * heights go straight up the screen. Nothing converges, so a street stays as
 * wide at the back as at the front and a label can sit anywhere; and every
 * word is set FLAT, on a card with a leader — the reason isometric drawings
 * were turned down for the diagrams (text on a tilted face) does not arise.
 *
 * Painter's order, far to near, by where a thing stands on the ground. A
 * building is its walls that face the visitor, then its roof; a tree is a
 * trunk and a crown. It is wrong where one building wraps another, which a
 * town plan seldom does and which costs less than a depth buffer in SVG.
 *
 * It is alive in three ways, each a re-drawing of the same scene: the visitor
 * turns it by quarter turns, switches day and night (the windows light), and
 * the buildings rise when it comes into view. A capture, "Sans animation" and
 * reduced motion get the standing scene at once.
 *
 * Exported as a STRING, like every snippet pack; every top-level name is
 * prefixed, the screen's own code shares this scope.
 */

export const PLACE_EXPORTS = ['PlaceScene'] as const

export const PlaceSource = `// --- PlaceScene (snippets/Place.ts) ---
var mockyPlaceSeq = 0;
var mockyPlaceWaits = {};
function mockyPlaceGet(hash) {
  try { var d = window.MockyPlaces; return (d && d[hash]) || null; } catch (err) { return null; }
}
function mockyPlaceStill() {
  try {
    if (window.__mockyAnimations === false || window.__mockyStill) return true;
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (err) { return true; }
}
/* The scene as a script from Mocky's origin: once per hash and per page, held
   against a capture while it travels (a still taken before it lands would be
   an empty plot), settled on load AND on error — a place that cannot be read
   draws its plot and says nothing rather than hang a thumbnail. */
function mockyPlaceLoad(hash, done) {
  if (mockyPlaceGet(hash)) { done(); return; }
  var waits = mockyPlaceWaits[hash];
  if (waits === 'failed') { done(); return; }
  if (waits) { waits.push(done); return; }
  waits = mockyPlaceWaits[hash] = [done];
  var held = mockyPlaceStill();
  if (held) { try { window.__mockyStillPending = (window.__mockyStillPending || 0) + 1; } catch (err) {} }
  var settle = function (ok) {
    if (held) { held = false; try { window.__mockyStillPending = Math.max(0, (window.__mockyStillPending || 0) - 1); } catch (err) {} }
    mockyPlaceWaits[hash] = ok ? null : 'failed';
    for (var i = 0; i < waits.length; i++) { try { waits[i](); } catch (err) {} }
  };
  try {
    var tag = document.createElement('script');
    tag.src = '/api/places/' + hash + '.js';
    tag.async = true;
    tag.onload = function () { settle(!!mockyPlaceGet(hash)); };
    tag.onerror = function () { settle(false); };
    document.head.appendChild(tag);
  } catch (err) { settle(false); }
}

function mockyPlaceRgb(hex) {
  var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(typeof hex === 'string' ? hex.trim() : '');
  if (!m) return null;
  var h = m[1].length === 3 ? m[1].replace(/./g, function (c) { return c + c; }) : m[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function mockyPlaceMix(a, b, t) {
  var x = mockyPlaceRgb(a) || [0, 0, 0], y = mockyPlaceRgb(b) || [0, 0, 0];
  var c = function (i) { var v = Math.round(x[i] + (y[i] - x[i]) * t); return (v < 16 ? '0' : '') + Math.max(0, Math.min(255, v)).toString(16); };
  return '#' + c(0) + c(1) + c(2);
}
function mockyPlaceLum(hex) {
  var v = mockyPlaceRgb(hex) || [255, 255, 255];
  return (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255;
}
/** A generator seeded by the scene, so a capture and the preview plant the same trees. */
function mockyPlaceRand(seed) {
  var s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return function () { s = (s * 48271) % 2147483647; return (s - 1) / 2147483646; };
}

/**
 * The view of a plot of side \`size\` metres in a W x H box, after \`turn\`
 * quarter turns. Pure. \`at(x, y, z)\` puts a point of the ground (x east, y
 * north, z up, metres) on the screen; \`depth(x, y)\` grows with the distance
 * from the visitor, and is what the painter sorts on.
 *
 * The scale is the largest at which the turned plot AND the tallest thing on
 * it fit the box: a tower at the back must not leave by the top. \`rise\` is
 * that height, bounded — one mast is not a reason to draw the town small.
 */
var MOCKY_PLACE_SQUASH = 0.5;
var MOCKY_PLACE_UP = 0.86;
var MOCKY_PLACE_LEAN = 35;
function mockyPlaceView(size, W, H, turn, rise) {
  var a = ((((turn % 4) + 4) % 4) * 90 + MOCKY_PLACE_LEAN) * Math.PI / 180;
  var ca = Math.cos(a), sa = Math.sin(a);
  var span = size * (Math.abs(ca) + Math.abs(sa));
  var slab = size * 0.035, top = Math.min(Math.max(rise || 0, 6), size * 0.2);
  var k = Math.min((W * 0.96) / span, (H * 0.94) / (span * MOCKY_PLACE_SQUASH + (top + slab) * MOCKY_PLACE_UP));
  if (!(k > 0)) k = 0.0001;
  var tall = span * MOCKY_PLACE_SQUASH * k + (top + slab) * MOCKY_PLACE_UP * k;
  var cx = W / 2, cy = (H - tall) / 2 + top * MOCKY_PLACE_UP * k + span * MOCKY_PLACE_SQUASH * k / 2;
  return {
    k: k, ca: ca, sa: sa, cx: cx, cy: cy, slab: slab, span: span,
    at: function (x, y, z) {
      var xr = x * ca - y * sa, yr = x * sa + y * ca;
      return [cx + xr * k, cy - yr * k * MOCKY_PLACE_SQUASH - (z || 0) * k * MOCKY_PLACE_UP];
    },
    depth: function (x, y) { return x * sa + y * ca; },
    side: function (x, y) { return x * ca - y * sa; },
  };
}

function mockyPlaceRing(flat) {
  var out = [];
  for (var i = 0; i + 1 < flat.length; i += 2) out.push([flat[i] / 10, flat[i + 1] / 10]);
  return out;
}
function mockyPlaceArea2(ring) {
  var a = 0;
  for (var i = 0, n = ring.length; i < n; i++) { var p = ring[i], q = ring[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; }
  return a;
}
function mockyPlaceCentre(ring) {
  var x = 0, y = 0;
  for (var i = 0; i < ring.length; i++) { x += ring[i][0]; y += ring[i][1]; }
  return [x / ring.length, y / ring.length];
}
function mockyPlaceInside(ring, x, y) {
  var inside = false;
  for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    var a = ring[i], b = ring[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
function mockyPlacePath(points, closed) {
  var d = '';
  for (var i = 0; i < points.length; i++) d += (i ? 'L' : 'M') + points[i][0].toFixed(1) + ' ' + points[i][1].toFixed(1);
  return d + (closed ? 'Z' : '');
}

/**
 * A small roof with a ridge: the four corners of a near-rectangular outline,
 * the long side first, or null when the outline is not one. Only such a
 * footprint gets a pitched roof — on an L or a courtyard block a ridge is a
 * guess about a building the map says nothing of, and a flat roof is not.
 */
function mockyPlaceRect(ring) {
  if (ring.length !== 4) return null;
  var e = function (i) { var a = ring[i], b = ring[(i + 1) % 4]; return [b[0] - a[0], b[1] - a[1]]; };
  for (var i = 0; i < 4; i++) {
    var u = e(i), v = e((i + 1) % 4);
    var lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]);
    if (!(lu > 0.5) || !(lv > 0.5)) return null;
    if (Math.abs(u[0] * v[0] + u[1] * v[1]) / (lu * lv) > 0.2) return null;
  }
  var l0 = Math.hypot(e(0)[0], e(0)[1]), l1 = Math.hypot(e(1)[0], e(1)[1]);
  var r = l0 >= l1 ? ring : [ring[1], ring[2], ring[3], ring[0]];
  return { c: r, long: Math.max(l0, l1), short: Math.min(l0, l1) };
}

/**
 * Everything a scene draws, as plain shapes in paint order: { d, fill, stroke,
 * w, dash, o (opacity), g (the building it belongs to, for the entrance) }.
 * Pure — the suite draws a scene without a browser. \`pal\` is the palette
 * mockyPlacePalette made; \`view\` the one above.
 */
function mockyPlaceShapes(scene, view, pal, night) {
  var size = scene.size, half = size / 2, k = view.k;
  var ground = [], solids = [];
  var P = function (x, y, z) { return view.at(x, y, z); };
  var poly = function (pts3, closed) { return mockyPlacePath(pts3.map(function (p) { return P(p[0], p[1], p[2]); }), closed !== false); };
  var rnd = mockyPlaceRand(Math.round((scene.lat || 0) * 1e4) * 7 + Math.round((scene.lon || 0) * 1e4) * 13 + size);

  // ---- the ground: areas, then streets (every casing before any surface, so
  // a junction is one street and not two crossing lines) ----
  (scene.green || []).forEach(function (g) {
    ground.push({ d: poly(mockyPlaceRing(g.p).map(function (p) { return [p[0], p[1], 0]; })), fill: pal.green[g.k] || pal.green.park });
  });
  (scene.water || []).forEach(function (w) {
    var ring = mockyPlaceRing(w.p);
    ground.push({ d: poly(ring.map(function (p) { return [p[0], p[1], 0]; })), fill: pal.water, stroke: pal.waterEdge, w: Math.max(0.8, k * 0.5) });
    // A few ripples where the water is, as an engraver marks a pond.
    var c = mockyPlaceCentre(ring), span = Math.sqrt(Math.abs(mockyPlaceArea2(ring)) / 2);
    for (var i = 0; i < Math.min(14, Math.round(span / 6)); i++) {
      var x = c[0] + (rnd() - 0.5) * span * 1.4, y = c[1] + (rnd() - 0.5) * span * 1.4, l = 2 + rnd() * 4;
      if (!mockyPlaceInside(ring, x, y)) continue;
      var a = P(x - l * view.ca, y + l * view.sa, 0), b = P(x + l * view.ca, y - l * view.sa, 0);
      ground.push({ d: mockyPlacePath([a, b]), stroke: pal.ripple, w: Math.max(0.7, k * 0.35), cap: 'round' });
    }
  });
  var roads = (scene.roads || []).map(function (r) { return { r: r, pts: mockyPlaceRing(r.p).map(function (p) { return P(p[0], p[1], 0); }) }; });
  var order = { stream: 0, path: 1, rail: 2, walk: 3, street: 4, main: 5 };
  roads.sort(function (a, b) { return (order[a.r.k] || 0) - (order[b.r.k] || 0); });
  roads.forEach(function (it) {
    var r = it.r, wpx = Math.max(1, r.w * k * 0.72);
    if (r.k === 'stream') { ground.push({ d: mockyPlacePath(it.pts), stroke: pal.water, w: wpx, cap: 'round', join: 'round' }); return; }
    if (r.k === 'path') { ground.push({ d: mockyPlacePath(it.pts), stroke: pal.path, w: Math.max(0.9, wpx * 0.7), dash: (wpx * 1.6).toFixed(1) + ' ' + (wpx * 1.4).toFixed(1), cap: 'round', join: 'round' }); return; }
    if (r.k === 'rail') { ground.push({ d: mockyPlacePath(it.pts), stroke: pal.rail, w: Math.max(1, wpx * 0.6), dash: (wpx * 0.5).toFixed(1) + ' ' + (wpx * 0.9).toFixed(1) }); return; }
    ground.push({ d: mockyPlacePath(it.pts), stroke: pal.kerb, w: wpx + Math.max(1.2, k * 0.9), cap: 'round', join: 'round' });
  });
  roads.forEach(function (it) {
    var r = it.r;
    if (r.k !== 'street' && r.k !== 'main' && r.k !== 'walk') return;
    var wpx = Math.max(1, r.w * k * 0.72);
    ground.push({ d: mockyPlacePath(it.pts), stroke: r.k === 'walk' ? pal.walk : pal.road, w: wpx, cap: 'round', join: 'round' });
    if (r.k === 'main' && wpx > 5) ground.push({ d: mockyPlacePath(it.pts), stroke: pal.lane, w: Math.max(0.6, wpx * 0.07), dash: (wpx * 0.9).toFixed(1) + ' ' + (wpx * 0.9).toFixed(1) });
  });

  // ---- shadows, all under every building: the sun is the VIEW's, low on the
  // visitor's left, so a turned plot is lit the same way ----
  var sx = 0.55 * view.ca + 0.22 * view.sa, sy = -0.55 * view.sa + 0.22 * view.ca;
  var ccw = function (pts) { var a = 0; for (var i = 0, n = pts.length; i < n; i++) { var p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? pts.slice().reverse() : pts; };
  var buildings = (scene.buildings || []).map(function (b, i) {
    var ring = mockyPlaceRing(b.p);
    if (mockyPlaceArea2(ring) < 0) ring.reverse();
    var c = mockyPlaceCentre(ring);
    return { b: b, ring: ring, c: c, i: i, depth: view.depth(c[0], c[1]) };
  });
  buildings.forEach(function (it) {
    var h = it.b.h, ring = it.ring, d = '';
    var far = ring.map(function (p) { return P(p[0] + sx * h, p[1] + sy * h, 0); });
    var near = ring.map(function (p) { return P(p[0], p[1], 0); });
    d += mockyPlacePath(ccw(far), true);
    for (var i = 0, n = ring.length; i < n; i++) { var j = (i + 1) % n; d += mockyPlacePath(ccw([near[i], near[j], far[j], far[i]]), true); }
    ground.push({ d: d, fill: pal.shade, o: night ? 0.3 : 0.17 });
  });

  // ---- trees: the map's own, and the ones a wood needs to read as a wood ----
  var trees = [];
  var tr = scene.trees || [];
  for (var t = 0; t + 1 < tr.length; t += 2) trees.push([tr[t] / 10, tr[t + 1] / 10]);
  (scene.green || []).forEach(function (g) {
    if (g.k !== 'wood' && g.k !== 'park') return;
    var ring = mockyPlaceRing(g.p), c = mockyPlaceCentre(ring), span = Math.sqrt(Math.abs(mockyPlaceArea2(ring)) / 2);
    var want = Math.min(g.k === 'wood' ? 40 : 10, Math.round(Math.abs(mockyPlaceArea2(ring)) / 2 / (g.k === 'wood' ? 70 : 260)));
    for (var i = 0, tries = 0; i < want && tries < want * 6 && trees.length < 420; tries++) {
      var x = c[0] + (rnd() - 0.5) * span * 1.6, y = c[1] + (rnd() - 0.5) * span * 1.6;
      if (Math.abs(x) > half - 3 || Math.abs(y) > half - 3 || !mockyPlaceInside(ring, x, y)) continue;
      if (buildings.some(function (it) { return mockyPlaceInside(it.ring, x, y); })) continue;
      trees.push([x, y]); i++;
    }
  });
  trees.forEach(function (p) {
    var r = 2.2 + rnd() * 1.4, h = 3.4 + rnd() * 2.2, x = p[0], y = p[1], tone = rnd();
    var base = P(x, y, 0), top = P(x, y, h), rp = r * k;
    ground.push({ d: 'M' + (base[0] - rp * 0.2).toFixed(1) + ' ' + base[1].toFixed(1) + 'a' + (rp * 0.95).toFixed(1) + ' ' + (rp * 0.42).toFixed(1) + ' 0 1 0 ' + (rp * 1.9).toFixed(1) + ' 0a' + (rp * 0.95).toFixed(1) + ' ' + (rp * 0.42).toFixed(1) + ' 0 1 0 ' + (-rp * 1.9).toFixed(1) + ' 0Z', fill: pal.shade, o: night ? 0.26 : 0.14 });
    var circle = function (cx, cy, rr) { return 'M' + (cx - rr).toFixed(1) + ' ' + cy.toFixed(1) + 'a' + rr.toFixed(1) + ' ' + rr.toFixed(1) + ' 0 1 0 ' + (rr * 2).toFixed(1) + ' 0a' + rr.toFixed(1) + ' ' + rr.toFixed(1) + ' 0 1 0 ' + (-rr * 2).toFixed(1) + ' 0Z'; };
    solids.push({ depth: view.depth(x, y), shapes: [
      { d: mockyPlacePath([base, top]), stroke: pal.trunk, w: Math.max(1, rp * 0.22), cap: 'round' },
      { d: circle(top[0], top[1], rp), fill: tone > 0.5 ? pal.leaf : pal.leafDeep },
      { d: circle(top[0] - rp * 0.28, top[1] - rp * 0.3, rp * 0.62), fill: pal.leafLight, o: 0.75 },
    ] });
  });

  // ---- buildings ----
  buildings.forEach(function (it) {
    var b = it.b, ring = it.ring, h = b.h, n = ring.length, shapes = [];
    var tint = pal.walls[(it.i * 7 + Math.round(Math.abs(it.c[0]) + Math.abs(it.c[1]))) % pal.walls.length];
    var wallTone = function (nx, ny) {
      var len = Math.hypot(nx, ny) || 1;
      var turn = view.side(nx, ny) / len; // -1 facing the light, +1 turned from it
      return mockyPlaceMix(tint, pal.wallDark, 0.1 + 0.3 * (turn + 1) / 2);
    };
    var walls = [], lit = '';
    var levels = b.k === 'shed' ? 0 : Math.max(1, Math.min(12, Math.floor((h - 0.8) / 3)));
    var winW = 1.5 * k * MOCKY_PLACE_UP;
    for (var i = 0; i < n; i++) {
      var p = ring[i], q = ring[(i + 1) % n];
      var nx = q[1] - p[1], ny = -(q[0] - p[0]);
      if (view.depth(nx, ny) >= 0) continue; // turned away from the visitor
      var mid = view.depth((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
      walls.push({ depth: mid, shape: { d: poly([[p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], h], [p[0], p[1], h]]), fill: wallTone(nx, ny), stroke: pal.seam, w: 0.5 } });
      // Windows: one dashed line a storey, along the wall. A row of panes each
      // would be thousands of shapes for what the eye reads as a rhythm.
      var len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (levels && winW >= 0.9 && len >= 4.5) {
        for (var L = 0; L < levels; L++) {
          var z = 1.9 + L * 3, e = Math.min(0.2, 1.1 / len);
          if (z > h - 0.9) break;
          var a = P(p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e, z), c2 = P(q[0] - (q[0] - p[0]) * e, q[1] - (q[1] - p[1]) * e, z);
          lit += 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'L' + c2[0].toFixed(1) + ' ' + c2[1].toFixed(1);
        }
      }
    }
    walls.sort(function (x, y) { return y.depth - x.depth; });
    walls.forEach(function (w) { shapes.push(w.shape); });
    if (lit) shapes.push({ d: lit, stroke: night ? pal.windowLit : pal.window, w: winW, dash: (1.1 * k).toFixed(1) + ' ' + (1.5 * k).toFixed(1), o: night ? 0.95 : 0.7 });

    var rect = (b.k === 'house' || b.k === 'worship') ? mockyPlaceRect(ring) : null;
    var roofTone = b.k === 'house' || b.k === 'worship' ? pal.roofs[(it.i * 5 + n) % pal.roofs.length] : mockyPlaceMix(tint, pal.paperHi, 0.42);
    if (rect && rect.short >= 3) {
      // A ridge along the long side: two slopes and the two gables.
      var c = rect.c, up = Math.min(rect.short * 0.38, 4.2);
      var m0 = [(c[1][0] + c[2][0]) / 2, (c[1][1] + c[2][1]) / 2], m1 = [(c[3][0] + c[0][0]) / 2, (c[3][1] + c[0][1]) / 2];
      var parts = [
        { pts: [[c[0][0], c[0][1], h], [c[1][0], c[1][1], h], [m0[0], m0[1], h + up], [m1[0], m1[1], h + up]], at: [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2], kind: 'slope' },
        { pts: [[c[2][0], c[2][1], h], [c[3][0], c[3][1], h], [m1[0], m1[1], h + up], [m0[0], m0[1], h + up]], at: [(c[2][0] + c[3][0]) / 2, (c[2][1] + c[3][1]) / 2], kind: 'slope' },
        { pts: [[c[1][0], c[1][1], h], [c[2][0], c[2][1], h], [m0[0], m0[1], h + up]], at: m0, kind: 'gable' },
        { pts: [[c[3][0], c[3][1], h], [c[0][0], c[0][1], h], [m1[0], m1[1], h + up]], at: m1, kind: 'gable' },
      ];
      parts.sort(function (x, y) { return view.depth(y.at[0], y.at[1]) - view.depth(x.at[0], x.at[1]); });
      parts.forEach(function (pt) {
        var away = view.side(pt.at[0] - it.c[0], pt.at[1] - it.c[1]) > 0;
        shapes.push({ d: poly(pt.pts), fill: pt.kind === 'gable' ? mockyPlaceMix(tint, pal.wallDark, away ? 0.34 : 0.14) : mockyPlaceMix(roofTone, away ? pal.wallDark : pal.paperHi, away ? 0.28 : 0.16), stroke: pal.seam, w: 0.5 });
      });
      shapes.push({ d: poly([[m0[0], m0[1], h + up], [m1[0], m1[1], h + up]], false), stroke: mockyPlaceMix(roofTone, pal.wallDark, 0.45), w: Math.max(0.8, k * 0.25), cap: 'round' });
      if (b.k === 'worship') {
        // A tower at one end and its spire: what a visitor finds a church by.
        var s = Math.min(rect.short * 0.5, 6), tx = c[0][0] + (c[1][0] - c[0][0]) * 0.12 + (c[3][0] - c[0][0]) * 0.5, ty = c[0][1] + (c[1][1] - c[0][1]) * 0.12 + (c[3][1] - c[0][1]) * 0.5;
        var ux = (c[1][0] - c[0][0]) / rect.long * s / 2, uy = (c[1][1] - c[0][1]) / rect.long * s / 2, vx = (c[3][0] - c[0][0]) / rect.short * s / 2, vy = (c[3][1] - c[0][1]) / rect.short * s / 2;
        var q4 = [[tx - ux - vx, ty - uy - vy], [tx + ux - vx, ty + uy - vy], [tx + ux + vx, ty + uy + vy], [tx - ux + vx, ty - uy + vy]];
        if (mockyPlaceArea2(q4) < 0) q4.reverse();
        var th = h * 1.7, sp = th + s * 1.5;
        for (var e2 = 0; e2 < 4; e2++) {
          var p2 = q4[e2], q2 = q4[(e2 + 1) % 4], nx2 = q2[1] - p2[1], ny2 = -(q2[0] - p2[0]);
          if (view.depth(nx2, ny2) >= 0) continue;
          shapes.push({ d: poly([[p2[0], p2[1], h], [q2[0], q2[1], h], [q2[0], q2[1], th], [p2[0], p2[1], th]]), fill: wallTone(nx2, ny2), stroke: pal.seam, w: 0.5 });
          shapes.push({ d: poly([[p2[0], p2[1], th], [q2[0], q2[1], th], [tx, ty, sp]]), fill: mockyPlaceMix(roofTone, view.side(nx2, ny2) > 0 ? pal.wallDark : pal.paperHi, 0.22), stroke: pal.seam, w: 0.5 });
        }
      }
    } else {
      // A flat roof, its parapet a second outline drawn in from the edge.
      shapes.push({ d: poly(ring.map(function (p) { return [p[0], p[1], h]; })), fill: roofTone, stroke: pal.seam, w: 0.6 });
      if (b.k !== 'shed' && Math.abs(mockyPlaceArea2(ring)) / 2 > 60) {
        shapes.push({ d: poly(ring.map(function (p) { return [it.c[0] + (p[0] - it.c[0]) * 0.84, it.c[1] + (p[1] - it.c[1]) * 0.84, h]; })), fill: mockyPlaceMix(roofTone, pal.wallDark, 0.1), stroke: mockyPlaceMix(roofTone, pal.wallDark, 0.3), w: 0.5 });
        if (Math.abs(mockyPlaceArea2(ring)) / 2 > 260 && mockyPlaceInside(ring, it.c[0], it.c[1])) {
          // The stair head of a large roof: a small box, lit like the rest.
          var bx = it.c[0], by2 = it.c[1], bs = 1.8, bh = h + 2.4;
          var bq = [[bx - bs, by2 - bs], [bx + bs, by2 - bs], [bx + bs, by2 + bs], [bx - bs, by2 + bs]];
          for (var e3 = 0; e3 < 4; e3++) {
            var p3 = bq[e3], q3 = bq[(e3 + 1) % 4], nx3 = q3[1] - p3[1], ny3 = -(q3[0] - p3[0]);
            if (view.depth(nx3, ny3) >= 0) continue;
            shapes.push({ d: poly([[p3[0], p3[1], h], [q3[0], q3[1], h], [q3[0], q3[1], bh], [p3[0], p3[1], bh]]), fill: wallTone(nx3, ny3) });
          }
          shapes.push({ d: poly(bq.map(function (p) { return [p[0], p[1], bh]; })), fill: mockyPlaceMix(roofTone, pal.paperHi, 0.3), stroke: pal.seam, w: 0.5 });
        }
      }
    }
    solids.push({ depth: it.depth, shapes: shapes, rise: true });
  });

  solids.sort(function (a, b) { return b.depth - a.depth; });
  return { ground: ground, solids: solids };
}

/** The plot's own tile: its top, and the two edges of the slab that face the visitor. */
function mockyPlaceTile(size, view) {
  var h = size / 2, t = view.slab;
  var c = [[-h, -h], [h, -h], [h, h], [-h, h]];
  var top = c.map(function (p) { return view.at(p[0], p[1], 0); });
  var sides = [];
  for (var i = 0; i < 4; i++) {
    var p = c[i], q = c[(i + 1) % 4], nx = q[1] - p[1], ny = -(q[0] - p[0]);
    if (view.depth(nx, ny) >= 0) continue;
    sides.push({ pts: [view.at(p[0], p[1], 0), view.at(q[0], q[1], 0), view.at(q[0], q[1], -t), view.at(p[0], p[1], -t)], away: view.side(nx, ny) > 0 });
  }
  return { top: top, sides: sides };
}

/**
 * The inks of a plot. The page gives its ground, its ink and its palette; the
 * town is painted in a warm stone tinted by them, never in them — a street of
 * houses in the brand's violet is a mock-up, not a place. At night everything
 * goes towards one deep blue and the windows are what is left of the day.
 */
function mockyPlacePalette(colors, ink, ground, night) {
  var light = mockyPlaceLum(ground) > 0.45;
  var paper = light ? mockyPlaceMix(ground, '#e8dfca', 0.6) : mockyPlaceMix(ground, '#ffffff', 0.1);
  var stone = '#d9cdb6';
  var c0 = colors[0], c1 = colors[1 % colors.length], c2 = colors[2 % colors.length];
  var deep = '#0d1a2c';
  var day = {
    paper: paper, paperHi: mockyPlaceMix(paper, '#ffffff', 0.55), edge: mockyPlaceMix(paper, '#6b5a44', 0.35), edgeDark: mockyPlaceMix(paper, '#4b3d2c', 0.5),
    walls: [mockyPlaceMix(stone, c0, 0.14), mockyPlaceMix(stone, c1, 0.14), mockyPlaceMix(stone, '#f2e6cf', 0.5), mockyPlaceMix(stone, c2, 0.1)],
    wallDark: '#4a3f35', seam: mockyPlaceMix(stone, '#4a3f35', 0.45),
    roofs: [mockyPlaceMix('#b5573a', c1, 0.25), mockyPlaceMix('#8c4b3a', c0, 0.18), mockyPlaceMix('#6e7f86', c0, 0.25)],
    window: '#3b4a57', windowLit: '#ffd27a',
    road: mockyPlaceMix(paper, '#ffffff', 0.7), walk: mockyPlaceMix(paper, '#f3e7c9', 0.7), kerb: mockyPlaceMix(paper, '#7a6a55', 0.4), lane: mockyPlaceMix(paper, '#7a6a55', 0.5),
    path: mockyPlaceMix(paper, '#7a6a55', 0.55), rail: '#5b5148',
    green: { park: '#b9d1a6', wood: '#9bbf93', grass: '#cbdcb2', pitch: '#a9d09c', sand: '#ecdcae' },
    water: '#a8cfd9', waterEdge: '#7fb2c0', ripple: '#dff0f3',
    leaf: '#6f9f67', leafDeep: '#55875a', leafLight: '#a3c891', trunk: '#6f5238', shade: '#1d2530',
    pin: mockyPlaceMix(c0, '#1a1a1a', 0.1), ink: ink, card: light ? '#ffffff' : mockyPlaceMix(ground, '#ffffff', 0.14),
  };
  if (!night) return day;
  var dim = function (c, t) { return mockyPlaceMix(c, deep, t == null ? 0.62 : t); };
  var out = {};
  for (var key in day) {
    var v = day[key];
    if (typeof v === 'string') out[key] = dim(v);
    else if (Array.isArray(v)) out[key] = v.map(function (c) { return dim(c); });
    else { out[key] = {}; for (var k2 in v) out[key][k2] = dim(v[k2]); }
  }
  out.windowLit = day.windowLit; out.pin = mockyPlaceMix(day.pin, '#ffffff', 0.25); out.ink = '#e9eef5'; out.card = '#18263a'; out.water = dim(day.water, 0.7);
  return out;
}

/** The point half-way along a line, by length: the middle of a street is not its middle VERTEX, which for a straight one is an end. */
function mockyPlaceMid(pts) {
  var total = 0, i;
  for (i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  var left = total / 2;
  for (i = 1; i < pts.length; i++) {
    var l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (l >= left && l > 0) { var t = left / l; return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; }
    left -= l;
  }
  return pts[0] || [0, 0];
}
/** Where a pin stands: a name the scene knows, metres from the centre, or the centre. */
function mockyPlacePinAt(scene, pin) {
  if (pin && typeof pin.x === 'number' && typeof pin.y === 'number' && isFinite(pin.x) && isFinite(pin.y)) return [pin.x, pin.y, 0];
  var want = pin && typeof pin.at === 'string' ? pin.at.trim().toLowerCase() : '';
  if (want) {
    var bs = scene.buildings || [];
    for (var i = 0; i < bs.length; i++) if (bs[i].n && bs[i].n.toLowerCase() === want) { var c = mockyPlaceCentre(mockyPlaceRing(bs[i].p)); return [c[0], c[1], bs[i].h]; }
    var rs = scene.roads || [];
    for (var j = 0; j < rs.length; j++) if (rs[j].n && rs[j].n.toLowerCase() === want) { var m = mockyPlaceMid(mockyPlaceRing(rs[j].p)); return [m[0], m[1], 0]; }
  }
  return [0, 0, 0];
}

function PlaceScene(props) {
  var p = props || {};
  var e = React.createElement;
  var ref = React.useRef(null);
  var id = React.useState(function () { return 'mocky-place-' + (++mockyPlaceSeq); })[0];
  var hash = typeof p.place === 'string' && /^[a-f0-9]{64}$/.test(p.place) ? p.place : '';
  // The document around it, when there is one (snippets/Document.ts): a hook
  // before any return, every render — the page kit is in scope or it is not.
  var docCtx = typeof MockyDocContext !== 'undefined' ? React.useContext(MockyDocContext) : null;
  var tick = React.useState(0);
  React.useEffect(function () {
    if (!hash || mockyPlaceGet(hash)) return undefined;
    var live = true;
    mockyPlaceLoad(hash, function () { if (live) tick[1](function (n) { return n + 1; }); });
    return function () { live = false; };
  }, [hash]);
  var st = React.useState([p.width || 1200, p.height || 720, false]);
  var size = st[0], setSize = st[1];
  React.useLayoutEffect(function () {
    var el = ref.current;
    if (!el) return undefined;
    function read() {
      var w = el.clientWidth, h = el.clientHeight;
      if (!(w > 0)) return;
      var auto = !(h > 40), hh = auto ? Math.round(w * 0.62) : h;
      setSize(function (prev) { return Math.abs(prev[0] - w) < 1 && Math.abs(prev[1] - hh) < 1 && prev[2] === auto ? prev : [w, hh, auto]; });
    }
    read();
    if (typeof ResizeObserver === 'undefined') return undefined;
    var ro = new ResizeObserver(read);
    ro.observe(el);
    return function () { ro.disconnect(); };
  }, []);
  var turnSt = React.useState(null), nightSt = React.useState(null);
  var turn = turnSt[0] != null ? turnSt[0] : (typeof p.turn === 'number' && isFinite(p.turn) ? Math.round(p.turn) : 0);
  var night = nightSt[0] != null ? nightSt[0] : p.mood === 'night';
  /* Read once, at mount: a still decided later would leave a town half risen in a capture. */
  var stillRef = React.useRef(null);
  if (stillRef.current === null) stillRef.current = mockyPlaceStill();
  var seenSt = React.useState(!!stillRef.current), seen = seenSt[0], setSeen = seenSt[1];
  React.useEffect(function () {
    if (seen) return undefined;
    var node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') { setSeen(true); return undefined; }
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) if (entries[i].isIntersecting) { setSeen(true); io.disconnect(); return; }
    }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(node);
    return function () { io.disconnect(); };
  }, [seen]);

  var W = size[0], H = size[1];
  var scene = hash ? mockyPlaceGet(hash) : null;
  var ground = mockyPlaceRgb(p.ground) ? p.ground : '#ffffff';
  var ink = mockyPlaceRgb(p.ink) ? p.ink : (mockyPlaceLum(ground) > 0.45 ? '#1f2937' : '#f3f4f6');
  var colors = (Array.isArray(p.colors) ? p.colors : []).filter(function (c) { return mockyPlaceRgb(c); });
  if (!colors.length) colors = ['#0f766e', '#d97706', '#7c3aed'];
  var pal = mockyPlacePalette(colors, ink, ground, night);
  /*
   * On paper there is nobody to turn it. A plan is at home on a page AND on a
   * screen (lib/visuals/usage.ts), which is only true if its still is a plan
   * and not a plan with two buttons printed under it: inside a <Doc>, and in a
   * capture, the bar is not drawn and the town takes the whole box. "Sans
   * animation" and reduced motion keep it — they lose the rise, not the hand.
   */
  var onPaper = !!docCtx;
  try { onPaper = onPaper || (typeof window !== 'undefined' && !!window.__mockyStill); } catch (err) {}
  var bar = p.controls === false || onPaper ? 0 : Math.max(30, Math.min(40, H * 0.07));
  var plotH = H - bar;
  var plotSize = scene ? scene.size : 300;
  var rise = 0;
  if (scene) (scene.buildings || []).forEach(function (b) { rise = Math.max(rise, b.k === 'worship' ? b.h * 2.4 : b.h + 4); });
  var view = mockyPlaceView(plotSize, W, plotH, turn, rise);
  var key = hash + '|' + W + 'x' + plotH + '|' + turn + '|' + (night ? 1 : 0) + '|' + colors.join(',') + '|' + ground;
  var drawn = React.useMemo(function () { return scene ? mockyPlaceShapes(scene, view, pal, night) : null; }, [key, !!scene]);
  var tile = mockyPlaceTile(plotSize, view);

  var shape = function (s, k2) {
    return e('path', { key: k2, d: s.d, fill: s.fill || 'none', stroke: s.stroke, strokeWidth: s.stroke ? s.w : undefined, strokeDasharray: s.dash, strokeLinecap: s.cap, strokeLinejoin: s.join || (s.stroke ? 'round' : undefined), opacity: s.o });
  };
  var rising = !stillRef.current && seen;
  var kids = [];
  tile.sides.forEach(function (sd, i) { kids.push(e('path', { key: 'side' + i, d: mockyPlacePath(sd.pts, true), fill: sd.away ? pal.edgeDark : pal.edge })); });
  kids.push(e('path', { key: 'top', d: mockyPlacePath(tile.top, true), fill: pal.paper }));
  if (drawn) {
    kids.push(e('g', { key: 'ground', clipPath: 'url(#' + id + '-plot)' }, drawn.ground.map(shape)));
    var count = drawn.solids.length;
    drawn.solids.forEach(function (sol, i) {
      // Far first, each a little after the one behind it: the town comes up
      // from the back, in about a second whatever its size.
      var st2 = rising && sol.rise ? { animation: 'mocky-place-rise 620ms cubic-bezier(0.2, 0.8, 0.2, 1) ' + Math.round(i * Math.min(14, 900 / Math.max(1, count))) + 'ms both' } : (!seen && sol.rise ? { opacity: 0 } : undefined);
      kids.push(e('g', { key: 's' + i, style: st2 }, sol.shapes.map(shape)));
    });
  }
  kids.push(e('path', { key: 'rim', d: mockyPlacePath(tile.top, true), fill: 'none', stroke: pal.edge, strokeWidth: 1 }));

  // ---- words: every one of them flat, on a card or on the ground's own tone ----
  var over = [];
  if (scene) {
    var taken = [];
    var free = function (r) { for (var i = 0; i < taken.length; i++) { var t = taken[i]; if (r.x < t.x + t.w && t.x < r.x + r.w && r.y < t.y + t.h && t.y < r.y + r.h) return false; } return true; };
    var F = Math.max(10, Math.min(13, W / 80));
    var pins = (Array.isArray(p.pins) ? p.pins : []).filter(function (x) { return x && typeof x.label === 'string' && x.label.trim(); }).slice(0, 6);
    pins.forEach(function (pin, i) {
      var g = mockyPlacePinAt(scene, pin), foot = view.at(g[0], g[1], g[2]);
      var cw = Math.min(W * 0.34, Math.max(90, (pin.label.length * F * 0.62) + 26)), ch = F * (pin.detail ? 3.4 : 2.1);
      var box = null;
      for (var tr2 = 0; tr2 < 9 && !box; tr2++) {
        var r = { x: Math.max(4, Math.min(W - cw - 4, foot[0] - cw / 2 + (tr2 % 3 - 1) * cw * 0.55)), y: Math.max(4, foot[1] - ch - 26 - Math.floor(tr2 / 3) * (ch + 8)), w: cw, h: ch };
        if (free(r)) box = r;
      }
      if (!box) return;
      taken.push(box);
      over.push(e('svg', { key: 'pl' + i, width: W, height: plotH, 'aria-hidden': 'true', style: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none', overflow: 'visible' } },
        e('path', { d: 'M' + foot[0].toFixed(1) + ' ' + foot[1].toFixed(1) + 'L' + (box.x + box.w / 2).toFixed(1) + ' ' + (box.y + box.h).toFixed(1), stroke: pal.pin, strokeWidth: 1.4, fill: 'none' }),
        e('circle', { cx: foot[0], cy: foot[1], r: 4.2, fill: pal.pin, stroke: pal.card, strokeWidth: 1.6 })));
      over.push(e('div', { key: 'pc' + i, 'data-mocky-place-pin': '', style: { position: 'absolute', left: box.x, top: box.y, width: box.w, minHeight: box.h, boxSizing: 'border-box', padding: (F * 0.35).toFixed(1) + 'px ' + (F * 0.7).toFixed(1) + 'px', background: pal.card, color: pal.ink, border: '1px solid ' + pal.pin, borderRadius: Math.min(8, F * 0.6), fontSize: F, lineHeight: 1.3, textAlign: 'center' } },
        e('div', { style: { fontWeight: 700 } }, pin.label.trim()),
        pin.detail ? e('div', { style: { opacity: 0.78, fontSize: F * 0.9 } }, String(pin.detail)) : null));
    });
    if (p.streets !== false) {
      // A street's name sits on the street's own tone, and its ink is chosen
      // against THAT: on a dark page the first bench set the page's pale ink
      // on a pale street.
      var streetBg = mockyPlaceMix(pal.road, pal.paper, 0.3);
      var streetInk = mockyPlaceLum(streetBg) > 0.5 ? '#1f2937' : '#f1f5f9';
      var named = (scene.roads || []).filter(function (r) { return r.n && (r.k === 'main' || r.k === 'street' || r.k === 'walk'); });
      var seenNames = {}, shown = 0;
      for (var s2 = 0; s2 < named.length && shown < 6; s2++) {
        var r2 = named[s2];
        if (seenNames[r2.n]) continue;
        var m = mockyPlaceMid(mockyPlaceRing(r2.p)), at = view.at(m[0], m[1], 0);
        var lw = r2.n.length * F * 0.56 + 10, lr = { x: at[0] - lw / 2, y: at[1] - F * 0.75, w: lw, h: F * 1.5 };
        if (lr.x < 2 || lr.x + lr.w > W - 2 || lr.y < 2 || lr.y + lr.h > plotH - 2 || !free(lr)) continue;
        taken.push(lr); seenNames[r2.n] = true; shown++;
        over.push(e('div', { key: 'st' + s2, 'data-mocky-place-street': '', style: { position: 'absolute', left: lr.x, top: lr.y, width: lr.w, height: lr.h, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: F * 0.88, fontStyle: 'italic', letterSpacing: '0.02em', color: streetInk, background: streetBg, borderRadius: lr.h / 2, opacity: 0.94, whiteSpace: 'nowrap', pointerEvents: 'none' } }, r2.n));
      }
    }
  }

  var btn = function (k3, label, sign, on) {
    return e('button', { key: k3, type: 'button', 'aria-label': label || sign, title: label || undefined, onClick: on, 'data-mocky-place-control': k3, style: { font: 'inherit', fontSize: Math.round(bar * 0.42), lineHeight: 1, height: Math.round(bar * 0.78), minWidth: Math.round(bar * 0.78), padding: label ? '0 ' + Math.round(bar * 0.3) + 'px' : 0, margin: 0, cursor: 'pointer', borderRadius: bar, border: '1px solid ' + mockyPlaceMix(ink, ground, 0.6), background: 'transparent', color: ink, display: 'inline-flex', alignItems: 'center', gap: Math.round(bar * 0.16), whiteSpace: 'nowrap' } },
      e('span', { 'aria-hidden': 'true' }, sign), label ? e('span', null, label) : null);
  };
  var credit = scene && typeof scene.credit === 'string' ? scene.credit : '';
  var label = (typeof p['aria-label'] === 'string' && p['aria-label']) || (scene && scene.name) || undefined;
  return e('div', {
    ref: ref, role: 'group', 'aria-label': label, className: p.className, 'data-mocky-place': scene ? 'drawn' : hash ? 'waiting' : 'none', 'data-mocky-place-turn': turn, 'data-mocky-place-mood': night ? 'night' : 'day',
    style: Object.assign({ position: 'relative', width: p.width ? p.width : '100%', height: p.height ? p.height : '100%', minHeight: size[2] ? H : undefined, color: ink, overflow: 'visible' }, p.style || {}),
  },
    e('style', { key: 'kf' }, '@keyframes mocky-place-rise{from{opacity:0;translate:0 14px}to{opacity:1;translate:0 0}}'),
    e('svg', { key: 'plot', width: W, height: plotH, viewBox: '0 0 ' + W + ' ' + plotH, role: 'img', 'aria-label': label, style: { position: 'absolute', left: 0, top: 0, overflow: 'visible' } },
      e('defs', null, e('clipPath', { id: id + '-plot' }, e('path', { d: mockyPlacePath(tile.top, true) }))),
      kids),
    over,
    // The credit is the map's condition of use (ODbL): drawn by the component
    // from the scene, in every state, and no prop takes it off.
    credit ? e('div', { key: 'credit', 'data-mocky-place-credit': '', style: { position: 'absolute', right: 2, top: Math.max(0, plotH - 16), fontSize: 10, lineHeight: '14px', color: ink, opacity: 0.72, background: mockyPlaceMix(ground, ink, 0.02), padding: '0 5px', borderRadius: 4 } }, credit) : null,
    bar ? e('div', { key: 'bar', style: { position: 'absolute', left: 0, top: plotH, width: W, height: bar, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: Math.round(bar * 0.25) } },
      btn('turn', typeof p.turnLabel === 'string' ? p.turnLabel : '', '↻', function () { turnSt[1]((turn + 1) % 4); }),
      btn('mood', typeof (night ? p.dayLabel : p.nightLabel) === 'string' ? (night ? p.dayLabel : p.nightLabel) : '', night ? '☀' : '☾', function () { nightSt[1](!night); })) : null);
}
`
