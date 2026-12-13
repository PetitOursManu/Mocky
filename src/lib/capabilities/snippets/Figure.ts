/**
 * `<IsoFigure solids={…}>` — a real object drawn in isometric relief, in a
 * framed card (lib/figures.ts says why it exists and what was decided).
 *
 * THE DIVISION OF LABOUR
 *
 * The model writes a LIST of solids out of a closed vocabulary — box, cylinder,
 * ball, rod — each with where it stands and how big it is. Everything a model
 * gets wrong when it draws an isometric object by hand is done here:
 *
 *  - the projection (x to the lower right, y to the lower left, z up, the
 *    three axes at one scale), so no solid is drawn in a perspective of its own;
 *  - the light: one tone for the top, one for the +y face, one for the +x face,
 *    one for what is recessed — four tones, mixed from the PAGE's ground and
 *    ink, so the figure is dark on a dark page and ink on paper on a flyer;
 *  - what hides what (`mockyIsoOrder`). Sorting by the centre's depth is the
 *    obvious rule and it is wrong the first time a long low part stands in
 *    front of a tall thin one, which is every machine on a base plate. Two
 *    boxes that do not interpenetrate are separated along an axis, and the
 *    axis says which one is behind: that is an order between PAIRS, and the
 *    drawing order is a topological sort of it;
 *  - the fit: the whole object, at both ends of its moving part's travel, in
 *    the box it is given;
 *  - the card: a figure number, a title, what to do, a live readout, and the
 *    numbers that name the parts with their legend.
 *
 * EVERY WORD IS FLAT. Text on a tilted face is why isometric drawings were
 * turned down for the diagrams; here a part is named by a number standing
 * above it and by a line of its legend, both set straight, and both HTML —
 * so they stay words in a PDF and in a .pptx.
 *
 * ON PAPER (inside a <Doc>, or in a capture) the control is not drawn, the hint
 * is not written and the part stands at rest: a figure is at home in print and
 * on the web (lib/visuals/usage.ts), which is only true if its still is a
 * figure and not a figure with a slider printed under it.
 *
 * No WebGL, no canvas, no library: SVG paths and React. It costs no <Scene3D>
 * slot and it is the same drawing in the export.
 *
 * Exported as a STRING, like every snippet pack; every top-level name is
 * prefixed, the screen's own code shares this scope.
 */

import { FIGURE } from '../../figures'
import { PAGE_FORMATS, typeFloorFor } from '../../pageFormats'

export const FIGURE_EXPORTS = ['IsoFigure'] as const

/** The smallest type each page format may set (pageFormats.ts) — the numbers the document prompt states. */
const FLOORS = Object.fromEntries(PAGE_FORMATS.map((f) => [f.id, typeFloorFor(f.id)]))

export const FigureSource = `// --- IsoFigure (snippets/Figure.ts) ---
var MOCKY_ISO = ${JSON.stringify(FIGURE)};
var MOCKY_ISO_FLOORS = ${JSON.stringify(FLOORS)};
var MOCKY_ISO_C = 0.8660254;
var MOCKY_ISO_S = 0.5;
var mockyIsoSeq = 0;

function mockyIsoStill() {
  try {
    if (window.__mockyAnimations === false || window.__mockyStill) return true;
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (err) { return true; }
}

// ---- colours ---------------------------------------------------------------

/* A hex, or what getComputedStyle answers: the figure reads the page's own
   ground and ink when it is not given them. A colour that lets the page show
   through (alpha under a half) is no ground at all. */
function mockyIsoRgb(c) {
  if (typeof c !== 'string') return null;
  var s = c.trim();
  var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (m) {
    var h = m[1].length === 3 ? m[1].replace(/./g, function (x) { return x + x; }) : m[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  var f = /^rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:\\s*[,/]\\s*([\\d.]+%?))?\\s*\\)$/i.exec(s);
  if (!f) return null;
  if (f[4] !== undefined) {
    var a = f[4].charAt(f[4].length - 1) === '%' ? parseFloat(f[4]) / 100 : parseFloat(f[4]);
    if (!(a > 0.5)) return null;
  }
  return [Math.round(Number(f[1])), Math.round(Number(f[2])), Math.round(Number(f[3]))];
}
function mockyIsoHex(v) {
  var c = function (i) { var n = Math.max(0, Math.min(255, Math.round(v[i]))); return (n < 16 ? '0' : '') + n.toString(16); };
  return '#' + c(0) + c(1) + c(2);
}
function mockyIsoMix(a, b, t) {
  var x = mockyIsoRgb(a) || [255, 255, 255], y = mockyIsoRgb(b) || [0, 0, 0];
  return mockyIsoHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}
function mockyIsoLum(c) {
  var v = mockyIsoRgb(c) || [255, 255, 255];
  return (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255;
}

/*
 * Four tones per material, mixed between the page's ground and its ink. The
 * light comes from above and from the left, so the top is the lightest face
 * and the +x face the darkest — on a dark page that means the top is the
 * farthest from the ground, on paper the nearest to it. Paper's tops are
 * almost the paper itself: what is seen is the drawing's LINE, which is what
 * a technical plate is, and what a printer is not asked to flood with ink.
 */
function mockyIsoPalette(ground, ink, accent) {
  var dark = mockyIsoLum(ground) < 0.42;
  var t = dark
    ? { body: [0.30, 0.20, 0.12, 0.05], light: [0.50, 0.36, 0.24, 0.10], dark: [0.15, 0.09, 0.05, 0.02] }
    : { body: [0.03, 0.10, 0.20, 0.36], light: [0.0, 0.05, 0.11, 0.24], dark: [0.20, 0.30, 0.42, 0.58] };
  var pal = { dark: dark, ground: ground, ink: ink, line: mockyIsoMix(ground, ink, dark ? 0.58 : 0.82), faint: mockyIsoMix(ground, ink, dark ? 0.26 : 0.28), tones: {} };
  ['body', 'light', 'dark'].forEach(function (k) {
    var s = t[k];
    pal.tones[k] = { top: mockyIsoMix(ground, ink, s[0]), left: mockyIsoMix(ground, ink, s[1]), right: mockyIsoMix(ground, ink, s[2]), deep: mockyIsoMix(ground, ink, s[3]) };
  });
  var a = mockyIsoRgb(accent) ? mockyIsoHex(mockyIsoRgb(accent)) : ink;
  pal.accent = a;
  pal.tones.accent = { top: mockyIsoMix(a, '#ffffff', 0.24), left: a, right: mockyIsoMix(a, '#000000', 0.2), deep: mockyIsoMix(a, '#000000', 0.42) };
  return pal;
}

// ---- what the model wrote, read tolerantly ---------------------------------

function mockyIsoNum(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
function mockyIsoStr(v) { return typeof v === 'string' ? v : typeof v === 'number' && isFinite(v) ? String(v) : ''; }
function mockyIsoVec(v, n) {
  if (!Array.isArray(v) || v.length < n) return null;
  var out = [];
  for (var i = 0; i < n; i++) {
    if (typeof v[i] !== 'number' || !isFinite(v[i])) return null;
    out.push(Math.max(-MOCKY_ISO.grid, Math.min(MOCKY_ISO.grid, v[i])));
  }
  return out;
}

/* One solid as the component draws it, or null: a kind outside the vocabulary,
   a size of nothing, a coordinate that is not a number. Never a guess. */
function mockyIsoSolid(raw) {
  if (!raw || typeof raw !== 'object') return null;
  var tone = MOCKY_ISO.tones.indexOf(raw.tone) >= 0 ? raw.tone : 'body';
  var part = typeof raw.part === 'string' ? raw.part : '';
  var at, i;
  if (raw.k === 'box') {
    at = mockyIsoVec(raw.at, 3);
    var size = mockyIsoVec(raw.size, 3);
    if (!at || !size || !(size[0] > 0) || !(size[1] > 0) || !(size[2] > 0)) return null;
    var slope = null;
    if (raw.slope && typeof raw.slope === 'object' && MOCKY_ISO.slopes.indexOf(raw.slope.to) >= 0) {
      slope = { to: raw.slope.to, drop: Math.max(0, Math.min(size[2], mockyIsoNum(raw.slope.drop, size[2]))) };
    }
    var details = [];
    if (Array.isArray(raw.details)) {
      for (i = 0; i < raw.details.length && details.length < MOCKY_ISO.details; i++) {
        var d = raw.details[i];
        if (!d || typeof d !== 'object' || MOCKY_ISO.faces.indexOf(d.face) < 0 || MOCKY_ISO.detailKinds.indexOf(d.kind) < 0) continue;
        var r = Array.isArray(d.rect) && d.rect.length >= 4 ? d.rect.slice(0, 4).map(function (x) { return Math.max(0, Math.min(1, mockyIsoNum(x, 0))); }) : [0.14, 0.14, 0.86, 0.86];
        if (!(r[2] > r[0]) || !(r[3] > r[1])) continue;
        details.push({ face: d.face, kind: d.kind, rect: r, n: Math.max(1, Math.min(12, Math.round(mockyIsoNum(d.n, 4)))), m: Math.max(1, Math.min(12, Math.round(mockyIsoNum(d.m, 1)))), accent: d.accent === true });
      }
    }
    return { k: 'box', at: at, size: size, slope: slope, details: details, tone: tone, part: part };
  }
  if (raw.k === 'cyl') {
    at = mockyIsoVec(raw.at, 3);
    var rad = mockyIsoNum(raw.r, 0), h = mockyIsoNum(raw.h, 0);
    if (!at || !(rad > 0) || !(h > 0)) return null;
    var r2 = mockyIsoNum(raw.r2, rad);
    if (!(r2 >= 0)) r2 = rad;
    return { k: 'cyl', at: at, r: Math.min(rad, MOCKY_ISO.grid), r2: Math.min(r2, MOCKY_ISO.grid), h: Math.min(h, MOCKY_ISO.grid * 2), axis: raw.axis === 'x' || raw.axis === 'y' ? raw.axis : 'z', mark: raw.mark === true, tone: tone, part: part };
  }
  if (raw.k === 'ball') {
    at = mockyIsoVec(raw.at, 3);
    var br = mockyIsoNum(raw.r, 0);
    if (!at || !(br > 0)) return null;
    return { k: 'ball', at: at, r: Math.min(br, MOCKY_ISO.grid), tone: tone, part: part };
  }
  if (raw.k === 'rod') {
    var a = mockyIsoVec(raw.from, 3), b = mockyIsoVec(raw.to, 3);
    if (!a || !b) return null;
    var pts = [a];
    if (Array.isArray(raw.via)) for (i = 0; i < raw.via.length && pts.length <= MOCKY_ISO.via; i++) { var p = mockyIsoVec(raw.via[i], 3); if (p) pts.push(p); }
    pts.push(b);
    return { k: 'rod', pts: pts, w: Math.max(0.05, Math.min(3, mockyIsoNum(raw.w, 0.25))), tone: tone, part: part };
  }
  return null;
}
function mockyIsoSolids(list) {
  var out = [];
  if (!Array.isArray(list)) return out;
  for (var i = 0; i < list.length && out.length < MOCKY_ISO.solids; i++) { var s = mockyIsoSolid(list[i]); if (s) out.push(s); }
  return out;
}
function mockyIsoParts(list) {
  var out = [], seen = {};
  if (!Array.isArray(list)) return out;
  for (var i = 0; i < list.length && out.length < MOCKY_ISO.parts; i++) {
    var p = list[i];
    if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !p.id || seen[p.id]) continue;
    var label = mockyIsoStr(p.label).trim();
    if (!label) continue;
    seen[p.id] = true;
    out.push({ id: p.id, label: label, detail: mockyIsoStr(p.detail).trim() });
  }
  return out;
}
function mockyIsoControl(raw) {
  if (!raw || typeof raw !== 'object' || MOCKY_ISO.controls.indexOf(raw.kind) < 0 || typeof raw.part !== 'string' || !raw.part) return null;
  var rd = raw.readout && typeof raw.readout === 'object' ? raw.readout : null;
  var states = Array.isArray(raw.states) && raw.states.length >= 2 ? [mockyIsoStr(raw.states[0]), mockyIsoStr(raw.states[1])] : null;
  return {
    kind: raw.kind, part: raw.part, move: mockyIsoVec(raw.move, 3) || [0, 0, 0], sweep: Math.max(-720, Math.min(720, mockyIsoNum(raw.sweep, 270))),
    label: mockyIsoStr(raw.label).trim(), rest: Math.max(0, Math.min(1, mockyIsoNum(raw.rest, 0))),
    readout: rd ? { from: mockyIsoNum(rd.from, 0), to: mockyIsoNum(rd.to, 1), unit: mockyIsoStr(rd.unit).trim(), decimals: Math.max(0, Math.min(3, Math.round(mockyIsoNum(rd.decimals, 0)))), label: mockyIsoStr(rd.label).trim() } : null,
    states: states,
  };
}
/* What the readout says at v (0 to 1): the control's real quantity, never the fraction. */
function mockyIsoReadout(control, v, comma) {
  if (!control) return '';
  if (control.states && (control.kind === 'press' || !control.readout)) return control.states[v > 0.5 ? 1 : 0];
  var r = control.readout;
  if (!r) return '';
  var n = (r.from + (r.to - r.from) * v).toFixed(r.decimals);
  if (comma) n = n.replace('.', ',');
  return (r.label ? r.label + ' \\u00b7 ' : '') + n + (r.unit ? '\\u00a0' + r.unit : '');
}

// ---- geometry --------------------------------------------------------------

/* The box a solid stands in, moved by o: what the order and the fit are worked out on. */
function mockyIsoBounds(s, o) {
  var ox = o ? o[0] : 0, oy = o ? o[1] : 0, oz = o ? o[2] : 0, R;
  if (s.k === 'box') return { x0: s.at[0] + ox, x1: s.at[0] + s.size[0] + ox, y0: s.at[1] + oy, y1: s.at[1] + s.size[1] + oy, z0: s.at[2] + oz, z1: s.at[2] + s.size[2] + oz };
  if (s.k === 'cyl') {
    R = Math.max(s.r, s.r2);
    if (s.axis === 'x') return { x0: s.at[0] + ox, x1: s.at[0] + s.h + ox, y0: s.at[1] - R + oy, y1: s.at[1] + R + oy, z0: s.at[2] - R + oz, z1: s.at[2] + R + oz };
    if (s.axis === 'y') return { x0: s.at[0] - R + ox, x1: s.at[0] + R + ox, y0: s.at[1] + oy, y1: s.at[1] + s.h + oy, z0: s.at[2] - R + oz, z1: s.at[2] + R + oz };
    return { x0: s.at[0] - R + ox, x1: s.at[0] + R + ox, y0: s.at[1] - R + oy, y1: s.at[1] + R + oy, z0: s.at[2] + oz, z1: s.at[2] + s.h + oz };
  }
  if (s.k === 'ball') return { x0: s.at[0] - s.r + ox, x1: s.at[0] + s.r + ox, y0: s.at[1] - s.r + oy, y1: s.at[1] + s.r + oy, z0: s.at[2] - s.r + oz, z1: s.at[2] + s.r + oz };
  var b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity }, w = s.w / 2;
  for (var i = 0; i < s.pts.length; i++) {
    var p = s.pts[i];
    b.x0 = Math.min(b.x0, p[0] - w + ox); b.x1 = Math.max(b.x1, p[0] + w + ox);
    b.y0 = Math.min(b.y0, p[1] - w + oy); b.y1 = Math.max(b.y1, p[1] + w + oy);
    b.z0 = Math.min(b.z0, p[2] - w + oz); b.z1 = Math.max(b.z1, p[2] + w + oz);
  }
  return b;
}

/*
 * The order solids are painted in, far to near, as indices. Pure.
 *
 * The visitor looks from +x, +y, +z. A box that ends before another begins —
 * along x, along y, or below it along z — is BEHIND it, and must be painted
 * first; that is asked only of pairs whose drawings can touch on the screen.
 * The result is a topological sort, the farthest of the free solids first; two
 * solids that run through each other have no order, and a ring of three that
 * each hide the next is cut at the farthest — both drawn, one of them wrongly,
 * which costs less than a depth buffer in SVG.
 */
function mockyIsoOrder(boxes) {
  var n = boxes.length, e = 1e-6, i, j;
  var rect = [], key = [], after = [], need = [], done = [], out = [];
  for (i = 0; i < n; i++) {
    var b = boxes[i];
    rect.push([(b.x0 - b.y1) * MOCKY_ISO_C, (b.x1 - b.y0) * MOCKY_ISO_C, (b.x0 + b.y0) * MOCKY_ISO_S - b.z1, (b.x1 + b.y1) * MOCKY_ISO_S - b.z0]);
    key.push(b.x0 + b.x1 + b.y0 + b.y1 + b.z0 + b.z1);
    after.push([]); need.push(0); done.push(false);
  }
  var behind = function (a, c) { return a.x1 <= c.x0 + e || a.y1 <= c.y0 + e || a.z1 <= c.z0 + e; };
  for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
    var p = rect[i], q = rect[j];
    if (p[1] <= q[0] + e || q[1] <= p[0] + e || p[3] <= q[2] + e || q[3] <= p[2] + e) continue;
    var ab = behind(boxes[i], boxes[j]), ba = behind(boxes[j], boxes[i]);
    if (ab && !ba) { after[i].push(j); need[j]++; }
    else if (ba && !ab) { after[j].push(i); need[i]++; }
  }
  for (var step = 0; step < n; step++) {
    var pick = -1, free = false;
    for (i = 0; i < n; i++) {
      if (done[i]) continue;
      var ok = need[i] === 0;
      if (pick < 0 || (ok && !free) || (ok === free && key[i] < key[pick])) { pick = i; free = ok; }
    }
    done[pick] = true; out.push(pick);
    for (j = 0; j < after[pick].length; j++) need[after[pick][j]]--;
  }
  return out;
}

/*
 * The view that fits these boxes in a W x H plot. Pure. at(x, y, z) is a point
 * of the object in the plot's pixels; k the pixels of one unit. The room kept
 * at the top is for the numbers that stand above the parts.
 */
function mockyIsoView(boxes, W, H, pad, padTop) {
  var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (var i = 0; i < boxes.length; i++) {
    var b = boxes[i];
    minX = Math.min(minX, (b.x0 - b.y1) * MOCKY_ISO_C); maxX = Math.max(maxX, (b.x1 - b.y0) * MOCKY_ISO_C);
    minY = Math.min(minY, (b.x0 + b.y0) * MOCKY_ISO_S - b.z1); maxY = Math.max(maxY, (b.x1 + b.y1) * MOCKY_ISO_S - b.z0);
  }
  if (!(maxX > minX) || !(maxY > minY)) { minX = -1; maxX = 1; minY = -1; maxY = 1; }
  var top = padTop === undefined ? pad : padTop;
  var w = Math.max(1, W - 2 * pad), h = Math.max(1, H - top - pad);
  var k = Math.max(0.2, Math.min(w / (maxX - minX), h / (maxY - minY), 96));
  var ox = pad + (w - (maxX - minX) * k) / 2 - minX * k, oy = top + (h - (maxY - minY) * k) / 2 - minY * k;
  return { k: k, at: function (x, y, z) { return [ox + (x - y) * MOCKY_ISO_C * k, oy + ((x + y) * MOCKY_ISO_S - (z || 0)) * k]; } };
}

function mockyIsoPath(pts, closed) {
  var d = '';
  for (var i = 0; i < pts.length; i++) d += (i ? 'L' : 'M') + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1);
  return d + (closed ? 'Z' : '');
}
/* A point of a face's quad at (u, v): u along its first edge, v up from it. */
function mockyIsoOn(q, u, v) {
  var x0 = q[0][0] + (q[1][0] - q[0][0]) * u, y0 = q[0][1] + (q[1][1] - q[0][1]) * u;
  var x1 = q[3][0] + (q[2][0] - q[3][0]) * u, y1 = q[3][1] + (q[2][1] - q[3][1]) * u;
  return [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v];
}
/* The outline round a cloud of points, for a lying cylinder: its two ends and what joins them. */
function mockyIsoHull(pts) {
  var p = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
  var cross = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); };
  var lo = [], up = [], i;
  for (i = 0; i < p.length; i++) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop(); lo.push(p[i]); }
  for (i = p.length - 1; i >= 0; i--) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop(); up.push(p[i]); }
  lo.pop(); up.pop();
  return lo.concat(up);
}

/* What is drawn on one face of a box: a plate, a grille, a field of dots, a slot. */
function mockyIsoDetail(d, quad, tone, pal, lw) {
  var r = d.rect, out = [], i, j;
  var fill = d.accent ? pal.accent : tone.deep;
  if (d.kind === 'panel') {
    out.push({ d: mockyIsoPath([mockyIsoOn(quad, r[0], r[1]), mockyIsoOn(quad, r[2], r[1]), mockyIsoOn(quad, r[2], r[3]), mockyIsoOn(quad, r[0], r[3])], true), fill: fill, stroke: pal.line, w: lw * 0.8 });
  } else if (d.kind === 'grille') {
    for (i = 1; i <= d.n; i++) { var v = r[1] + (r[3] - r[1]) * i / (d.n + 1); out.push({ d: mockyIsoPath([mockyIsoOn(quad, r[0], v), mockyIsoOn(quad, r[2], v)], false), stroke: d.accent ? pal.accent : pal.line, w: lw }); }
  } else if (d.kind === 'slot') {
    var mid = (r[1] + r[3]) / 2;
    out.push({ d: mockyIsoPath([mockyIsoOn(quad, r[0], mid), mockyIsoOn(quad, r[2], mid)], false), stroke: fill, w: Math.max(lw * 2.4, 2), cap: 'round' });
  } else if (d.kind === 'screws') {
    // Four heads at the corners of the rect: what holds a plate, and what makes it read as one.
    var a0 = mockyIsoOn(quad, r[0], r[1]), a1 = mockyIsoOn(quad, r[2], r[3]);
    var sr = Math.max(1.2, Math.min(4, Math.sqrt(Math.pow(a1[0] - a0[0], 2) + Math.pow(a1[1] - a0[1], 2)) * 0.022));
    [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].forEach(function (uv) { out.push({ c: mockyIsoOn(quad, uv[0], uv[1]), r: sr, fill: fill, stroke: pal.line, w: lw * 0.7 }); });
  } else {
    for (i = 0; i < d.n; i++) for (j = 0; j < d.m; j++) {
      var c = mockyIsoOn(quad, r[0] + (r[2] - r[0]) * (i + 0.5) / d.n, r[1] + (r[3] - r[1]) * (j + 0.5) / d.m);
      var nx = mockyIsoOn(quad, r[0] + (r[2] - r[0]) * (i + 1.5) / d.n, r[1] + (r[3] - r[1]) * (j + 0.5) / d.m);
      var ny = mockyIsoOn(quad, r[0] + (r[2] - r[0]) * (i + 0.5) / d.n, r[1] + (r[3] - r[1]) * (j + 1.5) / d.m);
      var step = Math.min(Math.sqrt(Math.pow(nx[0] - c[0], 2) + Math.pow(nx[1] - c[1], 2)), Math.sqrt(Math.pow(ny[0] - c[0], 2) + Math.pow(ny[1] - c[1], 2)));
      out.push({ c: c, r: Math.max(1, step * 0.26), fill: fill });
    }
  }
  return out;
}

/*
 * The shapes of one solid, in the order they are painted. A shape is a path
 * ({ d, fill, stroke, w }) or a disc ({ c, r, fill }). turn: how far a dial's
 * mark has gone round, in radians.
 */
function mockyIsoShapes(s, o, view, pal, turn) {
  var ox = o ? o[0] : 0, oy = o ? o[1] : 0, oz = o ? o[2] : 0;
  var tone = pal.tones[s.tone] || pal.tones.body, P = view.at, out = [], i;
  var lw = Math.max(0.75, Math.min(1.6, view.k * 0.045));
  if (s.k === 'box') {
    var x0 = s.at[0] + ox, y0 = s.at[1] + oy, z0 = s.at[2] + oz, x1 = x0 + s.size[0], y1 = y0 + s.size[1], z1 = z0 + s.size[2];
    var h00 = z1, h10 = z1, h11 = z1, h01 = z1, topFill = tone.top, seen = true;
    if (s.slope) {
      var low = z1 - s.slope.drop;
      if (s.slope.to === '+x') { h10 = low; h11 = low; topFill = mockyIsoMix(tone.top, tone.right, 0.5); }
      else if (s.slope.to === '+y') { h11 = low; h01 = low; topFill = mockyIsoMix(tone.top, tone.left, 0.5); }
      // A top that rises towards the visitor is seen only while it is shallower than it is long.
      else if (s.slope.to === '-x') { h00 = low; h01 = low; seen = s.slope.drop < s.size[0]; }
      else { h00 = low; h10 = low; seen = s.slope.drop < s.size[1]; }
    }
    var quads = {};
    if (h11 > z0 + 1e-6 || h01 > z0 + 1e-6) quads.left = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, h11), P(x0, y1, h01)];
    if (h11 > z0 + 1e-6 || h10 > z0 + 1e-6) quads.right = [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, h10), P(x1, y1, h11)];
    if (seen) quads.top = [P(x0, y1, h01), P(x1, y1, h11), P(x1, y0, h10), P(x0, y0, h00)];
    var fills = { left: tone.left, right: tone.right, top: topFill };
    MOCKY_ISO.faces.slice().reverse().forEach(function (face) {
      var q = quads[face];
      if (!q) return;
      out.push({ d: mockyIsoPath(q, true), fill: fills[face], stroke: pal.line, w: lw, face: face });
      for (var k = 0; k < s.details.length; k++) if (s.details[k].face === face) out = out.concat(mockyIsoDetail(s.details[k], q, tone, pal, lw));
    });
    return out;
  }
  if (s.k === 'cyl') {
    var n = 28, cx = s.at[0] + ox, cy = s.at[1] + oy, cz = s.at[2] + oz, a;
    if (s.axis === 'z') {
      var arc = function (z, R, a0, a1, steps) { var pts = []; for (var q = 0; q <= steps; q++) { var t = a0 + (a1 - a0) * q / steps; pts.push(P(cx + R * Math.cos(t), cy + R * Math.sin(t), z)); } return pts; };
      var L = Math.PI * 0.75, F = Math.PI * 0.25, Rr = -Math.PI * 0.25, zt = cz + s.h;
      // The left of the wall, then the right of it: the two tones meet on the generatrix nearest the visitor.
      out.push({ d: mockyIsoPath(arc(cz, s.r, L, F, n / 4).concat(arc(zt, s.r2, F, L, n / 4)), true), fill: tone.left });
      out.push({ d: mockyIsoPath(arc(cz, s.r, F, Rr, n / 4).concat(arc(zt, s.r2, Rr, F, n / 4)), true), fill: tone.right });
      out.push({ d: mockyIsoPath([P(cx + s.r2 * Math.cos(L), cy + s.r2 * Math.sin(L), zt)].concat(arc(cz, s.r, L, Rr, n / 2), [P(cx + s.r2 * Math.cos(Rr), cy + s.r2 * Math.sin(Rr), zt)]), false), stroke: pal.line, w: lw });
      if (s.r2 > 0) {
        out.push({ d: mockyIsoPath(arc(zt, s.r2, 0, Math.PI * 2, n), true), fill: tone.top, stroke: pal.line, w: lw, face: 'top' });
        if (s.mark) { a = Math.PI * 0.25 + (turn || 0); out.push({ d: mockyIsoPath([P(cx, cy, zt), P(cx + s.r2 * 0.84 * Math.cos(a), cy + s.r2 * 0.84 * Math.sin(a), zt)], false), stroke: pal.accent, w: Math.max(lw * 2, 2), cap: 'round', mark: true }); }
      }
      return out;
    }
    // Lying along x or y: its two ends, the outline round both, and the end that faces the visitor.
    var ring = function (along, R) {
      var pts = [];
      for (var q = 0; q < n; q++) { var t = Math.PI * 2 * q / n; pts.push(s.axis === 'x' ? P(cx + along, cy + R * Math.cos(t), cz + R * Math.sin(t)) : P(cx + R * Math.cos(t), cy + along, cz + R * Math.sin(t))); }
      return pts;
    };
    var far = ring(0, s.r), near = ring(s.h, s.r2);
    out.push({ d: mockyIsoPath(mockyIsoHull(far.concat(near)), true), fill: mockyIsoMix(tone.top, s.axis === 'x' ? tone.left : tone.right, 0.5), stroke: pal.line, w: lw });
    if (s.r2 > 0) out.push({ d: mockyIsoPath(near, true), fill: s.axis === 'x' ? tone.right : tone.left, stroke: pal.line, w: lw });
    return out;
  }
  if (s.k === 'ball') {
    var c = P(s.at[0] + ox, s.at[1] + oy, s.at[2] + oz), R = s.r * view.k * 0.94;
    out.push({ c: c, r: R, fill: tone.right, stroke: pal.line, w: lw });
    out.push({ c: [c[0] - R * 0.14, c[1] - R * 0.14], r: R * 0.8, fill: tone.left });
    out.push({ c: [c[0] - R * 0.3, c[1] - R * 0.3], r: R * 0.42, fill: tone.top });
    return out;
  }
  var pts = [];
  for (i = 0; i < s.pts.length; i++) pts.push(P(s.pts[i][0] + ox, s.pts[i][1] + oy, s.pts[i][2] + oz));
  var d = mockyIsoPath(pts, false), wide = Math.max(1.5, s.w * view.k);
  out.push({ d: d, stroke: pal.line, w: wide + lw * 2, cap: 'round' });
  out.push({ d: d, stroke: tone.left, w: wide, cap: 'round' });
  return out;
}

// ---- the component ---------------------------------------------------------

function IsoFigure(props) {
  var p = props || {};
  var e = React.createElement;
  var rootRef = React.useRef(null), plotRef = React.useRef(null), tweenRef = React.useRef(0);
  var id = React.useState(function () { return 'mocky-iso-' + (++mockyIsoSeq); })[0];
  // The document around it, when there is one (snippets/Document.ts): a hook
  // before any return, every render — the page kit is in scope or it is not.
  var docCtx = typeof MockyDocContext !== 'undefined' ? React.useContext(MockyDocContext) : null;
  var floor = docCtx && Object.prototype.hasOwnProperty.call(MOCKY_ISO_FLOORS, docCtx.id) ? MOCKY_ISO_FLOORS[docCtx.id] : null;
  /* Read once, at mount: a still decided later would leave a part half way in a capture. */
  var stillRef = React.useRef(null);
  if (stillRef.current === null) stillRef.current = mockyIsoStill();
  /* On paper nobody moves anything: a document and a capture get the figure at
     rest, without its control and its hint (lib/visuals/usage.ts). "Sans
     animation" and reduced motion keep both — they lose the glide, not the hand. */
  var onPaper = !!docCtx;
  try { onPaper = onPaper || (typeof window !== 'undefined' && !!window.__mockyStill); } catch (err) {}

  var sizeSt = React.useState(null), size = sizeSt[0];
  var seenSt = React.useState(null), seen = seenSt[0];
  var valueSt = React.useState(null), hotSt = React.useState(null);
  React.useLayoutEffect(function () {
    var root = rootRef.current, plot = plotRef.current;
    if (!root || !plot) return undefined;
    function read() {
      var w = root.clientWidth;
      if (!(w > 0)) return;
      var next = [w, root.clientHeight, plot.clientWidth, plot.clientHeight];
      sizeSt[1](function (prev) { return prev && Math.abs(prev[0] - next[0]) < 1 && Math.abs(prev[2] - next[2]) < 1 && Math.abs(prev[3] - next[3]) < 1 ? prev : next; });
    }
    read();
    if (typeof ResizeObserver === 'undefined') return undefined;
    var ro = new ResizeObserver(read);
    ro.observe(root); ro.observe(plot);
    return function () { ro.disconnect(); };
  }, []);
  /* It follows the page: a ground and an ink it was not given are the page's
     own, read off what stands behind it — the first background that is really
     painted, and the colour its words would have. */
  var gaveGround = !!mockyIsoRgb(p.ground), gaveInk = !!mockyIsoRgb(p.ink);
  React.useLayoutEffect(function () {
    if (gaveGround && gaveInk) return undefined;
    var live = true, timers = [], held = false;
    var read = function () {
      var el = rootRef.current;
      if (!live || !el || !el.parentNode || typeof getComputedStyle === 'undefined') return;
      var ink = null, ground = null, node = el.parentNode;
      try {
        ink = mockyIsoRgb(getComputedStyle(node).color);
        while (node && node.nodeType === 1 && !ground) { ground = mockyIsoRgb(getComputedStyle(node).backgroundColor); node = node.parentNode; }
      } catch (err) {}
      var next = [ground ? mockyIsoHex(ground) : '', ink ? mockyIsoHex(ink) : ''];
      seenSt[1](function (prev) { return prev && prev[0] === next[0] && prev[1] === next[1] ? prev : next; });
    };
    var release = function () { if (held) { held = false; try { window.__mockyStillPending = Math.max(0, (window.__mockyStillPending || 0) - 1); } catch (err) {} } };
    read();
    /* Read again, three times. Tailwind's runtime writes a class's CSS a task
       AFTER mount, so the first reading is of a page that has no colour yet —
       the first render of this drew a white card on a black page. A capture
       is held until the second reading, or its picture is that white card. */
    try { if (window.__mockyStill) { held = true; window.__mockyStillPending = (window.__mockyStillPending || 0) + 1; } } catch (err) {}
    [60, 260, 900].forEach(function (ms, i) { timers.push(setTimeout(function () { read(); if (i === 1) release(); }, ms)); });
    return function () { live = false; timers.forEach(function (t) { clearTimeout(t); }); release(); };
  }, [gaveGround, gaveInk, p.className]);

  var ground = gaveGround ? mockyIsoHex(mockyIsoRgb(p.ground)) : (seen && seen[0]) || '#ffffff';
  var ink = gaveInk ? mockyIsoHex(mockyIsoRgb(p.ink)) : (seen && seen[1]) || '';
  // An ink that cannot be told from the ground is no ink: the figure would be a blank card.
  if (!ink || Math.abs(mockyIsoLum(ink) - mockyIsoLum(ground)) < 0.3) ink = mockyIsoLum(ground) > 0.45 ? '#1f2937' : '#f3f4f6';
  var pal = mockyIsoPalette(ground, ink, p.accent);

  var solids = mockyIsoSolids(p.solids), parts = mockyIsoParts(p.parts), control = mockyIsoControl(p.control);
  var v = control ? (onPaper || valueSt[0] == null ? control.rest : valueSt[0]) : 0;
  var hot = onPaper ? null : hotSt[0];
  var title = mockyIsoStr(p.title).trim(), fig = mockyIsoStr(p.fig).trim(), hint = onPaper ? '' : mockyIsoStr(p.hint).trim();
  var comma = false;
  try { comma = typeof document !== 'undefined' && /^fr/i.test(document.documentElement.lang || ''); } catch (err) {}
  var readout = mockyIsoReadout(control, v, comma);

  var W = size ? size[0] : (typeof p.width === 'number' ? p.width : 900);
  var F = Math.round(Math.max(10, floor && floor.small ? floor.small : 0, Math.min(12, W * 0.014)));
  var FL = Math.round(Math.max(12, floor && floor.line ? floor.line : 0, Math.min(14, W * 0.017)));
  var headH = Math.round(F * 2.8), footH = (hint || readout || (control && !onPaper)) ? Math.round(F * 3.4) : 0;
  var legendRows = parts.length ? (parts.length > 3 && W >= 560 ? Math.ceil(parts.length / 2) : parts.length) : 0;
  var legendH = legendRows ? Math.round(legendRows * FL * 1.9 + FL) : 0;
  var H = size ? size[1] : (typeof p.height === 'number' ? p.height : 560);
  var pw = size && size[2] > 0 ? size[2] : Math.max(120, W - 2);
  var ph = size && size[3] > 0 ? size[3] : Math.max(160, H - 2 - headH - footH - legendH);
  /*
   * The height the plot ASKS for, as a flex basis and never as a height or a
   * minimum: in a box that has a height it grows or shrinks to fill it, and in
   * one that has none it is what the figure takes. Two things were tried first
   * and both were seen to fail in the kit lab: an inline height of 100%, which
   * beat the page's own h-[640px] class, and a test for "no height" made at
   * mount — before Tailwind had written that class, and wrong again at 390 px,
   * where the legend alone is taller than the threshold it compared with.
   */
  var basis = Math.round(Math.max(220, Math.min(W * 0.66, 560)));

  var moved = control && control.kind !== 'turn' ? control.part : '';
  var off = moved ? [control.move[0] * v, control.move[1] * v, control.move[2] * v] : null;
  var boxes = solids.map(function (s) { return mockyIsoBounds(s, moved && s.part === moved ? off : null); });
  // The fit holds the moving part at both ends of its travel: nothing leaves the card when it goes.
  var fit = [];
  solids.forEach(function (s) { fit.push(mockyIsoBounds(s, null)); if (moved && s.part === moved) fit.push(mockyIsoBounds(s, control.move)); });
  var badge = Math.round(FL * 1.5);
  var view = mockyIsoView(fit, pw, ph, Math.round(Math.max(14, pw * 0.04)), parts.length ? badge + 22 : undefined);
  var order = mockyIsoOrder(boxes);
  var turn = control && control.kind === 'turn' ? control.sweep * v * Math.PI / 180 : 0;
  var draw = function (sh, k) {
    if (sh.c) return e('circle', { key: k, cx: sh.c[0].toFixed(1), cy: sh.c[1].toFixed(1), r: sh.r.toFixed(1), fill: sh.fill || 'none', stroke: sh.stroke, strokeWidth: sh.stroke ? sh.w : undefined });
    return e('path', { key: k, d: sh.d, fill: sh.fill || 'none', stroke: sh.stroke, strokeWidth: sh.stroke ? sh.w : undefined, strokeLinejoin: 'round', strokeLinecap: sh.cap || 'butt', 'data-mocky-iso-mark': sh.mark ? '' : undefined });
  };
  /* What a line of the legend does not name steps back — drawn in the page's
     tones pulled towards the ground, still OPAQUE. Fading the solids
     themselves made the object see-through: every hidden face showed. */
  var palDim = hot ? mockyIsoPalette(ground, mockyIsoMix(ground, ink, 0.4), mockyIsoMix(ground, pal.accent, 0.4)) : null;
  var kids = order.map(function (i) {
    var s = solids[i], mine = moved && s.part === moved, dim = !!hot && s.part !== hot;
    return e('g', { key: i, 'data-mocky-iso-solid': s.k, 'data-part': s.part || undefined, 'data-mocky-iso-dim': dim ? '' : undefined },
      mockyIsoShapes(s, mine ? off : null, view, dim ? palDim : pal, control && s.part === control.part ? turn : 0).map(draw));
  });

  // The numbers that name the parts: flat, above the part, at the end of a short leader.
  var leaders = [], badges = [];
  parts.forEach(function (pt, n) {
    /* Above ONE of the part's solids — the highest, and of two as high the one
       nearest the visitor. The middle of them all is the obvious point and it
       named the empty air between a switch's two terminals. */
    var u = null;
    for (var i = 0; i < solids.length; i++) {
      if (solids[i].part !== pt.id) continue;
      var b = boxes[i];
      if (!u || b.z1 > u.z1 + 1e-6 || (Math.abs(b.z1 - u.z1) <= 1e-6 && b.x0 + b.x1 + b.y0 + b.y1 > u.x0 + u.x1 + u.y0 + u.y1)) u = b;
    }
    if (!u) return;
    var a = view.at((u.x0 + u.x1) / 2, (u.y0 + u.y1) / 2, u.z1), by = Math.max(badge / 2 + 2, a[1] - 18 - badge / 2), on = hot === pt.id;
    leaders.push(e('path', { key: 'l' + n, d: mockyIsoPath([a, [a[0], by]], false), stroke: on ? pal.accent : pal.line, strokeWidth: 1, 'data-mocky-iso-leader': '' }));
    leaders.push(e('circle', { key: 'd' + n, cx: a[0].toFixed(1), cy: a[1].toFixed(1), r: 2, fill: on ? pal.accent : pal.line }));
    badges.push(e('div', { key: 'b' + n, 'aria-hidden': 'true', 'data-mocky-iso-number': n + 1, style: { position: 'absolute', left: a[0] - badge / 2, top: by - badge / 2, width: badge, height: badge, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: on ? pal.accent : ink, color: on ? (mockyIsoLum(pal.accent) > 0.55 ? '#111111' : '#ffffff') : ground, fontSize: Math.round(FL * 0.82), fontWeight: 700, lineHeight: 1 } }, n + 1));
  });

  function glide(to) {
    var tok = ++tweenRef.current;
    if (stillRef.current || typeof requestAnimationFrame === 'undefined') { valueSt[1](to); return; }
    var from = v, t0 = null;
    var step = function (ts) {
      if (tok !== tweenRef.current) return;
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / 280), q = 1 - Math.pow(1 - k, 3);
      valueSt[1](from + (to - from) * q);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  var mono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
  var small = { fontFamily: mono, fontSize: F, lineHeight: 1.2, letterSpacing: '0.08em', textTransform: 'uppercase' };
  var quiet = mockyIsoMix(ground, ink, pal.dark ? 0.62 : 0.66);
  var input = null;
  if (control && !onPaper) {
    var name = control.label || hint || title || undefined;
    if (control.kind === 'press') {
      var down = v > 0.5;
      input = e('button', {
        key: 'c', type: 'button', 'aria-label': name, 'aria-pressed': down, 'data-mocky-iso-control': 'press',
        onPointerDown: function () { glide(1); }, onPointerUp: function () { glide(0); }, onPointerLeave: function () { if (valueSt[0]) glide(0); }, onBlur: function () { if (valueSt[0]) glide(0); },
        onKeyDown: function (ev) { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) { ev.preventDefault(); glide(1); } },
        onKeyUp: function (ev) { if (ev.key === ' ' || ev.key === 'Enter') glide(0); },
        style: Object.assign({}, small, { flex: 'none', cursor: 'pointer', touchAction: 'none', userSelect: 'none', minHeight: Math.round(F * 2.2), padding: '0 ' + Math.round(F * 1.1) + 'px', margin: 0, borderRadius: 999, border: '1px solid ' + (down ? pal.accent : pal.line), background: down ? pal.accent : 'transparent', color: down ? (mockyIsoLum(pal.accent) > 0.55 ? '#111111' : '#ffffff') : ink }),
      }, control.label || '\\u25cf');
    } else {
      input = e('input', {
        key: 'c', type: 'range', min: 0, max: 1000, step: 1, value: Math.round(v * 1000), 'aria-label': name, 'aria-valuetext': readout || undefined, 'data-mocky-iso-control': control.kind,
        onChange: function (ev) { tweenRef.current++; valueSt[1](Math.max(0, Math.min(1, Number(ev.target.value) / 1000))); },
        style: { flex: '1 1 120px', maxWidth: 260, minWidth: 80, margin: 0, accentColor: pal.accent, cursor: 'pointer' },
      });
    }
  }

  var label = (typeof p['aria-label'] === 'string' && p['aria-label']) || title || undefined;
  var enter = !stillRef.current && !onPaper;
  var radius = Math.max(0, Math.min(32, mockyIsoNum(p.radius, 4)));
  var two = parts.length > 3 && W >= 560;
  // On a phone the hint has a line of its own: beside the control it broke into five.
  var narrow = W < 520;
  return e('div', {
    ref: rootRef, role: 'group', 'aria-label': label, className: p.className, 'data-mocky-iso': solids.length, 'data-mocky-iso-paper': onPaper ? '' : undefined, 'data-mocky-iso-id': id,
    style: Object.assign({ position: 'relative', display: 'flex', flexDirection: 'column', width: p.width || undefined, height: p.height || undefined, color: ink, boxSizing: 'border-box' }, p.style || {}),
  },
    e('style', { key: 'kf' }, '@keyframes mocky-iso-in{from{opacity:0;translate:0 12px}to{opacity:1;translate:0 0}}'),
    e('div', { key: 'card', 'data-mocky-iso-card': '', style: { position: 'relative', flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column', background: ground, border: '1px solid ' + pal.faint, borderRadius: radius, overflow: 'hidden' } },
      e('div', { key: 'head', style: Object.assign({}, small, { flex: 'none', height: headH, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: F, padding: '0 ' + Math.round(F * 1.2) + 'px', color: quiet }) },
        e('span', { key: 'f', 'data-mocky-iso-fig': '' }, fig ? 'fig. ' + fig : ''),
        e('span', { key: 't', style: { textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, title)),
      e('div', { key: 'plot', ref: plotRef, style: { position: 'relative', flex: '1 1 ' + basis + 'px', minHeight: 0 } },
        e('svg', { key: 's', width: pw, height: ph, viewBox: '0 0 ' + pw + ' ' + ph, role: 'img', 'aria-label': label, style: { position: 'absolute', left: 0, top: 0, display: 'block', overflow: 'visible', animation: enter ? 'mocky-iso-in 700ms cubic-bezier(0.2, 0.7, 0.2, 1) both' : undefined } }, kids, leaders),
        badges),
      footH ? e('div', { key: 'foot', style: Object.assign({}, small, { flex: 'none', minHeight: footH, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: narrow ? Math.round(F * 0.6) : F, padding: '0 ' + Math.round(F * 1.2) + 'px ' + (narrow ? Math.round(F * 0.8) : 0) + 'px', color: quiet }) },
        hint || !narrow ? e('span', { key: 'h', 'data-mocky-iso-hint': '', style: { flex: narrow ? '1 1 100%' : '1 1 0', minWidth: 0, paddingTop: narrow ? Math.round(F * 0.8) : 0 } }, hint) : null,
        input,
        e('span', { key: 'r', role: 'status', 'aria-live': 'polite', 'data-mocky-iso-readout': '', style: { flex: '1 1 0', minWidth: 0, textAlign: 'right', color: ink, textTransform: 'none', letterSpacing: '0.02em', fontVariantNumeric: 'tabular-nums' } }, readout)) : null),
    parts.length ? e('ol', { key: 'legend', 'data-mocky-iso-legend': '', style: { flex: 'none', listStyle: 'none', margin: Math.round(FL * 0.8) + 'px 0 0', padding: 0, display: 'grid', gridTemplateColumns: two ? '1fr 1fr' : '1fr', columnGap: FL * 1.6, rowGap: Math.round(FL * 0.35), fontSize: FL, lineHeight: 1.45 } },
      parts.map(function (pt, n) {
        var on = hot === pt.id;
        return e('li', {
          key: pt.id, 'data-mocky-iso-part': pt.id, tabIndex: onPaper ? undefined : 0,
          onMouseEnter: onPaper ? undefined : function () { hotSt[1](pt.id); }, onMouseLeave: onPaper ? undefined : function () { hotSt[1](null); },
          onFocus: onPaper ? undefined : function () { hotSt[1](pt.id); }, onBlur: onPaper ? undefined : function () { hotSt[1](null); },
          style: { display: 'flex', alignItems: 'baseline', gap: Math.round(FL * 0.6), minWidth: 0, outline: 'none', cursor: onPaper ? undefined : 'default' },
        },
          e('span', { key: 'n', style: { flex: 'none', width: Math.round(FL * 1.5), height: Math.round(FL * 1.5), borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start', marginTop: Math.round(FL * 0.02), background: on ? pal.accent : 'transparent', border: '1px solid ' + (on ? pal.accent : ink), color: on ? (mockyIsoLum(pal.accent) > 0.55 ? '#111111' : '#ffffff') : ink, fontSize: Math.round(FL * 0.78), fontWeight: 700, lineHeight: 1 } }, n + 1),
          e('span', { key: 't', style: { minWidth: 0 } }, e('strong', { key: 'l', style: { fontWeight: 600 } }, pt.label), pt.detail ? e('span', { key: 'd', style: { opacity: 0.78 } }, ' \\u2014 ' + pt.detail) : null));
      })) : null);
}
`
