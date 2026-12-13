import { VISUAL_BOUNDS, VISUAL_FAMILIES, VISUAL_LAYOUTS, VISUAL_PLAY_BOUNDS } from '../../visuals/families'
import { PAGE_FORMAT_IDS, typeFloorFor } from '../../pageFormats'
import { ICON_ALIASES, VISUAL_ICON_STYLES } from '../../visuals/icons'
import { cleanVisualDecor } from '../../visuals/decor'

/** The type floor of every page format, by id: the document's own rule (pageFormats.ts). */
const FLOORS = Object.fromEntries(PAGE_FORMAT_IDS.map((id) => [id, typeFloorFor(id)]))

/**
 * `<Visual family="cycle" doc={…} colors={[…]} />` — a text's ideas laid out
 * as one of the families of `lib/visuals/families.ts`.
 *
 * The model writes the CONTENT and names a family; everything drawn here is
 * arithmetic over the measured box. Three choices are worth knowing:
 *
 *  - Boxes are HTML, only connectors are SVG. The .pptx "everything as separate
 *    elements" export turns a box into a shape and a run of text into a text
 *    box, while an `<svg>` becomes a picture (docExport/decompose.ts): drawn in
 *    HTML, a visual comes out of PowerPoint editable, which is the one thing
 *    people export it for.
 *  - Type is sized per ROLE, never per box: every card of a visual shares one
 *    label size, the largest at which ALL of them fit, and a detail is always
 *    smaller than its label. Sized per box, a short label came back twice the
 *    size of its neighbour and the visual read as noise. When nothing fits even
 *    at the floor, the details go first and the labels stay.
 *  - Colours come from the page: `colors` are the palette's, `ink` and `ground`
 *    the page's text and background. Every run of text is measured against the
 *    surface it is painted on (4.5:1, 3:1 for the large figures) and the ink is
 *    chosen among the page's own colours before black or white — the rule
 *    `legibleOn` applies to films.
 *
 * A visual is read, printed and exported, and a still frame of it must be the
 * visual itself — so the only movement is `motion`, asked for on a web page:
 * `reveal` is an ENTRANCE that ends on exactly the frame a still draws (boxes
 * arrive in the order of the content, each connector draws itself out of the
 * box it leaves), and `flow` adds a pulse travelling along the connectors once
 * everything has arrived. It animates `opacity`, `translate` and `scale` — the
 * individual properties, never `transform`, which the pins and the 3D faces
 * already use — and on every still path (a capture, "Sans animation", reduced
 * motion) the markup is the one with no `motion` at all: nothing to settle,
 * nothing an export could catch halfway.
 *
 * A diagram may also be PLAYED (`doc.play`, lib/visuals/play.ts): its items are
 * the states of a small machine, and what this file adds is a frame round the
 * current one, a row of buttons and a status line UNDER the drawing, in a band
 * taken off the box before the layout runs — so the diagram is laid out in the
 * room it really has, and a still of it (a capture, an export) is the diagram
 * alone, laid out in the whole box.
 *
 * Exported as a STRING, prepended to the generated component before Babel like
 * every snippet pack. Every top-level name is prefixed: the screen's own code
 * shares this scope.
 */

export const VISUAL_EXPORTS = ['Visual'] as const

export const VisualSource = `// --- Visual (snippets/Visual.ts) ---
var MOCKY_VISUAL_BOUNDS = ${JSON.stringify(VISUAL_BOUNDS)};
var MOCKY_VISUAL_FAMILIES = ${JSON.stringify(VISUAL_FAMILIES)};
var MOCKY_VISUAL_FLOORS = ${JSON.stringify(FLOORS)};
var MOCKY_VISUAL_DEFAULT_COLORS = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#dc2626', '#7c3aed'];
var MOCKY_VISUAL_LAYOUTS = ${JSON.stringify(VISUAL_LAYOUTS)};
/*
 * The one rendering, since 2026-11-30: a printed atlas or a field guide — a warm paper, inks a third
 * greyer than the page's, labels in a serif, details in the page's sans, one
 * deep colour for what the diagram turns on and one warm accent for the marks.
 * The paper is the page's own ground warmed (a light page only: a dark page
 * keeps its ground), the inks are the page's own palette muted, never another.
 */
var MOCKY_VISUAL_ATLAS = { paper: '#f6efe2', ink: '#17344a', grey: '#7d7262', serif: 'Georgia, "Times New Roman", serif' };
/** A colour a seventh of the way to its own grey, warmed a little: the atlas's inks. */
function mockyVisualMute(c) {
  var v = mockyVisualRgb(c);
  if (!v) return c;
  var g = (v[0] + v[1] + v[2]) / 3;
  // Softened, not greyed: a blue stays a blue on the paper (at 28% it read as lavender grey).
  return mockyVisualMix(mockyVisualHex([v[0] * 0.86 + g * 0.14, v[1] * 0.86 + g * 0.14, v[2] * 0.86 + g * 0.14]), MOCKY_VISUAL_ATLAS.grey, 0.03);
}

/** A seeded generator, so a capture and the preview plant the same trees. */
function mockyVisualRand(seed) {
  var s = Math.abs(Math.floor(seed)) % 2147483647;
  if (s <= 0) s += 2147483646;
  return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; };
}
/*
 * The model's own drawings (lib/visuals/decor.ts, G5): \`motifs\` holds one
 * group per item, \`<g id="m1">\` for the first, each in its own 0–100 box; the
 * groups are read back out of the cleaned markup here. A drawing with fewer
 * shapes than the floor is not the level of detail a plate asks for, and the
 * family's own drawing is used instead.
 */
var MOCKY_VISUAL_MOTIF_FLOOR = 6, MOCKY_VISUAL_SCENE_FLOOR = 20;
function mockyVisualArtGroups(svg) {
  var out = {}, head = /<g id="m(\\d+)"[^>]*>/g, m;
  while ((m = head.exec(svg))) {
    var depth = 1, start = head.lastIndex, tag = /<(\\/?)g\\b[^>]*?(\\/?)>/g, t;
    tag.lastIndex = start;
    while ((t = tag.exec(svg))) {
      if (t[2]) continue;
      depth += t[1] ? -1 : 1;
      if (!depth) { out[m[1]] = svg.slice(start, t.index); break; }
    }
  }
  return out;
}
function mockyVisualShapeCount(svg) {
  var m = String(svg || '').match(/<(path|circle|ellipse|rect|line|polyline|polygon)\\b/g);
  return m ? m.length : 0;
}
var mockyVisualSeq = 0;
/** The decor's allow-list: lib/visuals/decor.ts, this very function (G5). */
var mockyVisualDecorClean = (${cleanVisualDecor.toString()});

// ---- colour ----------------------------------------------------------------
function mockyVisualRgb(hex) {
  if (typeof hex !== 'string') return null;
  var h = hex.trim().replace('#', '');
  if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
  if (h.length !== 6) return null;
  var n = parseInt(h, 16);
  if (isNaN(n)) return null;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mockyVisualHex(rgb) {
  return '#' + rgb.map(function (v) { var s = Math.max(0, Math.min(255, Math.round(v))).toString(16); return s.length < 2 ? '0' + s : s; }).join('');
}
function mockyVisualLum(hex) {
  var c = mockyVisualRgb(hex) || [0, 0, 0];
  var l = c.map(function (v) { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
}
function mockyVisualContrast(a, b) {
  var x = mockyVisualLum(a), y = mockyVisualLum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
/** a mixed towards b by t (0 = a, 1 = b). */
function mockyVisualMix(a, b, t) {
  var x = mockyVisualRgb(a) || [0, 0, 0], y = mockyVisualRgb(b) || [255, 255, 255];
  return mockyVisualHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}
/** The first of the page's own colours that reads on bg, else the better of black and white. */
function mockyVisualInkOn(bg, prefs, floor) {
  var f = floor || 4.5;
  for (var i = 0; i < prefs.length; i++) if (mockyVisualRgb(prefs[i]) && mockyVisualContrast(prefs[i], bg) >= f) return prefs[i];
  return mockyVisualContrast('#000000', bg) >= mockyVisualContrast('#ffffff', bg) ? '#000000' : '#ffffff';
}
/** A palette colour used as INK on bg: pulled towards the ink until it clears the floor. */
function mockyVisualMark(color, bg, ink, floor) {
  for (var t = 0; t <= 1.0001; t += 0.1) {
    var c = mockyVisualMix(color, ink, t);
    if (mockyVisualContrast(c, bg) >= floor) return c;
  }
  return mockyVisualInkOn(bg, [ink], floor);
}

// ---- type ------------------------------------------------------------------
// An estimate with no browser, calibrated on the mean advances of a grotesque:
// what matters is that it never UNDER-estimates a line, so a box it says fits
// does fit. A word longer than the line is not wrapped but refused (Infinity):
// a word cut in half reads as broken software, so the size comes down instead.
function mockyVisualEm(ch) {
  if (ch === ' ') return 0.28;
  if ('iljtfr.,;:!|()[]'.indexOf(ch) >= 0 || ch === "'" || ch === '\\u2019') return 0.34;
  if ('mwMW@%'.indexOf(ch) >= 0) return 0.9;
  if (ch >= 'A' && ch <= 'Z') return 0.7;
  if (ch >= '0' && ch <= '9') return 0.6;
  return 0.56;
}
function mockyVisualTextW(s, size) {
  var w = 0;
  for (var i = 0; i < s.length; i++) w += mockyVisualEm(s.charAt(i));
  return w * size;
}
function mockyVisualLines(text, size, width, weight) {
  if (!text) return 0;
  if (!(width > 0)) return Infinity;
  var k = weight || 1;
  var paras = String(text).split('\\n');
  var total = 0;
  var space = mockyVisualTextW(' ', size) * k;
  for (var p = 0; p < paras.length; p++) {
    var words = paras[p].split(' ').filter(function (x) { return x; });
    var lines = 1, line = 0;
    for (var i = 0; i < words.length; i++) {
      var ww = mockyVisualTextW(words[i], size) * k;
      if (ww > width) return Infinity;
      if (line === 0) line = ww;
      else if (line + space + ww <= width) line += space + ww;
      else { lines++; line = ww; }
    }
    total += lines;
  }
  return total;
}
function mockyVisualNum(v, unit) {
  if (typeof v !== 'number' || !isFinite(v)) return '';
  var lang;
  // The page's language, else the reader's: a preview document often declares none.
  try { lang = (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) || (typeof navigator !== 'undefined' && navigator.language) || undefined; } catch (e) { lang = undefined; }
  var s;
  try { s = v.toLocaleString(lang, { maximumFractionDigits: 2 }); } catch (e) { s = String(v); }
  if (!unit) return s;
  if (unit === '%') return s + (lang && lang.indexOf('fr') === 0 ? '\\u202f%' : '%');
  return s + '\\u00a0' + unit;
}

/** Height a stack of runs needs in a node, or Infinity when a word cannot fit. */
function mockyVisualStackH(n, s, showDetail) {
  // A vertical run (a matrix's y axis) is laid along the box's height.
  var w = (n.vertical ? n.h : n.w) - 2 * n.pad;
  var t = n.t, h = 0, parts = 0, lines;
  // The same test as the renderer's: an icon on the label's line takes width, not height.
  var side = !!(t.icon && t.label && !t.value && n.iconSide);
  if (t.icon && !side) { h += s.L * 1.65; parts++; }
  if (t.value) { lines = mockyVisualLines(t.value, s.V, w, 1.08); if (!isFinite(lines)) return Infinity; h += lines * s.V * 1.08; parts++; }
  if (t.label) { lines = mockyVisualLines(t.label, s.L, side ? w - s.L * 1.75 : w, 1.07); if (!isFinite(lines)) return Infinity; h += Math.max(lines * s.L * 1.2, side ? s.L * 1.35 : 0); parts++; }
  if (showDetail && t.detail) { lines = mockyVisualLines(t.detail, s.D, w, 1); if (!isFinite(lines)) return Infinity; h += lines * s.D * 1.35; parts++; }
  // A note that found no room outside its box is written in it, after the detail.
  if (showDetail && t.note) { lines = mockyVisualLines(t.note, s.D, w, 1); if (!isFinite(lines)) return Infinity; h += lines * s.D * 1.35; parts++; }
  if (showDetail && t.list) {
    for (var i = 0; i < t.list.length; i++) {
      lines = mockyVisualLines(t.list[i], s.D, w - s.D, 1);
      if (!isFinite(lines)) return Infinity;
      h += lines * s.D * 1.35 + (i ? s.D * 0.25 : 0);
    }
    if (t.list.length) parts++;
  }
  return h + Math.max(0, parts - 1) * s.L * 0.35 + 2 * n.padY;
}

/**
 * One size for a whole role: the largest label size at which every node of the
 * group fits, the detail always smaller. Details are given up before labels go
 * under the floor, and what still does not fit is drawn at the floor.
 */
function mockyVisualFitGroup(nodes, maxL, minL, valueScale, floorD) {
  var minD = floorD ? Math.max(9, floorD) : Math.max(9, minL * 0.82);
  function sizes(L) { return { L: L, D: Math.max(minD, Math.min(L * 0.78, L - 2)), V: L * valueScale }; }
  function fits(s, showDetail) {
    for (var i = 0; i < nodes.length; i++) if (mockyVisualStackH(nodes[i], s, showDetail) > (nodes[i].vertical ? nodes[i].w : nodes[i].h) + 0.5) return false;
    return true;
  }
  var hasDetail = nodes.some(function (n) { return n.t.detail || n.t.note || (n.t.list && n.t.list.length); });
  var floorWithDetail = hasDetail ? Math.max(minL, maxL * 0.45) : minL;
  for (var L = maxL; L >= floorWithDetail - 0.01; L *= 0.94) if (fits(sizes(L), true)) return { s: sizes(L), detail: true, fits: true };
  if (hasDetail) for (L = maxL; L >= minL - 0.01; L *= 0.94) if (fits(sizes(L), false)) return { s: sizes(L), detail: false, fits: true };
  return { s: sizes(minL), detail: false, fits: false };
}

// ---- geometry --------------------------------------------------------------
function mockyVisualOverlap(a, b, m) {
  return a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
}
function mockyVisualInside(p, r, m) {
  return p[0] > r.x - m && p[0] < r.x + r.w + m && p[1] > r.y - m && p[1] < r.y + r.h + m;
}
/**
 * A connector as points, trimmed to the longest run outside every box it would
 * cross: a line drawn from centre to centre and then hidden under the cards is
 * a line that shows through a translucent one.
 */
function mockyVisualTrim(points, rects, m) {
  var best = [], run = [];
  for (var i = 0; i < points.length; i++) {
    var out = true;
    for (var j = 0; j < rects.length; j++) if (mockyVisualInside(points[i], rects[j], m)) { out = false; break; }
    if (out) run.push(points[i]);
    else { if (run.length > best.length) best = run; run = []; }
  }
  if (run.length > best.length) best = run;
  return best;
}
function mockyVisualPath(points) {
  return points.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
}
function mockyVisualSegment(a, b, steps) {
  var out = [];
  for (var i = 0; i <= steps; i++) out.push([a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps]);
  return out;
}

/** Cards on an ellipse, shrunk until no two touch and none touches \`avoid\`. */
function mockyVisualRing(n, box, cw0, ch0, u, avoid, start) {
  var cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  if (!(n > 0)) return { rects: [], rx: 0, ry: 0, cx: cx, cy: cy };
  var s = 1, rects = [];
  for (var tries = 0; tries < 24; tries++) {
    var cw = cw0 * s, ch = ch0 * s;
    var rx = box.w / 2 - cw / 2, ry = box.h / 2 - ch / 2;
    rects = [];
    for (var i = 0; i < n; i++) {
      var a = (start == null ? -Math.PI / 2 : start) + 2 * Math.PI * i / n;
      rects.push({ x: cx + rx * Math.cos(a) - cw / 2, y: cy + ry * Math.sin(a) - ch / 2, w: cw, h: ch, a: a });
    }
    var clear = true;
    for (i = 0; i < n && clear; i++) {
      for (var j = i + 1; j < n; j++) if (mockyVisualOverlap(rects[i], rects[j], u * 0.6)) { clear = false; break; }
      if (clear && avoid && mockyVisualOverlap(rects[i], avoid, u * 0.8)) clear = false;
    }
    if (clear) break;
    s *= 0.92;
  }
  return { rects: rects, rx: box.w / 2 - rects[0].w / 2, ry: box.h / 2 - rects[0].h / 2, cx: cx, cy: cy };
}

function mockyVisualClean(doc) {
  var d = doc && typeof doc === 'object' ? doc : {};
  var str = function (v) { return typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : ''; };
  var num = function (v) { return typeof v === 'number' && isFinite(v) ? v : null; };
  var items = (Array.isArray(d.items) ? d.items : []).filter(function (it) { return it && typeof it === 'object' && str(it.label); }).map(function (it) {
    return {
      label: str(it.label),
      detail: str(it.detail),
      icon: typeof it.icon === 'string' ? it.icon : '',
      value: typeof it.value === 'number' && isFinite(it.value) ? it.value : null,
      unit: str(it.unit),
      x: num(it.x), y: num(it.y), start: num(it.start), end: num(it.end), total: num(it.total), from: num(it.from),
      emphasis: !!it.emphasis,
      note: str(it.note).slice(0, 140),
      children: (Array.isArray(it.children) ? it.children : []).map(function (c) {
        return typeof c === 'string' ? c.trim() : c && typeof c === 'object' ? [str(c.label), str(c.detail)].filter(Boolean).join(' — ') : '';
      }).filter(Boolean),
    };
  });
  return {
    title: str(d.title), subtitle: str(d.subtitle), source: str(d.source),
    reference: d.reference && typeof d.reference === 'object' && num(d.reference.value) != null ? { value: num(d.reference.value), label: str(d.reference.label).slice(0, 40) } : null,
    axes: d.axes && typeof d.axes === 'object' ? { x: str(d.axes.x), y: str(d.axes.y) } : { x: '', y: '' },
    criteria: (Array.isArray(d.criteria) ? d.criteria : []).map(str).slice(0, 10),
    quadrants: (Array.isArray(d.quadrants) ? d.quadrants : []).map(str).slice(0, 4),
    relations: (Array.isArray(d.relations) ? d.relations : []).filter(function (r) {
      return r && typeof r.from === 'number' && typeof r.to === 'number' && r.from !== r.to && r.from >= 0 && r.to >= 0 && r.from < items.length && r.to < items.length;
    }).map(function (r) { return { from: Math.round(r.from), to: Math.round(r.to), label: str(r.label), value: num(r.value) }; }),
    items: items,
  };
}

/** A squarified treemap: rectangles whose areas follow the values, as square as can be. */
function mockyVisualSquarify(values, x, y, w, h) {
  var out = [], total = values.reduce(function (a, v) { return a + v; }, 0);
  if (!total || !values.length) return out;
  var scale = (w * h) / total;
  var areas = values.map(function (v) { return v * scale; });
  var rect = { x: x, y: y, w: w, h: h }, row = [], i = 0;
  function worst(r, side) {
    var s = 0, mx = 0, mn = Infinity;
    r.forEach(function (a) { s += a; mx = Math.max(mx, a); mn = Math.min(mn, a); });
    return Math.max(side * side * mx / (s * s), (s * s) / (side * side * mn));
  }
  function place(r) {
    var s = r.reduce(function (a, v) { return a + v; }, 0);
    if (rect.w >= rect.h) {
      var cw = s / rect.h, yy = rect.y;
      r.forEach(function (a) { var hh = a / cw; out.push({ x: rect.x, y: yy, w: cw, h: hh }); yy += hh; });
      rect = { x: rect.x + cw, y: rect.y, w: rect.w - cw, h: rect.h };
    } else {
      var ch = s / rect.w, xx = rect.x;
      r.forEach(function (a) { var ww = a / ch; out.push({ x: xx, y: rect.y, w: ww, h: ch }); xx += ww; });
      rect = { x: rect.x, y: rect.y + ch, w: rect.w, h: rect.h - ch };
    }
  }
  while (i < areas.length) {
    var side = Math.min(rect.w, rect.h);
    if (!row.length || worst(row.concat([areas[i]]), side) <= worst(row, side)) { row.push(areas[i]); i++; }
    else { place(row); row = []; }
  }
  if (row.length) place(row);
  return out;
}

/**
 * The whole visual as boxes and connectors in a W × H frame. Pure: no DOM, so
 * the suite runs it on documents a browser would take an afternoon to try.
 * Nodes: { kind, x, y, w, h, g (the type role it is sized with), t (its runs),
 * tone, shape, align }. Links: { points, arrow, label }.
 */
function mockyVisualLayout(family, rawDoc, W, H, opts) {
  var doc = mockyVisualClean(rawDoc);
  // The page's own type floor when the visual sits in a document (a flyer is
  // read at 14px, a post at 28): labels never under its line size, details
  // never under its small size — they are given up first instead.
  var fl = opts && opts.floor;
  var minLabel = Math.max(11, fl && fl.line ? fl.line : 0);
  var minDetail = Math.max(9, fl && fl.small ? fl.small : 0);
  var fam = MOCKY_VISUAL_FAMILIES.indexOf(family) >= 0 ? family : 'steps';
  var bounds = MOCKY_VISUAL_BOUNDS[fam];
  // The family's COMPOSITION (lib/visuals/families.ts, VISUAL_LAYOUTS): the
  // first is the drawing the family always had, so a visual that names none,
  // or one this family does not know, is drawn as before.
  var comps = MOCKY_VISUAL_LAYOUTS[fam] || [];
  var comp = opts && comps.indexOf(opts.layout) >= 0 ? opts.layout : comps[0] || '';
  var u = Math.max(6, Math.min(W, H) / 40);
  var nodes = [], links = [];
  // Some families are drawn as plates: a landscape, a sea, a track. The
  // layout says where (scene), the renderer paints it under all. \`atl\` is
  // the atlas rendering, the only one since 2026-11-30.
  var atl = true, scene = null;
  // A word cloud's five sizes, decided by its own layout (one role per size).
  var cloudSizes = null;
  var all = doc.items;
  var centerIdx = -1;
  for (var ci = 0; ci < all.length; ci++) if (all[ci].emphasis) { centerIdx = ci; break; }
  // A hub or a mind map has a centre: the item marked for it, else the title,
  // which then is not set a second time above the drawing.
  var items = all.slice(0, bounds.max);
  if (centerIdx >= items.length) centerIdx = -1;
  var titleIsCentre = ((fam === 'hub' || fam === 'mindmap' || fam === 'tree' || fam === 'fishbone') && centerIdx < 0) || (fam === 'wheel' && !!doc.title) || (fam === 'cycle' && !!doc.title) || (fam === 'ripple' && centerIdx < 0 && !!doc.title) || (fam === 'custom' && (comp === 'around' || comp === 'callouts') && !(opts && opts.subject) && !!doc.title);
  var n = items.length;

  // ---- header and footer ----
  var title = titleIsCentre ? '' : doc.title;
  var T = 0, tl = 0, S = 0, sl = 0, headerH = 0;
  if (title) {
    for (T = Math.max(minLabel, Math.min(u * 3, 64)); T > Math.max(16, minLabel); T *= 0.94) { tl = mockyVisualLines(title, T, W, 1.08); if (tl <= 2) break; }
    if (!(tl <= 2)) tl = Math.min(3, isFinite(tl) ? tl : 3);
    headerH += tl * T * 1.12;
  }
  if (doc.subtitle) {
    S = Math.max(12, minLabel, T ? Math.min(T * 0.6, Math.max(u * 1.35, T * 0.46)) : u * 1.35);
    for (; S > minLabel; S *= 0.94) { sl = mockyVisualLines(doc.subtitle, S, W * 0.9, 1); if (sl <= 2) break; }
    if (!(sl <= 3)) sl = 3;
    headerH += (title ? u * 0.5 : 0) + sl * S * 1.35;
  }
  if (headerH) headerH += u * 1.6;
  var F = Math.max(10, minDetail, u * 0.7);
  var footH = doc.source ? F * 1.5 + u * 0.6 : 0;
  var box = { x: 0, y: headerH, w: W, h: Math.max(H * 0.35, H - headerH - footH) };
  var bx = box.x, by = box.y, bw = box.w, bh = box.h;
  var pad = Math.max(6, u * 0.85);
  var wide = bw / Math.max(1, bh) >= 1.2;

  function runs(it, opts) {
    var o = opts || {};
    return {
      icon: o.icon && it.icon ? it.icon : '',
      value: o.value && it.value != null ? mockyVisualNum(it.value, it.unit) : '',
      label: it.label,
      detail: o.noDetail ? '' : it.detail,
      list: o.list ? it.children : null,
      kicker: !!o.kicker,
    };
  }
  function node(kind, x, y, w, h, g, t, tone, extra) {
    var nd = { kind: kind, x: x, y: y, w: Math.max(1, w), h: Math.max(1, h), g: g, t: t, tone: tone, shape: 'rect', align: 'center', pad: pad, padY: pad * 0.8 };
    for (var k in extra || {}) nd[k] = extra[k];
    // Words set beside a figure keep their icon on their own line (decided here,
    // once: an atlas may later turn a plain card into a plate).
    if (nd.plain && (nd.align === 'left' || nd.align === 'right')) nd.iconSide = true;
    nodes.push(nd);
    return nd;
  }
  function dot(x, y, d, i, it) {
    return node('dot', x, y, d, d, 'dot', { num: it.icon ? '' : String(i + 1), icon: it.icon }, i, { shape: 'circle', pad: 0, padY: 0 });
  }
  /*
   * The illustrated families of objects (2026-11-30): an object drawn for
   * each item — a bin, a stack of coins, a gear — standing on one base line,
   * its words under it. \`o.hOf(i)\` is the object's height as a share of the
   * room above the base, \`o.aspect\` its width over its height, \`o.extra\`
   * what the drawing needs to know (a kind, a count), \`o.icon\` where the
   * item's icon is set on the object.
   */
  function objectRow(o) {
    var slot = bw / n, base = by + bh * o.base, room = base - by - (o.top || u * 0.4);
    // \`uniform\`: every object scaled from ONE full size, the largest that fits
    // both the room and a slot — so a size that grows keeps growing to the last
    // (scaled by height alone, the last three blocks met the slot's width and
    // came out the same).
    var full = o.uniform ? Math.min(room, slot * (o.wFrac || 0.84) / (o.aspect || 1)) : 0;
    var placed = [];
    items.forEach(function (it, i) {
      var cx = bx + slot * (i + 0.5), hh = (o.uniform ? full : room) * (o.hOf ? o.hOf(i) : 1);
      var asp = o.aspectOf ? o.aspectOf(i) : (o.aspect || 1);
      var ww = o.uniform ? hh * (o.aspect || 1) : Math.min(slot * (o.wFrac || 0.84), hh * asp);
      if (o.keepAspect && !o.uniform) hh = Math.min(hh, ww / asp);
      var mx = Math.max(bx, Math.min(bx + bw - ww, cx - ww / 2));
      var m = node('motif', mx, base - hh, ww, hh, 'none', {}, i, Object.assign({ item: i }, o.extra ? o.extra(i, it, ww, hh) : {}));
      placed.push(m);
      if (o.icon && it.icon) { var ic = o.icon(m); node('icon', ic[0] - ic[2] / 2, ic[1] - ic[2] / 2, ic[2], ic[2], 'none', { icon: it.icon, on: true }, i, {}); }
      var ly = base + u * (o.gap || 1.5);
      node('card', bx + slot * i + u * 0.2, ly, slot - u * 0.4, by + bh - ly, 'card', runs(it, { icon: !!o.cardIcon }), i, { plain: true, valign: 'start' });
    });
    return { slot: slot, base: base, placed: placed };
  }
  /*
   * The illustrated families that are built upwards — a stack of books, a
   * house, a rocket: the first item at the BOTTOM, a column of drawn pieces
   * at the left, each piece's words to its right, led to it by a line.
   */
  function objectStack(o) {
    var colW = bw * (o.col || 0.34), colX = bx + bw * (o.colX || 0.06), top = by + bh * (o.top || 0.04), bot = by + bh * (o.bot || 0.97);
    var ws = items.map(function (it, i) { return o.hOf ? o.hOf(i) : 1; }), sum = ws.reduce(function (a, v) { return a + v; }, 0);
    var y = bot, tx = colX + colW + u * 3.2, pieces = [];
    items.forEach(function (it, i) {
      var hh = (bot - top) * ws[i] / sum, pw = colW * (o.wOf ? o.wOf(i) : 1), px = colX + (colW - pw) / 2 + (o.dx ? o.dx(i) * colW : 0);
      y -= hh;
      var m = node('motif', px, y, pw, hh, 'none', {}, i, Object.assign({ item: i }, o.extra ? o.extra(i, it, pw, hh) : {}));
      pieces.push(m);
      // The words take the piece's own height, so two pieces' words never meet.
      var my = y + hh * (o.anchor ? o.anchor(i) : 0.5);
      node('card', tx, y + hh * 0.04, bx + bw - tx, hh * 0.92, 'card', runs(it, { icon: true }), i, { plain: true, align: 'left' });
      links.push({ points: [[px + pw + u * 0.4, my], [tx - u * 0.6, my]], arrow: false, dotted: true, tone: i });
    });
    return { pieces: pieces, colX: colX, colW: colW, top: top, bot: bot };
  }
  /*
   * Which object a family draws for an item, read off the item's icon (a
   * bicycle for \`bicycle\`, a bus for \`bus\`): \`table\` pairs a kind with the
   * words its icon may contain, \`order\` is the turn taken when none matches.
   */
  function kindFromIcon(it, i, table, order) {
    var name = String(it.icon || '').toLowerCase();
    for (var t = 0; name && t < table.length; t++) {
      for (var w2 = 0; w2 < table[t][1].length; w2++) if (name.indexOf(table[t][1][w2]) >= 0) return table[t][0];
    }
    return order[i % order.length];
  }

  if (atl && fam === 'iceberg') {
    // An atlas plate of a berg: faceted ice cut by the waterline, the sea in
    // bands, and every item a caption in the margin, its leader starting from
    // a dot at its own depth in the ice.
    var aiW = bw * (wide ? 0.4 : 0.46), aiWater = by + bh * 0.3, aiTip = Math.max(u * 2, aiWater - by - u * 0.4), aiDeep = by + bh - aiWater;
    scene = { kind: 'iceberg', x: bx, w: aiW, water: aiWater, top: aiWater - aiTip, bottom: by + bh, bx: bx, bw: bw };
    var aiTx = bx + aiW + u * 3.6, aiTw = bx + bw - aiTx;
    var aiAh = aiWater - by - u * 0.9;
    node('card', aiTx, by, aiTw, aiAh, 'card', runs(items[0], {}), 0, { align: 'left', valign: 'end', plain: true });
    var aiPt0 = [bx + aiW * 0.6, aiWater - aiTip * 0.42], aiTy0 = by + aiAh - u * 1.4;
    links.push({ points: [aiPt0, [bx + aiW + u * 1.2, aiPt0[1]], [aiTx - u * 1.5, aiTy0], [aiTx - u * 0.4, aiTy0]], arrow: false, over: true, dotStart: true });
    var aiHn = n - 1, aiHg = u * 0.6, aiHt = aiWater + u * 1.1, aiHh = (by + bh - aiHt - aiHg * Math.max(0, aiHn - 1)) / Math.max(1, aiHn);
    // The right edge of the submerged mass at a depth t (0 the waterline, 1 its foot).
    var aiEdge = function (t) { return t < 0.41 ? 1 - 0.11 * t / 0.41 : t < 0.82 ? 0.89 - 0.242 * (t - 0.41) / 0.41 : 0.648 - 0.177 * (t - 0.82) / 0.18; };
    for (var ah = 1; ah < n; ah++) {
      var aiY = aiHt + (ah - 1) * (aiHh + aiHg), aiCy = aiY + aiHh / 2;
      node('card', aiTx, aiY, aiTw, aiHh, 'card', runs(items[ah], {}), ah, { align: 'left', plain: true, under: 'water' });
      var aiT = Math.max(0.1, Math.min(0.85, (aiCy - aiWater) / aiDeep));
      var aiP = [bx + aiW * (aiEdge(aiT) - 0.16), aiWater + aiT * aiDeep];
      links.push({ points: [aiP, [bx + aiW + u * 1.2, aiP[1]], [aiTx - u * 1.5, aiCy], [aiTx - u * 0.4, aiCy]], arrow: false, over: true, dotStart: true });
    }
  } else if (atl && (fam === 'onion' || fam === 'target')) {
    // Rings of one ink deepening to the core, and the captions beside them,
    // the core first: each leader leaves a dot on its own ring at the
    // caption's height when the ring reaches it, so they never cross.
    var aoD = Math.min(bh, bw * 0.46), aocx = bx + aoD / 2, aocy = by + bh / 2;
    for (var aor = n - 1; aor >= 0; aor--) {
      var aorr = aoD / 2 * (aor + 1) / n;
      node('disc', aocx - aorr, aocy - aorr, aorr * 2, aorr * 2, 'none', {}, aor, { shape: 'circle', ramp: true, rampTone: fam === 'target' ? 1 : 0 });
    }
    var aox = bx + aoD + u * 4.4, aow = bx + bw - aox, aog = u * 0.6;
    var aorow = Math.min(u * 5.6, (bh - aog * (n - 1)) / n), aotop = by + (bh - (aorow * n + aog * (n - 1))) / 2;
    for (var ao = 0; ao < n; ao++) {
      var aty = aotop + ao * (aorow + aog), acy = aty + aorow / 2;
      node('card', aox, aty, aow, aorow, 'card', runs(items[ao], {}), ao, { align: 'left', plain: true });
      var aoMid = aoD / 2 * (ao + (ao === 0 ? 0.55 : 0.5)) / n;
      var aody = Math.max(-aoMid * 0.9, Math.min(aoMid * 0.9, acy - aocy));
      var aoP = [aocx + Math.sqrt(Math.max(0, aoMid * aoMid - aody * aody)), aocy + aody];
      links.push({ points: [aoP, [aocx + aoD / 2 + u * 1.2, aoP[1]], [aox - u * 1.6, acy], [aox - u * 0.4, acy]], arrow: false, over: true, dotStart: true });
    }
  } else if (atl && fam === 'hub') {
    // A constellation: the centre a deep disc in a halo, two dotted orbits,
    // the parts as pills in the corners, each joined by a curve that ends on
    // a dot at its pill.
    var ahC = centerIdx >= 0 ? items[centerIdx] : null;
    var ahA = ahC ? items.filter(function (it, i) { return i !== centerIdx; }) : items;
    var ahN = ahA.length, ahD = Math.min(bw, bh) * 0.34, ahcx = bx + bw / 2, ahcy = by + bh / 2;
    var ahRect = { x: ahcx - ahD / 2, y: ahcy - ahD / 2, w: ahD, h: ahD };
    scene = { kind: 'orbit', cx: ahcx, cy: ahcy, r: ahD / 2 };
    node('centre', ahRect.x, ahRect.y, ahD, ahD, 'centre', ahC ? runs(ahC, { icon: true, noDetail: true }) : { label: doc.title }, centerIdx >= 0 ? centerIdx : 0, { shape: 'circle', solid: true });
    var ahCw = Math.min(bw * 0.3, bw / (ahN <= 4 ? 2.5 : 3.3)), ahCh = Math.min(bh * 0.22, bh / (ahN <= 4 ? 3.6 : 4.4));
    // Four parts take the four corners, as a constellation is drawn; any other
    // count goes round, an even one with a flat top.
    var ahRing = ahN === 4 ? { rects: [[0, 0], [1, 0], [1, 1], [0, 1]].map(function (q) { return { x: bx + q[0] * (bw - ahCw), y: by + bh * 0.08 + q[1] * (bh * 0.84 - ahCh), w: ahCw, h: ahCh }; }) } : mockyVisualRing(ahN, box, ahCw, ahCh, u, ahRect, -Math.PI / 2 - (ahN % 2 === 0 ? Math.PI / ahN : 0));
    for (var ahk = 0; ahk < ahN; ahk++) {
      var ahr = ahRing.rects[ahk], ahx = ahr.x + ahr.w / 2, ahy = ahr.y + ahr.h / 2;
      node('card', ahr.x, ahr.y, ahr.w, ahr.h, 'card', runs(ahA[ahk], { icon: true }), ahk + (ahC ? 1 : 0), { shape: 'pill' });
      var ahAng = Math.atan2(ahy - ahcy, ahx - ahcx), ahP0 = [ahcx + Math.cos(ahAng) * ahD / 2, ahcy + Math.sin(ahAng) * ahD / 2];
      var ahSide = Math.abs(ahx - ahcx) > ahr.w * 0.35;
      var ahP3 = ahSide ? [ahx < ahcx ? ahr.x + ahr.w : ahr.x, ahy] : [ahx, ahy < ahcy ? ahr.y + ahr.h : ahr.y];
      var ahDx = ahP3[0] - ahP0[0], ahDy = ahP3[1] - ahP0[1];
      var ahC1 = ahSide ? [ahP0[0] + ahDx * 0.27, ahP0[1] + ahDy * 0.5] : [ahP0[0] + ahDx * 0.5, ahP0[1] + ahDy * 0.27];
      var ahC2 = ahSide ? [ahP0[0] + ahDx * 0.48, ahP3[1]] : [ahP3[0], ahP0[1] + ahDy * 0.48];
      var ahCurve = [];
      for (var ahq = 0; ahq <= 24; ahq++) {
        var aht = ahq / 24, ahm = 1 - aht;
        ahCurve.push([ahm * ahm * ahm * ahP0[0] + 3 * ahm * ahm * aht * ahC1[0] + 3 * ahm * aht * aht * ahC2[0] + aht * aht * aht * ahP3[0], ahm * ahm * ahm * ahP0[1] + 3 * ahm * ahm * aht * ahC1[1] + 3 * ahm * aht * aht * ahC2[1] + aht * aht * aht * ahP3[1]]);
      }
      links.push({ points: ahCurve, arrow: false, thick: true, tone: 0, dotEnd: true });
    }
  } else if (atl && fam === 'cycle') {
    // A loop on a worn track: the stations on an ellipse, accent arcs with
    // their heads between them, the title in a pale disc at the middle.
    var acD = Math.min(bw, bh) * 0.32, acRect = { x: bx + bw / 2 - acD / 2, y: by + bh / 2 - acD / 2, w: acD, h: acD };
    var acCw = Math.min(bw * 0.3, bw / (n <= 4 ? 2.6 : 3.3)), acCh = Math.min(bh * 0.24, bh / (n <= 4 ? 3.2 : 4));
    // The "circles" composition: every station a disc on the track.
    var acCirc = comp === 'circles';
    if (acCirc) { acCw = acCh = Math.min(acCw, acCh * 1.25); }
    var acRing = mockyVisualRing(n, box, acCw, acCh, u, acRect, -Math.PI / 2);
    scene = { kind: 'track', cx: acRing.cx, cy: acRing.cy, rx: acRing.rx, ry: acRing.ry };
    if (doc.title) node('centre', acRect.x, acRect.y, acD, acD, 'centre', { label: doc.title }, 0, { shape: 'circle', pale: true });
    for (var ack = 0; ack < n; ack++) {
      var acr = acRing.rects[ack];
      node('card', acr.x, acr.y, acr.w, acr.h, 'card', runs(items[ack], { icon: true }), ack, acCirc ? { shape: 'circle', pad: acr.w * 0.16, padY: acr.h * 0.16 } : null);
    }
    for (var ace = 0; ace < n; ace++) {
      var aca0 = acRing.rects[ace].a, aca1 = acRing.rects[(ace + 1) % n].a + (ace + 1 === n ? 2 * Math.PI : 0), acArc = [];
      for (var acs = 0; acs <= 48; acs++) { var acAa = aca0 + (aca1 - aca0) * acs / 48; acArc.push([acRing.cx + acRing.rx * Math.cos(acAa), acRing.cy + acRing.ry * Math.sin(acAa)]); }
      var acT = mockyVisualTrim(acArc, acRing.rects, u * 0.7);
      if (acT.length > 1) links.push({ points: acT, arrow: true, accent: true, thick: true });
    }
  } else if (atl && fam === 'converging') {
    // Sources that flow together: one curve per source in its own ink, all
    // meeting at a ringed junction, and one accent arrow on to the result.
    var acvK = centerIdx >= 0 ? centerIdx : n - 1;
    var acvO = items.filter(function (it, i) { return i !== acvK; }), acvN = acvO.length;
    var acvColW = bw * 0.34, acvKeyW = bw * 0.3, acvKeyH = Math.min(bh * 0.5, u * 10);
    var acvG = u * 0.9, acvRh = Math.min(u * 6.2, (bh - acvG * (acvN - 1)) / Math.max(1, acvN)), acvTop = by + (bh - (acvN * acvRh + (acvN - 1) * acvG)) / 2;
    var acvKx = bx + bw - acvKeyW, acvKy = by + bh / 2 - acvKeyH / 2, acvJd = Math.max(u * 1.3, Math.min(u * 1.8, bw * 0.03));
    var acvJ = [acvKx - u * 3.8, by + bh / 2];
    scene = { kind: 'contours', x: bx, y: by, w: bw, h: bh };
    node('centre', acvKx, acvKy, acvKeyW, acvKeyH, 'centre', runs(items[acvK], { icon: true }), acvK, { solid: true });
    for (var acv = 0; acv < acvN; acv++) {
      var acvY = acvTop + acv * (acvRh + acvG), acvI = items.indexOf(acvO[acv]);
      node('card', bx, acvY, acvColW, acvRh, 'card', runs(acvO[acv], { icon: true }), acvI);
      var cp0 = [bx + acvColW, acvY + acvRh / 2], cp3 = [acvJ[0] - acvJd / 2, acvJ[1]], cdx = cp3[0] - cp0[0], ccurve = [];
      for (var cq = 0; cq <= 24; cq++) {
        var ct = cq / 24, cm = 1 - ct, c1 = [cp0[0] + cdx * 0.55, cp0[1]], c2 = [cp0[0] + cdx * 0.36, cp3[1]];
        ccurve.push([cm * cm * cm * cp0[0] + 3 * cm * cm * ct * c1[0] + 3 * cm * ct * ct * c2[0] + ct * ct * ct * cp3[0], cm * cm * cm * cp0[1] + 3 * cm * cm * ct * c1[1] + 3 * cm * ct * ct * c2[1] + ct * ct * ct * cp3[1]]);
      }
      links.push({ points: ccurve, arrow: false, thick: true, tone: acvI });
    }
    node('dot', acvJ[0] - acvJd / 2, acvJ[1] - acvJd / 2, acvJd, acvJd, 'dot', { num: '' }, acvK, { shape: 'circle', pad: 0, padY: 0 });
    links.push({ points: [[acvJ[0] + acvJd / 2 + u * 0.2, acvJ[1]], [acvKx - u * 0.35, acvJ[1]]], arrow: true, accent: true, thick: true });
  } else if (atl && fam === 'mountain' && comp !== 'range') {
    // The climb as a plate: a peak lit from the left with its snow and its
    // rock, a paler range behind, foothills with their trees, and a trail of
    // numbered markers up to the summit; the captions in both margins, each
    // with a leader to its marker.
    var amW = bw * (wide ? 0.46 : 0.52), amX = bx + (bw - amW) / 2, amPx = amX + amW * 0.55, amPy = by + u * 1.2, amB = by + bh;
    var amPts = [[amX, amB], [amX + amW * 0.18, amB - bh * 0.36], [amX + amW * 0.3, amB - bh * 0.3], [amPx, amPy], [amX + amW * 0.7, amB - bh * 0.56], [amX + amW * 0.82, amB - bh * 0.46], [amX + amW, amB]];
    scene = { kind: 'peak', pts: amPts, x: amX, w: amW, peak: [amPx, amPy], base: amB, bx: bx, bw: bw, by: by, bh: bh };
    var amD = Math.min(u * 2.4, bh / (n * 2.2));
    var amSt = items.map(function (it, k) {
      var t = n > 1 ? k / (n - 1) : 1;
      return [amPx + (k === n - 1 ? 0 : (k % 2 ? 1 : -1) * (1 - t) * amW * 0.24), amB - u * 1.6 - t * (amB - u * 1.6 - amPy - amD * 0.6)];
    });
    links.push({ points: amSt, arrow: false, trail: true });
    var amColW = (bw - amW) / 2 - u * 1.6, amCh = Math.min(u * 6, bh / Math.ceil(n / 2) - u * 0.8);
    var amSides = [[], []];
    amSt.forEach(function (p, k) { amSides[p[0] < amPx || (k === n - 1 && k % 2 === 0) ? 0 : 1].push(k); });
    amSides.forEach(function (list, side) {
      var ys = list.map(function (k) { return amSt[k][1] - amCh / 2; });
      for (var a = 1; a < ys.length; a++) if (ys[a] > ys[a - 1] - amCh - u * 0.6) ys[a] = ys[a - 1] - amCh - u * 0.6;
      for (var b = ys.length - 1; b >= 0; b--) { if (ys[b] < by) ys[b] = by; if (b < ys.length - 1 && ys[b] < ys[b + 1] + amCh + u * 0.6) ys[b] = ys[b + 1] + amCh + u * 0.6; }
      list.forEach(function (k, j) {
        var cy = Math.min(by + bh - amCh, ys[j]), cx = side === 0 ? bx : amX + amW + u * 1.6, ty = cy + amCh / 2;
        node('card', cx, cy, amColW, amCh, 'card', runs(items[k], { icon: true }), k, { align: side === 0 ? 'right' : 'left', plain: true });
        var ex = side === 0 ? cx + amColW + u * 0.3 : cx - u * 0.3, sx = amSt[k][0] + (side === 0 ? -amD / 2 : amD / 2);
        links.push({ points: [[ex, ty], [ex + (side === 0 ? u * 1.2 : -u * 1.2), ty], [sx, amSt[k][1]]], arrow: false, faint: true });
      });
    });
    amSt.forEach(function (p, k) { node('dot', p[0] - amD / 2, p[1] - amD / 2, amD, amD, 'dot', { num: String(k + 1) }, k, { shape: 'circle', pad: 0, padY: 0 }); });
  } else if (fam === 'steps' && comp === 'circles') {
    // Each step a disc with its label in it, its sentence under it: on a wide
    // frame one row, elsewhere rows of two or three.
    var colsO = wide ? n : n <= 3 ? n : 2, rowsO = Math.ceil(n / colsO), gO = u * 1.6;
    var cellW = (bw - gO * (colsO - 1)) / colsO, cellH = (bh - gO * (rowsO - 1)) / rowsO;
    var dO = Math.min(cellW * 0.86, cellH * 0.58);
    for (var o = 0; o < n; o++) {
      var rO = Math.floor(o / colsO), inRowO = Math.min(colsO, n - rO * colsO), offO = (bw - (inRowO * cellW + (inRowO - 1) * gO)) / 2;
      var xO = bx + offO + (o % colsO) * (cellW + gO), yO = by + rO * (cellH + gO);
      node('card', xO + (cellW - dO) / 2, yO, dO, dO, 'card', runs(items[o], { icon: true, noDetail: true }), o, { shape: 'circle', pad: dO * 0.16, padY: dO * 0.16 });
      if (items[o].detail) node('card', xO, yO + dO + u * 0.6, cellW, Math.max(u * 2, cellH - dO - u * 0.6), 'cdetail', { detail: items[o].detail }, o, { plain: true, valign: 'start', pad: 0, padY: 0 });
      if (o < n - 1 && Math.floor((o + 1) / colsO) === rO) {
        var nx = bx + offO + ((o + 1) % colsO) * (cellW + gO) + (cellW - dO) / 2;
        links.push({ points: [[xO + (cellW + dO) / 2 + u * 0.4, yO + dO / 2], [nx - u * 0.4, yO + dO / 2]], arrow: true });
      }
    }
  } else if (fam === 'steps' && comp === 'staggered' && wide) {
    // Along a line, one card above it, the next below: a process read as a path.
    var axY = by + bh / 2, slotS2 = bw / Math.max(1, n), gS2 = u * 0.8, dS2 = Math.min(slotS2 * 0.3, u * 3.4);
    links.push({ points: [[bx, axY], [bx + bw, axY]], arrow: true });
    for (var q2 = 0; q2 < n; q2++) {
      var cxS = bx + slotS2 * (q2 + 0.5), upS = q2 % 2 === 0;
      var cwS2 = Math.min(slotS2 * 1.7, bw * 0.4) - gS2, xS = Math.max(bx, Math.min(bx + bw - cwS2, cxS - cwS2 / 2));
      var hS = bh / 2 - dS2 / 2 - u * 0.9;
      dot(cxS - dS2 / 2, axY - dS2 / 2, dS2, q2, items[q2]);
      node('card', xS, upS ? by : axY + dS2 / 2 + u * 0.9, cwS2, hS, 'card', runs(items[q2]), q2, { valign: upS ? 'end' : 'start' });
    }
  } else if (fam === 'steps' || (fam === 'timeline' && (!wide || comp === 'vertical'))) {
    // Side by side only while a column can hold a label and its sentence: six
    // steps on a square post came back as six slivers with their details gone.
    var rowOfSteps = wide && comp !== 'column' && comp !== 'vertical' && (bw - u * 1.6 * (n - 1)) / Math.max(1, n) >= u * 9;
    if (rowOfSteps) {
      var g = u * 1.6, cw = (bw - g * (n - 1)) / Math.max(1, n);
      var d = Math.min(cw * 0.42, bh * 0.2, u * 4.4);
      for (var i = 0; i < n; i++) {
        var x = bx + i * (cw + g);
        dot(x + cw / 2 - d / 2, by, d, i, items[i]);
        node('card', x, by + d + u, cw, bh - d - u, 'card', runs(items[i], { kicker: fam === 'timeline' }), i);
        if (i < n - 1) links.push({ points: [[x + cw / 2 + d / 2 + u * 0.5, by + d / 2], [x + cw + g + cw / 2 - d / 2 - u * 0.5, by + d / 2]], arrow: true });
      }
    } else {
      var g2 = u * 1.1, rh = (bh - g2 * (n - 1)) / Math.max(1, n);
      var d2 = Math.min(rh * 0.78, bw * 0.14, u * 4.4);
      for (var r = 0; r < n; r++) {
        var y = by + r * (rh + g2);
        dot(bx, y + rh / 2 - d2 / 2, d2, r, items[r]);
        node('card', bx + d2 + u, y, bw - d2 - u, rh, 'card', runs(items[r], { kicker: fam === 'timeline' }), r, { align: 'left' });
        if (r < n - 1) links.push({ points: [[bx + d2 / 2, y + rh / 2 + d2 / 2 + u * 0.3], [bx + d2 / 2, y + rh + g2 + rh / 2 - d2 / 2 - u * 0.3]], arrow: fam === 'steps' });
      }
    }
  } else if (fam === 'timeline') {
    var axisY = by + bh / 2, slot = bw / Math.max(1, n);
    var dd = Math.min(slot * 0.28, u * 2.2);
    var tw = Math.min(slot * 1.5, bw * 0.42) - u * 0.4;
    links.push({ points: [[bx, axisY], [bx + bw, axisY]], arrow: true });
    for (var t = 0; t < n; t++) {
      var c = bx + slot * (t + 0.5);
      var tx = Math.max(bx, Math.min(bx + bw - tw, c - tw / 2));
      var up = t % 2 === 0;
      var ty = up ? by : axisY + dd / 2 + u;
      var th = up ? axisY - dd / 2 - u - by : by + bh - ty;
      node('dot', c - dd / 2, axisY - dd / 2, dd, dd, 'dot', { num: '' }, t, { shape: 'circle', pad: 0, padY: 0 });
      node('card', tx, ty, tw, th, 'card', runs(items[t], { kicker: true }), t, { align: 'left', valign: up ? 'end' : 'start', plain: true });
      links.push({ points: up ? [[c, axisY - dd / 2], [c, axisY - dd / 2 - u]] : [[c, axisY + dd / 2], [c, axisY + dd / 2 + u]], arrow: false });
    }
  } else if (fam === 'train') {
    // A train, the engine first and a car per item after it, on its rails;
    // each car's words under it, held up to it by an arrow, in two staggered
    // rows so a long word has the width of nearly two cars.
    var trSlot = bw / n, trGap = Math.max(u * 0.4, trSlot * 0.05);
    var trCarH = Math.min(trSlot * 0.52, bh * 0.27), trTop = by + bh * 0.1 + u, trRail = trTop + trCarH;
    var trKinds = ['tank', 'box', 'coach', 'hopper'];
    var trL0 = trRail + u * 3.6, trRows = n >= 4 ? 2 : 1, trBand = (by + bh - trL0) / trRows;
    items.forEach(function (it, i) {
      var x0 = bx + trSlot * i, cx = x0 + trSlot / 2;
      node('motif', x0 + trGap / 2, trTop, trSlot - trGap, trCarH, 'none', {}, i, { motif: i === 0 ? 'loco' : trKinds[(i - 1) % trKinds.length], item: i });
      var row = trRows > 1 ? i % 2 : 0, lw = Math.min(bw, trSlot * (trRows > 1 ? 1.6 : 0.96));
      var lx = Math.max(bx, Math.min(bx + bw - lw, cx - lw / 2)), ly = trL0 + row * trBand;
      node('card', lx, ly, lw, trBand - u * 0.4, 'card', runs(it, {}), i, { plain: true, valign: 'start' });
      links.push({ points: [[cx, ly - u * 0.3], [cx, trRail + u * 1.2]], arrow: true });
    });
    scene = { kind: 'rail', x: bx, y: by, w: bw, h: bh, top: trTop, rail: trRail, slot: trSlot };
  } else if (fam === 'ripple') {
    // A drop falling into still water: the subject over the drop, the parts on
    // either side, each led down to the rings by a dotted line — the highest
    // to the innermost, so no two leaders cross.
    var rpC = centerIdx >= 0 ? items[centerIdx] : null;
    var rpIdx = items.map(function (it, i) { return i; }).filter(function (i) { return i !== centerIdx; });
    var rpCx = bx + bw / 2, rpRx = Math.min(bw * 0.3, bh * 0.95), rpRy = rpRx * 0.2, rpCy = by + bh - rpRy - u * 0.4;
    var rpDrop = Math.min(u * 1.9, bh * 0.06), rpDy = rpCy - Math.min(bh * 0.42, rpRy * 5.2);
    var rpCw = bw * 0.26, rpCh = Math.max(u * 3, rpDy - rpDrop * 2.9 - by);
    if (rpC || doc.title) node('centre', rpCx - rpCw / 2, by, rpCw, rpCh, 'centre', rpC ? runs(rpC, { noDetail: true }) : { label: doc.title }, rpC ? centerIdx : 0, { plain: true, valign: 'end' });
    var rpL = Math.ceil(rpIdx.length / 2), rpColW = bw * 0.25, rpBot = rpCy - rpRy * 0.4;
    rpIdx.forEach(function (ii, k) {
      var left = k < rpL, j = left ? k : k - rpL, cnt = left ? rpL : rpIdx.length - rpL;
      var rowH = (rpBot - by) / Math.max(1, cnt), y0 = by + rowH * j, x0 = left ? bx : bx + bw - rpColW;
      node('card', x0, y0 + u * 0.2, rpColW, rowH - u * 0.4, 'card', runs(items[ii], { icon: true }), ii, { plain: true, align: left ? 'right' : 'left', valign: 'start' });
      var ly = y0 + u * 1.3, ex = left ? x0 + rpColW + u * 0.5 : x0 - u * 0.5;
      var reach = 0.5 + 0.42 * (j + 1) / (cnt + 1), rimX = rpCx + (left ? -1 : 1) * rpRx * reach;
      var rimY = rpCy - rpRy * Math.sqrt(Math.max(0, 1 - reach * reach));
      links.push({ points: [[ex, ly], [rimX, ly], [rimX, rimY]], arrow: false, dotted: true, tone: ii });
    });
    scene = { kind: 'pool', x: bx, y: by, w: bw, h: bh, cx: rpCx, cy: rpCy, rx: rpRx, ry: rpRy, dx: rpCx, dy: rpDy, dr: rpDrop };
  } else if (fam === 'metamorphosis') {
    // A branch across the page and, along it, the creature changing: a
    // caterpillar on the branch, chrysalises hanging from it, the wings coming
    // out, a butterfly in flight; each stage's words under it.
    var mtSlot = bw / n, mtY0 = by + bh * 0.31, mtAmp = Math.min(u * 0.8, bh * 0.025), mtBoxH = bh * 0.54;
    var mtAt = function (x) { return mtY0 + mtAmp * Math.sin((x - bx) / bw * Math.PI * 2.2 + 0.6); };
    var mtPts = [];
    for (var mtx = 0; mtx <= 40; mtx++) mtPts.push([bx + bw * mtx / 40, mtAt(bx + bw * mtx / 40)]);
    var mtMid = ['pupa', 'chrysalis', 'emerging', 'hatching'], mtM = n - 2;
    items.forEach(function (it, i) {
      var cx = bx + mtSlot * (i + 0.5), kind = i === 0 ? 'larva' : i === n - 1 ? 'butterfly' : mtM === 1 ? 'chrysalis' : mtMid[Math.round((i - 1) * 3 / (mtM - 1))];
      var mw = Math.min(mtSlot * 0.94, mtBoxH * 0.95), yb = mtAt(cx);
      node('motif', cx - mw / 2, yb - mtBoxH / 2, mw, mtBoxH, 'none', {}, i, { motif: kind, item: i });
      var ly = by + bh * 0.62;
      node('card', bx + mtSlot * i + u * 0.2, ly, mtSlot - u * 0.4, by + bh - ly, 'card', runs(it, {}), i, { plain: true, valign: 'start' });
    });
    scene = { kind: 'branch', x: bx, y: by, w: bw, h: bh, pts: mtPts, th: Math.max(u * 1.4, bh * 0.055) };
  } else if (fam === 'growth') {
    // A row of pots and a plant growing in each, from a sprout to a full
    // plant; the item's icon on its pot and its words under the shelf.
    var gwSlot = bw / n, gwBase = by + bh * 0.64, gwPotH = Math.min(gwSlot * 0.36, bh * 0.17), gwPotW = gwPotH * 1.15;
    items.forEach(function (it, i) {
      var cx = bx + gwSlot * (i + 0.5), grow = n > 1 ? i / (n - 1) : 1, plantH = (gwBase - gwPotH - by - u * 0.4) * (0.26 + 0.74 * grow);
      var mw = Math.min(gwSlot * 0.94, Math.max(gwPotW * 1.4, plantH * 0.95));
      node('motif', cx - mw / 2, gwBase - gwPotH - plantH, mw, gwPotH + plantH, 'none', {}, i, { motif: 'plant', grow: grow, potH: gwPotH, potW: gwPotW, item: i });
      if (it.icon) node('icon', cx - gwPotH * 0.24, gwBase - gwPotH * 0.66, gwPotH * 0.48, gwPotH * 0.48, 'none', { icon: it.icon, on: true }, i, {});
      node('card', bx + gwSlot * i + u * 0.2, gwBase + u * 1.6, gwSlot - u * 0.4, by + bh - gwBase - u * 1.6, 'card', runs(it, {}), i, { plain: true, valign: 'start' });
    });
    scene = { kind: 'shelf', x: bx, y: by, w: bw, h: bh, base: gwBase };
  } else if (fam === 'custom') {
    /*
     * A diagram the model draws for its subject when no family's objects ARE
     * its items (2026-12-01: a health poster's contacts came back as the
     * bandage and the pill bottle of a first-aid kit). Its own drawing per item
     * (\`m1\`…) and, for the compositions that have one, the SUBJECT they turn
     * on (\`m0\`: a person, a face, a building). Mocky places every word in
     * HTML (G1) and joins the parts; with no drawing, a medallion stands in.
     *   stages    a row of drawings on a ground, the words under each
     *   around    the subject in the middle, the items round it
     *   branches  the subject at the left, a branch to each item
     *   callouts  one large drawing of the subject, the items as captions
     *             pointing at their place in it (\`x\`, \`y\` in its 0–100 box)
     *   grid      the drawings in a grid, the words beside each
     */
    var cuSubj = !!(opts && opts.subject);
    var cuComp = comp === 'callouts' && !cuSubj ? 'around' : comp;
    var cuMedal = function (it, i, x, y, s) { return node('motif', x, y, s, s, 'none', {}, i, { motif: 'medal', item: i, icon: it.icon || '', num: i >= 0 ? String(i + 1) : '' }); };
    var cuCurve = function (p0, p3, across) {
      var dx = p3[0] - p0[0], dy = p3[1] - p0[1], pts = [];
      var c1 = across ? [p0[0] + dx * 0.5, p0[1]] : [p0[0], p0[1] + dy * 0.5], c2 = across ? [p0[0] + dx * 0.5, p3[1]] : [p3[0], p0[1] + dy * 0.5];
      for (var q = 0; q <= 24; q++) {
        var t = q / 24, m = 1 - t;
        pts.push([m * m * m * p0[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t * t * t * p3[0], m * m * m * p0[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t * t * t * p3[1]]);
      }
      return pts;
    };
    if (cuComp === 'around') {
      // The subject in the middle, the items in two columns either side of it,
      // each drawing on the subject's side and its words outside, a dotted
      // line from the subject to each. A ring was tried first: with three
      // items the top one sat on the subject, and every drawing shrank to an
      // icon before the ring cleared.
      var arD = Math.min(bh * 0.86, bw * 0.3), arCx = bx + bw / 2, arCy = by + bh / 2;
      if (cuSubj) node('motif', arCx - arD / 2, arCy - arD / 2, arD, arD, 'none', {}, -1, { motif: 'subject', item: -1 });
      else if (doc.title) node('centre', arCx - arD / 2, arCy - arD / 2, arD, arD, 'centre', { label: doc.title }, 0, { shape: 'circle', pale: true });
      var arL = Math.ceil(n / 2), arColW = (bw - arD) / 2 - u * 2.4, arG = u * 1;
      [[0, arL], [arL, n]].forEach(function (side, sd) {
        var cnt = side[1] - side[0], rh = Math.min(bh * 0.5, (bh - arG * (cnt - 1)) / Math.max(1, cnt)), top = by + (bh - (rh * cnt + arG * (cnt - 1))) / 2;
        for (var k = side[0]; k < side[1]; k++) {
          var it = items[k], ty = top + (k - side[0]) * (rh + arG), s = Math.min(rh * 0.94, arColW * 0.42);
          var mx = sd === 0 ? bx + arColW - s : bx + bw - arColW, my = ty + (rh - s) / 2;
          cuMedal(it, k, mx, my, s);
          var tw = arColW - s - u * 1;
          node('card', sd === 0 ? bx : mx + s + u * 1, ty, tw, rh, 'card', runs(it, {}), k, { plain: true, align: sd === 0 ? 'right' : 'left' });
          var p0 = [arCx + (sd === 0 ? -1 : 1) * arD * 0.4, arCy + (my + s / 2 - arCy) * 0.3], p3 = [sd === 0 ? mx + s + u * 0.3 : mx - u * 0.3, my + s / 2];
          links.push({ points: cuCurve(p0, p3, true), arrow: false, dotted: true, tone: k, dotEnd: true });
        }
      });
    } else if (cuComp === 'branches') {
      // A fork: the subject on the left, a branch to each item; the item's
      // \`detail\` says when to take it.
      var brD = Math.min(bh * 0.7, bw * 0.28), brX = bx, brY = by + (bh - brD) / 2;
      if (cuSubj) node('motif', brX, brY, brD, brD, 'none', {}, -1, { motif: 'subject', item: -1 });
      else cuMedal({ icon: '' }, -1, brX + brD * 0.15, brY + brD * 0.15, brD * 0.7);
      var brG = u * 0.8, brRh = (bh - brG * (n - 1)) / n, brS = Math.min(brRh * 0.92, bw * 0.16), brMx = bx + brD + bw * 0.12;
      var brTx = brMx + brS + u * 1.4, brOut = [brX + brD * 0.98, brY + brD / 2];
      items.forEach(function (it, i) {
        var ry = by + i * (brRh + brG), my = ry + (brRh - brS) / 2;
        cuMedal(it, i, brMx, my, brS);
        node('card', brTx, ry, bx + bw - brTx, brRh, 'card', runs(it, {}), i, { plain: true, align: 'left' });
        links.push({ points: cuCurve(brOut, [brMx - u * 0.5, my + brS / 2], true), arrow: true, thick: true, tone: i });
      });
    } else if (cuComp === 'callouts') {
      // An anatomy plate: the drawing in the middle, half the captions on
      // each side, each leader leaving a dot at the item's own place in it.
      var caD = Math.min(bh, bw * 0.44), caX = bx + (bw - caD) / 2, caY = by + (bh - caD) / 2;
      node('motif', caX, caY, caD, caD, 'none', {}, -1, { motif: 'subject', item: -1 });
      var caL = Math.ceil(n / 2), caCw = caX - bx - u * 2.4, caG = u * 0.8;
      [[0, caL], [caL, n]].forEach(function (side, sd) {
        var cnt = side[1] - side[0], rh = Math.min(u * 9, (bh - caG * (cnt - 1)) / Math.max(1, cnt)), top = by + (bh - (rh * cnt + caG * (cnt - 1))) / 2;
        for (var k = side[0]; k < side[1]; k++) {
          var it = items[k], ty = top + (k - side[0]) * (rh + caG), cy = ty + rh / 2;
          var tx = sd === 0 ? bx : caX + caD + u * 2.4;
          node('card', tx, ty, caCw, rh, 'card', runs(it, { icon: true }), k, { plain: true, align: sd === 0 ? 'right' : 'left' });
          var px = it.x != null ? Math.max(0, Math.min(100, it.x)) : (sd === 0 ? 34 : 66), py = it.y != null ? Math.max(0, Math.min(100, it.y)) : 100 * (k - side[0] + 0.5) / cnt;
          var pt = [caX + caD * px / 100, caY + caD * py / 100], edge = sd === 0 ? tx + caCw + u * 0.4 : tx - u * 0.4;
          links.push({ points: [pt, [edge + (sd === 0 ? u * 1.2 : -u * 1.2), cy], [edge, cy]], arrow: false, over: true, dotStart: true, tone: k });
        }
      });
    } else if (cuComp === 'grid') {
      var gdC = n <= 4 ? 2 : 3, gdR = Math.ceil(n / gdC), gdG = u * 1.2, gdW = (bw - gdG * (gdC - 1)) / gdC, gdH = (bh - gdG * (gdR - 1)) / gdR;
      items.forEach(function (it, i) {
        var gx = bx + (i % gdC) * (gdW + gdG), gy = by + Math.floor(i / gdC) * (gdH + gdG), s = Math.min(gdH * 0.9, gdW * 0.42);
        cuMedal(it, i, gx, gy + (gdH - s) / 2, s);
        node('card', gx + s + u * 1, gy, gdW - s - u * 1, gdH, 'card', runs(it, {}), i, { plain: true, align: 'left' });
      });
    } else {
      // stages: a row of drawings on a ground, the words under the ground line.
      var cuSlot = bw / n, cuBase = by + bh * 0.6, cuS = Math.min(cuSlot * 0.86, cuBase - by - u * 0.6);
      items.forEach(function (it, i) {
        var cx = bx + cuSlot * (i + 0.5);
        cuMedal(it, i, cx - cuS / 2, cuBase - cuS, cuS);
        node('card', bx + cuSlot * i + u * 0.2, cuBase + u * 1.4, cuSlot - u * 0.4, by + bh - cuBase - u * 1.4, 'card', runs(it, {}), i, { plain: true, valign: 'start' });
      });
      scene = { kind: 'ground', x: bx, y: by, w: bw, h: bh, base: cuBase };
    }
  } else if (fam === 'pill-box') {
    // A pill organiser on a table: a compartment per item, its lid open on
    // its hinge, the pills inside, the item's icon on the lid.
    objectRow({ base: 0.62, aspect: 0.82, wFrac: 0.96, hOf: function () { return 0.9; }, extra: function () { return { motif: 'pillcell' }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.25, Math.min(mm.w, mm.h) * 0.16]; } });
    scene = { kind: 'table', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.62 };
  } else if (fam === 'heartbeat') {
    // A patient monitor: the trace of a heartbeat across its screen, a beat
    // per item marked by a dot of its colour, the words under each beat.
    var hbH = bh * 0.56, hbSlot = bw / n;
    node('motif', bx, by, bw, hbH, 'none', {}, -1, { motif: 'monitor', item: -1, beats: n });
    items.forEach(function (it, i) {
      node('card', bx + hbSlot * i + u * 0.2, by + hbH + u * 1.4, hbSlot - u * 0.4, bh - hbH - u * 1.4, 'card', runs(it, { icon: true }), i, { plain: true, valign: 'start' });
    });
  } else if (fam === 'abacus') {
    // An abacus: a rod per item, its beads counted (the item's figure when
    // every item has one, else its rank), the words beside each rod.
    var abW = Math.min(bw * 0.42, bh * 1.3), abX = bx, abTop = by + bh * 0.03, abBot = by + bh * 0.98;
    var abVals = items.map(function (it) { return typeof it.value === 'number' && it.value > 0 ? it.value : null; });
    var abUse = abVals.every(function (v) { return v != null; }), abMax = Math.max.apply(null, abVals.map(function (v) { return v || 0; }).concat([1]));
    node('motif', abX, abTop, abW, abBot - abTop, 'none', {}, -1, { motif: 'abacus', item: -1, counts: items.map(function (it, i) { return abUse ? Math.max(1, Math.round(9 * abVals[i] / abMax)) : Math.min(9, i + 2); }) });
    var abRow = (abBot - abTop) * 0.84 / n, abTx = abX + abW + u * 3;
    items.forEach(function (it, i) {
      var ry = abTop + (abBot - abTop) * 0.08 + abRow * (i + 0.5);
      node('card', abTx, ry - abRow * 0.46, bx + bw - abTx, abRow * 0.92, 'card', runs(it, { icon: !abUse, value: abUse }), i, { plain: true, align: 'left' });
      links.push({ points: [[abX + abW + u * 0.4, ry], [abTx - u * 0.6, ry]], arrow: false, dotted: true, tone: i });
    });
  } else if (fam === 'diplomas') {
    // Diplomas in a row, each in its border with its seal and its rolled
    // copy, the icon in a laurel wreath, a little taller each time; the words
    // under them.
    objectRow({ base: 0.64, aspect: 0.78, wFrac: 0.84, hOf: function (i) { return 0.74 + 0.26 * (n > 1 ? i / (n - 1) : 1); }, extra: function () { return { motif: 'diploma' }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.27, Math.min(mm.w, mm.h) * 0.15]; } });
    scene = { kind: 'ground', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.64 };
  } else if (fam === 'banknotes') {
    // Bundles of banknotes in their paper bands, a pile per item, as high as
    // its figure when every item has one; the words under each pile.
    var bnVals = items.map(function (it) { return typeof it.value === 'number' && it.value > 0 ? it.value : null; });
    var bnUse = bnVals.every(function (v) { return v != null; }), bnMax = Math.max.apply(null, bnVals.map(function (v) { return v || 0; }).concat([1]));
    objectRow({ base: 0.64, aspect: 10, wFrac: 0.84, hOf: function (i) { return bnUse ? 0.26 + 0.74 * bnVals[i] / bnMax : 0.3 + 0.7 * (n > 1 ? i / (n - 1) : 1); }, extra: function () { return { motif: 'notes' }; } });
    scene = { kind: 'table', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.64 };
  } else if (fam === 'piggy-bank') {
    // A piggy bank and what goes into it: each item a coin on the left, its
    // words beside it, its way dotted from the words into the slot.
    var pgW = Math.min(bw * 0.42, bh * 1.2), pgH = pgW * 0.8, pgX = bx + bw - pgW, pgY = by + bh - pgH;
    node('motif', pgX, pgY, pgW, pgH, 'none', {}, -1, { motif: 'piggy', item: -1 });
    var pgSlot = [pgX + pgW * 0.48, pgY + pgH * 0.27];
    var pgG = u * 0.7, pgRh = Math.min(u * 7, (bh - pgG * (n - 1)) / n), pgTop = by + (bh - (pgRh * n + pgG * (n - 1))) / 2, pgD = Math.min(pgRh * 0.8, u * 4.5);
    var pgTx = bx + pgD + u * 1.2, pgTw = Math.max(u * 6, pgX - pgTx - bw * 0.1);
    items.forEach(function (it, i) {
      var ry = pgTop + i * (pgRh + pgG), cy = ry + pgRh / 2, x0 = pgTx + pgTw + u * 0.6;
      node('motif', bx, cy - pgD / 2, pgD, pgD, 'none', {}, i, { motif: 'coin', item: i });
      node('card', pgTx, ry, pgTw, pgRh, 'card', runs(it, { icon: true }), i, { plain: true, align: 'left' });
      var mid = [Math.max(x0 + u, pgSlot[0] - u * 4), Math.min(cy, pgSlot[1] - u * 4)];
      links.push({ points: [[x0, cy], mid, [pgSlot[0], pgSlot[1] - u * 1.2]], arrow: true, dotted: true, tone: i });
    });
  } else if (fam === 'fruit-tree' || fam === 'planet') {
    // A plate around ONE drawing — a tree whose fruits are the items, or the
    // Earth with a pin per item — half the captions on each side, each
    // leader leaving the fruit or the pin it names.
    var trD = Math.min(bh, bw * 0.42), trX = bx + (bw - trD) / 2, trY = by + (bh - trD) / 2;
    var trL = Math.ceil(n / 2), trCw = trX - bx - u * 2.4, trG = u * 0.8, trPts = [], trTree = fam === 'fruit-tree';
    [[0, trL], [trL, n]].forEach(function (side, sd) {
      var cnt = side[1] - side[0], rh = Math.min(u * 9, (bh - trG * (cnt - 1)) / Math.max(1, cnt)), top = by + (bh - (rh * cnt + trG * (cnt - 1))) / 2;
      for (var k = side[0]; k < side[1]; k++) {
        var ty = top + (k - side[0]) * (rh + trG), cy = ty + rh / 2, tx = sd === 0 ? bx : trX + trD + u * 2.4;
        node('card', tx, ty, trCw, rh, 'card', runs(items[k], { icon: true }), k, { plain: true, align: sd === 0 ? 'right' : 'left' });
        var jit = ((k * 7) % 3) * 0.04, fx = sd === 0 ? (trTree ? 0.28 : 0.3) + jit : (trTree ? 0.72 : 0.7) - jit;
        var fy = trTree ? 0.12 + 0.42 * (k - side[0] + 0.5) / cnt : 0.22 + 0.56 * (k - side[0] + 0.5) / cnt;
        trPts.push([fx, fy]);
        var fp = [trX + trD * fx, trY + trD * fy], edge = sd === 0 ? tx + trCw + u * 0.4 : tx - u * 0.4;
        links.push({ points: [fp, [edge + (sd === 0 ? u * 1.2 : -u * 1.2), cy], [edge, cy]], arrow: false, over: true, tone: k });
      }
    });
    node('motif', trX, trY, trD, trD, 'none', {}, -1, { motif: trTree ? 'fruit-tree' : 'planet', item: -1, pts: trPts });

  } else if (fam === 'cooking-pot') {
    // A recipe: each item an ingredient in its bowl along the top, its words
    // under it, an arrow from each down into the pot that cooks them.
    var cpSlot = bw / n, cpBowl = Math.min(cpSlot * 0.6, bh * 0.18), cpPotW = Math.min(bw * 0.4, bh * 0.6), cpPotH = cpPotW * 0.72;
    var cpPx = bx + (bw - cpPotW) / 2, cpPy = by + bh - cpPotH, cpCardY = by + cpBowl + u * 0.8, cpCardH = Math.max(u * 3, cpPy - cpCardY - u * 3.6);
    node('motif', cpPx, cpPy, cpPotW, cpPotH, 'none', {}, -1, { motif: 'pot', item: -1 });
    items.forEach(function (it, i) {
      var cx = bx + cpSlot * (i + 0.5);
      node('motif', cx - cpBowl * 0.75, by, cpBowl * 1.5, cpBowl, 'none', {}, i, { motif: 'bowl', item: i });
      node('card', bx + cpSlot * i + u * 0.2, cpCardY, cpSlot - u * 0.4, cpCardH, 'card', runs(it, { icon: true }), i, { plain: true, valign: 'start' });
      var tx2 = cpPx + cpPotW * (0.25 + 0.5 * (n > 1 ? i / (n - 1) : 0.5));
      links.push({ points: [[cx, cpCardY + cpCardH + u * 0.5], [tx2, cpPy + cpPotH * 0.12]], arrow: true, dotted: true, tone: i });
    });
  } else if (fam === 'plates') {
    // The courses of a meal: a plate per item on the table, the dish in it,
    // cutlery either side, the words under each.
    objectRow({ base: 0.6, aspect: 1.35, wFrac: 0.96, keepAspect: true, hOf: function () { return 0.86; }, extra: function () { return { motif: 'plate' }; } });
    scene = { kind: 'table', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.6 };
  } else if (fam === 'badges') {
    // A team: a name badge on its lanyard per item, the item's icon where the
    // photo goes, the words under it.
    objectRow({ base: 0.66, aspect: 0.62, wFrac: 0.72, hOf: function () { return 1; }, extra: function () { return { motif: 'badge' }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.62, Math.min(mm.w, mm.h) * 0.2]; } });
  } else if (fam === 'signpost') {
    // A signpost: a board per item pointing left or right in turn, the words
    // on a plaque nailed to it, the post planted in the grass.
    var spPw = Math.max(u * 1.6, bw * 0.03), spCx = bx + bw / 2, spTop = by + u * 0.2;
    node('motif', spCx - spPw * 1.5, spTop, spPw * 3, by + bh - spTop, 'none', {}, -1, { motif: 'post', item: -1 });
    var spG = u * 0.9, spRh = Math.min(u * 8, (bh * 0.84 - spG * (n - 1)) / n), spW = Math.min(bw * 0.46, bw / 2 + spPw * 0.5);
    items.forEach(function (it, i) {
      var y = spTop + u * 1.6 + i * (spRh + spG), left = i % 2 === 0, x = left ? spCx + spPw * 0.5 - spW : spCx - spPw * 0.5;
      node('motif', x, y, spW, spRh, 'none', {}, i, { motif: 'board', item: i, left: left });
      node('card', x + (left ? spW * 0.16 : spW * 0.06), y + spRh * 0.1, spW * 0.78, spRh * 0.8, 'card', runs(it, { icon: true }), i, { plain: true, iconSide: true });
    });
  } else if (fam === 'stage') {
    // A stage under its lighting rig: a spotlight per item throwing its beam
    // on the boards, the words under the stage.
    var stH = bh * 0.6, stSlot = bw / n;
    node('motif', bx, by, bw, stH, 'none', {}, -1, { motif: 'stage', item: -1, lamps: n });
    items.forEach(function (it, i) {
      node('card', bx + stSlot * i + u * 0.2, by + stH + u * 1.2, stSlot - u * 0.4, bh - stH - u * 1.2, 'card', runs(it, { icon: true }), i, { plain: true, valign: 'start' });
    });
  } else if (fam === 'calendar') {
    // A calendar page per item: its rings, a band in its colour with its
    // icon, the month's grid with one day circled; the words under each.
    objectRow({ base: 0.64, aspect: 0.86, wFrac: 0.86, keepAspect: true, hOf: function () { return 1; }, extra: function (i) { return { motif: 'calendar-page', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.19, Math.min(mm.w, mm.h) * 0.15]; } });
  } else if (fam === 'map-pins') {
    // A folded map: a pin per item, the dotted route that joins them, the
    // words under each pin's column.
    var mpH = bh * 0.58, mpSlot = bw / n, mpPts = items.map(function (it, i) { return [(i + 0.5) / n, 0.28 + 0.42 * (((i * 5) % 3) / 2)]; });
    node('motif', bx, by, bw, mpH, 'none', {}, -1, { motif: 'map-sheet', item: -1, pts: mpPts });
    items.forEach(function (it, i) {
      node('card', bx + mpSlot * i + u * 0.2, by + mpH + u * 1.2, mpSlot - u * 0.4, bh - mpH - u * 1.2, 'card', runs(it, { icon: true }), i, { plain: true, valign: 'start' });
    });
  } else if (fam === 'suitcases') {
    // Suitcases standing on their wheels, each its own size and stickers,
    // the item's icon on a label; the words under each.
    objectRow({ base: 0.64, aspect: 0.68, wFrac: 0.8, keepAspect: true, hOf: function (i) { return [0.82, 1, 0.7, 0.92, 0.76, 0.88][i % 6]; }, extra: function (i) { return { motif: 'suitcase', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.55, Math.min(mm.w, mm.h) * 0.2]; } });
    scene = { kind: 'ground', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.64 };
  } else if (fam === 'laptop') {
    // A laptop in the middle, a window on its screen per item, half the
    // captions on each side, each leader leaving its window.
    var lpD = Math.min(bh, bw * 0.44), lpX = bx + (bw - lpD) / 2, lpY = by + (bh - lpD) / 2;
    var lpL = Math.ceil(n / 2), lpCw = lpX - bx - u * 2.4, lpG = u * 0.8, lpPts = [];
    [[0, lpL], [lpL, n]].forEach(function (side, sd) {
      var cnt = side[1] - side[0], rh = Math.min(u * 9, (bh - lpG * (cnt - 1)) / Math.max(1, cnt)), top = by + (bh - (rh * cnt + lpG * (cnt - 1))) / 2;
      for (var k = side[0]; k < side[1]; k++) {
        var ty = top + (k - side[0]) * (rh + lpG), cy = ty + rh / 2, tx = sd === 0 ? bx : lpX + lpD + u * 2.4;
        node('card', tx, ty, lpCw, rh, 'card', runs(items[k], { icon: true }), k, { plain: true, align: sd === 0 ? 'right' : 'left' });
        var fx = sd === 0 ? 0.33 : 0.67, fy = 0.24 + 0.32 * (k - side[0] + 0.5) / cnt;
        lpPts.push([fx, fy]);
        var fp = [lpX + lpD * (sd === 0 ? fx - 0.1 : fx + 0.1), lpY + lpD * fy], edge = sd === 0 ? tx + lpCw + u * 0.4 : tx - u * 0.4;
        links.push({ points: [fp, [edge + (sd === 0 ? u * 1.2 : -u * 1.2), cy], [edge, cy]], arrow: false, over: true, dotStart: true, tone: k });
      }
    });
    node('motif', lpX, lpY, lpD, lpD, 'none', {}, -1, { motif: 'laptop', item: -1, pts: lpPts, rows: Math.max(lpL, n - lpL) });
  } else if (fam === 'phones') {
    // A smartphone per item, its screen in the item's colour with its icon
    // and its interface, the words under each.
    objectRow({ base: 0.66, aspect: 0.5, wFrac: 0.6, keepAspect: true, hOf: function () { return 1; }, extra: function () { return { motif: 'phone-ui' }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.36, Math.min(mm.w, mm.h) * 0.36]; } });
  } else if (fam === 'building') {
    // An apartment building: a storey per item from the ground floor up, the
    // words beside each, led to it by a line.
    objectStack({ col: 0.34, top: 0.08, extra: function (i) { return { motif: 'storey', k: i, last: i === n - 1 }; } });
    scene = { kind: 'ground', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.97 };
  } else if (fam === 'keys') {
    // Keys on their split rings, three kinds in turn: a key per item, its
    // icon on the key's head, the words under it.
    objectRow({ base: 0.66, aspect: 0.42, wFrac: 0.6, keepAspect: true, hOf: function (i) { return [1, 0.86, 0.94, 0.8, 0.9, 0.84][i % 6]; }, extra: function (i) { return { motif: 'key', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.w * 0.58, mm.w * 0.42]; } });
    scene = { kind: 'ground', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.66 };
  } else if (fam === 'clipboard') {
    // A clipboard: a box ticked per item down its sheet, the words beside
    // each box, led to it by a line.
    var cbW = Math.min(bw * 0.34, bh * 0.8), cbX = bx + bw * 0.02, cbTop = by + bh * 0.01, cbBot = by + bh * 0.99, cbH = cbBot - cbTop;
    node('motif', cbX, cbTop, cbW, cbH, 'none', {}, -1, { motif: 'clipboard', item: -1, rows: n });
    var cbRow = cbH * 0.76 / n, cbTx = cbX + cbW + u * 3;
    items.forEach(function (it, i) {
      var ry = cbTop + cbH * 0.18 + cbRow * (i + 0.5);
      node('card', cbTx, ry - cbRow * 0.46, bx + bw - cbTx, cbRow * 0.92, 'card', runs(it, { icon: true }), i, { plain: true, align: 'left' });
      links.push({ points: [[cbX + cbW * 0.86, ry], [cbTx - u * 0.6, ry]], arrow: false, dotted: true, tone: i });
    });
  } else if (fam === 'envelopes') {
    // An envelope per item on the table, its stamp in the item's colour, its
    // icon on the seal, the words under each.
    objectRow({ base: 0.62, aspect: 1.42, wFrac: 0.9, keepAspect: true, hOf: function () { return 0.74; }, extra: function () { return { motif: 'envelope' }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.6, Math.min(mm.w, mm.h) * 0.18]; } });
    scene = { kind: 'table', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.62 };
  } else if (fam === 'medals') {
    // A medal on its ribbon per item, gold, silver and bronze first, the
    // item's icon on its face, the words under each.
    objectRow({ base: 0.66, aspect: 0.5, wFrac: 0.62, keepAspect: true, hOf: function () { return 1; }, extra: function (i) { return { motif: 'medal-hang', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h - mm.w * 0.5, mm.w * 0.4]; } });
  } else if (fam === 'running-track') {
    // A running track: a lane per item, its words at the start, its runner
    // placed by its figure when every item has one, else by its rank.
    var rtVals = items.map(function (it) { return typeof it.value === 'number' && it.value > 0 ? it.value : null; });
    var rtUse = rtVals.every(function (v) { return v != null; }), rtMax = Math.max.apply(null, rtVals.map(function (v) { return v || 0; }).concat([1]));
    var rtCw = Math.min(bw * 0.3, u * 18), rtX = bx + rtCw + u * 1.2, rtLane = bh / n;
    node('motif', rtX, by, bx + bw - rtX, bh, 'none', {}, -1, { motif: 'track', item: -1, at: items.map(function (it, i) { return rtUse ? rtVals[i] / rtMax : 1 - 0.7 * i / Math.max(1, n - 1); }) });
    items.forEach(function (it, i) {
      node('card', bx, by + rtLane * i + rtLane * 0.06, rtCw, rtLane * 0.88, 'card', runs(it, { icon: !rtUse, value: rtUse }), i, { plain: true, align: 'right' });
    });
  } else if (fam === 'balloons') {
    // A party: bunting across the top and confetti behind, then a balloon
    // per item on its curled ribbon, tied to a present on the floor, the
    // item's icon on the balloon, the words under the present.
    node('motif', bx, by, bw, bh * 0.66, 'none', {}, -1, { motif: 'party', item: -1, n: n });
    objectRow({ base: 0.66, top: bh * 0.13, aspect: 0.5, wFrac: 0.7, keepAspect: true, hOf: function (i) { return [1, 0.86, 0.95, 0.82, 0.98, 0.9][i % 6]; }, extra: function () { return { motif: 'balloon' }; }, icon: function (mm) { var bR = Math.min(mm.w * 0.46, (mm.h - mm.w * 0.5) * 0.3); return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.01 + bR * 0.945, bR * 0.78]; } });
  } else if (fam === 'crayons') {
    // Wax crayons standing on their ends, each as tall as its figure or its
    // rank, the item's icon on the wrapper, the words under each.
    var cyVals = items.map(function (it) { return typeof it.value === 'number' && it.value > 0 ? it.value : null; });
    var cyUse = cyVals.every(function (v) { return v != null; }), cyMax = Math.max.apply(null, cyVals.map(function (v) { return v || 0; }).concat([1]));
    objectRow({ base: 0.66, aspect: 0.3, wFrac: 0.42, hOf: function (i) { return cyUse ? 0.3 + 0.7 * cyVals[i] / cyMax : 0.45 + 0.55 * (n > 1 ? i / (n - 1) : 1); }, extra: function () { return { motif: 'crayon' }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h - mm.w * 1.1, mm.w * 0.62]; } });
    scene = { kind: 'ground', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.66 };
  } else if (fam === 'crates') {
    // A wooden crate of produce per item, its paper label in front with the
    // item's icon, the words under each.
    objectRow({ base: 0.64, aspect: 1.2, wFrac: 0.88, keepAspect: true, hOf: function () { return 0.78; }, extra: function () { return { motif: 'crate' }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.66, Math.min(mm.w, mm.h) * 0.2]; } });
    scene = { kind: 'table', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.64 };
  } else if (fam === 'field-rows') {
    // A field under the sun: a row of crops per item, the first at the top,
    // the words beside each row, led to it by a line.
    var frW = Math.min(bw * 0.44, bh * 1.2), frX = bx, frTop = by + bh * 0.01, frBot = by + bh * 0.99, frH = frBot - frTop;
    node('motif', frX, frTop, frW, frH, 'none', {}, -1, { motif: 'field', item: -1, rows: n });
    var frRow = frH * 0.78 / n, frTx = frX + frW + u * 3;
    items.forEach(function (it, i) {
      var ry = frTop + frH * 0.2 + frRow * (i + 0.5);
      node('card', frTx, ry - frRow * 0.46, bx + bw - frTx, frRow * 0.92, 'card', runs(it, { icon: true }), i, { plain: true, align: 'left' });
      links.push({ points: [[frX + frW + u * 0.4, ry], [frTx - u * 0.6, ry]], arrow: false, dotted: true, tone: i });
    });
  } else if (fam === 'conveyor') {
    // A production line under its gantry: a tool per item over the piece it
    // works on, the piece going from a rough plank to a packed box; the words
    // under each station.
    var cvH = bh * 0.58, cvMw = 0, cvSlot = bw / n;
    node('motif', bx, by, bw, cvH, 'none', {}, -1, { motif: 'conveyor', item: -1, boxes: n, mw: cvMw / bw });
    items.forEach(function (it, i) {
      node('card', bx + cvSlot * i + u * 0.2, by + cvH + u * 1.2, cvSlot - u * 0.4, bh - cvH - u * 1.2, 'card', runs(it, { icon: true }), i, { plain: true, valign: 'start' });
    });
  } else if (fam === 'factory') {
    // A factory hall per item, its sawtooth roof and its chimney smoking, the
    // item's icon on its wall, the words under each.
    objectRow({ base: 0.64, aspect: 1.05, wFrac: 0.9, keepAspect: true, hOf: function () { return 0.94; }, extra: function (i) { return { motif: 'factory-hall', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.32, mm.y + mm.h * 0.66, Math.min(mm.w, mm.h) * 0.16]; } });
    scene = { kind: 'ground', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.64 };
  } else if (fam === 'traffic-light') {
    // A traffic light: exactly three items, a lamp each — stop, take care, go
    // — the words beside each lamp, led to it by a line.
    var tlW = Math.min(bw * 0.22, bh * 0.4), tlX = bx + bw * 0.06, tlTop = by + bh * 0.02, tlH = bh * 0.96;
    node('motif', tlX, tlTop, tlW, tlH, 'none', {}, -1, { motif: 'traffic-light', item: -1 });
    var tlTx = tlX + tlW + u * 3.4;
    items.forEach(function (it, i) {
      var ry = tlTop + tlH * (0.13 + 0.25 * i);
      node('card', tlTx, ry - tlH * 0.11, bx + bw - tlTx, tlH * 0.22, 'card', runs(it, { icon: true }), i, { plain: true, align: 'left' });
      links.push({ points: [[tlX + tlW * 0.82, ry], [tlTx - u * 0.6, ry]], arrow: false, dotted: true, tone: i });
    });
  } else if (fam === 'cones') {
    // A traffic cone per item on the road, its reflective bands, the item's
    // icon on a white band, the words under each.
    objectRow({ base: 0.64, aspect: 0.82, wFrac: 0.8, keepAspect: true, hOf: function () { return 0.92; }, extra: function () { return { motif: 'cone' }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.6, Math.min(mm.w, mm.h) * 0.16]; } });
    scene = { kind: 'street', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.64 };
  } else if (fam === 'theatre') {
    // A theatre stage between its red curtains: the pelmet above, the
    // footlights below, an act per item standing on the stage.
    var thCurt = bw * 0.12, thTop = by + bh * 0.14, thFloor = by + bh * 0.9;
    node('motif', bx, by, bw, bh, 'none', {}, -1, { motif: 'theatre', item: -1, curt: thCurt / bw });
    var thSlot = (bw - thCurt * 2) / n;
    items.forEach(function (it, i) {
      var cx = bx + thCurt + thSlot * (i + 0.5);
      node('card', cx - thSlot * 0.44, thTop + u * 1.6, thSlot * 0.88, thFloor - thTop - u * 2.6, 'card', runs(it, { icon: true }), i, { plate: true });
    });
  } else if (fam === 'frames') {
    // A picture frame per item hung on the wall by its wire, each its own
    // size and painting, the words on a plaque under it.
    objectRow({ base: 0.64, aspect: 0.86, wFrac: 0.86, keepAspect: true, hOf: function (i) { return [0.92, 0.76, 1, 0.82, 0.88, 0.72][i % 6]; }, extra: function (i) { return { motif: 'frame-art', k: i }; } });
  } else if (fam === 'umbrella') {
    // A large umbrella in the rain: its canopy above, a panel per item, and
    // the items sheltered underneath, the words dry.
    var umH = bh * 0.42;
    node('motif', bx, by, bw, umH, 'none', {}, -1, { motif: 'umbrella', item: -1, panels: n });
    var umSlot = bw * 0.84 / n, umX = bx + bw * 0.08;
    items.forEach(function (it, i) {
      node('card', umX + umSlot * i + u * 0.2, by + umH + u * 1.4, umSlot - u * 0.4, bh - umH - u * 1.4, 'card', runs(it, { icon: true }), i, { plain: true, valign: 'start' });
    });
  } else if (fam === 'bridge') {
    // A bridge over the water: a pillar per item holding its deck, the words
    // under each pillar, on the bank.
    var brgH = bh * 0.56, brgSlot = bw / n;
    node('motif', bx, by, bw, brgH, 'none', {}, -1, { motif: 'bridge', item: -1, pillars: n });
    items.forEach(function (it, i) {
      node('card', bx + brgSlot * i + u * 0.2, by + brgH + u * 1.2, brgSlot - u * 0.4, bh - brgH - u * 1.2, 'card', runs(it, { icon: true }), i, { plain: true, valign: 'start' });
    });
  } else if (fam === 'thermometer') {
    // A thermometer: a graduation per item from the bulb up — the first item
    // the lowest reading — the words beside each mark, led to it by a line.
    var thW = Math.min(bw * 0.2, bh * 0.36), thX = bx + bw * 0.06, thTop = by + bh * 0.01, thH = bh * 0.98;
    node('motif', thX, thTop, thW, thH, 'none', {}, -1, { motif: 'thermometer', item: -1, marks: n });
    var thTx = thX + thW + u * 3.4, thT0 = thTop + thH * 0.05, thT1 = thTop + thH * 0.76, thRow = (thT1 - thT0) / n;
    items.forEach(function (it, i) {
      var ry = thT1 - thRow * (i + 0.5);
      node('card', thTx, ry - thRow * 0.46, bx + bw - thTx, thRow * 0.92, 'card', runs(it, { icon: true }), i, { plain: true, align: 'left' });
      links.push({ points: [[thX + thW * 0.86, ry], [thTx - u * 0.6, ry]], arrow: false, dotted: true, tone: i });
    });
  } else if (fam === 'medicine-bottles') {
    // A pharmacy bottle per item on the shelf — a dropper, a pill bottle, a
    // syrup with its measuring cup, a spray — its label with the item's icon.
    objectRow({ base: 0.64, aspect: 0.56, wFrac: 0.62, keepAspect: true, hOf: function (i) { return [0.86, 1, 0.78, 0.94, 0.82, 0.9][i % 6]; }, extra: function (i) { return { motif: 'bottle', k: i % 4 }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.7, Math.min(mm.w * 0.36, mm.h * 0.2)]; } });
    scene = { kind: 'shelves', x: bx, y: by, w: bw, h: bh, shelves: [by + bh * 0.64] };
  } else if (fam === 'blackboard') {
    // A classroom blackboard: a chalk column per item, its icon ringed in
    // coloured chalk, the lesson sketched under it; the words under the board.
    var bbH = bh * 0.6, bbSlot = bw / n;
    node('motif', bx, by, bw, bbH, 'none', {}, -1, { motif: 'blackboard', item: -1, cols: n });
    items.forEach(function (it, i) {
      var cx = bx + bbSlot * (i + 0.5), s = Math.min(bbSlot * 0.24, bbH * 0.17);
      if (it.icon) node('icon', cx - s / 2, by + bbH * 0.31 - s / 2, s, s, 'none', { icon: it.icon, on: true }, i, {});
      node('card', bx + bbSlot * i + u * 0.2, by + bbH + u * 1.2, bbSlot - u * 0.4, bh - bbH - u * 1.2, 'card', runs(it, {}), i, { plain: true, valign: 'start' });
    });
  } else if (fam === 'notebooks') {
    // A spiral notebook per item, in its colour, its label with the icon, a
    // pencil lying across the first; the words under each.
    objectRow({ base: 0.6, aspect: 0.76, wFrac: 0.8, keepAspect: true, hOf: function (i) { return [0.92, 0.84, 1, 0.88, 0.95, 0.86][i % 6]; }, extra: function (i) { return { motif: 'notebook', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.58, mm.y + mm.h * 0.42, Math.min(mm.w * 0.26, mm.h * 0.16)]; } });
    scene = { kind: 'table', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.6 };
  } else if (fam === 'bank-cards') {
    // A bank card per item, in its colour, its chip, its contactless sign
    // and the item's icon; the words under each.
    objectRow({ base: 0.6, aspect: 1.58, wFrac: 0.92, keepAspect: true, hOf: function () { return 0.72; }, extra: function (i) { return { motif: 'bank-card', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.8, mm.y + mm.h * 0.3, Math.min(mm.w * 0.16, mm.h * 0.26)]; } });
  } else if (fam === 'receipt') {
    // A shop receipt in the middle: a line per item with its amount, the
    // total under them; the words of one line in two on the left, the others
    // on the right, so each gets the height of two lines.
    var rcW = Math.min(bw * 0.3, bh * 0.62), rcX = bx + (bw - rcW) / 2, rcTop = by + bh * 0.01, rcH = bh * 0.98;
    node('motif', rcX, rcTop, rcW, rcH, 'none', {}, -1, { motif: 'receipt', item: -1, rows: n });
    var rcRow = rcH * 0.62 / n, rcCw = rcX - bx - u * 3, rcVal = items.every(function (it) { return typeof it.value === 'number'; });
    items.forEach(function (it, i) {
      var ry = rcTop + rcH * 0.21 + rcRow * (i + 0.5), left = i % 2 === 0, ch = Math.min(rcRow * 1.9, bh), cy = Math.max(by + ch / 2, Math.min(by + bh - ch / 2, ry));
      var tx = left ? bx : rcX + rcW + u * 3;
      node('card', tx, cy - ch / 2, rcCw, ch, 'card', runs(it, { icon: !rcVal, value: rcVal }), i, { plain: true, align: left ? 'right' : 'left' });
      var edge = left ? tx + rcCw + u * 0.4 : tx - u * 0.4;
      links.push({ points: [[left ? rcX + rcW * 0.06 : rcX + rcW * 0.94, ry], [edge + (left ? u * 1.2 : -u * 1.2), cy], [edge, cy]], arrow: false, dotted: true, tone: i });
    });
  } else if (fam === 'wind-turbines') {
    // A wind turbine per item on the hills, as tall as its figure when every
    // item has one; the words, with the icon, under each.
    var wtVals = items.map(function (it) { return typeof it.value === 'number' && it.value > 0 ? it.value : null; });
    var wtUse = wtVals.every(function (v) { return v != null; }), wtMax = Math.max.apply(null, wtVals.map(function (v) { return v || 0; }).concat([1]));
    objectRow({ base: 0.66, aspect: 0.5, wFrac: 0.96, cardIcon: true, hOf: function (i) { return wtUse ? 0.4 + 0.6 * wtVals[i] / wtMax : [0.9, 0.76, 1, 0.82, 0.94, 0.8][i % 6]; }, extra: function (i) { return { motif: 'turbine', k: i }; } });
    scene = { kind: 'ground', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.66 };
  } else if (fam === 'herbarium') {
    // An herbarium sheet per item, its pressed leaf taped on, the item's icon
    // on the label in the corner; the words under each.
    objectRow({ base: 0.66, aspect: 0.74, wFrac: 0.86, keepAspect: true, hOf: function (i) { return [0.94, 1, 0.9, 0.97, 0.92, 0.98][i % 6]; }, extra: function (i) { return { motif: 'herb-sheet', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.76, mm.y + mm.h * 0.86, Math.min(mm.w * 0.14, mm.h * 0.1)]; } });
  } else if (fam === 'layer-cake') {
    // A layer cake on its stand: a tier per item from the bottom up, a cherry
    // on the top one, the words beside each tier.
    var lcSt = objectStack({ col: 0.36, colX: 0.05, top: 0.17, bot: 0.9, wOf: function (i) { return 1 - 0.46 * (n > 1 ? i / (n - 1) : 0); }, extra: function (i) { return { motif: 'cake-tier', k: i, crown: i === n - 1 }; } });
    node('motif', lcSt.colX - lcSt.colW * 0.06, lcSt.bot, lcSt.colW * 1.12, bh * 0.09, 'none', {}, -1, { motif: 'cake-stand', item: -1 });
  } else if (fam === 'mugs') {
    // A steaming cup per item on its saucer — an espresso, a mug, a teacup,
    // a latte glass, a hot chocolate; the words, with the icon, under each.
    objectRow({ base: 0.64, aspect: 1.05, wFrac: 0.86, keepAspect: true, cardIcon: true, hOf: function (i) { return [0.7, 0.92, 0.78, 1, 0.86, 0.84][i % 6]; }, extra: function (i, it) { return { motif: 'cup', k: { espresso: 0, mug: 1, tea: 2, latte: 3, choc: 4 }[kindFromIcon(it, i, [['tea', ['leaf', 'tea', 'plant', 'flower']], ['latte', ['drop', 'milk', 'ice', 'glass', 'snowflake']], ['choc', ['cookie', 'cake', 'chocolate', 'candy', 'heart', 'cooking']], ['espresso', ['coffee', 'lightning', 'timer', 'clock', 'sun']], ['mug', ['mug', 'briefcase', 'laptop', 'book']]], ['mug', 'espresso', 'tea', 'latte', 'choc'])] }; } });
    scene = { kind: 'table', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.64 };
  } else if (fam === 'desks') {
    // A desk per item, its screen showing the item's icon, its lamp and its
    // chair; the words under each.
    objectRow({ base: 0.66, aspect: 1.12, wFrac: 0.94, keepAspect: true, hOf: function () { return 0.96; }, extra: function (i) { return { motif: 'desk', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.27, Math.min(mm.w * 0.16, mm.h * 0.15)]; } });
  } else if (fam === 'corkboard') {
    // A cork board: a paper note per item pinned on it, the words on the
    // note; the notes a little askew, as people put them up.
    var cbC = n <= 3 ? n : Math.ceil(n / 2), cbR = Math.ceil(n / cbC), cbPad = Math.min(bw, bh) * 0.07, cbG = u * 1.4;
    var cbNw = (bw - cbPad * 2 - cbG * (cbC - 1)) / cbC, cbNh = Math.min((bh - cbPad * 2 - cbG * (cbR - 1)) / cbR, cbNw * 0.9), cbY0 = by + (bh - (cbNh * cbR + cbG * (cbR - 1))) / 2;
    var cbNotes = items.map(function (it, i) {
      var r = Math.floor(i / cbC), inRow = Math.min(cbC, n - r * cbC), x0 = bx + (bw - (cbNw * inRow + cbG * (inRow - 1))) / 2;
      return [x0 + (i - r * cbC) * (cbNw + cbG), cbY0 + r * (cbNh + cbG), cbNw, cbNh];
    });
    node('motif', bx, by, bw, bh, 'none', {}, -1, { motif: 'corkboard', item: -1, notes: cbNotes.map(function (q) { return [(q[0] - bx) / bw, (q[1] - by) / bh, q[2] / bw, q[3] / bh]; }) });
    cbNotes.forEach(function (q, i) { node('card', q[0] + q[2] * 0.08, q[1] + q[3] * 0.2, q[2] * 0.84, q[3] * 0.74, 'card', runs(items[i], { icon: true }), i, { plain: true, align: 'left', valign: 'start' }); });
  } else if (fam === 'fireworks') {
    // A firework over the town: a burst per item in its colour, its trail
    // rising from the roofs; the words under the town.
    var fwH = bh * 0.62, fwSlot = bw / n;
    node('motif', bx, by, bw, fwH, 'none', {}, -1, { motif: 'fireworks', item: -1, bursts: n });
    items.forEach(function (it, i) {
      node('card', bx + fwSlot * i + u * 0.2, by + fwH + u * 1.2, fwSlot - u * 0.4, bh - fwH - u * 1.2, 'card', runs(it, { icon: true }), i, { plain: true, valign: 'start' });
    });
  } else if (fam === 'market-stalls') {
    // A market stall per item under its striped awning, its sign with the
    // item's icon, the counter full; the words under each.
    objectRow({ base: 0.66, aspect: 0.9, wFrac: 0.94, keepAspect: true, hOf: function () { return 0.98; }, extra: function (i) { return { motif: 'stall', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.085, Math.min(mm.w * 0.12, mm.h * 0.1)]; } });
    scene = { kind: 'street', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.66 };
  } else if (fam === 'vehicles') {
    // A vehicle per item, chosen from its icon (a bicycle for a bicycle, a
    // bus for a bus), on the road; the words, with the icon, under each.
    var vhKinds = items.map(function (it, i) { return kindFromIcon(it, i, [['bike', ['bicycle', 'bike', 'velo']], ['bus', ['bus', 'van']], ['tram', ['train', 'tram', 'subway', 'metro']], ['plane', ['airplane', 'plane', 'flight']], ['boat', ['boat', 'ship', 'sailboat', 'anchor', 'ferry']], ['scooter', ['scooter', 'moped', 'motorcycle']], ['walk', ['walk', 'person', 'footprints', 'sneaker']], ['car', ['car', 'taxi', 'jeep']]], ['car', 'bike', 'bus', 'tram', 'scooter', 'walk']); });
    var vhAsp = { bike: 1.55, car: 1.9, bus: 2.3, tram: 2.5, plane: 2.1, boat: 1.8, scooter: 1.3, walk: 0.55 };
    objectRow({ base: 0.62, aspectOf: function (i) { return vhAsp[vhKinds[i]]; }, wFrac: 0.94, keepAspect: true, cardIcon: true, hOf: function (i) { return { bike: 0.62, car: 0.56, bus: 0.66, tram: 0.66, plane: 0.62, boat: 0.66, scooter: 0.7, walk: 0.98 }[vhKinds[i]]; }, extra: function (i) { return { motif: 'vehicle', sort: vhKinds[i], fit: vhAsp[vhKinds[i]] }; } });
    scene = { kind: 'street', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.62 };
  } else if (fam === 'sailboats') {
    // A sailboat per item on the sea, its mainsail in its colour with the
    // item's icon; the words under the waves.
    objectRow({ base: 0.62, aspect: 0.86, wFrac: 0.86, keepAspect: true, hOf: function (i) { return [1, 0.86, 0.94, 0.8, 0.9, 0.84][i % 6]; }, extra: function (i) { return { motif: 'sailboat', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.36, mm.y + mm.h * 0.5, Math.min(mm.w * 0.17, mm.h * 0.13)]; } });
    scene = { kind: 'sea', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.62 };
  } else if (fam === 'server-rack') {
    // A server rack: a unit per item from the bottom up, its lights and its
    // drives, the words beside each unit.
    node('motif', bx + bw * 0.05, by + bh * 0.02, bw * 0.34, bh * 0.97, 'none', {}, -1, { motif: 'rack', item: -1 });
    objectStack({ col: 0.3, colX: 0.07, top: 0.07, bot: 0.9, extra: function (i) { return { motif: 'rack-unit', k: i }; } });
  } else if (fam === 'chat-bubbles') {
    // A conversation: a speech bubble per item, left and right in turn, its
    // avatar with the item's icon beside it, the words in the bubble.
    var chG = u * 0.9, chRh = Math.min(u * 9.5, (bh - chG * (n - 1)) / n), chTop = by + (bh - (chRh * n + chG * (n - 1))) / 2, chA = Math.min(chRh * 0.72, u * 5.2), chBw = Math.min(bw * 0.66, bw - chA * 2 - u * 3);
    items.forEach(function (it, i) {
      var y = chTop + i * (chRh + chG), left = i % 2 === 0, ax = left ? bx : bx + bw - chA, bxx = left ? bx + chA + u * 1.2 : bx + bw - chA - u * 1.2 - chBw;
      node('motif', ax, y + chRh - chA, chA, chA, 'none', {}, i, { motif: 'avatar', item: i });
      if (it.icon) node('icon', ax + chA * 0.22, y + chRh - chA * 0.78, chA * 0.56, chA * 0.56, 'none', { icon: it.icon, on: true }, i, {});
      node('motif', bxx, y, chBw, chRh, 'none', {}, i, { motif: 'bubble', item: i, left: left });
      node('card', bxx + chBw * 0.05, y + chRh * 0.08, chBw * 0.9, chRh * 0.84, 'card', runs(it, {}), i, { plain: true, align: left ? 'left' : 'right' });
    });
  } else if (fam === 'rooms') {
    // A house cut open: a furnished room per item, the first half down the
    // left, the rest down the right, each caption beside its room.
    var rmD = Math.min(bh, bw * 0.46), rmX = bx + (bw - rmD) / 2, rmY = by + (bh - rmD) / 2;
    var rmL = Math.ceil(n / 2), rmCw = rmX - bx - u * 2.4, rmG = u * 0.8, rmKinds = [];
    [[0, rmL], [rmL, n]].forEach(function (side, sd) {
      var cnt = side[1] - side[0], rowH = 0.64 / rmL;
      for (var k = side[0]; k < side[1]; k++) {
        var r = k - side[0], cyF = 0.32 + rowH * (r + 0.5), cy = rmY + rmD * cyF, rh = Math.min(u * 9, rmD * rowH * 0.96);
        var tx = sd === 0 ? bx : rmX + rmD + u * 2.4;
        node('card', tx, cy - rh / 2, rmCw, rh, 'card', runs(items[k], { icon: true }), k, { plain: true, align: sd === 0 ? 'right' : 'left' });
        var edge = sd === 0 ? tx + rmCw + u * 0.4 : tx - u * 0.4, rp = [rmX + rmD * (sd === 0 ? 0.2 : 0.8), cy];
        links.push({ points: [rp, [edge + (sd === 0 ? u * 1.2 : -u * 1.2), cy], [edge, cy]], arrow: false, over: true, dotStart: true, tone: k });
      }
    });
    items.forEach(function (it, i) { rmKinds.push(kindFromIcon(it, i, [['sofa', ['couch', 'armchair', 'television', 'sofa']], ['kitchen', ['cooking', 'fork', 'knife', 'bowl', 'chef', 'oven']], ['bed', ['bed', 'moon']], ['bath', ['bath', 'shower', 'toilet', 'drop']], ['desk', ['desk', 'laptop', 'computer', 'book']], ['toys', ['puzzle', 'baby', 'game', 'toy', 'smiley']]], ['sofa', 'kitchen', 'bed', 'bath', 'desk', 'toys'])); });
    node('motif', rmX, rmY, rmD, rmD, 'none', {}, -1, { motif: 'house-cut', item: -1, left: rmL, kinds: rmKinds });
  } else if (fam === 'doors') {
    // A front door per item in its colour, its frame, its step and its
    // doormat, a plate above with the item's icon; the words under each.
    objectRow({ base: 0.66, aspect: 0.6, wFrac: 0.72, keepAspect: true, hOf: function () { return 0.98; }, extra: function (i) { return { motif: 'door', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.08, Math.min(mm.w * 0.18, mm.h * 0.1)]; } });
    scene = { kind: 'street', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.66 };
  } else if (fam === 'rubber-stamps') {
    // A rubber stamp per item standing beside its print on a sheet, the print
    // in its colour around the item's icon; the words under each.
    objectRow({ base: 0.62, aspect: 1.2, wFrac: 0.94, keepAspect: true, hOf: function () { return 0.9; }, extra: function (i) { return { motif: 'stamp', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.66, mm.y + mm.h * 0.68, Math.min(mm.w * 0.17, mm.h * 0.2)]; } });
    scene = { kind: 'table', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.62 };
  } else if (fam === 'filing-cabinet') {
    // A filing cabinet: a drawer per item from the top down, the top one open
    // on its folders, the words beside each drawer.
    var fcW = Math.min(bw * 0.3, bh * 0.66), fcX = bx + bw * 0.04, fcTop = by + bh * 0.02, fcH = bh * 0.97;
    node('motif', fcX, fcTop, fcW, fcH, 'none', {}, -1, { motif: 'cabinet', item: -1, rows: n });
    var fcRow = fcH * 0.82 / n, fcTx = fcX + fcW + u * 3;
    items.forEach(function (it, i) {
      var ry = fcTop + fcH * 0.12 + fcRow * (i + 0.5);
      node('card', fcTx, ry - fcRow * 0.46, bx + bw - fcTx, fcRow * 0.92, 'card', runs(it, { icon: true }), i, { plain: true, align: 'left' });
      links.push({ points: [[fcX + fcW * 0.9, ry], [fcTx - u * 0.6, ry]], arrow: false, dotted: true, tone: i });
    });
  } else if (fam === 'balls') {
    // A ball per item, chosen from its icon (a football, a basketball, a
    // tennis ball…), on the grass; the words, with the icon, under each.
    var blKinds = items.map(function (it, i) { return kindFromIcon(it, i, [['soccer', ['soccer', 'football']], ['basket', ['basketball']], ['tennis', ['tennis', 'racquet', 'ping-pong', 'badminton']], ['volley', ['volleyball']], ['rugby', ['rugby', 'american']], ['baseball', ['baseball']]], ['soccer', 'basket', 'tennis', 'volley', 'rugby', 'baseball']); });
    objectRow({ base: 0.64, aspect: 1, wFrac: 0.66, keepAspect: true, cardIcon: true, hOf: function (i) { return { soccer: 0.8, basket: 0.86, tennis: 0.5, volley: 0.78, rugby: 0.7, baseball: 0.52 }[blKinds[i]]; }, extra: function (i) { return { motif: 'ball', sort: blKinds[i] }; } });
    scene = { kind: 'ground', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.64 };
  } else if (fam === 'jerseys') {
    // A jersey per item on its hanger along the rail, in its colour with its
    // stripes, the item's icon on the chest; the words under each.
    var jyRow = objectRow({ base: 0.68, aspect: 0.86, wFrac: 0.86, keepAspect: true, hOf: function () { return 0.94; }, extra: function (i) { return { motif: 'jersey', k: i }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.52, Math.min(mm.w * 0.2, mm.h * 0.18)]; } });
    var jyTop = jyRow.placed.length ? jyRow.placed[0].y : by;
    node('motif', bx, jyTop - u * 0.6, bw, u * 1.4, 'none', {}, -1, { motif: 'rail', item: -1 });
  } else if (fam === 'kites') {
    // Kites in the sky, one per item, its sail in its colour with the icon,
    // its bow tail, its string running down to its words.
    var ktBase = by + bh * 0.66, ktSlot = bw / n;
    node('motif', bx, by, bw, ktBase - by, 'none', {}, -1, { motif: 'sky', item: -1 });
    items.forEach(function (it, i) {
      var s = Math.min(ktSlot * 0.62, bh * 0.3), cx = bx + ktSlot * (i + 0.5) + ((i % 2) ? ktSlot * 0.08 : -ktSlot * 0.06), top = by + bh * [0.03, 0.12, 0.06, 0.15, 0.04, 0.1][i % 6];
      node('motif', cx - s / 2, top, s, ktBase - top, 'none', {}, i, { motif: 'kite', item: i, k: i, s: s, dx: bx + ktSlot * (i + 0.5) - (cx - s / 2) });
      if (it.icon) node('icon', cx - s * 0.13, top + s * 0.5 - s * 0.13, s * 0.26, s * 0.26, 'none', { icon: it.icon, on: true }, i, {});
      node('card', bx + ktSlot * i + u * 0.2, ktBase + u * 1.2, ktSlot - u * 0.4, by + bh - ktBase - u * 1.2, 'card', runs(it, {}), i, { plain: true, valign: 'start' });
    });
  } else if (fam === 'stacking-rings') {
    // A stacking-ring toy: a ring per item from the widest at the bottom, the
    // pole through them, a ball on top, the words beside each ring.
    var srColW = bw * 0.32, srColX = bx + bw * 0.06, srTop = by + bh * 0.16, srBot = by + bh * 0.88;
    node('motif', srColX, by + bh * 0.04, srColW, bh * 0.94, 'none', {}, -1, { motif: 'ring-pole', item: -1, top: (srTop - by - bh * 0.04) / (bh * 0.94), bot: (srBot - by - bh * 0.04) / (bh * 0.94) });
    objectStack({ col: 0.32, colX: 0.06, top: 0.16, bot: 0.88, wOf: function (i) { return 1 - 0.5 * (n > 1 ? i / (n - 1) : 0); }, extra: function (i) { return { motif: 'stack-ring', k: i }; } });
  } else if (fam === 'tractor') {
    // A tractor pulling a trailer per item — hay, crates, grain, pumpkins —
    // along the track; the words under each trailer.
    var trBase = by + bh * 0.62, trTw = Math.min(bw * 0.26, (trBase - by) * 1.3), trSlot = (bw - trTw) / n, trTh = Math.min(trBase - by - u, trTw * 0.86);
    node('motif', bx, trBase - trTh, trTw, trTh, 'none', {}, -1, { motif: 'tractor', item: -1 });
    items.forEach(function (it, i) {
      var x = bx + trTw + trSlot * i, th = Math.min(trTh * 0.78, trSlot * 0.62);
      node('motif', x, trBase - th, trSlot, th, 'none', {}, i, { motif: 'trailer', item: i, k: i });
      node('card', x + u * 0.2, trBase + u * 1.5, trSlot - u * 0.4, by + bh - trBase - u * 1.5, 'card', runs(it, { icon: true }), i, { plain: true, valign: 'start' });
    });
    scene = { kind: 'ground', x: bx, y: by, w: bw, h: bh, base: trBase };
  } else if (fam === 'silos') {
    // A grain silo per item, its corrugated walls and its ladder, as tall as
    // its figure when every item has one; the words, with the icon, under each.
    var slVals = items.map(function (it) { return typeof it.value === 'number' && it.value > 0 ? it.value : null; });
    var slUse = slVals.every(function (v) { return v != null; }), slMax = Math.max.apply(null, slVals.map(function (v) { return v || 0; }).concat([1]));
    objectRow({ base: 0.66, aspect: 0.48, wFrac: 0.62, cardIcon: true, hOf: function (i) { return slUse ? 0.36 + 0.64 * slVals[i] / slMax : [0.86, 1, 0.78, 0.94, 0.82, 0.9][i % 6]; }, extra: function (i) { return { motif: 'silo', k: i }; } });
    scene = { kind: 'ground', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.66 };
  } else if (fam === 'pegboard') {
    // A pegboard: a tool per item, chosen from its icon, hanging in its
    // painted outline; the words under the board.
    var pbH = bh * 0.62, pbSlot = bw / n;
    node('motif', bx, by, bw, pbH, 'none', {}, -1, { motif: 'pegboard', item: -1, tools: items.map(function (it, i) { return kindFromIcon(it, i, [['wrench', ['wrench', 'gear', 'engine']], ['hammer', ['hammer', 'nail']], ['screwdriver', ['screwdriver']], ['pliers', ['plug', 'lightning', 'electric', 'pliers', 'cable']], ['saw', ['saw', 'tree', 'wood', 'axe']], ['tape', ['ruler', 'measure', 'tape', 'compass']]], ['wrench', 'hammer', 'screwdriver', 'pliers', 'saw', 'tape']); }) });
    items.forEach(function (it, i) {
      node('card', bx + pbSlot * i + u * 0.2, by + pbH + u * 1.2, pbSlot - u * 0.4, bh - pbH - u * 1.2, 'card', runs(it, { icon: true }), i, { plain: true, valign: 'start' });
    });
  } else if (fam === 'pipeline') {
    // A pipeline: a valve per item in its colour with its gauge, the flow
    // running to the tank; the words under each valve.
    var ppH = bh * 0.56, ppTank = Math.min(bw * 0.14, ppH * 0.7), ppSlot = (bw - ppTank) / n;
    node('motif', bx, by, bw, ppH, 'none', {}, -1, { motif: 'pipeline', item: -1, valves: n, tank: ppTank / bw });
    items.forEach(function (it, i) {
      node('card', bx + ppSlot * i + u * 0.2, by + ppH + u * 1.2, ppSlot - u * 0.4, bh - ppH - u * 1.2, 'card', runs(it, { icon: true }), i, { plain: true, valign: 'start' });
    });
  } else if (fam === 'safety-gear') {
    // A piece of protective gear per item, chosen from its icon — a hard hat,
    // goggles, ear defenders, gloves, a vest, boots; the words under each.
    var sgKinds = items.map(function (it, i) { return kindFromIcon(it, i, [['helmet', ['hard-hat', 'helmet', 'hard']], ['goggles', ['eyeglasses', 'eye', 'goggles', 'sunglasses']], ['ears', ['ear', 'headphones', 'speaker']], ['gloves', ['hand', 'glove']], ['vest', ['t-shirt', 'vest', 'shirt']], ['boots', ['sneaker', 'boot', 'shoe', 'footprints']], ['mask', ['mask', 'wind', 'virus']]], ['helmet', 'goggles', 'gloves', 'vest', 'boots', 'ears']); });
    objectRow({ base: 0.64, aspect: 1.1, wFrac: 0.84, keepAspect: true, cardIcon: true, hOf: function (i) { return { helmet: 0.72, goggles: 0.5, ears: 0.8, gloves: 0.86, vest: 0.98, boots: 0.74, mask: 0.6 }[sgKinds[i]]; }, extra: function (i) { return { motif: 'ppe', sort: sgKinds[i] }; } });
  } else if (fam === 'padlocks') {
    // A padlock per item — keyed, with a dial, with code wheels — its body in
    // its colour with the item's icon; the words under each.
    objectRow({ base: 0.66, aspect: 0.72, wFrac: 0.6, keepAspect: true, hOf: function (i) { return [1, 0.88, 0.94, 0.84, 0.97, 0.9][i % 6]; }, extra: function (i) { return { motif: 'padlock', k: i % 3 }; }, icon: function (mm) { return [mm.x + mm.w * 0.5, mm.y + mm.h * 0.62, Math.min(mm.w * 0.3, mm.h * 0.2)]; } });
  } else if (fam === 'instruments') {
    // A musical instrument per item, chosen from its icon — a guitar, a
    // violin, a trumpet, a drum, a keyboard, a saxophone; the words under each.
    var inKinds = items.map(function (it, i) { return kindFromIcon(it, i, [['guitar', ['guitar']], ['piano', ['piano', 'keyboard']], ['trumpet', ['megaphone', 'trumpet', 'horn', 'brass']], ['drum', ['drum', 'metronome']], ['sax', ['saxophone', 'sax', 'jazz']], ['violin', ['violin', 'music-note', 'cello']]], ['guitar', 'violin', 'trumpet', 'drum', 'piano', 'sax']); });
    var inAsp = { guitar: 0.42, violin: 0.4, trumpet: 2, drum: 1.05, piano: 1.9, sax: 0.5 };
    objectRow({ base: 0.66, aspectOf: function (i) { return inAsp[inKinds[i]]; }, wFrac: 0.86, keepAspect: true, cardIcon: true, hOf: function (i) { return { guitar: 1, violin: 0.9, trumpet: 0.46, drum: 0.6, piano: 0.56, sax: 0.98 }[inKinds[i]]; }, extra: function (i) { return { motif: 'instrument', sort: inKinds[i] }; } });
  } else if (fam === 'pedestals') {
    // A white plinth per item under its spotlight, a work on it in the item's
    // colour — a vase, a bust, a sculpture; the words under each.
    objectRow({ base: 0.68, aspect: 0.5, wFrac: 0.62, cardIcon: true, hOf: function (i) { return [0.92, 1, 0.84, 0.96, 0.88, 0.94][i % 6]; }, extra: function (i) { return { motif: 'pedestal', k: i }; } });
  } else if (fam === 'donation-boxes') {
    // An open cardboard box per item, filled with what it collects, a heart
    // sticker in its colour with the item's icon; the words under each.
    var dbKinds = items.map(function (it, i) { return kindFromIcon(it, i, [['clothes', ['t-shirt', 'shirt', 'coat', 'hoodie', 'dress']], ['tins', ['bowl', 'food', 'cooking', 'can', 'carrot', 'fork']], ['books', ['book', 'notebook', 'student']], ['toys', ['puzzle', 'teddy', 'toy', 'game', 'baby']], ['bread', ['bread', 'basket', 'cookie']], ['hygiene', ['drop', 'soap', 'toilet', 'tooth', 'hand-soap']]], ['clothes', 'tins', 'books', 'toys', 'bread', 'hygiene']); });
    objectRow({ base: 0.66, aspect: 1.05, wFrac: 0.86, keepAspect: true, hOf: function () { return 0.9; }, extra: function (i) { return { motif: 'donation', sort: dbKinds[i] }; }, icon: function (mm) { return [mm.x + mm.w * 0.39, mm.y + mm.h * 0.765, Math.min(mm.w * 0.14, mm.h * 0.14)]; } });
  } else if (fam === 'round-table') {
    // A round table seen from above: a chair per item in its colour with its
    // icon, half the captions on each side, each led from its chair.
    var rtD = Math.min(bh, bw * 0.44), rtX = bx + (bw - rtD) / 2, rtY = by + (bh - rtD) / 2;
    var rtL = Math.ceil(n / 2), rtCw = rtX - bx - u * 2.4, rtG = u * 0.8, rtSeats = [];
    [[0, rtL], [rtL, n]].forEach(function (side, sd) {
      var cnt = side[1] - side[0], rh = Math.min(u * 9, (bh - rtG * (cnt - 1)) / Math.max(1, cnt)), top = by + (bh - (rh * cnt + rtG * (cnt - 1))) / 2;
      for (var k = side[0]; k < side[1]; k++) {
        var r = k - side[0], ty = top + r * (rh + rtG), cy = ty + rh / 2, tx = sd === 0 ? bx : rtX + rtD + u * 2.4;
        // the left side runs top to bottom on the left arc, the right side top to bottom on the right arc
        var a = sd === 0 ? Math.PI * (1.5 - (r + 0.5) / cnt) : Math.PI * (-0.5 + (r + 0.5) / cnt);
        var sx = 0.5 + Math.cos(a) * 0.4, sy = 0.5 + Math.sin(a) * 0.4;
        rtSeats[k] = [sx, sy, a];
        node('card', tx, ty, rtCw, rh, 'card', runs(items[k], {}), k, { plain: true, align: sd === 0 ? 'right' : 'left' });
        var edge = sd === 0 ? tx + rtCw + u * 0.4 : tx - u * 0.4, sp = [rtX + rtD * (0.5 + Math.cos(a) * 0.47), rtY + rtD * (0.5 + Math.sin(a) * 0.47)];
        links.push({ points: [sp, [edge + (sd === 0 ? u * 1.2 : -u * 1.2), cy], [edge, cy]], arrow: false, over: true, tone: k });
      }
    });
    node('motif', rtX, rtY, rtD, rtD, 'none', {}, -1, { motif: 'round-table', item: -1, seats: rtSeats });
    items.forEach(function (it, i) { if (it.icon) { var q = rtSeats[i], s = rtD * 0.075; node('icon', rtX + rtD * q[0] - s / 2, rtY + rtD * q[1] - s / 2, s, s, 'none', { icon: it.icon, on: true }, i, {}); } });
  } else if (fam === 'first-aid') {
    // A first-aid case, open: the lid up behind, one thing per item in its
    // compartments, the front of the case over their feet.
    var faKinds = ['roll', 'pills', 'thermo', 'plaster', 'gel', 'scissors'];
    var fa = objectRow({ base: 0.7, top: bh * 0.2, hOf: function (i) { return [0.86, 0.78, 0.98, 0.6, 0.9, 0.7][i % 6]; }, aspect: 0.82, wFrac: 0.74, extra: function (i) { return { motif: 'kit', k: faKinds[i % faKinds.length] }; }, gap: 2.2 });
    var faX = bx + u * 0.4, faW = bw - u * 0.8, faFront = bh * 0.13;
    node('motif', faX, fa.base - faFront * 0.6, faW, faFront, 'none', {}, -1, { motif: 'kit-front', item: -1 });
    scene = { kind: 'kit', x: faX, y: by, w: faW, h: bh, top: by + u * 0.2, base: fa.base, lid: 0.26 };
  } else if (fam === 'books') {
    // A pile of books, the first at the bottom: each book's spine in its ink,
    // the words beside it, an apple and a pencil on the top one.
    var bk = objectStack({ col: 0.38, top: 0.16, hOf: function (i) { return 0.9 + ((i * 37) % 5) * 0.08; }, wOf: function (i) { return 0.84 + ((i * 53) % 4) * 0.05; }, dx: function (i) { return (((i * 29) % 5) - 2) * 0.025; }, extra: function (i) { return { motif: 'book', k: i }; } });
    var bTop = bk.pieces[bk.pieces.length - 1];
    node('motif', bTop.x + bTop.w * 0.08, by + bh * 0.02, bTop.w * 0.84, bTop.y - by - bh * 0.02, 'none', {}, -1, { motif: 'book-top', item: -1 });
  } else if (fam === 'coins') {
    // Stacks of coins that rise: the first the lowest, a coin per step of
    // height, the words under each stack; a piggy bank where there is room.
    var vals = items.map(function (it) { return typeof it.value === 'number' && it.value > 0 ? it.value : null; });
    var useVals = vals.every(function (v) { return v != null; }), vmax = Math.max.apply(null, vals.map(function (v) { return v || 0; }).concat([1]));
    objectRow({ base: 0.66, hOf: function (i) { return useVals ? 0.22 + 0.78 * vals[i] / vmax : 0.3 + 0.7 * (n > 1 ? i / (n - 1) : 1); }, aspect: 0.62, wFrac: 0.62, extra: function () { return { motif: 'coins' }; } });
    scene = { kind: 'table', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.66 };
  } else if (fam === 'recycling') {
    // A row of sorting bins on the pavement, a bin per item, its icon on the
    // bin's label and its words under it.
    objectRow({ base: 0.66, aspect: 0.72, wFrac: 0.66, hOf: function () { return 0.92; }, extra: function () { return { motif: 'bin' }; }, icon: function (m) { return [m.x + m.w * 0.5, m.y + m.h * 0.56, Math.min(m.w, m.h) * 0.26]; } });
    scene = { kind: 'street', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.66 };
  } else if (fam === 'jars') {
    // Jars on the shelves of a pantry, a jar per item, its words on the
    // jar's own paper label; two shelves past four jars.
    var jRows = n > 4 ? 2 : 1, jPer = Math.ceil(n / jRows), jRowH = bh / jRows, jSlot = bw / jPer;
    var shelves = [];
    items.forEach(function (it, i) {
      var r = Math.floor(i / jPer), k = i - r * jPer, cnt = r === jRows - 1 ? n - r * jPer : jPer;
      var slot = bw / cnt, cx = bx + slot * (k + 0.5), base = by + jRowH * (r + 1) - u * 1.2;
      var jh = jRowH - u * 2.2, jw = Math.min(slot * 0.78, jh * 0.78);
      var m = node('motif', cx - jw / 2, base - jh, jw, jh, 'none', {}, i, { motif: 'jar', item: i, level: 0.35 + 0.45 * (((i * 47) % 7) / 6) });
      node('card', m.x + jw * 0.12, m.y + jh * 0.42, jw * 0.76, jh * 0.44, 'card', runs(it, { noDetail: jh < u * 9 }), i, { plate: true });
      if (k === 0) shelves.push(base);
    });
    scene = { kind: 'shelves', x: bx, y: by, w: bw, h: bh, shelves: shelves };
  } else if (fam === 'ladder') {
    // A ladder leaning on a wall, a rung per item from the bottom up, a
    // pennant at its top; each rung's words to its right.
    var ldX = bx + bw * 0.06, ldW = bw * 0.2, ldTop = by + bh * 0.06, ldBot = by + bh * 0.98;
    node('motif', ldX, ldTop, ldW, ldBot - ldTop, 'none', {}, -1, { motif: 'ladder', item: -1, rungs: n });
    var ldStep = (ldBot - ldTop) * 0.86 / n, ldTx = ldX + ldW + u * 3.2;
    items.forEach(function (it, i) {
      var ry = ldBot - (ldBot - ldTop) * 0.06 - ldStep * (i + 0.5);
      var lean = (ldBot - ry) / (ldBot - ldTop) * ldW * 0.28, rx = ldX + ldW * 0.82 + lean - ldW * 0.28 + ldW * 0.06;
      var d = Math.min(u * 2.2, ldStep * 0.6);
      dot(rx - d / 2, ry - d / 2, d, i, { icon: '' });
      var th = Math.max(u * 2.4, ldStep);
      node('card', ldTx, Math.max(by, Math.min(by + bh - th, ry - th / 2)), bx + bw - ldTx, th, 'card', runs(it, { icon: true }), i, { plain: true, align: 'left' });
      links.push({ points: [[rx + d / 2 + u * 0.2, ry], [ldTx - u * 0.6, ry]], arrow: false, dotted: true, tone: i });
    });
    scene = { kind: 'climb', x: bx, y: by, w: bw, h: bh, base: ldBot, top: ldTop, col: ldX + ldW * 1.25 - bx };
  } else if (fam === 'tickets') {
    // Separate tickets, not a strip: room between them, each a little higher
    // or lower than the last, each with its own shadow.
    var tkGap = Math.max(u * 1.8, bw * 0.035), tkW = (bw - tkGap * (n - 1)) / n, tkH = Math.min(bh * 0.56, tkW * 0.72);
    var tkOff = Math.max(0, Math.min(u * 1.4, (bh - tkH) / 2 - u * 1.2)), tkY0 = by + (bh - tkH) / 2;
    items.forEach(function (it, i) {
      var x0 = bx + (tkW + tkGap) * i, y0 = tkY0 + (i % 2 ? tkOff : -tkOff);
      node('motif', x0, y0, tkW, tkH, 'none', {}, i, { motif: 'ticket', item: i });
      node('card', x0 + tkW * 0.3, y0 + tkH * 0.16, tkW * 0.64, tkH * 0.68, 'card', runs(it, {}), i, { onFill: true, align: 'left', pad: u * 0.3, padY: u * 0.2 });
    });
    scene = { kind: 'ground', x: bx, y: by, w: bw, h: bh, base: tkY0 + tkH + tkOff + u * 2 };
  } else if (fam === 'bus-line') {
    // A bus line anyone reads as one: a road across the page with the bus on
    // it, a bus stop per item on the pavement — a post and a sign in the
    // item's ink with its number — and each stop's words under the road.
    var blRoadY = by + bh * 0.5, blRoadH = Math.max(u * 2.4, bh * 0.1), blBusW = Math.min(bw * 0.2, bh * 0.5), blBusH = blBusW * 0.56;
    var blX0 = bx + blBusW + u * 1.6, blStep = (bx + bw - blX0) / n;
    node('motif', bx + u * 0.3, blRoadY + blRoadH * 0.62 - blBusH, blBusW, blBusH, 'none', {}, -1, { motif: 'bus', item: -1 });
    var blPostH = Math.min(bh * 0.42, blRoadY - by - u * 0.4), blPostW = Math.min(blStep * 0.46, blPostH * 0.44);
    items.forEach(function (it, i) {
      var cx = blX0 + blStep * (i + 0.5);
      node('motif', cx - blPostW / 2, blRoadY - blPostH, blPostW, blPostH, 'none', {}, i, { motif: 'stop', item: i });
      var d = Math.min(blPostW * 0.58, u * 2.6);
      dot(cx - d / 2, blRoadY - blPostH + blPostW * 0.42 - d / 2, d, i, { icon: '' });
      var ly = blRoadY + blRoadH + u * 1.2;
      node('card', cx - blStep * 0.48, ly, blStep * 0.96, by + bh - ly, 'card', runs(it, { icon: true }), i, { plain: true, valign: 'start' });
    });
    scene = { kind: 'busroad', x: bx, y: by, w: bw, h: bh, road: blRoadY, rh: blRoadH };
  } else if (fam === 'rocket') {
    // A rocket built by stages, the first item the booster at the bottom,
    // the last the nose; flame and smoke under it, stars around.
    objectStack({ col: 0.24, colX: 0.16, top: 0.04, bot: 0.82, hOf: function (i) { return i === 0 ? 1.25 : i === n - 1 ? 1.15 : 1; }, wOf: function (i) { return i === 0 ? 1 : 0.62; }, extra: function (i) { return { motif: 'rocket', k: i === 0 ? 'base' : i === n - 1 ? 'nose' : 'mid', porthole: i === n - 2 }; } });
    scene = { kind: 'space', x: bx, y: by, w: bw, h: bh, cx: bx + bw * 0.28, base: by + bh * 0.82 };
  } else if (fam === 'house') {
    // A house built from the ground: the first item the foundations, the
    // last the roof, a floor per item between; each one's words beside it.
    objectStack({ col: 0.36, top: 0.03, bot: 0.92, hOf: function (i) { return i === 0 ? 0.55 : i === n - 1 ? 1.2 : 1; }, wOf: function (i) { return i === 0 ? 1.04 : i === n - 1 ? 1.12 : 1; }, anchor: function (i) { return i === n - 1 ? 0.65 : 0.5; }, extra: function (i) { return { motif: 'house', k: i === 0 ? 'base' : i === n - 1 ? 'roof' : 'floor', door: i === 1 }; } });
    scene = { kind: 'yard', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.92, colX: bx + bw * 0.06, colW: bw * 0.36 };
  } else if (fam === 'folders') {
    // A row of folders, a folder per item, its papers showing, its words on
    // the folder's front.
    var flW = bw / n;
    items.forEach(function (it, i) {
      var fw = flW - u * 0.8, fh = Math.min(bh * 0.86, fw * 1.05), fx = bx + flW * i + u * 0.4, fy = by + (bh - fh) / 2;
      node('motif', fx, fy, fw, fh, 'none', {}, i, { motif: 'folder', item: i });
      node('card', fx + fw * 0.1, fy + fh * 0.44, fw * 0.8, fh * 0.5, 'card', runs(it, { icon: true }), i, { onFill: true, valign: 'start', pad: u * 0.3, padY: u * 0.3 });
    });
  } else if (fam === 'podium') {
    // A podium: the first item on the highest step in the middle, the next
    // on either side, lower; a cup on the winner, a medal on each other step.
    var pdOrder = [], pdMid = Math.floor(n / 2);
    for (var pq = 0; pq < n; pq++) pdOrder.push(pq === 0 ? pdMid : pq % 2 ? pdMid - Math.ceil(pq / 2) : pdMid + pq / 2);
    var pdW = bw / n, pdBase = by + bh * 0.98;
    items.forEach(function (it, i) {
      var col = pdOrder[i], sh2 = bh * (0.52 - 0.09 * Math.min(4, i)), x0 = bx + pdW * col;
      node('motif', x0, pdBase - sh2, pdW, sh2, 'none', {}, i, { motif: 'step', item: i });
      node('card', x0 + u * 0.6, pdBase - sh2 + sh2 * 0.16, pdW - u * 1.2, sh2 * 0.8, 'card', runs(it, {}), i, { onFill: true, valign: 'start', pad: u * 0.3, padY: u * 0.4 });
      var tr = i === 0 ? Math.min(pdW * 0.5, bh * 0.36) : Math.min(pdW * 0.3, bh * 0.2);
      node('motif', x0 + pdW / 2 - tr / 2, pdBase - sh2 - tr - u * 0.2, tr, tr, 'none', {}, i, { motif: i === 0 ? 'trophy' : 'award', rank: i });
    });
    scene = { kind: 'confetti', x: bx, y: by, w: bw, h: bh };
  } else if (fam === 'toy-blocks') {
    // Wooden toy blocks, one per item, larger as they go, the item's icon
    // carved on the front; on a play mat.
    objectRow({ base: 0.66, uniform: true, hOf: function (i) { return 0.42 + 0.58 * (n > 1 ? i / (n - 1) : 1); }, aspect: 1, wFrac: 0.82, extra: function () { return { motif: 'block' }; }, icon: function (m) { return [m.x + m.w * 0.42, m.y + m.h * 0.6, m.w * 0.38]; } });
    scene = { kind: 'mat', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.66 };
  } else if (fam === 'beehive') {
    // A comb of hexagonal cells, a cell per item, its icon and words inside;
    // bees about it.
    var hxCols = n <= 3 ? n : Math.ceil(n / 2), hxRows = n <= 3 ? 1 : 2;
    var hxR = Math.min(bw / (hxCols * 1.75 + 0.9), bh / (hxRows * 1.62 + 0.5)), hxW = hxR * Math.sqrt(3), hxH = hxR * 2;
    var hxTotW = hxCols * hxW + (hxRows > 1 ? hxW / 2 : 0), hxX0 = bx + (bw - hxTotW) / 2, hxY0 = by + (bh - (hxRows * hxH * 0.76 + hxH * 0.24)) / 2;
    items.forEach(function (it, i) {
      var r = hxRows > 1 ? (i < hxCols ? 0 : 1) : 0, k = r ? i - hxCols : i;
      var cx = hxX0 + hxW * (k + 0.5) + (r ? hxW / 2 : 0), cy = hxY0 + hxH / 2 + r * hxH * 0.76;
      node('motif', cx - hxW / 2, cy - hxH / 2, hxW, hxH, 'none', {}, i, { motif: 'hex', item: i, drip: i === n - 1 });
      node('card', cx - hxW * 0.36, cy - hxH * 0.3, hxW * 0.72, hxH * 0.6, 'card', runs(it, { icon: true, noDetail: hxR < u * 7 }), i, { onFill: true, pad: u * 0.2, padY: u * 0.2 });
    });
    scene = { kind: 'bees', x: bx, y: by, w: bw, h: bh };
  } else if (fam === 'gears') {
    // A real train of gears: large and small in turn, every one meshing with
    // the next — the centres at the distance their teeth need (the pitch
    // circles touch), the teeth of each turned to fall in the gaps of its
    // neighbour — on a gentle zigzag, as in a movement.
    var gTb = 14, gTs = 10, gk = gTs / gTb, gdy = 0.3, gpitch = 0.91;
    var gdx = Math.sqrt(Math.pow(gpitch * (1 + gk), 2) - gdy * gdy);
    var gSpan = 1 + gdx * (n - 1) + (n % 2 ? 1 : gk), gRoom = bh * 0.64;
    var gR = Math.min((bw - u) / gSpan, gRoom / (2.1 + gdy));
    var gx0 = bx + (bw - gR * gSpan) / 2 + gR, gcy = by + (gRoom - gR * (2 + gdy)) / 2 + gR;
    var gears = items.map(function (it, i) { var big = i % 2 === 0; return { cx: gx0 + gR * gdx * i, cy: gcy + (big ? 0 : gR * gdy), R: big ? gR : gR * gk, teeth: big ? gTb : gTs, rot: 0 }; });
    for (var gq = 1; gq < gears.length; gq++) {
      var gA = gears[gq - 1], gB = gears[gq], gth = Math.atan2(gB.cy - gA.cy, gB.cx - gA.cx), gpA = 2 * Math.PI / gA.teeth, gpB = 2 * Math.PI / gB.teeth;
      var gfA = (((gth - gA.rot) / gpA) % 1 + 1) % 1;
      gB.rot = gth + Math.PI - (0.5 - gfA) * gpB;
    }
    var gLab = by + gRoom + u * 1.2;
    gears.forEach(function (g, i) {
      node('motif', g.cx - g.R, g.cy - g.R, g.R * 2, g.R * 2, 'none', {}, i, { motif: 'gear', item: i, teeth: g.teeth, rot: g.rot });
      if (items[i].icon) node('icon', g.cx - g.R * 0.22, g.cy - g.R * 0.22, g.R * 0.44, g.R * 0.44, 'none', { icon: items[i].icon, on: true }, i, {});
      var lw = gR * gdx * 0.97;
      node('card', Math.max(bx, Math.min(bx + bw - lw, g.cx - lw / 2)), gLab, lw, by + bh - gLab, 'card', runs(items[i], {}), i, { plain: true, valign: 'start' });
    });
  } else if (fam === 'road-signs') {
    // Road signs on their posts along a road, a sign per item — a triangle,
    // a disc, a square, an octagon, a diamond — the item's icon on the sign.
    var rsKinds = ['triangle', 'disc', 'square', 'octagon', 'diamond'];
    objectRow({ base: 0.64, aspect: 0.62, wFrac: 0.7, hOf: function () { return 0.96; }, extra: function (i) { return { motif: 'sign', k: rsKinds[i % rsKinds.length] }; }, icon: function (m) { return [m.x + m.w / 2, m.y + m.w * (rsKinds[m.tone % rsKinds.length] === 'triangle' ? 0.6 : 0.5), m.w * 0.36]; } });
    scene = { kind: 'road', x: bx, y: by, w: bw, h: bh, base: by + bh * 0.64 };
  } else if (fam === 'film-strip') {
    // A strip of film off its reel, a frame per item, the words in the frame.
    var fsX0 = bx + bw * 0.16, fsW = (bx + bw - fsX0) / n, fsH = Math.min(bh * 0.62, fsW * 0.95), fsY = by + (bh - fsH) / 2;
    node('motif', bx, fsY - fsH * 0.15, bw * 0.17, fsH * 1.3, 'none', {}, -1, { motif: 'reel', item: -1 });
    items.forEach(function (it, i) {
      var x0 = fsX0 + fsW * i;
      node('motif', x0 + fsW * 0.06, fsY + fsH * 0.16, fsW * 0.88, fsH * 0.68, 'none', {}, i, { motif: 'frame', item: i });
      node('card', x0 + fsW * 0.1, fsY + fsH * 0.2, fsW * 0.8, fsH * 0.6, 'card', runs(it, { icon: true }), i, { onFill: true, pad: u * 0.3, padY: u * 0.3 });
    });
    scene = { kind: 'film', x: fsX0 - u * 0.5, y: fsY, w: bx + bw - fsX0 + u * 0.5, h: fsH };
  } else if (fam === 'chain') {
    // A real chain: links seen flat and links seen edgewise in turn, each
    // passing THROUGH the next. Drawn as one piece (the motif 'chain'), so the
    // over and under of every crossing is right: drawn link by link, each was
    // simply laid on top of the last, and it read as rings, not as a chain.
    var chLw = bw / (1 + (n - 1) * 0.68), chLh = Math.min(chLw * 0.52, bh * 0.4), chDx = chLw * 0.68, chCy = by + bh * 0.08 + chLh * 0.62;
    var chLinks = items.map(function (it, i) { return chLw / 2 + chDx * i; });
    node('motif', bx, chCy - chLh * 0.62, bw, chLh * 1.24, 'none', {}, -1, { motif: 'chain', item: -1, centres: chLinks, lw: chLw, lh: chLh });
    items.forEach(function (it, i) {
      var cx = bx + chLinks[i], flat = i % 2 === 0, isz = chLh * (flat ? 0.3 : 0.26);
      if (it.icon) node('icon', cx - isz / 2, flat ? chCy - isz / 2 : chCy - chLh * 0.19 - isz - u * 0.3, isz, isz, 'none', { icon: it.icon, on: true }, i, {});
      var ly = chCy + chLh * 0.62 + u * 1.2;
      node('card', cx - chDx * 0.48, ly, chDx * 0.96, by + bh - ly, 'card', runs(it, {}), i, { plain: true, valign: 'start' });
    });
  } else if (fam === 'mountain' && comp === 'range') {
    // A range of summits, one per stage, rising to the last; the stages under
    // them, numbered, each with its words — a progression read left to right.
    var rgSlot = bw / n, rgTop = by + u * 0.4, rgBase = by + bh * (wide ? 0.5 : 0.42);
    var rgD = Math.min(u * 2.4, rgSlot * 0.3), rgDotY = rgBase + u * 0.7;
    for (var rg = 0; rg < n; rg++) {
      var rgCx = bx + rgSlot * (rg + 0.5), rgH = (rgBase - rgTop) * (0.55 + 0.45 * (n > 1 ? rg / (n - 1) : 1));
      var rgL = Math.max(bx, rgCx - rgSlot * 0.72), rgR = Math.min(bx + bw, rgCx + rgSlot * 0.72), rgPy = rgBase - rgH;
      links.push({ points: [[rgL, rgBase], [rgCx, rgPy], [rgR, rgBase]], arrow: false, fill: true, tone: rg });
      // Its flank in shade and a torn cap of snow, as the single peak has them.
      links.push({ points: [[rgCx, rgPy], [rgR, rgBase], [rgCx + (rgR - rgCx) * 0.12, rgBase]], arrow: false, fill: true, tone: rg, shade: true, nostroke: true });
      var rgA = [rgCx + (rgL - rgCx) * 0.24, rgPy + (rgBase - rgPy) * 0.24], rgB = [rgCx + (rgR - rgCx) * 0.3, rgPy + (rgBase - rgPy) * 0.3];
      links.push({ points: [[rgCx, rgPy], rgB, [rgCx + (rgB[0] - rgCx) * 0.45, rgB[1] - u * 0.45], [rgCx + (rgA[0] - rgCx) * 0.1, rgB[1] + u * 0.35], [rgCx + (rgA[0] - rgCx) * 0.55, rgA[1] - u * 0.4], rgA], arrow: false, fill: true, tone: rg, snow: true });
      dot(rgCx - rgD / 2, rgDotY, rgD, rg, { label: '' });
      var rgCy = rgDotY + rgD + u * 0.8;
      node('card', bx + rg * rgSlot + u * 0.2, rgCy, rgSlot - u * 0.4, by + bh - rgCy, 'card', runs(items[rg], { icon: true }), rg, { valign: 'start', pad: u * 0.45 });
    }
    links.push({ points: [[bx, rgBase], [bx + bw, rgBase]], arrow: false, faint: true });
    if (atl) scene = { kind: 'range', x: bx, y: by, w: bw, h: bh, top: rgTop, base: rgBase };
  } else if (fam === 'pyramid' && comp === 'side') {
    // The pyramid drawn as a triangle cut in slices, an icon on each, and the
    // words beside it, each across from its own slice.
    var psW = bw * (wide ? 0.4 : 0.46), psG = u * 0.35, psH = (bh - psG * (n - 1)) / n;
    var psCx = bx + psW / 2, psApex = psW * 0.08;
    var psWidthAt = function (y) { return psApex + (psW - psApex) * (y - by) / bh; };
    for (var ps = 0; ps < n; ps++) {
      var psY0 = by + ps * (psH + psG), psY1 = psY0 + psH, psW0 = psWidthAt(psY0), psW1 = psWidthAt(psY1);
      links.push({ points: [[psCx - psW0 / 2, psY0], [psCx + psW0 / 2, psY0], [psCx + psW1 / 2, psY1], [psCx - psW1 / 2, psY1]], arrow: false, fill: true, tone: ps });
      var psMid = (psY0 + psY1) / 2, psD = Math.min(psH * 0.62, psWidthAt(psY0) * 0.6, u * 3.2);
      dot(psCx - psD / 2, psMid - psD / 2, psD, ps, items[ps]);
      var psX = bx + psW + u * 1.6;
      node('card', psX, psY0, bx + bw - psX, psH, 'card', runs(items[ps], { value: true }), ps, { align: 'left', plain: true, valueScale: 1.15 });
      links.push({ points: [[psCx + psWidthAt(psMid) / 2 + u * 0.3, psMid], [psX - u * 0.3, psMid]], arrow: false, faint: true });
    }
  } else if (fam === 'winding-road' && comp === 's-curve') {
    // A road that runs right, turns back in one wide bend and runs left: the
    // first half of the stops above it, the second half below.
    var scTopN = Math.ceil(n / 2), scBotN = n - scTopN, scRw = Math.max(u * 1.6, Math.min(u * 2.6, bh * 0.05));
    var scD = Math.min(u * 2.2, bw / Math.max(scTopN, 1) * 0.16), scPin = scD * 2.4;
    // The text bands take what the bend leaves, and the bend keeps room for a
    // pin standing on the lower road without touching the upper one.
    var scTextH = Math.max(u * 3, Math.min(bh * 0.3, (bh - scPin * 2 - scRw * 2.5 - u * 1.4) / 2));
    var scY1 = by + scTextH + scPin + u * 0.6, scY2 = by + bh - scTextH - scRw / 2 - u * 0.8;
    var scR = (scY2 - scY1) / 2, scXr = bx + bw - scR - scRw / 2;
    var scPts = [[bx, scY1], [scXr, scY1]];
    for (var sca = 1; sca <= 24; sca++) { var scAn = -Math.PI / 2 + Math.PI * sca / 24; scPts.push([scXr + scR * Math.cos(scAn), scY1 + scR + scR * Math.sin(scAn)]); }
    scPts.push([bx, scY2]);
    links.push({ points: scPts, arrow: false, asphalt: true, width: scRw });
    var scRowW = scXr - bx;
    items.forEach(function (it, i) {
      var top = i < scTopN, k = top ? i : i - scTopN, cnt = top ? scTopN : scBotN;
      var slot = scRowW / cnt, cx = top ? bx + slot * (k + 0.5) : scXr - slot * (k + 0.5), cy = top ? scY1 : scY2;
      node('dot', cx - scD / 2, cy - scD / 2, scD, scD, 'dot', { num: String(i + 1) }, i, { shape: 'circle', pad: 0, padY: 0, pin: true, alwaysPin: true });
      var tw = slot - u * 0.6, tx = cx - tw / 2;
      if (atl) {
        var scEnd = top ? cy - scD / 2 - u * 1.6 : cy + scD / 2 + u * 1.6;
        if (top) node('card', tx, by, tw, scEnd - by, 'card', runs(it, { icon: true }), i, { plate: true, valign: 'end' });
        else node('card', tx, scEnd, tw, by + bh - scEnd, 'card', runs(it, { icon: true }), i, { plate: true, valign: 'start' });
        links.push({ points: [[cx, top ? cy - scD / 2 : cy + scD / 2], [cx, scEnd]], arrow: false, stem: true });
      } else if (top) node('card', tx, by, tw, scY1 - scPin - u * 0.6 - by, 'card', runs(it, { kicker: true, icon: true }), i, { plain: true, valign: 'end' });
      else { var by2 = scY2 + scRw / 2 + u * 0.8; node('card', tx, by2, tw, by + bh - by2, 'card', runs(it, { kicker: true, icon: true }), i, { plain: true, valign: 'start' }); }
    });
    if (atl) scene = { kind: 'land', x: bx, y: by, w: bw, h: bh, sky: scY1 - u };
  } else if (fam === 'switchback' && comp === 'vertical') {
    // A mountain road seen from above, down the page: a stretch per stop, each
    // turning back on the next in a hairpin; the stop at its hairpin, its
    // words outside it.
    var vsRow = bh / n, vsRw = Math.max(u * 1.4, Math.min(u * 2.4, vsRow * 0.22)), vsR = vsRow / 2;
    var vsBand = bw * (wide ? 0.26 : 0.22), vsCx = bx + bw / 2, vsXl = vsCx - vsBand / 2, vsXr = vsCx + vsBand / 2;
    var vsD = Math.min(u * 2, vsRow * 0.24), vsGap = u * 0.9;
    var vsY = function (i) { return by + vsRow * (i + 0.5); };
    var vsPts = [[vsXl - vsR * 0.6, vsY(0)]];
    for (var vi = 0; vi < n; vi++) {
      var right = vi % 2 === 0, y0 = vsY(vi);
      vsPts.push([right ? vsXr : vsXl, y0]);
      if (vi < n - 1) {
        for (var va = 1; va <= 20; va++) {
          var vAn = -Math.PI / 2 + Math.PI * va / 20;
          vsPts.push([right ? vsXr + vsR * Math.cos(vAn) : vsXl - vsR * Math.cos(vAn), y0 + vsR + vsR * Math.sin(vAn)]);
        }
      }
    }
    vsPts.push([(n - 1) % 2 === 0 ? vsXr + vsR * 0.6 : vsXl - vsR * 0.6, vsY(n - 1)]);
    links.push({ points: vsPts, arrow: false, asphalt: true, width: vsRw });
    var vsSide = (bw - vsBand) / 2 - vsR - vsRw / 2 - vsGap;
    items.forEach(function (it, i) {
      var right = i % 2 === 0, px = right ? vsXr : vsXl, py = vsY(i);
      node('dot', px - vsD / 2, py - vsD / 2, vsD, vsD, 'dot', { num: String(i + 1) }, i, { shape: 'circle', pad: 0, padY: 0, pin: true, alwaysPin: true });
      var cx = right ? vsXr + vsR + vsRw / 2 + vsGap : bx;
      node('card', cx, py - vsRow / 2 + u * 0.2, vsSide, vsRow - u * 0.4, 'card', runs(it, { kicker: !atl, icon: true }), i, atl ? { plate: true, align: right ? 'left' : 'right' } : { plain: true, align: right ? 'left' : 'right' });
    });
    if (atl) scene = { kind: 'land', x: bx, y: by, w: bw, h: bh };
  } else if (fam === 'ring') {
    // Stages around a whole: a thick ring cut in coloured segments (arrows
    // that chase each other in the "arrows" composition), an icon on each, the
    // words outside, on the side of the ring their segment is on.
    var rnD = Math.min(bh, bw * (wide ? 0.42 : 0.5)), rnCx = bx + bw / 2, rnCy = by + bh / 2, rnR1 = rnD / 2, rnT = rnD * (comp === 'arrows' ? 0.13 : 0.16), rnR0 = rnR1 - rnT, rnRm = rnR1 - rnT / 2;
    var rnStep = Math.PI * 2 / n, rnGap = comp === 'arrows' ? 0.05 : 0.035, rnTip = comp === 'arrows' ? Math.min(0.16, rnStep * 0.22) : 0;
    var rnAt = function (r, a) { return [rnCx + r * Math.cos(a), rnCy + r * Math.sin(a)]; };
    var rnMid = [];
    for (var rn = 0; rn < n; rn++) {
      var a0 = -Math.PI / 2 + rn * rnStep + rnGap / 2, a1 = a0 + rnStep - rnGap, pts = [];
      for (var ra = 0; ra <= 16; ra++) pts.push(rnAt(rnR1, a0 + (a1 - a0) * ra / 16));
      if (rnTip) pts.push(rnAt(rnRm, a1 + rnTip));
      for (ra = 16; ra >= 0; ra--) pts.push(rnAt(rnR0, a0 + (a1 - a0) * ra / 16));
      if (rnTip) pts.push(rnAt(rnRm, a0 + rnTip));
      links.push({ points: pts, arrow: false, fill: true, tone: rn, strong: true });
      var am = (a0 + a1) / 2 + rnTip / 2, rnDd = Math.min(rnT * 0.86, u * 3.2), pm = rnAt(rnRm, am);
      node('dot', pm[0] - rnDd / 2, pm[1] - rnDd / 2, rnDd, rnDd, 'dot', { num: items[rn].icon ? '' : String(rn + 1), icon: items[rn].icon }, rn, { shape: 'circle', pad: 0, padY: 0, inverse: true });
      rnMid.push(am);
    }
    // The words: right of the ring for the segments on its right half, left for the others.
    var rnColW = (bw - rnD) / 2 - u * 2.2, rnCh = Math.min(u * 6.5, bh / Math.ceil(n / 2) - u * 0.6);
    var rnSides = [[], []];
    rnMid.forEach(function (a, k) { rnSides[Math.cos(a) >= -1e-6 ? 1 : 0].push(k); });
    rnSides.forEach(function (list, side) {
      list.sort(function (p, q) { return Math.sin(rnMid[p]) - Math.sin(rnMid[q]); });
      var ys = list.map(function (k) { return rnCy + Math.sin(rnMid[k]) * rnR1 - rnCh / 2; });
      for (var j = 0; j < ys.length; j++) { ys[j] = Math.max(by, Math.min(by + bh - rnCh, ys[j])); if (j && ys[j] < ys[j - 1] + rnCh + u * 0.6) ys[j] = ys[j - 1] + rnCh + u * 0.6; }
      for (j = ys.length - 1; j >= 0; j--) { if (ys[j] > by + bh - rnCh) ys[j] = by + bh - rnCh; if (j < ys.length - 1 && ys[j] > ys[j + 1] - rnCh - u * 0.6) ys[j] = ys[j + 1] - rnCh - u * 0.6; }
      list.forEach(function (k, j) {
        var cx = side ? rnCx + rnR1 + u * 2.2 : bx;
        node('card', cx, ys[j], rnColW, rnCh, 'card', runs(items[k], { kicker: true }), k, { plain: true, align: side ? 'left' : 'right' });
        var edge = rnAt(rnR1 + u * 0.3, rnMid[k]);
        links.push({ points: [edge, [side ? cx - u * 0.3 : cx + rnColW + u * 0.3, ys[j] + rnCh / 2]], arrow: false, faint: true });
      });
    });
  } else if (fam === 'wheel') {
    // A whole in equal named slices, the words inside them, the title in a
    // disc at the centre.
    var whD = Math.min(bh, bw), whR = whD / 2, whCx = bx + bw / 2, whCy = by + bh / 2, whC = whR * 0.3, whStep = Math.PI * 2 / n;
    var whAt = function (r, a) { return [whCx + r * Math.cos(a), whCy + r * Math.sin(a)]; };
    for (var wh = 0; wh < n; wh++) {
      var w0 = -Math.PI / 2 + wh * whStep + 0.012, w1 = w0 + whStep - 0.024, wp = [];
      for (var wa = 0; wa <= 18; wa++) wp.push(whAt(whR, w0 + (w1 - w0) * wa / 18));
      for (wa = 18; wa >= 0; wa--) wp.push(whAt(whC * 1.08, w0 + (w1 - w0) * wa / 18));
      links.push({ points: wp, arrow: false, fill: true, tone: wh, strong: true });
      var wm = (w0 + w1) / 2, wrm = whR * 0.66, wc = whAt(wrm, wm);
      var whHalf = Math.min(wrm * Math.sin(Math.min(Math.PI / 2, whStep / 2)) * 0.38 * 2, (whR - whC) * 0.36, whR * 0.4);
      node('card', wc[0] - whHalf, wc[1] - whHalf * 0.8, whHalf * 2, whHalf * 1.6, 'card', runs(items[wh], { icon: true, noDetail: n > 5 }), wh, { solid: true, onFill: true, pad: u * 0.2, padY: u * 0.2 });
    }
    links.push({ points: Array.from({ length: 49 }, function (_, q) { return whAt(whC, Math.PI * 2 * q / 48); }), arrow: false, fill: true, paint: 'ground' });
    if (doc.title) node('text', whCx - whC * 0.7, whCy - whC * 0.7, whC * 1.4, whC * 1.4, 'centre', { label: doc.title }, 0, { pad: 0, padY: 0 });
  } else if (fam === 'tiles') {
    // A few ideas of equal weight as large coloured tiles, each with its icon.
    var tlCols = n <= 2 ? n : n === 4 ? 2 : wide ? 3 : 2, tlRows = Math.ceil(n / tlCols), tlG = u * 0.9;
    var tlW = (bw - tlG * (tlCols - 1)) / tlCols, tlH = (bh - tlG * (tlRows - 1)) / tlRows;
    for (var tl2 = 0; tl2 < n; tl2++) {
      var tlRow = Math.floor(tl2 / tlCols), tlIn = Math.min(tlCols, n - tlRow * tlCols), tlOff = (bw - (tlIn * tlW + (tlIn - 1) * tlG)) / 2;
      node('card', bx + tlOff + (tl2 % tlCols) * (tlW + tlG), by + tlRow * (tlH + tlG), tlW, tlH, 'card', runs(items[tl2], { icon: true }), tl2, { solid: true, tile: true, align: 'left', valign: 'start', pad: u * 1.2, padY: u * 1.1 });
    }
  } else if (fam === 'chevrons') {
    // Stages read left to right as a strip of arrows, numbered, their words
    // above and below in turn.
    var cvH = Math.min(u * 4.4, bh * 0.16), cvY0 = by + (bh - cvH) / 2, cvY1 = cvY0 + cvH, cvMid = cvY0 + cvH / 2;
    var cvTip = Math.min(cvH * 0.45, bw / n * 0.25), cvSw = (bw - cvTip) / n;
    for (var cv = 0; cv < n; cv++) {
      var cx0 = bx + cv * cvSw, cx1 = cx0 + cvSw;
      links.push({ points: [[cx0, cvY0], [cx1, cvY0], [cx1 + cvTip, cvMid], [cx1, cvY1], [cx0, cvY1]].concat(cv ? [[cx0 + cvTip, cvMid]] : []), arrow: false, fill: true, tone: cv, strong: true });
      var cvNumW = cvSw - cvTip * (cv ? 1.2 : 0.4) - u * 0.4;
      node('card', cx0 + (cv ? cvTip * 1.05 : u * 0.3), cvY0, cvNumW, cvH, 'chevnum', { label: (cv + 1 < 10 ? '0' : '') + (cv + 1) }, cv, { solid: true, onFill: true, pad: u * 0.2, padY: 0 });
      // As wide as two stages allow, never past the frame: centred on its own chevron.
      var up = cv % 2 === 0, cvCx = cx0 + cvSw / 2 + cvTip / 2, cvTw = Math.min(cvSw * 1.9 - u * 0.8, 2 * (cvCx - bx), 2 * (bx + bw - cvCx)), cvTx = cvCx - cvTw / 2;
      var cvTy = up ? by : cvY1 + u * 1.4, cvTh = up ? cvY0 - u * 1.4 - by : by + bh - cvTy;
      node('card', cvTx, cvTy, cvTw, cvTh, 'card', runs(items[cv], { icon: true }), cv, { plain: true, valign: up ? 'end' : 'start' });
      links.push({ points: up ? [[cvCx, cvY0 - u * 0.2], [cvCx, cvY0 - u * 1.2]] : [[cvCx, cvY1 + u * 0.2], [cvCx, cvY1 + u * 1.2]], arrow: false, tone: cv });
    }
  } else if (fam === 'diamonds') {
    // Stages as lit diamonds along a line that zigzags between two heights,
    // an icon in each, the words above the high ones and below the low ones.
    var dmSlot = bw / n, dmD = Math.min(dmSlot * 0.5, bh * 0.2, u * 6), dmA = Math.min(dmD * 1.1, bh * 0.14);
    var dmUp = by + bh / 2 - dmA / 2, dmDn = by + bh / 2 + dmA / 2, dmGap = u * 0.9;
    var dmPts = items.map(function (it, i) { return [bx + dmSlot * (i + 0.5), i % 2 === 0 ? dmUp : dmDn]; });
    links.push({ points: dmPts, arrow: false, faint: true });
    items.forEach(function (it, i) {
      var p = dmPts[i], h = dmD / 2;
      links.push({ points: [[p[0], p[1] - h], [p[0] + h, p[1]], [p[0], p[1] + h], [p[0] - h, p[1]]], arrow: false, fill: true, tone: i, strong: true, lift: dmD * 0.08 });
      var dd = dmD * 0.5;
      node('dot', p[0] - dd / 2, p[1] - dd / 2, dd, dd, 'dot', { num: it.icon ? '' : String(i + 1), icon: it.icon }, i, { shape: 'circle', pad: 0, padY: 0, inverse: true });
      var up = i % 2 === 0, tw = Math.min(dmSlot * 1.9 - u * 0.8, 2 * (p[0] - bx), 2 * (bx + bw - p[0])), tx = p[0] - tw / 2;
      if (up) node('card', tx, by, tw, p[1] - h - dmGap - by, 'card', runs(it, { kicker: true }), i, { plain: true, valign: 'end' });
      else { var ty = p[1] + h + dmGap; node('card', tx, ty, tw, by + bh - ty, 'card', runs(it, { kicker: true }), i, { plain: true, valign: 'start' }); }
    });
  } else if (fam === 'trend-arrow') {
    // One big arrow in a zigzag that rises (or falls): a stage at each bend,
    // its words above a crest and below a dip.
    var taFall = comp === 'falling', taT = Math.max(u * 1.4, Math.min(u * 3.2, bh * 0.08)), taHead = taT * 2.2;
    var taAmp = bh * 0.1, taRise = bh * 0.2, taSlot = (bw - taHead) / n;
    var taC = function (t) { var k = taFall ? t : 1 - t; return by + bh * 0.4 + taRise * k; };
    var taPts = items.map(function (it, i) { var t = n > 1 ? i / (n - 1) : 0; return [bx + taSlot * (i + 0.5), taC(t) + (i % 2 === 0 ? taAmp : -taAmp)]; });
    var taEnd = [bx + bw - taHead, taC(1) + ((n % 2 === 0) ? taAmp : -taAmp) * 0.2];
    links.push({ points: [[bx, taC(0) + taAmp * 0.2]].concat(taPts, [taEnd]), arrow: false, ribbon: taT, tone: 0 });
    var taDir = Math.atan2(taEnd[1] - taPts[n - 1][1], taEnd[0] - taPts[n - 1][0]), taN = taDir + Math.PI / 2;
    var taAt = function (p, d, a) { return [p[0] + d * Math.cos(a), p[1] + d * Math.sin(a)]; };
    links.push({ points: [taAt(taEnd, taHead * 0.62, taN), taAt(taEnd, taHead, taDir), taAt(taEnd, -taHead * 0.62, taN)], arrow: false, fill: true, tone: 0, strong: true, lift: taT * 0.32 });
    var taD = Math.min(taT * 1.25, u * 3.2), taGap = u * 0.8;
    items.forEach(function (it, i) {
      var p = taPts[i], crest = i % 2 === 1;
      node('dot', p[0] - taD / 2, p[1] - taD / 2, taD, taD, 'dot', { num: it.icon ? '' : String(i + 1), icon: it.icon }, i, { shape: 'circle', pad: 0, padY: 0, inverse: true });
      var tw = Math.min(taSlot * 1.9 - u * 0.8, 2 * (p[0] - bx), 2 * (bx + bw - p[0])), tx = p[0] - tw / 2;
      if (crest) node('card', tx, by, tw, p[1] - taT / 2 - taGap - by, 'card', runs(it, { kicker: true }), i, { plain: true, valign: 'end' });
      else { var ty = p[1] + taT / 2 + taGap + taT * 0.32; node('card', tx, ty, tw, by + bh - ty, 'card', runs(it, { kicker: true }), i, { plain: true, valign: 'start' }); }
    });
  } else if (fam === 'wordcloud') {
    // The words a text keeps coming back to, the heavier larger, laid from the
    // centre outwards on a spiral, each where it touches no other — level, so
    // every word stays text a person can select and edit.
    var wcHas = items.every(function (it) { return typeof it.value === 'number' && it.value > 0; });
    var wcW = items.map(function (it, i) { return wcHas ? it.value : n - i; });
    var wcMax = Math.max.apply(null, wcW), wcMin = Math.min.apply(null, wcW);
    var wcOrder = items.map(function (it, i) { return i; }).sort(function (p, q) { return (centerIdx === p ? -1 : centerIdx === q ? 1 : 0) || wcW[q] - wcW[p] || p - q; });
    var wcTier = items.map(function (it, i) { return i === centerIdx ? 0 : wcMax > wcMin ? Math.min(4, Math.floor((1 - (wcW[i] - wcMin) / (wcMax - wcMin)) * 4.999)) : 2; });
    var wcBase = [4.6, 3.4, 2.5, 1.85, 1.4], wcCx = bx + bw / 2, wcCy = by + bh / 2;
    var wcPlaced = [];
    for (var wcTry = 0; wcTry < 8; wcTry++) {
      var wcK = Math.pow(0.86, wcTry);
      cloudSizes = wcBase.map(function (m) { return Math.max(minLabel, u * m * wcK); });
      wcPlaced = [];
      var wcOk = true;
      for (var wo = 0; wo < wcOrder.length && wcOk; wo++) {
        var wi = wcOrder[wo], wsz = cloudSizes[wcTier[wi]], wlab = items[wi].label;
        var ww = mockyVisualTextW(wlab, wsz) * 1.1 + wsz * 0.4, whh = wsz * 1.3, wspot = null;
        if (ww > bw) { wcOk = false; break; }
        for (var wt = 0; wt < 2400 && !wspot; wt++) {
          var wth = wt * 0.21, wr = u * 0.18 * wth;
          var rx = wcCx + wr * Math.cos(wth) * (bw / Math.max(bw, bh)) - ww / 2, ry = wcCy + wr * Math.sin(wth) * (bh / Math.max(bw, bh)) - whh / 2;
          var cand = { x: rx, y: ry, w: ww, h: whh };
          if (rx < bx || ry < by || rx + ww > bx + bw || ry + whh > by + bh) continue;
          var hit = false;
          for (var wq = 0; wq < wcPlaced.length && !hit; wq++) hit = mockyVisualOverlap(cand, wcPlaced[wq].r, u * 0.25);
          if (!hit) wspot = cand;
        }
        if (!wspot) wcOk = false;
        else wcPlaced.push({ i: wi, r: wspot });
      }
      if (wcOk) break;
    }
    wcPlaced.forEach(function (pl) { node('text', pl.r.x, pl.r.y, pl.r.w, pl.r.h, 'cloud' + wcTier[pl.i], { label: items[pl.i].label }, pl.i, { pad: 0, padY: 0, colorWord: true }); });
  } else if (fam === 'funnel' || fam === 'pyramid') {
    var gb = u * 0.55, bandH = (bh - gb * (n - 1)) / Math.max(1, n);
    for (var b = 0; b < n; b++) {
      var k = n > 1 ? b / (n - 1) : 0;
      var w = fam === 'funnel' ? bw * (1 - 0.55 * k) : bw * (0.38 + 0.62 * k);
      node('band', bx + (bw - w) / 2, by + b * (bandH + gb), w, bandH, 'band', runs(items[b], { value: true }), b, { valueScale: 1.15 });
    }
  } else if (fam === 'comparison' || fam === 'pros-cons' || fam === 'kanban') {
    var kc = n, gc = u * 1.4, colW = (bw - gc * (kc - 1)) / Math.max(1, kc);
    var headH = Math.min(bh * 0.28, u * 6.5);
    var M = 1;
    for (var mm = 0; mm < kc; mm++) M = Math.max(M, items[mm].children.length);
    // Rows are capped: a column of two points stretched over the whole height
    // is two empty boxes with a line of text in each.
    var gr = u * 0.6, rowH = Math.min(u * 7, (bh - headH - u * 0.8 - gr * (M - 1)) / M);
    // And what the cap leaves is shared above and below, so a short comparison
    // on a tall page sits in its middle instead of hanging from the title.
    var top = by + Math.max(0, (bh - (headH + u * 0.8 + M * rowH + (M - 1) * gr)) / 2);
    for (var col = 0; col < kc; col++) {
      var colX = bx + col * (colW + gc);
      node('card', colX, top, colW, headH, 'head', runs(items[col], { icon: true }), col, { solid: true, ring: items[col].emphasis });
      var kids = items[col].children;
      for (var ch = 0; ch < kids.length; ch++) {
        var mark = fam === 'pros-cons' ? (col === 0 ? '+' : '\\u2212') : '';
        node('card', colX, top + headH + u * 0.8 + ch * (rowH + gr), colW, rowH, 'row', { label: kids[ch], mark: mark }, col, { align: 'left', soft: true });
      }
    }
  } else if (fam === 'matrix') {
    var aw = doc.axes.y ? u * 2.4 : 0, ah = doc.axes.x ? u * 2.4 : 0;
    var gx = bx + aw, gw = bw - aw, gh = bh - ah, gm = u * 0.8;
    var cellW = (gw - gm) / 2, cellH = (gh - gm) / 2;
    for (var q = 0; q < Math.min(4, n); q++) {
      node('card', gx + (q % 2) * (cellW + gm), by + Math.floor(q / 2) * (cellH + gm), cellW, cellH, 'card', runs(items[q], { icon: true }), q, { align: 'left' });
    }
    if (doc.axes.x) {
      node('text', gx, by + gh + u * 0.5, gw, ah - u * 0.5, 'axis', { label: doc.axes.x }, -1, { pad: 0, padY: 0 });
      links.push({ points: [[gx, by + gh + u * 0.25], [gx + gw, by + gh + u * 0.25]], arrow: true });
    }
    if (doc.axes.y) {
      node('text', bx, by, aw - u * 0.5, gh, 'axis', { label: doc.axes.y }, -1, { pad: 0, padY: 0, vertical: true });
      links.push({ points: [[gx - u * 0.25, by + gh], [gx - u * 0.25, by]], arrow: true });
    }
  } else if (fam === 'mindmap') {
    var centreText = centerIdx >= 0 ? items[centerIdx] : { label: doc.title || doc.subtitle || '' };
    var branches = centerIdx >= 0 ? items.filter(function (it, i) { return i !== centerIdx; }) : items;
    var cW = Math.min(bw * 0.3, u * 18), cH = Math.min(bh * 0.32, u * 7.5);
    var cX = bx + bw / 2 - cW / 2, cY = by + bh / 2 - cH / 2;
    node('centre', cX, cY, cW, cH, 'centre', { label: centreText.label }, 0, { shape: 'pill', solid: true });
    var rightN = Math.ceil(branches.length / 2);
    var sideW = (bw - cW) / 2 - u * 3;
    [[0, rightN, 1], [rightN, branches.length, -1]].forEach(function (side) {
      var list = branches.slice(side[0], side[1]);
      if (!list.length) return;
      var weights = list.map(function (it) { return 1 + it.children.length * 0.55; });
      var total = weights.reduce(function (a, v) { return a + v; }, 0);
      // A branch is as tall as it needs to be, never the whole side: the stack
      // is then centred on the centre's line.
      var gm2 = u * 0.8, avail = bh - gm2 * (list.length - 1);
      var heights = weights.map(function (wt) { return Math.min(avail * wt / total, u * (6 + wt * 3.5)); });
      var yy = by + (bh - heights.reduce(function (a, v) { return a + v; }, 0) - gm2 * (list.length - 1)) / 2;
      list.forEach(function (it, j) {
        var hh = heights[j];
        var xx = side[2] > 0 ? bx + bw - sideW : bx;
        node('card', xx, yy, sideW, hh, 'card', runs(it, { icon: true, list: true }), side[0] + j, { align: 'left' });
        var sx = side[2] > 0 ? cX + cW : cX, sy = cY + cH / 2;
        var ex = side[2] > 0 ? xx : xx + sideW, ey = yy + hh / 2;
        var pts2 = [];
        for (var q2 = 0; q2 <= 24; q2++) {
          var tt = q2 / 24, mt = 1 - tt, mx = (sx + ex) / 2;
          pts2.push([mt * mt * mt * sx + 3 * mt * mt * tt * mx + 3 * mt * tt * tt * mx + tt * tt * tt * ex, mt * mt * mt * sy + 3 * mt * mt * tt * sy + 3 * mt * tt * tt * ey + tt * tt * tt * ey]);
        }
        links.push({ points: pts2, arrow: false, tone: side[0] + j });
        yy += hh + gm2;
      });
    });
  } else if (fam === 'flow') {
    var rel = doc.relations.length ? doc.relations : items.slice(1).map(function (it, i) { return { from: i, to: i + 1, label: '' }; });
    var level = items.map(function () { return 0; });
    // Levels by longest path over FORWARD edges (in item order); a back edge is
    // drawn but does not move anything, so a loop cannot push a node forever.
    for (var pass = 0; pass < n; pass++) rel.forEach(function (rr) { if (rr.to > rr.from && level[rr.to] < level[rr.from] + 1) level[rr.to] = level[rr.from] + 1; });
    var L = 0;
    level.forEach(function (lv) { if (lv + 1 > L) L = lv + 1; });
    var gf = u * 2.4;
    var placed = [];
    for (var lv = 0; lv < L; lv++) {
      var members = [];
      level.forEach(function (v, i) { if (v === lv) members.push(i); });
      var km = members.length;
      members.forEach(function (idx, j) {
        var incoming = rel.some(function (rr) { return rr.to === idx; }), outgoing = rel.some(function (rr) { return rr.from === idx; });
        var shape = !incoming || !outgoing ? 'pill' : 'rect';
        var rect;
        if (wide) {
          var colW2 = (bw - gf * (L - 1)) / L, nh = Math.min((bh - u * (km - 1)) / km, bh * 0.42);
          var top = by + (bh - (nh * km + u * (km - 1))) / 2;
          rect = { x: bx + lv * (colW2 + gf), y: top + j * (nh + u), w: colW2, h: nh };
        } else {
          var rowH2 = (bh - gf * (L - 1)) / L, nw = Math.min((bw - u * (km - 1)) / km, bw * 0.6);
          var left = bx + (bw - (nw * km + u * (km - 1))) / 2;
          rect = { x: left + j * (nw + u), y: by + lv * (rowH2 + gf), w: nw, h: rowH2 };
        }
        placed[idx] = rect;
        node('card', rect.x, rect.y, rect.w, rect.h, 'card', runs(items[idx], { icon: true }), idx, { shape: shape });
      });
    }
    rel.forEach(function (rr) {
      var A = placed[rr.from], B = placed[rr.to];
      if (!A || !B) return;
      var p0, p3, c1, c2;
      if (rr.to > rr.from && level[rr.to] > level[rr.from]) {
        if (wide) { p0 = [A.x + A.w, A.y + A.h / 2]; p3 = [B.x, B.y + B.h / 2]; c1 = [p0[0] + gf / 2, p0[1]]; c2 = [p3[0] - gf / 2, p3[1]]; }
        else { p0 = [A.x + A.w / 2, A.y + A.h]; p3 = [B.x + B.w / 2, B.y]; c1 = [p0[0], p0[1] + gf / 2]; c2 = [p3[0], p3[1] - gf / 2]; }
      } else {
        // A way back: round the outside, under (or beside) both boxes.
        if (wide) { p0 = [A.x + A.w / 2, A.y + A.h]; p3 = [B.x + B.w / 2, B.y + B.h]; var low = Math.min(by + bh + u * 1.2, Math.max(A.y + A.h, B.y + B.h) + u * 2.4); c1 = [p0[0], low]; c2 = [p3[0], low]; }
        else { p0 = [A.x + A.w, A.y + A.h / 2]; p3 = [B.x + B.w, B.y + B.h / 2]; var far = Math.min(bx + bw + u * 1.2, Math.max(A.x + A.w, B.x + B.w) + u * 2.4); c1 = [far, p0[1]]; c2 = [far, p3[1]]; }
      }
      var curve = [];
      for (var cs = 0; cs <= 32; cs++) {
        var tq = cs / 32, mq = 1 - tq;
        curve.push([mq * mq * mq * p0[0] + 3 * mq * mq * tq * c1[0] + 3 * mq * tq * tq * c2[0] + tq * tq * tq * p3[0], mq * mq * mq * p0[1] + 3 * mq * mq * tq * c1[1] + 3 * mq * tq * tq * c2[1] + tq * tq * tq * p3[1]]);
      }
      links.push({ points: curve, arrow: true, label: rr.label });
    });
  } else if (fam === 'stats' && comp === 'hero' && n >= 2) {
    // One figure set large — the star, else the first — the others beside it.
    var heroI = centerIdx >= 0 && centerIdx < n ? centerIdx : 0;
    var restI = items.map(function (it, i) { return i; }).filter(function (i) { return i !== heroI; });
    var gH = u * 1.4;
    if (wide) {
      var hw = Math.min(bw * 0.48, bh * 1.3), rwH = bw - hw - gH, rhH = (bh - gH * 0.6 * (restI.length - 1)) / restI.length;
      node('card', bx, by, hw, bh, 'hero', runs(items[heroI], { value: true, icon: true }), heroI, { valueScale: 2.6, solid: true });
      restI.forEach(function (ri, k) { node('card', bx + hw + gH, by + k * (rhH + gH * 0.6), rwH, rhH, 'card', runs(items[ri], { value: true }), ri, { valueScale: 1.6, align: 'left' }); });
    } else {
      var hh = bh * 0.48, cwH = (bw - gH * 0.6 * (restI.length - 1)) / restI.length;
      node('card', bx, by, bw, hh, 'hero', runs(items[heroI], { value: true, icon: true }), heroI, { valueScale: 2.6, solid: true });
      restI.forEach(function (ri, k) { node('card', bx + k * (cwH + gH * 0.6), by + hh + gH, cwH, bh - hh - gH, 'card', runs(items[ri], { value: true }), ri, { valueScale: 1.6 }); });
    }
  } else if (fam === 'stats') {
    var cols = wide ? (n <= 4 ? n : Math.ceil(n / 2)) : (n <= 2 ? n : 2);
    var rows = Math.ceil(n / cols), gs = u * 1.2;
    // A key figure is a card, not a column: never taller than it is wide, the
    // grid centred in what is left — three full-height pillars on a square post
    // were mostly empty colour.
    var sw = (bw - gs * (cols - 1)) / cols, sh = Math.min((bh - gs * (rows - 1)) / rows, sw * 0.9);
    var stop = by + (bh - (rows * sh + (rows - 1) * gs)) / 2;
    for (var si = 0; si < n; si++) {
      var row = Math.floor(si / cols), inRow = Math.min(cols, n - row * cols);
      var offset = (bw - (inRow * sw + (inRow - 1) * gs)) / 2;
      // 'plain': the figures alone on the page, no box — a magazine's key figures.
      node('card', bx + offset + (si % cols) * (sw + gs), stop + row * (sh + gs), sw, sh, 'card', runs(items[si], { value: true, icon: true }), si, comp === 'plain' ? { valueScale: 2.3, plain: true } : { valueScale: 1.9 });
    }
  } else if (fam === 'bars') {
    var rowB = bh / Math.max(1, n), labelW = bw * 0.28;
    var max = 0;
    items.forEach(function (it) { if (it.value != null && it.value > max) max = it.value; });
    var refB = doc.reference && doc.reference.value > 0 ? doc.reference : null;
    if (refB && refB.value > max) max = refB.value;
    var valueW = u * 6.5, trackX = bx + labelW + u, trackW = Math.max(u, bw - labelW - u - valueW);
    // A reference (a target, an average) is a dashed line across every bar,
    // its label above the rows it measures — which takes a row's worth of room.
    if (refB) { by += u * 2.2; bh -= u * 2.2; rowB = bh / Math.max(1, n); }
    var barH = Math.min(rowB * 0.62, u * 3.2);
    for (var bi = 0; bi < n; bi++) {
      var ry = by + bi * rowB, mid = ry + rowB / 2;
      var len = max > 0 && items[bi].value != null ? Math.max(0, trackW * items[bi].value / max) : 0;
      node('text', bx, ry, labelW, rowB, 'barlabel', { label: items[bi].label }, bi, { align: 'right', pad: 0, padY: 0 });
      if (comp === 'lollipop') {
        // A stem and a head: the value is the head's place, not a mass of colour.
        var stem = Math.max(2, barH * 0.16), head = Math.min(barH * 0.95, rowB * 0.7);
        if (len > 0) node('bar', trackX, mid - stem / 2, Math.max(0, len - head / 2), stem, 'none', {}, bi, { shape: 'pill' });
        node('dot', trackX + len - head / 2, mid - head / 2, head, head, 'dot', { num: '' }, bi, { shape: 'circle', pad: 0, padY: 0 });
        len += head / 2;
      } else {
        node('track', trackX, mid - barH / 2, trackW, barH, 'none', {}, bi, { shape: 'pill' });
        if (len > 0) node('bar', trackX, mid - barH / 2, len, barH, 'none', {}, bi, { shape: 'pill' });
      }
      node('text', trackX + len + u * 0.6, ry, Math.max(u, bw - (trackX + len + u * 0.6 - bx)), rowB, 'barvalue', { value: mockyVisualNum(items[bi].value, items[bi].unit) }, bi, { align: 'left', pad: 0, padY: 0, valueScale: 1 });
    }
    if (refB) {
      var rxB = trackX + trackW * refB.value / max, rlB = (refB.label ? refB.label + ' \u00b7 ' : '') + mockyVisualNum(refB.value, items[0] ? items[0].unit : '');
      // One line wide: a reference label that wraps falls across its own line.
      var rlW = Math.min(bw * 0.8, Math.max(u * 6, mockyVisualTextW(rlB, Math.max(minLabel, u)) * 1.1 + u * 0.4));
      links.push({ points: [[rxB, by - u * 0.4], [rxB, by + bh]], arrow: false, dash: true });
      node('text', Math.max(bx, Math.min(bx + bw - rlW, rxB - rlW / 2)), by - u * 2.2, rlW, u * 1.8, 'tick', { label: (refB.label ? refB.label + ' \\u00b7 ' : '') + mockyVisualNum(refB.value, items[0] ? items[0].unit : '') }, 0, { pad: 0, padY: 0, reference: true });
    }
  } else if (fam === 'donut') {
    var dia = Math.min(bh, bw * 0.46);
    var parts = items.map(function (it, i) { return { v: it.value != null && it.value > 0 ? it.value : 0, tone: i }; });
    node('donut', bx, by + (bh - dia) / 2, dia, dia, 'none', { parts: parts }, 0, { shape: 'circle' });
    var lx = bx + dia + u * 2.4, lw = bw - dia - u * 2.4, lrow = Math.min(bh / Math.max(1, n), u * 5.5);
    var ltop = by + (bh - lrow * n) / 2;
    for (var di = 0; di < n; di++) {
      var sz = Math.min(lrow * 0.42, u * 1.4);
      node('swatch', lx, ltop + di * lrow + lrow / 2 - sz / 2, sz, sz, 'none', {}, di, { shape: 'rect' });
      node('text', lx + sz + u * 0.8, ltop + di * lrow, lw - sz - u * 0.8, lrow, 'legend', { value: mockyVisualNum(items[di].value, items[di].unit), label: items[di].label }, di, { align: 'left', pad: 0, padY: 0, valueScale: 1.15, inline: true });
    }
  } else if (fam === 'checklist') {
    var twoCols = comp === 'columns' ? n >= 4 : wide && n > 5;
    var perCol = twoCols ? Math.ceil(n / 2) : n, gcl = u * 1.6;
    var colWc = twoCols ? (bw - gcl) / 2 : bw;
    var gk = u * 0.8, rk = Math.min(u * 6, (bh - gk * (perCol - 1)) / perCol);
    var topc = by + (bh - (perCol * rk + (perCol - 1) * gk)) / 2;
    for (var ck = 0; ck < n; ck++) {
      var ccol = Math.floor(ck / perCol), crow = ck % perCol;
      var cx0 = bx + ccol * (colWc + gcl), cy0 = topc + crow * (rk + gk);
      var dk = Math.min(rk * 0.62, u * 2.6);
      node('dot', cx0, cy0 + rk / 2 - dk / 2, dk, dk, 'dot', { num: '\\u2713' }, ck, { shape: 'circle', pad: 0, padY: 0 });
      node('card', cx0 + dk + u * 0.8, cy0, colWc - dk - u * 0.8, rk, 'card', runs(items[ck]), ck, { align: 'left' });
    }
  } else if (fam === 'venn') {
    var vcentre = centerIdx >= 0 ? items[centerIdx] : null;
    var sets = items.filter(function (it, i) { return i !== centerIdx; }).slice(0, 3);
    var ns = sets.length, vcx = bx + bw / 2, vcy = by + bh / 2, centres = [], vr;
    if (ns <= 2) {
      vr = Math.min(bh / 2 * 0.96, bw / 3.4);
      centres = [[vcx - vr * 0.7, vcy], [vcx + vr * 0.7, vcy]];
    } else {
      var dist = 1.15;
      vr = Math.min(bh / (2 + dist * 0.866) * 0.98, bw / (2 + dist) * 0.98);
      var tri = dist * vr;
      var vtop = vcy - (tri * 0.866) / 2;
      centres = [[vcx, vtop], [vcx - tri / 2, vtop + tri * 0.866], [vcx + tri / 2, vtop + tri * 0.866]];
    }
    var gcx = 0, gcy = 0;
    centres.forEach(function (c) { gcx += c[0] / centres.length; gcy += c[1] / centres.length; });
    for (var vs = 0; vs < ns; vs++) {
      var cc = centres[vs];
      node('disc', cc[0] - vr, cc[1] - vr, vr * 2, vr * 2, 'none', {}, vs, { shape: 'circle', alpha: true });
    }
    for (vs = 0; vs < ns; vs++) {
      var c2 = centres[vs], dx = c2[0] - gcx, dy = c2[1] - gcy, dl = Math.sqrt(dx * dx + dy * dy) || 1;
      var lw = ns <= 2 ? vr * 0.95 : vr * 0.9, lh = ns <= 2 ? vr * 1.1 : vr * 0.62;
      var lx = c2[0] + dx / dl * vr * (ns <= 2 ? 0.42 : 0.36) - lw / 2, ly = c2[1] + dy / dl * vr * (ns <= 2 ? 0 : 0.36) - lh / 2;
      node('text', lx, ly, lw, lh, 'vlabel', runs(sets[vs], { icon: true }), vs, { align: 'center', pad: u * 0.3, padY: u * 0.2 });
    }
    if (vcentre) {
      var iw = ns <= 2 ? vr * 0.52 : vr * 0.62, ih = ns <= 2 ? vr * 0.7 : vr * 0.36;
      node('card', gcx - iw / 2, gcy - ih / 2, iw, ih, 'vcore', { label: vcentre.label }, centerIdx, { solid: true, shape: 'pill', pad: u * 0.4, padY: u * 0.2 });
    }
  } else if (fam === 'swot') {
    var gsw = u * 0.8, cwS = (bw - gsw) / 2, chS = (bh - gsw) / 2;
    for (var sq = 0; sq < Math.min(4, n); sq++) {
      node('card', bx + (sq % 2) * (cwS + gsw), by + Math.floor(sq / 2) * (chS + gsw), cwS, chS, 'card', runs(items[sq], { icon: true, list: true, kicker: true }), sq, { align: 'left', valign: 'start' });
    }
  } else if (fam === 'before-after') {
    var ga = u * 5, pa;
    var arrowLen = u * 2.6;
    for (var ba = 0; ba < Math.min(2, n); ba++) {
      if (wide) pa = { x: bx + ba * ((bw + ga) / 2), y: by, w: (bw - ga) / 2, h: bh };
      else pa = { x: bx, y: by + ba * ((bh + ga) / 2), w: bw, h: (bh - ga) / 2 };
      node('card', pa.x, pa.y, pa.w, pa.h, 'card', runs(items[ba], { icon: true, list: true, kicker: true, value: true }), ba, { align: 'left', valign: 'start', ring: ba === 1 });
    }
    if (n >= 2) {
      if (wide) links.push({ points: [[bx + bw / 2 - arrowLen / 2, by + bh / 2], [bx + bw / 2 + arrowLen / 2, by + bh / 2]], arrow: true });
      else links.push({ points: [[bx + bw / 2, by + bh / 2 - arrowLen / 2], [bx + bw / 2, by + bh / 2 + arrowLen / 2]], arrow: true });
    }
  } else if (fam === 'tree') {
    var rootItem = centerIdx >= 0 ? items[centerIdx] : { label: doc.title || doc.subtitle || '' };
    var kidsT = centerIdx >= 0 ? items.filter(function (it, i) { return i !== centerIdx; }) : items;
    var nk = kidsT.length, gT = u * 1.2;
    var rootW = Math.min(bw * 0.42, u * 24), rootH = Math.min(bh * 0.18, u * 5.5);
    var rootX = bx + bw / 2 - rootW / 2;
    node('centre', rootX, by, rootW, rootH, 'centre', { label: rootItem.label }, centerIdx >= 0 ? centerIdx : 0, { shape: 'pill', solid: true });
    var lvlY = by + rootH + u * 2.6, colT = (bw - gT * (Math.max(1, nk) - 1)) / Math.max(1, nk);
    var maxLeaves = 0;
    kidsT.forEach(function (it) { maxLeaves = Math.max(maxLeaves, it.children.length); });
    var headT = Math.min(u * 7, (by + bh - lvlY) * (maxLeaves ? 0.34 : 0.6));
    var leafG = u * 0.5, leafTop = lvlY + headT + u * 1.2;
    var leafH = maxLeaves ? Math.min(u * 5.5, (by + bh - leafTop - leafG * (maxLeaves - 1)) / maxLeaves) : 0;
    var busY = by + rootH + u * 1.3;
    if (nk) links.push({ points: [[bx + bw / 2, by + rootH], [bx + bw / 2, busY]], arrow: false });
    if (nk > 1) links.push({ points: [[bx + colT / 2, busY], [bx + bw - colT / 2, busY]], arrow: false });
    for (var kt = 0; kt < nk; kt++) {
      var kx = bx + kt * (colT + gT);
      var ktone = kt + (centerIdx >= 0 ? 1 : 0);
      links.push({ points: [[kx + colT / 2, busY], [kx + colT / 2, lvlY]], arrow: false });
      node('card', kx, lvlY, colT, headT, 'card', runs(kidsT[kt], { icon: true, noDetail: kidsT[kt].children.length > 0 }), ktone);
      for (var li = 0; li < kidsT[kt].children.length; li++) {
        node('card', kx + u * 0.8, leafTop + li * (leafH + leafG), colT - u * 0.8, leafH, 'row', { label: kidsT[kt].children[li] }, ktone, { align: 'left', soft: true });
      }
      if (kidsT[kt].children.length) links.push({ points: [[kx + u * 0.4, lvlY + headT], [kx + u * 0.4, leafTop + (kidsT[kt].children.length - 1) * (leafH + leafG) + leafH / 2]], arrow: false });
    }
  } else if (fam === 'hero-stat') {
    // ONE figure set huge — the star, else the first — what it measures under
    // it, its sentence beside it; up to two more figures small along the foot.
    var hsI = centerIdx >= 0 && centerIdx < n ? centerIdx : 0, hsIt = items[hsI];
    var hsRest = items.map(function (it, i) { return i; }).filter(function (i) { return i !== hsI; });
    var hsBand = hsRest.length ? Math.min(bh * 0.28, u * 8) : 0;
    var hsMain = bh - hsBand - (hsBand ? u * 1.6 : 0);
    var hsFig = { value: hsIt.value != null ? mockyVisualNum(hsIt.value, hsIt.unit) : '', label: hsIt.label };
    if (wide) {
      var hsW = hsIt.detail ? bw * 0.58 : bw;
      node('text', bx, by, hsW, hsMain, 'giant', hsFig, hsI, { align: 'left', pad: 0, padY: 0, valueScale: 3.4 });
      if (hsIt.detail) node('card', bx + hsW + u * 2, by, bw - hsW - u * 2, hsMain, 'cdetail', { detail: hsIt.detail }, hsI, { plain: true, align: 'left', pad: 0, padY: 0 });
    } else {
      var hsTop = hsIt.detail ? hsMain * 0.62 : hsMain;
      node('text', bx, by, bw, hsTop, 'giant', hsFig, hsI, { align: 'left', valign: 'end', pad: 0, padY: 0, valueScale: 3.4 });
      if (hsIt.detail) node('card', bx, by + hsTop + u, bw, hsMain - hsTop - u, 'cdetail', { detail: hsIt.detail }, hsI, { plain: true, align: 'left', valign: 'start', pad: 0, padY: 0 });
    }
    if (hsRest.length) {
      var hsY = by + bh - hsBand, hsCw = (bw - u * 1.6 * (hsRest.length - 1)) / hsRest.length;
      links.push({ points: [[bx, hsY - u * 0.8], [bx + bw, hsY - u * 0.8]], arrow: false, faint: true });
      hsRest.forEach(function (ri, k) { node('card', bx + k * (hsCw + u * 1.6), hsY, hsCw, hsBand, 'card', runs(items[ri], { value: true }), ri, { plain: true, align: 'left', valueScale: 1.7 }); });
    }
  } else if (fam === 'quote-stat') {
    // A quotation and a figure: the item with a value is the figure, the
    // other the quote — its detail the words, its label who said them.
    var qsFig = -1, qsQuote = -1;
    items.forEach(function (it, i) { if (it.value != null && qsFig < 0) qsFig = i; else if (qsQuote < 0) qsQuote = i; });
    if (qsFig < 0) qsFig = n > 1 ? 1 : 0;
    if (qsQuote < 0) qsQuote = qsFig === 0 && n > 1 ? 1 : 0;
    var qIt = items[qsQuote], fIt = items[qsFig];
    var qWords = '“' + (qIt.detail || qIt.label) + '”', qWho = qIt.detail ? '— ' + qIt.label : '';
    var qWhoH = qWho ? u * 2.4 : 0;
    if (wide) {
      var qW = bw * 0.58, fW = bw - qW - u * 2.4, fH = Math.min(bh, fW * 1.05);
      node('text', bx, by, qW, bh - qWhoH, 'quote', { label: qWords }, qsQuote, { align: 'left', pad: 0, padY: 0 });
      if (qWho) node('text', bx, by + bh - qWhoH, qW, qWhoH, 'tick', { label: qWho }, qsQuote, { align: 'left', pad: 0, padY: 0 });
      node('card', bx + qW + u * 2.4, by + (bh - fH) / 2, fW, fH, 'hero', runs(fIt, { value: true, icon: true }), qsFig, { valueScale: 2.6, solid: true });
    } else {
      var qH = bh * 0.52;
      node('text', bx, by, bw, qH - qWhoH, 'quote', { label: qWords }, qsQuote, { align: 'left', pad: 0, padY: 0 });
      if (qWho) node('text', bx, by + qH - qWhoH, bw, qWhoH, 'tick', { label: qWho }, qsQuote, { align: 'left', pad: 0, padY: 0 });
      node('card', bx, by + qH + u * 1.4, bw, bh - qH - u * 1.4, 'hero', runs(fIt, { value: true, icon: true }), qsFig, { valueScale: 2.6, solid: true });
    }
  } else if (fam === 'big-list') {
    // A typographic list: large numerals in the first colour, the words
    // beside them, a hairline between the rows.
    var blTwo = wide && n >= 4, blPer = blTwo ? Math.ceil(n / 2) : n, blG = u * 2;
    var blCol = blTwo ? (bw - blG) / 2 : bw, blGap = u * 1.1, blRow = (bh - blGap * (blPer - 1)) / blPer;
    var blNum = Math.min(blCol * 0.24, u * 6.5);
    for (var bl = 0; bl < n; bl++) {
      var blC = Math.floor(bl / blPer), blR = bl % blPer;
      var blX = bx + blC * (blCol + blG), blY = by + blR * (blRow + blGap);
      node('text', blX, blY, blNum, blRow, 'numeral', { value: (bl + 1 < 10 ? '0' : '') + (bl + 1) }, bl, { align: 'left', valign: 'start', pad: 0, padY: 0, valueScale: 2.2 });
      node('card', blX + blNum + u * 0.6, blY, blCol - blNum - u * 0.6, blRow, 'card', runs(items[bl], { icon: true }), bl, { plain: true, align: 'left', valign: 'start', pad: 0, padY: u * 0.25 });
      if (blR > 0) links.push({ points: [[blX, blY - blGap / 2], [blX + blCol, blY - blGap / 2]], arrow: false, faint: true });
    }
  } else if (fam === 'waterfall') {
    // How one total becomes another: the first and the last items are totals
    // drawn from zero, the ones between float on the running sum. A total is
    // in the first colour, a rise in the second, a fall in the third.
    var wfRun = [], wfAcc = 0;
    items.forEach(function (it, i) {
      var v = it.value != null ? it.value : 0;
      if (i === 0) { wfRun.push([0, v]); wfAcc = v; }
      else if (i === n - 1) wfRun.push([0, v]);
      else { wfRun.push([wfAcc, wfAcc + v]); wfAcc += v; }
    });
    var wfAll = [0];
    wfRun.forEach(function (r) { wfAll.push(r[0], r[1]); });
    var wfLo = Math.min.apply(null, wfAll), wfHi = Math.max.apply(null, wfAll);
    if (wfHi === wfLo) wfHi += 1;
    var wfLab = u * 2.8, wfVal = u * 2.4, wfTop = by + wfVal, wfPlot = bh - wfVal - wfLab, wfSlot = bw / n;
    var wfY = function (v) { return wfTop + (1 - (v - wfLo) / (wfHi - wfLo)) * wfPlot; };
    links.push({ points: [[bx, wfY(0)], [bx + bw, wfY(0)]], arrow: false });
    for (var wf = 0; wf < n; wf++) {
      var wfA = wfRun[wf][0], wfB = wfRun[wf][1], wfTopY = wfY(Math.max(wfA, wfB)), wfH = Math.max(1, Math.abs(wfY(wfA) - wfY(wfB)));
      var wfX = bx + wfSlot * wf + wfSlot * 0.19, wfW = wfSlot * 0.62, wfTotal = wf === 0 || wf === n - 1;
      var wfV = items[wf].value != null ? items[wf].value : 0;
      node('bar', wfX, wfTopY, wfW, wfH, 'none', {}, wfTotal ? 0 : wfV >= 0 ? 1 : 2, { col: true, item: wf, semantic: true });
      var wfTxt = wfTotal ? mockyVisualNum(wfV, items[wf].unit) : (wfV >= 0 ? '+' : '−') + mockyVisualNum(Math.abs(wfV), items[wf].unit);
      node('text', bx + wfSlot * wf, wfTopY - wfVal, wfSlot, wfVal, 'barvalue', { value: wfTxt }, wf, { pad: 0, padY: 0, valueScale: 1 });
      node('text', bx + wfSlot * wf, by + bh - wfLab + u * 0.4, wfSlot, wfLab - u * 0.4, 'barlabel', { label: items[wf].label }, wf, { pad: 0, padY: 0 });
      // The step to the next bar, at the level this one leaves.
      if (wf < n - 1) links.push({ points: [[wfX + wfW, wfY(wfB)], [bx + wfSlot * (wf + 1) + wfSlot * 0.19, wfY(wfB)]], arrow: false, faint: true });
    }
  } else if (fam === 'slope') {
    // Two moments, one line per series: the earlier figure on the left axis,
    // the later on the right; labels pushed apart when figures are close, the
    // dots staying where the figures put them.
    var slAx = doc.axes || {}, slHead = slAx.x || slAx.y ? u * 2.6 : 0;
    var slCol = Math.min(bw * 0.36, u * 17), slColR = Math.min(bw * 0.16, u * 7), slL = bx + slCol, slR = bx + bw - slColR;
    // Room under the lowest point for its figure, which is centred on it.
    var slTop = by + slHead + u * 1.2, slBot = by + bh - u * 1.4;
    var slVals = [];
    items.forEach(function (it) { if (it.from != null) slVals.push(it.from); if (it.value != null) slVals.push(it.value); });
    var slLo = slVals.length ? Math.min.apply(null, slVals) : 0, slHi = slVals.length ? Math.max.apply(null, slVals) : 1;
    if (slHi === slLo) { slHi += 1; slLo -= 1; }
    var slY = function (v) { return slTop + (1 - (v - slLo) / (slHi - slLo)) * (slBot - slTop); };
    if (slHead) {
      node('text', slL - slCol, by, slCol * 2 > bw / 2 ? bw / 2 - u : slCol * 2, slHead, 'axis', { label: slAx.x || '' }, 0, { pad: 0, padY: 0 });
      node('text', slR - slColR, by, slColR * 2, slHead, 'axis', { label: slAx.y || '' }, 0, { pad: 0, padY: 0 });
    }
    links.push({ points: [[slL, slTop - u * 0.5], [slL, slBot]], arrow: false, faint: true });
    links.push({ points: [[slR, slTop - u * 0.5], [slR, slBot]], arrow: false, faint: true });
    var slLh = Math.min(u * 2.3, (slBot - slTop) / Math.max(1, n));
    var spread = function (ys) {
      // Labels in order, never closer than a line, then kept inside the plot.
      var order = ys.map(function (y, i) { return { y: y, i: i }; }).sort(function (a, b) { return a.y - b.y; });
      for (var k = 1; k < order.length; k++) if (order[k].y < order[k - 1].y + slLh) order[k].y = order[k - 1].y + slLh;
      var over = order.length ? order[order.length - 1].y + slLh / 2 - slBot : 0;
      if (over > 0) for (var j = order.length - 1; j >= 0; j--) { order[j].y -= over; if (j > 0 && order[j - 1].y > order[j].y - slLh) order[j - 1].y = order[j].y - slLh; }
      var lift = order.length ? slTop - (order[0].y - slLh / 2) : 0;
      if (lift > 0) order.forEach(function (o) { o.y += lift; });
      var out = [];
      order.forEach(function (o) { out[o.i] = o.y; });
      return out;
    };
    var slA = items.map(function (it) { return slY(it.from != null ? it.from : slLo); });
    var slB = items.map(function (it) { return slY(it.value != null ? it.value : slLo); });
    var slAL = spread(slA), slBL = spread(slB), slD = Math.min(u * 1.3, slLh * 0.6);
    items.forEach(function (it, i) {
      links.push({ points: [[slL, slA[i]], [slR, slB[i]]], arrow: false, tone: i, thick: true });
      node('dot', slL - slD / 2, slA[i] - slD / 2, slD, slD, 'dot', { num: '' }, i, { shape: 'circle', pad: 0, padY: 0 });
      node('dot', slR - slD / 2, slB[i] - slD / 2, slD, slD, 'dot', { num: '' }, i, { shape: 'circle', pad: 0, padY: 0 });
      node('text', bx, slAL[i] - slLh / 2, slCol - slD, slLh, 'legend', { value: it.from != null ? mockyVisualNum(it.from, it.unit) : '', label: it.label }, i, { align: 'right', pad: 0, padY: 0, valueScale: 1.1, inline: true });
      node('text', slR + slD, slBL[i] - slLh / 2, slColR - slD, slLh, 'barvalue', { value: it.value != null ? mockyVisualNum(it.value, it.unit) : '' }, i, { align: 'left', pad: 0, padY: 0, valueScale: 1 });
    });
  } else if (fam === 'bullet') {
    // Reached against the target: a light range, the result as a bar, the
    // target as a tick across it; each row on its own scale.
    var buLabW = bw * 0.26, buValW = u * 7.5, buX = bx + buLabW + u, buW = Math.max(u, bw - buLabW - u - buValW - u * 0.6);
    var buRow = bh / Math.max(1, n), buH = Math.min(buRow * 0.5, u * 3);
    for (var bu = 0; bu < n; bu++) {
      var buIt = items[bu], buV = buIt.value || 0, buT = buIt.total || 0, buMax = Math.max(buV, buT, 1e-9) * 1.12;
      var buY = by + bu * buRow, buMid = buY + buRow / 2;
      node('text', bx, buY, buLabW, buRow, 'barlabel', { label: buIt.label }, bu, { align: 'right', pad: 0, padY: 0 });
      node('track', buX, buMid - buH / 2, buW, buH, 'none', {}, bu, { shape: 'pill' });
      if (buV > 0) node('bar', buX, buMid - buH * 0.22, buW * buV / buMax, buH * 0.44, 'none', {}, bu, { shape: 'pill' });
      if (buT > 0) node('bar', buX + buW * buT / buMax - Math.max(2, u * 0.18) / 2, buMid - buH * 0.62, Math.max(2, u * 0.18), buH * 1.24, 'none', {}, bu, { tickMark: true });
      node('text', buX + buW + u * 0.6, buY, buValW, buRow, 'barvalue', { value: mockyVisualNum(buV, buIt.unit), label: buT ? '/ ' + mockyVisualNum(buT, buIt.unit) : '' }, bu, { align: 'left', pad: 0, padY: 0, valueScale: 1, inline: true });
    }
  } else if (fam === 'gauge') {
    // A dial per rate: a half ring, the share filled in the item's colour,
    // the figure in its middle and what it measures under it.
    var gaG = u * 2, gaW = (bw - gaG * (n - 1)) / n, gaLab = u * 3.4;
    var gaR = Math.max(u * 2, Math.min(gaW * 0.42, (bh - gaLab - u) * 0.62)), gaTh = Math.max(4, gaR * 0.2);
    for (var ga = 0; ga < n; ga++) {
      var gaIt = items[ga], gaV = gaIt.value || 0;
      var gaMax = gaIt.unit === '%' ? 100 : gaIt.total && gaIt.total > 0 ? gaIt.total : Math.max(gaV, 1e-9);
      var gaF = Math.max(0, Math.min(1, gaV / gaMax));
      var gaCx = bx + ga * (gaW + gaG) + gaW / 2, gaCy = by + (bh - gaLab) / 2 + gaR * 0.45;
      var arc = function (f0, f1) { var pts = []; for (var q = 0; q <= 40; q++) { var a = Math.PI + Math.PI * (f0 + (f1 - f0) * q / 40); pts.push([gaCx + gaR * Math.cos(a), gaCy + gaR * Math.sin(a)]); } return pts; };
      links.push({ points: arc(0, 1), arrow: false, tone: ga, soft: true, w: gaTh });
      if (gaF > 0.005) links.push({ points: arc(0, gaF), arrow: false, tone: ga, w: gaTh });
      node('text', gaCx - gaR * 0.75, gaCy - gaR * 0.62, gaR * 1.5, gaR * 0.62, 'gvalue', { value: mockyVisualNum(gaV, gaIt.unit) }, ga, { pad: 0, padY: 0, valueScale: 1 });
      node('text', gaCx - gaW / 2, gaCy + gaTh / 2 + u * 0.6, gaW, gaLab, 'plabel', { label: gaIt.label }, ga, { pad: 0, padY: 0, valign: 'start' });
    }
  } else if (fam === 'bubbles') {
    // Quantities as areas, packed: the largest in the middle, each next one
    // laid against the others where it lands nearest the centre. The smallest
    // are never drawn under two fifths of the largest's width, so their words fit.
    var buMaxV = 0;
    items.forEach(function (it) { if ((it.value || 0) > buMaxV) buMaxV = it.value || 0; });
    var circ = items.map(function (it, i) { return { i: i, r: Math.max(0.42, Math.sqrt(Math.max(0, it.value || 0) / (buMaxV || 1))) }; });
    var bAsp = Math.max(0.5, Math.min(2.5, bw / Math.max(1, bh)));
    var order2 = circ.slice().sort(function (a, b) { return b.r - a.r; }), gapB = 0.06, placed = [];
    order2.forEach(function (c) {
      if (!placed.length) { c.x = 0; c.y = 0; placed.push(c); return; }
      var best = null, bd = Infinity;
      placed.forEach(function (p) {
        for (var k = 0; k < 36; k++) {
          var a = k / 36 * Math.PI * 2, px = p.x + (p.r + c.r + gapB) * Math.cos(a), py = p.y + (p.r + c.r + gapB) * Math.sin(a);
          if (placed.some(function (o) { return Math.hypot(o.x - px, o.y - py) < o.r + c.r + gapB - 1e-6; })) continue;
          // Nearest the centre in the frame's own proportions, so a wide frame packs wide.
          var d = px * px / bAsp + py * py * bAsp;
          if (d < bd) { bd = d; best = [px, py]; }
        }
      });
      c.x = best ? best[0] : 0; c.y = best ? best[1] : 0;
      placed.push(c);
    });
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    placed.forEach(function (c) { minX = Math.min(minX, c.x - c.r); maxX = Math.max(maxX, c.x + c.r); minY = Math.min(minY, c.y - c.r); maxY = Math.max(maxY, c.y + c.r); });
    var scB = Math.min(bw / (maxX - minX), bh / (maxY - minY)) * 0.98;
    var offX = bx + (bw - (maxX - minX) * scB) / 2 - minX * scB, offY = by + (bh - (maxY - minY) * scB) / 2 - minY * scB;
    placed.forEach(function (c) {
      var d = c.r * 2 * scB;
      node('card', offX + (c.x - c.r) * scB, offY + (c.y - c.r) * scB, d, d, 'card', runs(items[c.i], { value: true, noDetail: true }), c.i, { shape: 'circle', pad: d * 0.16, padY: d * 0.16, valueScale: 1.25 });
    });
  } else if (fam === 'sankey') {
    // Flows from sources to destinations: nodes in columns by their depth,
    // each as tall as what passes through it, the ribbons as wide as their
    // flow. A flow the text gave no figure for is drawn at a neutral width.
    var skRels = doc.relations.filter(function (r) { return r.from < n && r.to < n; });
    var flowOf = function (r) { return typeof r.value === 'number' && r.value > 0 ? r.value : 1; };
    var skLvl = items.map(function () { return 0; });
    for (var pass2 = 0; pass2 < n; pass2++) skRels.forEach(function (r) { if (r.to !== r.from && skLvl[r.to] < skLvl[r.from] + 1 && skLvl[r.from] + 1 < n) skLvl[r.to] = skLvl[r.from] + 1; });
    var skL = Math.max.apply(null, skLvl) + 1;
    var skIn = items.map(function () { return 0; }), skOut = items.map(function () { return 0; });
    skRels.forEach(function (r) { skOut[r.from] += flowOf(r); skIn[r.to] += flowOf(r); });
    var skT = items.map(function (it, i) { return Math.max(skIn[i], skOut[i], 1e-6); });
    var skGap = u * 1.2, skBarW = Math.max(6, u * 0.9);
    var skCols = [];
    for (var lv = 0; lv < skL; lv++) skCols.push(items.map(function (it, i) { return i; }).filter(function (i) { return skLvl[i] === lv; }));
    var skScale = Infinity;
    skCols.forEach(function (col) {
      var tot = col.reduce(function (a, i) { return a + skT[i]; }, 0);
      if (col.length && tot > 0) skScale = Math.min(skScale, (bh - skGap * (col.length - 1)) / tot);
    });
    if (!isFinite(skScale)) skScale = 1;
    // Every label to the right of its bar, the last column's to the left: the
    // last gap holds two labels, so that is what sets their width.
    var skSp = skL > 1 ? (bw - skBarW) / (skL - 1) : bw;
    var skLabW = Math.max(u * 3, Math.min(u * 13, bw * 0.24, skL > 1 ? (skSp - skBarW - u) / 2 : bw / 2 - skBarW));
    var skX = function (lv) { return skL > 1 ? bx + skSp * lv : bx + bw / 2 - skBarW / 2; };
    var skBox = [];
    skCols.forEach(function (col, lv) {
      var hs = col.map(function (i) { return Math.max(u * 0.6, skT[i] * skScale); });
      var tot = hs.reduce(function (a, h) { return a + h; }, 0) + skGap * (col.length - 1);
      var yy = by + (bh - tot) / 2;
      col.forEach(function (i, k) { skBox[i] = { x: skX(lv), y: yy, w: skBarW, h: hs[k], lv: lv }; yy += hs[k] + skGap; });
    });
    var skOutY = skBox.map(function (b) { return b ? b.y : 0; }), skInY = skBox.map(function (b) { return b ? b.y : 0; });
    skRels.slice().sort(function (a, b) { return skBox[a.to].y - skBox[b.to].y; }).forEach(function (r) {
      var s = skBox[r.from], t = skBox[r.to];
      if (!s || !t || s.lv >= t.lv) return;
      var th = flowOf(r) * skScale, y0 = skOutY[r.from], y1 = skInY[r.to];
      skOutY[r.from] += th; skInY[r.to] += th;
      var x0 = s.x + s.w, x1 = t.x, top = [], bot = [];
      for (var q = 0; q <= 24; q++) {
        var f = q / 24, e2 = f * f * (3 - 2 * f), xq = x0 + (x1 - x0) * f;
        top.push([xq, y0 + (y1 - y0) * e2]);
        bot.unshift([xq, y0 + th + (y1 - y0) * e2]);
      }
      links.push({ points: top.concat(bot), arrow: false, fill: true, nostroke: true, tone: r.from });
    });
    items.forEach(function (it, i) {
      var b = skBox[i];
      if (!b) return;
      node('swatch', b.x, b.y, b.w, b.h, 'none', {}, i, {});
      // Its label as tall as the bar and half the gaps around it, cut at the frame.
      var last = b.lv === skL - 1 && skL > 1, lTop = Math.max(by, b.y - skGap * 0.25), lh = Math.min(by + bh, b.y + b.h + skGap * 0.25) - lTop;
      var lx = last ? b.x - skLabW - u * 0.4 : b.x + b.w + u * 0.4;
      node('text', Math.max(bx, lx), lTop, skLabW, lh, 'legend', { label: it.label, value: it.value != null ? mockyVisualNum(it.value, it.unit) : '' }, i, { align: last ? 'right' : 'left', pad: 0, padY: 0, valueScale: 1.1, inline: true, halo: true });
    });
  } else if (fam === 'swimlane') {
    // Who does what, in which order: a lane per person or team (criteria),
    // the steps in order across the columns, each in its own lane, joined by
    // elbows when the work changes hands.
    var swLanes = doc.criteria.length ? doc.criteria : [''], swN = swLanes.length;
    var swHead = Math.min(bw * 0.18, u * 9), swLaneH = bh / swN, swColW = (bw - swHead) / Math.max(1, n);
    var swCw = Math.max(u, swColW - u * 1.2), swCh = Math.max(u * 2, Math.min(swLaneH - u * 1.2, u * 7));
    for (var sl2 = 0; sl2 < swN; sl2++) {
      node('text', bx, by + sl2 * swLaneH, swHead - u * 0.8, swLaneH, 'barlabel', { label: swLanes[sl2] }, sl2, { align: 'left', pad: 0, padY: 0 });
      if (sl2 > 0) links.push({ points: [[bx, by + sl2 * swLaneH], [bx + bw, by + sl2 * swLaneH]], arrow: false, faint: true });
    }
    var swRect = items.map(function (it, i) {
      var lane = Math.max(0, Math.min(swN - 1, Math.round(it.y != null ? it.y : 0)));
      return { x: bx + swHead + i * swColW + u * 0.6, y: by + lane * swLaneH + (swLaneH - swCh) / 2, w: swCw, h: swCh, lane: lane };
    });
    swRect.forEach(function (r, i) {
      node('card', r.x, r.y, r.w, r.h, 'card', runs(items[i], { icon: true }), i, { lane: r.lane });
      if (i < n - 1) {
        var nr = swRect[i + 1], ya = r.y + r.h / 2, yb = nr.y + nr.h / 2, xm = (r.x + r.w + nr.x) / 2;
        links.push({ points: ya === yb ? [[r.x + r.w, ya], [nr.x, yb]] : [[r.x + r.w, ya], [xm, ya], [xm, yb], [nr.x, yb]], arrow: true });
      }
    });
  } else if (fam === 'hourglass') {
    // Wide, narrow, wide: bands whose width follows the distance to the
    // pinch — the item marked emphasis, else the middle one.
    var hgPinch = centerIdx >= 0 && centerIdx < n ? centerIdx : Math.floor((n - 1) / 2);
    var hgFar = Math.max(1, hgPinch, n - 1 - hgPinch), hgGap = u * 0.5, hgH = (bh - hgGap * (n - 1)) / n;
    for (var hg = 0; hg < n; hg++) {
      var hgW = bw * (0.36 + 0.64 * Math.abs(hg - hgPinch) / hgFar);
      node('band', bx + (bw - hgW) / 2, by + hg * (hgH + hgGap), hgW, hgH, 'band', runs(items[hg], { value: true, icon: true }), hg, { valueScale: 1.15, solid: hg === hgPinch });
    }
  } else if (fam === 'puzzle') {
    // Pieces that make a whole: a tight grid, and on every shared edge a
    // knob of one piece biting into the next — the words kept clear of it.
    var pzCols = n === 3 ? 3 : n === 4 ? 2 : wide ? 3 : 2, pzRows = Math.ceil(n / pzCols), pzG = Math.max(atl ? 3 : 2, u * (atl ? 0.3 : 0.18));
    var pzBw = atl ? Math.min(bw, Math.max(bw * 0.62, bw - u * 12)) : bw;
    var pzW = (pzBw - pzG * (pzCols - 1)) / pzCols, pzH = Math.min((bh - pzG * (pzRows - 1)) / pzRows, pzW * 0.9);
    var pzTop = by + (bh - (pzRows * pzH + pzG * (pzRows - 1))) / 2, pzR = Math.min(pzW, pzH) * 0.11, pzPad = pzR * 1.3 + u * 0.4;
    var pzNodes = [];
    for (var pz = 0; pz < n; pz++) {
      var pzRow = Math.floor(pz / pzCols), pzIn = Math.min(pzCols, n - pzRow * pzCols), pzOff = (bw - (pzIn * pzW + (pzIn - 1) * pzG)) / 2;
      pzNodes.push(node('card', bx + pzOff + (pz % pzCols) * (pzW + pzG), pzTop + pzRow * (pzH + pzG), pzW, pzH, 'card', runs(items[pz], { icon: true }), pz, atl ? { pad: pzPad, padY: pzPad, borderless: true } : { align: 'left', valign: 'start', pad: pzPad, padY: pzPad }));
    }
    if (atl) scene = { kind: 'marks', x: bx + (bw - (Math.min(pzCols, n) * pzW + (Math.min(pzCols, n) - 1) * pzG)) / 2, y: pzTop, w: Math.min(pzCols, n) * pzW + (Math.min(pzCols, n) - 1) * pzG, h: pzRows * pzH + pzG * (pzRows - 1) };
    pzNodes.forEach(function (p, k) {
      var right = pzNodes[k + 1] && Math.abs(pzNodes[k + 1].y - p.y) < 1 ? pzNodes[k + 1] : null;
      var below = pzNodes.filter(function (q) { return q.y > p.y + 1 && Math.abs(q.x - p.x) < 1; })[0];
      if (right) node('knob', p.x + p.w + pzG / 2 - pzR, p.y + p.h * 0.5 - pzR, pzR * 2, pzR * 2, 'none', {}, k, { shape: 'circle', piece: k % 2 ? right : p, item: k % 2 ? k + 1 : k });
      if (below) node('knob', p.x + p.w * 0.5 - pzR, p.y + p.h + pzG / 2 - pzR, pzR * 2, pzR * 2, 'none', {}, k, { shape: 'circle', piece: p, item: k });
    });
  } else if (fam === 'spiral') {
    // A progression that comes back higher: a spiral from the centre out,
    // a stage at even steps along it, the words in a column beside it.
    var spD = Math.min(bh, bw * 0.46), spCx = bx + spD / 2, spCy = by + bh / 2, spTurns = 2.2, spMax = spTurns * Math.PI * 2;
    var spR = function (th) { return spD * 0.06 + (spD * 0.44 - spD * 0.06) * th / spMax; };
    var spPts = [];
    for (var sq = 0; sq <= 160; sq++) { var th = spMax * sq / 160; spPts.push([spCx + spR(th) * Math.cos(th - Math.PI / 2), spCy + spR(th) * Math.sin(th - Math.PI / 2)]); }
    links.push({ points: spPts, arrow: true, thick: true, tone: 0 });
    var spDot = Math.min(u * 2.4, spD * 0.09), spColX = bx + spD + u * 3, spColW = bw - spD - u * 3, spG = u * 0.7;
    var spRow = Math.min(u * 6, (bh - spG * (n - 1)) / n), spTop = by + (bh - (spRow * n + spG * (n - 1))) / 2;
    items.forEach(function (it, k) {
      var th = spMax * (0.12 + 0.88 * (n > 1 ? k / (n - 1) : 1)), px = spCx + spR(th) * Math.cos(th - Math.PI / 2), py = spCy + spR(th) * Math.sin(th - Math.PI / 2);
      node('dot', px - spDot / 2, py - spDot / 2, spDot, spDot, 'dot', { num: String(k + 1) }, k, { shape: 'circle', pad: 0, padY: 0 });
      var cy = spTop + k * (spRow + spG);
      // Numbered like its stage on the spiral, so the eye can go from one to the other.
      var spRuns = runs(it, { icon: true }); spRuns.mark = String(k + 1);
      node('card', spColX, cy, spColW, spRow, 'card', spRuns, k, { align: 'left' });
    });
  } else if (fam === 'heatmap') {
    // A grid of levels: a row per item, a column per criterion, each cell
    // coloured by its number against the largest — a cell with no number
    // stays neutral. One colour, so the intensity is the only thing that varies.
    var hmCols = 1;
    items.forEach(function (it) { hmCols = Math.max(hmCols, it.children.length); });
    var hmHasHead = doc.criteria.some(function (c) { return c; }), hmHeadH = hmHasHead ? u * 2.6 : 0;
    var hmRowHead = Math.min(bw * 0.24, u * 11), hmG = Math.max(2, u * 0.22);
    var hmCw = (bw - hmRowHead) / hmCols, hmCh = Math.min(u * 6, (bh - hmHeadH) / n), hmTop = by + hmHeadH + (bh - hmHeadH - hmCh * n) / 2;
    var hmNum = function (s) {
      var str = String(s), out = '', seen = false;
      for (var c = 0; c < str.length; c++) {
        var ch = str.charAt(c);
        if (ch >= '0' && ch <= '9') { out += ch; seen = true; }
        else if (seen && (ch === ',' || ch === '.')) out += '.';
        else if (seen && (ch === ' ' || ch === ' ' || ch === ' ')) continue;
        else if (seen) break;
      }
      var v = parseFloat(out);
      return isFinite(v) ? v : null;
    };
    var hmMax = 0;
    items.forEach(function (it) { it.children.forEach(function (cell) { var v = hmNum(cell); if (v != null && v > hmMax) hmMax = v; }); });
    if (hmHasHead) for (var hc = 0; hc < hmCols; hc++) node('text', bx + hmRowHead + hc * hmCw, by, hmCw, hmHeadH, 'axis', { label: doc.criteria[hc] || '' }, 0, { pad: 0, padY: 0 });
    items.forEach(function (it, r) {
      node('text', bx, hmTop + r * hmCh, hmRowHead - u * 0.6, hmCh, 'barlabel', { label: it.label }, r, { align: 'right', pad: 0, padY: 0 });
      for (var hk = 0; hk < hmCols; hk++) {
        var cell = it.children[hk] || '', hv = hmNum(cell);
        node('card', bx + hmRowHead + hk * hmCw, hmTop + r * hmCh, hmCw - hmG, hmCh - hmG, 'cell', { label: cell }, 0, { item: r, semantic: true, heat: hv != null && hmMax > 0 ? hv / hmMax : null, pad: u * 0.3, padY: u * 0.2 });
      }
    });
  } else if (fam === 'snake') {
    // A long process in rows that turn back on themselves, like a board game.
    var perRow = Math.max(2, Math.min(n, Math.floor(bw / (u * 13))));
    var rowsS = Math.ceil(n / perRow);
    perRow = Math.ceil(n / rowsS);
    var gsx = u * 2.4, gsy = u * 2.4;
    var cwSn = (bw - gsx * (perRow - 1)) / perRow, chSn = Math.min(u * 8, (bh - gsy * (rowsS - 1)) / rowsS);
    var topSn = by + (bh - (rowsS * chSn + (rowsS - 1) * gsy)) / 2;
    var snR = [];
    for (var si2 = 0; si2 < n; si2++) {
      var srow = Math.floor(si2 / perRow), scol = si2 % perRow;
      if (srow % 2 === 1) scol = perRow - 1 - scol;
      snR.push({ x: bx + scol * (cwSn + gsx), y: topSn + srow * (chSn + gsy), w: cwSn, h: chSn });
      var rs = runs(items[si2], { icon: true });
      rs.mark = String(si2 + 1);
      node('card', snR[si2].x, snR[si2].y, cwSn, chSn, 'card', rs, si2, { align: 'left' });
    }
    for (si2 = 0; si2 < n - 1; si2++) {
      var A1 = snR[si2], B1 = snR[si2 + 1];
      if (Math.abs(A1.y - B1.y) < 1) {
        var lr = B1.x > A1.x;
        links.push({ points: [[lr ? A1.x + A1.w + u * 0.4 : A1.x - u * 0.4, A1.y + A1.h / 2], [lr ? B1.x - u * 0.4 : B1.x + B1.w + u * 0.4, B1.y + B1.h / 2]], arrow: true });
      } else {
        links.push({ points: [[A1.x + A1.w / 2, A1.y + A1.h + u * 0.4], [B1.x + B1.w / 2, B1.y - u * 0.4]], arrow: true });
      }
    }
  } else if (fam === 'staircase') {
    var gst = u * 0.6, swS = (bw - gst * (n - 1)) / n, riser = n > 1 ? bh * 0.5 / (n - 1) : 0;
    for (var st2 = 0; st2 < n; st2++) {
      var stop2 = by + (n - 1 - st2) * riser;
      node('card', bx + st2 * (swS + gst), stop2, swS, by + bh - stop2, 'card', runs(items[st2], { icon: true, value: true }), st2, { align: 'left', valign: 'start' });
    }
  } else if (fam === 'converging' || fam === 'diverging') {
    var conv = fam === 'converging';
    var keyIdx = centerIdx >= 0 ? centerIdx : conv ? n - 1 : 0;
    var others = items.filter(function (it, i) { return i !== keyIdx; });
    var no = others.length, colW3 = bw * 0.38, keyW = bw * 0.32, keyH = Math.min(bh * 0.55, u * 10);
    var gr3 = u * 0.8, rh3 = Math.min(u * 6.5, (bh - gr3 * (no - 1)) / Math.max(1, no));
    var top3 = by + (bh - (no * rh3 + (no - 1) * gr3)) / 2;
    var keyX = conv ? bx + bw - keyW : bx, keyY = by + bh / 2 - keyH / 2;
    node('centre', keyX, keyY, keyW, keyH, 'centre', runs(items[keyIdx], { icon: true }), keyIdx, { solid: true });
    for (var o3 = 0; o3 < no; o3++) {
      var ox = conv ? bx : bx + bw - colW3, oy = top3 + o3 * (rh3 + gr3);
      node('card', ox, oy, colW3, rh3, 'card', runs(others[o3], { icon: true }), items.indexOf(others[o3]), { align: 'left' });
      var p0 = conv ? [ox + colW3 + u * 0.4, oy + rh3 / 2] : [keyX + keyW + u * 0.4, keyY + keyH / 2];
      var p3 = conv ? [keyX - u * 0.4, keyY + keyH / 2] : [ox - u * 0.4, oy + rh3 / 2];
      var mx3 = (p0[0] + p3[0]) / 2, curve3 = [];
      for (var q3 = 0; q3 <= 24; q3++) {
        var t3 = q3 / 24, m3 = 1 - t3;
        curve3.push([m3 * m3 * m3 * p0[0] + 3 * m3 * m3 * t3 * mx3 + 3 * m3 * t3 * t3 * mx3 + t3 * t3 * t3 * p3[0], m3 * m3 * m3 * p0[1] + 3 * m3 * m3 * t3 * p0[1] + 3 * m3 * t3 * t3 * p3[1] + t3 * t3 * t3 * p3[1]]);
      }
      links.push({ points: curve3, arrow: true });
    }
  } else if (fam === 'equation') {
    var resIdx = centerIdx >= 0 ? centerIdx : n - 1;
    var terms = items.filter(function (it, i) { return i !== resIdx; }).concat([items[resIdx]]);
    var opW = u * 3.4, cwE = (bw - opW * (n - 1)) / n, chE = Math.min(bh * 0.7, u * 12, cwE * 1.3), yE = by + (bh - chE) / 2;
    for (var e2 = 0; e2 < n; e2++) {
      var xE = bx + e2 * (cwE + opW);
      node('card', xE, yE, cwE, chE, 'card', runs(terms[e2], { icon: true, value: true }), items.indexOf(terms[e2]), { solid: e2 === n - 1 });
      if (e2 < n - 1) node('text', xE + cwE, yE + chE / 2 - u * 2, opW, u * 4, 'op', { label: e2 === n - 2 ? '=' : '+' }, -1, { pad: 0, padY: 0 });
    }
  } else if (fam === 'decision-tree') {
    var relD = doc.relations.length ? doc.relations : items.slice(1).map(function (it, i) { return { from: 0, to: i + 1, label: '' }; });
    var hasIn = items.map(function () { return false; });
    relD.forEach(function (r) { hasIn[r.to] = true; });
    var rootD = hasIn.indexOf(false);
    if (rootD < 0) rootD = 0;
    var lvl = items.map(function () { return -1; }), order = [[rootD]];
    lvl[rootD] = 0;
    for (var dl2 = 0; dl2 < order.length; dl2++) {
      var nextL = [];
      order[dl2].forEach(function (p) {
        relD.forEach(function (r) { if (r.from === p && lvl[r.to] < 0) { lvl[r.to] = dl2 + 1; nextL.push(r.to); } });
      });
      if (nextL.length) order.push(nextL);
    }
    var lost = [];
    lvl.forEach(function (v, i) { if (v < 0) lost.push(i); });
    if (lost.length) order.push(lost);
    var LD = order.length, gD = u * (atl ? 4.4 : 2.6), lhD = Math.min(u * 6.5, (bh - gD * (LD - 1)) / LD);
    var topD = by + (bh - (LD * lhD + (LD - 1) * gD)) / 2, placedD = [];
    order.forEach(function (row, li) {
      var k = row.length, nw = Math.min((bw - u * (k - 1)) / k, bw * 0.42);
      var left = bx + (bw - (nw * k + u * (k - 1))) / 2;
      row.forEach(function (idx, j) {
        var leaf = !relD.some(function (r) { return r.from === idx; });
        placedD[idx] = { x: left + j * (nw + u), y: topD + li * (lhD + gD), w: nw, h: lhD };
        node('card', placedD[idx].x, placedD[idx].y, nw, lhD, 'card', runs(items[idx], { icon: true }), idx, atl ? { shape: leaf ? 'rect' : 'pill', solid: !leaf } : { shape: leaf ? 'pill' : 'rect', solid: idx === rootD });
      });
    });
    relD.forEach(function (r) {
      var A = placedD[r.from], B = placedD[r.to];
      if (!A || !B || B.y <= A.y) return;
      var x0 = A.x + A.w / 2, y0 = A.y + A.h, x1 = B.x + B.w / 2, y1 = B.y, ym = (y0 + y1) / 2;
      links.push({ points: Math.abs(x0 - x1) < 0.5 ? [[x0, y0], [x1, y1]] : [[x0, y0], [x0, ym], [x1, ym], [x1, y1]], arrow: !atl, label: r.label, labelAt: atl ? [x1, (ym + y1) / 2] : null });
    });
    if (atl) scene = { kind: 'meadow', x: bx, y: by, w: bw, h: bh };
  } else if (fam === 'user-journey') {
    var gJ = u * 1.2, cwJ = (bw - gJ * (n - 1)) / n, chJ = Math.min(bh * 0.48, u * 9);
    var zoneTop = by + chJ + u * 2.5, zoneH = by + bh - zoneTop - u * 0.5;
    var ys = items.map(function (it) { return typeof it.y === 'number' ? it.y : 0; });
    var lo = Math.min(-2, Math.min.apply(null, ys)), hi = Math.max(2, Math.max.apply(null, ys));
    var dJ = Math.min(u * 2.2, cwJ * 0.3), ptsJ = [];
    var zeroY = zoneTop + (hi / (hi - lo)) * zoneH;
    links.push({ points: [[bx, zeroY], [bx + bw, zeroY]], arrow: false, faint: true });
    for (var j2 = 0; j2 < n; j2++) {
      var xJ = bx + j2 * (cwJ + gJ);
      node('card', xJ, by, cwJ, chJ, 'card', runs(items[j2], { icon: true }), j2, { valign: 'start' });
      var pyJ = zoneTop + (1 - (ys[j2] - lo) / (hi - lo)) * zoneH;
      ptsJ.push([xJ + cwJ / 2, pyJ]);
    }
    links.push({ points: ptsJ, arrow: false, tone: 0, thick: true });
    ptsJ.forEach(function (p, j) {
      node('dot', p[0] - dJ / 2, p[1] - dJ / 2, dJ, dJ, 'dot', { num: ys[j] > 0 ? '+' : ys[j] < 0 ? '\\u2212' : '' }, ys[j] >= 0 ? 0 : 1, { shape: 'circle', pad: 0, padY: 0 });
    });
  } else if (fam === 'fishbone') {
    var effect = centerIdx >= 0 ? items[centerIdx] : { label: doc.title || doc.subtitle || '' };
    var causes = (centerIdx >= 0 ? items.filter(function (it, i) { return i !== centerIdx; }) : items).slice(0, 6);
    var headW = bw * 0.2, headH = Math.min(bh * 0.3, u * 7.5), spineY = by + bh / 2;
    node('centre', bx + bw - headW, spineY - headH / 2, headW, headH, 'centre', { label: effect.label }, centerIdx >= 0 ? centerIdx : 0, { solid: true });
    links.push({ points: [[bx, spineY], [bx + bw - headW - u * 0.4, spineY]], arrow: true });
    var topN = Math.ceil(causes.length / 2), botN = causes.length - topN;
    var spanW = bw - headW - u * 3, boneDx = u * 3.5;
    [[0, topN, -1], [topN, causes.length, 1]].forEach(function (side) {
      var k = side[1] - side[0];
      if (!k) return;
      var slot = spanW / k, cw = slot - u * 1.2 - boneDx, ch = bh / 2 - u * 2.6;
      for (var f = 0; f < k; f++) {
        var it = causes[side[0] + f], fx = bx + f * slot;
        var fy = side[2] < 0 ? by : spineY + u * 2.6;
        node('card', fx, fy, cw, ch, 'card', runs(it, { list: true, kicker: true }), side[0] + f, { align: 'left', valign: side[2] < 0 ? 'start' : 'start' });
        var bxA = fx + cw / 2, byA = side[2] < 0 ? fy + ch + u * 0.3 : fy - u * 0.3;
        links.push({ points: [[bxA, byA], [bxA + boneDx, spineY]], arrow: false });
      }
    });
  } else if (fam === 'treemap') {
    var vals = items.map(function (it, i) { return { v: it.value != null && it.value > 0 ? it.value : 0, i: i }; }).filter(function (o) { return o.v > 0; });
    vals.sort(function (a, b) { return b.v - a.v; });
    var tiles = mockyVisualSquarify(vals.map(function (o) { return o.v; }), bx, by, bw, bh);
    var gap2 = u * 0.25;
    tiles.forEach(function (r, k) {
      var idx = vals[k].i;
      node('card', r.x + gap2, r.y + gap2, r.w - gap2 * 2, r.h - gap2 * 2, 'card', runs(items[idx], { value: true }), idx, { solid: true, align: 'left', valign: 'start', valueScale: 1.3 });
    });
  } else if (fam === 'layers') {
    var gL = u * 0.6, lhL = Math.min(u * 7, (bh - gL * (n - 1)) / n), topL = by + (bh - (n * lhL + (n - 1) * gL)) / 2;
    for (var l2 = 0; l2 < n; l2++) {
      var itL = items[l2], yL = topL + l2 * (lhL + gL), kids2 = itL.children;
      if (!kids2.length) {
        node('card', bx, yL, bw, lhL, 'card', runs(itL, { icon: true }), l2, { align: 'left' });
        continue;
      }
      var labW = bw * 0.26;
      node('card', bx, yL, labW, lhL, 'head', runs(itL, { icon: true, noDetail: true }), l2, { solid: true, align: 'left' });
      var m2 = kids2.length, tw = (bw - labW - u * 0.8 - u * 0.5 * (m2 - 1)) / m2;
      for (var c2i = 0; c2i < m2; c2i++) node('card', bx + labW + u * 0.8 + c2i * (tw + u * 0.5), yL, tw, lhL, 'row', { label: kids2[c2i] }, l2, { soft: true });
    }
  } else if (fam === 'concept-map') {
    var ringC = mockyVisualRing(n, box, Math.min(bw * 0.26, bw / (n <= 5 ? 3 : 4)), Math.min(bh * 0.22, bh / (n <= 6 ? 3.6 : 4.4)), u * 1.5, null, -Math.PI / 2);
    ringC.rects.forEach(function (rc, i) { node('card', rc.x, rc.y, rc.w, rc.h, 'card', runs(items[i], { icon: true }), i); });
    doc.relations.forEach(function (r) {
      var A = ringC.rects[r.from], B = ringC.rects[r.to];
      if (!A || !B) return;
      var seg = mockyVisualTrim(mockyVisualSegment([A.x + A.w / 2, A.y + A.h / 2], [B.x + B.w / 2, B.y + B.h / 2], 80), ringC.rects, u * 0.4);
      if (seg.length > 1) links.push({ points: seg, arrow: true, label: r.label });
    });
  } else if (fam === 'force-field') {
    var headF = Math.min(u * 4.5, bh * 0.18), spineX = bx + bw / 2, sideW = bw * 0.38;
    var mF = Math.max(items[0].children.length, items[1] ? items[1].children.length : 0, 1);
    var gF = u * 0.7, rhF = Math.min(u * 5, (bh - headF - u * 1.2 - gF * (mF - 1)) / mF);
    links.push({ points: [[spineX, by], [spineX, by + bh]], arrow: false });
    [0, 1].forEach(function (s) {
      var it = items[s];
      if (!it) return;
      var sx = s === 0 ? bx : bx + bw - sideW;
      node('card', sx, by, sideW, headF, 'head', runs(it, { icon: true, noDetail: true }), s, { solid: true });
      it.children.forEach(function (ch, k) {
        var cy = by + headF + u * 1.2 + k * (rhF + gF);
        node('card', sx, cy, sideW, rhF, 'row', { label: ch }, s, { soft: true, align: s === 0 ? 'right' : 'left' });
        links.push({ points: s === 0 ? [[sx + sideW + u * 0.4, cy + rhF / 2], [spineX - u * 0.6, cy + rhF / 2]] : [[sx - u * 0.4, cy + rhF / 2], [spineX + u * 0.6, cy + rhF / 2]], arrow: true, tone: s });
      });
    });
  } else if (fam === 'quadrant-chart') {
    var awQ = doc.axes.y ? u * 2.4 : 0, ahQ = doc.axes.x ? u * 2.4 : 0;
    var qx = bx + awQ, qy = by, qw = bw - awQ, qh = bh - ahQ;
    var xs = items.map(function (it) { return typeof it.x === 'number' ? it.x : 0; }), ysQ = items.map(function (it) { return typeof it.y === 'number' ? it.y : 0; });
    var xlo = Math.min(0, Math.min.apply(null, xs)), xhi = Math.max(10, Math.max.apply(null, xs));
    var ylo = Math.min(0, Math.min.apply(null, ysQ)), yhi = Math.max(10, Math.max.apply(null, ysQ));
    if (xhi - xlo > 10 || ylo < 0 || xlo < 0) { xlo = Math.min.apply(null, xs); xhi = Math.max.apply(null, xs); ylo = Math.min.apply(null, ysQ); yhi = Math.max.apply(null, ysQ); var px0 = (xhi - xlo) * 0.12 || 1, py0 = (yhi - ylo) * 0.12 || 1; xlo -= px0; xhi += px0; ylo -= py0; yhi += py0; }
    links.push({ points: [[qx + qw / 2, qy], [qx + qw / 2, qy + qh]], arrow: false, faint: true });
    links.push({ points: [[qx, qy + qh / 2], [qx + qw, qy + qh / 2]], arrow: false, faint: true });
    links.push({ points: [[qx, qy + qh], [qx + qw, qy + qh]], arrow: true });
    links.push({ points: [[qx, qy + qh], [qx, qy]], arrow: true });
    var quads = doc.quadrants || [];
    [[0, qx + u * 0.6, qy + u * 0.4], [1, qx + qw / 2 + u * 0.6, qy + u * 0.4], [2, qx + u * 0.6, qy + qh / 2 + u * 0.4], [3, qx + qw / 2 + u * 0.6, qy + qh / 2 + u * 0.4]].forEach(function (q) {
      if (quads[q[0]]) node('tag', q[1], q[2], qw / 2 - u * 1.2, u * 2, 'none', { label: quads[q[0]] }, -1, {});
    });
    if (doc.axes.x) node('text', qx, qy + qh + u * 0.5, qw, ahQ - u * 0.5, 'axis', { label: doc.axes.x }, -1, { pad: 0, padY: 0 });
    if (doc.axes.y) node('text', bx, qy, awQ - u * 0.5, qh, 'axis', { label: doc.axes.y }, -1, { pad: 0, padY: 0, vertical: true });
    var dQ = u * 1.3, lwQ = Math.min(qw * 0.26, u * 12), lhQ = u * 2.6, taken = [];
    // A point on an axis would sit on that axis's label: the plot keeps a margin.
    var mQ = dQ, pxOf = function (v) { return qx + mQ + (v - xlo) / (xhi - xlo) * (qw - 2 * mQ); }, pyOf = function (v) { return qy + mQ + (1 - (v - ylo) / (yhi - ylo)) * (qh - 2 * mQ); };
    // Two things scored alike would be one dot: the later one steps aside, round
    // the first, so both are seen (and both labelled).
    var at = items.map(function (it, i) {
      var px = pxOf(xs[i]), py = pyOf(ysQ[i]);
      for (var k = 0; k < 16; k++) {
        var r0 = { x: px - dQ / 2, y: py - dQ / 2, w: dQ, h: dQ };
        if (!taken.some(function (o) { return mockyVisualOverlap(r0, o, u * 0.15); })) break;
        var a2 = k * Math.PI / 4, rad = dQ * 1.25 * (1 + Math.floor(k / 8));
        px = Math.max(qx + mQ, Math.min(qx + qw - mQ, pxOf(xs[i]) + rad * Math.cos(a2)));
        py = Math.max(qy + mQ, Math.min(qy + qh - mQ, pyOf(ysQ[i]) + rad * Math.sin(a2)));
      }
      var dotR = { x: px - dQ / 2, y: py - dQ / 2, w: dQ, h: dQ };
      node('dot', dotR.x, dotR.y, dQ, dQ, 'dot', { num: '' }, i, { shape: 'circle', pad: 0, padY: 0 });
      taken.push(dotR);
      return [px, py];
    });
    items.forEach(function (it, i) {
      var px = at[i][0], py = at[i][1];
      var cands = [[px + dQ, py - lhQ / 2], [px - dQ - lwQ, py - lhQ / 2], [px - lwQ / 2, py - dQ - lhQ], [px - lwQ / 2, py + dQ], [px + dQ, py - lhQ - dQ / 2], [px - dQ - lwQ, py + dQ / 2]];
      var pick = null;
      for (var c = 0; c < cands.length && !pick; c++) {
        var r = { x: Math.max(qx, Math.min(qx + qw - lwQ, cands[c][0])), y: Math.max(qy, Math.min(qy + qh - lhQ, cands[c][1])), w: lwQ, h: lhQ };
        if (!taken.some(function (o) { return mockyVisualOverlap(r, o, 0); })) pick = r;
      }
      if (!pick) return;
      taken.push(pick);
      node('text', pick.x, pick.y, pick.w, pick.h, 'plabel', { label: it.label }, i, { pad: 0, padY: 0, align: pick.x >= px ? 'left' : 'right' });
    });
  } else if (fam === 'comparison-table') {
    var crit = (doc.criteria && doc.criteria.length ? doc.criteria : items[0].children.map(function (c) { var k = c.indexOf(':'); return k > 0 ? c.slice(0, k).trim() : ''; })).slice(0, 10);
    var R = Math.max(crit.length, Math.max.apply(null, items.map(function (it) { return it.children.length; })));
    var hasHead = crit.some(function (c) { return c; });
    var cwT = hasHead ? bw * 0.3 : 0, gT2 = u * 0.4, colT2 = (bw - cwT - gT2 * n) / n;
    var hT = Math.min(u * 4.5, bh * 0.16), rT = Math.min(u * 4.2, (bh - hT - gT2 * R) / Math.max(1, R));
    var topT = by + (bh - (hT + R * (rT + gT2))) / 2;
    items.forEach(function (it, c) { node('card', bx + cwT + gT2 + c * (colT2 + gT2), topT, colT2, hT, 'head', runs(it, { icon: true, noDetail: true }), c, { solid: true, ring: it.emphasis }); });
    for (var rT2 = 0; rT2 < R; rT2++) {
      var yT = topT + hT + gT2 + rT2 * (rT + gT2);
      if (hasHead) node('card', bx, yT, cwT, rT, 'row', { label: crit[rT2] || '' }, -1, { align: 'left', plain: true });
      items.forEach(function (it, c) {
        var raw = it.children[rT2] || '', k = raw.indexOf(':'), cell = k > 0 && hasHead ? raw.slice(k + 1).trim() : raw;
        var yes = /^(oui|yes|true|vrai|x|\\u2713|\\u2714|ok)$/i.test(cell), no2 = /^(non|no|false|faux|-|\\u2717|\\u2718)$/i.test(cell);
        node('card', bx + cwT + gT2 + c * (colT2 + gT2), yT, colT2, rT, 'cell', yes ? { label: '\\u2713', kicker: true } : no2 ? { label: '\\u2014' } : { label: cell }, c, { soft: true });
      });
    }
  } else if (fam === 'radar') {
    // Room for a label beyond each axis: the label's height and its gap, or the
    // top one, pushed back inside the frame, lands on the highest point.
    var Rr = Math.min(bh / 2, bw * 0.32) - u * 5.2, rcx = bx + bw / 2, rcy = by + bh / 2;
    var maxR = items.some(function (it) { return it.unit === '%'; }) ? 100 : Math.max.apply(null, items.map(function (it) { return it.value || 0; })) || 1;
    var ang = function (i) { return -Math.PI / 2 + 2 * Math.PI * i / n; };
    [0.33, 0.66, 1].forEach(function (f) {
      var ring = [];
      for (var i = 0; i <= n; i++) ring.push([rcx + Rr * f * Math.cos(ang(i % n)), rcy + Rr * f * Math.sin(ang(i % n))]);
      links.push({ points: ring, arrow: false, faint: true });
    });
    var poly = [];
    for (var ri = 0; ri < n; ri++) {
      links.push({ points: [[rcx, rcy], [rcx + Rr * Math.cos(ang(ri)), rcy + Rr * Math.sin(ang(ri))]], arrow: false, faint: true });
      var fr = Math.max(0, Math.min(1, (items[ri].value || 0) / maxR));
      poly.push([rcx + Rr * fr * Math.cos(ang(ri)), rcy + Rr * fr * Math.sin(ang(ri))]);
    }
    links.push({ points: poly.concat([poly[0]]), arrow: false, tone: 0, fill: true, thick: true });
    var dR = u * 1.1, lwR = Math.min(u * 11, bw * 0.22), lhR = u * 3.6;
    for (ri = 0; ri < n; ri++) {
      node('dot', poly[ri][0] - dR / 2, poly[ri][1] - dR / 2, dR, dR, 'dot', { num: '' }, 0, { shape: 'circle', pad: 0, padY: 0 });
      var ca = Math.cos(ang(ri)), sa = Math.sin(ang(ri));
      var lx2 = rcx + (Rr + u * 1.2) * ca, ly2 = rcy + (Rr + u * 1.2) * sa;
      var rx2 = ca > 0.3 ? lx2 : ca < -0.3 ? lx2 - lwR : lx2 - lwR / 2, ry2 = sa > 0.3 ? ly2 : sa < -0.3 ? ly2 - lhR : ly2 - lhR / 2;
      node('text', Math.max(bx, Math.min(bx + bw - lwR, rx2)), Math.max(by, Math.min(by + bh - lhR, ry2)), lwR, lhR, 'legend', { value: mockyVisualNum(items[ri].value, items[ri].unit), label: items[ri].label }, ri, { align: ca > 0.3 ? 'left' : ca < -0.3 ? 'right' : 'center', pad: 0, padY: 0, valueScale: 1.1, inline: true });
    }
  } else if (fam === 'columns' || fam === 'line') {
    var vs2 = items.map(function (it) { return it.value != null ? it.value : 0; });
    var refC = doc.reference;
    var vmax = Math.max.apply(null, vs2.concat(refC ? [refC.value] : [])), vmin = Math.min.apply(null, vs2.concat(refC ? [refC.value] : []));
    var lowV = fam === 'columns' ? Math.min(0, vmin) : vmin - (vmax - vmin) * 0.15, highV = fam === 'columns' ? Math.max(0, vmax) : vmax + (vmax - vmin) * 0.15;
    if (highV === lowV) { highV += 1; lowV -= fam === 'columns' ? 0 : 1; }
    var labH = u * 2.8, valH = u * 2.4, plotTop = by + valH, plotH = bh - valH - labH, slot2 = bw / n;
    var yOf = function (v) { return plotTop + (1 - (v - lowV) / (highV - lowV)) * plotH; };
    var showVal = n <= 12, every = Math.ceil(n / 12);
    links.push({ points: [[bx, yOf(fam === 'columns' ? 0 : lowV)], [bx + bw, yOf(fam === 'columns' ? 0 : lowV)]], arrow: false });
    var linePts = [];
    for (var ci2 = 0; ci2 < n; ci2++) {
      var cx2 = bx + slot2 * ci2, v2 = vs2[ci2], yv = yOf(v2), y0v = yOf(fam === 'columns' ? 0 : lowV);
      if (fam === 'columns') {
        var bwC = slot2 * 0.62, top4 = Math.min(yv, y0v), hC = Math.abs(y0v - yv);
        if (hC > 0.5) node('bar', cx2 + (slot2 - bwC) / 2, top4, bwC, hC, 'none', {}, ci2, { col: true });
        if (showVal) node('text', cx2, v2 >= 0 ? top4 - valH : top4 + hC, slot2, valH, 'barvalue', { value: mockyVisualNum(items[ci2].value, items[ci2].unit) }, ci2, { pad: 0, padY: 0, valueScale: 1 });
      } else {
        linePts.push([cx2 + slot2 / 2, yv]);
      }
      if (ci2 % every === 0) node('text', cx2, by + bh - labH + u * 0.4, slot2 * every, labH - u * 0.4, 'barlabel', { label: items[ci2].label }, ci2, { pad: 0, padY: 0, align: 'center' });
    }
    if (fam === 'line') {
      links.push({ points: [[linePts[0][0], yOf(lowV)]].concat(linePts, [[linePts[n - 1][0], yOf(lowV)]]), arrow: false, tone: 0, fill: true, nostroke: true });
      links.push({ points: linePts, arrow: false, tone: 0, thick: true });
      var dL = Math.min(u * 1.2, slot2 * 0.4);
      linePts.forEach(function (p, i) {
        node('dot', p[0] - dL / 2, p[1] - dL / 2, dL, dL, 'dot', { num: '' }, 0, { shape: 'circle', pad: 0, padY: 0, item: i });
        if (showVal) node('text', p[0] - slot2 / 2, p[1] - dL / 2 - valH, slot2, valH - u * 0.2, 'barvalue', { value: mockyVisualNum(items[i].value, items[i].unit) }, 0, { pad: 0, padY: 0, valueScale: 1 });
      });
    }
    if (refC) {
      // The reference across the whole plot, its label at its right end, above.
      var ryC = yOf(refC.value), rlCt = (refC.label ? refC.label + ' \u00b7 ' : '') + mockyVisualNum(refC.value, items[0] ? items[0].unit : '');
      var rlC = Math.min(bw * 0.8, Math.max(u * 6, mockyVisualTextW(rlCt, Math.max(minLabel, u)) * 1.1 + u * 0.4));
      links.push({ points: [[bx, ryC], [bx + bw, ryC]], arrow: false, dash: true });
      node('text', bx + bw - rlC, Math.max(by, ryC - u * 1.9), rlC, u * 1.7, 'tick', { label: (refC.label ? refC.label + ' \\u00b7 ' : '') + mockyVisualNum(refC.value, items[0] ? items[0].unit : '') }, 0, { align: 'right', pad: 0, padY: 0, reference: true, refY: ryC });
    }
  } else if (fam === 'progress') {
    var colsP = n <= 4 ? n : 3, rowsP = Math.ceil(n / colsP), gP = u * 1.2;
    var cwP = (bw - gP * (colsP - 1)) / colsP, chP = Math.min((bh - gP * (rowsP - 1)) / rowsP, cwP * 1.25);
    var topP = by + (bh - (rowsP * chP + (rowsP - 1) * gP)) / 2;
    var maxP = items.every(function (it) { return it.unit === '%'; }) ? 100 : Math.max.apply(null, items.map(function (it) { return it.value || 0; })) || 1;
    for (var pi2 = 0; pi2 < n; pi2++) {
      var rowP = Math.floor(pi2 / colsP), inRowP = Math.min(colsP, n - rowP * colsP);
      var offP = (bw - (inRowP * cwP + (inRowP - 1) * gP)) / 2;
      var xP = bx + offP + (pi2 % colsP) * (cwP + gP), yP = topP + rowP * (chP + gP);
      var D2 = Math.min(cwP * 0.72, chP * 0.6);
      var frac = Math.max(0, Math.min(1, (items[pi2].value || 0) / maxP));
      node('gauge', xP + (cwP - D2) / 2, yP, D2, D2, 'none', { frac: frac }, pi2, { shape: 'circle' });
      node('text', xP + (cwP - D2 * 0.62) / 2, yP + D2 * 0.31, D2 * 0.62, D2 * 0.38, 'gvalue', { value: mockyVisualNum(items[pi2].value, items[pi2].unit) }, pi2, { pad: 0, padY: 0, valueScale: 1 });
      node('card', xP, yP + D2 + u * 0.6, cwP, chP - D2 - u * 0.6, 'card', runs(items[pi2]), pi2, { plain: true, valign: 'start', padY: 0 });
    }
  } else if (fam === 'pictogram') {
    var gPi = u * 1.4, rhPi = Math.min(u * 9, (bh - gPi * (n - 1)) / n), topPi = by + (bh - (n * rhPi + (n - 1) * gPi)) / 2;
    var leftW = bw * 0.32;
    for (var pg = 0; pg < n; pg++) {
      var it3 = items[pg], yPi = topPi + pg * (rhPi + gPi);
      var tot = typeof it3.total === 'number' && it3.total > 0 ? it3.total : it3.unit === '%' ? 100 : 10;
      var filled = Math.round(Math.max(0, Math.min(1, (it3.value || 0) / tot)) * 10);
      node('card', bx, yPi, leftW, rhPi, 'card', runs(it3, { value: true }), pg, { plain: true, align: 'left', valueScale: 1.8 });
      var gridW = bw - leftW - u, cell = Math.min(gridW / 10, rhPi * 0.8), sz2 = cell * 0.78;
      for (var ic = 0; ic < 10; ic++) {
        node('icon', bx + leftW + u + ic * cell + (cell - sz2) / 2, yPi + (rhPi - sz2) / 2, sz2, sz2, 'none', { icon: it3.icon || 'Users', on: ic < filled }, pg, {});
      }
    }
  } else if (fam === 'card-grid' && comp === 'bento' && n >= 3) {
    // A bento box: the star (else the first) takes a large cell, the others
    // share the rest in a grid of two columns, or of the full width when tall.
    var bigI = centerIdx >= 0 && centerIdx < n ? centerIdx : 0;
    var others2 = items.map(function (it, i) { return i; }).filter(function (i) { return i !== bigI; });
    var gB = u * 1.2, m2 = others2.length;
    if (wide) {
      var bigW = (bw - gB) * 0.45, restW = bw - bigW - gB, colsB = m2 <= 2 ? 1 : 2, rowsB = Math.ceil(m2 / colsB);
      var cwB = (restW - gB * (colsB - 1)) / colsB, chB = (bh - gB * (rowsB - 1)) / rowsB;
      node('card', bx, by, bigW, bh, 'hero', runs(items[bigI], { icon: true }), bigI, { align: 'left', valign: 'end', solid: true });
      others2.forEach(function (oi, k) { node('card', bx + bigW + gB + (k % colsB) * (cwB + gB), by + Math.floor(k / colsB) * (chB + gB), cwB, chB, 'card', runs(items[oi], { icon: true }), oi, { align: 'left', valign: 'start' }); });
    } else {
      var bigH = (bh - gB) * 0.4, colsB2 = 2, rowsB2 = Math.ceil(m2 / colsB2);
      var cwB2 = (bw - gB) / colsB2, chB2 = (bh - bigH - gB - gB * (rowsB2 - 1)) / rowsB2;
      node('card', bx, by, bw, bigH, 'hero', runs(items[bigI], { icon: true }), bigI, { align: 'left', valign: 'end', solid: true });
      others2.forEach(function (oi, k) { node('card', bx + (k % colsB2) * (cwB2 + gB), by + bigH + gB + Math.floor(k / colsB2) * (chB2 + gB), cwB2, chB2, 'card', runs(items[oi], { icon: true }), oi, { align: 'left', valign: 'start' }); });
    }
  } else if (fam === 'card-grid') {
    var colsG = n <= 3 ? n : n === 4 ? (wide ? 4 : 2) : wide ? 3 : 2;
    var rowsG = Math.ceil(n / colsG), gG = u * 1.2;
    var cwG = (bw - gG * (colsG - 1)) / colsG, chG = Math.min((bh - gG * (rowsG - 1)) / rowsG, cwG * 0.95);
    var topG = by + (bh - (rowsG * chG + (rowsG - 1) * gG)) / 2;
    for (var gi = 0; gi < n; gi++) {
      var rowG = Math.floor(gi / colsG), inRowG = Math.min(colsG, n - rowG * colsG), offG = (bw - (inRowG * cwG + (inRowG - 1) * gG)) / 2;
      node('card', bx + offG + (gi % colsG) * (cwG + gG), topG + rowG * (chG + gG), cwG, chG, 'card', runs(items[gi], { icon: true }), gi, { align: 'left', valign: 'start' });
    }
  } else if (fam === 'gantt') {
    var starts = items.map(function (it) { return typeof it.start === 'number' ? it.start : 0; });
    var ends = items.map(function (it, i) { return typeof it.end === 'number' ? Math.max(it.end, starts[i]) : starts[i]; });
    var t0 = Math.floor(Math.min.apply(null, starts)), t1 = Math.ceil(Math.max.apply(null, ends));
    if (t1 <= t0) t1 = t0 + 1;
    var labWG = bw * 0.28, chX = bx + labWG + u, chW = bw - labWG - u, tickH = u * 2.6;
    var xOf = function (t) { return chX + (t - t0) / (t1 - t0) * chW; };
    var stepG = Math.max(1, Math.ceil((t1 - t0) / 10));
    for (var tk = t0; tk <= t1; tk += stepG) {
      var tw2 = chW * stepG / (t1 - t0);
      if (tk < t1) node('text', xOf(tk), by, Math.min(tw2, bx + bw - xOf(tk)), tickH, 'tick', { label: (doc.axes.x ? doc.axes.x + ' ' : '') + tk }, -1, { pad: 0, padY: 0, align: 'left' });
      links.push({ points: [[xOf(tk), by + tickH], [xOf(tk), by + bh]], arrow: false, faint: true });
    }
    var gGa = u * 0.5, rhG = Math.min(u * 4.2, (bh - tickH - u * 0.6 - gGa * (n - 1)) / n);
    for (var ga = 0; ga < n; ga++) {
      var yG = by + tickH + u * 0.6 + ga * (rhG + gGa);
      node('text', bx, yG, labWG, rhG, 'barlabel', { label: items[ga].label }, ga, { pad: 0, padY: 0, align: 'right' });
      var x0g = xOf(starts[ga]), x1g = xOf(ends[ga]), hb = rhG * 0.62;
      if (x1g - x0g < hb) { var dm = hb; node('dot', x0g - dm / 2, yG + (rhG - dm) / 2, dm, dm, 'dot', { num: '' }, ga, { shape: 'circle', pad: 0, padY: 0 }); }
      else node('bar', x0g, yG + (rhG - hb) / 2, x1g - x0g, hb, 'none', {}, ga, { shape: 'pill' });
    }
  } else if (fam === 'roadmap') {
    var midR = by + bh / 2, amp = bh * 0.07, slotR = bw / n, dR2 = Math.min(slotR * 0.26, u * 2.2);
    var roadY = function (x) { return midR + amp * Math.sin((x - bx) / bw * Math.PI * 2.5); };
    var road = [];
    for (var rx = 0; rx <= 60; rx++) road.push([bx + bw * rx / 60, roadY(bx + bw * rx / 60)]);
    links.push({ points: road, arrow: true, road: true });
    var twR = Math.min(slotR * 1.5, bw * 0.42) - u * 0.4;
    for (var rm = 0; rm < n; rm++) {
      var cxR = bx + slotR * (rm + 0.5), cyR = roadY(cxR), upR = rm % 2 === 0;
      var txR = Math.max(bx, Math.min(bx + bw - twR, cxR - twR / 2));
      var tyR = upR ? by : midR + amp + dR2 / 2 + u * 1.2, thR = upR ? midR - amp - dR2 / 2 - u * 1.2 - by : by + bh - tyR;
      node('dot', cxR - dR2 / 2, cyR - dR2 / 2, dR2, dR2, 'dot', { num: String(rm + 1) }, rm, { shape: 'circle', pad: 0, padY: 0, pin: true });
      node('card', txR, tyR, twR, thR, 'card', runs(items[rm], { kicker: true }), rm, { align: 'left', valign: upR ? 'end' : 'start', plain: true });
      links.push({ points: upR ? [[cxR, cyR - dR2 / 2], [cxR, tyR + thR]] : [[cxR, cyR + dR2 / 2], [cxR, tyR]], arrow: false, faint: true });
    }
  } else if (fam === 'zigzag') {
    var dZ = Math.min(u * 3, bh / n * 0.6), gZ = u * 0.8, rhZ = Math.min(u * 7, (bh - gZ * (n - 1)) / n);
    var topZ = by + (bh - (n * rhZ + (n - 1) * gZ)) / 2, axX = bx + bw / 2, cwZ = bw / 2 - dZ / 2 - u * 1.4;
    links.push({ points: [[axX, topZ + rhZ / 2], [axX, topZ + (n - 1) * (rhZ + gZ) + rhZ / 2]], arrow: false });
    for (var zi = 0; zi < n; zi++) {
      var yZ = topZ + zi * (rhZ + gZ), leftZ = zi % 2 === 0;
      node('dot', axX - dZ / 2, yZ + rhZ / 2 - dZ / 2, dZ, dZ, 'dot', { num: items[zi].icon ? '' : String(zi + 1), icon: items[zi].icon }, zi, { shape: 'circle', pad: 0, padY: 0 });
      node('card', leftZ ? bx : axX + dZ / 2 + u * 1.4, yZ, cwZ, rhZ, 'card', runs(items[zi]), zi, { align: leftZ ? 'right' : 'left' });
    }
  } else if (fam === 'winding-road') {
    // A road that climbs to a milestone and dips to the next in wide U-turns:
    // flat on each pin, a steep stretch between, and every corner rounded (a
    // normalised logistic step, never an angle). The texts take the free space
    // above the crests and below the troughs.
    var slotW = bw / n, dW = Math.min(u * 2.2, slotW * 0.22), roadW = Math.max(u * 1.6, Math.min(u * 2.6, bh * 0.05));
    var pinH = dW * 2.4, textH = Math.min(bh * 0.21, u * 6.2);
    var peakY = by + textH + pinH + u * 0.6, troughY = by + bh - textH - roadW / 2 - u * 0.8;
    var midW = (peakY + troughY) / 2;
    var wx = items.map(function (it, i) { return bx + slotW * (i + 0.5); }), wy = items.map(function (it, i) { return i % 2 === 0 ? peakY : troughY; });
    // Level stretches through the pins, joined by climbs and drops: each bend a
    // quarter circle of a large radius, so the road turns like a road and never
    // like a corner.
    var roadPts = [[bx, wy[0]]];
    var arcTo = function (cx0, cy0, r, a0, a1) {
      for (var qa = 1; qa <= 12; qa++) { var aa = a0 + (a1 - a0) * qa / 12; roadPts.push([cx0 + r * Math.cos(aa), cy0 + r * Math.sin(aa)]); }
    };
    for (var kw = 0; kw < n - 1; kw++) {
      var x0w = wx[kw], y0w = wy[kw], x1w = wx[kw + 1], y1w = wy[kw + 1], xm = (x0w + x1w) / 2;
      var dir = y1w > y0w ? 1 : -1, R = Math.min(slotW * 0.32, Math.abs(y1w - y0w) / 2);
      roadPts.push([x0w, y0w], [xm - R, y0w]);
      // into the climb (or the drop), then out of it onto the next level
      arcTo(xm - R, y0w + dir * R, R, -dir * Math.PI / 2, 0);
      roadPts.push([xm, y1w - dir * R]);
      arcTo(xm + R, y1w - dir * R, R, Math.PI, dir > 0 ? Math.PI / 2 : Math.PI * 1.5);
    }
    roadPts.push([wx[n - 1], wy[n - 1]], [bx + bw, wy[n - 1]]);
    links.push({ points: roadPts, arrow: false, asphalt: true, width: roadW });
    var twW = Math.min(slotW * 1.5, bw * 0.42) - u * 0.4;
    items.forEach(function (it, i) {
      node('dot', wx[i] - dW / 2, wy[i] - dW / 2, dW, dW, 'dot', { num: String(i + 1) }, i, { shape: 'circle', pad: 0, padY: 0, pin: true, alwaysPin: true });
      var txW = Math.max(bx, Math.min(bx + bw - twW, wx[i] - twW / 2));
      if (atl) {
        // On a plate the words stand on a card of paper over the landscape,
        // held to their marker by a stake.
        var wTop = i % 2 === 0, wEnd = wTop ? wy[i] - dW / 2 - u * 1.8 : wy[i] + dW / 2 + u * 1.8;
        if (wTop) node('card', txW, by, twW, wEnd - by, 'card', runs(it, {}), i, { plate: true, valign: 'end' });
        else node('card', txW, wEnd, twW, by + bh - wEnd, 'card', runs(it, {}), i, { plate: true, valign: 'start' });
        links.push({ points: [[wx[i], wTop ? wy[i] - dW / 2 : wy[i] + dW / 2], [wx[i], wEnd]], arrow: false, stem: true });
      } else if (i % 2 === 0) node('card', txW, by, twW, peakY - pinH - u * 0.6 - by, 'card', runs(it, { kicker: true }), i, { plain: true, valign: 'end' });
      else {
        var belowY = troughY + roadW / 2 + u * 0.8;
        node('card', txW, belowY, twW, by + bh - belowY, 'card', runs(it, { kicker: true }), i, { plain: true, valign: 'start' });
      }
    });
    if (atl) scene = { kind: 'land', x: bx, y: by, w: bw, h: bh, sky: peakY - u };
  } else if (fam === 'switchback') {
    // A mountain road: every stretch at the very top or the very bottom of the
    // frame, joined by climbs and drops whose bends have a large radius. The
    // texts live in the pockets the road leaves — under a crest, between its
    // two slopes; over a valley, between its two climbs — so the road keeps the
    // whole height instead of sharing it with bands of text.
    var slotS = bw / n, dS = Math.min(u * 2.4, slotS * 0.16), rwS = Math.max(u * 1.8, Math.min(u * 2.8, bh * 0.06));
    var pinHS = dS * 2.4, gapS = u * 0.8;
    var crestY = by + pinHS + u * 0.4, valleyY = by + bh - rwS / 2 - u * 0.4;
    var RS = Math.min(slotS * 0.26, (valleyY - crestY) / 2);
    var sxs = items.map(function (it, i) { return bx + slotS * (i + 0.5); }), sys = items.map(function (it, i) { return i % 2 === 0 ? crestY : valleyY; });
    var swPts = [[bx, sys[0]]];
    var swArc = function (cx0, cy0, a0, a1) {
      for (var qa = 1; qa <= 16; qa++) { var aa = a0 + (a1 - a0) * qa / 16; swPts.push([cx0 + RS * Math.cos(aa), cy0 + RS * Math.sin(aa)]); }
    };
    for (var ks = 0; ks < n - 1; ks++) {
      var ys0 = sys[ks], ys1 = sys[ks + 1], xms = (sxs[ks] + sxs[ks + 1]) / 2, dirS = ys1 > ys0 ? 1 : -1;
      swPts.push([sxs[ks], ys0], [xms - RS, ys0]);
      swArc(xms - RS, ys0 + dirS * RS, -dirS * Math.PI / 2, 0);
      swPts.push([xms, ys1 - dirS * RS]);
      swArc(xms + RS, ys1 - dirS * RS, Math.PI, dirS > 0 ? Math.PI / 2 : Math.PI * 1.5);
    }
    swPts.push([sxs[n - 1], sys[n - 1]], [bx + bw, sys[n - 1]]);
    links.push({ points: swPts, arrow: false, asphalt: true, width: rwS });
    items.forEach(function (it, i) {
      node('dot', sxs[i] - dS / 2, sys[i] - dS / 2, dS, dS, 'dot', { num: String(i + 1) }, i, { shape: 'circle', pad: 0, padY: 0, pin: true, alwaysPin: true });
      var left = i === 0 ? bx : (sxs[i - 1] + sxs[i]) / 2 + rwS / 2 + gapS;
      var right = i === n - 1 ? bx + bw : (sxs[i] + sxs[i + 1]) / 2 - rwS / 2 - gapS;
      if (i % 2 === 0) {
        var topP = crestY + rwS / 2 + RS + gapS;
        node('card', left, topP, right - left, by + bh - topP, 'card', runs(it, { kicker: !atl, icon: true }), i, atl ? { plate: true, valign: 'start' } : { plain: true, valign: 'start' });
      } else {
        var bottomP = valleyY - Math.max(RS + rwS / 2, pinHS) - gapS;
        node('card', left, by, right - left, bottomP - by, 'card', runs(it, { kicker: !atl, icon: true }), i, atl ? { plate: true, valign: 'end' } : { plain: true, valign: 'end' });
      }
    });
    if (atl) scene = { kind: 'land', x: bx, y: by, w: bw, h: bh };
  }

  /*
   * The STAR: the one item marked \`emphasis\` is what the visual is about, and it
   * has to read that way at a glance — before this, every box had the same
   * weight and a chart coloured each bar its own colour, the spreadsheet look
   * the person kept naming. Where the family already gives emphasis a PLACE (a
   * hub's centre, a Venn's overlap, a tree's root…) that place is the treatment.
   * Elsewhere its box grows into the room around it — never over a neighbour,
   * never out of the frame, tried at three sizes — and is painted solid in the
   * first colour; on a chart the others turn grey (\`focus\`), the press's habit.
   * Growing is the one way the star moves anything, and it is measured here, in
   * the layout, so every look draws the same rectangles (G1).
   */
  var STAR_PLACE = { wheel: 1, wordcloud: 1, hourglass: 1, heatmap: 1, 'hero-stat': 1, 'quote-stat': 1, target: 1, hub: 1, mindmap: 1, tree: 1, fishbone: 1, venn: 1, converging: 1, diverging: 1, equation: 1, comparison: 1, 'comparison-table': 1 };
  var STAR_FOCUS = { waterfall: 1, bullet: 1, gauge: 1, bubbles: 1, bars: 1, columns: 1, line: 1, donut: 1, treemap: 1, progress: 1, pictogram: 1, stats: 1, funnel: 1 };
  var star = centerIdx >= 0 && centerIdx < n && !STAR_PLACE[fam] ? centerIdx : -1;
  var frame = { x: box.x, y: box.y, w: box.w, h: box.h };
  var inFrame = function (r) { return r.x >= frame.x - 0.5 && r.y >= frame.y - 0.5 && r.x + r.w <= frame.x + frame.w + 0.5 && r.y + r.h <= frame.y + frame.h + 0.5; };
  var itemOf = function (nd) { return nd.item != null ? nd.item : nd.tone; };
  var STAR_KINDS = { card: 1, band: 1, centre: 1, bar: 1, dot: 1, gauge: 1, icon: 0 };
  if (star >= 0) {
    nodes.forEach(function (nd) {
      if (itemOf(nd) !== star || nd.g === 'row') return;
      if (fam === 'line' && nd.item == null && nd.kind !== 'text') return;
      // Its own words beside a chart (a bar's label, a radar's legend) are set
      // in its colour and heavier: on a radar that is all the star has.
      if (nd.kind === 'text' && nd.t && nd.t.label && !nd.note) { nd.starText = true; return; }
      if (STAR_KINDS[nd.kind]) nd.star = true;
    });
    var others = nodes.filter(function (o) { return !o.star && o.kind !== 'track'; });
    nodes.forEach(function (nd) {
      if (!nd.star || nd.kind === 'bar' || nd.kind === 'gauge') return;
      // Neighbours it already touches (a pin on its card) are not in the way.
      var clear = others.filter(function (o) { return !mockyVisualOverlap(nd, o, 0); });
      var grows = nd.kind === 'dot' ? [1.45, 1.25] : [1.12, 1.07, 1.035];
      for (var gi = 0; gi < grows.length; gi++) {
        var f = grows[gi], gw = nd.w * f, gh = nd.h * f;
        var r = { x: nd.x - (gw - nd.w) / 2, y: nd.y - (gh - nd.h) / 2, w: gw, h: gh };
        if (!inFrame(r) || clear.some(function (o) { return mockyVisualOverlap(r, o, u * 0.25); })) continue;
        nd.x = r.x; nd.y = r.y; nd.w = r.w; nd.h = r.h; nd.grown = f;
        break;
      }
    });
  }

  /*
   * NOTES: a short annotation on an item (\`note\`), laid in the room beside its
   * box with a hairline to it — a chart's free space above its short bars, the
   * margin of a timeline. Never over another box; when nothing is free the note
   * is written in the box itself, after its detail, and goes with the details
   * when the box is short of room.
   */
  /* The free rectangle of this size nearest to a point: a scan of the frame
     on a grid of half a unit, clear of every box and of what was placed. */
  var placedExtra = [];
  /* Whether a rectangle crosses a drawn line — a curve, a reference, an axis:
     words laid over a line are words nobody reads. Sampled along each segment. */
  var linkDots = [];
  links.forEach(function (l) {
    if (!l.points || l.fill || l.leader) return;
    for (var k = 1; k < l.points.length; k++) {
      var a = l.points[k - 1], b = l.points[k], len = Math.hypot(b[0] - a[0], b[1] - a[1]), steps = Math.max(1, Math.ceil(len / (u * 0.6)));
      for (var q = 0; q <= steps; q++) linkDots.push([a[0] + (b[0] - a[0]) * q / steps, a[1] + (b[1] - a[1]) * q / steps]);
    }
  });
  var crossesLine = function (r) {
    var m = u * 0.25;
    return linkDots.some(function (p) { return p[0] > r.x - m && p[0] < r.x + r.w + m && p[1] > r.y - m && p[1] < r.y + r.h + m; });
  };
  function freeSpot(w, h, px, py) {
    var best = null, bd = Infinity, step = Math.max(4, u * 0.5);
    var avoid = nodes.filter(function (o) { return o.kind !== 'track'; }).concat(placedExtra);
    for (var yy = frame.y; yy + h <= frame.y + frame.h + 0.5; yy += step) {
      for (var xx = frame.x; xx + w <= frame.x + frame.w + 0.5; xx += step) {
        var r = { x: xx, y: yy, w: w, h: h };
        var cx = xx + w / 2, cy = yy + h / 2, d = (cx - px) * (cx - px) + (cy - py) * (cy - py);
        if (d >= bd) continue;
        if (avoid.some(function (o) { return mockyVisualOverlap(r, o, u * 0.3); }) || crossesLine(r)) continue;
        best = r; bd = d;
      }
    }
    return best;
  }

  // A reference's label sits on its line, at whichever end is clear of the boxes.
  nodes.forEach(function (rn) {
    if (!rn.reference || rn.refY == null) return;
    var gapR = u * 0.5;
    var tries = [[frame.x + frame.w - rn.w, rn.refY - rn.h - gapR, 'right'], [frame.x, rn.refY - rn.h - gapR, 'left'], [frame.x + frame.w - rn.w, rn.refY + gapR, 'right'], [frame.x, rn.refY + gapR, 'left']];
    for (var q = 0; q < tries.length; q++) {
      var r = { x: tries[q][0], y: Math.max(frame.y, Math.min(frame.y + frame.h - rn.h, tries[q][1])), w: rn.w, h: rn.h };
      if (nodes.some(function (o) { return o !== rn && o.kind !== 'track' && mockyVisualOverlap(r, o, u * 0.15); }) || crossesLine(r)) continue;
      rn.x = r.x; rn.y = r.y; rn.align = tries[q][2];
      rn.placed = true;
      break;
    }
    // Both ends taken: the free room nearest the line's right end.
    if (!rn.placed) {
      var spotR = freeSpot(rn.w, rn.h, frame.x + frame.w - rn.w / 2, rn.refY - rn.h);
      if (spotR) { rn.x = spotR.x; rn.y = spotR.y; rn.align = 'right'; }
    }
  });

  var notesPlaced = [];
  items.forEach(function (it, i) {
    if (!it.note || notesPlaced.length >= 3) return;
    // Its box with words first (a note can fall back into it), else its mark.
    var anchor = null, mark = null;
    nodes.forEach(function (nd) {
      if (itemOf(nd) !== i || (fam === 'line' && nd.item == null)) return;
      if (!anchor && (nd.kind === 'card' || nd.kind === 'band' || nd.kind === 'centre') && nd.g !== 'row') anchor = nd;
      if (!mark && (nd.kind === 'bar' || nd.kind === 'dot' || nd.kind === 'gauge')) mark = nd;
    });
    // On a chart the note points at the bar or the point, never at a legend.
    if (STAR_FOCUS[fam] && mark) anchor = mark;
    anchor = anchor || mark;
    if (!anchor) return;
    var fs = Math.max(minLabel, Math.min(u * 1.05, 22));
    var nw = Math.min(frame.w * 0.3, u * 15);
    var nl = mockyVisualLines(it.note, fs, nw, 1);
    var nh = isFinite(nl) ? nl * fs * 1.3 : Infinity;
    var gp = u * 1.1, A = anchor, placed = null;
    if (isFinite(nh)) {
      var tries = [
        [A.x + A.w + gp, A.y + A.h / 2 - nh / 2], [A.x + A.w / 2 - nw / 2, A.y - gp - nh],
        [A.x - gp - nw, A.y + A.h / 2 - nh / 2], [A.x + A.w / 2 - nw / 2, A.y + A.h + gp],
        [A.x + A.w + gp, A.y - nh - gp * 0.5], [A.x - gp - nw, A.y - nh - gp * 0.5],
      ];
      for (var q = 0; q < tries.length && !placed; q++) {
        var r = { x: Math.max(frame.x, Math.min(frame.x + frame.w - nw, tries[q][0])), y: Math.max(frame.y, Math.min(frame.y + frame.h - nh, tries[q][1])), w: nw, h: nh };
        var hit = nodes.some(function (o) { return mockyVisualOverlap(r, o, u * 0.3); }) || notesPlaced.some(function (o) { return mockyVisualOverlap(r, o, u * 0.3); }) || crossesLine(r);
        if (!hit) placed = r;
      }
      // Nothing free right beside it: the nearest free room in the frame, as
      // long as the hairline stays short enough to read as pointing at it.
      if (!placed) {
        placedExtra = notesPlaced;
        var spot = freeSpot(nw, nh, A.x + A.w / 2, A.y + A.h / 2);
        if (spot && Math.hypot(spot.x + nw / 2 - (A.x + A.w / 2), spot.y + nh / 2 - (A.y + A.h / 2)) < Math.max(frame.w, frame.h) * 0.45) placed = spot;
      }
    }
    if (placed) {
      var nd = node('text', placed.x, placed.y, placed.w, placed.h, 'note', { label: it.note }, i, { align: placed.x >= A.x + A.w ? 'left' : placed.x + placed.w <= A.x ? 'right' : 'center', pad: 0, padY: 0, note: true });
      notesPlaced.push(nd);
      // The hairline, between the nearest points of the two rectangles.
      var px = Math.max(placed.x, Math.min(A.x + A.w / 2, placed.x + placed.w)), py = Math.max(placed.y, Math.min(A.y + A.h / 2, placed.y + placed.h));
      var ax = Math.max(A.x, Math.min(px, A.x + A.w)), ay = Math.max(A.y, Math.min(py, A.y + A.h));
      if (Math.hypot(px - ax, py - ay) > u * 0.4) links.push({ points: [[px, py], [ax, ay]], arrow: false, faint: true, leader: true });
    } else if (anchor.t && (anchor.kind === 'card' || anchor.kind === 'band' || anchor.kind === 'centre')) {
      anchor.t.note = it.note;
    }
  });

  // ---- one size per role ----
  var groups = {};
  nodes.forEach(function (nd) { if (nd.g && nd.g !== 'none' && nd.g !== 'dot') (groups[nd.g] = groups[nd.g] || []).push(nd); });
  var maxByRole = { card: u * 2.1, head: u * 2.0, row: u * 1.6, band: u * 1.9, centre: u * 2.5, axis: u * 1.2, barlabel: u * 1.6, barvalue: u * 1.7, legend: u * 1.6, vlabel: u * 1.8, vcore: u * 1.3, op: u * 3.2, cell: u * 1.35, tick: u * 1.0, plabel: u * 1.05, gvalue: u * 2.4, note: u * 1.05, hero: u * 2.6, cdetail: u * 1.3, giant: u * 2.2, quote: u * 2.1, numeral: u * 1.7, chevnum: u * 1.6 };
  if (cloudSizes) cloudSizes.forEach(function (sz, k) { maxByRole['cloud' + k] = sz; });
  var type = {};
  Object.keys(groups).forEach(function (gk) {
    var list = groups[gk];
    var vs = list[0].valueScale || 1.6;
    type[gk] = mockyVisualFitGroup(list, Math.max(minLabel, maxByRole[gk] || u * 1.4), minLabel, vs, minDetail);
  });
  // A detail is never as large as a label of a superior role, and a row of a
  // comparison is never as large as its column's head.
  if (type.row && type.head && type.row.s.L > type.head.s.L * 0.86) {
    type.row.s.L = Math.max(minLabel, type.head.s.L * 0.86);
    type.row.s.D = Math.min(type.row.s.D, type.row.s.L * 0.76);
  }
  // A hero (a large key figure, a bento's big cell) is never set smaller than the cards beside it.
  if (type.card && type.hero && type.card.s.L > type.hero.s.L) {
    type.card.s.L = type.hero.s.L;
    type.card.s.D = Math.min(type.card.s.D, Math.max(minDetail, type.card.s.L * 0.78));
    type.card.s.V = type.card.s.L * (groups.card[0].valueScale || 1.6);
  }
  // The ORDER: a centre is never set smaller than what hangs off it. When the
  // centre cannot grow, the cards come down to it rather than invert it.
  if (type.card && type.centre && type.card.s.L > type.centre.s.L) {
    type.card.s.L = type.centre.s.L;
    type.card.s.D = Math.min(type.card.s.D, Math.max(minDetail, type.card.s.L * 0.78));
    type.card.s.V = type.card.s.L * (groups.card[0].valueScale || 1.6);
  }

  return {
    family: fam, W: W, H: H, u: u, doc: doc, nodes: nodes, links: links, type: type, scene: scene,
    star: star, focus: star >= 0 && !!STAR_FOCUS[fam],
    header: { title: title, T: T, subtitle: doc.subtitle, S: S, h: headerH },
    footer: doc.source ? { text: doc.source, F: F, y: H - footH + u * 0.6 } : null,
  };
}

function mockyVisualDonutPath(cx, cy, r0, r1, a0, a1) {
  var large = a1 - a0 > Math.PI ? 1 : 0;
  var p = function (r, a) { return (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2); };
  return 'M' + p(r1, a0) + ' A' + r1 + ' ' + r1 + ' 0 ' + large + ' 1 ' + p(r1, a1) + ' L' + p(r0, a1) + ' A' + r0 + ' ' + r0 + ' 0 ' + large + ' 0 ' + p(r0, a0) + ' Z';
}

// ---- motion ----------------------------------------------------------------
var MOCKY_VZ_NODE_MS = 480;
var MOCKY_VZ_LINK_MS = 520;
/** The whole entrance spreads over about this long, whatever the item count. */
var MOCKY_VZ_SPREAD = 1100;
var MOCKY_VZ_STEP_MAX = 130;
var MOCKY_VZ_EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';
var MOCKY_VZ_KEYFRAMES = '@keyframes mocky-vz-in{from{opacity:0;translate:0 var(--mocky-vz-rise,12px)}to{opacity:1;translate:0 0}}'
  + '@keyframes mocky-vz-grow{from{scale:var(--mocky-vz-sx,1) var(--mocky-vz-sy,1)}to{scale:1 1}}'
  + '@keyframes mocky-vz-draw{from{stroke-dashoffset:1;opacity:0.25}to{stroke-dashoffset:0;opacity:1}}'
  + '@keyframes mocky-vz-fade{from{opacity:0}to{opacity:1}}'
  + '@keyframes mocky-vz-flow{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}';

var mockyVisualStill = function () {
  try {
    if (window.__mockyAnimations === false || window.__mockyStill) return true;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  } catch (err) { return true; }
  return false;
};

/**
 * When each part of a layout arrives, in ms. Pure, like the layout.
 *
 * Boxes in the order the layout gave them, which is the order of the content;
 * a connector when the box it LEAVES has arrived — its source is the node
 * nearest its first point, which is how a flowchart reads its arrows without
 * this file knowing which family drew them. The step shrinks with the count so
 * a forty-cell chart takes as long as a four-step process: an entrance is
 * something read past, never waited for.
 */
function mockyVisualTimeline(lay) {
  var nodes = (lay && lay.nodes) || [], links = (lay && lay.links) || [];
  var n = nodes.length;
  var step = n ? Math.min(MOCKY_VZ_STEP_MAX, MOCKY_VZ_SPREAD / n) : 0;
  var start = lay && lay.header && lay.header.h ? 160 : 0;
  var nd = nodes.map(function (_, i) { return Math.round(start + i * step); });
  var lk = links.map(function (l) {
    if (!n || !l || !l.points || l.points.length < 2) return start;
    var p0 = l.points[0], best = 0, bd = Infinity;
    for (var i = 0; i < n; i++) {
      var r = nodes[i];
      var dx = Math.max(r.x - p0[0], 0, p0[0] - (r.x + r.w));
      var dy = Math.max(r.y - p0[1], 0, p0[1] - (r.y + r.h));
      var d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    return Math.round(nd[best] + MOCKY_VZ_NODE_MS * 0.5);
  });
  var end = start;
  nd.forEach(function (d) { end = Math.max(end, d + MOCKY_VZ_NODE_MS); });
  lk.forEach(function (d) { end = Math.max(end, d + MOCKY_VZ_LINK_MS); });
  var footer = n ? nd[n - 1] + Math.round(step) : start;
  end = Math.max(end, footer + MOCKY_VZ_NODE_MS);
  return { header: 0, nodes: nd, links: lk, footer: footer, total: end };
}

// ---- play -------------------------------------------------------------------
var MOCKY_VISUAL_PLAY = ${JSON.stringify(VISUAL_PLAY_BOUNDS)};

/**
 * The machine of a playable diagram as it is played, or null when nothing in it
 * can be pressed. TOLERANT, and the twin of \`normalPlay\` in lib/visuals/play.ts
 * (play.test.ts runs one corpus through both): a move that names a step the
 * family does not draw is dropped, an event with none left goes with it. A new
 * screen's machine was already held to the strict reading (check.ts); this is
 * for the screen somebody edited by hand, which must still draw.
 */
function mockyVisualPlayClean(raw, count) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.events)) return null;
  var B = MOCKY_VISUAL_PLAY;
  var str = function (v, max) { return typeof v === 'string' ? v.trim().slice(0, max) : ''; };
  var idx = function (v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v && v >= 0 && v < count; };
  var events = [];
  for (var k = 0; k < raw.events.length && events.length < B.events; k++) {
    var ev = raw.events[k];
    if (!ev || typeof ev !== 'object') continue;
    var label = str(ev.label, B.labelChars);
    if (!label || !Array.isArray(ev.moves)) continue;
    var moves = [], seen = {};
    for (var m = 0; m < ev.moves.length && moves.length < B.moves; m++) {
      var mv = ev.moves[m];
      if (!mv || !idx(mv.from) || !idx(mv.to) || seen[mv.from]) continue;
      seen[mv.from] = true;
      moves.push({ from: mv.from, to: mv.to, says: str(mv.says, B.lineChars) });
    }
    if (!moves.length) continue;
    moves.sort(function (a, b) { return a.from - b.from; });
    events.push({ label: label, moves: moves, refuse: str(ev.refuse, B.lineChars) });
  }
  var start = idx(raw.start) ? raw.start : 0;
  if (!(count > 0) || !events.some(function (e2) { return e2.moves.some(function (mv2) { return mv2.from === start; }); })) return null;
  return { start: start, hint: str(raw.hint, B.lineChars), again: str(raw.again, B.labelChars), events: events };
}

/** One press: where the machine is afterwards, and what it says. */
function mockyVisualPlayPress(machine, at, k) {
  var ev = machine.events[k];
  if (!ev) return { at: at, says: '', refused: false };
  for (var m = 0; m < ev.moves.length; m++) if (ev.moves[m].from === at) return { at: ev.moves[m].to, says: ev.moves[m].says, refused: false };
  return { at: at, says: ev.refuse, refused: true };
}

/** How many items the family draws: an index past it names nothing on the page. */
function mockyVisualPlayCount(family, doc) {
  var fam = MOCKY_VISUAL_FAMILIES.indexOf(family) >= 0 ? family : 'steps';
  return Math.min(mockyVisualClean(doc).items.length, MOCKY_VISUAL_BOUNDS[fam].max);
}

/**
 * The band under the drawing: one status line, then the buttons. Pure, and
 * decided BEFORE the layout, off the box alone — the layout is then given the
 * box less this band, so no family needs to know a diagram can be played.
 *
 * The status line reserves the height of the LONGEST sentence the machine can
 * say, up to three lines: sized to the sentence on show, every press would move
 * the buttons under the pointer that had just pressed one. The buttons are
 * packed on the same estimate of a text's width the layout sizes its type with,
 * a tenth wider, since a real button is a little wider than its words.
 */
function mockyVisualPlayBar(machine, W, H, floor) {
  var u = Math.max(6, Math.min(W, H) / 40);
  // The size of a card's detail, about: at the size of a footnote (the first
  // bench) the buttons read as a caption under the diagram, not as its controls.
  var F = Math.max(11, floor && floor.line ? floor.line : 0, Math.min(u * 1.3, 22));
  var button = Math.round(F * 2.3), padX = F, gap = Math.round(F * 0.6);
  var widths = machine.events.map(function (ev) { return mockyVisualTextW(ev.label, F) * 1.1 + padX * 2; });
  widths.push(machine.again ? mockyVisualTextW(machine.again, F) * 1.1 + padX * 2 + F : button);
  var rows = 1, line = 0;
  widths.forEach(function (w) {
    var ww = Math.min(w, W);
    if (line === 0) line = ww;
    else if (line + gap + ww <= W) line += gap + ww;
    else { rows++; line = ww; }
  });
  var lines = 1;
  var measure = function (t) {
    if (!t) return;
    var n = mockyVisualLines(t, F, W * 0.94, 1.05);
    lines = Math.max(lines, Math.min(3, isFinite(n) ? n : 3));
  };
  measure(machine.hint);
  machine.events.forEach(function (ev) { measure(ev.refuse); ev.moves.forEach(function (mv) { measure(mv.says); }); });
  var top = Math.round(u * 1.1), statusH = Math.round(lines * F * 1.45);
  return { F: F, button: button, padX: padX, gap: gap, rows: rows, lines: lines, top: top, statusH: statusH, h: top + statusH + gap + rows * button + (rows - 1) * gap };
}

/**
 * The rectangle the frame is drawn round, per item: the object a family draws
 * for it and the box that holds its words, taken together — a station of a line
 * is its drawing AND its name. An item drawn as a mark only (a dot on a road,
 * a bar) gets that mark. Read off the nodes the way a note finds its anchor, so
 * no family has to say where its states are; null for an item nothing draws.
 *
 * "The box that holds its words" is matched on the WORDS, not on the node's
 * index alone: a cycle sets its title in a centre whose index is 0, and the
 * first press of the first bench moved the frame off the title and onto the
 * second step — the first state had never been framed at all.
 *
 * And words set straight on a landscape (\`plain\`, or the paper card the atlas
 * turns them into, \`plate\`) are not a box to frame: their node is the BAND the
 * layout gave them, far larger than the card that shrinks to its words, and the
 * frame stood round empty ground beside a road. There the state is its SHAPE —
 * the numbered dot on the road, the chevron — which is also what a traveller
 * reads a position off.
 */
function mockyVisualPlayAnchors(lay, count) {
  var out = [], items = (lay.doc && lay.doc.items) || [];
  var words = [], shapes = [], motifs = [];
  for (var c = 0; c < count; c++) out.push(null);
  var itemOf = function (nd) {
    var i = nd.item != null ? nd.item : nd.tone;
    return typeof i === 'number' && Math.floor(i) === i && i >= 0 && i < count ? i : -1;
  };
  var add = function (i, nd) {
    var r = out[i];
    if (!r) { out[i] = { x: nd.x, y: nd.y, w: nd.w, h: nd.h }; return; }
    var x1 = Math.max(r.x + r.w, nd.x + nd.w), y1 = Math.max(r.y + r.h, nd.y + nd.h);
    r.x = Math.min(r.x, nd.x); r.y = Math.min(r.y, nd.y); r.w = x1 - r.x; r.h = y1 - r.y;
  };
  var BODY = { card: 1, band: 1, centre: 1 }, MARK = { bar: 1, dot: 1, gauge: 1 };
  lay.nodes.forEach(function (nd) {
    if (nd.note || nd.reference || nd.g === 'row') return;
    var i = itemOf(nd);
    if (i < 0) return;
    if (nd.kind === 'motif') (motifs[i] = motifs[i] || []).push(nd);
    else if (BODY[nd.kind] && !words[i] && nd.t && nd.t.label && items[i] && nd.t.label === items[i].label) words[i] = nd;
    // Its painted shape: a mark, or a box of its own — never a centre, which
    // is the title's place or the star's.
    else if (!shapes[i] && (MARK[nd.kind] || ((nd.kind === 'card' || nd.kind === 'band') && !nd.plain && !nd.plate))) shapes[i] = nd;
  });
  for (var i = 0; i < count; i++) {
    var w = words[i];
    if (motifs[i]) { for (var m = 0; m < motifs[i].length; m++) add(i, motifs[i][m]); if (w) add(i, w); }
    else if (w && !((w.plain || w.plate) && shapes[i])) add(i, w);
    else if (shapes[i]) { add(i, shapes[i]); out[i].round = shapes[i].shape === 'circle'; }
  }
  return out;
}

/**
 * A corner radius the direction STATES, in px: a length, or the Tailwind class
 * a DESIGN.md writes (the table readRadius reads, in designTokens.ts). Null
 * when nothing usable was given — the visual then keeps its own corners.
 */
var MOCKY_VISUAL_RADII = { 'rounded-none': 0, none: 0, 'rounded-sm': 2, rounded: 6, 'rounded-md': 8, 'rounded-lg': 10, 'rounded-xl': 14, 'rounded-2xl': 18, 'rounded-3xl': 26, 'rounded-full': 9999, full: 9999 };
function mockyVisualRadiusPx(v) {
  if (typeof v === 'number') return isFinite(v) && v >= 0 ? v : null;
  if (typeof v !== 'string') return null;
  var t = v.trim();
  if (Object.prototype.hasOwnProperty.call(MOCKY_VISUAL_RADII, t)) return MOCKY_VISUAL_RADII[t];
  var m = /^(\\d+(?:\\.\\d+)?)(px|rem)?$/.exec(t);
  return m ? Number(m[1]) * (m[2] === 'rem' ? 16 : 1) : null;
}
/** A face NAME and nothing else: a document's typography line cannot write CSS here. */
function mockyVisualFace(v) {
  return typeof v === 'string' && /^[\\p{L}\\p{N} -]{1,48}$/u.test(v.trim()) ? '"' + v.trim() + '", ui-sans-serif, system-ui, sans-serif' : undefined;
}

/*
 * Phosphor's icons (MIT, https://phosphoricons.com), in the style \`iconStyle\`
 * names — lib/visuals/icons.ts. The path data is one script per style under
 * /icons/ (scripts/vendor-icons.mjs), loaded here the first time a visual
 * needs it: the frame's CSP refuses fetch, and putting 1,512 icons in every
 * preview to draw a dozen would make every visual a megabyte. The space an
 * icon takes is reserved by the layout whether or not the file has arrived, so
 * its arrival redraws nothing but the icon. On a still path (a capture, "Sans
 * animation") the load holds \`__mockyStillPending\`, as the handwriting fonts do.
 *
 * With NO \`iconStyle\`, a name the old \`Icon\` namespace knows is drawn by it,
 * exactly as before: a screen made before Phosphor keeps its icons. Any other
 * name is drawn by Phosphor's line style — before, it drew an empty slot.
 */
var MOCKY_VISUAL_ICON_STYLES = ${JSON.stringify(VISUAL_ICON_STYLES)};
var MOCKY_VISUAL_ICON_ALIASES = ${JSON.stringify(ICON_ALIASES)};
var mockyVisualIconWaits = {};
function mockyVisualIconSet(style) {
  try { var d = window.MockyPhosphor; return (d && d[style]) || null; } catch (err) { return null; }
}
function mockyVisualIconKey(name, set) {
  if (typeof name !== 'string' || !name.trim()) return '';
  var k = name.trim().replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Za-z])([0-9])/g, '$1-$2').replace(/[\\s_]+/g, '-').toLowerCase();
  if (set && set[k]) return k;
  return MOCKY_VISUAL_ICON_ALIASES[k] || MOCKY_VISUAL_ICON_ALIASES[k.replace(/-(\\d)/g, '$1')] || k;
}
function mockyVisualLegacyIcon(name) {
  return typeof Icon !== 'undefined' && Icon && typeof name === 'string' && name && typeof Icon[name] === 'function' ? Icon[name] : null;
}
/** The style this visual has to load, or '' when it draws no Phosphor icon. */
function mockyVisualIconNeed(doc, style, family) {
  var items = doc && Array.isArray(doc.items) ? doc.items : [];
  // A pictogram draws 'Users' for an item that names no icon.
  var any = family === 'pictogram', legacyMiss = false;
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    if (!it || typeof it.icon !== 'string' || !it.icon) continue;
    any = true;
    if (!mockyVisualLegacyIcon(it.icon)) legacyMiss = true;
  }
  if (style) return any ? style : '';
  return legacyMiss ? 'line' : '';
}
function mockyVisualIconLoad(style, done) {
  if (mockyVisualIconSet(style)) { done(); return; }
  var waits = mockyVisualIconWaits[style];
  if (waits === 'failed') { done(); return; }
  if (waits) { waits.push(done); return; }
  waits = mockyVisualIconWaits[style] = [done];
  var held = mockyVisualStill();
  if (held) { try { window.__mockyStillPending = (window.__mockyStillPending || 0) + 1; } catch (err) {} }
  var settle = function (ok) {
    if (held) { held = false; try { window.__mockyStillPending = Math.max(0, (window.__mockyStillPending || 0) - 1); } catch (err) {} }
    mockyVisualIconWaits[style] = ok ? null : 'failed';
    for (var i = 0; i < waits.length; i++) { try { waits[i](); } catch (err) {} }
  };
  try {
    var tag = document.createElement('script');
    tag.src = '/icons/phosphor-' + style + '.js';
    tag.async = true;
    tag.onload = function () { settle(!!mockyVisualIconSet(style)); };
    tag.onerror = function () { settle(false); };
    document.head.appendChild(tag);
  } catch (err) { settle(false); }
}

function Visual(props) {
  var p = props || {};
  var e = React.createElement;
  var ref = React.useRef(null);
  var id = React.useState(function () { return 'mocky-visual-' + (++mockyVisualSeq); })[0];
  // The document around it, when there is one (snippets/Document.ts): its
  // format decides the smallest type the visual may set.
  var docCtx = typeof MockyDocContext !== 'undefined' ? React.useContext(MockyDocContext) : null;
  var floor = docCtx && Object.prototype.hasOwnProperty.call(MOCKY_VISUAL_FLOORS, docCtx.id) ? MOCKY_VISUAL_FLOORS[docCtx.id] : null;
  var motion = p.motion === 'reveal' || p.motion === 'flow' ? p.motion : 'none';
  /* Read once, at mount, like <Handwriting>: a still path decided later would
     leave an entrance half played in a capture. */
  var stillRef = React.useRef(null);
  if (stillRef.current === null) stillRef.current = mockyVisualStill();
  var moving = motion !== 'none' && !stillRef.current;
  var shownSt = React.useState(!moving);
  var shown = shownSt[0], setShown = shownSt[1];
  /* Played when it scrolls into view: an entrance at the foot of a page that
     ran before anyone got there was never seen. */
  React.useEffect(function () {
    if (shown) return undefined;
    var node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') { setShown(true); return undefined; }
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) if (entries[i].isIntersecting) { setShown(true); io.disconnect(); return; }
    }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(node);
    return function () { io.disconnect(); };
  }, [shown]);
  /* Once the entrance is over, the markup goes back to the still one. A
     finished animation still holds each part on a compositing layer of its own,
     and in Edge that redraws the edges of the type and the bars a shade apart
     from the visual it ended on — 5,000 pixels of a slide, measured. */
  var settledSt = React.useState(false);
  var settled = settledSt[0], setSettled = settledSt[1];
  var entranceMs = React.useRef(0);
  React.useEffect(function () {
    if (!moving || !shown || settled) return undefined;
    var t = setTimeout(function () { setSettled(true); }, entranceMs.current + 80);
    return function () { clearTimeout(t); };
  }, [moving, shown, settled]);
  var st = React.useState([p.width || 1200, p.height || 675, false]);
  var size = st[0], setSize = st[1];
  React.useLayoutEffect(function () {
    var el = ref.current;
    if (!el) return undefined;
    function read() {
      var w = el.clientWidth, h = el.clientHeight;
      if (!(w > 0)) return;
      // A parent with no height gives none: the visual then takes 16:9 of its width.
      var auto = !(h > 40);
      var hh = auto ? Math.round(w * 9 / 16) : h;
      setSize(function (prev) { return Math.abs(prev[0] - w) < 1 && Math.abs(prev[1] - hh) < 1 && prev[2] === auto ? prev : [w, hh, auto]; });
    }
    read();
    if (typeof ResizeObserver === 'undefined') return undefined;
    var ro = new ResizeObserver(read);
    ro.observe(el);
    return function () { ro.disconnect(); };
  }, []);

  // The icons' style, and the file it needs — a hook before any return, every render.
  var iconStyle = MOCKY_VISUAL_ICON_STYLES.indexOf(p.iconStyle) >= 0 ? p.iconStyle : '';
  var iconNeed = mockyVisualIconNeed(p.doc, iconStyle, p.family);
  var iconTick = React.useState(0);
  React.useEffect(function () {
    if (!iconNeed || mockyVisualIconSet(iconNeed)) return undefined;
    var live = true;
    mockyVisualIconLoad(iconNeed, function () { if (live) iconTick[1](function (n) { return n + 1; }); });
    return function () { live = false; };
  }, [iconNeed]);

  /* Where the machine of a playable diagram is, and the last thing it said:
     null is its start and its hint, so a machine read again after an edit
     begins where it says and not where the last one was left. Hooks before any
     return, every render, like the icons'. */
  var playAt = React.useState(null);
  var playSaid = React.useState(null);

  var W = size[0], H = size[1];
  /*
   * A capture draws the DIAGRAM: a thumbnail, a PDF or a slide with buttons on
   * it is a picture of a control nobody can press. Only \`__mockyStill\` — "Sans
   * animation" and reduced motion still play, they only lose the glide. With no
   * window at all (the suite's static render) the bar is drawn, so it can be read.
   *
   * And never inside a <Doc> (lib/visuals/usage.ts: a document is a still). Its
   * live preview used to draw the buttons its PDF did not have, so the page a
   * person approved was not the page that came out of the printer.
   */
  var playOff = !!docCtx;
  try { playOff = playOff || (typeof window !== 'undefined' && !!window.__mockyStill); } catch (err) { playOff = true; }
  var playCount = mockyVisualPlayCount(p.family, p.doc);
  var machine = playOff ? null : mockyVisualPlayClean(p.doc && p.doc.play, playCount);
  var playBar = machine ? mockyVisualPlayBar(machine, W, H, floor) : null;
  // A box the band would take two fifths of is a box for the diagram alone:
  // short of room a visual gives up its details first, never its drawing.
  if (playBar && playBar.h > H * 0.4) { machine = null; playBar = null; }
  // The whole box, kept for the root; from here on H is the drawing's.
  var boxH = H;
  if (playBar) H = H - playBar.h;
  // One rendering since 2026-11-30, the atlas plate: a \`look\` an older screen
  // still names (flat, neon, sketch…) is drawn as one.
  var lay = mockyVisualLayout(p.family, p.doc, W, H, { floor: floor, layout: p.layout, subject: typeof p.motifs === 'string' && /<g\\s+id=["']m0["']/.test(p.motifs) });
  // The direction's corners and display face, written on the element by Mocky
  // after the generation (lib/visuals/read.ts, setVisualDirection) — never
  // left to the model, which drew rounded boxes on a square-cornered poster.
  var rpx = mockyVisualRadiusPx(p.radius);
  var corner = function (r) { return rpx == null ? r : Math.min(rpx, r); };
  var headFace = mockyVisualFace(p.headingFont) || MOCKY_VISUAL_ATLAS.serif;
  // A serif set at its book weight reads as print; a sans heading keeps a touch more.
  var atlasWeight = mockyVisualFace(p.headingFont) ? 500 : 400;
  var u = lay.u;
  var variant = p.variant === 'solid' || p.variant === 'outline' ? p.variant : 'soft';
  var ground = mockyVisualRgb(p.ground) ? p.ground : '#ffffff';
  var ink = mockyVisualRgb(p.ink) ? p.ink : mockyVisualInkOn(ground, ['#111827'], 7);
  var colors = (Array.isArray(p.colors) ? p.colors : []).filter(function (c) { return mockyVisualRgb(c); });
  if (!colors.length) colors = mockyVisualRgb(p.color) ? [p.color] : MOCKY_VISUAL_DEFAULT_COLORS;
  /*
   * Atlas: the page's ground warmed into paper (light pages only), its ink pulled
   * towards a printer's navy, its palette muted; then one DEEP colour (the
   * first, darkened) for the part the diagram turns on, one warm ACCENT (the
   * warmest of the palette) for numbers, kickers and the dots of the leaders,
   * and a lighter paper for markers and chips.
   */
  var lightPage = mockyVisualLum(ground) > 0.45;
  // The ground is the PAGE's, never warmed into a sheet of paper: a sheet of
  // another tone reads as a card pasted on the page (decided with the user on
  // 2026-12-02 — a diagram sits straight on its page, VISUAL_FRAMELESS).
  if (lightPage) ink = mockyVisualInkOn(ground, [mockyVisualMix(ink, MOCKY_VISUAL_ATLAS.ink, 0.8), ink], 7);
  colors = colors.map(mockyVisualMute);
  var deep = lightPage ? mockyVisualMix(colors[0], '#0c1a24', 0.5) : mockyVisualMix(colors[0], '#ffffff', 0.12);
  var warmest = colors.slice().sort(function (a, b) { var x = mockyVisualRgb(a), y = mockyVisualRgb(b); return (y[0] - (y[1] + y[2]) / 2) - (x[0] - (x[1] + x[2]) / 2); })[0];
  var accent = mockyVisualMark(mockyVisualMix(warmest, '#5a1a0c', 0.15), ground, ink, 4.5);
  var paperHi = lightPage ? mockyVisualMix(ground, '#ffffff', 0.6) : mockyVisualMix(ground, '#ffffff', 0.08);
  var tone = function (i) { return colors[((i % colors.length) + colors.length) % colors.length]; };
  /* The colour of an ITEM's parts. On a chart with a star (\`lay.focus\`) the star
     takes the first colour and the rest one grey, measured at 3:1 on the ground
     like any mark; anywhere else an item keeps its own colour. */
  var focusGrey = lay.focus ? mockyVisualMark(mockyVisualMix(ink, ground, 0.62), ground, ink, 3) : null;
  var toneOf = function (i) { return !focusGrey ? tone(i) : i === lay.star ? tone(0) : focusGrey; };
  // A part whose colour MEANS something (a waterfall's rise or fall) keeps it, unless a star greys the rest.
  var itemTone = function (nd) { return nd.semantic && !focusGrey ? tone(nd.tone) : toneOf(Math.max(0, nd.item != null ? nd.item : nd.tone)); };
  var muted = mockyVisualMix(ink, ground, 0.35);
  var line = mockyVisualMix(ink, ground, 0.55);
  var stroke = Math.max(1.5, u * 0.14);
  var timing = moving ? mockyVisualTimeline(lay) : null;
  if (timing) entranceMs.current = timing.total;
  /* The entrance's own timing, gone once it has played; the pulse keeps \`timing\`. */
  var tl = timing && !settled ? timing : null;
  var play = shown ? 'running' : 'paused';
  /* An animation, as the style properties to merge. 'both': before its delay a
     part is held at its first frame, so nothing shows ahead of its turn. */
  function anim(name, ms, delay, extra) {
    return Object.assign({ animation: name + ' ' + ms + 'ms ' + MOCKY_VZ_EASE + ' ' + Math.max(0, Math.round(delay)) + 'ms both', animationPlayState: play }, extra || {});
  }
  function withStyle(el, add) {
    return React.cloneElement(el, { style: Object.assign({}, el.props.style, add) });
  }
  var rise = { '--mocky-vz-rise': Math.max(6, u * 0.6).toFixed(1) + 'px' };

  function paint(nd) {
    var c = itemTone(nd);
    // A heat-map cell: one colour, its strength the cell's level; no number, a neutral tint.
    if (nd.heat !== undefined) {
      var hf = nd.heat == null ? mockyVisualMix(ground, ink, 0.05) : mockyVisualMix(ground, c, 0.1 + 0.75 * nd.heat);
      var ht = mockyVisualInkOn(hf, [ink, ground, '#000000', '#ffffff']);
      return { fill: hf, border: 'none', text: ht, mark: ht, sub: ht };
    }
    var fill, border = 'none', text, mark;
    if (!nd.plain) {
      // A pane of the muted colour with a hairline of the same; what the
      // diagram turns on (the star, a centre, a result) in the deep colour,
      // the paper's light words on it. Words laid ON a painted shape (a slice,
      // a chevron) are measured on that shape's own fill.
      if (nd.onFill) { fill = mockyVisualMix(ground, c, 0.42); text = mockyVisualInkOn(fill, [ink]); mark = mockyVisualMark(mockyVisualMix(c, '#000000', 0.3), fill, ink, 3); }
      else if (nd.tile && !nd.star) { fill = mockyVisualMix(ground, c, 0.34); text = mockyVisualInkOn(fill, [ink]); mark = mockyVisualMark(mockyVisualMix(c, '#000000', 0.35), fill, ink, 3); }
      else if (nd.plate) { fill = paperHi; border = '1px solid ' + mockyVisualMix(ground, '#7a5a3c', 0.42); text = mockyVisualInkOn(fill, [ink]); mark = mockyVisualMark(accent, fill, ink, 3); }
      else if (nd.pale) {
        fill = mockyVisualMix(ground, c, 0.14);
        border = '1px solid ' + mockyVisualMix(ground, c, 0.45);
        text = mockyVisualInkOn(fill, [ink]); mark = mockyVisualMark(mockyVisualMix(c, '#000000', 0.2), fill, ink, 3);
      } else if (nd.star || nd.solid || variant === 'solid') {
        fill = deep;
        text = mockyVisualInkOn(fill, [paperHi, '#ffffff', ink]);
        mark = mockyVisualInkOn(fill, [mockyVisualMix(c, '#ffffff', 0.62), text], 3);
      } else {
        fill = mockyVisualMix(ground, c, nd.soft ? 0.1 : 0.2);
        border = nd.borderless ? 'none' : '1px solid ' + mockyVisualMix(ground, c, 0.55);
        text = mockyVisualInkOn(fill, [ink]);
        mark = mockyVisualMark(mockyVisualMix(c, '#000000', 0.2), fill, ink, 3);
      }
    } else { fill = 'transparent'; text = mockyVisualInkOn(ground, [ink]); mark = mockyVisualMark(c, ground, ink, 3); }
    return { fill: fill, border: border, text: text, mark: mark, sub: mockyVisualContrast(mockyVisualMix(text, fill === 'transparent' ? ground : fill, 0.18), fill === 'transparent' ? ground : fill) >= 4.5 ? mockyVisualMix(text, fill === 'transparent' ? ground : fill, 0.18) : text };
  }
  var rgba = function (hex, a) { var v = mockyVisualRgb(hex) || [0, 0, 0]; return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + a + ')'; };
  function radius(nd) {
    if (nd.shape === 'circle') return Math.min(nd.w, nd.h) / 2;
    if (nd.shape === 'pill') return corner(Math.min(nd.w, nd.h) / 2);
    return rpx == null ? Math.min(u * 0.8, nd.h / 4, nd.w / 4) : Math.min(rpx, nd.h / 2, nd.w / 2);
  }
  function iconOf(name, sz, color) {
    var Ico = iconStyle ? null : mockyVisualLegacyIcon(name);
    if (Ico) return e(Ico, { size: sz, strokeWidth: 2, style: { color: color, width: sz, height: sz, display: 'block' } });
    var set = mockyVisualIconSet(iconStyle || 'line');
    var key = set ? mockyVisualIconKey(name, set) : '';
    var inner = key && set[key];
    if (!inner) return null;
    return e('svg', {
      xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 256 256', width: sz, height: sz, fill: color, 'aria-hidden': 'true',
      'data-mocky-icon': key, style: { color: color, width: sz, height: sz, display: 'block' },
      dangerouslySetInnerHTML: { __html: inner },
    });
  }

  var children = [];
  if (lay.header.h) {
    children.push(e('div', { key: 'h', style: { position: 'absolute', left: 0, top: 0, width: W, textAlign: 'left' } },
      lay.header.title ? e('div', { style: { fontSize: lay.header.T, lineHeight: 1.12, fontWeight: atlasWeight, fontFamily: headFace, color: ink, letterSpacing: '-0.01em' } }, lay.header.title) : null,
      lay.header.subtitle ? e('div', { style: { fontSize: lay.header.S, lineHeight: 1.35, color: muted, marginTop: lay.header.title ? u * 0.5 : 0, maxWidth: W * 0.9 } }, lay.header.subtitle) : null));
    if (tl) children[children.length - 1] = withStyle(children[children.length - 1], anim('mocky-vz-in', MOCKY_VZ_NODE_MS, tl.header, rise));
  }

  /*
   * The atlas's PLATES: a landscape under a road, a sea under a berg, a peak,
   * a track, orbits. Decoration in the sense of G5 — painted under every
   * connector and every box, never carrying a word — and drawn in the natural
   * tints of an illustrated map rather than the palette: the palette marks
   * the items, the plate is the place they stand in. Trees are placed where
   * no box, marker or road is, by a seeded hand, so a capture and the preview
   * plant the same forest.
   */
  var nat = function (c) { return mockyVisualLum(ground) > 0.45 ? c : mockyVisualMix(c, ground, 0.6); };
  var sceneWater = lay.scene && lay.scene.kind === 'iceberg' ? nat('#adcdd2') : null;
  var ATLAS_TREES = [
    { bx: 205, by: 312, h: 58, parts: [['e', 205, 312, 24, 4, '#769480', 0.35], ['p', 'M204 312l1-29h3l1 29m-2-11-8-10m8 6 9-12', '#6f5a43', '#6f5a43', 1.5], ['p', 'M190 291c-9-2-12-10-7-16-2-7 3-13 10-14-1-8 7-14 14-12 8 0 13 5 13 11 7 1 11 7 8 13 6 8 0 17-8 17-5 5-12 6-18 2-5 3-9 1-12-1z', '#426b60'], ['p', 'M197 267c-3-6 1-12 8-13 6-2 11 3 11 8 5 0 9 5 8 9-4-3-8-3-12-1-7-5-12-3-15-3zM185 277c4-5 10-5 14-2-6 1-8 4-10 8z', '#7da188'], ['s', 'M206 306v-26m0 15-8-8m8 4 8-7', '#a6b399', 1.25]] },
    { bx: 252, by: 325, h: 46, parts: [['e', 252, 325, 17, 3, '#769480', 0.35], ['p', 'M250 325l1-25h3l1 25z', '#6f5a43'], ['p', 'M253 280c-2 7-6 12-11 17l5-1c-2 5-7 10-11 13l6-1-6 6c8 3 19 4 31 0l-6-6 5 1c-5-4-9-10-11-14l4 1c-3-4-5-9-6-16z', '#577d65'], ['p', 'M252 287l-2 11-7 5 6-1-7 8 8-3 2 5z', '#8ba88c']] },
    { bx: 515, by: 282, h: 75, parts: [['e', 515, 282, 25, 4, '#769480', 0.4], ['p', 'M513 282l1-36h4l1 36z', '#6f5a43'], ['p', 'M516 208c-3 11-9 19-15 25l6-1c-3 7-9 13-16 18l8-1c-3 6-8 11-13 15 15 5 37 5 56-1-6-3-12-9-15-14l8 2c-7-5-13-12-16-20l5 2c-4-7-6-15-8-25z', '#345e57'], ['p', 'M515 218c-2 9-6 15-11 20l7-2c-2 8-7 13-13 17l10-3-8 9 10-2 5 5z', '#719482'], ['s', 'M516 272v-32m0 15 6-7', '#9cb199', 1.3]] },
    { bx: 570, by: 243, h: 58, parts: [['e', 570, 243, 22, 4, '#769480', 0.4], ['p', 'M568 243l1-32h3l2 32z', '#6f5a43'], ['p', 'M555 226c-5-2-9-7-6-13-3-6 0-13 6-15 0-7 7-12 13-11 7-4 16 1 17 8 7 1 10 8 7 13 6 6 3 14-3 17-3 5-11 6-16 4-6 3-12 1-18-3z', '#4d765d'], ['p', 'M555 206c-2-6 4-11 10-10 2-5 8-6 12-2 3 2 4 5 3 8-5-2-9-1-12 2-6-3-9-1-13 2z', '#91a883'], ['s', 'M571 235v-22m0 10-7-6m7 3 6-7', '#b3bd98', 1.3]] },
  ];
  function atlasTree(kind, x, gy, h, key) {
    var t = ATLAS_TREES[kind % ATLAS_TREES.length], k = h / t.h;
    return e('g', { key: key, transform: 'translate(' + (x - t.bx * k).toFixed(1) + ' ' + (gy - t.by * k).toFixed(1) + ') scale(' + k.toFixed(3) + ')' },
      t.parts.map(function (q, j) {
        if (q[0] === 'e') return e('ellipse', { key: j, cx: q[1], cy: q[2], rx: q[3], ry: q[4], fill: nat(q[5]), opacity: q[6] });
        if (q[0] === 's') return e('path', { key: j, d: q[1], fill: 'none', stroke: nat(q[2]), strokeWidth: q[3], strokeLinecap: 'round' });
        return e('path', { key: j, d: q[1], fill: nat(q[2]), stroke: q[3] ? nat(q[3]) : 'none', strokeWidth: q[4] || 0, strokeLinecap: 'round' });
      }));
  }
  /* Where nothing must be covered: every box, marker and word, and the road. */
  var sceneBlocks = lay.nodes.filter(function (nd) { return nd.kind !== 'disc' && nd.kind !== 'knob'; }).map(function (nd) { return { x: nd.x - u * 0.5, y: nd.y - u * 0.5, w: nd.w + u, h: nd.h + u }; });
  var sceneRoad = [];
  lay.links.forEach(function (l) { if ((l.asphalt || l.road || l.trail) && l.points) sceneRoad = sceneRoad.concat(l.points); });
  function sceneClear(r, roadW) {
    for (var q = 0; q < sceneBlocks.length; q++) if (mockyVisualOverlap(r, sceneBlocks[q], 0)) return false;
    for (var p2 = 0; p2 < sceneRoad.length; p2++) {
      var pt = sceneRoad[p2];
      if (pt[0] > r.x - roadW && pt[0] < r.x + r.w + roadW && pt[1] > r.y - roadW && pt[1] < r.y + r.h + roadW) return false;
    }
    return true;
  }
  /* Trees along a line of ground y(x), from x0 to x1, at most "count". */
  function plant(out, yAt, x0, x1, h, count, seed, roadW) {
    var rnd = mockyVisualRand(seed), placed = 0, step = (x1 - x0) / Math.max(1, count * 2.2);
    for (var tx = x0 + step * 0.5; tx < x1 && placed < count; tx += step * (0.7 + rnd() * 0.9)) {
      var th = h * (0.75 + rnd() * 0.45), tw = th * 0.9, gy = yAt(tx) + th * 0.08;
      var r = { x: tx - tw / 2, y: gy - th, w: tw, h: th };
      if (r.x < lay.scene.x0 || r.x + r.w > lay.scene.x1) continue;
      if (!sceneClear(r, roadW)) continue;
      out.push(atlasTree(Math.floor(rnd() * 4), tx, gy, th, 't' + seed + '-' + placed));
      placed++;
    }
  }
  function smooth(pts) {
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var q = 1; q < pts.length - 1; q++) d += ' Q' + pts[q][0].toFixed(1) + ' ' + pts[q][1].toFixed(1) + ' ' + ((pts[q][0] + pts[q + 1][0]) / 2).toFixed(1) + ' ' + ((pts[q][1] + pts[q + 1][1]) / 2).toFixed(1);
    var l2 = pts[pts.length - 1];
    return d + ' L' + l2[0].toFixed(1) + ' ' + l2[1].toFixed(1);
  }
  /* A line of ground: a few slow waves, the same on every render. */
  function groundLine(x0, x1, y0, amp, seed) {
    var rnd = mockyVisualRand(seed), ph = rnd() * 6, ph2 = rnd() * 6, f1 = 1.6 + rnd(), f2 = 3.4 + rnd() * 2;
    return function (x) { var t = (x - x0) / Math.max(1, x1 - x0); return y0 + amp * (Math.sin(t * f1 * Math.PI + ph) * 0.7 + Math.sin(t * f2 * Math.PI + ph2) * 0.3); };
  }
  function band(yAt, x0, x1, bottom, fill, key) {
    var pts = [];
    for (var x = x0; x <= x1 + 0.1; x += Math.max(6, (x1 - x0) / 60)) pts.push([x, yAt(x)]);
    return e('path', { key: key, d: smooth(pts) + ' L' + x1.toFixed(1) + ' ' + bottom.toFixed(1) + ' L' + x0.toFixed(1) + ' ' + bottom.toFixed(1) + ' Z', fill: fill });
  }
  function contour(yAt, x0, x1, dy, key) {
    var pts = [];
    for (var x = x0; x <= x1 + 0.1; x += Math.max(6, (x1 - x0) / 60)) pts.push([x, yAt(x) + dy]);
    return e('path', { key: key, d: smooth(pts), fill: 'none', stroke: nat('#7f9b83'), strokeOpacity: 0.5, strokeWidth: 1 });
  }
  /* A free spot for the sun, among a few a painter would choose. */
  function sunAt(cands, r) {
    for (var q = 0; q < cands.length; q++) { var c0 = cands[q]; if (sceneClear({ x: c0[0] - r, y: c0[1] - r, w: 2 * r, h: 2 * r }, 0)) return c0; }
    return null;
  }
  /* Elements of a scene cut away around every node that carries words (G5). */
  function wordMasked(els, tag) {
    var mid2 = id + '-wm-' + tag, holes2 = [e('rect', { key: 'all', x: -W, y: -H, width: W * 3, height: H * 3, fill: '#ffffff' })];
    lay.nodes.forEach(function (nd, k5) { var t5 = nd.t || {}; if (t5.label || t5.value || t5.detail || t5.num) holes2.push(e('rect', { key: 'h' + k5, x: nd.x - u * 0.5, y: nd.y - u * 0.5, width: nd.w + u, height: nd.h + u, rx: u * 0.5, fill: '#000000' })); });
    return e('g', { key: 'wm' + tag }, e('defs', null, e('mask', { id: mid2, maskUnits: 'userSpaceOnUse', x: -W, y: -H, width: W * 3, height: H * 3 }, holes2)), e('g', { mask: 'url(#' + mid2 + ')' }, els));
  }
  /* Two birds in flight, where nothing else is. */
  function birds(out, x, y, s, key) {
    if (!sceneClear({ x: x - s, y: y - s * 2.2, w: s * 5.4, h: s * 3 }, 0)) return;
    out.push(e('path', { key: key, d: 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + ' q' + s + ' ' + -s + ' ' + 2 * s + ' 0 q' + s + ' ' + -s + ' ' + 2 * s + ' 0 M' + (x + s * 2.6).toFixed(1) + ' ' + (y - s * 1.6).toFixed(1) + ' q' + s * 0.7 + ' ' + -s * 0.7 + ' ' + s * 1.4 + ' 0 q' + s * 0.7 + ' ' + -s * 0.7 + ' ' + s * 1.4 + ' 0', fill: 'none', stroke: mockyVisualMix(ink, ground, 0.45), strokeWidth: 1.3, strokeLinecap: 'round' }));
  }
  /*
   * The furniture of a printed map, around the drawing: a neat line with its
   * graduated border, a compass rose and a scale bar in two free corners, and
   * relief lines in the others — masked around every box that holds words.
   */
  function atlasMap() {
    var out = [], t0 = plateTop, t1 = plateBot, fr = u * 0.9, lad = u * 0.32;
    var lineC = mockyVisualMix(ink, ground, 0.5), darkC = mockyVisualMix(ink, ground, 0.32);
    // The neat line, doubled, around the whole sheet (the title inside it),
    // its border graduated in alternate fills.
    var ox = -fr - lad, oy = -fr - lad, ow = W + 2 * (fr + lad), oh = t1 + 2 * (fr + lad);
    // The neat line itself is no longer drawn: around a diagram it is a
    // frame, and a diagram sits straight on its page (VISUAL_FRAMELESS). Its
    // measures still place the furniture below.
    void ox; void oy; void ow; void oh; void lineC; void darkC; void lad;
    if (compassAt) out.push(compass(compassAt[0], compassAt[1], compassR));
    // The scale bar along the foot, where it is free.
    var sbW = u * 9, sbH = Math.max(3, u * 0.36), sbY = t1 - u * 0.6;
    var sb = [[u * 0.6, sbY], [W - sbW - u * 0.6, sbY]].filter(function (q) { return sceneClear({ x: q[0], y: q[1] - sbH * 2, w: sbW, h: sbH * 3 }, 0); })[0];
    if (sb) {
      var segs = [];
      for (var sq = 0; sq < 4; sq++) segs.push(e('rect', { key: 'sb' + sq, x: sb[0] + sbW / 4 * sq, y: sb[1] - sbH, width: sbW / 4, height: sbH, fill: sq % 2 ? paperHi : darkC, stroke: darkC, strokeWidth: 0.75 }));
      segs.push(e('path', { key: 'sbt', d: 'M' + sb[0] + ' ' + (sb[1] - sbH * 2) + 'v' + sbH * 2 + 'M' + (sb[0] + sbW / 2) + ' ' + (sb[1] - sbH * 1.6) + 'v' + sbH * 1.6 + 'M' + (sb[0] + sbW) + ' ' + (sb[1] - sbH * 2) + 'v' + sbH * 2, stroke: darkC, strokeWidth: 0.75 }));
      out.push(e('g', { key: 'sb' }, segs));
    }
    // A chart's own axes are its lines: no relief under them.
    // Nor on a landscape, nor around what the orbits already circle.
    if (lay.family === 'quadrant-chart' || lay.scene.kind !== 'map') return out;
    // Relief: one or two hills seen from above, where their summit is free,
    // each a few closed lines of slow, even curves.
    var rel = [], base = (t1 - t0) * 0.24, cands = [[W - base * 1.5, t1 - base * 0.9], [base * 1.5, t0 + base * 0.9], [W - base * 1.5, t0 + base * 0.9], [base * 1.5, t1 - base * 0.9], [W * 0.22, t1 - base * 0.55], [W * 0.78, t1 - base * 0.55], [W / 2, t1 - base * 0.6]], hills = [];
    cands.forEach(function (q) {
      if (hills.length >= 2) return;
      if (!sceneClear({ x: q[0] - base * 0.5, y: q[1] - base * 0.35, w: base, h: base * 0.7 }, 0)) return;
      if (hills.some(function (h0) { return Math.abs(h0[0] - q[0]) < base * 3; })) return;
      hills.push(q);
    });
    hills.forEach(function (q, j) {
      var rnd = mockyVisualRand(j * 31 + 7), p1 = rnd() * 6, p2 = rnd() * 6;
      for (var ri = 1; ri <= 5; ri++) {
        var rr = base * ri / 4.2, pts = [];
        for (var a = 0; a <= 40; a++) {
          var ang = a / 40 * Math.PI * 2, wob = 1 + 0.1 * Math.sin(2 * ang + p1) + 0.06 * Math.sin(3 * ang + p2 + ri * 0.3);
          pts.push([q[0] + Math.cos(ang) * rr * 1.5 * wob, q[1] + Math.sin(ang) * rr * wob]);
        }
        rel.push(e('path', { key: 'rl' + j + '-' + ri, d: smooth(pts) + 'Z', fill: ri === 1 ? nat('#e3e4d2') : 'none', stroke: nat('#b9bba4'), strokeOpacity: 0.75, strokeWidth: ri === 5 ? 1.1 : 0.8 }));
      }
    });
    var holes = [e('rect', { key: 'all', x: 0, y: t0, width: W, height: t1 - t0, fill: '#ffffff' })];
    lay.nodes.forEach(function (nd, k3) { holes.push(e('rect', { key: 'h' + k3, x: nd.x - u * 0.6, y: nd.y - u * 0.6, width: nd.w + u * 1.2, height: nd.h + u * 1.2, rx: u * 0.6, fill: '#000000' })); });
    lay.links.forEach(function (l, k4) { if (l.fill && l.points) holes.push(e('path', { key: 'hl' + k4, d: mockyVisualPath(l.points) + ' Z', fill: '#000000' })); });
    if (compassAt) holes.push(e('circle', { key: 'hc', cx: compassAt[0], cy: compassAt[1], r: compassR * 1.15, fill: '#000000' }));
    out.unshift(e('defs', { key: 'mdefs' }, e('mask', { id: id + '-relief', maskUnits: 'userSpaceOnUse', x: 0, y: t0, width: W, height: t1 - t0 }, holes)));
    out.unshift(e('g', { key: 'relief', mask: 'url(#' + id + '-relief)' }, rel));
    return out;
  }
  /* A compass rose with no letter on it: the north point in the accent. */
  function compass(cx, cy, r) {
    var darkC = mockyVisualMix(ink, ground, 0.32), lineC = mockyVisualMix(ink, ground, 0.5), parts = [];
    parts.push(e('circle', { key: 'c1', cx: 0, cy: 0, r: r, fill: paperHi, fillOpacity: 0.6, stroke: lineC, strokeWidth: 0.9 }));
    parts.push(e('circle', { key: 'c2', cx: 0, cy: 0, r: r * 0.84, fill: 'none', stroke: lineC, strokeWidth: 0.6 }));
    var ticks = [];
    for (var tk = 0; tk < 32; tk++) {
      var ta = tk / 32 * Math.PI * 2, r0 = tk % 4 === 0 ? r * 0.72 : r * 0.84;
      ticks.push('M' + (Math.cos(ta) * r0).toFixed(2) + ' ' + (Math.sin(ta) * r0).toFixed(2) + 'L' + (Math.cos(ta) * r).toFixed(2) + ' ' + (Math.sin(ta) * r).toFixed(2));
    }
    parts.push(e('path', { key: 'tk', d: ticks.join(''), stroke: lineC, strokeWidth: 0.6 }));
    [[45, 0.5], [135, 0.5], [225, 0.5], [315, 0.5], [0, 0.95], [90, 0.95], [180, 0.95], [270, 0.95]].forEach(function (q, j) {
      var L = r * q[1], w2 = r * (q[1] > 0.6 ? 0.15 : 0.1), north = q[0] === 0;
      parts.push(e('g', { key: 'pt' + j, transform: 'rotate(' + q[0] + ')' },
        e('path', { d: 'M0 ' + (-L).toFixed(2) + 'L' + w2.toFixed(2) + ' 0L0 0Z', fill: north ? accent : darkC }),
        e('path', { d: 'M0 ' + (-L).toFixed(2) + 'L' + (-w2).toFixed(2) + ' 0L0 0Z', fill: paperHi, stroke: north ? accent : darkC, strokeWidth: 0.6 })));
    });
    parts.push(e('circle', { key: 'cc', cx: 0, cy: 0, r: r * 0.07, fill: paperHi, stroke: darkC, strokeWidth: 0.8 }));
    return e('g', { key: 'compass', transform: 'translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')' }, parts);
  }
  function atlasScene() {
    var sc = lay.scene, out = [];
    if (!sc) return out;
    if (sc.kind === 'land') {
      sc.x0 = sc.x; sc.x1 = sc.x + sc.w;
      var X0 = sc.x, X1 = sc.x + sc.w, B = sc.y + sc.h, rw = u * 2.4;
      var sun = sunAt([[X0 + sc.w * 0.72, sc.y + sc.h * 0.16], [X0 + sc.w * 0.88, sc.y + sc.h * 0.12], [X0 + sc.w * 0.1, sc.y + sc.h * 0.14], [X0 + sc.w * 0.5, sc.y + sc.h * 0.1]], Math.min(u * 2.4, sc.h * 0.08));
      if (sun) out.push(e('circle', { key: 'sun', cx: sun[0], cy: sun[1], r: Math.min(u * 2.4, sc.h * 0.08), fill: nat('#efd1a2') }));
      // A far range, its facets in shade and two caps of snow.
      var rng = mockyVisualRand(7), peaks = [], nP = 7;
      for (var pk = 0; pk <= nP; pk++) peaks.push([X0 + sc.w * pk / nP + (pk && pk < nP ? (rng() - 0.5) * sc.w * 0.06 : 0), sc.y + sc.h * (pk % 2 ? 0.5 : 0.3 + rng() * 0.1)]);
      var rangeD = 'M' + X0 + ' ' + (sc.y + sc.h * 0.52) + peaks.map(function (p) { return ' L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('') + ' L' + X1 + ' ' + B + ' L' + X0 + ' ' + B + ' Z';
      out.push(e('path', { key: 'rng', d: rangeD, fill: nat('#e1e6d9') }));
      for (var pf = 0; pf < nP; pf += 2) {
        var P = peaks[pf], Q = peaks[pf + 1];
        if (!Q) break;
        out.push(e('path', { key: 'rf' + pf, d: 'M' + P[0].toFixed(1) + ' ' + P[1].toFixed(1) + ' L' + Q[0].toFixed(1) + ' ' + Q[1].toFixed(1) + ' L' + (P[0] + (Q[0] - P[0]) * 0.2).toFixed(1) + ' ' + Q[1].toFixed(1) + ' Z', fill: nat('#c3d1c8') }));
        if (pf % 4 === 0) {
          var sw = (Q[0] - P[0]) * 0.26, sh = (Q[1] - P[1]) * 0.26;
          out.push(e('path', { key: 'rs' + pf, d: 'M' + P[0].toFixed(1) + ' ' + P[1].toFixed(1) + ' l' + sw.toFixed(1) + ' ' + sh.toFixed(1) + ' l' + (-sw * 0.6).toFixed(1) + ' ' + (-sh * 0.3).toFixed(1) + ' l' + (-sw * 0.5).toFixed(1) + ' ' + (sh * 0.4).toFixed(1) + ' l' + (-sw * 0.5).toFixed(1) + ' ' + (-sh * 0.5).toFixed(1) + ' Z', fill: nat('#f5f5e8') }));
        }
      }
      var h1 = groundLine(X0, X1, sc.y + sc.h * 0.6, sc.h * 0.05, 11), h2 = groundLine(X0, X1, sc.y + sc.h * 0.8, sc.h * 0.04, 23);
      out.push(band(h1, X0, X1, B, nat('#cdddc9'), 'h1'));
      out.push(band(h2, X0, X1, B, nat('#b9ceb8'), 'h2'));
      for (var cl = 1; cl <= 3; cl++) out.push(contour(h2, X0, X1, sc.h * 0.035 * cl, 'c' + cl));
      plant(out, h1, X0, X1, u * 3.4, Math.round(sc.w / (u * 16)), 31, rw);
      plant(out, h2, X0, X1, u * 4.6, Math.round(sc.w / (u * 14)), 47, rw);
    } else if (sc.kind === 'peak') {
      sc.x0 = sc.x - sc.w * 0.02; sc.x1 = sc.x + sc.w * 1.02;
      var pts = sc.pts, Pk = sc.peak, Bs = sc.base, Fm = [Pk[0] + sc.w * 0.06, Bs];
      var sunR = Math.min(u * 2.2, sc.bh * 0.07), sun2 = sunAt([[sc.x + sc.w * 0.86, sc.by + sc.bh * 0.16], [sc.x + sc.w * 0.14, sc.by + sc.bh * 0.2], [sc.x + sc.w * 0.95, sc.by + sc.bh * 0.34]], sunR * 1.3);
      if (sun2) out.push(e('circle', { key: 'sun', cx: sun2[0], cy: sun2[1], r: sunR, fill: nat('#efd1a2') }));
      // A paler range behind, inside the peak's own width.
      out.push(e('path', { key: 'back', d: 'M' + sc.x.toFixed(1) + ' ' + Bs + ' L' + (sc.x + sc.w * 0.2).toFixed(1) + ' ' + (Bs - sc.bh * 0.6).toFixed(1) + ' L' + (sc.x + sc.w * 0.36).toFixed(1) + ' ' + (Bs - sc.bh * 0.44).toFixed(1) + ' L' + (sc.x + sc.w * 0.8).toFixed(1) + ' ' + (Bs - sc.bh * 0.7).toFixed(1) + ' L' + (sc.x + sc.w).toFixed(1) + ' ' + (Bs - sc.bh * 0.38).toFixed(1) + ' L' + (sc.x + sc.w).toFixed(1) + ' ' + Bs + ' Z', fill: nat('#e1e6d9') }));
      out.push(e('path', { key: 'backs', d: 'M' + (sc.x + sc.w * 0.8).toFixed(1) + ' ' + (Bs - sc.bh * 0.7).toFixed(1) + ' L' + (sc.x + sc.w).toFixed(1) + ' ' + (Bs - sc.bh * 0.38).toFixed(1) + ' L' + (sc.x + sc.w).toFixed(1) + ' ' + Bs + ' L' + (sc.x + sc.w * 0.86).toFixed(1) + ' ' + Bs + ' Z', fill: nat('#d3dccf') }));
      // The peak: a face in the light, a face in shade, the ridge between.
      var face = [pts[0], pts[1], pts[2], Pk, Fm], shade = [Pk, pts[4], pts[5], pts[6], Fm];
      out.push(e('path', { key: 'lit', d: mockyVisualPath(face) + ' Z', fill: nat('#dbe1d8') }));
      out.push(e('path', { key: 'knoll', d: mockyVisualPath([pts[1], pts[2], [pts[2][0] + sc.w * 0.08, Bs - sc.bh * 0.08], [pts[1][0] + sc.w * 0.02, Bs]]) + ' Z', fill: nat('#c7d1c9') }));
      out.push(e('path', { key: 'shd', d: mockyVisualPath(shade) + ' Z', fill: nat('#a1b4ae') }));
      out.push(e('path', { key: 'shd2', d: mockyVisualPath([pts[4], pts[5], pts[6], [pts[5][0] - sc.w * 0.04, Bs]]) + ' Z', fill: nat('#8fa59f') }));
      // Gullies down both faces, as an engraver hatches rock.
      var gl = [];
      [[0.34, 0.08], [0.55, -0.05], [0.72, 0.1]].forEach(function (g, j) {
        var a = [Pk[0] + (pts[2][0] - Pk[0]) * g[0], Pk[1] + (pts[2][1] - Pk[1]) * g[0]];
        gl.push('M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' l' + (sc.w * (0.03 + g[1] * 0.2)).toFixed(1) + ' ' + (sc.bh * 0.14).toFixed(1));
        var b2 = [Pk[0] + (pts[4][0] - Pk[0]) * g[0], Pk[1] + (pts[4][1] - Pk[1]) * g[0]];
        gl.push('M' + b2[0].toFixed(1) + ' ' + b2[1].toFixed(1) + ' l' + (-sc.w * (0.04 + j * 0.01)).toFixed(1) + ' ' + (sc.bh * 0.16).toFixed(1));
      });
      out.push(e('path', { key: 'gl', d: gl.join(' '), fill: 'none', stroke: nat('#8fa39d'), strokeWidth: 1.2, strokeLinecap: 'round', strokeOpacity: 0.7 }));
      out.push(e('path', { key: 'ridge', d: mockyVisualPath([Pk, [Pk[0] + sc.w * 0.02, Pk[1] + sc.bh * 0.3], [Fm[0] - sc.w * 0.01, Bs - sc.bh * 0.25]]), fill: 'none', stroke: nat('#8fa39d'), strokeWidth: 1.2, strokeOpacity: 0.6 }));
      // Snow on the summit, its lower edge torn, in shade on the right.
      var sL = [Pk[0] + (pts[2][0] - Pk[0]) * 0.38, Pk[1] + (pts[2][1] - Pk[1]) * 0.38], sR = [Pk[0] + (pts[4][0] - Pk[0]) * 0.48, Pk[1] + (pts[4][1] - Pk[1]) * 0.48];
      var sM = function (t, dy) { return [sL[0] + (sR[0] - sL[0]) * t, sL[1] + (sR[1] - sL[1]) * t + dy]; };
      var jag = [sR, sM(0.8, -u * 0.6), sM(0.62, u * 0.9), sM(0.42, -u * 0.4), sM(0.22, u * 0.8), sL];
      out.push(e('path', { key: 'snow', d: mockyVisualPath([Pk].concat(jag)) + ' Z', fill: nat('#fbfdf6'), stroke: nat('#c9d6d6'), strokeWidth: 1 }));
      out.push(e('path', { key: 'snows', d: mockyVisualPath([Pk, sR, sM(0.8, -u * 0.6), sM(0.62, u * 0.9), [Pk[0] + u * 0.4, Pk[1] + (sR[1] - Pk[1]) * 0.55]]) + ' Z', fill: nat('#dfe8e6') }));
      // Foothills along the foot, and their trees.
      var f1 = groundLine(sc.x, sc.x + sc.w, Bs - sc.bh * 0.12, sc.bh * 0.03, 5), f2 = groundLine(sc.x, sc.x + sc.w, Bs - sc.bh * 0.04, sc.bh * 0.02, 9);
      out.push(band(f1, sc.x, sc.x + sc.w, Bs, nat('#cdddc9'), 'f1'));
      out.push(band(f2, sc.x, sc.x + sc.w, Bs, nat('#b9ceb8'), 'f2'));
      plant(out, f1, sc.x, sc.x + sc.w, u * 3, Math.max(3, Math.round(sc.w / (u * 8))), 61, u * 0.6);
      plant(out, f2, sc.x, sc.x + sc.w, u * 3.8, Math.max(2, Math.round(sc.w / (u * 10))), 67, u * 0.6);
      // Two birds over the left slope.
      var bd = [sc.x + sc.w * 0.18, sc.by + sc.bh * 0.22], bs2 = u * 0.55;
      if (sceneClear({ x: bd[0] - bs2 * 2, y: bd[1] - bs2 * 2, w: bs2 * 6, h: bs2 * 4 }, 0)) out.push(e('path', { key: 'birds', d: 'M' + bd[0] + ' ' + bd[1] + ' q' + bs2 + ' ' + -bs2 + ' ' + 2 * bs2 + ' 0 q' + bs2 + ' ' + -bs2 + ' ' + 2 * bs2 + ' 0 M' + (bd[0] + bs2 * 2.6) + ' ' + (bd[1] - bs2 * 1.6) + ' q' + bs2 * 0.7 + ' ' + -bs2 * 0.7 + ' ' + bs2 * 1.4 + ' 0 q' + bs2 * 0.7 + ' ' + -bs2 * 0.7 + ' ' + bs2 * 1.4 + ' 0', fill: 'none', stroke: mockyVisualMix(ink, ground, 0.45), strokeWidth: 1.3, strokeLinecap: 'round' }));
    } else if (sc.kind === 'iceberg') {
      // The sea in three depths, a few strokes of swell, then the berg cut
      // in facets — light on the left, deep on the right — and the waterline.
      var Xs = sc.bx, Xe = sc.bx + sc.bw, Wt = sc.water, Bt = sc.bottom, Dp = Bt - Wt;
      var wv = function (y0, a, seed) { return groundLine(Xs, Xe, y0, a, seed); };
      out.push(band(function () { return Wt; }, Xs, Xe, Bt, nat('#c7dfe0'), 'w1'));
      out.push(band(wv(Wt + Dp * 0.6, Dp * 0.03, 3), Xs, Xe, Bt, nat('#b7d4d8'), 'w2'));
      out.push(band(wv(Wt + Dp * 0.86, Dp * 0.02, 8), Xs, Xe, Bt, nat('#adcdd2'), 'w3'));
      var sw2 = [];
      [[0.02, 0.18, 0.15], [0.01, 0.26, 0.13], [0.78, 0.93, 0.2], [0.8, 0.9, 0.95]].forEach(function (q) { var y = Wt + Dp * q[2] * (q[2] < 0.5 ? 1 : 1), x0 = Xs + sc.bw * q[0], x1 = Xs + sc.bw * q[1]; sw2.push('M' + x0.toFixed(1) + ' ' + y.toFixed(1) + ' q' + ((x1 - x0) / 2).toFixed(1) + ' ' + (-u * 0.5).toFixed(1) + ' ' + (x1 - x0).toFixed(1) + ' 0'); });
      out.push(e('path', { key: 'swell', d: sw2.join(' '), fill: 'none', stroke: nat('#648f9d'), strokeOpacity: 0.45, strokeWidth: 1 }));
      var top = sc.top, X = function (fx) { return sc.x + (fx - 82) / 210 * sc.w; }, Y = function (fy) { return fy <= 114 ? Wt - (114 - fy) / 93 * (Wt - top) : Wt + (fy - 114) / 220 * Dp * 0.94; };
      var poly = function (arr, fill, stroke, key) { return e('path', { key: key, d: 'M' + arr.map(function (p) { return X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' L') + ' Z', fill: nat(fill), stroke: stroke ? nat(stroke) : 'none', strokeWidth: stroke ? 1 : 0, strokeLinejoin: 'round' }); };
      out.push(poly([[82, 114], [124, 88], [188, 21], [225, 46], [264, 107], [292, 114]], '#e1edeb', '#789ba7', 'tip'));
      out.push(poly([[124, 88], [188, 21], [173, 114], [92, 114]], '#fbfdf6', null, 'tipl'));
      out.push(poly([[188, 21], [205, 77], [225, 46], [264, 107], [227, 114], [173, 114]], '#b7d1d9', null, 'tips'));
      out.push(poly([[82, 114], [292, 114], [269, 204], [218, 294], [181, 334], [124, 277], [102, 216]], '#427c94', '#31556d', 'mass'));
      out.push(poly([[82, 114], [173, 114], [203, 202], [181, 334], [124, 277], [102, 216]], '#75a7b7', null, 'm1'));
      out.push(poly([[173, 114], [228, 114], [244, 195], [203, 202]], '#6496ac', null, 'm2'));
      out.push(poly([[244, 195], [292, 114], [269, 204], [218, 294], [181, 334]], '#366981', null, 'm3'));
      out.push(poly([[102, 216], [151, 232], [181, 334], [124, 277]], '#8ab6c0', null, 'm4'));
      var wl = wv(Wt, u * 0.18, 2);
      var wpts = [];
      for (var wx2 = Xs; wx2 <= Xe + 0.1; wx2 += sc.bw / 40) wpts.push([wx2, wl(wx2)]);
      out.push(e('path', { key: 'wl', d: smooth(wpts), fill: 'none', stroke: nat('#386d83'), strokeWidth: 2 }));
      out.push(e('path', { key: 'wl2', d: smooth(wpts.map(function (p) { return [p[0], p[1] + u * 0.4]; })), fill: 'none', stroke: paperHi, strokeOpacity: 0.7, strokeWidth: 1.5 }));
    } else if (sc.kind === 'rail') {
      // A pale wood behind the train, the rails and their sleepers under it,
      // the engine's smoke rising.
      sc.x0 = sc.x; sc.x1 = sc.x + sc.w;
      var rH = sc.rail - sc.top, fTop = sc.top - rH * 0.55, rnd2 = mockyVisualRand(5), wood = [];
      for (var wx = sc.x - u; wx < sc.x + sc.w + u; wx += rH * (0.22 + rnd2() * 0.16)) {
        var th = rH * (0.75 + rnd2() * 0.75), tw2 = th * (0.4 + rnd2() * 0.2), gy = sc.rail - rH * 0.05;
        if (rnd2() < 0.55) wood.push('M' + (wx - tw2 / 2).toFixed(1) + ' ' + gy.toFixed(1) + 'L' + wx.toFixed(1) + ' ' + (gy - th - rH * 0.3).toFixed(1) + 'L' + (wx + tw2 / 2).toFixed(1) + ' ' + gy.toFixed(1) + 'Z');
        else wood.push('M' + (wx - tw2 * 0.6).toFixed(1) + ' ' + gy.toFixed(1) + 'a' + (tw2 * 0.6).toFixed(1) + ' ' + (th * 0.55).toFixed(1) + ' 0 0 1 ' + (tw2 * 1.2).toFixed(1) + ' 0Z');
      }
      out.push(e('path', { key: 'wood', d: wood.join(''), fill: nat('#d9e5e2') }));
      out.push(e('rect', { key: 'woodb', x: sc.x, y: sc.rail - rH * 0.3, width: sc.w, height: rH * 0.3, fill: nat('#d9e5e2') }));
      var sm = [[0.2, 0.05, 0.16], [0.34, -0.12, 0.2], [0.52, -0.3, 0.24]];
      sm.forEach(function (q, j) { out.push(e('circle', { key: 'sm' + j, cx: sc.x + sc.slot * q[0], cy: sc.top + rH * q[1], r: rH * q[2], fill: nat('#e7ebe6') })); });
      var sl = [];
      for (var sx = sc.x; sx <= sc.x + sc.w; sx += u * 1.3) sl.push('M' + sx.toFixed(1) + ' ' + (sc.rail + u * 0.25).toFixed(1) + 'v' + (u * 0.55).toFixed(1));
      out.push(e('path', { key: 'sleep', d: sl.join(''), stroke: nat('#a89276'), strokeWidth: Math.max(2, u * 0.32) }));
      out.push(e('path', { key: 'rails', d: 'M' + sc.x + ' ' + (sc.rail + u * 0.3).toFixed(1) + 'H' + (sc.x + sc.w) + 'M' + sc.x + ' ' + (sc.rail + u * 0.72).toFixed(1) + 'H' + (sc.x + sc.w), stroke: mockyVisualMix(ink, ground, 0.35), strokeWidth: 1.4 }));
    } else if (sc.kind === 'pool') {
      // Still water under the drop: rings of one ink, the darkest outside,
      // each with a lit rim; the splash rising from the middle, the drop over it.
      var pc0 = tone(0), lightP = mockyVisualLum(ground) > 0.45, hiW = lightP ? '#ffffff' : ground;
      var waterC = function (t) { return mockyVisualMix(pc0, hiW, t); }, deepC = function (t) { return mockyVisualMix(pc0, '#0c1a24', t); };
      var arc = function (rx, ry, oy, up) {
        var pts = [];
        for (var q = 0; q <= 24; q++) { var a = (up ? Math.PI : 0) + Math.PI * (0.16 + 0.68 * q / 24); pts.push([sc.cx + Math.cos(a) * rx, sc.cy + oy + Math.sin(a) * ry]); }
        return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
      };
      // The pool: a dark rim, then rings of water that RISE — each a crest
      // lit along its far edge and shaded on its near one, with a trough
      // before it — lighter towards the middle, where the water is struck.
      out.push(e('ellipse', { key: 'rim', cx: sc.cx, cy: sc.cy + sc.ry * 0.04, rx: sc.rx, ry: sc.ry, fill: deepC(lightP ? 0.6 : 0.2) }));
      out.push(e('ellipse', { key: 'water', cx: sc.cx, cy: sc.cy, rx: sc.rx * 0.93, ry: sc.ry * 0.93, fill: waterC(0.04) }));
      for (var pr = 0; pr < 4; pr++) {
        var f = 0.86 - pr * 0.19, rxo = sc.rx * f, ryo = sc.ry * f, lift = sc.ry * 0.05;
        // the trough, darker, then the crest raised a little above it
        out.push(e('ellipse', { key: 'tr' + pr, cx: sc.cx, cy: sc.cy, rx: rxo, ry: ryo, fill: deepC(0.08 - pr * 0.02) }));
        out.push(e('ellipse', { key: 'cr' + pr, cx: sc.cx, cy: sc.cy - lift, rx: rxo * 0.95, ry: ryo * 0.92, fill: waterC(0.2 + pr * 0.09) }));
        out.push(e('ellipse', { key: 'in' + pr, cx: sc.cx, cy: sc.cy - lift * 0.6, rx: rxo * 0.86, ry: ryo * 0.8, fill: waterC(0.1 + pr * 0.09) }));
        // light caught on the crest's far side, shade under its near side
        out.push(e('path', { key: 'hl' + pr, d: arc(rxo * 0.93, ryo * 0.9, -lift, true), fill: 'none', stroke: paperHi, strokeOpacity: 0.9, strokeWidth: Math.max(1.2, sc.ry * 0.035), strokeLinecap: 'round' }));
        out.push(e('path', { key: 'sd' + pr, d: arc(rxo * 0.97, ryo * 0.97, 0, false), fill: 'none', stroke: deepC(0.3), strokeOpacity: 0.4, strokeWidth: Math.max(1.2, sc.ry * 0.05), strokeLinecap: 'round' }));
      }
      // The struck middle: a shallow bowl, lighter, its own lit rim.
      out.push(e('ellipse', { key: 'bowl', cx: sc.cx, cy: sc.cy - sc.ry * 0.06, rx: sc.rx * 0.13, ry: sc.ry * 0.12, fill: waterC(0.42) }));
      // The crown: a sheet of water thrown up in points around the column,
      // its back half behind the column, its front half before it, a drop at
      // the tip of the tallest points.
      var spW = sc.rx * 0.1, spH = sc.ry * 1.9, spT = sc.cy - spH, spC = waterC(0.2);
      var crX = sc.rx * 0.19, crY = sc.ry * 0.16, crC = sc.cy - sc.ry * 0.08, nCr = 10;
      var crownHalf = function (front) {
        var pts = [], tips = [];
        for (var q = 0; q <= nCr / 2; q++) {
          var a = (front ? 0 : Math.PI) + Math.PI * q / (nCr / 2), bx2 = sc.cx + Math.cos(a) * crX, by2 = crC + Math.sin(a) * crY;
          pts.push([bx2, by2]);
          if (q < nCr / 2) {
            var am = a + Math.PI / nCr, hh = sc.ry * (0.38 + 0.26 * Math.abs(Math.sin(am * 2.3 + 0.4))) * (front ? 0.8 : 1);
            var tx2 = sc.cx + Math.cos(am) * crX * 1.22, ty2 = crC + Math.sin(am) * crY - hh;
            pts.push([tx2, ty2]); tips.push([tx2, ty2, hh]);
          }
        }
        // Rounded crests through the points, closed along the base ellipse.
        var d = smooth(pts) + 'A' + crX.toFixed(1) + ' ' + crY.toFixed(1) + ' 0 0 0 ' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1) + 'Z';
        return { d: d, tips: tips };
      };
      var back = crownHalf(false), front = crownHalf(true);
      out.push(e('path', { key: 'crb', d: back.d, fill: waterC(0.3), strokeLinejoin: 'round' }));
      // The column, thinning to a point, a line of light up its side.
      out.push(e('path', { key: 'splash', d: 'M' + (sc.cx - spW).toFixed(1) + ' ' + crC.toFixed(1) + 'C' + (sc.cx - spW * 0.25).toFixed(1) + ' ' + (crC - spH * 0.1).toFixed(1) + ' ' + (sc.cx - spW * 0.2).toFixed(1) + ' ' + (spT + spW * 0.4).toFixed(1) + ' ' + sc.cx.toFixed(1) + ' ' + (spT + spW * 0.2).toFixed(1) + 'C' + (sc.cx + spW * 0.2).toFixed(1) + ' ' + (spT + spW * 0.4).toFixed(1) + ' ' + (sc.cx + spW * 0.25).toFixed(1) + ' ' + (crC - spH * 0.1).toFixed(1) + ' ' + (sc.cx + spW).toFixed(1) + ' ' + crC.toFixed(1) + 'Z', fill: spC }));
      out.push(e('path', { key: 'splashs', d: 'M' + sc.cx.toFixed(1) + ' ' + (spT + spW * 0.2).toFixed(1) + 'C' + (sc.cx + spW * 0.2).toFixed(1) + ' ' + (spT + spW * 0.4).toFixed(1) + ' ' + (sc.cx + spW * 0.25).toFixed(1) + ' ' + (crC - spH * 0.1).toFixed(1) + ' ' + (sc.cx + spW).toFixed(1) + ' ' + crC.toFixed(1) + 'H' + sc.cx.toFixed(1) + 'Z', fill: deepC(0.08) }));
      out.push(e('path', { key: 'splashl', d: 'M' + (sc.cx - spW * 0.3).toFixed(1) + ' ' + (crC - spH * 0.12).toFixed(1) + 'Q' + (sc.cx - spW * 0.2).toFixed(1) + ' ' + (crC - spH * 0.55).toFixed(1) + ' ' + (sc.cx - spW * 0.06).toFixed(1) + ' ' + (spT + spW * 0.7).toFixed(1), fill: 'none', stroke: paperHi, strokeOpacity: 0.85, strokeWidth: Math.max(1, spW * 0.09), strokeLinecap: 'round' }));
      out.push(e('path', { key: 'crf', d: front.d, fill: waterC(0.16) }));
      // light along the front points, and drops flung from the tallest
      // The crown's lip catches the light; two drops thrown out on each side.
      out.push(e('path', { key: 'crl', d: arc(crX * 1.05, crY * 1.05, -sc.ry * 0.08, false), fill: 'none', stroke: paperHi, strokeOpacity: 0.8, strokeWidth: Math.max(1, sc.ry * 0.03), strokeLinecap: 'round' }));
      [[-1, 1.5, 0.75, 0.2], [1, 1.5, 0.7, 0.2], [-1, 1.85, 0.4, 0.14], [1, 1.9, 0.45, 0.14]].forEach(function (q, k) {
        out.push(e('circle', { key: 'fl' + k, cx: sc.cx + q[0] * crX * q[1], cy: crC - sc.ry * q[2], r: Math.max(1.2, spW * q[3] * 1.6), fill: spC }));
      });
      // The drop: a tear, its far side in shade, a window of light on the near one.
      var dx = sc.dx, dy = sc.dy, dr = sc.dr, dFill = mockyVisualMix(pc0, '#ffffff', 0.1), dShade = mockyVisualMix(pc0, '#0c1a24', 0.3);
      var f1 = function (v) { return v.toFixed(1); };
      var tearD = function (x, y, r, tip) { return 'M' + f1(x) + ' ' + f1(y - r * tip) + 'C' + f1(x + r * 0.3) + ' ' + f1(y - r * (tip - 0.7)) + ' ' + f1(x + r) + ' ' + f1(y - r * 0.8) + ' ' + f1(x + r) + ' ' + f1(y) + 'A' + f1(r) + ' ' + f1(r) + ' 0 0 1 ' + f1(x - r) + ' ' + f1(y) + 'C' + f1(x - r) + ' ' + f1(y - r * 0.8) + ' ' + f1(x - r * 0.3) + ' ' + f1(y - r * (tip - 0.7)) + ' ' + f1(x) + ' ' + f1(y - r * tip) + 'Z'; };
      out.push(e('path', { key: 'drop', d: tearD(dx, dy, dr, 2.2), fill: dFill }));
      out.push(e('path', { key: 'drops', d: 'M' + f1(dx) + ' ' + f1(dy - dr * 2.2) + 'C' + f1(dx + dr * 0.3) + ' ' + f1(dy - dr * 1.5) + ' ' + f1(dx + dr) + ' ' + f1(dy - dr * 0.8) + ' ' + f1(dx + dr) + ' ' + f1(dy) + 'A' + f1(dr) + ' ' + f1(dr) + ' 0 0 1 ' + f1(dx - dr * 0.1) + ' ' + f1(dy + dr * 0.99) + 'C' + f1(dx + dr * 0.5) + ' ' + f1(dy + dr * 0.4) + ' ' + f1(dx + dr * 0.55) + ' ' + f1(dy - dr * 0.7) + ' ' + f1(dx) + ' ' + f1(dy - dr * 2.2) + 'Z', fill: dShade }));
      out.push(e('ellipse', { key: 'droph', cx: dx - dr * 0.42, cy: dy - dr * 0.3, rx: dr * 0.16, ry: dr * 0.42, fill: paperHi, fillOpacity: 0.9, transform: 'rotate(18 ' + f1(dx - dr * 0.42) + ' ' + f1(dy - dr * 0.3) + ')' }));
      out.push(e('circle', { key: 'droph2', cx: dx - dr * 0.3, cy: dy + dr * 0.42, r: dr * 0.08, fill: paperHi, fillOpacity: 0.9 }));
      // A smaller drop falling after it, between it and the splash.
      var d2r = dr * 0.4, gap2 = spT - (dy + dr), d2y = dy + dr + gap2 * 0.55 + d2r * 0.6;
      if (gap2 > d2r * 4.5) {
        out.push(e('path', { key: 'drop2', d: tearD(dx, d2y, d2r, 2.1), fill: dFill }));
        out.push(e('circle', { key: 'drop2h', cx: dx - d2r * 0.35, cy: d2y - d2r * 0.2, r: d2r * 0.18, fill: paperHi, fillOpacity: 0.9 }));
      }
    } else if (sc.kind === 'branch') {
      // A branch, thicker at the start, its bark lit along the top, a few
      // leaves and a twig at its end.
      var bt = sc.th, top2 = [], bot2 = [], bc = mockyVisualMix(accent, ground, 0.12);
      sc.pts.forEach(function (q, j) { var k = 1 - 0.45 * j / (sc.pts.length - 1); top2.push([q[0], q[1] - bt * k / 2]); bot2.push([q[0], q[1] + bt * k / 2]); });
      out.push(e('path', { key: 'br', d: smooth(top2) + ' L' + bot2[bot2.length - 1][0].toFixed(1) + ' ' + bot2[bot2.length - 1][1].toFixed(1) + smooth(bot2.slice().reverse()).replace(/^M/, ' L') + 'Z', fill: bc }));
      out.push(e('path', { key: 'brl', d: smooth(top2.map(function (q) { return [q[0], q[1] + bt * 0.18]; })), fill: 'none', stroke: mockyVisualMix(bc, '#ffffff', 0.35), strokeWidth: Math.max(1, bt * 0.12), strokeLinecap: 'round' }));
      var tip = sc.pts[sc.pts.length - 1], tw3 = bt * 2.6;
      out.push(e('path', { key: 'twig', d: 'M' + (tip[0] - tw3 * 1.6).toFixed(1) + ' ' + tip[1].toFixed(1) + 'q' + (tw3 * 0.8).toFixed(1) + ' ' + (-tw3 * 0.2).toFixed(1) + ' ' + (tw3 * 1.4).toFixed(1) + ' ' + (-tw3 * 0.9).toFixed(1), fill: 'none', stroke: bc, strokeWidth: Math.max(1.5, bt * 0.3), strokeLinecap: 'round' }));
      [[0.13, -1], [0.41, 1], [0.69, -1], [0.93, 1]].forEach(function (q, j) {
        var x = sc.x + sc.w * q[0], pt = sc.pts[Math.round(q[0] * (sc.pts.length - 1))], ly2 = pt[1] + q[1] * bt * 0.3, L2 = bt * 2.2;
        var r = { x: x - L2, y: ly2 - L2, w: L2 * 2, h: L2 * 2 };
        if (!sceneClear(r, 0)) return;
        out.push(e('path', { key: 'lf' + j, d: 'M' + x.toFixed(1) + ' ' + ly2.toFixed(1) + 'q' + (L2 * 0.5).toFixed(1) + ' ' + (q[1] * L2 * 0.9).toFixed(1) + ' ' + (L2 * 1.3).toFixed(1) + ' ' + (q[1] * L2 * 0.5).toFixed(1) + 'q' + (-L2 * 0.6).toFixed(1) + ' ' + (-q[1] * L2 * 0.5).toFixed(1) + ' ' + (-L2 * 1.3).toFixed(1) + ' ' + (-q[1] * L2 * 0.5).toFixed(1) + 'Z', fill: nat('#8fb595') }));
      });
    } else if (sc.kind === 'shelf') {
      // A wooden shelf the pots stand on, its shadow, and a watering can
      // where there is room.
      var shY = sc.base, shH = Math.max(6, u * 0.75);
      out.push(e('rect', { key: 'shs', x: sc.x + u * 0.6, y: shY + shH, width: sc.w - u * 1.2, height: shH * 0.7, fill: nat('#e6dccb') }));
      out.push(e('rect', { key: 'sh', x: sc.x, y: shY, width: sc.w, height: shH, rx: shH * 0.25, fill: nat('#c9a57a') }));
      out.push(e('path', { key: 'shg', d: 'M' + (sc.x + u) + ' ' + (shY + shH * 0.45).toFixed(1) + 'H' + (sc.x + sc.w * 0.4) + 'M' + (sc.x + sc.w * 0.55) + ' ' + (shY + shH * 0.6).toFixed(1) + 'H' + (sc.x + sc.w - u), stroke: nat('#a9845a'), strokeWidth: 1 }));
      var wc = u * 2.6, wcx = sc.x + sc.w - wc * 1.8, wcy = shY - wc * 0.95;
      if (sceneClear({ x: wcx - wc * 1.4, y: wcy - wc, w: wc * 2.6, h: wc * 1.95 }, 0)) {
        out.push(e('g', { key: 'can', transform: 'translate(' + wcx.toFixed(1) + ' ' + wcy.toFixed(1) + ') scale(' + (wc / 20).toFixed(3) + ')' },
          e('path', { d: 'M-12 -6H10L12 18H-14Z', fill: nat('#9fb7b4') }),
          e('path', { d: 'M-12 -6H10L11 2H-13Z', fill: nat('#b7cbc8') }),
          e('path', { d: 'M-13 4L-30 -10L-28 -13L-11 -1Z', fill: nat('#9fb7b4') }),
          e('path', { d: 'M-33 -16L-27 -9L-25 -15Z', fill: nat('#87a19e') }),
          e('path', { d: 'M8 -2C22 -6 22 12 11 14', fill: 'none', stroke: nat('#87a19e'), strokeWidth: 3 })));
      }
    } else if (sc.kind === 'ground') {
      // The ground the model's stages stand on, its grass in tufts.
      var g1 = groundLine(sc.x, sc.x + sc.w, sc.base, u * 0.25, 3);
      out.push(band(g1, sc.x, sc.x + sc.w, sc.base + u * 1, nat('#d7e4d2'), 'g1'));
      var tufts = [], rnd3 = mockyVisualRand(9);
      for (var gx = sc.x + u; gx < sc.x + sc.w; gx += u * (2 + rnd3() * 3)) tufts.push('M' + gx.toFixed(1) + ' ' + (g1(gx) + u * 0.3).toFixed(1) + 'l' + (-u * 0.25).toFixed(1) + ' ' + (-u * 0.7).toFixed(1) + 'M' + gx.toFixed(1) + ' ' + (g1(gx) + u * 0.3).toFixed(1) + 'l' + (u * 0.3).toFixed(1) + ' ' + (-u * 0.6).toFixed(1));
      out.push(e('path', { key: 'tufts', d: tufts.join(''), stroke: nat('#8fb595'), strokeWidth: 1.2, strokeLinecap: 'round' }));
    } else if (sc.kind === 'kit') {
      // The open case behind its contents: the lid raised, its cross, the
      // handle, and the pale inside of the case with its dividers.
      var cc2 = mockyVisualMix(accent, ground, 0.12), lidH = (sc.base - sc.top) * (sc.lid || 0.34), inT = sc.top + lidH;
      out.push(e('rect', { key: 'lid', x: sc.x, y: sc.top, width: sc.w, height: lidH, rx: u * 0.8, fill: mockyVisualMix(cc2, '#000000', 0.08) }));
      out.push(e('rect', { key: 'lidi', x: sc.x + u * 0.8, y: sc.top + u * 0.6, width: sc.w - u * 1.6, height: lidH - u * 1.2, rx: u * 0.5, fill: cc2 }));
      var lcs = lidH * 0.5, lcx = sc.x + sc.w / 2, lcy = sc.top + lidH / 2;
      out.push(e('rect', { key: 'lc1', x: lcx - lcs * 0.17, y: lcy - lcs / 2, width: lcs * 0.34, height: lcs, fill: paperHi }));
      out.push(e('rect', { key: 'lc2', x: lcx - lcs / 2, y: lcy - lcs * 0.17, width: lcs, height: lcs * 0.34, fill: paperHi }));
      out.push(e('rect', { key: 'inside', x: sc.x + u * 0.4, y: inT, width: sc.w - u * 0.8, height: sc.base - inT, fill: mockyVisualMix(cc2, '#ffffff', 0.8) }));
      var nItems = lay.doc.items.length;
      for (var dv = 1; dv < nItems; dv++) out.push(e('rect', { key: 'dv' + dv, x: sc.x + sc.w * dv / nItems - 1, y: inT + u * 0.4, width: 2, height: sc.base - inT - u * 0.4, fill: mockyVisualMix(cc2, '#ffffff', 0.55) }));
      out.push(e('rect', { key: 'hinge', x: sc.x + u, y: inT - u * 0.3, width: sc.w - u * 2, height: u * 0.6, fill: mockyVisualMix(ink, ground, 0.18) }));
    } else if (sc.kind === 'table') {
      out.push(e('rect', { key: 'tt', x: sc.x, y: sc.base - u * 0.5, width: sc.w, height: u * 0.9, fill: nat('#ddc29e') }));
      out.push(e('rect', { key: 'te', x: sc.x, y: sc.base + u * 0.4, width: sc.w, height: u * 0.5, fill: nat('#a9845a') }));
      out.push(e('path', { key: 'tg', d: 'M' + (sc.x + u) + ' ' + (sc.base - u * 0.2) + 'H' + (sc.x + sc.w * 0.45) + 'M' + (sc.x + sc.w * 0.55) + ' ' + (sc.base + u * 0.05) + 'H' + (sc.x + sc.w - u), stroke: nat('#c9a57a'), strokeWidth: 1 }));
    } else if (sc.kind === 'sea') {
      // The sea the boats sit in: a band of water at their waterline, its
      // crests, and the paler water further off.
      out.push(e('rect', { key: 'sea0', x: sc.x, y: sc.base - u * 2.2, width: sc.w, height: u * 1.4, fill: nat('#e2eff4') }));
      out.push(e('rect', { key: 'sea1', x: sc.x, y: sc.base - u * 0.9, width: sc.w, height: u * 1.9, fill: nat('#bcdbe6') }));
      var cr2 = ''; for (var cx4 = sc.x; cx4 < sc.x + sc.w - u; cx4 += u * 2.4) cr2 += 'M' + cx4.toFixed(1) + ' ' + (sc.base - u * 0.4).toFixed(1) + 'q' + (u * 0.6).toFixed(1) + ' ' + (-u * 0.4).toFixed(1) + ' ' + (u * 1.2).toFixed(1) + ' 0';
      out.push(e('path', { key: 'sea2', d: cr2, fill: 'none', stroke: nat('#f2f8fa'), strokeWidth: 1.4, strokeLinecap: 'round' }));
      var cr3 = ''; for (var cx5 = sc.x + u * 1.2; cx5 < sc.x + sc.w - u; cx5 += u * 3.1) cr3 += 'M' + cx5.toFixed(1) + ' ' + (sc.base + u * 0.5).toFixed(1) + 'q' + (u * 0.5).toFixed(1) + ' ' + (-u * 0.3).toFixed(1) + ' ' + (u * 1).toFixed(1) + ' 0';
      out.push(e('path', { key: 'sea3', d: cr3, fill: 'none', stroke: nat('#9cc7d8'), strokeWidth: 1.2, strokeLinecap: 'round' }));
    } else if (sc.kind === 'street') {
      out.push(e('rect', { key: 'pv', x: sc.x, y: sc.base - u * 0.6, width: sc.w, height: u * 1.1, fill: nat('#e4dfd5') }));
      var jt = ''; for (var jx2 = sc.x; jx2 < sc.x + sc.w; jx2 += u * 3.2) jt += 'M' + jx2.toFixed(1) + ' ' + (sc.base - u * 0.6).toFixed(1) + 'v' + (u * 1.1).toFixed(1);
      out.push(e('path', { key: 'pj', d: jt + 'M' + sc.x + ' ' + (sc.base - u * 0.05).toFixed(1) + 'H' + (sc.x + sc.w), stroke: nat('#cfc8ba'), strokeWidth: 1 }));
      out.push(e('rect', { key: 'kb', x: sc.x, y: sc.base + u * 0.5, width: sc.w, height: u * 0.35, fill: nat('#bdb5a6') }));
    } else if (sc.kind === 'shelves') {
      sc.shelves.forEach(function (y, j) {
        out.push(e('rect', { key: 'sp' + j, x: sc.x, y: y, width: sc.w, height: u * 0.75, rx: u * 0.15, fill: nat('#c9a57a') }));
        out.push(e('rect', { key: 'spe' + j, x: sc.x, y: y + u * 0.55, width: sc.w, height: u * 0.2, fill: nat('#a9845a') }));
        [sc.x + u * 2, sc.x + sc.w - u * 2].forEach(function (bx2, b) { out.push(e('path', { key: 'br' + j + b, d: 'M' + (bx2 - u * 0.3) + ' ' + (y + u * 0.75) + 'h' + (u * 0.6) + 'l' + (-u * 0.3) + ' ' + (u * 1.1) + 'Z', fill: nat('#a9845a') })); });
      });
    } else if (sc.kind === 'climb') {
      // The ladder against the sky it climbs into: the sun by its pennant,
      // two clouds, the grass and a bush at its foot — all within its column.
      sc.x0 = sc.x; sc.x1 = sc.x + sc.col;
      var clR = Math.min(u * 2.8, sc.h * 0.09), clX = sc.x + sc.col * 0.9, clY = sc.top + clR * 0.6;
      out.push(e('circle', { key: 'halo', cx: clX, cy: clY, r: clR * 1.6, fill: nat('#f6e6c8') }));
      out.push(e('circle', { key: 'sun', cx: clX, cy: clY, r: clR, fill: nat('#efd1a2') }));
      var cloud = function (x, y, r, k) {
        out.push(e('path', { key: 'cl' + k, d: 'M' + (x - r * 2.2) + ' ' + y + 'a' + r * 0.9 + ' ' + r * 0.9 + ' 0 0 1 ' + r * 1.4 + ' ' + (-r * 0.6) + 'a' + r * 1.1 + ' ' + r * 1.1 + ' 0 0 1 ' + r * 2 + ' ' + (-r * 0.2) + 'a' + r * 0.8 + ' ' + r * 0.8 + ' 0 0 1 ' + r * 1.2 + ' ' + r * 0.8 + 'Z', fill: nat('#e8ece9') }));
        out.push(e('path', { key: 'cls' + k, d: 'M' + (x - r * 2.2) + ' ' + y + 'H' + (x + r * 2.4), stroke: nat('#d9dfdb'), strokeWidth: 1.2, strokeLinecap: 'round' }));
      };
      cloud(sc.x + sc.col * 0.3, sc.top + sc.h * 0.26, u * 1.1, 1);
      cloud(sc.x + sc.col * 0.72, sc.top + sc.h * 0.5, u * 0.8, 2);
      var cg = groundLine(sc.x, sc.x + sc.col, sc.base - u * 0.2, u * 0.25, 4);
      out.push(band(cg, sc.x, sc.x + sc.col, sc.base + u * 0.8, nat('#cdddc9'), 'cg'));
      var tf = '';
      for (var tx3 = sc.x + u * 0.6; tx3 < sc.x + sc.col; tx3 += u * 1.7) tf += 'M' + tx3.toFixed(1) + ' ' + (cg(tx3) + u * 0.25).toFixed(1) + 'l' + (-u * 0.2) + ' ' + (-u * 0.6) + 'M' + tx3.toFixed(1) + ' ' + (cg(tx3) + u * 0.25).toFixed(1) + 'l' + (u * 0.25) + ' ' + (-u * 0.5);
      out.push(e('path', { key: 'tf', d: tf, stroke: nat('#8fb595'), strokeWidth: 1.2, strokeLinecap: 'round' }));
      [[0.06, 1], [0.13, 0.75]].forEach(function (q, j) { out.push(e('circle', { key: 'bu' + j, cx: sc.x + sc.col * q[0] + u, cy: sc.base - u * 0.4 * q[1], r: u * 1.1 * q[1], fill: nat(j ? '#9fc09f' : '#7fae8a') })); });
    } else if (sc.kind === 'busroad') {
      // A pale town behind the stops, the pavement they stand on, the road
      // with its edge lines and dashes, a zebra crossing, the far pavement.
      var tEls = [], trn = mockyVisualRand(13), tx4 = sc.x + sc.w * 0.18, pvT = sc.road - u * 0.7;
      while (tx4 < sc.x + sc.w) {
        var tbw = u * (2.6 + trn() * 3), tbh = sc.h * (0.14 + trn() * 0.18), ttop = pvT - tbh;
        tbw = Math.min(tbw, sc.x + sc.w - tx4);
        tEls.push(e('rect', { key: 'b' + tEls.length, x: tx4, y: ttop, width: Math.max(0, tbw - u * 0.3), height: tbh, fill: nat(trn() < 0.5 ? '#e5e8e4' : '#dce1df') }));
        for (var twy = ttop + u * 0.6; twy < pvT - u * 0.9; twy += u * 1.2) for (var twx = tx4 + u * 0.5; twx < tx4 + tbw - u * 0.9; twx += u * 0.95) tEls.push(e('rect', { key: 'w' + tEls.length, x: twx, y: twy, width: u * 0.42, height: u * 0.55, fill: nat('#f2f2eb') }));
        tx4 += tbw;
      }
      out.push(wordMasked(tEls, 'town'));
      out.push(e('rect', { key: 'pv', x: sc.x, y: pvT, width: sc.w, height: u * 0.7, fill: nat('#e4dfd5') }));
      out.push(e('rect', { key: 'kb', x: sc.x, y: sc.road - u * 0.15, width: sc.w, height: u * 0.25, fill: nat('#bdb5a6') }));
      out.push(e('rect', { key: 'rd', x: sc.x, y: sc.road, width: sc.w, height: sc.rh, fill: nat('#d3d0c9') }));
      out.push(e('path', { key: 'rde', d: 'M' + sc.x + ' ' + (sc.road + sc.rh * 0.12).toFixed(1) + 'H' + (sc.x + sc.w) + 'M' + sc.x + ' ' + (sc.road + sc.rh * 0.88).toFixed(1) + 'H' + (sc.x + sc.w), stroke: paperHi, strokeWidth: Math.max(1.2, sc.rh * 0.05) }));
      var bd2 = ''; for (var bdx = sc.x + u; bdx < sc.x + sc.w; bdx += u * 3.4) bd2 += 'M' + bdx.toFixed(1) + ' ' + (sc.road + sc.rh / 2).toFixed(1) + 'h' + (u * 1.8).toFixed(1);
      out.push(e('path', { key: 'rdl', d: bd2, stroke: paperHi, strokeWidth: Math.max(1.5, sc.rh * 0.07), strokeLinecap: 'round' }));
      var zx = sc.x + sc.w * 0.2;
      for (var zb = 0; zb < 5; zb++) out.push(e('rect', { key: 'z' + zb, x: zx - u * 0.4, y: sc.road + sc.rh * (0.16 + zb * 0.15), width: u * 2.6, height: sc.rh * 0.08, fill: paperHi }));
      out.push(e('rect', { key: 'pv2', x: sc.x, y: sc.road + sc.rh, width: sc.w, height: u * 0.5, fill: nat('#e4dfd5') }));
    } else if (sc.kind === 'city') {
      // A pale city behind the line, cut away around the stops' words.
      var cityEls = [], crnd = mockyVisualRand(13), cx4 = sc.x;
      while (cx4 < sc.x + sc.w) {
        var bw4 = u * (2.4 + crnd() * 3), bh4 = sc.h * (0.12 + crnd() * 0.2), top4 = sc.line - bh4;
        cityEls.push(e('rect', { key: 'b' + cityEls.length, x: cx4, y: top4, width: bw4 - u * 0.3, height: bh4, fill: nat(crnd() < 0.5 ? '#e3e6e3' : '#d8dedd') }));
        for (var wy4 = top4 + u * 0.6; wy4 < sc.line - u * 0.8; wy4 += u * 1.1) for (var wx4 = cx4 + u * 0.5; wx4 < cx4 + bw4 - u * 0.9; wx4 += u * 0.9) cityEls.push(e('rect', { key: 'w' + cityEls.length, x: wx4, y: wy4, width: u * 0.4, height: u * 0.5, fill: nat('#f1f1ea') }));
        cx4 += bw4;
      }
      out.push(wordMasked(cityEls, 'city'));
      out.push(e('rect', { key: 'rd', x: sc.x, y: sc.line + u * 0.5, width: sc.w, height: u * 0.5, fill: nat('#e4dfd5') }));
    } else if (sc.kind === 'space') {
      // Stars and a ringed planet, the flame and the smoke under the rocket.
      var stars = [], srnd = mockyVisualRand(21);
      for (var si = 0; si < 40; si++) { var sxx = sc.x + srnd() * sc.w, syy = sc.y + srnd() * sc.h * 0.8, ssz = u * (0.12 + srnd() * 0.25); stars.push(si % 4 ? e('circle', { key: 's' + si, cx: sxx, cy: syy, r: ssz, fill: nat('#c9ccd8') }) : e('path', { key: 's' + si, d: 'M' + (sxx - ssz * 2.5) + ' ' + syy + 'h' + ssz * 5 + 'M' + sxx + ' ' + (syy - ssz * 2.5) + 'v' + ssz * 5, stroke: accent, strokeOpacity: 0.6, strokeWidth: 1 })); }
      var plx = sc.x + sc.w * 0.86, ply = sc.y + sc.h * 0.18, plr = Math.min(u * 3, sc.h * 0.1);
      if (sceneClear({ x: plx - plr * 1.8, y: ply - plr, w: plr * 3.6, h: plr * 2 }, 0)) {
        stars.push(e('circle', { key: 'pl', cx: plx, cy: ply, r: plr, fill: mockyVisualMix(tone(1), ground, 0.35) }));
        stars.push(e('ellipse', { key: 'plr', cx: plx, cy: ply, rx: plr * 1.7, ry: plr * 0.4, fill: 'none', stroke: mockyVisualMix(tone(2), ground, 0.3), strokeWidth: Math.max(1.5, plr * 0.15), transform: 'rotate(-14 ' + plx + ' ' + ply + ')' }));
      }
      out.push(wordMasked(stars, 'stars'));
      var fw = sc.w * 0.06, fb = sc.base;
      out.push(e('path', { key: 'fl1', d: 'M' + (sc.cx - fw) + ' ' + fb + 'Q' + (sc.cx - fw * 0.6) + ' ' + (fb + sc.h * 0.12) + ' ' + sc.cx + ' ' + (fb + sc.h * 0.16) + 'Q' + (sc.cx + fw * 0.6) + ' ' + (fb + sc.h * 0.12) + ' ' + (sc.cx + fw) + ' ' + fb + 'Z', fill: accent }));
      out.push(e('path', { key: 'fl2', d: 'M' + (sc.cx - fw * 0.55) + ' ' + fb + 'Q' + (sc.cx - fw * 0.3) + ' ' + (fb + sc.h * 0.07) + ' ' + sc.cx + ' ' + (fb + sc.h * 0.1) + 'Q' + (sc.cx + fw * 0.3) + ' ' + (fb + sc.h * 0.07) + ' ' + (sc.cx + fw * 0.55) + ' ' + fb + 'Z', fill: nat('#f2d98a') }));
      [[-2.4, 0.12, 1.2], [-1.4, 0.16, 1.5], [1.4, 0.16, 1.5], [2.4, 0.12, 1.2], [0, 0.17, 1.3]].forEach(function (q, j) { out.push(e('circle', { key: 'sm' + j, cx: sc.cx + q[0] * fw, cy: fb + sc.h * q[1], r: fw * q[2] * 0.8, fill: nat('#e6e8e6') })); });
    } else if (sc.kind === 'yard') {
      var yg = groundLine(sc.x, sc.x + sc.w, sc.base, u * 0.2, 7);
      out.push(band(yg, sc.x, sc.x + sc.w, sc.base + u * 1.2, nat('#cdddc9'), 'yg'));
      out.push(e('path', { key: 'path', d: 'M' + (sc.colX + sc.colW * 0.6) + ' ' + sc.base + 'L' + (sc.colX + sc.colW * 0.5) + ' ' + (sc.base + u * 1.2) + 'H' + (sc.colX + sc.colW * 0.86) + 'L' + (sc.colX + sc.colW * 0.78) + ' ' + sc.base + 'Z', fill: nat('#e4dfd5') }));
    } else if (sc.kind === 'confetti') {
      var cf = [], crn = mockyVisualRand(31);
      for (var ci = 0; ci < 46; ci++) {
        var cxx = sc.x + crn() * sc.w, cyy = sc.y + crn() * sc.h * 0.5, csz = u * (0.25 + crn() * 0.3), col = tone(ci % 4);
        if (!sceneClear({ x: cxx - csz, y: cyy - csz, w: csz * 2, h: csz * 2 }, 0)) continue;
        cf.push(ci % 3 ? e('rect', { key: 'c' + ci, x: cxx, y: cyy, width: csz * 1.6, height: csz * 0.7, fill: col, opacity: 0.75, transform: 'rotate(' + Math.round(crn() * 180) + ' ' + cxx.toFixed(1) + ' ' + cyy.toFixed(1) + ')' }) : e('circle', { key: 'c' + ci, cx: cxx, cy: cyy, r: csz * 0.45, fill: col, opacity: 0.75 }));
      }
      out.push(wordMasked(cf, 'conf'));
    } else if (sc.kind === 'mat') {
      var mat = mockyVisualMix(ground, tone(0), 0.14);
      out.push(e('rect', { key: 'mt', x: sc.x, y: sc.base - u * 0.9, width: sc.w, height: u * 1.8, rx: u * 0.6, fill: mat }));
      out.push(e('rect', { key: 'mts', x: sc.x + u * 0.4, y: sc.base - u * 0.6, width: sc.w - u * 0.8, height: u * 1.2, rx: u * 0.4, fill: 'none', stroke: mockyVisualMix(mat, '#ffffff', 0.6), strokeWidth: 1.2, strokeDasharray: '4 3' }));
    } else if (sc.kind === 'bees') {
      // Bees about the comb, each on a dotted loop, where nothing else is.
      var bees = [], spots = [[0.08, 0.18], [0.92, 0.2], [0.9, 0.82], [0.1, 0.85]], bs3 = Math.min(u * 1.4, sc.h * 0.05);
      spots.forEach(function (q, j) {
        var x = sc.x + sc.w * q[0], y = sc.y + sc.h * q[1];
        if (!sceneClear({ x: x - bs3 * 3, y: y - bs3 * 2, w: bs3 * 6, h: bs3 * 4 }, 0)) return;
        var fl = j % 2 ? -1 : 1;
        bees.push(e('path', { key: 'bp' + j, d: 'M' + (x - fl * bs3 * 6) + ' ' + (y + bs3 * 2) + 'q' + (fl * bs3 * 2) + ' ' + (-bs3 * 4) + ' ' + (fl * bs3 * 4) + ' ' + (-bs3 * 1.5) + 't' + (fl * bs3 * 1.6) + ' ' + (-bs3 * 0.5), fill: 'none', stroke: mockyVisualMix(ink, ground, 0.5), strokeWidth: 1, strokeDasharray: '2 3' }));
        bees.push(e('ellipse', { key: 'bw1' + j, cx: x - bs3 * 0.3, cy: y - bs3 * 0.9, rx: bs3 * 0.7, ry: bs3 * 0.45, fill: paperHi, opacity: 0.9, stroke: mockyVisualMix(ink, ground, 0.6), strokeWidth: 0.8 }));
        bees.push(e('ellipse', { key: 'bw2' + j, cx: x + bs3 * 0.4, cy: y - bs3 * 0.85, rx: bs3 * 0.6, ry: bs3 * 0.38, fill: paperHi, opacity: 0.9, stroke: mockyVisualMix(ink, ground, 0.6), strokeWidth: 0.8 }));
        bees.push(e('ellipse', { key: 'bb' + j, cx: x, cy: y, rx: bs3, ry: bs3 * 0.68, fill: nat('#e8c25a') }));
        bees.push(e('path', { key: 'bs' + j, d: 'M' + (x - bs3 * 0.35) + ' ' + (y - bs3 * 0.62) + 'v' + bs3 * 1.24 + 'M' + (x + bs3 * 0.25) + ' ' + (y - bs3 * 0.66) + 'v' + bs3 * 1.32, stroke: ink, strokeWidth: Math.max(1.2, bs3 * 0.25) }));
        bees.push(e('circle', { key: 'bh' + j, cx: x + fl * bs3 * 1.05, cy: y - bs3 * 0.05, r: bs3 * 0.4, fill: ink }));
      });
      out.push(wordMasked(bees, 'bees'));
    } else if (sc.kind === 'road') {
      // A country road behind the signs: far hills and their trees, a soft
      // grey road with its white edge lines and dashes, a grass verge in front.
      sc.x0 = sc.x; sc.x1 = sc.x + sc.w;
      var hz = sc.base - sc.h * 0.36, rT = sc.base - sc.h * 0.17, rH = sc.h * 0.1;
      var hl1 = groundLine(sc.x, sc.x + sc.w, hz, sc.h * 0.035, 5), hl2 = groundLine(sc.x, sc.x + sc.w, hz + sc.h * 0.08, sc.h * 0.025, 9);
      out.push(band(hl1, sc.x, sc.x + sc.w, rT, nat('#e1e6d9'), 'hl1'));
      plant(out, hl1, sc.x, sc.x + sc.w, u * 2.4, Math.round(sc.w / (u * 9)), 71, 0);
      out.push(band(hl2, sc.x, sc.x + sc.w, rT, nat('#d2dfcc'), 'hl2'));
      out.push(e('rect', { key: 'rd', x: sc.x, y: rT, width: sc.w, height: rH, fill: nat('#d9d6cf') }));
      out.push(e('rect', { key: 'rds', x: sc.x, y: rT + rH * 0.72, width: sc.w, height: rH * 0.28, fill: nat('#cfccc5') }));
      out.push(e('path', { key: 'rde', d: 'M' + sc.x + ' ' + (rT + rH * 0.14).toFixed(1) + 'H' + (sc.x + sc.w) + 'M' + sc.x + ' ' + (rT + rH * 0.86).toFixed(1) + 'H' + (sc.x + sc.w), stroke: paperHi, strokeWidth: Math.max(1.2, rH * 0.06) }));
      var dash = ''; for (var dx2 = sc.x + u; dx2 < sc.x + sc.w; dx2 += u * 3.4) dash += 'M' + dx2.toFixed(1) + ' ' + (rT + rH / 2).toFixed(1) + 'h' + (u * 1.8).toFixed(1);
      out.push(e('path', { key: 'rdl', d: dash, stroke: paperHi, strokeWidth: Math.max(1.5, rH * 0.08), strokeLinecap: 'round' }));
      var vg = groundLine(sc.x, sc.x + sc.w, rT + rH + u * 0.2, u * 0.15, 3);
      out.push(band(vg, sc.x, sc.x + sc.w, sc.base + u * 0.6, nat('#c9dbc4'), 'vg'));
      var tf2 = ''; for (var gx3 = sc.x + u * 0.5; gx3 < sc.x + sc.w; gx3 += u * 2.3) tf2 += 'M' + gx3.toFixed(1) + ' ' + (sc.base + u * 0.3).toFixed(1) + 'l' + (-u * 0.2) + ' ' + (-u * 0.55) + 'M' + gx3.toFixed(1) + ' ' + (sc.base + u * 0.3).toFixed(1) + 'l' + (u * 0.25) + ' ' + (-u * 0.45);
      out.push(e('path', { key: 'tf2', d: tf2, stroke: nat('#8fb595'), strokeWidth: 1.1, strokeLinecap: 'round' }));
    } else if (sc.kind === 'film') {
      var dk = mockyVisualMix(ink, '#000000', 0.15), hole = Math.max(3, sc.h * 0.07), hs = '';
      out.push(e('rect', { key: 'fs', x: sc.x, y: sc.y, width: sc.w, height: sc.h, fill: dk }));
      for (var hx = sc.x + hole; hx < sc.x + sc.w - hole; hx += hole * 2.2) { out.push(e('rect', { key: 'ht' + hx, x: hx, y: sc.y + hole * 0.5, width: hole, height: hole * 0.9, rx: hole * 0.2, fill: ground })); out.push(e('rect', { key: 'hb' + hx, x: hx, y: sc.y + sc.h - hole * 1.4, width: hole, height: hole * 0.9, rx: hole * 0.2, fill: ground })); }
    } else if (sc.kind === 'map') {
      // Only the map's furniture (atlasMap).
    } else if (sc.kind === 'orbit') {
      out.push(e('ellipse', { key: 'halo', cx: sc.cx, cy: sc.cy, rx: sc.r * 2.08, ry: sc.r * 1.86, fill: nat('#e9eee3'), opacity: 0.8 }));
      out.push(e('circle', { key: 'o1', cx: sc.cx, cy: sc.cy, r: sc.r * 1.52, fill: 'none', stroke: nat('#899f9f'), strokeDasharray: '2 5' }));
      out.push(e('circle', { key: 'o2', cx: sc.cx, cy: sc.cy, r: sc.r * 1.78, fill: 'none', stroke: nat('#9caaa0'), strokeDasharray: '1 6' }));
      var cr = [], cs = u * 0.6;
      [[0, -2.15], [0, 2.15], [-3.2, -0.1], [3.2, 0.1]].forEach(function (q) {
        var x = sc.cx + q[0] * sc.r, y = sc.cy + q[1] * sc.r;
        if (sceneClear({ x: x - cs, y: y - cs, w: cs * 2, h: cs * 2 }, 0) && x > 0 && x < W && y > lay.header.h && y < H) cr.push('M' + (x - cs).toFixed(1) + ' ' + y.toFixed(1) + 'h' + (2 * cs).toFixed(1) + 'M' + x.toFixed(1) + ' ' + (y - cs).toFixed(1) + 'v' + (2 * cs).toFixed(1));
      });
      if (cr.length && !sc.auto) out.push(e('path', { key: 'cross', d: cr.join(''), fill: 'none', stroke: accent, strokeOpacity: 0.6 }));
    } else if (sc.kind === 'track') {
      out.push(e('ellipse', { key: 'tr', cx: sc.cx, cy: sc.cy, rx: sc.rx, ry: sc.ry, fill: 'none', stroke: nat('#dae5d8'), strokeWidth: Math.max(8, u * 1.3) }));
      out.push(e('ellipse', { key: 'td', cx: sc.cx, cy: sc.cy, rx: sc.rx, ry: sc.ry, fill: 'none', stroke: nat('#a5b3a2'), strokeDasharray: '3 6' }));
    } else if (sc.kind === 'contours') {
      // The lines of a relief map, in the two free corners.
      out.push(e('path', { key: 'ct', transform: 'translate(' + sc.x + ' ' + sc.y + ') scale(' + (sc.w / 640).toFixed(4) + ' ' + (sc.h / 350).toFixed(4) + ')', d: 'M187 0c74 34 24 84 102 109s165-30 215 1 69 30 136 22M220 0c68 27 27 78 87 93s151-24 195 6 84 26 138 18M192 350c39-33 88-48 156-42s104 17 166 0 75-65 126-69M226 350c48-29 86-36 142-31s89 14 154-1 83-58 118-63', fill: 'none', stroke: nat('#a9b69e'), strokeOpacity: 0.56, vectorEffect: 'non-scaling-stroke' }));
    } else if (sc.kind === 'meadow') {
      out.push(e('path', { key: 'md', transform: 'translate(' + sc.x + ' ' + sc.y + ') scale(' + (sc.w / 640).toFixed(4) + ' ' + (sc.h / 350).toFixed(4) + ')', d: 'M0 320C82 285 147 342 216 316S336 325 414 309 563 317 640 280V350H0Z', fill: nat('#e8e9d8') }));
    } else if (sc.kind === 'dunes') {
      // Sand at the foot of the pyramid: the sun, two far pyramids in the
      // haze, dunes in three tones and the lines the wind leaves on them.
      sc.x0 = sc.x; sc.x1 = sc.x + sc.w;
      var DB = sc.y + sc.h, dsr = Math.min(u * 2.4, sc.h * 0.08);
      var dsun = sunAt([[sc.x + sc.w * 0.12, sc.y + sc.h * 0.16], [sc.x + sc.w * 0.86, sc.y + sc.h * 0.16], [sc.x + sc.w * 0.2, sc.y + sc.h * 0.3]], dsr * 1.3);
      if (dsun) out.push(e('circle', { key: 'sun', cx: dsun[0], cy: dsun[1], r: dsr, fill: nat('#efd1a2') }));
      [[0.08, 0.2], [0.17, 0.13], [0.86, 0.17], [0.94, 0.11]].forEach(function (q, j) {
        var ph = sc.h * q[1], pw = ph * 1.5, px = sc.x + sc.w * q[0], py = sc.y + sc.h * 0.52;
        if (!sceneClear({ x: px - pw / 2, y: py - ph, w: pw, h: ph }, 0)) return;
        out.push(e('path', { key: 'fp' + j, d: 'M' + (px - pw / 2).toFixed(1) + ' ' + py.toFixed(1) + ' L' + px.toFixed(1) + ' ' + (py - ph).toFixed(1) + ' L' + (px + pw * 0.12).toFixed(1) + ' ' + py.toFixed(1) + ' Z', fill: nat('#eadbb8') }));
        out.push(e('path', { key: 'fs' + j, d: 'M' + px.toFixed(1) + ' ' + (py - ph).toFixed(1) + ' L' + (px + pw / 2).toFixed(1) + ' ' + py.toFixed(1) + ' L' + (px + pw * 0.12).toFixed(1) + ' ' + py.toFixed(1) + ' Z', fill: nat('#d6c093') }));
      });
      var d1 = groundLine(sc.x, sc.x + sc.w, sc.y + sc.h * 0.52, sc.h * 0.03, 13), d2 = groundLine(sc.x, sc.x + sc.w, sc.y + sc.h * 0.7, sc.h * 0.035, 29), d3 = groundLine(sc.x, sc.x + sc.w, sc.y + sc.h * 0.86, sc.h * 0.025, 41);
      out.push(band(d1, sc.x, sc.x + sc.w, DB, nat('#f0e3c6'), 'd1'));
      out.push(band(d2, sc.x, sc.x + sc.w, DB, nat('#e8d6b0'), 'd2'));
      out.push(band(d3, sc.x, sc.x + sc.w, DB, nat('#dfc99c'), 'd3'));
      [[d1, 0.02], [d1, 0.045], [d2, 0.02], [d2, 0.04]].forEach(function (q, j) {
        var pts = [];
        for (var x = sc.x; x <= sc.x + sc.w + 0.1; x += sc.w / 60) pts.push([x, q[0](x) + sc.h * q[1]]);
        out.push(e('path', { key: 'wind' + j, d: smooth(pts), fill: 'none', stroke: nat('#c9b081'), strokeOpacity: 0.5, strokeWidth: 1, strokeDasharray: (u * 2.2).toFixed(1) + ' ' + (u * 1.4).toFixed(1) }));
      });
      birds(out, sc.x + sc.w * 0.2, sc.y + sc.h * 0.3, u * 0.55, 'b1');
      birds(out, sc.x + sc.w * 0.74, sc.y + sc.h * 0.36, u * 0.45, 'b2');
    } else if (sc.kind === 'range') {
      // Behind a range of summits: the sun, a paler range further off, birds,
      // and the foothills the summits stand on.
      sc.x0 = sc.x; sc.x1 = sc.x + sc.w;
      var rsr = Math.min(u * 2.2, sc.h * 0.07);
      var rsun = sunAt([[sc.x + sc.w * 0.08, sc.top + rsr * 1.6], [sc.x + sc.w * 0.3, sc.top + rsr * 1.4], [sc.x + sc.w * 0.5, sc.top + rsr * 1.2]], rsr * 1.2);
      if (rsun) out.push(e('circle', { key: 'sun', cx: rsun[0], cy: rsun[1], r: rsr, fill: nat('#efd1a2') }));
      var far = [[sc.x, sc.base]], nf = 9, frng = mockyVisualRand(17);
      for (var fi = 0; fi <= nf; fi++) far.push([sc.x + sc.w * fi / nf, sc.base - (sc.base - sc.top) * (fi % 2 ? 0.28 + frng() * 0.12 : 0.5 + frng() * 0.2) * (0.6 + 0.4 * fi / nf)]);
      far.push([sc.x + sc.w, sc.base]);
      out.push(e('path', { key: 'far', d: mockyVisualPath(far) + ' Z', fill: nat('#e4e8dc') }));
      for (var ff = 1; ff < far.length - 2; ff += 2) out.push(e('path', { key: 'ffs' + ff, d: mockyVisualPath([far[ff], far[ff + 1], [far[ff][0] + (far[ff + 1][0] - far[ff][0]) * 0.3, far[ff + 1][1]]]) + ' Z', fill: nat('#d7dfd3') }));
      var rg1 = groundLine(sc.x, sc.x + sc.w, sc.base - u * 0.5, u * 0.35, 19);
      out.push(band(rg1, sc.x, sc.x + sc.w, sc.base + u * 0.3, nat('#cdddc9'), 'rg1'));
      birds(out, sc.x + sc.w * 0.16, sc.top + (sc.base - sc.top) * 0.3, u * 0.5, 'b1');
      birds(out, sc.x + sc.w * 0.46, sc.top + (sc.base - sc.top) * 0.18, u * 0.42, 'b2');
    } else if (sc.kind === 'marks') {
      // A printer's registration marks around the sheet.
      var m = u * 1.2, L = u * 1.4, mk = [];
      [[sc.x - m, sc.y - m, 1, 1], [sc.x + sc.w + m, sc.y - m, -1, 1], [sc.x - m, sc.y + sc.h + m, 1, -1], [sc.x + sc.w + m, sc.y + sc.h + m, -1, -1]].forEach(function (q) {
        mk.push('M' + (q[0] + q[2] * L).toFixed(1) + ' ' + q[1].toFixed(1) + 'H' + q[0].toFixed(1) + 'V' + (q[1] + q[3] * L).toFixed(1));
      });
      var rr = u * 0.75;
      [[sc.x - u * 3.4, sc.y + sc.h * 0.14], [sc.x + sc.w + u * 3.4, sc.y + sc.h * 0.86]].forEach(function (q) {
        if (q[0] - rr * 1.6 < 0 || q[0] + rr * 1.6 > W) return;
        mk.push('M' + (q[0] - rr * 1.6).toFixed(1) + ' ' + q[1].toFixed(1) + 'h' + (rr * 3.2).toFixed(1) + 'M' + q[0].toFixed(1) + ' ' + (q[1] - rr * 1.6).toFixed(1) + 'v' + (rr * 3.2).toFixed(1));
        out.push(e('circle', { key: 'rc' + q[0], cx: q[0], cy: q[1], r: rr, fill: 'none', stroke: nat('#cfccbc') }));
      });
      out.push(e('path', { key: 'mk', d: mk.join(''), fill: 'none', stroke: nat('#cfccbc') }));
    }
    return out;
  }
  /*
   * The model's own drawings, in the plate's inks: its colours snapped to the
   * palette, the map's natural tints, the paper, the deep colour and the accent.
   */
  var artInks = colors.concat([ink, ground, paperHi, deep, accent]).concat(['#cdddc9', '#b9ceb8', '#769480', '#426b60', '#e1e6d9', '#efd1a2', '#adcdd2', '#c7dfe0', '#6f5a43', '#e8d6b0', '#f5f5e8', '#c9a57a'].map(nat));
  var artScoped = function (svg, tag) { return svg.replace(/id="([A-Za-z][A-Za-z0-9_-]*)"/g, 'id="' + id + '-' + tag + '-$1"').replace(/url\\(#([A-Za-z][A-Za-z0-9_-]*)\\)/g, 'url(#' + id + '-' + tag + '-$1)'); };
  var motifArt = {};
  if (p.motifs) {
    var mc = mockyVisualDecorClean(p.motifs, artInks, { elements: 900, chars: 90000 });
    var groups = mockyVisualArtGroups(mc.svg || '');
    // A subject (m0) belongs to the made-to-measure family alone: elsewhere it
    // would land on the family's own scene, which a model adapts, never replaces (G6).
    for (var gk in groups) if ((gk !== '0' || lay.family === 'custom') && mockyVisualShapeCount(groups[gk]) >= MOCKY_VISUAL_MOTIF_FLOOR) motifArt[Number(gk) - 1] = artScoped(groups[gk], 'm' + gk);
  }
  var sceneArt = null;
  if (p.scene) {
    var scc = mockyVisualDecorClean(p.scene, artInks, { elements: 500, chars: 50000 });
    if (scc.svg && mockyVisualShapeCount(scc.svg) >= MOCKY_VISUAL_SCENE_FLOOR) sceneArt = artScoped(scc.svg, 'scene');
  }

  /*
   * The families that are not a place still get a plate, so no diagram is a
   * row of boxes on bare paper: a landscape behind a row of arrows, dunes at
   * the foot of a pyramid, orbits around what is round, and for the rest the
   * furniture of a printed map — a neat line with its graduated border, a
   * compass rose, a scale bar, relief lines in the free corners. None of it
   * carries a word (G5), and the lines that could pass behind a word are
   * masked around every box that holds one.
   */
  var PLATE_LAND = { chevrons: 1, 'trend-arrow': 1, diamonds: 1 };
  var PLATE_ROUND = { ring: 1, wheel: 1, target: 1, spiral: 1, radar: 1 };
  var PLATE_MAP = { flow: 1, equation: 1, venn: 1, tiles: 1, 'quadrant-chart': 1, radar: 1, wordcloud: 1, diamonds: 1, spiral: 1, ring: 1, wheel: 1, target: 1, pyramid: 1, chevrons: 1, 'trend-arrow': 1 };
  var plateTop = lay.header.h, plateBot = lay.footer ? lay.footer.y - u * 1.4 : H;
  if (!lay.scene) {
    if (PLATE_LAND[lay.family]) lay.scene = { kind: 'land', x: 0, y: plateTop, w: W, h: plateBot - plateTop };
    else if (lay.family === 'pyramid') lay.scene = { kind: 'dunes', x: 0, y: plateTop, w: W, h: plateBot - plateTop };
    else if (PLATE_ROUND[lay.family]) {
      // Round about what the diagram draws: its discs, its painted shapes, its path.
      var rp = [];
      lay.links.forEach(function (l) { if (l.points && (l.fill || l.strong || l.paint || lay.family === 'spiral' || lay.family === 'radar')) rp = rp.concat(l.points); });
      lay.nodes.forEach(function (nd) { if (nd.kind === 'disc') rp.push([nd.x, nd.y], [nd.x + nd.w, nd.y + nd.h]); });
      if (rp.length > 1) {
        var rx0 = Infinity, ry0 = Infinity, rx1 = -Infinity, ry1 = -Infinity;
        rp.forEach(function (q) { rx0 = Math.min(rx0, q[0]); ry0 = Math.min(ry0, q[1]); rx1 = Math.max(rx1, q[0]); ry1 = Math.max(ry1, q[1]); });
        lay.scene = { kind: 'orbit', cx: (rx0 + rx1) / 2, cy: (ry0 + ry1) / 2, r: Math.max(rx1 - rx0, ry1 - ry0) / 2 * 0.64, auto: true };
      }
    }
    if (!lay.scene && PLATE_MAP[lay.family]) lay.scene = { kind: 'map' };
  }
  var compassAt = null, compassR = Math.min(u * 3, (plateBot - plateTop) * 0.13);
  if (PLATE_MAP[lay.family]) {
    // The rose keeps off the discs and the painted shapes too, which the trees may stand behind.
    var solids = lay.nodes.filter(function (nd) { return nd.kind === 'disc'; }).map(function (nd) { return { x: nd.x, y: nd.y, w: nd.w, h: nd.h }; });
    lay.links.forEach(function (l) {
      if (!l.fill || !l.points) return;
      var fx0 = Infinity, fy0 = Infinity, fx1 = -Infinity, fy1 = -Infinity;
      l.points.forEach(function (q) { fx0 = Math.min(fx0, q[0]); fy0 = Math.min(fy0, q[1]); fx1 = Math.max(fx1, q[0]); fy1 = Math.max(fy1, q[1]); });
      solids.push({ x: fx0, y: fy0, w: fx1 - fx0, h: fy1 - fy0 });
    });
    [[W - compassR * 1.5, plateBot - compassR * 1.5], [W - compassR * 1.5, plateTop + compassR * 1.5], [compassR * 1.5, plateTop + compassR * 1.5], [compassR * 1.5, plateBot - compassR * 1.5]].some(function (q) {
      var r0 = { x: q[0] - compassR * 1.2, y: q[1] - compassR * 1.2, w: compassR * 2.4, h: compassR * 2.4 };
      if (!sceneClear(r0, 0) || solids.some(function (b0) { return mockyVisualOverlap(r0, b0, 0); })) return false;
      compassAt = q;
      sceneBlocks.push(r0);
      return true;
    });
  }
  // Words set straight on a landscape stand on a paper card, as a road's do:
  // the hills under them are not the paper they were measured on.
  if (lay.scene && (lay.scene.kind === 'land' || lay.scene.kind === 'dunes') && !lay.nodes.some(function (nd) { return nd.plate; })) {
    lay.nodes.forEach(function (nd) { if (nd.plain && nd.t && (nd.t.label || nd.t.value) && nd.kind !== 'icon') { nd.plain = false; nd.plate = true; } });
  }
  if (sceneArt) {
    // The model's own plate replaces Mocky's, stretched over the sheet and
    // cut away around every word, as a decor is.
    var shm = u * 0.45, sHoles = [e('rect', { key: 'all', x: 0, y: plateTop, width: W, height: plateBot - plateTop, fill: '#ffffff' })];
    lay.nodes.forEach(function (nd, k) { var t = nd.t || {}; if (t.label || t.value || t.detail || t.num) sHoles.push(e('rect', { key: 'h' + k, x: nd.x - shm, y: nd.y - shm, width: nd.w + 2 * shm, height: nd.h + 2 * shm, rx: shm, fill: '#000000' })); });
    children.push(e('svg', { key: 'plate', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', 'data-mocky-visual-plate': 'drawn', style: { position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' } },
      e('defs', null, e('mask', { id: id + '-scmask', maskUnits: 'userSpaceOnUse', x: 0, y: plateTop, width: W, height: plateBot - plateTop }, sHoles)),
      e('g', { mask: 'url(#' + id + '-scmask)' }, e('svg', { x: 0, y: plateTop, width: W, height: plateBot - plateTop, viewBox: '0 0 100 100', preserveAspectRatio: 'none', dangerouslySetInnerHTML: { __html: sceneArt } }))));
  } else if (lay.scene) {
    var plate = atlasScene();
    if (PLATE_MAP[lay.family]) {
      // Inside the neat line, under the title: a plate never runs behind the words over it.
      plate = [e('defs', { key: 'pdefs' }, e('clipPath', { id: id + '-sheet' }, e('rect', { x: 0, y: plateTop, width: W, height: plateBot - plateTop }))), e('g', { key: 'pscene', clipPath: 'url(#' + id + '-sheet)' }, plate)].concat(atlasMap());
    }
    if (plate.length) children.push(e('svg', { key: 'plate', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', 'data-mocky-visual-plate': lay.scene.kind, style: { position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' } }, plate));
  }

  // Connectors first, so every box is painted over them.
  var marker = id + '-arrow';
  /*
   * A straight connector — the step arrows, a timeline's axis, a tree's bus —
   * is a thin BOX, drawn in HTML: the .pptx "everything as separate elements"
   * export turns a box into a shape and an <svg> into a picture, so drawn here
   * a line stays a line in PowerPoint. Curves, and the tip of an arrow, stay SVG.
   */
  var drawn = lay.links.filter(function (l) { return l.points && l.points.length > 1 && !l.over; });
  var straightOf = function (l) {
    var a0 = l.points[0], a1 = l.points[l.points.length - 1];
    var flatY = l.points.every(function (p) { return Math.abs(p[1] - a0[1]) < 0.5; });
    var flatX = l.points.every(function (p) { return Math.abs(p[0] - a0[0]) < 0.5; });
    return flatY ? { h: true, a: a0, b: a1 } : flatX ? { h: false, a: a0, b: a1 } : null;
  };
  var linkCol = function (l) {
    if (l.soft) return mockyVisualMix(ground, tone(l.tone != null ? l.tone : 0), 0.18);
    if (l.accent) return accent;
    if (l.stem || l.trail) return mockyVisualMix(ground, '#6e4434', 0.8);
    if (l.tone != null) return mockyVisualMark(tone(l.tone), ground, ink, 3);
    return mockyVisualMix(ink, ground, l.faint ? 0.62 : 0.42);
  };
  var linkW = function (l) { return l.w || Math.max(1.25, stroke * (l.road ? 2.6 : l.thick ? 1.1 : l.faint ? 0.6 : 0.78)); };
  drawn.forEach(function (l, i) {
    var st = straightOf(l);
    // A dashed line (a chart's reference) stays SVG: a dash is not a shape.
    if (!st || l.fill || l.dash || l.ribbon || l.dotted) return;
    var col = linkCol(l), strokeW = linkW(l);
    var x0 = Math.min(st.a[0], st.b[0]), y0 = Math.min(st.a[1], st.b[1]);
    var len = st.h ? Math.abs(st.b[0] - st.a[0]) : Math.abs(st.b[1] - st.a[1]);
    // An arrow's shaft stops short of its tip, which the SVG draws.
    var shaft = l.arrow ? Math.max(0, len - strokeW * 2.2) : len;
    var fromEnd = l.arrow && (st.h ? st.b[0] < st.a[0] : st.b[1] < st.a[1]);
    var lineStyle = st.h
      ? { position: 'absolute', left: x0 + (fromEnd ? len - shaft : 0), top: st.a[1] - strokeW / 2, width: shaft, height: strokeW, background: col, borderRadius: corner(strokeW / 2), pointerEvents: 'none' }
      : { position: 'absolute', left: st.a[0] - strokeW / 2, top: y0 + (fromEnd ? len - shaft : 0), width: strokeW, height: shaft, background: col, borderRadius: corner(strokeW / 2), pointerEvents: 'none' };
    if (tl) {
      // Grows out of the end it leaves.
      var back = st.h ? st.b[0] < st.a[0] : st.b[1] < st.a[1];
      Object.assign(lineStyle, anim('mocky-vz-grow', MOCKY_VZ_LINK_MS, tl.links[lay.links.indexOf(l)], st.h
        ? { transformOrigin: back ? '100% 50%' : '0 50%', '--mocky-vz-sx': 0 }
        : { transformOrigin: back ? '50% 100%' : '50% 0', '--mocky-vz-sy': 0 }));
    }
    children.push(e('div', { key: 'sl' + i, 'aria-hidden': 'true', style: lineStyle }));
  });
  children.push(e('svg', { key: 'links', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', style: { position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' } },
    e('defs', null, e('marker', { id: marker, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, e('path', { d: 'M0 0 L10 5 L0 10 z', fill: accent }))),
    drawn.map(function (l, i) {
      var drew = (function () {
      var col = linkCol(l), sw = linkW(l);
      if (l.dotted) return e('path', { key: i, d: mockyVisualPath(l.points), fill: 'none', stroke: mockyVisualMark(mockyVisualMix(tone(l.tone != null ? l.tone : 0), ink, 0.25), ground, ink, 3), strokeWidth: 1.3, strokeDasharray: '2.5 3.5', strokeLinecap: 'round', strokeLinejoin: 'round' });
      if (l.trail) return e('path', { key: i, d: mockyVisualPath(l.points), fill: 'none', stroke: col, strokeWidth: Math.max(1.5, stroke * 0.9), strokeDasharray: (u * 0.55).toFixed(1) + ' ' + (u * 0.45).toFixed(1), strokeLinecap: 'round', strokeLinejoin: 'round' });
      if (l.asphalt || l.road) {
        // A country road: an earth verge, a pale surface, a dashed line down
        // its middle, as a map draws one.
        var arw = l.width || stroke * 6, apd = mockyVisualPath(l.points);
        return e('g', { key: i },
          e('path', { d: apd, fill: 'none', stroke: mockyVisualMix(ground, '#7a5a3c', 0.62), strokeWidth: arw, strokeLinecap: 'round', strokeLinejoin: 'round' }),
          e('path', { d: apd, fill: 'none', stroke: mockyVisualLum(ground) > 0.45 ? mockyVisualMix(ground, '#fffaf0', 0.7) : mockyVisualMix(ground, '#ffffff', 0.18), strokeWidth: arw * 0.84, strokeLinecap: 'round', strokeLinejoin: 'round' }),
          e('path', { d: apd, fill: 'none', stroke: mockyVisualMix(ground, '#8a4f35', 0.72), strokeWidth: Math.max(1.2, arw * 0.06), strokeDasharray: (arw * 0.2).toFixed(1) + ' ' + (arw * 0.24).toFixed(1), strokeLinecap: 'round' }));
      }
      if (l.ribbon) {
        // A band of colour along the points (a trend arrow), its own edge in
        // shadow under it and a dashed line of paper down its middle.
        var rbc = tone(l.tone != null ? l.tone : 0), rbw = l.ribbon, rbd = mockyVisualPath(l.points);
        var rba = mockyVisualMix(ground, rbc, 0.62);
        return e('g', { key: i },
          e('path', { d: rbd, fill: 'none', stroke: mockyVisualMix(rbc, '#000000', 0.25), strokeWidth: rbw, strokeLinejoin: 'round', transform: 'translate(0 ' + (rbw * 0.2).toFixed(1) + ')' }),
          e('path', { d: rbd, fill: 'none', stroke: rba, strokeWidth: rbw, strokeLinejoin: 'round' }),
          e('path', { d: rbd, fill: 'none', stroke: paperHi, strokeOpacity: 0.7, strokeWidth: Math.max(1, rbw * 0.06), strokeDasharray: (rbw * 0.5).toFixed(1) + ' ' + (rbw * 0.4).toFixed(1), strokeLinejoin: 'round' }));
      }
      if (l.fill && (l.strong || l.paint)) {
        // A printed shape in the item's own colour (a ring's segment, a wheel's
        // slice, a chevron) or in the paper's (a wheel's centre): muted, cut
        // from its neighbours by a line of paper, no light and no relief.
        var sc = tone(l.tone != null ? l.tone : 0);
        return e('path', { key: i, d: mockyVisualPath(l.points) + ' Z', fill: l.paint === 'ground' ? paperHi : l.deepFill ? deep : mockyVisualMix(ground, sc, 0.42), stroke: paperHi, strokeWidth: Math.max(2, u * 0.22), strokeLinejoin: 'round' });
      }
      if (l.fill) {
        var afc = l.tone != null ? tone(l.tone) : ink;
        var afill = l.snow ? paperHi : l.ice ? mockyVisualMix(ground, afc, 0.3) : l.deep ? mockyVisualMix(ground, afc, 0.26) : l.back ? mockyVisualMix(ground, afc, 0.12) : l.shade ? mockyVisualMix(ground, afc, 0.42) : mockyVisualMix(ground, afc, l.alpha != null ? l.alpha : 0.24);
        return e('path', { key: i, d: mockyVisualPath(l.points) + ' Z', fill: afill, stroke: l.nostroke ? 'none' : mockyVisualMix(ground, afc, 0.55), strokeWidth: 1, strokeLinejoin: 'round' });
      }
      var st = straightOf(l);
      if (l.dash) return e('path', { key: i, d: mockyVisualPath(l.points), fill: 'none', stroke: mockyVisualMark(muted, ground, ink, 3), strokeWidth: Math.max(1.5, sw), strokeDasharray: (u * 0.7).toFixed(1) + ' ' + (u * 0.5).toFixed(1), 'data-mocky-visual-reference': '' });
      if (st && !l.arrow) return null;
      if (st) {
        // The tip alone: a hair of path whose only visible part is its marker.
        var b = st.b, dx = Math.sign(st.b[0] - st.a[0]) * 0.01, dy = Math.sign(st.b[1] - st.a[1]) * 0.01;
        return e('path', { key: i, d: 'M' + (b[0] - dx).toFixed(2) + ' ' + (b[1] - dy).toFixed(2) + ' L' + b[0].toFixed(2) + ' ' + b[1].toFixed(2), fill: 'none', stroke: col, strokeWidth: sw, markerEnd: 'url(#' + marker + ')' });
      }
      return e('path', { key: i, d: mockyVisualPath(l.points), fill: 'none', stroke: col, strokeWidth: sw, strokeLinecap: 'round', strokeLinejoin: 'round', markerEnd: l.arrow ? 'url(#' + marker + ')' : undefined });
      })();
      if (!drew || !tl) return drew;
      var at = tl.links[lay.links.indexOf(l)];
      // A plain curve draws itself along its length (and its tip fades in with
      // it); a road, a trail, a filled area or a lone tip fades in, because their dashes
      // and their fill are not a length to draw.
      if (drew.type === 'path' && !l.fill && !l.dash && !l.trail && !l.dotted && !straightOf(l)) return React.cloneElement(drew, { pathLength: 1, strokeDasharray: '1 1', style: anim('mocky-vz-draw', MOCKY_VZ_LINK_MS, at) });
      return straightOf(l) ? withStyle(drew, anim('mocky-vz-fade', 240, at + MOCKY_VZ_LINK_MS * 0.8)) : withStyle(drew, anim('mocky-vz-fade', MOCKY_VZ_LINK_MS, at));
    })));
  var lateLabels = [];
  lay.links.forEach(function (l, i) {
    if (!l.label || !l.points || l.points.length < 2) return;
    var mid = l.labelAt || l.points[Math.floor(l.points.length / 2)];
    var fs = Math.max(11, u * 1.05);
    var lst = { position: 'absolute', left: mid[0], top: mid[1], transform: 'translate(-50%, -50%)', fontSize: fs, lineHeight: 1.2, padding: '1px ' + (fs * 0.4) + 'px', background: ground, color: muted, whiteSpace: 'nowrap', borderRadius: fs };
    // A chip on the line: a refusal in the accent, the rest in the ink.
    var neg = /^(non|no|nope|nein|jamais|never)\\b/i.test(l.label.trim());
    Object.assign(lst, { background: paperHi, padding: (fs * 0.15).toFixed(1) + 'px ' + (fs * 0.75).toFixed(1) + 'px', border: '1px solid ' + mockyVisualMix(ground, neg ? accent : ink, 0.55), color: neg ? accent : mockyVisualMark(mockyVisualMix(tone(2), '#000000', 0.35), paperHi, ink, 4.5), fontWeight: 700 });
    if (tl) Object.assign(lst, anim('mocky-vz-fade', MOCKY_VZ_NODE_MS, tl.links[i] + MOCKY_VZ_LINK_MS * 0.5));
    // A chip is laid over the boxes it touches, after them.
    lateLabels.push(e('div', { key: 'll' + i, style: lst }, l.label));
  });

  var nodesAt = children.length;
  lay.nodes.forEach(function (nd, i) {
    var first = children.length;
    drawNode(nd, i);
    if (!tl) return;
    // Every element the node drew moves as one: a 3D box's faces, a pin's head.
    // A bar grows out of its baseline; the rest rises into place.
    var bar = nd.kind === 'bar';
    var how = bar
      ? anim('mocky-vz-grow', MOCKY_VZ_NODE_MS, tl.nodes[i], nd.col ? { transformOrigin: '50% 100%', '--mocky-vz-sy': 0 } : { transformOrigin: '0 50%', '--mocky-vz-sx': 0 })
      : anim('mocky-vz-in', MOCKY_VZ_NODE_MS, tl.nodes[i], rise);
    for (var j = first; j < children.length; j++) children[j] = withStyle(children[j], how);
  });
  /*
   * A family's own drawings — the train's cars, the creature's stages, a plant
   * in its pot, a medallion — or the model's drawing for that item when it
   * gave one with enough detail. Flat shapes of the item's ink, its shade and
   * its light, and lines of paper for the detail, as an engraver would.
   */
  function drawMotif(nd, key, c) {
    var w = nd.w, h = nd.h, sh = mockyVisualMix(c, '#000000', 0.28), lt = mockyVisualMix(c, '#ffffff', 0.32), pl = paperHi;
    var metal = mockyVisualMix(ink, ground, 0.18), kids = [];
    var P = function (d, fill, extra) { kids.push(e('path', Object.assign({ key: 'k' + kids.length, d: d, fill: fill }, extra || {}))); };
    var C = function (x, y, r, fill, extra) { kids.push(e('circle', Object.assign({ key: 'k' + kids.length, cx: x, cy: y, r: r, fill: fill }, extra || {}))); };
    var R = function (x, y, ww, hh, fill, extra) { kids.push(e('rect', Object.assign({ key: 'k' + kids.length, x: x, y: y, width: ww, height: hh, fill: fill }, extra || {}))); };
    var L = function (d, col, sw) { kids.push(e('path', { key: 'k' + kids.length, d: d, fill: 'none', stroke: col, strokeWidth: sw, strokeLinecap: 'round', strokeLinejoin: 'round' })); };
    var art = motifArt[nd.item];
    if (art) {
      children.push(e('svg', { key: key, 'aria-hidden': 'true', 'data-mocky-visual-motif': 'drawn', width: w, height: h, viewBox: '0 0 100 100', preserveAspectRatio: nd.motif === 'plant' ? 'xMidYMax meet' : 'xMidYMid meet', style: { position: 'absolute', left: nd.x, top: nd.y, overflow: 'visible', color: c }, dangerouslySetInnerHTML: { __html: art } }));
      return;
    }
    // A pair of wheels under a car: a rim, six spokes, a hub.
    var wheel = function (x, y, r) {
      C(x, y, r, metal); C(x, y, r * 0.72, pl, { fillOpacity: 0.25 });
      var sp = '';
      for (var a = 0; a < 6; a++) { var an = a * Math.PI / 3; sp += 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'l' + (Math.cos(an) * r * 0.72).toFixed(1) + ' ' + (Math.sin(an) * r * 0.72).toFixed(1); }
      L(sp, pl, Math.max(1, r * 0.12)); C(x, y, r * 0.22, pl);
    };
    var bogies = function (x0, x1, yb) { var r = h * 0.11; R(x0, yb - r * 1.6, x1 - x0, r * 0.7, metal, { rx: r * 0.3 }); [x0 + r * 1.3, x0 + r * 3.7, x1 - r * 3.7, x1 - r * 1.3].forEach(function (x) { wheel(x, yb - r, r); }); };
    var coupler = function () { R(w - w * 0.03, h * 0.66, w * 0.06, h * 0.05, metal); };
    var m = nd.motif;
    if (m === 'loco') {
      var D = deep;
      R(w * 0.02, h * 0.68, w * 0.94, h * 0.09, metal, { rx: h * 0.03 });
      P('M' + w * 0.02 + ' ' + h * 0.77 + 'L' + w * -0.04 + ' ' + h * 0.95 + 'H' + w * 0.12 + 'L' + w * 0.12 + ' ' + h * 0.77 + 'Z', metal);
      R(w * 0.12, h * 0.36, w * 0.5, h * 0.33, D, { rx: h * 0.15 });
      R(w * 0.12, h * 0.36, w * 0.5, h * 0.08, mockyVisualMix(D, '#ffffff', 0.2), { rx: h * 0.04 });
      L('M' + w * 0.24 + ' ' + h * 0.37 + 'v' + h * 0.3 + 'M' + w * 0.4 + ' ' + h * 0.37 + 'v' + h * 0.3 + 'M' + w * 0.54 + ' ' + h * 0.37 + 'v' + h * 0.3, pl, 1.2);
      R(w * 0.06, h * 0.4, w * 0.08, h * 0.28, mockyVisualMix(D, '#000000', 0.3), { rx: h * 0.03 });
      P('M' + w * 0.17 + ' ' + h * 0.36 + 'L' + w * 0.16 + ' ' + h * 0.14 + 'H' + w * 0.28 + 'L' + w * 0.26 + ' ' + h * 0.36 + 'Z', D);
      R(w * 0.14, h * 0.1, w * 0.16, h * 0.06, D, { rx: h * 0.02 });
      P('M' + w * 0.36 + ' ' + h * 0.37 + 'a' + w * 0.06 + ' ' + h * 0.1 + ' 0 0 1 ' + w * 0.12 + ' 0Z', c);
      P('M' + w * 0.58 + ' ' + h * 0.69 + 'V' + h * 0.18 + 'H' + w * 0.95 + 'V' + h * 0.69 + 'Z', D);
      R(w * 0.55, h * 0.12, w * 0.43, h * 0.07, c, { rx: h * 0.03 });
      R(w * 0.65, h * 0.26, w * 0.12, h * 0.16, pl, { rx: h * 0.02 }); R(w * 0.81, h * 0.26, w * 0.1, h * 0.16, pl, { rx: h * 0.02 });
      R(w * 0.58, h * 0.52, w * 0.37, h * 0.04, c);
      wheel(w * 0.18, h * 0.86, h * 0.09); wheel(w * 0.4, h * 0.8, h * 0.15); wheel(w * 0.72, h * 0.8, h * 0.15);
      L('M' + w * 0.4 + ' ' + h * 0.8 + 'H' + w * 0.72, pl, Math.max(1.5, h * 0.03));
      coupler();
    } else if (m === 'tank') {
      R(w * 0.04, h * 0.66, w * 0.92, h * 0.07, metal);
      R(w * 0.06, h * 0.3, w * 0.88, h * 0.36, c, { rx: h * 0.18 });
      R(w * 0.06, h * 0.3, w * 0.88, h * 0.09, lt, { rx: h * 0.05 });
      R(w * 0.06, h * 0.56, w * 0.88, h * 0.1, sh, { rx: h * 0.05 });
      L('M' + w * 0.24 + ' ' + h * 0.31 + 'v' + h * 0.34 + 'M' + w * 0.76 + ' ' + h * 0.31 + 'v' + h * 0.34, pl, 1.3);
      R(w * 0.44, h * 0.2, w * 0.12, h * 0.1, sh, { rx: h * 0.02 });
      L('M' + w * 0.6 + ' ' + h * 0.3 + 'v' + h * 0.36 + 'M' + w * 0.68 + ' ' + h * 0.3 + 'v' + h * 0.36 + 'M' + w * 0.6 + ' ' + h * 0.4 + 'h' + w * 0.08 + 'M' + w * 0.6 + ' ' + h * 0.5 + 'h' + w * 0.08 + 'M' + w * 0.6 + ' ' + h * 0.6 + 'h' + w * 0.08, pl, 1.2);
      bogies(w * 0.06, w * 0.94, h);
      coupler();
    } else if (m === 'box') {
      R(w * 0.04, h * 0.7, w * 0.92, h * 0.06, metal);
      R(w * 0.05, h * 0.22, w * 0.9, h * 0.48, c, { rx: h * 0.03 });
      R(w * 0.03, h * 0.18, w * 0.94, h * 0.06, sh, { rx: h * 0.02 });
      var sl2 = '';
      for (var k = 1; k < 9; k++) sl2 += 'M' + (w * 0.05 + w * 0.9 * k / 9).toFixed(1) + ' ' + h * 0.26 + 'v' + h * 0.4;
      L(sl2, pl, 1.1);
      R(w * 0.05, h * 0.62, w * 0.9, h * 0.08, sh);
      bogies(w * 0.06, w * 0.94, h);
      coupler();
    } else if (m === 'coach') {
      R(w * 0.04, h * 0.7, w * 0.92, h * 0.06, metal);
      R(w * 0.05, h * 0.24, w * 0.9, h * 0.46, c, { rx: h * 0.04 });
      P('M' + w * 0.03 + ' ' + h * 0.26 + 'Q' + w * 0.5 + ' ' + h * 0.06 + ' ' + w * 0.97 + ' ' + h * 0.26 + 'Z', sh);
      for (var k2 = 0; k2 < 5; k2++) R(w * 0.1 + k2 * w * 0.165, h * 0.33, w * 0.11, h * 0.15, pl, { rx: h * 0.02, stroke: sh, strokeWidth: 1 });
      L('M' + w * 0.05 + ' ' + h * 0.55 + 'H' + w * 0.95 + 'M' + w * 0.05 + ' ' + h * 0.6 + 'H' + w * 0.95, lt, 1.2);
      bogies(w * 0.06, w * 0.94, h);
      coupler();
    } else if (m === 'hopper') {
      R(w * 0.04, h * 0.7, w * 0.92, h * 0.06, metal);
      P('M' + w * 0.12 + ' ' + h * 0.3 + 'Q' + w * 0.5 + ' ' + h * 0.04 + ' ' + w * 0.88 + ' ' + h * 0.3 + 'Z', nat('#b9a483'));
      P('M' + w * 0.05 + ' ' + h * 0.28 + 'H' + w * 0.95 + 'L' + w * 0.88 + ' ' + h * 0.7 + 'H' + w * 0.12 + 'Z', c);
      R(w * 0.04, h * 0.26, w * 0.92, h * 0.06, sh, { rx: h * 0.02 });
      var rb = '';
      for (var k3 = 1; k3 < 6; k3++) rb += 'M' + (w * 0.08 + w * 0.84 * k3 / 6).toFixed(1) + ' ' + h * 0.32 + 'v' + h * 0.36;
      L(rb, sh, Math.max(1.5, w * 0.012));
      L('M' + w * 0.1 + ' ' + h * 0.45 + 'H' + w * 0.9, lt, 1.2);
      bogies(w * 0.06, w * 0.94, h);
      coupler();
    }
    // The creature, in a 100 × 120 box whose middle is the branch.
    var V = function (d, fill, extra) { P(d, fill, extra); };
    var wingC = mockyVisualMix(tone(nd.item + 2), '#1a1530', 0.25), wingL = mockyVisualMix(wingC, '#ffffff', 0.25);
    var thread = function (y1) { L('M50 60V' + y1, mockyVisualMix(ink, ground, 0.5), 0.8); };
    var cocoon = function (x, yTop, ww, hh, veins) {
      V('M' + x + ' ' + yTop + 'C' + (x + ww * 0.55) + ' ' + (yTop + hh * 0.15) + ' ' + (x + ww * 0.62) + ' ' + (yTop + hh * 0.62) + ' ' + x + ' ' + (yTop + hh) + 'C' + (x - ww * 0.62) + ' ' + (yTop + hh * 0.62) + ' ' + (x - ww * 0.55) + ' ' + (yTop + hh * 0.15) + ' ' + x + ' ' + yTop + 'Z', c);
      V('M' + x + ' ' + yTop + 'C' + (x - ww * 0.55) + ' ' + (yTop + hh * 0.15) + ' ' + (x - ww * 0.62) + ' ' + (yTop + hh * 0.62) + ' ' + x + ' ' + (yTop + hh) + 'C' + (x - ww * 0.2) + ' ' + (yTop + hh * 0.6) + ' ' + (x - ww * 0.22) + ' ' + (yTop + hh * 0.2) + ' ' + x + ' ' + yTop + 'Z', lt);
      for (var v = 0; v < veins; v++) { var vy = yTop + hh * (0.2 + 0.6 * v / Math.max(1, veins - 1)); L('M' + (x - ww * 0.42) + ' ' + vy + 'Q' + x + ' ' + (vy + hh * 0.08) + ' ' + (x + ww * 0.42) + ' ' + (vy - hh * 0.04), pl, 1); }
      L('M' + x + ' ' + (yTop + 3) + 'C' + (x + ww * 0.1) + ' ' + (yTop + hh * 0.4) + ' ' + (x - ww * 0.1) + ' ' + (yTop + hh * 0.7) + ' ' + x + ' ' + (yTop + hh - 2), pl, 1);
    };
    /*
     * A pair of wings on one side, drawn for a body at (50, 34): the forewing
     * swept up to a rounded apex, the hindwing a lobe under it, each a dark
     * margin around a lighter field, veins of paper fanning from the body,
     * a row of paper spots along the edge and an eye on the hindwing. The
     * other side is the same group mirrored; a wing on its own (a butterfly
     * still half in its chrysalis) is the same group, smaller.
     */
    var wingSet = function (tx, ty, s2, flip, rot) {
      var g = [], k2 = 0, add = function (tag, a) { g.push(e(tag, Object.assign({ key: 'w' + (k2++) }, a))); };
      var vein = mockyVisualMix(pl, wingC, 0.15), eye = mockyVisualMix(accent, wingC, 0.15);
      add('path', { d: 'M52 37C60 41 74 43 80 52C84 59 80 70 69 71C62 71 59 65 57 60C55 54 53 46 52 40Z', fill: wingC });
      add('path', { d: 'M54 41C62 43 71 46 75 52C78 58 75 65 68 65C63 65 61 60 59 56C57 51 55 46 54 42Z', fill: wingL });
      add('path', { d: 'M51 31C57 17 70 4 85 3C94 3 96 12 93 20C90 29 82 36 72 38C64 40 57 39 52 37Z', fill: wingC });
      add('path', { d: 'M53 32C59 21 70 10 82 9C88 9 90 14 88 19C85 26 78 31 70 33C63 34 57 34 54 34Z', fill: wingL });
      add('path', { d: 'M53 33L81 9M53 34L88 17M53 35L84 28M53 36L71 35M54 40L74 50M54 42L70 63M54 41L78 59', fill: 'none', stroke: vein, strokeWidth: 0.9, strokeLinecap: 'round' });
      [[86, 7], [91, 13], [90, 20], [85, 28], [78, 34], [80, 56], [77, 64], [70, 68]].forEach(function (q) { add('circle', { cx: q[0], cy: q[1], r: 1.3, fill: pl }); });
      add('circle', { cx: 69, cy: 56, r: 3.6, fill: eye });
      add('circle', { cx: 69, cy: 56, r: 1.5, fill: pl });
      kids.push(e('g', { key: 'ws' + kids.length, transform: 'translate(' + tx + ' ' + ty + ') rotate(' + (rot || 0) + ') scale(' + (flip ? -s2 : s2) + ' ' + s2 + ') translate(-50 -34)' }, g));
    };
    var body = function () {
      kids.push(e('ellipse', { key: 'bd1', cx: 50, cy: 48, rx: 2.3, ry: 10, fill: ink }));
      L('M48.2 44h3.6M48 48h4M48.2 52h3.6', mockyVisualMix(ink, pl, 0.35), 0.7);
      kids.push(e('ellipse', { key: 'bd2', cx: 50, cy: 34, rx: 2.8, ry: 6.5, fill: ink }));
      C(50, 26, 2.6, ink);
      L('M49 24Q45 15 40 11M51 24Q55 15 60 11', ink, 1);
      C(40, 11, 1.3, ink); C(60, 11, 1.3, ink);
    };
    /*
     * The objects of the illustrated families, drawn in shares of their box:
     * the item's ink, its shade and its light, lines of paper for the detail,
     * metal and wood in the map's natural tints. A face that carries words is
     * painted in exactly the tint the words were measured on (\`face\`).
     */
    /*
     * A landscape a family is drawn in (a garden, a bridge over its river, a
     * track) FADES into the page at its edges instead of stopping on a
     * rectangle: a hard-edged picture is a frame (VISUAL_FRAMELESS).
     */
    var fadeEdges = function (at0, fx, fy) {
      var body = kids.splice(at0), fid = id + '-' + key + '-fade';
      var grad = function (gid, horiz, f) {
        return e('linearGradient', { id: gid, x1: 0, y1: 0, x2: horiz ? 1 : 0, y2: horiz ? 0 : 1 },
          e('stop', { offset: 0, stopColor: '#ffffff', stopOpacity: 0 }), e('stop', { offset: f, stopColor: '#ffffff', stopOpacity: 1 }),
          e('stop', { offset: 1 - f, stopColor: '#ffffff', stopOpacity: 1 }), e('stop', { offset: 1, stopColor: '#ffffff', stopOpacity: 0 }));
      };
      kids.push(e('defs', { key: 'fdefs' }, grad(fid + 'gx', true, fx), grad(fid + 'gy', false, fy),
        e('mask', { id: fid + 'x', maskUnits: 'userSpaceOnUse', x: -w, y: -h, width: w * 3, height: h * 3 }, e('rect', { x: 0, y: -h, width: w, height: h * 3, fill: 'url(#' + fid + 'gx)' })),
        e('mask', { id: fid + 'y', maskUnits: 'userSpaceOnUse', x: -w, y: -h, width: w * 3, height: h * 3 }, e('rect', { x: -w, y: 0, width: w * 3, height: h, fill: 'url(#' + fid + 'gy)' }))));
      kids.push(e('g', { key: 'fbody', mask: 'url(#' + fid + 'x)' }, e('g', { mask: 'url(#' + fid + 'y)' }, body)));
    };
    /*
     * The model's drawing of ONE item's object inside a family drawn as one
     * scene (G6: it may adapt the objects, never the scene) — the piece on a
     * production line. True when there was one and it was laid in the box.
     */
    var itemArt = function (i, x, y, ww, hh) {
      var art = motifArt[i];
      if (!art) return false;
      kids.push(e('svg', { key: 'ia' + i, 'data-mocky-visual-motif': 'drawn', x: x, y: y, width: ww, height: hh, viewBox: '0 0 100 100', preserveAspectRatio: 'xMidYMax meet', overflow: 'visible', dangerouslySetInnerHTML: { __html: art } }));
      return true;
    };
    function drawObject() {
      var face = mockyVisualMix(ground, c, 0.42), edge = mockyVisualMix(ground, ink, 0.3), shadowC = mockyVisualMix(ground, ink, 0.12);
      var gold = nat('#e0b44c'), goldSh = mockyVisualMix(gold, '#000000', 0.25), goldLt = mockyVisualMix(gold, '#ffffff', 0.4);
      var wood = nat('#c9a57a'), woodSh = nat('#a9845a'), woodLt = nat('#ddc29e');
      var F = function (v) { return v.toFixed(1); };
      var pt = function (q) { return F(w * q[0]) + ' ' + F(h * q[1]); };
      var pg = function (arr, fill, extra) { P('M' + arr.map(pt).join('L') + 'Z', fill, extra); };
      var rr = function (x0, y0, x1, y1, fill, extra) { R(w * x0, h * y0, w * (x1 - x0), h * (y1 - y0), fill, extra); };
      var el = function (cx, cy, rx, ry, fill, extra) { kids.push(e('ellipse', Object.assign({ key: 'k' + kids.length, cx: w * cx, cy: h * cy, rx: w * rx, ry: h * ry, fill: fill }, extra || {}))); };
      var ln = function (arr, col, sw) { L('M' + arr.map(pt).join('L'), col, sw); };
      var grp = function (draw, transform) { var at = kids.length; draw(); var part = kids.splice(at); kids.push(e('g', { key: 'g' + kids.length, transform: transform }, part)); };
      var shadow = function () { el(0.5, 0.995, 0.44, 0.025, shadowC); };
      var o1 = { stroke: edge, strokeWidth: 1 };
      var k = nd.k;
      /*
       * The families added on 2026-12-02, two per theme: every object drawn in
       * shares of its box, like the ones below.
       */
      var stroke = function (d, col, sw, op) { kids.push(e('path', { key: 'k' + kids.length, d: d, fill: 'none', stroke: col, strokeWidth: sw, strokeLinecap: 'round', strokeLinejoin: 'round', strokeOpacity: op == null ? 1 : op })); };
      var inBox = function (draw, x0, y0, x1, y1, rot) {
        // A drawing written in a 100 × 100 box, laid uniformly in a share of this one.
        var s = Math.min(w * (x1 - x0), h * (y1 - y0)) / 100, ox = w * (x0 + x1) / 2 - 50 * s, oy = h * (y0 + y1) / 2 - 50 * s;
        grp(draw, 'translate(' + F(ox) + ' ' + F(oy) + ') scale(' + s.toFixed(4) + ')' + (rot ? ' rotate(' + rot + ' 50 50)' : ''));
      };
      if (m === 'thermometer') {
        var tg = mockyVisualMix(pl, '#ffffff', 0.5), tgE = mockyVisualMix(ground, ink, 0.32), nm = nd.marks || 3, br = Math.min(w * 0.3, h * 0.1), bcy = h * 0.88, seg = 0.71 / nm;
        el(0.5, 0.995, 0.32, 0.008, shadowC);
        rr(0.3, 0.015, 0.7, 0.86, tg, { rx: w * 0.2, stroke: tgE, strokeWidth: 1.2 });
        C(w * 0.5, bcy, br, tg, { stroke: tgE, strokeWidth: 1.2 });
        rr(0.31, 0.8, 0.69, 0.88, tg);
        C(w * 0.5, bcy, br * 0.76, tone(0));
        C(w * 0.5 + br * 0.12, bcy + br * 0.14, br * 0.6, mockyVisualMix(tone(0), '#000000', 0.15));
        C(w * 0.5, bcy, br * 0.6, tone(0));
        rr(0.42, 0.76, 0.58, 0.86, tone(0));
        for (var tq = 0; tq < nm; tq++) { var ty1 = 0.76 - seg * tq; rr(0.42, ty1 - seg, 0.58, ty1 + 0.003, tone(tq), tq === nm - 1 ? { rx: w * 0.08 } : {}); rr(0.53, ty1 - seg, 0.58, ty1, mockyVisualMix(tone(tq), '#000000', 0.18)); }
        rr(0.35, 0.05, 0.38, 0.72, '#ffffff', { fillOpacity: 0.7, rx: w * 0.015 });
        C(w * 0.42, bcy - br * 0.38, br * 0.2, '#ffffff', { fillOpacity: 0.55 });
        var minor = '';
        for (var gq = 0; gq <= nm * 4; gq++) { if (gq % 4 === 2) continue; var gy = 0.76 - seg * gq / 4; minor += 'M' + F(w * 0.7) + ' ' + F(h * gy) + 'h' + F(w * (gq % 4 === 0 ? 0.1 : 0.06)); }
        L(minor, tgE, 1);
        for (var tm = 0; tm < nm; tm++) { var my2 = 0.76 - seg * (tm + 0.5); ln([[0.7, my2], [0.86, my2]], tone(tm), Math.max(2, h * 0.006)); C(w * 0.86, h * my2, Math.max(2.5, w * 0.04), tone(tm)); C(w * 0.86, h * my2, Math.max(1, w * 0.016), pl); }
        rr(0.36, 0, 0.64, 0.03, metal, { rx: w * 0.05 });
        return true;
      }
      if (m === 'bottle') {
        shadow();
        var amber = mockyVisualMix(nat('#b8742a'), c, 0.15), amberSh = mockyVisualMix(amber, '#000000', 0.25), plastic = mockyVisualMix(pl, '#ffffff', 0.4), plSh = mockyVisualMix(plastic, ink, 0.1);
        var lb = [0.2, 0.8];
        if (k === 0) {
          P('M' + pt([0.16, 0.5]) + 'Q' + pt([0.16, 0.36]) + ' ' + pt([0.36, 0.34]) + 'V' + F(h * 0.26) + 'H' + F(w * 0.64) + 'V' + F(h * 0.34) + 'Q' + pt([0.84, 0.36]) + ' ' + pt([0.84, 0.5]) + 'V' + F(h * 0.94) + 'Q' + pt([0.84, 0.99]) + ' ' + pt([0.76, 0.99]) + 'H' + F(w * 0.24) + 'Q' + pt([0.16, 0.99]) + ' ' + pt([0.16, 0.94]) + 'Z', amber);
          rr(0.7, 0.42, 0.84, 0.97, amberSh, { rx: w * 0.06 });
          rr(0.32, 0.16, 0.68, 0.27, c, { rx: w * 0.03 }); rr(0.32, 0.16, 0.68, 0.19, lt, { rx: w * 0.03 });
          el(0.5, 0.09, 0.13, 0.075, mockyVisualMix(ink, ground, 0.25)); rr(0.38, 0.09, 0.62, 0.17, mockyVisualMix(ink, ground, 0.25));
          el(0.46, 0.07, 0.04, 0.03, '#ffffff', { fillOpacity: 0.3 });
        } else if (k === 1) {
          rr(0.12, 0.22, 0.88, 0.99, plastic, { rx: w * 0.1, stroke: plSh, strokeWidth: 1 });
          rr(0.76, 0.24, 0.88, 0.97, plSh, { rx: w * 0.06 });
          rr(0.08, 0.05, 0.92, 0.24, c, { rx: w * 0.06 });
          var rid = ''; for (var rq = 1; rq < 10; rq++) rid += 'M' + F(w * (0.08 + 0.84 * rq / 10)) + ' ' + F(h * 0.08) + 'V' + F(h * 0.22);
          L(rid, sh, 1);
          rr(0.08, 0.05, 0.92, 0.09, lt, { rx: w * 0.04 });
          lb = [0.18, 0.82];
        } else if (k === 2) {
          P('M' + pt([0.18, 0.5]) + 'Q' + pt([0.18, 0.38]) + ' ' + pt([0.4, 0.33]) + 'V' + F(h * 0.22) + 'H' + F(w * 0.6) + 'V' + F(h * 0.33) + 'Q' + pt([0.82, 0.38]) + ' ' + pt([0.82, 0.5]) + 'V' + F(h * 0.95) + 'Q' + pt([0.82, 0.99]) + ' ' + pt([0.76, 0.99]) + 'H' + F(w * 0.24) + 'Q' + pt([0.18, 0.99]) + ' ' + pt([0.18, 0.95]) + 'Z', amber);
          rr(0.68, 0.44, 0.82, 0.97, amberSh, { rx: w * 0.06 });
          rr(0.36, 0.15, 0.64, 0.24, plastic, { rx: w * 0.02, stroke: plSh, strokeWidth: 1 });
          pg([[0.3, 0.02], [0.7, 0.02], [0.66, 0.15], [0.34, 0.15]], mockyVisualMix(c, '#ffffff', 0.55), { fillOpacity: 0.9 });
          ln([[0.36, 0.06], [0.64, 0.06]], c, 1); ln([[0.37, 0.1], [0.63, 0.1]], c, 1);
          lb = [0.22, 0.78];
        } else {
          var sp = mockyVisualMix(c, '#ffffff', 0.55);
          rr(0.22, 0.34, 0.78, 0.99, sp, { rx: w * 0.12 });
          rr(0.64, 0.38, 0.78, 0.97, mockyVisualMix(sp, '#000000', 0.12), { rx: w * 0.08 });
          rr(0.34, 0.27, 0.66, 0.35, plastic, { stroke: plSh, strokeWidth: 1 });
          rr(0.36, 0.12, 0.64, 0.28, plastic, { rx: w * 0.04, stroke: plSh, strokeWidth: 1 });
          rr(0.62, 0.15, 0.84, 0.2, plastic, { rx: w * 0.02, stroke: plSh, strokeWidth: 1 });
          rr(0.4, 0.06, 0.6, 0.13, c, { rx: w * 0.03 });
          [[0.9, 0.12], [0.94, 0.17], [0.92, 0.23]].forEach(function (q) { C(w * q[0], h * q[1], Math.max(1, w * 0.018), c, { fillOpacity: 0.5 }); });
          lb = [0.26, 0.74];
        }
        rr(lb[0], 0.56, lb[1], 0.86, pl, { rx: w * 0.02 });
        rr(lb[0], 0.56, lb[1], 0.6, c);
        ln([[lb[0] + 0.05, 0.835], [lb[1] - 0.05, 0.835]], mockyVisualMix(pl, ink, 0.25), 1);
        rr(k === 1 ? 0.2 : 0.24, 0.42, k === 1 ? 0.24 : 0.28, 0.94, '#ffffff', { fillOpacity: 0.35, rx: w * 0.02 });
        return true;
      }
      if (m === 'blackboard') {
        var board = mockyVisualMix(nat('#2f4b40'), ink, 0.08), chalk = '#f1f1e8', cols = nd.cols || 3, fw = Math.min(w, h) * 0.035;
        el(0.5, 0.97, 0.48, 0.02, shadowC);
        R(0, 0, w, h * 0.88, wood, { rx: fw * 0.5 }); R(0, h * 0.86, w, h * 0.02, woodSh);
        R(fw, fw, w - fw * 2, h * 0.88 - fw * 2, board);
        R(fw, fw, w - fw * 2, fw * 0.5, mockyVisualMix(board, '#000000', 0.2));
        [[0.18, 0.6, 0.16, 0.12], [0.7, 0.3, 0.2, 0.14], [0.45, 0.75, 0.22, 0.1]].forEach(function (q) { el(q[0], q[1], q[2], q[3], chalk, { fillOpacity: 0.05 }); });
        var slot = w / cols, rr0 = Math.min(slot * 0.24, h * 0.17) * 0.86;
        for (var bc = 0; bc < cols; bc++) {
          var cxb = slot * (bc + 0.5), cyb = h * 0.31, tcol = mockyVisualMix(tone(bc), chalk, 0.35);
          stroke('M' + F(cxb + rr0) + ' ' + F(cyb) + 'A' + F(rr0) + ' ' + F(rr0 * 0.96) + ' 0 1 1 ' + F(cxb + rr0 * 0.9) + ' ' + F(cyb - rr0 * 0.45), tcol, Math.max(1.5, rr0 * 0.09), 0.9);
          stroke('M' + F(cxb + rr0 * 1.05) + ' ' + F(cyb + rr0 * 0.1) + 'A' + F(rr0 * 1.04) + ' ' + F(rr0) + ' 0 0 1 ' + F(cxb - rr0 * 0.6) + ' ' + F(cyb + rr0 * 0.86), tcol, Math.max(1, rr0 * 0.04), 0.5);
          var sy = cyb + rr0 * 1.55, sw2 = slot * 0.54, sx = cxb - sw2 / 2;
          [1, 0.78, 0.9].forEach(function (f, j) {
            var yy = sy + j * h * 0.07, ww3 = sw2 * f, d = 'M' + F(sx) + ' ' + F(yy);
            for (var sq = 1; sq <= 8; sq++) d += 'L' + F(sx + ww3 * sq / 8) + ' ' + F(yy + ((sq % 2) ? -1 : 1) * h * 0.008 * (1 + (sq % 3) * 0.4));
            stroke(d, chalk, Math.max(1, h * 0.007), 0.7);
          });
          stroke('M' + F(sx) + ' ' + F(sy + h * 0.21) + 'q' + F(sw2 * 0.5) + ' ' + F(h * 0.014) + ' ' + F(sw2 * 0.62) + ' 0', tcol, Math.max(1.5, h * 0.01), 0.85);
          if (bc < cols - 1) {
            var dx = slot * (bc + 1);
            stroke('M' + F(dx) + ' ' + F(h * 0.1) + 'V' + F(h * 0.8), chalk, 1, 0.3);
            stroke('M' + F(dx - slot * 0.06) + ' ' + F(cyb) + 'h' + F(slot * 0.12) + 'm' + F(-slot * 0.04) + ' ' + F(-h * 0.025) + 'l' + F(slot * 0.04) + ' ' + F(h * 0.025) + 'l' + F(-slot * 0.04) + ' ' + F(h * 0.025), chalk, Math.max(1.2, h * 0.008), 0.8);
          }
        }
        R(fw * 0.4, h * 0.86, w - fw * 0.8, h * 0.05, woodLt, { rx: h * 0.01 }); R(fw * 0.4, h * 0.895, w - fw * 0.8, h * 0.015, woodSh);
        R(w * 0.08, h * 0.835, w * 0.07, h * 0.03, chalk, { rx: h * 0.01 }); R(w * 0.17, h * 0.84, w * 0.05, h * 0.025, nat('#f4c7c3'), { rx: h * 0.01 }); R(w * 0.235, h * 0.84, w * 0.04, h * 0.025, nat('#bfe0f0'), { rx: h * 0.01 });
        R(w * 0.78, h * 0.805, w * 0.12, h * 0.055, nat('#7a5c3e'), { rx: h * 0.01 }); R(w * 0.78, h * 0.845, w * 0.12, h * 0.02, mockyVisualMix(chalk, board, 0.3));
        return true;
      }
      if (m === 'notebook') {
        shadow();
        grp(function () {
          rr(0.12, 0.05, 0.97, 0.985, mockyVisualMix(pl, ink, 0.12), { rx: w * 0.04 });
          rr(0.12, 0.04, 0.95, 0.97, pl, { rx: w * 0.04 });
          var pg2 = ''; for (var pp = 1; pp < 4; pp++) pg2 += 'M' + F(w * (0.95 + pp * 0.006)) + ' ' + F(h * 0.06) + 'V' + F(h * 0.96);
          L(pg2, mockyVisualMix(pl, ink, 0.2), 0.6);
          rr(0.1, 0.03, 0.93, 0.96, c, { rx: w * 0.04 });
          rr(0.1, 0.03, 0.93, 0.1, lt, { rx: w * 0.04 });
          rr(0.8, 0.03, 0.85, 0.96, sh);
          rr(0.3, 0.3, 0.86, 0.54, pl, { rx: w * 0.03, stroke: sh, strokeWidth: 1 });
          ln([[0.36, 0.5], [0.8, 0.5]], mockyVisualMix(pl, ink, 0.18), 1);
          for (var sq2 = 0; sq2 < 12; sq2++) { var syy = 0.08 + sq2 * 0.075; el(0.1, syy, 0.05, 0.018, 'none', { stroke: metal, strokeWidth: Math.max(1.2, w * 0.018) }); C(w * 0.14, h * syy, Math.max(1, w * 0.012), mockyVisualMix(c, '#000000', 0.4)); }
          pg([[0.62, 0.96], [0.7, 0.96], [0.7, 1.04], [0.66, 1.0], [0.62, 1.04]], accent);
          if (k === 0) {
            grp(function () {
              rr(0.3, 0.8, 0.92, 0.85, nat('#e8b84a'), { rx: h * 0.005 }); rr(0.3, 0.8, 0.92, 0.815, nat('#f2cf75'));
              rr(0.86, 0.8, 0.92, 0.85, nat('#e9a1a1')); rr(0.84, 0.8, 0.86, 0.85, metal);
              pg([[0.3, 0.8], [0.3, 0.85], [0.22, 0.825]], nat('#e8d2a8')); pg([[0.245, 0.815], [0.245, 0.835], [0.22, 0.825]], ink);
            }, 'rotate(-14 ' + F(w * 0.6) + ' ' + F(h * 0.82) + ')');
          }
        }, 'rotate(' + [-2, 1.5, -1, 2.5, -1.5, 1][(k || 0) % 6] + ' ' + F(w * 0.5) + ' ' + F(h * 0.5) + ')');
        return true;
      }
      if (m === 'bank-card') {
        var cd = (k || 0) % 3 === 1 ? mockyVisualMix(c, ink, 0.35) : c, cdLt = mockyVisualMix(cd, '#ffffff', 0.3), cdSh = mockyVisualMix(cd, '#000000', 0.25);
        el(0.5, 0.99, 0.46, 0.02, shadowC);
        rr(0.03, 0.06, 0.99, 0.98, cdSh, { rx: h * 0.08 });
        rr(0.01, 0.03, 0.97, 0.95, cd, { rx: h * 0.08 });
        P('M' + pt([0.4, 0.03]) + 'L' + pt([0.97, 0.03]) + 'L' + pt([0.97, 0.6]) + 'Q' + pt([0.7, 0.2]) + ' ' + pt([0.4, 0.03]) + 'Z', cdLt, { fillOpacity: 0.55 });
        L('M' + pt([0.01, 0.7]) + 'Q' + pt([0.4, 0.5]) + ' ' + pt([0.97, 0.78]), cdLt, 1);
        rr(0.09, 0.34, 0.25, 0.58, gold, { rx: h * 0.04 });
        L('M' + pt([0.09, 0.42]) + 'H' + F(w * 0.25) + 'M' + pt([0.09, 0.5]) + 'H' + F(w * 0.25) + 'M' + pt([0.17, 0.34]) + 'V' + F(h * 0.42) + 'M' + pt([0.17, 0.5]) + 'V' + F(h * 0.58), goldSh, 1);
        [0.05, 0.085, 0.12].forEach(function (r6) { L('M' + F(w * 0.3) + ' ' + F(h * 0.46 - w * r6 * 0.7) + 'A' + F(w * r6) + ' ' + F(w * r6) + ' 0 0 1 ' + F(w * 0.3) + ' ' + F(h * 0.46 + w * r6 * 0.7), pl, Math.max(1.2, h * 0.018)); });
        for (var gd = 0; gd < 4; gd++) for (var dd = 0; dd < 4; dd++) C(w * (0.1 + gd * 0.19 + dd * 0.035), h * 0.73, Math.max(1, h * 0.022), pl, { fillOpacity: 0.9 });
        rr(0.1, 0.84, 0.42, 0.875, pl, { fillOpacity: 0.7, rx: h * 0.01 });
        rr(0.74, 0.8, 0.9, 0.9, mockyVisualMix(cdLt, '#ffffff', 0.4), { rx: h * 0.02 });
        L('M' + pt([0.75, 0.88]) + 'L' + pt([0.8, 0.81]) + 'M' + pt([0.8, 0.89]) + 'L' + pt([0.86, 0.81]), cdLt, 1);
        C(w * 0.8, h * 0.3, Math.min(w * 0.16, h * 0.26) * 0.68, pl);
        return true;
      }
      if (m === 'receipt') {
        var paper = mockyVisualMix(pl, '#ffffff', 0.5), paperE = mockyVisualMix(ground, ink, 0.2), rows = nd.rows || 3, line2 = mockyVisualMix(paper, ink, 0.3), line3 = mockyVisualMix(paper, ink, 0.6);
        P('M' + F(w * 0.07) + ' ' + F(h * 0.01) + 'H' + F(w * 0.99) + 'V' + F(h * 0.97) + 'L' + F(w * 0.07) + ' ' + F(h * 0.97) + 'Z', shadowC);
        var zzd = ''; for (var zq = 0; zq <= 16; zq++) zzd += 'L' + F(w * (0.96 - 0.92 * zq / 16)) + ' ' + F(h * 0.955 + (zq % 2 ? h * 0.012 : 0));
        P('M' + F(w * 0.04) + ' 0H' + F(w * 0.96) + zzd + 'Z', paper, { stroke: paperE, strokeWidth: 0.8 });
        C(w * 0.5, h * 0.055, Math.min(w, h) * 0.05, accent); C(w * 0.5, h * 0.055, Math.min(w, h) * 0.022, paper);
        ln([[0.3, 0.11], [0.7, 0.11]], line3, Math.max(1.5, h * 0.008)); ln([[0.36, 0.14], [0.64, 0.14]], line2, 1); ln([[0.4, 0.165], [0.6, 0.165]], line2, 1);
        kids.push(e('path', { key: 'rsep', d: 'M' + F(w * 0.1) + ' ' + F(h * 0.195) + 'H' + F(w * 0.9) + 'M' + F(w * 0.1) + ' ' + F(h * 0.835) + 'H' + F(w * 0.9), stroke: line2, strokeWidth: 1, strokeDasharray: '3 2.5' }));
        var rh2 = 0.62 / rows;
        for (var ri = 0; ri < rows; ri++) {
          var ry2 = 0.21 + rh2 * (ri + 0.5);
          C(w * 0.13, h * ry2, Math.max(2, Math.min(w * 0.03, h * rh2 * 0.14)), tone(ri));
          ln([[0.2, ry2], [0.2 + 0.32 + ((ri * 7) % 3) * 0.04, ry2]], line2, Math.max(1.5, h * 0.006));
          for (var dg = 0; dg < 4; dg++) rr(0.68 + dg * 0.055, ry2 - 0.009, 0.72 + dg * 0.055, ry2 + 0.009, line3, { rx: 1 });
        }
        ln([[0.1, 0.87], [0.4, 0.87]], ink, Math.max(2, h * 0.012));
        for (var dg2 = 0; dg2 < 5; dg2++) rr(0.6 + dg2 * 0.06, 0.858, 0.645 + dg2 * 0.06, 0.882, ink, { rx: 1 });
        var bars = ''; for (var bq = 0; bq < 26; bq++) if ((bq * 7) % 3) bars += 'M' + F(w * (0.24 + bq * 0.02)) + ' ' + F(h * 0.9) + 'V' + F(h * 0.94);
        L(bars, line3, Math.max(1, w * 0.008));
        return true;
      }
      if (m === 'turbine') {
        var tw = mockyVisualMix(pl, '#ffffff', 0.5), twE = mockyVisualMix(ground, ink, 0.25), Rb = Math.min(w * 0.5, h * 0.36), hx = w * 0.5, hy2 = Rb * 1.02;
        el(0.5, 0.995, 0.2, 0.012, shadowC);
        P('M' + F(hx - w * 0.025) + ' ' + F(hy2) + 'L' + F(hx - w * 0.055) + ' ' + F(h) + 'H' + F(hx + w * 0.055) + 'L' + F(hx + w * 0.025) + ' ' + F(hy2) + 'Z', tw, { stroke: twE, strokeWidth: 0.8 });
        P('M' + F(hx + w * 0.005) + ' ' + F(hy2) + 'L' + F(hx + w * 0.01) + ' ' + F(h) + 'H' + F(hx + w * 0.055) + 'L' + F(hx + w * 0.025) + ' ' + F(hy2) + 'Z', mockyVisualMix(tw, ink, 0.08));
        R(hx - w * 0.035, h - h * 0.06, w * 0.03, h * 0.05, twE, { rx: 1 });
        R(hx - w * 0.055, h * 0.7, w * 0.11, Math.max(2, h * 0.015), c);
        R(hx - w * 0.07, hy2 - Rb * 0.07, w * 0.2, Rb * 0.14, tw, { rx: Rb * 0.06, stroke: twE, strokeWidth: 0.8 });
        var a0 = ((k || 0) * 37 + 15) * Math.PI / 180;
        for (var bl = 0; bl < 3; bl++) {
          var ang = a0 + bl * 2 * Math.PI / 3, ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca, bw2 = Rb * 0.09;
          var tip = [hx + ca * Rb, hy2 + sa * Rb], mid = [hx + ca * Rb * 0.3, hy2 + sa * Rb * 0.3];
          P('M' + F(hx + nx * bw2 * 0.4) + ' ' + F(hy2 + ny * bw2 * 0.4) + 'L' + F(mid[0] + nx * bw2) + ' ' + F(mid[1] + ny * bw2) + 'L' + F(tip[0]) + ' ' + F(tip[1]) + 'L' + F(mid[0] - nx * bw2 * 0.3) + ' ' + F(mid[1] - ny * bw2 * 0.3) + 'L' + F(hx - nx * bw2 * 0.4) + ' ' + F(hy2 - ny * bw2 * 0.4) + 'Z', tw, { stroke: twE, strokeWidth: 0.8 });
          var t1 = [hx + ca * Rb * 0.82, hy2 + sa * Rb * 0.82];
          P('M' + F(t1[0] + nx * bw2 * 0.35) + ' ' + F(t1[1] + ny * bw2 * 0.35) + 'L' + F(tip[0]) + ' ' + F(tip[1]) + 'L' + F(t1[0] - nx * bw2 * 0.15) + ' ' + F(t1[1] - ny * bw2 * 0.15) + 'Z', c);
        }
        C(hx, hy2, Rb * 0.08, mockyVisualMix(tw, ink, 0.15)); C(hx, hy2, Rb * 0.04, tw);
        return true;
      }
      if (m === 'herb-sheet') {
        var sheet = mockyVisualMix(pl, nat('#f3ead6'), 0.5), sheetE = mockyVisualMix(ground, ink, 0.18), leaf = mockyVisualMix(nat('#7a9a4e'), c, 0.22), leafD = mockyVisualMix(leaf, '#000000', 0.25), leafL = mockyVisualMix(leaf, '#ffffff', 0.3), kk2 = (k || 0) % 6;
        rr(0.06, 0.03, 0.98, 0.995, shadowC);
        rr(0.03, 0.01, 0.95, 0.97, sheet, { stroke: sheetE, strokeWidth: 0.8 });
        inBox(function () {
          var V2 = function (d, f) { kids.push(e('path', { key: 'k' + kids.length, d: d, fill: f })); };
          var W2 = function (d, col, sw) { kids.push(e('path', { key: 'k' + kids.length, d: d, fill: 'none', stroke: col, strokeWidth: sw, strokeLinecap: 'round' })); };
          if (kk2 === 0) {
            V2('M50 96L50 86C44 84 36 86 34 80C30 82 22 80 26 72C18 72 14 64 22 60C14 56 16 46 24 46C18 40 22 30 30 32C28 24 34 16 40 22C40 12 46 6 50 4C54 6 60 12 60 22C66 16 72 24 70 32C78 30 82 40 76 46C84 46 86 56 78 60C86 64 82 72 74 72C78 80 70 82 66 80C64 86 56 84 50 86Z', leaf);
            V2('M50 4C54 6 60 12 60 22C66 16 72 24 70 32C78 30 82 40 76 46C84 46 86 56 78 60C86 64 82 72 74 72C78 80 70 82 66 80C64 86 56 84 50 86Z', leafD);
            W2('M50 94L50 10M50 70L30 60M50 70L70 60M50 54L26 44M50 54L74 44M50 38L34 28M50 38L66 28', leafL, 1.2);
          } else if (kk2 === 1) {
            V2('M50 96L50 80L40 84L42 76L24 78L28 70L10 62L22 56L14 42L30 46L30 34L42 44L40 22L46 26L50 8L54 26L60 22L58 44L70 34L70 46L86 42L78 56L90 62L72 70L76 78L58 76L60 84L50 80Z', mockyVisualMix(leaf, nat('#c0503a'), 0.55));
            W2('M50 90L50 14M50 72L16 62M50 72L84 62M50 66L26 42M50 66L74 42', mockyVisualMix(leafL, nat('#f0b08a'), 0.5), 1.1);
          } else if (kk2 === 2) {
            V2('M50 62C40 64 22 58 12 40C20 30 34 24 46 26L50 34L54 26C66 24 80 30 88 40C78 58 60 64 50 62Z', mockyVisualMix(leaf, nat('#d9b84a'), 0.5));
            W2('M50 96C50 84 50 72 50 62', leafD, 2);
            for (var gv = 0; gv < 11; gv++) { var ga = Math.PI * (1.12 + gv * 0.076); W2('M50 62L' + F(50 + Math.cos(ga) * 34) + ' ' + F(62 + Math.sin(ga) * 32), mockyVisualMix(leafL, nat('#f2dc8a'), 0.4), 0.7); }
          } else if (kk2 === 3) {
            W2('M50 96Q47 50 53 6', leafD, 2);
            for (var fq2 = 0; fq2 < 11; fq2++) {
              var fy = 88 - fq2 * 7.6, ln2 = 30 * (1 - fq2 / 12) + 3, fx = 50 + (fq2 * 0.3);
              V2('M' + F(fx) + ' ' + F(fy) + 'q' + F(-ln2 * 0.45) + ' ' + F(-ln2 * 0.45) + ' ' + F(-ln2) + ' ' + F(-ln2 * 0.22) + 'q' + F(ln2 * 0.55) + ' ' + F(ln2 * 0.25) + ' ' + F(ln2) + ' ' + F(ln2 * 0.22) + 'Z', fq2 % 2 ? leaf : leafD);
              V2('M' + F(fx) + ' ' + F(fy) + 'q' + F(ln2 * 0.45) + ' ' + F(-ln2 * 0.45) + ' ' + F(ln2) + ' ' + F(-ln2 * 0.22) + 'q' + F(-ln2 * 0.55) + ' ' + F(ln2 * 0.25) + ' ' + F(-ln2) + ' ' + F(ln2 * 0.22) + 'Z', fq2 % 2 ? leafD : leaf);
            }
          } else if (kk2 === 4) {
            V2('M50 92L50 84C30 80 20 60 26 40C30 26 42 14 50 8C58 14 70 26 74 40C80 60 70 80 50 84Z', leaf);
            V2('M50 8C58 14 70 26 74 40C80 60 70 80 50 84Z', leafD);
            W2('M50 90L50 12M50 72L32 60M50 72L68 60M50 56L30 44M50 56L70 44M50 40L36 30M50 40L64 30', leafL, 1);
          } else {
            var lav = mockyVisualMix(nat('#9b86c9'), c, 0.2);
            W2('M50 96L50 18M50 96L44 30M50 96L57 26', leafD, 1.6);
            V2('M50 92Q36 80 34 62Q44 74 50 90Z', leaf); V2('M50 92Q64 80 66 64Q56 76 50 90Z', leaf);
            [[50, 18, 30], [44, 30, 22], [57, 26, 24]].forEach(function (q) { for (var bq2 = 0; bq2 < 8; bq2++) { var by2 = q[1] + bq2 * q[2] / 8; kids.push(e('ellipse', { key: 'k' + kids.length, cx: q[0] + (bq2 % 2 ? 1.8 : -1.8), cy: by2, rx: 2.4, ry: 3.2, fill: bq2 % 3 ? lav : mockyVisualMix(lav, '#000000', 0.2) })); } });
          }
        }, 0.1, 0.05, 0.88, 0.76, [-6, 4, -3, 5, -4, 3][kk2]);
        rr(0.18, 0.06, 0.34, 0.1, nat('#f4e3a4'), { fillOpacity: 0.75, transform: 'rotate(-12 ' + F(w * 0.26) + ' ' + F(h * 0.08) + ')' });
        rr(0.4, 0.66, 0.6, 0.7, nat('#f4e3a4'), { fillOpacity: 0.75, transform: 'rotate(8 ' + F(w * 0.5) + ' ' + F(h * 0.68) + ')' });
        ln([[0.1, 0.84], [0.46, 0.84]], mockyVisualMix(sheet, ink, 0.3), 1); ln([[0.1, 0.89], [0.36, 0.89]], mockyVisualMix(sheet, ink, 0.2), 1);
        rr(0.58, 0.78, 0.94, 0.94, pl, { stroke: sheetE, strokeWidth: 0.8 }); rr(0.58, 0.78, 0.61, 0.94, c);
        return true;
      }
      if (m === 'cake-tier') {
        var sponge = mockyVisualMix(pl, c, 0.3), spSh = mockyVisualMix(sponge, '#000000', 0.12), ice = mockyVisualMix(c, '#ffffff', 0.15), iceLt = mockyVisualMix(ice, '#ffffff', 0.35);
        rr(0, 0.16, 1, 1, sponge, { rx: h * 0.06 }); rr(0.84, 0.18, 1, 1, spSh, { rx: h * 0.06 });
        var drip = 'M0 ' + F(h * 0.16);
        for (var dq = 0; dq < 9; dq++) { var dx0 = w * dq / 9, dx1 = w * (dq + 1) / 9, dl = h * (0.42 + ((dq * 5) % 4) * 0.08); drip += 'L' + F(dx0) + ' ' + F(h * 0.34) + 'Q' + F(dx0 + (dx1 - dx0) * 0.02) + ' ' + F(dl) + ' ' + F((dx0 + dx1) / 2) + ' ' + F(dl) + 'Q' + F(dx1 - (dx1 - dx0) * 0.02) + ' ' + F(dl) + ' ' + F(dx1) + ' ' + F(h * 0.34); }
        P(drip + 'L' + F(w) + ' ' + F(h * 0.16) + 'Q' + F(w) + ' 0 ' + F(w * 0.94) + ' 0H' + F(w * 0.06) + 'Q0 0 0 ' + F(h * 0.16) + 'Z', ice);
        rr(0.04, 0.02, 0.6, 0.1, iceLt, { rx: h * 0.04 });
        var pearls = Math.max(6, Math.round(w / (h * 0.16)));
        for (var pq2 = 0; pq2 < pearls; pq2++) C(w * (pq2 + 0.5) / pearls, h * 0.93, Math.min(h * 0.06, w / pearls * 0.35), pl);
        if (nd.crown) {
          rr(0.47, -0.62, 0.53, 0.04, pl, { stroke: mockyVisualMix(ground, ink, 0.2), strokeWidth: 0.8 });
          for (var cs = 0; cs < 4; cs++) rr(0.47, -0.56 + cs * 0.16, 0.53, -0.5 + cs * 0.16, accent);
          P('M' + F(w * 0.5) + ' ' + F(-h * 0.95) + 'Q' + F(w * 0.56) + ' ' + F(-h * 0.76) + ' ' + F(w * 0.5) + ' ' + F(-h * 0.66) + 'Q' + F(w * 0.44) + ' ' + F(-h * 0.76) + ' ' + F(w * 0.5) + ' ' + F(-h * 0.95) + 'Z', nat('#f2b84b'));
          C(w * 0.5, -h * 0.74, Math.min(w * 0.012, h * 0.05), nat('#fbe7a8'));
          C(w * 0.28, h * 0.02, Math.min(w * 0.06, h * 0.18), nat('#c9373a')); C(w * 0.26, -h * 0.02, Math.min(w * 0.02, h * 0.05), '#ffffff', { fillOpacity: 0.6 });
          L('M' + F(w * 0.28) + ' ' + F(-h * 0.14) + 'q' + F(w * 0.02) + ' ' + F(-h * 0.2) + ' ' + F(w * 0.08) + ' ' + F(-h * 0.26), nat('#5c8a3a'), Math.max(1, w * 0.008));
          P('M' + F(w * 0.72) + ' ' + F(h * 0.02) + 'l' + F(w * 0.04) + ' ' + F(-h * 0.14) + 'l' + F(w * 0.04) + ' ' + F(h * 0.14) + 'Z', nat('#d8524b'));
        }
        return true;
      }
      if (m === 'cake-stand') {
        var por = mockyVisualMix(pl, '#ffffff', 0.4), porE = mockyVisualMix(ground, ink, 0.25);
        el(0.5, 0.97, 0.36, 0.05, shadowC);
        rr(0, 0, 1, 0.22, por, { rx: h * 0.1, stroke: porE, strokeWidth: 1 }); rr(0.02, 0.14, 0.98, 0.22, mockyVisualMix(por, ink, 0.08), { rx: h * 0.08 });
        pg([[0.42, 0.22], [0.58, 0.22], [0.55, 0.72], [0.45, 0.72]], por, { stroke: porE, strokeWidth: 0.8 });
        el(0.5, 0.82, 0.22, 0.12, por, { stroke: porE, strokeWidth: 1 });
        return true;
      }
      if (m === 'cup') {
        var cer = mockyVisualMix(pl, '#ffffff', 0.4), cerE = mockyVisualMix(ground, ink, 0.25), coffee = nat('#6b4630'), steam = mockyVisualMix(ground, ink, 0.3);
        var steamAt = function (x0, y0, y1) { [0, 1].forEach(function (s2) { var x = w * (x0 + s2 * 0.1); stroke('M' + F(x) + ' ' + F(h * y0) + 'q' + F(w * 0.05) + ' ' + F(-h * (y0 - y1) * 0.25) + ' 0 ' + F(-h * (y0 - y1) * 0.5) + 't0 ' + F(-h * (y0 - y1) * 0.5), steam, Math.max(1.2, w * 0.015), 0.55); }); };
        var saucer = function () { el(0.5, 0.95, 0.46, 0.045, cer, { stroke: cerE, strokeWidth: 1 }); el(0.5, 0.935, 0.26, 0.022, mockyVisualMix(cer, ink, 0.07)); };
        el(0.5, 0.995, 0.44, 0.012, shadowC);
        if (k === 0) {
          saucer();
          P('M' + pt([0.3, 0.5]) + 'H' + F(w * 0.7) + 'Q' + pt([0.7, 0.92]) + ' ' + pt([0.5, 0.92]) + 'Q' + pt([0.3, 0.92]) + ' ' + pt([0.3, 0.5]) + 'Z', cer, { stroke: cerE, strokeWidth: 1 });
          L('M' + pt([0.7, 0.58]) + 'Q' + pt([0.86, 0.58]) + ' ' + pt([0.8, 0.72]) + 'Q' + pt([0.76, 0.78]) + ' ' + pt([0.66, 0.78]), cer, Math.max(2.5, w * 0.04)); L('M' + pt([0.7, 0.58]) + 'Q' + pt([0.86, 0.58]) + ' ' + pt([0.8, 0.72]) + 'Q' + pt([0.76, 0.78]) + ' ' + pt([0.66, 0.78]), cerE, 0.8);
          el(0.5, 0.5, 0.2, 0.035, nat('#c08a55')); el(0.5, 0.5, 0.12, 0.018, nat('#d9a873'));
          rr(0.32, 0.62, 0.68, 0.68, c);
          steamAt(0.44, 0.44, 0.1);
        } else if (k === 1) {
          rr(0.1, 0.94, 0.9, 0.99, c, { rx: h * 0.02 });
          rr(0.18, 0.28, 0.7, 0.95, c, { rx: w * 0.05 }); rr(0.58, 0.3, 0.7, 0.93, sh, { rx: w * 0.04 }); rr(0.24, 0.32, 0.3, 0.88, lt, { rx: w * 0.02 });
          L('M' + pt([0.7, 0.42]) + 'H' + F(w * 0.78) + 'Q' + pt([0.9, 0.42]) + ' ' + pt([0.9, 0.58]) + 'Q' + pt([0.9, 0.74]) + ' ' + pt([0.7, 0.76]), c, Math.max(3, w * 0.06));
          el(0.44, 0.3, 0.26, 0.04, coffee);
          C(w * 0.44, h * 0.6, Math.min(w, h) * 0.08, pl, { fillOpacity: 0.85 });
          steamAt(0.36, 0.24, 0.02);
        } else if (k === 2) {
          saucer();
          P('M' + pt([0.14, 0.52]) + 'H' + F(w * 0.86) + 'Q' + pt([0.82, 0.9]) + ' ' + pt([0.5, 0.9]) + 'Q' + pt([0.18, 0.9]) + ' ' + pt([0.14, 0.52]) + 'Z', cer, { stroke: cerE, strokeWidth: 1 });
          P('M' + pt([0.2, 0.62]) + 'H' + F(w * 0.8) + 'Q' + pt([0.76, 0.72]) + ' ' + pt([0.5, 0.72]) + 'Q' + pt([0.24, 0.72]) + ' ' + pt([0.2, 0.62]) + 'Z', c, { fillOpacity: 0.8 });
          L('M' + pt([0.86, 0.58]) + 'q' + F(w * 0.12) + ' 0 ' + F(w * 0.08) + ' ' + F(h * 0.12) + 'q' + F(-w * 0.03) + ' ' + F(h * 0.06) + ' ' + F(-w * 0.12) + ' ' + F(h * 0.04), cerE, Math.max(2, w * 0.025));
          el(0.5, 0.52, 0.36, 0.04, nat('#b8762e'));
          L('M' + pt([0.4, 0.52]) + 'Q' + pt([0.3, 0.4]) + ' ' + pt([0.16, 0.56]) + 'V' + F(h * 0.6), mockyVisualMix(ink, ground, 0.4), 1);
          rr(0.1, 0.6, 0.22, 0.72, c, { rx: w * 0.01 }); rr(0.12, 0.62, 0.2, 0.7, pl);
          steamAt(0.42, 0.46, 0.14);
        } else if (k === 3) {
          rr(0.16, 0.95, 0.84, 0.99, mockyVisualMix(c, '#ffffff', 0.5), { rx: h * 0.02 });
          pg([[0.28, 0.12], [0.72, 0.12], [0.68, 0.96], [0.32, 0.96]], mockyVisualMix(pl, '#ffffff', 0.5), { stroke: cerE, strokeWidth: 1 });
          pg([[0.315, 0.7], [0.685, 0.7], [0.67, 0.94], [0.33, 0.94]], coffee);
          pg([[0.3, 0.36], [0.7, 0.36], [0.685, 0.7], [0.315, 0.7]], nat('#e2c49a'));
          pg([[0.29, 0.2], [0.71, 0.2], [0.7, 0.36], [0.3, 0.36]], nat('#fbf4e6'));
          L('M' + pt([0.6, 0.02]) + 'L' + pt([0.5, 0.8]), c, Math.max(3, w * 0.05));
          rr(0.33, 0.14, 0.36, 0.9, '#ffffff', { fillOpacity: 0.5 });
        } else {
          saucer();
          rr(0.2, 0.36, 0.72, 0.9, cer, { rx: w * 0.06, stroke: cerE, strokeWidth: 1 });
          rr(0.2, 0.52, 0.72, 0.62, c);
          L('M' + pt([0.72, 0.46]) + 'Q' + pt([0.9, 0.46]) + ' ' + pt([0.88, 0.62]) + 'Q' + pt([0.86, 0.74]) + ' ' + pt([0.72, 0.74]), cer, Math.max(3, w * 0.05)); L('M' + pt([0.72, 0.46]) + 'Q' + pt([0.9, 0.46]) + ' ' + pt([0.88, 0.62]) + 'Q' + pt([0.86, 0.74]) + ' ' + pt([0.72, 0.74]), cerE, 0.8);
          el(0.46, 0.36, 0.26, 0.04, nat('#5a3624'));
          P('M' + pt([0.26, 0.36]) + 'Q' + pt([0.3, 0.2]) + ' ' + pt([0.46, 0.22]) + 'Q' + pt([0.62, 0.18]) + ' ' + pt([0.66, 0.36]) + 'Z', '#ffffff');
          P('M' + pt([0.36, 0.26]) + 'Q' + pt([0.46, 0.12]) + ' ' + pt([0.56, 0.24]) + 'Z', mockyVisualMix('#ffffff', ink, 0.06));
          [[0.32, 0.31], [0.55, 0.3]].forEach(function (q) { rr(q[0], q[1], q[0] + 0.08, q[1] + 0.06, nat('#f6c6d4'), { rx: w * 0.01 }); });
        }
        return true;
      }
      if (m === 'desk') {
        var top2 = wood, topLt = woodLt, leg = woodSh, scrF = mockyVisualMix(ink, ground, 0.2), scrD = mockyVisualMix(c, '#ffffff', 0.72);
        el(0.5, 0.99, 0.48, 0.015, shadowC);
        rr(0.06, 0.55, 0.1, 0.98, leg); rr(0.9, 0.55, 0.94, 0.98, leg);
        rr(0.08, 0.55, 0.34, 0.9, wood); rr(0.08, 0.55, 0.34, 0.57, woodSh);
        [0.62, 0.75].forEach(function (y) { rr(0.1, y, 0.32, y + 0.11, woodLt, { stroke: woodSh, strokeWidth: 0.8 }); rr(0.18, y + 0.045, 0.24, y + 0.065, metal, { rx: 1 }); });
        rr(0.03, 0.5, 0.97, 0.56, top2, { rx: h * 0.01 }); rr(0.03, 0.5, 0.97, 0.515, topLt, { rx: h * 0.01 });
        rr(0.29, 0.08, 0.71, 0.44, scrF, { rx: h * 0.02 }); rr(0.31, 0.1, 0.69, 0.42, scrD);
        rr(0.31, 0.1, 0.69, 0.14, c);
        rr(0.47, 0.44, 0.53, 0.49, scrF); rr(0.41, 0.48, 0.59, 0.5, scrF, { rx: 1 });
        rr(0.37, 0.465, 0.63, 0.495, mockyVisualMix(pl, ink, 0.12), { rx: 1 });
        rr(0.68, 0.46, 0.73, 0.495, pl, { rx: 1, stroke: mockyVisualMix(ground, ink, 0.2), strokeWidth: 0.6 });
        if ((k || 0) % 2 === 0) {
          rr(0.12, 0.42, 0.2, 0.5, nat('#c9875a'), { rx: w * 0.01 });
          [[0.14, 0.38], [0.18, 0.36], [0.16, 0.33], [0.12, 0.36], [0.2, 0.39]].forEach(function (q) { el(q[0], q[1], 0.03, 0.035, nat('#6c9f57')); });
        } else {
          var mugC = mockyVisualMix(c, '#ffffff', 0.35); rr(0.13, 0.41, 0.2, 0.5, mugC, { rx: w * 0.01 }); L('M' + pt([0.2, 0.43]) + 'q' + F(w * 0.03) + ' 0 ' + F(w * 0.03) + ' ' + F(h * 0.03) + 't' + F(-w * 0.03) + ' ' + F(h * 0.03), mugC, Math.max(1.5, w * 0.01));
        }
        L('M' + pt([0.86, 0.5]) + 'L' + pt([0.8, 0.3]) + 'L' + pt([0.9, 0.16]), metal, Math.max(1.5, w * 0.012));
        el(0.86, 0.495, 0.05, 0.012, metal);
        pg([[0.86, 0.1], [0.96, 0.16], [0.91, 0.22], [0.83, 0.14]], c); pg([[0.91, 0.22], [0.83, 0.14], [0.86, 0.22]], mockyVisualMix(nat('#f6e7a1'), '#ffffff', 0.3), { fillOpacity: 0.8 });
        rr(0.64, 0.64, 0.9, 0.69, c, { rx: h * 0.015 }); rr(0.84, 0.4, 0.92, 0.66, c, { rx: w * 0.02 }); rr(0.86, 0.42, 0.9, 0.64, lt, { rx: w * 0.01 });
        rr(0.755, 0.69, 0.785, 0.88, metal);
        L('M' + pt([0.66, 0.92]) + 'L' + pt([0.77, 0.88]) + 'L' + pt([0.88, 0.92]) + 'M' + pt([0.77, 0.88]) + 'V' + F(h * 0.93), metal, Math.max(1.5, w * 0.01));
        [0.66, 0.77, 0.88].forEach(function (x) { C(w * x, h * 0.95, Math.max(1.5, w * 0.014), scrF); });
        return true;
      }
      if (m === 'corkboard') {
        var cork = mockyVisualMix(nat('#c9a06b'), ground, 0.05), corkD = mockyVisualMix(cork, '#000000', 0.14), corkL = mockyVisualMix(cork, '#ffffff', 0.18), frw = Math.min(w, h) * 0.025;
        R(frw * 0.6, frw * 0.8, w - frw * 0.6, h - frw * 0.4, shadowC, { rx: frw });
        R(0, 0, w - frw * 0.6, h - frw * 0.8, wood, { rx: frw * 0.8 });
        R(frw, frw, w - frw * 2.6, h - frw * 2.8, cork);
        var spk = '', rnd = mockyVisualRand(17);
        for (var ks = 0; ks < 260; ks++) spk += 'M' + F(frw + rnd() * (w - frw * 2.6)) + ' ' + F(frw + rnd() * (h - frw * 2.8)) + 'h0.01';
        kids.push(e('path', { key: 'spk', d: spk, stroke: corkD, strokeWidth: Math.max(1.4, Math.min(w, h) * 0.006), strokeLinecap: 'round' }));
        var spk2 = ''; for (var ks2 = 0; ks2 < 160; ks2++) spk2 += 'M' + F(frw + rnd() * (w - frw * 2.6)) + ' ' + F(frw + rnd() * (h - frw * 2.8)) + 'h0.01';
        kids.push(e('path', { key: 'spk2', d: spk2, stroke: corkL, strokeWidth: Math.max(1.2, Math.min(w, h) * 0.005), strokeLinecap: 'round' }));
        R(0, 0, w - frw * 0.6, frw * 0.5, woodLt, { rx: frw * 0.4 });
        (nd.notes || []).forEach(function (q, i) {
          var x0 = w * q[0], y0 = h * q[1], nw2 = w * q[2], nh2 = h * q[3], rot2 = [-1.6, 1.2, -0.8, 1.8, -1.2, 0.9][i % 6], cx3 = x0 + nw2 / 2;
          var paper2 = [pl, mockyVisualMix(pl, nat('#f6e7a1'), 0.7), mockyVisualMix(pl, tone(i), 0.12)][i % 3];
          var g2 = [];
          g2.push(e('rect', { key: 's', x: x0 + nw2 * 0.03, y: y0 + nh2 * 0.05, width: nw2, height: nh2, fill: corkD, fillOpacity: 0.55 }));
          g2.push(e('rect', { key: 'p', x: x0, y: y0, width: nw2, height: nh2, fill: paper2 }));
          g2.push(e('path', { key: 'f', d: 'M' + F(x0 + nw2 * 0.86) + ' ' + F(y0 + nh2) + 'L' + F(x0 + nw2) + ' ' + F(y0 + nh2 * 0.86) + 'V' + F(y0 + nh2) + 'Z', fill: mockyVisualMix(paper2, ink, 0.12) }));
          g2.push(e('rect', { key: 'b', x: x0 + nw2 * 0.08, y: y0 + nh2 * 0.13, width: nw2 * 0.22, height: Math.max(2, nh2 * 0.025), fill: tone(i) }));
          kids.push(e('g', { key: 'note' + i, transform: 'rotate(' + rot2 + ' ' + F(cx3) + ' ' + F(y0 + nh2 / 2) + ')' }, g2));
          var pr = Math.max(3, Math.min(nw2, nh2) * 0.045);
          C(cx3 + pr * 0.4, y0 + nh2 * 0.06 + pr * 0.5, pr, corkD, { fillOpacity: 0.6 });
          C(cx3, y0 + nh2 * 0.06, pr, tone(i)); C(cx3 - pr * 0.3, y0 + nh2 * 0.06 - pr * 0.3, pr * 0.35, '#ffffff', { fillOpacity: 0.6 });
        });
        return true;
      }
      if (m === 'fireworks') {
        var nb = nd.bursts || 3, town = mockyVisualMix(ground, ink, 0.12), townD = mockyVisualMix(ground, ink, 0.2), lit = nat('#f2c95c');
        for (var fb = 0; fb < nb; fb++) {
          var fcx = w * (fb + 0.5) / nb, fcy = h * (0.2 + ((fb * 5) % 3) * 0.07), FR = Math.min(w / nb * 0.4, h * 0.2), fcol = tone(fb), fl = mockyVisualMix(fcol, '#ffffff', 0.45);
          var tx2 = fcx + (fb % 2 ? -1 : 1) * FR * 0.25, trail = '';
          for (var tq2 = 0; tq2 < 9; tq2++) { var tt = tq2 / 9, txx = tx2 + (fcx - tx2) * tt, tyy = h * 0.82 + (fcy + FR * 0.25 - h * 0.82) * tt; trail += 'M' + F(txx) + ' ' + F(tyy) + 'h0.01'; }
          kids.push(e('path', { key: 'tr' + fb, d: trail, stroke: mockyVisualMix(fcol, lit, 0.5), strokeWidth: Math.max(1.5, FR * 0.05), strokeLinecap: 'round', strokeOpacity: 0.7 }));
          C(fcx, fcy, FR * 0.5, fl, { fillOpacity: 0.18 });
          var rays = '', tips = [], rays2 = '';
          for (var ra2 = 0; ra2 < 18; ra2++) { var an2 = ra2 * Math.PI * 2 / 18, c2 = Math.cos(an2), s2 = Math.sin(an2); rays += 'M' + F(fcx + c2 * FR * 0.3) + ' ' + F(fcy + s2 * FR * 0.3) + 'L' + F(fcx + c2 * FR * 0.86) + ' ' + F(fcy + s2 * FR * 0.86); tips.push([fcx + c2 * FR, fcy + s2 * FR + FR * 0.06]); }
          for (var ra3 = 0; ra3 < 10; ra3++) { var an3 = (ra3 + 0.5) * Math.PI * 2 / 10, c3 = Math.cos(an3), s3 = Math.sin(an3); rays2 += 'M' + F(fcx + c3 * FR * 0.12) + ' ' + F(fcy + s3 * FR * 0.12) + 'L' + F(fcx + c3 * FR * 0.5) + ' ' + F(fcy + s3 * FR * 0.5); }
          stroke(rays, fcol, Math.max(1.5, FR * 0.045), 1);
          stroke(rays2, mockyVisualMix(fcol, lit, 0.55), Math.max(1.2, FR * 0.035), 1);
          tips.forEach(function (q, j) { C(q[0], q[1], Math.max(1.4, FR * (j % 2 ? 0.03 : 0.045)), j % 3 ? fcol : lit); });
          [[0.3, 1.25], [-0.5, 1.35], [0.7, 1.5], [-0.15, 1.6]].forEach(function (q) { C(fcx + q[0] * FR, fcy + q[1] * FR, Math.max(1, FR * 0.025), fcol, { fillOpacity: 0.55 }); });
          C(fcx, fcy, Math.max(2, FR * 0.07), lit);
        }
        var sk = 'M0 ' + F(h), bxs = [[0, 0.86], [0.06, 0.8], [0.12, 0.84], [0.17, 0.74], [0.24, 0.82], [0.3, 0.78], [0.36, 0.86], [0.41, 0.72], [0.47, 0.8], [0.53, 0.76], [0.6, 0.84], [0.66, 0.74], [0.73, 0.82], [0.79, 0.77], [0.86, 0.85], [0.92, 0.79], [1, 0.86]];
        bxs.forEach(function (q, j) { var nx2 = j < bxs.length - 1 ? bxs[j + 1][0] : 1; sk += 'L' + F(w * q[0]) + ' ' + F(h * q[1]) + 'L' + F(w * nx2) + ' ' + F(h * q[1]); });
        P(sk + 'L' + F(w) + ' ' + F(h) + 'Z', town);
        P('M' + F(w * 0.44) + ' ' + F(h * 0.72) + 'L' + F(w * 0.455) + ' ' + F(h * 0.56) + 'L' + F(w * 0.47) + ' ' + F(h * 0.72) + 'Z', town);
        var wins = '';
        bxs.forEach(function (q, j) { var nx3 = j < bxs.length - 1 ? bxs[j + 1][0] : 1; for (var wy = q[1] + 0.035; wy < 0.97; wy += 0.05) for (var wx = q[0] + 0.012; wx < nx3 - 0.012; wx += 0.022) if (((j * 13 + Math.round(wy * 100) + Math.round(wx * 300)) % 4) === 0) wins += 'M' + F(w * wx) + ' ' + F(h * wy) + 'h' + F(Math.max(1.5, w * 0.006)); });
        kids.push(e('path', { key: 'wins', d: wins, stroke: lit, strokeWidth: Math.max(1.5, h * 0.014), strokeOpacity: 0.85 }));
        R(0, h * 0.97, w, h * 0.03, townD);
        return true;
      }
      if (m === 'stall') {
        shadow();
        var wd = wood, aw = c, awL = pl, kk3 = (k || 0) % 4;
        rr(0.08, 0.3, 0.92, 0.66, mockyVisualMix(pl, c, 0.1));
        rr(0.06, 0.28, 0.1, 0.99, wd); rr(0.9, 0.28, 0.94, 0.99, wd); rr(0.08, 0.28, 0.1, 0.99, woodSh); rr(0.92, 0.28, 0.94, 0.99, woodSh);
        var st = 8;
        for (var sq3 = 0; sq3 < st; sq3++) {
          var x0 = 0.02 + 0.96 * sq3 / st, x1 = 0.02 + 0.96 * (sq3 + 1) / st;
          pg([[0.5 + (x0 - 0.5) * 0.82, 0.16], [0.5 + (x1 - 0.5) * 0.82, 0.16], [x1, 0.3], [x0, 0.3]], sq3 % 2 ? awL : aw);
          P('M' + pt([x0, 0.3]) + 'Q' + pt([(x0 + x1) / 2, 0.37]) + ' ' + pt([x1, 0.3]) + 'Z', sq3 % 2 ? awL : aw);
        }
        L('M' + pt([0.11, 0.16]) + 'H' + F(w * 0.89), sh, Math.max(1.5, h * 0.012));
        for (var lq = 0; lq < 9; lq++) C(w * (0.06 + lq * 0.11), h * (0.33 + (lq % 2) * 0.015), Math.max(1.5, w * 0.012), nat('#f2c95c'));
        rr(0.28, 0.005, 0.72, 0.165, wd, { rx: h * 0.01 }); rr(0.3, 0.015, 0.7, 0.155, pl, { rx: h * 0.008 });
        ln([[0.36, 0.165], [0.36, 0.2]], woodSh, 1); ln([[0.64, 0.165], [0.64, 0.2]], woodSh, 1);
        var goods = [[nat('#e26d4f'), nat('#f2b84b'), nat('#8fbf6a')], [nat('#c99a5b'), nat('#e8d2a8'), nat('#b0784a')], [c, mockyVisualMix(c, '#ffffff', 0.4), accent], [nat('#d65a7a'), nat('#f2c95c'), nat('#7fb7d9')]][kk3];
        for (var gq2 = 0; gq2 < 7; gq2++) {
          var gx2 = 0.16 + gq2 * 0.115, gc2 = goods[gq2 % 3];
          if (kk3 === 1) rr(gx2 - 0.045, 0.52, gx2 + 0.045, 0.62, gc2, { rx: w * 0.02 });
          else if (kk3 === 2) { rr(gx2 - 0.035, 0.5, gx2 + 0.035, 0.62, gc2, { rx: w * 0.01 }); rr(gx2 - 0.035, 0.5, gx2 + 0.035, 0.52, pl); }
          else { C(w * gx2, h * 0.59, Math.min(w * 0.045, h * 0.04), gc2); C(w * (gx2 + 0.05), h * 0.55, Math.min(w * 0.04, h * 0.035), goods[(gq2 + 1) % 3]); }
        }
        rr(0.04, 0.62, 0.96, 0.99, wd); rr(0.04, 0.62, 0.96, 0.65, woodLt);
        [0.73, 0.83, 0.92].forEach(function (y) { ln([[0.04, y], [0.96, y]], woodSh, 1); });
        pg([[0.3, 0.65], [0.7, 0.65], [0.66, 0.86], [0.34, 0.86]], mockyVisualMix(c, '#ffffff', 0.25));
        return true;
      }
      if (m === 'vehicle') {
        var fit = nd.fit || 1.9, vw = Math.min(w, h * fit), vh = vw / fit, vx0 = (w - vw) / 2, vy0 = h - vh, HH = 100 / fit, tire = mockyVisualMix(ink, ground, 0.12), glass = mockyVisualMix(nat('#bcdbe6'), ground, 0.2), kd = nd.sort;
        el(0.5, 0.99, Math.min(0.48, vw / w * 0.46), 0.02, shadowC);
        grp(function () {
          var V3 = function (d, f, x) { kids.push(e('path', Object.assign({ key: 'k' + kids.length, d: d, fill: f }, x || {}))); };
          var O3 = function (cx, cy, r, f, x) { kids.push(e('circle', Object.assign({ key: 'k' + kids.length, cx: cx, cy: cy, r: r, fill: f }, x || {}))); };
          var B3 = function (x, y, ww, hh, f, x2) { kids.push(e('rect', Object.assign({ key: 'k' + kids.length, x: x, y: y, width: ww, height: hh, fill: f }, x2 || {}))); };
          var S3 = function (d, col, sw) { kids.push(e('path', { key: 'k' + kids.length, d: d, fill: 'none', stroke: col, strokeWidth: sw, strokeLinecap: 'round', strokeLinejoin: 'round' })); };
          var whl = function (x, y, r) { O3(x, y, r, tire); O3(x, y, r * 0.58, metal); O3(x, y, r * 0.22, tire); };
          if (kd === 'bike') {
            [[20, 46], [80, 46]].forEach(function (q) { O3(q[0], q[1], 17, 'none', { stroke: tire, strokeWidth: 3.4 }); var sp = ''; for (var a = 0; a < 10; a++) { var an = a * Math.PI / 5; sp += 'M' + q[0] + ' ' + q[1] + 'l' + F(Math.cos(an) * 15) + ' ' + F(Math.sin(an) * 15); } S3(sp, metal, 0.6); O3(q[0], q[1], 2, metal); });
            S3('M20 46L46 46L38 22L20 46M38 22L70 24L46 46M70 24L80 46', c, 3.4);
            S3('M38 22L36 15M70 24L67 13Q72 10 77 12', mockyVisualMix(ink, ground, 0.25), 2.6);
            V3('M29 13Q36 10 43 13L41 16H31Z', tire);
            O3(46, 46, 4, metal); S3('M46 46L52 54M46 46L40 38', tire, 2.2);
            V3('M14 30Q20 24 30 28L26 34Z', mockyVisualMix(c, '#000000', 0.2));
          } else if (kd === 'car') {
            V3('M6 40V30Q6 26 12 25L24 24L33 11Q35 8 40 8H62Q67 8 70 12L79 24L92 26Q96 27 96 32V40Q96 44 92 44H10Q6 44 6 40Z', c);
            V3('M6 36H96V40Q96 44 92 44H10Q6 44 6 40Z', sh);
            V3('M27 24L35 12Q36 11 39 11H48V24Z', glass); V3('M52 11H61Q64 11 66 14L74 24H52Z', glass);
            S3('M50 11V40M50 28h-6M78 28h-6', sh, 1); B3(88, 28, 7, 4, pl, { rx: 1.5 }); B3(6, 29, 4, 4, accent, { rx: 1 });
            V3('M8 25H22L22 27H8Z', lt);
            whl(25, 44, 8.5); whl(77, 44, 8.5);
          } else if (kd === 'bus') {
            B3(2, 3, 96, 34, c, { rx: 5 }); B3(2, 29, 96, 8, sh, { rx: 4 }); B3(2, 3, 96, 4, lt, { rx: 3 });
            for (var bw4 = 0; bw4 < 5; bw4++) B3(6 + bw4 * 15, 9, 13, 11, glass, { rx: 1.5 });
            B3(84, 7, 12, 17, glass, { rx: 2 }); B3(84, 3.5, 12, 3, pl, { rx: 1 });
            B3(66, 22, 9, 15, mockyVisualMix(glass, ink, 0.15), { rx: 1 }); S3('M70.5 22V37', sh, 0.8);
            B3(4, 23, 56, 2.5, pl, { rx: 1 }); B3(93, 26, 4, 3, pl, { rx: 1 });
            whl(18, 37, 6.4); whl(80, 37, 6.4);
          } else if (kd === 'tram') {
            S3('M44 6L38 0L52 -5M38 0L56 0', metal, 1); B3(40, 4, 20, 3, metal);
            V3('M8 8H90Q98 8 98 18V30Q98 34 94 34H4Q2 34 2 30V14Q2 8 8 8Z', c);
            B3(2, 27, 96, 7, sh, { rx: 3 }); B3(2, 8, 96, 3, lt, { rx: 2 });
            for (var tw2 = 0; tw2 < 6; tw2++) B3(6 + tw2 * 13.5, 13, 11, 10, glass, { rx: 1.5 });
            V3('M87 12H92Q97 13 97 20V24H87Z', glass);
            S3('M48 8V34', sh, 1);
            [14, 30, 66, 82].forEach(function (x) { O3(x, 35, 3.6, tire); O3(x, 35, 1.4, metal); });
            B3(0, 38.5, 100, 1.5, metal);
          } else if (kd === 'plane') {
            V3('M30 28L62 28L40 47H32Z', mockyVisualMix(c, '#000000', 0.2));
            V3('M4 22Q4 18 10 18H84Q96 18 98 26Q96 32 86 32H12Q4 32 4 26Z', mockyVisualMix(pl, '#ffffff', 0.4), { stroke: mockyVisualMix(ground, ink, 0.2), strokeWidth: 0.8 });
            V3('M4 26H98Q96 32 86 32H12Q4 32 4 26Z', c);
            V3('M6 18L4 4H11L22 18Z', c); V3('M8 22L2 24L14 24Z', sh);
            for (var pw2 = 0; pw2 < 11; pw2++) O3(26 + pw2 * 5, 22, 1.2, glass);
            V3('M88 20Q94 20 96 24H88Z', glass);
            V3('M34 26L60 26L46 36H38Z', c);
            S3('M30 32V40M72 32V40', metal, 1.2); O3(30, 42, 2.4, tire); O3(72, 42, 2.4, tire);
          } else if (kd === 'boat') {
            B3(0, 48, 100, 7.5, nat('#a9d0e2')); S3('M0 50q5-2 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0', nat('#e6f2f6'), 1);
            V3('M2 32H98L88 50H12Z', c); V3('M2 32H98L96 36H4Z', lt); V3('M12 46H88L86 50H14Z', sh);
            B3(26, 18, 46, 14, mockyVisualMix(pl, '#ffffff', 0.4), { rx: 2 }); for (var bw5 = 0; bw5 < 5; bw5++) O3(32 + bw5 * 8.5, 25, 2.2, glass);
            B3(56, 6, 9, 12, accent, { rx: 1 }); B3(56, 6, 9, 3, ink);
            S3('M20 32V12L34 18', metal, 1);
          } else if (kd === 'scooter') {
            S3('M14 66H66Q72 66 76 58L82 14', mockyVisualMix(ink, ground, 0.25), 4);
            V3('M12 60H68L64 66H14Z', c);
            S3('M72 12H90', tire, 3.4); B3(70, 10, 6, 4.5, c, { rx: 2 }); B3(86, 10, 6, 4.5, c, { rx: 2 });
            O3(14, 68, 7.5, tire); O3(14, 68, 3, metal); O3(82, 68, 7.5, tire); O3(82, 68, 3, metal);
            S3('M6 64Q4 58 10 58', metal, 2);
          } else {
            O3(50, 18, 11, nat('#e3b48c'));
            V3('M38 16Q38 4 50 4Q62 4 62 14Q56 10 50 12Q42 10 38 16Z', mockyVisualMix(ink, ground, 0.3));
            V3('M36 36Q36 30 44 30H56Q64 30 64 36L66 92H34Z', c);
            B3(60, 36, 14, 34, accent, { rx: 4 });
            S3('M38 40L28 72M62 40L72 70', mockyVisualMix(c, '#000000', 0.2), 7);
            S3('M44 92L36 150L28 176M56 92L64 148L76 172', mockyVisualMix(ink, ground, 0.35), 9);
            V3('M18 172H34V180H16Z', tire); V3('M70 170L86 168L88 176L72 178Z', tire);
          }
        }, 'translate(' + F(vx0) + ' ' + F(vy0) + ') scale(' + (vw / 100).toFixed(4) + ')');
        return true;
      }
      if (m === 'sailboat') {
        var hull = mockyVisualMix(ink, c, 0.25), sail = mockyVisualMix(pl, '#ffffff', 0.5), water = nat('#a9d0e2'), foam = nat('#e6f2f6');
        ln([[0.44, 0.02], [0.44, 0.82]], metal, Math.max(1.5, w * 0.02));
        P('M' + pt([0.42, 0.05]) + 'Q' + pt([0.2, 0.38]) + ' ' + pt([0.1, 0.78]) + 'L' + pt([0.42, 0.78]) + 'Z', c);
        P('M' + pt([0.42, 0.05]) + 'Q' + pt([0.3, 0.4]) + ' ' + pt([0.26, 0.78]) + 'L' + pt([0.42, 0.78]) + 'Z', lt, { fillOpacity: 0.35 });
        [0.3, 0.48, 0.64].forEach(function (y) { ln([[0.42 - (y - 0.05) * 0.42, y], [0.42, y - 0.02]], sh, 0.8); });
        P('M' + pt([0.47, 0.12]) + 'L' + pt([0.86, 0.76]) + 'L' + pt([0.47, 0.76]) + 'Z', sail, { stroke: mockyVisualMix(ground, ink, 0.18), strokeWidth: 0.8 });
        ln([[0.1, 0.79], [0.46, 0.79]], metal, Math.max(1.5, w * 0.015));
        pg([[0.44, 0.02], [0.6, 0.045], [0.44, 0.07]], accent);
        P('M' + pt([0.02, 0.8]) + 'H' + F(w * 0.98) + 'L' + pt([0.84, 0.95]) + 'H' + F(w * 0.18) + 'Z', hull);
        rr(0.06, 0.8, 0.95, 0.83, pl);
        [0.3, 0.42, 0.54].forEach(function (x) { C(w * x, h * 0.875, Math.max(1.2, w * 0.016), pl); });
        rr(0, 0.9, 1, 1.02, water, { fillOpacity: 0.9 });
        L('M0 ' + F(h * 0.92) + 'q' + F(w * 0.06) + ' ' + F(-h * 0.02) + ' ' + F(w * 0.12) + ' 0t' + F(w * 0.12) + ' 0 ' + F(w * 0.12) + ' 0 ' + F(w * 0.12) + ' 0 ' + F(w * 0.12) + ' 0 ' + F(w * 0.12) + ' 0 ' + F(w * 0.12) + ' 0 ' + F(w * 0.12) + ' 0 ' + F(w * 0.12) + ' 0', foam, Math.max(1, h * 0.012));
        return true;
      }
      if (m === 'rack') {
        var cab = mockyVisualMix(ink, ground, 0.22), cabIn = mockyVisualMix(cab, '#000000', 0.25), cabLt = mockyVisualMix(cab, '#ffffff', 0.12);
        el(0.5, 0.995, 0.48, 0.01, shadowC);
        rr(0.02, 0, 0.98, 0.955, cab, { rx: w * 0.03 }); rr(0.02, 0, 0.98, 0.012, cabLt, { rx: w * 0.02 });
        rr(0.06, 0.035, 0.94, 0.93, cabIn);
        var holes = ''; for (var hq = 0; hq < 40; hq++) { var hy3 = 0.04 + hq * 0.0222; holes += 'M' + F(w * 0.075) + ' ' + F(h * hy3) + 'h0.01M' + F(w * 0.925) + ' ' + F(h * hy3) + 'h0.01'; }
        kids.push(e('path', { key: 'holes', d: holes, stroke: cabLt, strokeWidth: Math.max(1.2, w * 0.012), strokeLinecap: 'round' }));
        [0.12, 0.88].forEach(function (x) { rr(x - 0.05, 0.955, x + 0.05, 0.99, cab); C(w * x, h * 0.99, Math.max(1.5, w * 0.025), mockyVisualMix(cab, '#000000', 0.3)); });
        return true;
      }
      if (m === 'rack-unit') {
        var face2 = mockyVisualMix(ink, ground, 0.12), faceL = mockyVisualMix(face2, '#ffffff', 0.12), led = nat('#5bd18a');
        rr(0, 0.08, 1, 0.92, face2, { rx: Math.min(w, h) * 0.04 }); rr(0, 0.08, 1, 0.16, faceL, { rx: Math.min(w, h) * 0.03 });
        rr(0, 0.08, 0.035, 0.92, c);
        var bays = 6, bayW = 0.5 / bays;
        for (var bq3 = 0; bq3 < bays; bq3++) { var x2 = 0.08 + bq3 * bayW; rr(x2, 0.26, x2 + bayW * 0.86, 0.78, mockyVisualMix(face2, '#000000', 0.25), { rx: 1 }); rr(x2 + bayW * 0.12, 0.62, x2 + bayW * 0.3, 0.7, bq3 % 3 ? led : c, { rx: 0.5 }); }
        var vent = ''; for (var vq = 0; vq < 7; vq++) vent += 'M' + F(w * (0.62 + vq * 0.03)) + ' ' + F(h * 0.3) + 'V' + F(h * 0.72);
        L(vent, mockyVisualMix(face2, '#000000', 0.3), Math.max(1, w * 0.008));
        C(w * 0.88, h * 0.4, Math.max(1.5, Math.min(w, h) * 0.06), c); C(w * 0.94, h * 0.4, Math.max(1.5, Math.min(w, h) * 0.06), led); C(w * 0.91, h * 0.64, Math.max(1.5, Math.min(w, h) * 0.05), mockyVisualMix(face2, '#ffffff', 0.3));
        return true;
      }
      if (m === 'avatar') {
        C(w * 0.5, h * 0.5, Math.min(w, h) * 0.48, mockyVisualMix(ground, c, 0.16), { stroke: c, strokeWidth: Math.max(1.5, w * 0.04) });
        return true;
      }
      if (m === 'bubble') {
        var bub = mockyVisualMix(ground, c, nd.left ? 0.1 : 0.2), bubE = mockyVisualMix(ground, c, nd.left ? 0.28 : 0.4), rad = Math.min(h * 0.3, w * 0.1);
        R(w * 0.01, h * 0.06, w, h * 0.9, shadowC, { rx: rad });
        if (nd.left) P('M' + F(rad * 0.4) + ' ' + F(h * 0.7) + 'L' + F(-h * 0.16) + ' ' + F(h * 0.93) + 'L' + F(rad * 1.4) + ' ' + F(h * 0.9) + 'Z', bub, { stroke: bubE, strokeWidth: 1 });
        else P('M' + F(w - rad * 0.4) + ' ' + F(h * 0.7) + 'L' + F(w + h * 0.16) + ' ' + F(h * 0.93) + 'L' + F(w - rad * 1.4) + ' ' + F(h * 0.9) + 'Z', bub, { stroke: bubE, strokeWidth: 1 });
        R(0, h * 0.02, w, h * 0.9, bub, { rx: rad, stroke: bubE, strokeWidth: 1 });
        if (nd.left) P('M' + F(rad * 0.4) + ' ' + F(h * 0.7) + 'L' + F(-h * 0.14) + ' ' + F(h * 0.91) + 'L' + F(rad * 1.4) + ' ' + F(h * 0.88) + 'Z', bub);
        else {
          P('M' + F(w - rad * 0.4) + ' ' + F(h * 0.7) + 'L' + F(w + h * 0.14) + ' ' + F(h * 0.91) + 'L' + F(w - rad * 1.4) + ' ' + F(h * 0.88) + 'Z', bub);
        }
        return true;
      }
      if (m === 'house-cut') {
        var roofC = mockyVisualMix(nat('#b8553e'), c, 0.1), roofD = mockyVisualMix(roofC, '#000000', 0.2), wallC = mockyVisualMix(pl, nat('#e9dcc8'), 0.6), wallE = mockyVisualMix(wallC, ink, 0.3), Lr = nd.left || 1, kinds2 = nd.kinds || [], nr4 = kinds2.length, rowH2 = 0.64 / Lr;
        el(0.5, 0.985, 0.46, 0.012, shadowC);
        rr(0.68, 0.06, 0.76, 0.2, roofD);
        pg([[0.02, 0.33], [0.5, 0.04], [0.98, 0.33]], roofC);
        var tiles = ''; for (var tq3 = 1; tq3 < 6; tq3++) { var ty4 = 0.04 + 0.29 * tq3 / 6; tiles += 'M' + F(w * (0.5 - (ty4 - 0.04) / 0.29 * 0.48)) + ' ' + F(h * ty4) + 'H' + F(w * (0.5 + (ty4 - 0.04) / 0.29 * 0.48)); }
        L(tiles, roofD, 1);
        rr(0.1, 0.32, 0.9, 0.97, wallE);
        R(w * 0.47, h * 0.09, w * 0.06, h * 0.1, pl, { rx: w * 0.03 });
        for (var ri2 = 0; ri2 < Lr * 2; ri2++) {
          var col2 = ri2 < Lr ? 0 : 1, row2 = ri2 < Lr ? ri2 : ri2 - Lr, item = col2 === 0 ? ri2 : Lr + row2;
          var rx0 = col2 === 0 ? 0.12 : 0.51, rx1 = col2 === 0 ? 0.49 : 0.88, ry0 = 0.33 + rowH2 * row2 + 0.01, ry1 = 0.33 + rowH2 * (row2 + 1) - 0.005;
          var has = item < nr4 && (col2 === 0 || Lr + row2 < nr4), tc = has ? tone(item) : metal;
          rr(rx0, ry0, rx1, ry1, mockyVisualMix(pl, tc, has ? 0.13 : 0.04));
          rr(rx0, ry1 - rowH2 * 0.1, rx1, ry1, woodLt); ln([[rx0, ry1 - rowH2 * 0.1], [rx1, ry1 - rowH2 * 0.1]], woodSh, 0.8);
          var fw2 = rx1 - rx0, fh2 = ry1 - ry0, fl2 = ry1 - rowH2 * 0.1, X = function (f) { return rx0 + fw2 * f; }, Y = function (f) { return ry0 + fh2 * f; };
          if (!has) { var stp = ''; for (var sq4 = 0; sq4 < 5; sq4++) stp += 'M' + pt([X(0.2 + sq4 * 0.14), Y(0.86 - sq4 * 0.16)]) + 'H' + F(w * X(0.34 + sq4 * 0.14)) + 'V' + F(h * Y(0.86 - (sq4 + 1) * 0.16)); L(stp, woodSh, 1.5); continue; }
          var kd2 = kinds2[item], fc = tc, fcD = mockyVisualMix(fc, '#000000', 0.2);
          if (kd2 === 'sofa') {
            rr(X(0.2), Y(0.5), X(0.8), Y(0.74), fc, { rx: h * 0.01 }); rr(X(0.16), Y(0.6), X(0.84), Y(0.86), fcD, { rx: h * 0.01 }); rr(X(0.22), Y(0.62), X(0.78), Y(0.7), fc, { rx: h * 0.01 });
            rr(X(0.38), Y(0.14), X(0.62), Y(0.38), wood, { rx: 1 }); rr(X(0.41), Y(0.18), X(0.59), Y(0.34), mockyVisualMix(nat('#9cc4d6'), pl, 0.2));
          } else if (kd2 === 'kitchen') {
            rr(X(0.1), Y(0.56), X(0.9), Y(0.88), pl, { stroke: wallE, strokeWidth: 0.6 }); rr(X(0.1), Y(0.52), X(0.9), Y(0.58), fc);
            ln([[X(0.37), Y(0.6)], [X(0.37), Y(0.88)]], wallE, 0.8); ln([[X(0.63), Y(0.6)], [X(0.63), Y(0.88)]], wallE, 0.8);
            rr(X(0.14), Y(0.12), X(0.86), Y(0.3), pl, { stroke: wallE, strokeWidth: 0.6 }); rr(X(0.6), Y(0.36), X(0.82), Y(0.52), fcD, { rx: 1 }); rr(X(0.56), Y(0.33), X(0.86), Y(0.37), fcD);
          } else if (kd2 === 'bed') {
            rr(X(0.14), Y(0.36), X(0.22), Y(0.86), wood); rr(X(0.2), Y(0.58), X(0.86), Y(0.8), fc, { rx: h * 0.008 }); rr(X(0.2), Y(0.76), X(0.86), Y(0.86), fcD);
            rr(X(0.24), Y(0.5), X(0.4), Y(0.6), pl, { rx: h * 0.01 });
            rr(X(0.6), Y(0.14), X(0.84), Y(0.36), mockyVisualMix(nat('#9cc4d6'), pl, 0.2), { stroke: wallE, strokeWidth: 0.8 }); ln([[X(0.72), Y(0.14)], [X(0.72), Y(0.36)]], wallE, 0.8);
          } else if (kd2 === 'bath') {
            var tile = ''; for (var tl = 1; tl < 6; tl++) tile += 'M' + pt([X(tl / 6), Y(0.05)]) + 'V' + F(h * fl2) + 'M' + pt([X(0), Y(tl / 6)]) + 'H' + F(w * X(1));
            L(tile, mockyVisualMix(pl, fc, 0.25), 0.6);
            P('M' + pt([X(0.12), Y(0.56)]) + 'H' + F(w * X(0.88)) + 'V' + F(h * Y(0.66)) + 'Q' + pt([X(0.86), Y(0.84)]) + ' ' + pt([X(0.7), Y(0.84)]) + 'H' + F(w * X(0.3)) + 'Q' + pt([X(0.14), Y(0.84)]) + ' ' + pt([X(0.12), Y(0.66)]) + 'Z', pl, { stroke: wallE, strokeWidth: 0.8 });
            rr(X(0.12), Y(0.56), X(0.88), Y(0.6), fc);
            L('M' + pt([X(0.8), Y(0.56)]) + 'V' + F(h * Y(0.2)) + 'H' + F(w * X(0.66)), metal, 1.4); C(w * X(0.66), h * Y(0.24), Math.max(1.5, w * fw2 * 0.05), metal);
          } else if (kd2 === 'desk') {
            rr(X(0.12), Y(0.56), X(0.72), Y(0.6), wood); rr(X(0.14), Y(0.6), X(0.17), Y(0.88), woodSh); rr(X(0.67), Y(0.6), X(0.7), Y(0.88), woodSh);
            rr(X(0.3), Y(0.36), X(0.56), Y(0.54), mockyVisualMix(ink, ground, 0.2), { rx: 1 }); rr(X(0.32), Y(0.38), X(0.54), Y(0.52), mockyVisualMix(fc, '#ffffff', 0.6));
            rr(X(0.74), Y(0.5), X(0.88), Y(0.6), fc, { rx: 1 }); rr(X(0.84), Y(0.3), X(0.88), Y(0.5), fc);
            [0.16, 0.22, 0.28, 0.34].forEach(function (x, j) { rr(X(x), Y(0.14 + (j % 2) * 0.03), X(x + 0.05), Y(0.32), [fc, accent, fcD, metal][j]); }); rr(X(0.12), Y(0.32), X(0.5), Y(0.34), wood);
          } else {
            el(X(0.5), Y(0.86), fw2 * 0.4, fh2 * 0.06, mockyVisualMix(fc, '#ffffff', 0.5));
            [[0.22, 0.72, fc], [0.34, 0.72, accent], [0.28, 0.6, fcD]].forEach(function (q) { rr(X(q[0]), Y(q[1]), X(q[0] + 0.11), Y(q[1] + 0.12), q[2], { rx: 1 }); });
            C(w * X(0.68), h * Y(0.72), Math.min(w * fw2 * 0.12, h * fh2 * 0.14), fc); C(w * X(0.68), h * Y(0.72), Math.min(w * fw2 * 0.05, h * fh2 * 0.06), pl);
            rr(X(0.6), Y(0.16), X(0.88), Y(0.2), wood); C(w * X(0.66), h * Y(0.12), Math.max(1.5, w * fw2 * 0.04), accent); rr(X(0.74), Y(0.08), X(0.8), Y(0.16), fc);
          }
        }
        ln([[0.5, 0.33], [0.5, 0.97]], wallE, Math.max(1.5, w * 0.012));
        rr(0.06, 0.96, 0.94, 0.99, mockyVisualMix(wallE, ink, 0.2));
        return true;
      }
      if (m === 'door') {
        var stone = mockyVisualMix(pl, nat('#d9d2c5'), 0.7), stoneD = mockyVisualMix(stone, ink, 0.18), arched = (k || 0) % 3 === 1, glass2 = mockyVisualMix(nat('#bcdbe6'), ground, 0.15), kk4 = k || 0;
        el(0.5, 0.995, 0.46, 0.012, shadowC);
        rr(0.04, 0.93, 0.96, 0.995, stoneD, { rx: h * 0.006 }); rr(0.04, 0.93, 0.96, 0.945, stone);
        if (arched) P('M' + pt([0.1, 0.93]) + 'V' + F(h * 0.36) + 'Q' + pt([0.1, 0.16]) + ' ' + pt([0.5, 0.16]) + 'Q' + pt([0.9, 0.16]) + ' ' + pt([0.9, 0.36]) + 'V' + F(h * 0.93) + 'Z', stone);
        else rr(0.1, 0.17, 0.9, 0.93, stone);
        var dTop = arched ? 0.36 : 0.32;
        if (arched) P('M' + pt([0.18, 0.93]) + 'V' + F(h * 0.38) + 'Q' + pt([0.18, 0.23]) + ' ' + pt([0.5, 0.23]) + 'Q' + pt([0.82, 0.23]) + ' ' + pt([0.82, 0.38]) + 'V' + F(h * 0.93) + 'Z', c);
        else { rr(0.18, 0.22, 0.82, 0.3, glass2, { stroke: stoneD, strokeWidth: 1 }); L('M' + pt([0.39, 0.22]) + 'V' + F(h * 0.3) + 'M' + pt([0.61, 0.22]) + 'V' + F(h * 0.3), stoneD, 1); rr(0.18, 0.31, 0.82, 0.93, c); }
        rr(0.74, dTop, 0.82, 0.93, sh);
        [[0.26, dTop + 0.06, 0.46, 0.6], [0.54, dTop + 0.06, 0.74, 0.6], [0.26, 0.66, 0.46, 0.88], [0.54, 0.66, 0.74, 0.88]].forEach(function (q) { rr(q[0], q[1], q[2], q[3], 'none', { stroke: sh, strokeWidth: Math.max(1, w * 0.012) }); rr(q[0] + 0.01, q[1] + 0.008, q[2], q[1] + 0.02, lt); });
        C(w * 0.7, h * 0.62, Math.max(1.5, w * 0.025), gold); C(w * 0.5, h * (dTop + 0.1), Math.max(2, w * 0.04), 'none', { stroke: gold, strokeWidth: Math.max(1.2, w * 0.012) });
        rr(0.28, 0.9, 0.72, 0.935, mockyVisualMix(nat('#a5794e'), c, 0.1), { rx: h * 0.004 });
        rr(0.34, 0.02, 0.66, 0.14, pl, { rx: w * 0.02, stroke: stoneD, strokeWidth: 1 });
        rr(0.9, 0.36, 0.97, 0.46, mockyVisualMix(ink, ground, 0.25), { rx: w * 0.01 }); rr(0.915, 0.38, 0.955, 0.44, nat('#f2c95c'));
        if (kk4 % 2 === 0) { pg([[0.0, 0.84], [0.1, 0.84], [0.085, 0.93], [0.015, 0.93]], nat('#c9875a')); [[0.02, 0.8], [0.05, 0.76], [0.08, 0.8], [0.05, 0.71]].forEach(function (q) { el(q[0], q[1], 0.035, 0.035, nat('#6c9f57')); }); }
        return true;
      }
      if (m === 'stamp') {
        var paper3 = mockyVisualMix(pl, '#ffffff', 0.5), inkC = c, pr2 = Math.min(w * 0.17, h * 0.2) * 1.45, pcx = w * 0.66, pcy = h * 0.68;
        grp(function () { rr(0.32, 0.36, 1.0, 1.0, mockyVisualMix(ground, ink, 0.1)); rr(0.31, 0.34, 0.99, 0.98, paper3, { stroke: mockyVisualMix(ground, ink, 0.18), strokeWidth: 0.8 }); }, 'rotate(-2 ' + F(w * 0.65) + ' ' + F(h * 0.66) + ')');
        ln([[0.36, 0.42], [0.62, 0.42]], mockyVisualMix(paper3, ink, 0.25), 1); ln([[0.36, 0.46], [0.54, 0.46]], mockyVisualMix(paper3, ink, 0.18), 1);
        C(pcx, pcy, pr2, 'none', { stroke: inkC, strokeWidth: Math.max(2, pr2 * 0.1), strokeOpacity: 0.85 });
        C(pcx, pcy, pr2 * 0.8, 'none', { stroke: inkC, strokeWidth: Math.max(1, pr2 * 0.035), strokeOpacity: 0.8, strokeDasharray: '2 2' });
        [-1, 1].forEach(function (sd) { var sx2 = pcx + sd * pr2 * 0.9, d = ''; for (var sp2 = 0; sp2 < 5; sp2++) { var a4 = -Math.PI / 2 + sp2 * Math.PI * 0.8; d += (sp2 ? 'L' : 'M') + F(sx2 + Math.cos(a4) * pr2 * 0.1) + ' ' + F(pcy + Math.sin(a4) * pr2 * 0.1); } P(d + 'Z', inkC, { fillOpacity: 0.85 }); });
        var hc = mockyVisualMix(c, nat('#8a5a3a'), 0.55), hcL = mockyVisualMix(hc, '#ffffff', 0.25);
        el(0.17, 0.995, 0.14, 0.012, shadowC);
        rr(0.03, 0.86, 0.31, 0.99, mockyVisualMix(c, '#000000', 0.15), { rx: w * 0.01 });
        rr(0.03, 0.72, 0.31, 0.87, metal, { rx: w * 0.015 }); rr(0.03, 0.72, 0.31, 0.75, mockyVisualMix(metal, '#ffffff', 0.25), { rx: w * 0.01 });
        P('M' + pt([0.12, 0.72]) + 'Q' + pt([0.14, 0.52]) + ' ' + pt([0.13, 0.4]) + 'H' + F(w * 0.21) + 'Q' + pt([0.2, 0.52]) + ' ' + pt([0.22, 0.72]) + 'Z', hc);
        el(0.17, 0.32, 0.1, 0.1, hc); el(0.15, 0.29, 0.04, 0.035, hcL);
        return true;
      }
      if (m === 'cabinet') {
        var cb = mockyVisualMix(nat('#b9c3cc'), c, 0.12), cbD = mockyVisualMix(cb, '#000000', 0.18), cbL = mockyVisualMix(cb, '#ffffff', 0.3), rows3 = nd.rows || 3, rowF = 0.82 / rows3;
        el(0.5, 0.995, 0.46, 0.01, shadowC);
        rr(0.04, 0.1, 0.96, 0.97, cb, { rx: w * 0.02 }); rr(0.88, 0.1, 0.96, 0.97, cbD, { rx: w * 0.02 }); rr(0.04, 0.1, 0.96, 0.12, cbL);
        [[0.12, 0.02, 0.3], [0.32, 0.04, 0.5], [0.52, 0.015, 0.72], [0.7, 0.05, 0.86]].forEach(function (q, j) { rr(q[0], q[1], q[2], 0.13, mockyVisualMix(pl, tone(j), 0.25), { rx: w * 0.01 }); rr(q[0] + 0.02, q[1] + 0.01, q[0] + 0.1, q[1] + 0.03, tone(j)); });
        rr(0.06, 0.11, 0.86, 0.12, cbD);
        for (var dq2 = 0; dq2 < rows3; dq2++) {
          var y0 = 0.12 + rowF * dq2 + 0.01, y1 = 0.12 + rowF * (dq2 + 1) - 0.01, ym = (y0 + y1) / 2, col3 = tone(dq2);
          rr(0.08, y0, 0.86, y1, cbL, { rx: w * 0.015 }); rr(0.08, y1 - 0.01, 0.86, y1, cbD);
          rr(0.36, y0 + rowF * 0.14, 0.58, y0 + rowF * 0.38, pl, { stroke: cbD, strokeWidth: 0.8 }); rr(0.36, y0 + rowF * 0.14, 0.58, y0 + rowF * 0.2, col3);
          rr(0.34, ym + rowF * 0.06, 0.6, ym + rowF * 0.16, metal, { rx: w * 0.02 }); rr(0.36, ym + rowF * 0.1, 0.58, ym + rowF * 0.13, cbD, { rx: w * 0.01 });
        }
        C(w * 0.47, h * 0.105, Math.max(1.5, w * 0.025), metal);
        [0.1, 0.8].forEach(function (x) { rr(x, 0.97, x + 0.1, 0.99, cbD); });
        return true;
      }
      if (m === 'ball') {
        var br2 = Math.min(w, h) * 0.48, bcx = w * 0.5, bcy2 = h - br2 - h * 0.01, srt = nd.sort, seam = mockyVisualMix(ink, ground, 0.15);
        kids.push(e('ellipse', { key: 'bs', cx: bcx, cy: h * 0.99, rx: br2 * 0.9, ry: Math.max(2, br2 * 0.1), fill: shadowC }));
        var ballG = function (draw) { var at = kids.length; draw(); var part = kids.splice(at); kids.push(e('g', { key: 'bg' + kids.length, transform: 'translate(' + F(bcx) + ' ' + F(bcy2) + ') scale(' + (br2 / 50).toFixed(4) + ')' }, part)); };
        ballG(function () {
          var D2 = function (d, f, x) { kids.push(e('path', Object.assign({ key: 'k' + kids.length, d: d, fill: f }, x || {}))); };
          var S4 = function (d, col, sw, x) { kids.push(e('path', Object.assign({ key: 'k' + kids.length, d: d, fill: 'none', stroke: col, strokeWidth: sw, strokeLinecap: 'round' }, x || {}))); };
          if (srt === 'rugby') {
            kids.push(e('ellipse', { key: 'rb', cx: 0, cy: 0, rx: 50, ry: 32, fill: mockyVisualMix(pl, '#ffffff', 0.4), transform: 'rotate(-28)', stroke: mockyVisualMix(ground, ink, 0.2), strokeWidth: 1.2 }));
            S4('M-24 -32Q0 -10 30 -18M-30 18Q0 10 24 32', c, 7, { transform: 'rotate(-28)' });
            S4('M-12 0H12M-8 -4v8M-2 -4v8M4 -4v8M10 -4v8', seam, 1.6, { transform: 'rotate(-28)' });
            return;
          }
          var base2 = { soccer: mockyVisualMix(pl, '#ffffff', 0.5), basket: mockyVisualMix(nat('#e8843c'), c, 0.12), tennis: nat('#d6e25a'), volley: mockyVisualMix(pl, '#ffffff', 0.5), baseball: mockyVisualMix(pl, '#ffffff', 0.5) }[srt] || c;
          kids.push(e('circle', { key: 'bb', cx: 0, cy: 0, r: 50, fill: base2, stroke: mockyVisualMix(ground, ink, 0.2), strokeWidth: 1.2 }));
          if (srt === 'soccer') {
            // a real football: a black pentagon in the middle, the white
            // hexagons round it drawn by their seams, the next ring of
            // pentagons cut off by the edge, the far side in shade.
            var pc = mockyVisualMix(ink, c, 0.2), cid8 = id + '-' + key + '-sb', at8 = kids.length;
            var pentP = function (cx, cy, r, rot) { var pts = []; for (var q = 0; q < 5; q++) { var a = rot + q * Math.PI * 2 / 5; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return pts; };
            var dP = function (pts) { return 'M' + pts.map(function (p) { return F(p[0]) + ' ' + F(p[1]); }).join('L') + 'Z'; };
            var mid = pentP(0, 0, 14, -Math.PI / 2), seams = '', outerP = [];
            D2(dP(mid), pc);
            for (var oq8 = 0; oq8 < 5; oq8++) { var b8 = -Math.PI / 2 + oq8 * Math.PI * 2 / 5 + Math.PI / 5; var op = pentP(Math.cos(b8) * 46, Math.sin(b8) * 46, 14, b8 + Math.PI); outerP.push(op); D2(dP(op), pc); }
            var near = function (pts, p) { var best = pts[0], bd8 = 1e9; pts.forEach(function (q) { var d = (q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]); if (d < bd8) { bd8 = d; best = q; } }); return best; };
            for (var sq8 = 0; sq8 < 5; sq8++) {
              var a8 = -Math.PI / 2 + sq8 * Math.PI * 2 / 5, v = mid[sq8], s8 = [Math.cos(a8) * 29, Math.sin(a8) * 29];
              seams += 'M' + F(v[0]) + ' ' + F(v[1]) + 'L' + F(s8[0]) + ' ' + F(s8[1]);
              [outerP[sq8], outerP[(sq8 + 4) % 5]].forEach(function (op) { var q = near(op, s8); seams += 'M' + F(s8[0]) + ' ' + F(s8[1]) + 'L' + F(q[0]) + ' ' + F(q[1]); });
            }
            outerP.forEach(function (op, j) { var b9 = -Math.PI / 2 + j * Math.PI * 2 / 5 + Math.PI / 5; op.forEach(function (q) { var dx = q[0] - Math.cos(b9) * 46, dy = q[1] - Math.sin(b9) * 46; if (dx * Math.cos(b9) + dy * Math.sin(b9) > -2) seams += 'M' + F(q[0]) + ' ' + F(q[1]) + 'l' + F(dx * 1.4) + ' ' + F(dy * 1.4); }); });
            S4(seams, seam, 1.4);
            D2('M0 -50A50 50 0 0 1 0 50A36 50 0 0 0 0 -50Z', '#000000', { fillOpacity: 0.14, transform: 'rotate(-35)' });
            var part8 = kids.splice(at8);
            kids.push(e('defs', { key: 'sbd' }, e('clipPath', { id: cid8 }, e('circle', { cx: 0, cy: 0, r: 49.4 }))));
            kids.push(e('g', { key: 'sbg', clipPath: 'url(#' + cid8 + ')' }, part8));
          } else if (srt === 'basket') {
            S4('M0 -50V50M-50 0H50M-36 -35Q-12 0 -36 35M36 -35Q12 0 36 35', mockyVisualMix(ink, ground, 0.2), 2.6);
          } else if (srt === 'tennis') {
            S4('M-46 -20Q-14 0 -46 20M46 -20Q14 0 46 20', '#ffffff', 4.5);
          } else if (srt === 'volley') {
            // three panels turning about the middle, each bounded by a curved seam
            var rot3 = function (p, k3) { var a = k3 * Math.PI * 2 / 3; return [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)]; };
            var vp = function (k3) { var c0 = rot3([24, -6], k3), e0 = rot3([30, -40], k3), c1 = rot3([24, -6], k3 + 1), e1 = rot3([30, -40], k3 + 1); return 'M0 0Q' + F(c0[0]) + ' ' + F(c0[1]) + ' ' + F(e0[0]) + ' ' + F(e0[1]) + 'A50 50 0 0 1 ' + F(e1[0]) + ' ' + F(e1[1]) + 'Q' + F(c1[0]) + ' ' + F(c1[1]) + ' 0 0Z'; };
            D2(vp(0), c); D2(vp(1), mockyVisualMix(c, '#ffffff', 0.5));
            for (var vs2 = 0; vs2 < 3; vs2++) { var s0 = rot3([24, -6], vs2), s1 = rot3([30, -40], vs2), o0 = rot3([34, -2], vs2), o1 = rot3([44, -24], vs2); S4('M0 0Q' + F(s0[0]) + ' ' + F(s0[1]) + ' ' + F(s1[0]) + ' ' + F(s1[1]) + 'M' + F(rot3([12, 4], vs2)[0]) + ' ' + F(rot3([12, 4], vs2)[1]) + 'Q' + F(o0[0]) + ' ' + F(o0[1]) + ' ' + F(o1[0]) + ' ' + F(o1[1]), seam, 1.3); }
          } else {
            S4('M-34 -36Q-10 0 -34 36M34 -36Q10 0 34 36', c, 2);
            var st2 = ''; for (var ts = 0; ts < 7; ts++) { var tt2 = -0.8 + ts * 0.27; st2 += 'M' + F(-27 + Math.abs(tt2) * 6) + ' ' + F(tt2 * 40) + 'l-4 -2M' + F(27 - Math.abs(tt2) * 6) + ' ' + F(tt2 * 40) + 'l4 -2'; }
            S4(st2, c, 1.4);
          }
          kids.push(e('circle', { key: 'bh', cx: -18, cy: -20, r: 14, fill: '#ffffff', fillOpacity: 0.28 }));
        });
        return true;
      }
      if (m === 'jersey') {
        var kk5 = (k || 0) % 3, trim = pl, hook = metal;
        L('M' + pt([0.5, 0.08]) + 'V' + F(h * 0.04) + 'Q' + pt([0.5, -0.02]) + ' ' + pt([0.56, -0.02]) + 'Q' + pt([0.6, -0.01]) + ' ' + pt([0.6, 0.03]), hook, Math.max(1.5, w * 0.015));
        var body3 = 'M' + pt([0.38, 0.12]) + 'L' + pt([0.2, 0.15]) + 'L' + pt([0.03, 0.32]) + 'L' + pt([0.13, 0.44]) + 'L' + pt([0.22, 0.38]) + 'L' + pt([0.23, 0.97]) + 'H' + F(w * 0.77) + 'L' + pt([0.78, 0.38]) + 'L' + pt([0.87, 0.44]) + 'L' + pt([0.97, 0.32]) + 'L' + pt([0.8, 0.15]) + 'L' + pt([0.62, 0.12]) + 'Q' + pt([0.5, 0.24]) + ' ' + pt([0.38, 0.12]) + 'Z';
        P(body3, c);
        if (kk5 === 1) { for (var vs = 0; vs < 5; vs++) rr(0.28 + vs * 0.1, 0.2, 0.32 + vs * 0.1, 0.97, lt); P(body3, 'none', { stroke: sh, strokeWidth: 1 }); }
        if (kk5 === 2) [0.66, 0.76, 0.86].forEach(function (y) { rr(0.23, y, 0.77, y + 0.05, pl); });
        P('M' + pt([0.03, 0.32]) + 'L' + pt([0.13, 0.44]) + 'L' + pt([0.17, 0.4]) + 'L' + pt([0.07, 0.28]) + 'Z', trim);
        P('M' + pt([0.97, 0.32]) + 'L' + pt([0.87, 0.44]) + 'L' + pt([0.83, 0.4]) + 'L' + pt([0.93, 0.28]) + 'Z', trim);
        P('M' + pt([0.38, 0.12]) + 'Q' + pt([0.5, 0.24]) + ' ' + pt([0.62, 0.12]) + 'L' + pt([0.58, 0.115]) + 'Q' + pt([0.5, 0.19]) + ' ' + pt([0.42, 0.115]) + 'Z', trim);
        if (kk5 === 0) { rr(0.22, 0.3, 0.26, 0.97, lt); rr(0.74, 0.3, 0.78, 0.97, sh); }
        P('M' + pt([0.6, 0.97]) + 'L' + pt([0.66, 0.5]) + 'L' + pt([0.77, 0.4]) + 'L' + pt([0.77, 0.97]) + 'Z', '#000000', { fillOpacity: 0.08 });
        P('M' + pt([0.2, 0.15]) + 'L' + pt([0.5, 0.06]) + 'L' + pt([0.8, 0.15]), 'none', { stroke: mockyVisualMix(wood, ink, 0.1), strokeWidth: Math.max(2, h * 0.02), strokeLinecap: 'round', strokeLinejoin: 'round' });
        C(w * 0.5, h * 0.52, Math.min(w * 0.2, h * 0.18) * 0.72, pl);
        return true;
      }
      if (m === 'rail') {
        R(0, h * 0.35, w, h * 0.3, metal, { rx: h * 0.15 }); R(0, h * 0.35, w, h * 0.1, mockyVisualMix(metal, '#ffffff', 0.35), { rx: h * 0.05 });
        [0.01, 0.99].forEach(function (x) { R(w * x - h * 0.3, 0, h * 0.6, h, mockyVisualMix(metal, '#000000', 0.2), { rx: h * 0.15 }); });
        return true;
      }
      if (m === 'sky') {
        var cloud2 = mockyVisualMix(ground, nat('#d9e6ee'), 0.7), cloudE = mockyVisualMix(cloud2, ink, 0.08), grass = nat('#cfe0c4'), grassD = nat('#9fbf8f');
        C(w * 0.93, h * 0.1, Math.min(w, h) * 0.06, nat('#f6dfa6'), { fillOpacity: 0.6 }); C(w * 0.93, h * 0.1, Math.min(w, h) * 0.04, nat('#f1c85a'));
        [[0.12, 0.2, 1], [0.48, 0.12, 0.8], [0.74, 0.32, 1.1], [0.3, 0.46, 0.7]].forEach(function (q) {
          var r = Math.min(w, h) * 0.045 * q[2], x = w * q[0], y = h * q[1];
          P('M' + F(x - r * 2.2) + ' ' + F(y) + 'a' + F(r * 0.9) + ' ' + F(r * 0.9) + ' 0 0 1 ' + F(r * 1.4) + ' ' + F(-r * 0.6) + 'a' + F(r * 1.1) + ' ' + F(r * 1.1) + ' 0 0 1 ' + F(r * 2) + ' ' + F(-r * 0.2) + 'a' + F(r * 0.8) + ' ' + F(r * 0.8) + ' 0 0 1 ' + F(r * 1.2) + ' ' + F(r * 0.8) + 'Z', cloud2, { stroke: cloudE, strokeWidth: 0.8 });
        });
        [[0.62, 0.2], [0.66, 0.24]].forEach(function (q) { var s4 = Math.min(w, h) * 0.012; L('M' + F(w * q[0] - s4) + ' ' + F(h * q[1]) + 'q' + F(s4 * 0.5) + ' ' + F(-s4 * 0.6) + ' ' + F(s4) + ' 0q' + F(s4 * 0.5) + ' ' + F(-s4 * 0.6) + ' ' + F(s4) + ' 0', mockyVisualMix(ink, ground, 0.4), 1); });
        P('M0 ' + F(h) + 'V' + F(h * 0.93) + 'Q' + F(w * 0.25) + ' ' + F(h * 0.86) + ' ' + F(w * 0.5) + ' ' + F(h * 0.93) + 'T' + F(w) + ' ' + F(h * 0.91) + 'V' + F(h) + 'Z', grass);
        var tf = ''; for (var tx3 = w * 0.03; tx3 < w; tx3 += w * 0.045) tf += 'M' + F(tx3) + ' ' + F(h * 0.985) + 'l' + F(-w * 0.004) + ' ' + F(-h * 0.03) + 'M' + F(tx3) + ' ' + F(h * 0.985) + 'l' + F(w * 0.005) + ' ' + F(-h * 0.025);
        L(tf, grassD, 1.2);
        return true;
      }
      if (m === 'kite') {
        var S5 = w, kc2 = c, kD = sh, kL = lt, kT = [S5 * 0.5, S5 * 0.02], kR = [S5 * 0.96, S5 * 0.4], kB = [S5 * 0.5, S5 * 1.12], kLf = [S5 * 0.04, S5 * 0.4], kM = [S5 * 0.5, S5 * 0.4];
        var tri = function (a, b, col) { P('M' + F(a[0]) + ' ' + F(a[1]) + 'L' + F(b[0]) + ' ' + F(b[1]) + 'L' + F(kM[0]) + ' ' + F(kM[1]) + 'Z', col); };
        var sx3 = (nd.dx != null ? nd.dx : S5 * 0.5);
        L('M' + F(kM[0]) + ' ' + F(kM[1]) + 'Q' + F((kM[0] + sx3) / 2 + S5 * 0.25) + ' ' + F((kM[1] + h) / 2) + ' ' + F(sx3) + ' ' + F(h - h * 0.01), mockyVisualMix(ink, ground, 0.4), 0.9);
        var tail = 'M' + F(kB[0]) + ' ' + F(kB[1]), tl2 = Math.min(h - kB[1] - S5 * 0.1, S5 * 1.1);
        for (var tq4 = 1; tq4 <= 6; tq4++) tail += 'Q' + F(kB[0] + (tq4 % 2 ? 1 : -1) * S5 * 0.14) + ' ' + F(kB[1] + tl2 * (tq4 - 0.5) / 6) + ' ' + F(kB[0]) + ' ' + F(kB[1] + tl2 * tq4 / 6);
        L(tail, mockyVisualMix(ink, ground, 0.35), 0.9);
        tri(kT, kR, kc2); tri(kR, kB, kD); tri(kB, kLf, kc2); tri(kLf, kT, kL);
        L('M' + F(kT[0]) + ' ' + F(kT[1]) + 'L' + F(kB[0]) + ' ' + F(kB[1]) + 'M' + F(kLf[0]) + ' ' + F(kLf[1]) + 'L' + F(kR[0]) + ' ' + F(kR[1]), mockyVisualMix(wood, ink, 0.15), Math.max(1, S5 * 0.02));
        C(kM[0], kM[1] + S5 * 0.1, S5 * 0.17, pl, { fillOpacity: 0.92 });
        for (var bw6 = 1; bw6 <= 3; bw6++) {
          var by3 = kB[1] + tl2 * bw6 * 2 / 6, bs2 = S5 * 0.07, bcol = tone((k || 0) + bw6);
          P('M' + F(kB[0]) + ' ' + F(by3) + 'l' + F(-bs2) + ' ' + F(-bs2 * 0.6) + 'v' + F(bs2 * 1.2) + 'Z', bcol); P('M' + F(kB[0]) + ' ' + F(by3) + 'l' + F(bs2) + ' ' + F(-bs2 * 0.6) + 'v' + F(bs2 * 1.2) + 'Z', bcol);
        }
        return true;
      }
      if (m === 'ring-pole') {
        var rpW = wood, t0 = nd.top || 0.12, b0 = nd.bot || 0.9;
        el(0.5, 0.995, 0.46, 0.012, shadowC);
        rr(0.46, t0 - 0.05, 0.54, b0, rpW, { rx: w * 0.02 }); rr(0.46, t0 - 0.05, 0.48, b0, woodLt);
        C(w * 0.5, h * (t0 - 0.06), Math.min(w * 0.12, h * 0.05), accent); C(w * 0.47, h * (t0 - 0.075), Math.min(w * 0.04, h * 0.017), '#ffffff', { fillOpacity: 0.5 });
        P('M' + pt([0.04, 0.99]) + 'Q' + pt([0.06, b0 - 0.005]) + ' ' + pt([0.3, b0]) + 'H' + F(w * 0.7) + 'Q' + pt([0.94, b0 - 0.005]) + ' ' + pt([0.96, 0.99]) + 'Z', mockyVisualMix(wood, accent, 0.15));
        rr(0.04, 0.975, 0.96, 0.995, woodSh, { rx: h * 0.006 });
        return true;
      }
      if (m === 'stack-ring') {
        rr(0, 0.06, 1, 0.98, sh, { rx: h * 0.46 });
        rr(0, 0.02, 1, 0.92, c, { rx: h * 0.45 });
        rr(0.08, 0.1, 0.7, 0.34, lt, { rx: h * 0.12, fillOpacity: 0.7 });
        el(0.5, 0.1, Math.min(0.1, 0.06 * (1 / Math.max(0.3, w / (h * 6)))), 0.06, mockyVisualMix(c, '#000000', 0.35));
        return true;
      }
      if (m === 'tractor') {
        // A farm tractor facing its way, pulling the trailers: the grille and
        // its headlight, the front weights, the bonnet with its vents, the
        // exhaust and its flap, the cab — roof, pillars, glass, the seat and
        // the wheel inside, its steps — the mudguards, and lugged tyres on
        // yellow rims with their bolts.
        var tc2 = mockyVisualMix(nat('#c84a3a'), accent, 0.25), tcD = mockyVisualMix(tc2, '#000000', 0.25), tcL = mockyVisualMix(tc2, '#ffffff', 0.25), tire2 = mockyVisualMix(ink, ground, 0.1), tireL = mockyVisualMix(tire2, '#ffffff', 0.18), glass3 = mockyVisualMix(nat('#bcdbe6'), ground, 0.15), rim = nat('#e8c25a'), rimD = mockyVisualMix(rim, '#000000', 0.25), frame = mockyVisualMix(ink, ground, 0.25);
        var rw = Math.min(w * 0.22, h * 0.34), fwR = rw * 0.56, rwx = w * 0.72, rwy = h - rw - h * 0.005, fwx = w * 0.19, fwy = h - fwR - h * 0.005;
        el(0.55, 0.99, 0.45, 0.02, shadowC);
        rr(0.86, 0.62, 1.02, 0.665, metal); C(w * 1.0, h * 0.642, h * 0.022, metal);
        rr(0.08, 0.68, 0.62, 0.75, frame);
        // the cab
        P('M' + pt([0.47, 0.07]) + 'H' + F(w * 0.93) + 'Q' + pt([0.96, 0.07]) + ' ' + pt([0.96, 0.1]) + 'V' + F(h * 0.125) + 'H' + F(w * 0.47) + 'Z', tcD);
        rr(0.47, 0.07, 0.96, 0.085, tcL);
        pg([[0.555, 0.125], [0.88, 0.125], [0.88, 0.46], [0.585, 0.46]], glass3);
        rr(0.73, 0.22, 0.79, 0.46, mockyVisualMix(ink, ground, 0.35), { rx: w * 0.012 });
        L('M' + pt([0.63, 0.46]) + 'L' + pt([0.665, 0.33]), frame, Math.max(1.2, w * 0.01));
        kids.push(e('ellipse', { key: 'stw', cx: w * 0.665, cy: h * 0.325, rx: w * 0.035, ry: h * 0.012, fill: 'none', stroke: frame, strokeWidth: Math.max(1, w * 0.008), transform: 'rotate(-20 ' + F(w * 0.665) + ' ' + F(h * 0.325) + ')' }));
        P('M' + pt([0.6, 0.135]) + 'L' + pt([0.68, 0.135]) + 'L' + pt([0.61, 0.32]) + 'Z', '#ffffff', { fillOpacity: 0.45 });
        P('M' + pt([0.72, 0.135]) + 'L' + pt([0.75, 0.135]) + 'L' + pt([0.7, 0.24]) + 'Z', '#ffffff', { fillOpacity: 0.3 });
        pg([[0.52, 0.125], [0.555, 0.125], [0.585, 0.46], [0.55, 0.46]], tcD);
        rr(0.865, 0.125, 0.9, 0.62, tcD);
        ln([[0.72, 0.125], [0.72, 0.46]], tcD, Math.max(1.2, w * 0.008));
        // the body under the cab, the fuel tank, the steps
        rr(0.5, 0.45, 0.92, 0.62, tc2, { rx: h * 0.02 }); rr(0.5, 0.45, 0.92, 0.48, tcL, { rx: h * 0.01 });
        rr(0.73, 0.5, 0.77, 0.52, tcD, { rx: 1 });
        rr(0.53, 0.52, 0.66, 0.6, mockyVisualMix(tc2, '#000000', 0.12), { rx: h * 0.02 }); C(w * 0.56, h * 0.52, Math.max(1.5, w * 0.012), metal);
        [0.64, 0.7].forEach(function (y) { rr(0.6, y, 0.68, y + 0.018, metal); }); ln([[0.6, 0.62], [0.6, 0.72]], metal, 1); ln([[0.68, 0.62], [0.68, 0.72]], metal, 1);
        // the bonnet, its vents, the grille and the lamp, the weights in front
        rr(0.0, 0.6, 0.06, 0.73, frame, { rx: h * 0.01 });
        var wt = ''; for (var wq = 1; wq < 4; wq++) wt += 'M' + F(w * (0.015 * wq)) + ' ' + F(h * 0.61) + 'V' + F(h * 0.72); L(wt, mockyVisualMix(frame, '#ffffff', 0.25), 0.8);
        P('M' + pt([0.05, 0.47]) + 'Q' + pt([0.05, 0.42]) + ' ' + pt([0.1, 0.42]) + 'H' + F(w * 0.53) + 'V' + F(h * 0.7) + 'H' + F(w * 0.07) + 'Q' + pt([0.05, 0.7]) + ' ' + pt([0.05, 0.67]) + 'Z', tc2);
        P('M' + pt([0.06, 0.45]) + 'Q' + pt([0.07, 0.43]) + ' ' + pt([0.1, 0.43]) + 'H' + F(w * 0.53) + 'V' + F(h * 0.47) + 'H' + F(w * 0.06) + 'Z', tcL);
        rr(0.07, 0.66, 0.53, 0.7, tcD);
        var vents = ''; for (var vq = 0; vq < 4; vq++) vents += 'M' + F(w * 0.3) + ' ' + F(h * (0.52 + vq * 0.033)) + 'h' + F(w * 0.14); L(vents, tcD, Math.max(1, h * 0.012));
        rr(0.035, 0.48, 0.075, 0.66, frame, { rx: w * 0.008 });
        var grill = ''; for (var gq5 = 0; gq5 < 6; gq5++) grill += 'M' + F(w * 0.04) + ' ' + F(h * (0.5 + gq5 * 0.027)) + 'h' + F(w * 0.03); L(grill, mockyVisualMix(frame, '#ffffff', 0.3), 0.8);
        rr(0.09, 0.47, 0.16, 0.51, nat('#f6e3a0'), { rx: h * 0.01, stroke: frame, strokeWidth: 0.8 });
        // the exhaust, its flap, a puff
        rr(0.22, 0.17, 0.245, 0.43, metal); rr(0.215, 0.36, 0.25, 0.43, mockyVisualMix(metal, '#000000', 0.2));
        pg([[0.215, 0.17], [0.27, 0.14], [0.27, 0.155], [0.245, 0.175]], mockyVisualMix(metal, '#000000', 0.25));
        [[0.2, 0.09, 0.035], [0.15, 0.04, 0.028], [0.1, 0.01, 0.02]].forEach(function (q) { C(w * q[0], h * q[1], Math.min(w, h) * q[2], mockyVisualMix(ground, ink, 0.1)); });
        // the wheels: lugged tyres, yellow rims, bolts
        [[rwx, rwy, rw, 20], [fwx, fwy, fwR, 14]].forEach(function (q) {
          var cx7 = q[0], cy7 = q[1], r7 = q[2], lugs = '';
          C(cx7, cy7, r7, tire2);
          for (var lq = 0; lq < q[3]; lq++) { var a7 = lq * Math.PI * 2 / q[3], a8 = a7 + Math.PI / q[3] * 0.7; lugs += 'M' + F(cx7 + Math.cos(a7) * r7 * 0.8) + ' ' + F(cy7 + Math.sin(a7) * r7 * 0.8) + 'L' + F(cx7 + Math.cos(a8) * r7 * 1.01) + ' ' + F(cy7 + Math.sin(a8) * r7 * 1.01); }
          L(lugs, tireL, Math.max(1.5, r7 * 0.12));
          C(cx7, cy7, r7 * 0.74, mockyVisualMix(tire2, '#000000', 0.15));
          C(cx7, cy7, r7 * 0.6, rim); C(cx7, cy7, r7 * 0.6, 'none', { stroke: rimD, strokeWidth: Math.max(0.8, r7 * 0.04) });
          C(cx7, cy7, r7 * 0.3, rimD); C(cx7, cy7, r7 * 0.14, mockyVisualMix(rim, '#ffffff', 0.4));
          for (var bq7 = 0; bq7 < 6; bq7++) { var a9 = bq7 * Math.PI / 3; C(cx7 + Math.cos(a9) * r7 * 0.22, cy7 + Math.sin(a9) * r7 * 0.22, Math.max(0.6, r7 * 0.035), mockyVisualMix(rim, '#ffffff', 0.5)); }
          kids.push(e('ellipse', { key: 'hl' + cx7.toFixed(0), cx: cx7 - r7 * 0.25, cy: cy7 - r7 * 0.3, rx: r7 * 0.18, ry: r7 * 0.08, fill: '#ffffff', fillOpacity: 0.35, transform: 'rotate(-35 ' + F(cx7 - r7 * 0.25) + ' ' + F(cy7 - r7 * 0.3) + ')' }));
        });
        // the mudguards over them
        L('M' + F(rwx - rw * 1.12) + ' ' + F(rwy + rw * 0.05) + 'A' + F(rw * 1.12) + ' ' + F(rw * 1.12) + ' 0 0 1 ' + F(rwx + rw * 1.12) + ' ' + F(rwy + rw * 0.05), tc2, Math.max(3, rw * 0.16));
        L('M' + F(rwx - rw * 1.2) + ' ' + F(rwy + rw * 0.02) + 'A' + F(rw * 1.2) + ' ' + F(rw * 1.2) + ' 0 0 1 ' + F(rwx + rw * 1.2) + ' ' + F(rwy + rw * 0.02), tcD, Math.max(1, rw * 0.03));
        L('M' + F(fwx - fwR * 1.15) + ' ' + F(fwy - fwR * 0.1) + 'A' + F(fwR * 1.15) + ' ' + F(fwR * 1.15) + ' 0 0 1 ' + F(fwx + fwR * 1.15) + ' ' + F(fwy - fwR * 0.1), tc2, Math.max(2.5, fwR * 0.18));
        return true;
      }
      if (m === 'trailer') {
        var kk6 = (k || 0) % 4, tire3 = mockyVisualMix(ink, ground, 0.12), bodyC = c, bodyD = sh;
        rr(-0.02, 0.7, 0.12, 0.74, metal);
        if (kk6 === 0) {
          var hay = nat('#e2c06a'), hayD = mockyVisualMix(hay, '#000000', 0.18);
          [[0.2, 0.36], [0.46, 0.36], [0.72, 0.36], [0.33, 0.06], [0.59, 0.06]].forEach(function (q) { rr(q[0] - 0.12, q[1], q[0] + 0.12, q[1] + 0.3, hay, { rx: h * 0.04 }); ln([[q[0] - 0.12, q[1] + 0.1], [q[0] + 0.12, q[1] + 0.1]], hayD, 1); ln([[q[0] - 0.12, q[1] + 0.2], [q[0] + 0.12, q[1] + 0.2]], hayD, 1); });
        } else if (kk6 === 1) {
          [[0.1, 0.4], [0.37, 0.4], [0.64, 0.4], [0.24, 0.12], [0.51, 0.12]].forEach(function (q) { rr(q[0], q[1], q[0] + 0.25, q[1] + 0.27, wood, { stroke: woodSh, strokeWidth: 0.8 }); ln([[q[0], q[1] + 0.13], [q[0] + 0.25, q[1] + 0.13]], woodSh, 1); C(w * (q[0] + 0.08), h * (q[1] - 0.01), Math.min(w, h) * 0.04, nat('#d9534f')); C(w * (q[0] + 0.17), h * (q[1] - 0.01), Math.min(w, h) * 0.04, nat('#8fbf6a')); });
        } else if (kk6 === 2) {
          P('M' + pt([0.08, 0.4]) + 'Q' + pt([0.46, 0.0]) + ' ' + pt([0.92, 0.4]) + 'Z', nat('#e3bf6a'));
          var gr2 = ''; for (var gq3 = 0; gq3 < 40; gq3++) gr2 += 'M' + F(w * (0.16 + ((gq3 * 37) % 70) / 100)) + ' ' + F(h * (0.3 + ((gq3 * 23) % 10) / 100)) + 'h0.01';
          kids.push(e('path', { key: 'grain', d: gr2, stroke: nat('#b8913f'), strokeWidth: Math.max(1.5, h * 0.025), strokeLinecap: 'round' }));
        } else {
          [[0.2, 0.3, 0.13], [0.46, 0.3, 0.14], [0.74, 0.3, 0.12], [0.33, 0.1, 0.11], [0.6, 0.1, 0.12]].forEach(function (q) { var pc2 = nat('#e8843c'); el(q[0], q[1] + 0.06, q[2] * 1.1, q[2] * w / h * 0.9, pc2); L('M' + pt([q[0], q[1] - q[2] * w / h * 0.6]) + 'V' + F(h * (q[1] + 0.12)), mockyVisualMix(pc2, '#000000', 0.2), 0.8); rr(q[0] - 0.01, q[1] - q[2] * w / h * 0.9 + 0.04, q[0] + 0.01, q[1] - q[2] * w / h * 0.4, nat('#6c7d3a')); });
        }
        rr(0.06, 0.42, 0.96, 0.74, bodyC, { rx: h * 0.03 }); rr(0.06, 0.42, 0.96, 0.48, lt, { rx: h * 0.02 }); rr(0.06, 0.68, 0.96, 0.74, bodyD);
        var sl3 = ''; for (var sq5 = 1; sq5 < 6; sq5++) sl3 += 'M' + F(w * (0.06 + 0.9 * sq5 / 6)) + ' ' + F(h * 0.5) + 'V' + F(h * 0.67);
        L(sl3, bodyD, 1);
        var trR = Math.min(h * 0.2, w * 0.12);
        [0.3, 0.72].forEach(function (x) { C(w * x, h - trR, trR, tire3); C(w * x, h - trR, trR * 0.5, metal); C(w * x, h - trR, trR * 0.18, tire3); });
        return true;
      }
      if (m === 'silo') {
        var sil = mockyVisualMix(pl, metal, 0.35), silD = mockyVisualMix(sil, '#000000', 0.14), silL = mockyVisualMix(sil, '#ffffff', 0.35), roofH = Math.min(0.16, w * 0.4 / h);
        el(0.5, 0.995, 0.48, 0.01, shadowC);
        rr(0.1, roofH, 0.9, 0.995, sil); rr(0.7, roofH, 0.9, 0.995, silD); rr(0.14, roofH, 0.22, 0.995, silL);
        var cor = ''; for (var cq2 = roofH + 0.04; cq2 < 0.99; cq2 += 0.045) cor += 'M' + F(w * 0.1) + ' ' + F(h * cq2) + 'H' + F(w * 0.9);
        L(cor, mockyVisualMix(sil, ink, 0.18), 0.8);
        rr(0.1, roofH + 0.03, 0.9, roofH + 0.05, c);
        P('M' + pt([0.06, roofH + 0.01]) + 'L' + pt([0.5, 0.005]) + 'L' + pt([0.94, roofH + 0.01]) + 'Z', c); P('M' + pt([0.5, 0.005]) + 'L' + pt([0.94, roofH + 0.01]) + 'L' + pt([0.5, roofH + 0.01]) + 'Z', sh);
        rr(0.46, 0, 0.54, 0.02, sh);
        L('M' + pt([0.78, roofH + 0.03]) + 'V' + F(h * 0.99) + 'M' + pt([0.86, roofH + 0.03]) + 'V' + F(h * 0.99), mockyVisualMix(metal, '#000000', 0.25), Math.max(1, w * 0.015));
        var rung = ''; for (var rq2 = roofH + 0.06; rq2 < 0.98; rq2 += 0.035) rung += 'M' + F(w * 0.78) + ' ' + F(h * rq2) + 'H' + F(w * 0.86);
        L(rung, mockyVisualMix(metal, '#000000', 0.25), 0.8);
        rr(0.32, 0.84, 0.54, 0.995, silD, { stroke: mockyVisualMix(sil, ink, 0.3), strokeWidth: 0.8 });
        return true;
      }
      if (m === 'pegboard') {
        var tools = nd.tools || [], nt = tools.length || 1, pb = mockyVisualMix(nat('#cfae84'), ground, 0.1), pbD = mockyVisualMix(pb, '#000000', 0.22), paint = mockyVisualMix(pb, '#ffffff', 0.55), steel = mockyVisualMix(metal, '#ffffff', 0.2);
        R(w * 0.006, h * 0.012, w, h * 0.92, shadowC, { rx: h * 0.02 });
        R(0, 0, w * 0.994, h * 0.9, pb, { rx: h * 0.02 });
        var hl2 = '', hs = Math.min(w, h) * 0.045;
        for (var hx3 = hs * 0.8; hx3 < w * 0.99; hx3 += hs) for (var hy4 = hs * 0.8; hy4 < h * 0.89; hy4 += hs) hl2 += 'M' + F(hx3) + ' ' + F(hy4) + 'h0.01';
        kids.push(e('path', { key: 'pbh', d: hl2, stroke: pbD, strokeWidth: Math.max(1.4, hs * 0.18), strokeLinecap: 'round' }));
        R(0, h * 0.885, w * 0.994, h * 0.015, pbD);
        var slotW = w / nt;
        tools.forEach(function (tk, j) {
          var s6 = Math.min(slotW * 0.9, h * 0.8) / 100, ox = slotW * (j + 0.5) - 50 * s6, oy = h * 0.05, col4 = tone(j), colD = mockyVisualMix(col4, '#000000', 0.2);
          var parts = [];
          var A = function (tag, a) { parts.push([tag, a]); };
          if (tk === 'wrench') { A('path', { d: 'M38 4L44 16H56L62 4Q76 10 73 24Q69 33 58 34L56 90Q56 98 50 98Q44 98 44 90L42 34Q31 33 27 24Q24 10 38 4Z', fill: steel }); A('rect', { x: 44, y: 56, width: 12, height: 38, rx: 5, fill: col4 }); }
          else if (tk === 'hammer') { A('path', { d: 'M20 6H66Q74 6 78 14L82 22L70 20Q66 18 64 22H20Z', fill: steel }); A('rect', { x: 44, y: 20, width: 12, height: 78, rx: 5, fill: col4 }); A('rect', { x: 44, y: 70, width: 12, height: 28, rx: 5, fill: colD }); }
          else if (tk === 'screwdriver') { A('rect', { x: 47, y: 4, width: 6, height: 50, fill: steel }); A('path', { d: 'M47 4L50 0L53 4Z', fill: steel }); A('rect', { x: 40, y: 50, width: 20, height: 48, rx: 9, fill: col4 }); A('path', { d: 'M45 56V92M50 56V92M55 56V92', fill: 'none', stroke: colD, strokeWidth: 1.6 }); }
          else if (tk === 'pliers') { A('path', { d: 'M46 4L50 40L54 4Q58 20 56 40Z', fill: steel }); A('path', { d: 'M46 4Q42 20 44 40L50 40Z', fill: steel }); A('path', { d: 'M48 40Q40 70 32 96L40 98Q48 72 52 44Z', fill: col4 }); A('path', { d: 'M52 40Q60 70 68 96L60 98Q52 72 48 44Z', fill: colD }); A('circle', { cx: 50, cy: 41, r: 4, fill: steel }); }
          else if (tk === 'saw') { A('path', { d: 'M38 4H60L62 70H36Z', fill: steel }); var tz2 = 'M36 70'; for (var tq6 = 0; tq6 < 11; tq6++) tz2 += 'L' + (36 - (tq6 % 2 ? 3 : 0)) + ' ' + (70 - tq6 * 6.2); A('path', { d: tz2 + 'L38 4Z', fill: steel }); A('path', { d: 'M32 66H66Q70 66 70 70V96Q70 98 66 98H34Q30 98 30 94V70Q30 66 32 66ZM40 76V88H60V76Z', fill: col4, fillRule: 'evenodd' }); }
          else {
            // a tape measure: its case with the belt clip and the lock, the round face, and the yellow
            // blade pulled out and hanging, graduated, its metal hook at the end
            var blade = nat('#f2c94c'), bladeD = mockyVisualMix(blade, '#000000', 0.2), tick = mockyVisualMix(ink, ground, 0.1), marks = '', nums = [];
            A('path', { d: 'M30 10Q30 4 36 4H74Q86 4 86 16V58Q86 70 74 70H42Q30 70 30 58Z', fill: col4 });
            A('path', { d: 'M30 50H86V58Q86 70 74 70H42Q30 70 30 58Z', fill: colD });
            A('rect', { x: 80, y: 14, width: 9, height: 30, rx: 3, fill: mockyVisualMix(steel, '#000000', 0.15) });
            A('rect', { x: 44, y: 0, width: 16, height: 7, rx: 2.5, fill: colD });
            A('circle', { cx: 58, cy: 36, r: 21, fill: colD });
            A('circle', { cx: 58, cy: 36, r: 17, fill: steel });
            A('circle', { cx: 58, cy: 36, r: 6, fill: colD });
            A('circle', { cx: 58, cy: 36, r: 2.4, fill: steel });
            A('path', { d: 'M48 26Q53 21 60 21', fill: 'none', stroke: '#ffffff', strokeWidth: 2, strokeOpacity: 0.6 });
            A('rect', { x: 30, y: 64, width: 12, height: 31, fill: blade });
            A('rect', { x: 38.5, y: 64, width: 3.5, height: 31, fill: bladeD, fillOpacity: 0.45 });
            for (var mk = 0; mk < 11; mk++) { var my = 66 + mk * 2.7; marks += 'M30 ' + my.toFixed(1) + 'h' + (mk % 5 === 0 ? 7 : mk % 5 === 2 || mk % 5 === 3 ? 3 : 4.5); if (mk % 5 === 0) nums.push(my); }
            A('path', { d: marks, fill: 'none', stroke: tick, strokeWidth: 0.8 });
            nums.forEach(function (my) { A('rect', { x: 32, y: my + 0.8, width: 4, height: 2, fill: nat('#c84a3a') }); });
            A('rect', { x: 28, y: 60, width: 16, height: 5, rx: 1.5, fill: mockyVisualMix(colD, '#000000', 0.35) });
            A('path', { d: 'M27 94H45V99H27Z', fill: steel });
            A('path', { d: 'M27 94H45', fill: 'none', stroke: mockyVisualMix(steel, '#000000', 0.3), strokeWidth: 0.8 });
            A('circle', { cx: 33, cy: 92, r: 1, fill: mockyVisualMix(steel, '#000000', 0.3) });
            A('circle', { cx: 39, cy: 92, r: 1, fill: mockyVisualMix(steel, '#000000', 0.3) });
          }
          var out2 = parts.map(function (q, z) { return e(q[0], Object.assign({ key: 'o' + z }, q[1], { fill: paint, stroke: paint, strokeWidth: 7, strokeLinejoin: 'round' })); });
          var real = parts.map(function (q, z) { return e(q[0], Object.assign({ key: 'r' + z }, q[1])); });
          kids.push(e('g', { key: 'tool' + j, transform: 'translate(' + F(ox) + ' ' + F(oy) + ') scale(' + s6.toFixed(4) + ')' }, out2.concat(real)));
          C(slotW * (j + 0.5), oy - h * 0.005, Math.max(2, hs * 0.22), metal);
        });
        return true;
      }
      if (m === 'pipeline') {
        var nv = nd.valves || 3, tkF = nd.tank || 0.14, pipeC = mockyVisualMix(metal, '#ffffff', 0.3), pipeD = mockyVisualMix(pipeC, '#000000', 0.22), pipeL = mockyVisualMix(pipeC, '#ffffff', 0.45), py0 = 0.58, py1 = 0.72, slotP = (1 - tkF) / nv;
        el(0.5, 0.995, 0.5, 0.01, shadowC);
        rr(0.0, 0.72, 0.035, 0.99, pipeC); rr(0.0, 0.72, 0.012, 0.99, pipeL);
        rr(0, py0, 1 - tkF + 0.01, py1, pipeC); rr(0, py0, 1 - tkF + 0.01, py0 + 0.03, pipeL); rr(0, py1 - 0.03, 1 - tkF + 0.01, py1, pipeD);
        for (var fq3 = 0; fq3 <= nv; fq3++) { var fx3 = slotP * fq3; if (fq3 > 0 && fq3 < nv) { rr(fx3 - 0.008, py0 - 0.025, fx3 + 0.008, py1 + 0.025, pipeD, { rx: 1 }); } }
        for (var cv = 0; cv < nv; cv++) {
          var vx = slotP * (cv + 0.5), vc = tone(cv), vcD = mockyVisualMix(vc, '#000000', 0.2), wr = Math.min(w * slotP * 0.22, h * 0.13);
          rr(vx - 0.035, py0 - 0.04, vx + 0.035, py1 + 0.04, pipeD, { rx: h * 0.02 }); rr(vx - 0.03, py0 - 0.03, vx + 0.03, py1 + 0.03, mockyVisualMix(pipeC, vc, 0.2), { rx: h * 0.02 });
          rr(vx - 0.006, 0.3, vx + 0.006, py0 - 0.04, pipeD);
          var wcy = h * 0.26, wcx = w * vx;
          C(wcx, wcy, wr, 'none', { stroke: vc, strokeWidth: Math.max(2, wr * 0.22) });
          var spk3 = ''; for (var sk2 = 0; sk2 < 4; sk2++) { var a6 = sk2 * Math.PI / 4 + Math.PI / 8; spk3 += 'M' + F(wcx - Math.cos(a6) * wr) + ' ' + F(wcy - Math.sin(a6) * wr) + 'L' + F(wcx + Math.cos(a6) * wr) + ' ' + F(wcy + Math.sin(a6) * wr); }
          L(spk3, vcD, Math.max(1.5, wr * 0.12)); C(wcx, wcy, wr * 0.22, vcD);
          var gx3 = w * (vx + slotP * 0.3), gy2 = h * 0.42, gr3 = Math.min(w * slotP * 0.1, h * 0.07);
          rr(vx + slotP * 0.3 - 0.004, 0.42, vx + slotP * 0.3 + 0.004, py0, pipeD);
          C(gx3, gy2, gr3, pl, { stroke: pipeD, strokeWidth: 1.2 }); L('M' + F(gx3) + ' ' + F(gy2) + 'L' + F(gx3 + gr3 * 0.6) + ' ' + F(gy2 - gr3 * 0.5), vc, 1.2);
          if (cv < nv - 1) { var ax = w * (vx + slotP * 0.55), ay = h * (py0 + py1) / 2, as = h * 0.03; L('M' + F(ax - as) + ' ' + F(ay - as) + 'L' + F(ax) + ' ' + F(ay) + 'L' + F(ax - as) + ' ' + F(ay + as), pipeL, Math.max(1.5, h * 0.012)); }
        }
        var tx4 = 1 - tkF;
        rr(tx4 + 0.01, 0.2, 0.995, 0.99, pipeC, { rx: w * 0.012 }); P('M' + pt([tx4 + 0.01, 0.22]) + 'Q' + pt([(tx4 + 1) / 2, 0.06]) + ' ' + pt([0.995, 0.22]) + 'Z', pipeC);
        rr(0.96, 0.2, 0.995, 0.99, pipeD); rr(tx4 + 0.02, 0.2, tx4 + 0.035, 0.99, pipeL);
        rr(tx4 + tkF * 0.35, 0.34, tx4 + tkF * 0.55, 0.9, mockyVisualMix(pl, ink, 0.08), { rx: w * 0.006 }); rr(tx4 + tkF * 0.37, 0.56, tx4 + tkF * 0.53, 0.88, nat('#7fb7d9'));
        [0.4, 0.6, 0.8].forEach(function (y) { ln([[tx4 + 0.012, y], [0.994, y]], pipeD, 0.8); });
        return true;
      }
      if (m === 'ppe') {
        var srt2 = nd.sort, fitP = { helmet: 1.3, goggles: 2, ears: 1, gloves: 0.8, vest: 0.86, boots: 1.1, mask: 1.2 }[srt2] || 1, pw3 = Math.min(w, h * fitP), ph3 = pw3 / fitP, px3 = (w - pw3) / 2, py3 = h - ph3;
        el(0.5, 0.995, Math.min(0.46, pw3 / w * 0.44), 0.015, shadowC);
        grp(function () {
          var Q = function (d, f, x) { kids.push(e('path', Object.assign({ key: 'k' + kids.length, d: d, fill: f }, x || {}))); };
          var Rr = function (x, y, ww, hh, f, x2) { kids.push(e('rect', Object.assign({ key: 'k' + kids.length, x: x, y: y, width: ww, height: hh, fill: f }, x2 || {}))); };
          var Cc = function (x, y, r, f, x2) { kids.push(e('circle', Object.assign({ key: 'k' + kids.length, cx: x, cy: y, r: r, fill: f }, x2 || {}))); };
          var Ll = function (d, col, sw) { kids.push(e('path', { key: 'k' + kids.length, d: d, fill: 'none', stroke: col, strokeWidth: sw, strokeLinecap: 'round', strokeLinejoin: 'round' })); };
          var H2 = 100 / fitP;
          if (srt2 === 'helmet') {
            Q('M12 ' + F(H2 * 0.78) + 'Q12 ' + F(H2 * 0.08) + ' 50 ' + F(H2 * 0.08) + 'Q88 ' + F(H2 * 0.08) + ' 88 ' + F(H2 * 0.78) + 'Z', c);
            Q('M42 ' + F(H2 * 0.09) + 'Q50 ' + F(H2 * 0.06) + ' 58 ' + F(H2 * 0.09) + 'L60 ' + F(H2 * 0.78) + 'H40Z', lt);
            Q('M18 ' + F(H2 * 0.5) + 'Q20 ' + F(H2 * 0.22) + ' 38 ' + F(H2 * 0.14), 'none', { stroke: '#ffffff', strokeOpacity: 0.45, strokeWidth: 3, strokeLinecap: 'round' });
            Rr(2, H2 * 0.74, 96, H2 * 0.14, sh, { rx: H2 * 0.07 }); Rr(2, H2 * 0.74, 96, H2 * 0.05, c, { rx: H2 * 0.03 });
            Rr(36, H2 * 0.46, 28, H2 * 0.14, pl, { rx: 2 });
          } else if (srt2 === 'goggles') {
            Rr(0, H2 * 0.4, 100, H2 * 0.18, mockyVisualMix(ink, ground, 0.3), { rx: 4 });
            Q('M8 ' + F(H2 * 0.2) + 'H92Q98 ' + F(H2 * 0.2) + ' 98 ' + F(H2 * 0.35) + 'V' + F(H2 * 0.7) + 'Q98 ' + F(H2 * 0.92) + ' 80 ' + F(H2 * 0.92) + 'Q62 ' + F(H2 * 0.92) + ' 56 ' + F(H2 * 0.72) + 'Q50 ' + F(H2 * 0.62) + ' 44 ' + F(H2 * 0.72) + 'Q38 ' + F(H2 * 0.92) + ' 20 ' + F(H2 * 0.92) + 'Q2 ' + F(H2 * 0.92) + ' 2 ' + F(H2 * 0.7) + 'V' + F(H2 * 0.35) + 'Q2 ' + F(H2 * 0.2) + ' 8 ' + F(H2 * 0.2) + 'Z', c);
            [[8, 44], [56, 44]].forEach(function (q) { Rr(q[0], H2 * 0.3, 36, H2 * 0.48, mockyVisualMix(nat('#bcdbe6'), ground, 0.1), { rx: H2 * 0.16 }); Q('M' + (q[0] + 6) + ' ' + F(H2 * 0.36) + 'l10 0l-10 ' + F(H2 * 0.24) + 'Z', '#ffffff', { fillOpacity: 0.5 }); });
          } else if (srt2 === 'ears') {
            Ll('M22 60Q22 8 50 8Q78 8 78 60', c, 9); Ll('M22 60Q22 8 50 8Q78 8 78 60', lt, 3);
            [[8, 22], [70, 22]].forEach(function (q) { Rr(q[0], 46, q[1], 46, c, { rx: 9 }); Rr(q[0] + (q[0] < 50 ? q[1] - 6 : 0), 50, 6, 38, mockyVisualMix(ink, ground, 0.25), { rx: 3 }); Rr(q[0] + 3, 50, 5, 20, lt, { rx: 2 }); });
          } else if (srt2 === 'gloves') {
            var glv = mockyVisualMix(nat('#e2b45c'), pl, 0.2), glvD = mockyVisualMix(glv, '#000000', 0.18);
            Q('M22 120V60Q14 50 8 40Q4 32 12 30Q18 30 24 42L28 48V18Q28 12 34 12Q40 12 40 18V42V10Q40 4 46 4Q52 4 52 10V42V14Q52 8 58 8Q64 8 64 14V46V24Q64 18 70 18Q76 18 76 24V76Q76 96 70 106V120Z', glv);
            Ll('M40 42V30M52 42V30M64 46V36', glvD, 1.6);
            Rr(20, 104, 52, 18, c, { rx: 3 }); Ll('M20 112H72', lt, 2);
          } else if (srt2 === 'vest') {
            var vst = mockyVisualMix(nat('#e9e14a'), c, 0.22), vstD = mockyVisualMix(vst, '#000000', 0.15), refl = mockyVisualMix(pl, metal, 0.4);
            Q('M10 26L30 4H40Q42 30 50 40Q58 30 60 4H70L90 26L86 50V112H14V50Z', vst);
            Q('M50 40V112H86V50L90 26L70 4H60Q58 30 50 40Z', vstD, { fillOpacity: 0.4 });
            [[0, 66], [0, 86]].forEach(function (q) { Rr(14, q[1], 72, 8, refl); });
            Rr(30, 4, 8, 62, refl); Rr(62, 4, 8, 62, refl);
            Ll('M50 40V112', mockyVisualMix(ink, ground, 0.3), 1.4);
          } else if (srt2 === 'boots') {
            var bt = mockyVisualMix(nat('#8a5a3a'), c, 0.25), btD = mockyVisualMix(bt, '#000000', 0.25), sole = mockyVisualMix(ink, ground, 0.15);
            Q('M14 6H50L54 52Q60 58 80 62Q96 66 96 80V84H6L10 40Z', bt);
            Q('M56 60Q72 62 84 66Q96 70 96 82H58Z', mockyVisualMix(metal, bt, 0.3));
            Rr(2, 82, 96, 9, sole, { rx: 3 }); Ll('M8 91H94', mockyVisualMix(sole, '#ffffff', 0.15), 1.6);
            Rr(12, 4, 40, 8, btD, { rx: 2 });
            Ll('M30 18L44 22M30 28L45 32M30 38L46 42', pl, 2);
            Rr(10, 46, 46, 6, c);
          } else {
            var msk = mockyVisualMix(pl, '#ffffff', 0.4);
            Ll('M10 30Q50 -4 90 30M10 56Q50 80 90 56', mockyVisualMix(ink, ground, 0.3), 2.4);
            Q('M30 20Q50 10 70 20Q80 40 70 64Q50 80 30 64Q20 40 30 20Z', msk, { stroke: mockyVisualMix(ground, ink, 0.25), strokeWidth: 1 });
            [[16, 50], [84, 50]].forEach(function (q) { Cc(q[0], q[1], 14, c); Cc(q[0], q[1], 9, sh); Cc(q[0], q[1], 4, lt); });
            Rr(42, 52, 16, 10, mockyVisualMix(ink, ground, 0.25), { rx: 3 });
          }
        }, 'translate(' + F(px3) + ' ' + F(py3) + ') scale(' + (pw3 / 100).toFixed(4) + ')');
        return true;
      }
      if (m === 'padlock') {
        var kk7 = k || 0, shk = metal, shkL = mockyVisualMix(metal, '#ffffff', 0.35), sw3 = Math.max(3, w * 0.12);
        el(0.5, 0.995, 0.4, 0.012, shadowC);
        P('M' + pt([0.24, 0.44]) + 'V' + F(h * 0.24) + 'A' + F(w * 0.26) + ' ' + F(w * 0.26) + ' 0 0 1 ' + pt([0.76, 0.24]) + 'V' + F(h * (kk7 === 1 ? 0.36 : 0.44)), 'none', { stroke: shk, strokeWidth: sw3, strokeLinecap: 'butt' });
        P('M' + pt([0.22, 0.42]) + 'V' + F(h * 0.24) + 'A' + F(w * 0.28) + ' ' + F(w * 0.28) + ' 0 0 1 ' + pt([0.4, 0.03]), 'none', { stroke: shkL, strokeWidth: Math.max(1, sw3 * 0.25), strokeLinecap: 'round' });
        rr(0.06, 0.4, 0.94, 0.98, c, { rx: w * 0.1 }); rr(0.74, 0.42, 0.94, 0.96, sh, { rx: w * 0.08 }); rr(0.1, 0.42, 0.9, 0.48, lt, { rx: w * 0.04 });
        var ir = Math.min(w * 0.3, h * 0.2);
        if (kk7 === 1) {
          C(w * 0.5, h * 0.62, ir * 0.78, pl);
          var tk2 = ''; for (var tq7 = 0; tq7 < 24; tq7++) { var a7 = tq7 * Math.PI / 12; tk2 += 'M' + F(w * 0.5 + Math.cos(a7) * ir * 0.78) + ' ' + F(h * 0.62 + Math.sin(a7) * ir * 0.78) + 'L' + F(w * 0.5 + Math.cos(a7) * ir * (tq7 % 2 ? 0.7 : 0.64)) + ' ' + F(h * 0.62 + Math.sin(a7) * ir * (tq7 % 2 ? 0.7 : 0.64)); }
          L(tk2, mockyVisualMix(pl, ink, 0.4), 0.8);
          pg([[0.47, 0.43], [0.53, 0.43], [0.5, 0.47]], accent);
        } else {
          C(w * 0.5, h * 0.62, ir * 0.68, pl);
        }
        if (kk7 === 0) { C(w * 0.5, h * 0.86, Math.min(w, h) * 0.035, mockyVisualMix(c, '#000000', 0.45)); rr(0.485, 0.86, 0.515, 0.92, mockyVisualMix(c, '#000000', 0.45)); }
        if (kk7 === 2) for (var wq = 0; wq < 4; wq++) { rr(0.2 + wq * 0.155, 0.83, 0.33 + wq * 0.155, 0.94, mockyVisualMix(metal, '#ffffff', 0.25), { rx: w * 0.015 }); L('M' + pt([0.215 + wq * 0.155, 0.86]) + 'H' + F(w * (0.315 + wq * 0.155)) + 'M' + pt([0.215 + wq * 0.155, 0.91]) + 'H' + F(w * (0.315 + wq * 0.155)), metal, 0.8); }
        return true;
      }
      if (m === 'instrument') {
        var srt3 = nd.sort, fitI = { guitar: 0.42, violin: 0.4, trumpet: 2, drum: 1.05, piano: 1.9, sax: 0.5 }[srt3] || 1, iw = Math.min(w, h * fitI), ih = iw / fitI, ix = (w - iw) / 2, iy = h - ih;
        var wd2 = mockyVisualMix(nat('#c98a4b'), c, 0.3), wdD = mockyVisualMix(wd2, '#000000', 0.3), wdL = mockyVisualMix(wd2, '#ffffff', 0.25), brass = mockyVisualMix(gold, c, 0.15), brassD = mockyVisualMix(brass, '#000000', 0.25), brassL = mockyVisualMix(brass, '#ffffff', 0.4);
        el(0.5, 0.995, Math.min(0.46, iw / w * 0.46), 0.012, shadowC);
        grp(function () {
          var Q2 = function (d, f, x) { kids.push(e('path', Object.assign({ key: 'k' + kids.length, d: d, fill: f }, x || {}))); };
          var R2 = function (x, y, ww, hh, f, x2) { kids.push(e('rect', Object.assign({ key: 'k' + kids.length, x: x, y: y, width: ww, height: hh, fill: f }, x2 || {}))); };
          var C2 = function (x, y, r, f, x2) { kids.push(e('circle', Object.assign({ key: 'k' + kids.length, cx: x, cy: y, r: r, fill: f }, x2 || {}))); };
          var L2 = function (d, col, sw) { kids.push(e('path', { key: 'k' + kids.length, d: d, fill: 'none', stroke: col, strokeWidth: sw, strokeLinecap: 'round', strokeLinejoin: 'round' })); };
          if (srt3 === 'guitar') {
            // the head with its six tuners, the nut, the fingerboard with its
            // frets and dots, the body of figure-of-eight with its binding,
            // the rosette round the sound hole, the scratch plate, the bridge
            // with its saddle and its pins, six strings.
            var top2 = mockyVisualMix(nat('#e2b479'), c, 0.18), topD = mockyVisualMix(top2, '#000000', 0.22), board = mockyVisualMix(wd2, ink, 0.55), cream = mockyVisualMix(pl, nat('#f1e2c4'), 0.5);
            Q2('M41 3Q50 -1 59 3L60 23H40Z', wdD); Q2('M44 6H56V20H44Z', mockyVisualMix(wdD, '#000000', 0.3));
            [6, 12, 18].forEach(function (y) { R2(34, y - 1.2, 8, 2.4, metal); R2(58, y - 1.2, 8, 2.4, metal); kids.push(e('ellipse', { key: 'k' + kids.length, cx: 33, cy: y, rx: 3.4, ry: 2.2, fill: cream })); kids.push(e('ellipse', { key: 'k' + kids.length, cx: 67, cy: y, rx: 3.4, ry: 2.2, fill: cream })); C2(46, y, 1.5, metal); C2(54, y, 1.5, metal); });
            R2(44, 22, 12, 98, board, { rx: 1 }); R2(43.5, 22, 13, 2.2, cream);
            var fr = '', fy2 = 24; for (var f2 = 0; f2 < 12; f2++) { fy2 += 9.2 - f2 * 0.42; fr += 'M44 ' + fy2.toFixed(1) + 'H56'; } L2(fr, metal, 0.7);
            [42.5, 58.9, 73.7, 86.9].forEach(function (y) { C2(50, y, 1.3, cream); });
            var gBody = 'M50 114C40 114 26 116 24 130C22 142 31 150 31 160C31 168 15 176 15 198C15 222 32 238 50 238C68 238 85 222 85 198C85 176 69 168 69 160C69 150 78 142 76 130C74 116 60 114 50 114Z';
            Q2(gBody, c); Q2(gBody, top2, { transform: 'translate(50 176) scale(0.95) translate(-50 -176)' });
            Q2(gBody, 'none', { stroke: cream, strokeWidth: 1.2, transform: 'translate(50 176) scale(0.95) translate(-50 -176)' });
            Q2('M70 126C78 138 70 150 70 160C80 174 84 196 80 212C76 226 66 234 56 236C70 228 79 214 79 198C79 180 65 170 65 160C65 150 74 140 70 126Z', '#000000', { fillOpacity: 0.1 });
            Q2('M56 166C64 165 70 171 68 180C66 188 58 188 55 181Z', mockyVisualMix(topD, ink, 0.35), { fillOpacity: 0.7 });
            C2(50, 155, 14.5, 'none', { stroke: c, strokeWidth: 1.6 }); C2(50, 155, 12.6, 'none', { stroke: cream, strokeWidth: 1 }); C2(50, 155, 11, mockyVisualMix(ink, ground, 0.12));
            R2(36, 197, 28, 7, wdD, { rx: 2.5 }); R2(40, 198, 20, 1.5, cream, { rx: 0.7 });
            [42.5, 45.5, 48.5, 51.5, 54.5, 57.5].forEach(function (x) { C2(x, 201.5, 0.9, cream); });
            var strs = ''; [0, 1, 2, 3, 4, 5].forEach(function (q) { strs += 'M' + (45 + q * 2).toFixed(1) + ' 23L' + (42.5 + q * 3).toFixed(1) + ' 199'; }); L2(strs, mockyVisualMix(pl, metal, 0.25), 0.5);
            C2(50, 236.5, 1.4, metal);
          } else if (srt3 === 'violin') {
            // the scroll and the pegbox with four pegs, the black fingerboard,
            // the body with its C-bouts and its corners, the purfling, two
            // f-holes, the bridge on its feet, the tailpiece and its fine
            // tuners, the chin rest, four strings.
            var ebony = mockyVisualMix(ink, ground, 0.1), cream2 = mockyVisualMix(pl, nat('#ead3a8'), 0.6), vBody = 'M50 92C62 92 80 94 80 112C80 126 74 134 69 138C66 146 66 160 69 168C78 172 86 182 86 200C86 224 68 236 50 236C32 236 14 224 14 200C14 182 22 172 31 168C34 160 34 146 31 138C26 134 20 126 20 112C20 94 38 92 50 92Z';
            C2(50, 7, 6.5, wdD); L2('M50 7m-4.2 0a4.2 4.2 0 1 1 4.2 4.2a2.6 2.6 0 1 1 -2.6 -2.6', wdL, 1.2);
            R2(45, 12, 10, 16, wdD, { rx: 2 }); R2(47, 14, 6, 12, mockyVisualMix(wdD, '#000000', 0.35), { rx: 1 });
            [15, 22].forEach(function (y, j) { kids.push(e('ellipse', { key: 'k' + kids.length, cx: j ? 59 : 41, cy: y, rx: 5, ry: 1.9, fill: ebony })); kids.push(e('ellipse', { key: 'k' + kids.length, cx: j ? 41 : 59, cy: y + 3.5, rx: 5, ry: 1.9, fill: ebony })); });
            R2(46, 26, 8, 70, wd2, { rx: 2 });
            Q2(vBody, wd2);
            Q2('M50 92C62 92 80 94 80 112C80 126 74 134 69 138C66 146 66 160 69 168C78 172 86 182 86 200C86 224 68 236 50 236Z', wdD, { fillOpacity: 0.3 });
            Q2('M30 104C26 112 28 122 34 126', 'none', { stroke: wdL, strokeWidth: 3, strokeLinecap: 'round', strokeOpacity: 0.5 });
            Q2('M24 190C22 204 26 216 34 224', 'none', { stroke: wdL, strokeWidth: 3.5, strokeLinecap: 'round', strokeOpacity: 0.45 });
            Q2(vBody, 'none', { stroke: mockyVisualMix(wdD, '#000000', 0.3), strokeWidth: 0.9, transform: 'translate(50 164) scale(0.94) translate(-50 -164)' });
            L2('M37 148C33 156 39 168 34 178M63 148C67 156 61 168 66 178', ebony, 2.4);
            C2(37, 148, 2, ebony); C2(34, 178, 2, ebony); C2(63, 148, 2, ebony); C2(66, 178, 2, ebony);
            L2('M34 163h4M62 163h4', ebony, 1.2);
            R2(45.5, 24, 9, 116, ebony, { rx: 2 }); R2(46, 24, 2, 116, '#ffffff', { fillOpacity: 0.12 });
            Q2('M46.5 180H53.5L56 224Q50 228 44 224Z', ebony); [47.5, 49.3, 50.7, 52.5].forEach(function (x) { C2(x, 184, 0.9, metal); });
            Q2('M41 160H59L57.5 167H54Q50 163.5 46 167H42.5Z', cream2); L2('M44 163.5H56', mockyVisualMix(cream2, '#000000', 0.25), 0.6);
            Q2('M28 212Q30 228 43 231L45 226Q36 223 34 212Z', ebony, { fillOpacity: 0.85 });
            var vs = ''; [0, 1, 2, 3].forEach(function (q) { vs += 'M' + (47.6 + q * 1.6).toFixed(1) + ' 24L' + (47.5 + q * 1.7).toFixed(1) + ' 181'; }); L2(vs, mockyVisualMix(pl, metal, 0.25), 0.5);
            C2(50, 235, 1.3, ebony);
          } else if (srt3 === 'trumpet') {
            Q2('M62 20Q80 16 98 4V46Q80 34 62 30Z', brass); Q2('M98 4V46', 'none', { stroke: brassD, strokeWidth: 2 });
            kids.push(e('ellipse', { key: 'k' + kids.length, cx: 97, cy: 25, rx: 3, ry: 21, fill: brassD }));
            R2(10, 21, 56, 8, brass, { rx: 4 }); R2(10, 21, 56, 2.5, brassL, { rx: 1 });
            L2('M22 29Q22 44 40 44H58Q66 44 66 36', brass, 6);
            [32, 42, 52].forEach(function (x) { R2(x - 3.5, 8, 7, 34, brass, { rx: 2 }); R2(x - 4.5, 4, 9, 6, brassD, { rx: 2 }); C2(x, 3, 3.5, pl, { stroke: brassD, strokeWidth: 1 }); });
            Q2('M2 22L12 23V27L2 28Z', brassD);
            R2(30, 30, 26, 4, c, { rx: 2 });
          } else if (srt3 === 'drum') {
            L2('M18 4L52 30M84 6L50 30', wdD, 3); C2(18, 4, 3, wdD); C2(84, 6, 3, wdD);
            R2(4, 26, 92, 56, c); R2(4, 26, 92, 56, 'none', { stroke: sh, strokeWidth: 0.8 });
            for (var dr2 = 0; dr2 < 8; dr2++) R2(8 + dr2 * 11.6, 28, 2.4, 52, metal);
            R2(2, 24, 96, 7, metal, { rx: 2 }); R2(2, 78, 96, 7, metal, { rx: 2 });
            kids.push(e('ellipse', { key: 'k' + kids.length, cx: 50, cy: 26, rx: 48, ry: 10, fill: mockyVisualMix(pl, '#ffffff', 0.4), stroke: metal, strokeWidth: 3 }));
            R2(8, 40, 22, 30, lt, { fillOpacity: 0.5 });
          } else if (srt3 === 'piano') {
            L2('M26 40L46 52M74 40L54 52M26 52L46 40M74 52L54 40', metal, 2.5);
            R2(0, 4, 100, 34, mockyVisualMix(ink, c, 0.25), { rx: 3 });
            R2(4, 8, 92, 6, mockyVisualMix(ink, ground, 0.3), { rx: 1 }); [12, 20, 28].forEach(function (x) { C2(x, 11, 1.8, c); }); R2(62, 9, 28, 4, mockyVisualMix(c, '#ffffff', 0.5), { rx: 1 });
            R2(4, 16, 92, 20, pl); var wk = ''; for (var kq = 1; kq < 15; kq++) wk += 'M' + F(4 + kq * 92 / 15) + ' 16V36'; L2(wk, mockyVisualMix(pl, ink, 0.3), 0.6);
            [1, 2, 4, 5, 6, 8, 9, 11, 12, 13].forEach(function (q) { R2(4 + q * 92 / 15 - 2.2, 16, 4.4, 12, mockyVisualMix(ink, ground, 0.1), { rx: 0.6 }); });
          } else {
            Q2('M58 2L64 4L60 20L54 18Z', mockyVisualMix(ink, ground, 0.2));
            L2('M58 18Q50 30 48 50V150Q48 186 70 186Q88 186 88 156V128', brass, 16);
            L2('M52 40V150Q52 178 70 178', brassL, 3);
            Q2('M80 130Q76 108 92 100Q102 116 96 130Z', brass); kids.push(e('ellipse', { key: 'k' + kids.length, cx: 86, cy: 114, rx: 9, ry: 14, fill: brassD, transform: 'rotate(30 86 114)' }));
            [60, 76, 92, 108, 124, 140].forEach(function (y, j) { C2(j % 2 ? 40 : 58, y, 4, pl, { stroke: brassD, strokeWidth: 1 }); });
            R2(44, 96, 10, 6, c, { rx: 2 });
          }
        }, 'translate(' + F(ix) + ' ' + F(iy) + ') scale(' + (iw / 100).toFixed(4) + ')');
        return true;
      }
      if (m === 'pedestal') {
        var mar = mockyVisualMix(pl, '#ffffff', 0.5), marD = mockyVisualMix(mar, ink, 0.1), kk8 = (k || 0) % 4;
        pg([[0.4, 0], [0.6, 0], [0.98, 0.52], [0.02, 0.52]], nat('#f6e7a1'), { fillOpacity: 0.22 });
        el(0.5, 0.995, 0.46, 0.012, shadowC);
        rr(0.12, 0.54, 0.88, 0.995, mar, { stroke: marD, strokeWidth: 0.8 }); rr(0.7, 0.55, 0.88, 0.995, marD);
        rr(0.07, 0.505, 0.93, 0.55, mar, { stroke: marD, strokeWidth: 0.8 });
        rr(0.3, 0.7, 0.7, 0.75, gold, { rx: 1 });
        var sc2 = c, scD = sh, scL = lt;
        if (kk8 === 0) {
          P('M' + pt([0.42, 0.14]) + 'H' + F(w * 0.58) + 'Q' + pt([0.56, 0.2]) + ' ' + pt([0.66, 0.28]) + 'Q' + pt([0.8, 0.38]) + ' ' + pt([0.62, 0.48]) + 'L' + pt([0.6, 0.505]) + 'H' + F(w * 0.4) + 'L' + pt([0.38, 0.48]) + 'Q' + pt([0.2, 0.38]) + ' ' + pt([0.34, 0.28]) + 'Q' + pt([0.44, 0.2]) + ' ' + pt([0.42, 0.14]) + 'Z', sc2);
            L('M' + pt([0.42, 0.18]) + 'Q' + pt([0.24, 0.18]) + ' ' + pt([0.3, 0.3]) + 'M' + pt([0.58, 0.18]) + 'Q' + pt([0.76, 0.18]) + ' ' + pt([0.7, 0.3]), sc2, Math.max(1.5, w * 0.03));
          rr(0.27, 0.32, 0.73, 0.37, pl, { fillOpacity: 0.8 }); L('M' + pt([0.3, 0.345]) + 'h' + F(w * 0.05) + 'm' + F(w * 0.04) + ' 0h' + F(w * 0.05) + 'm' + F(w * 0.04) + ' 0h' + F(w * 0.05) + 'm' + F(w * 0.04) + ' 0h' + F(w * 0.05), sc2, 1.2);
        } else if (kk8 === 1) {
          var mb = mockyVisualMix(pl, c, 0.3), mbD = mockyVisualMix(mb, '#000000', 0.15);
          P('M' + pt([0.2, 0.505]) + 'Q' + pt([0.2, 0.36]) + ' ' + pt([0.4, 0.34]) + 'H' + F(w * 0.6) + 'Q' + pt([0.8, 0.36]) + ' ' + pt([0.8, 0.505]) + 'Z', mb);
          rr(0.44, 0.28, 0.56, 0.36, mb);
          el(0.5, 0.2, 0.16, 0.1, mb); P('M' + pt([0.34, 0.18]) + 'Q' + pt([0.38, 0.08]) + ' ' + pt([0.5, 0.09]) + 'Q' + pt([0.64, 0.08]) + ' ' + pt([0.66, 0.2]) + 'Q' + pt([0.58, 0.14]) + ' ' + pt([0.5, 0.15]) + 'Q' + pt([0.4, 0.14]) + ' ' + pt([0.34, 0.18]) + 'Z', mbD);
          P('M' + pt([0.5, 0.1]) + 'L' + pt([0.66, 0.2]) + 'L' + pt([0.6, 0.3]) + 'L' + pt([0.5, 0.3]) + 'Z', mbD, { fillOpacity: 0.4 });
        } else if (kk8 === 2) {
          pg([[0.36, 0.505], [0.64, 0.505], [0.56, 0.34], [0.44, 0.34]], scD);
          C(w * 0.5, h * 0.24, Math.min(w * 0.22, h * 0.1), 'none', { stroke: sc2, strokeWidth: Math.max(3, Math.min(w * 0.12, h * 0.05)) });
          C(w * 0.44, h * 0.18, Math.min(w * 0.04, h * 0.015), scL);
        } else {
          L('M' + pt([0.5, 0.505]) + 'Q' + pt([0.36, 0.4]) + ' ' + pt([0.5, 0.34]) + 'T' + pt([0.5, 0.24]), scD, Math.max(2, w * 0.05));
          C(w * 0.5, h * 0.19, Math.min(w * 0.18, h * 0.075), sc2); C(w * 0.45, h * 0.17, Math.min(w * 0.06, h * 0.025), scL);
        }
        return true;
      }
      if (m === 'donation') {
        // An open cardboard box seen a little from above and from the left:
        // the back flap standing behind what fills it, the side flaps thrown
        // open with their creases and their corrugated edges, the front flap
        // folded down over the front, a strip of tape, the "this way up"
        // arrows on the side, and the heart sticker that carries the icon.
        var srt4 = nd.sort, box3 = mockyVisualMix(nat('#c9a06b'), ground, 0.05), boxD = mockyVisualMix(box3, '#000000', 0.2), boxDD = mockyVisualMix(box3, '#000000', 0.38), boxL = mockyVisualMix(box3, '#ffffff', 0.22), inner = mockyVisualMix(box3, '#ffffff', 0.12), crease = mockyVisualMix(box3, '#000000', 0.3), tape = mockyVisualMix(nat('#e9d3a6'), '#ffffff', 0.2);
        var corr = function (a, b, n2) { var d = 'M' + pt(a), dx = (b[0] - a[0]) / n2, dy = (b[1] - a[1]) / n2; for (var cq7 = 1; cq7 <= n2; cq7++) d += 'Q' + F(w * (a[0] + dx * (cq7 - 0.5))) + ' ' + F(h * (a[1] + dy * (cq7 - 0.5)) - (cq7 % 2 ? 1 : -1) * Math.min(w, h) * 0.008) + ' ' + F(w * (a[0] + dx * cq7)) + ' ' + F(h * (a[1] + dy * cq7)); L(d, boxL, Math.max(0.7, Math.min(w, h) * 0.008)); };
        el(0.48, 0.99, 0.46, 0.014, shadowC);
        // the back flap, its inside face towards us
        pg([[0.26, 0.42], [0.9, 0.42], [0.93, 0.16], [0.29, 0.16]], inner);
        pg([[0.26, 0.42], [0.9, 0.42], [0.905, 0.38], [0.265, 0.38]], boxD, { fillOpacity: 0.5 });
        corr([0.29, 0.16], [0.93, 0.16], 14);
        // the inside of the box
        pg([[0.06, 0.48], [0.72, 0.48], [0.9, 0.42], [0.26, 0.42]], boxDD);
        var cy5 = 0.44;
        if (srt4 === 'clothes') { [[0.2, 0.3, tone(1)], [0.36, 0.26, tone(2)], [0.54, 0.29, tone(3)]].forEach(function (q) { rr(q[0], q[1], q[0] + 0.24, cy5 + 0.02, q[2], { rx: h * 0.02 }); rr(q[0], q[1], q[0] + 0.24, q[1] + 0.03, mockyVisualMix(q[2], '#ffffff', 0.3), { rx: h * 0.01 }); }); }
        else if (srt4 === 'tins') { [0.22, 0.38, 0.54, 0.7].forEach(function (x, j) { rr(x - 0.01, 0.24 + (j % 2) * 0.04, x + 0.13, cy5 + 0.02, metal, { rx: w * 0.01 }); rr(x - 0.01, 0.3 + (j % 2) * 0.04, x + 0.13, 0.38 + (j % 2) * 0.02, tone(j + 1)); }); }
        else if (srt4 === 'books') { [[0.22, 0.2], [0.3, 0.24], [0.38, 0.18], [0.47, 0.26], [0.55, 0.22], [0.63, 0.2], [0.71, 0.27]].forEach(function (q, j) { rr(q[0], q[1], q[0] + 0.075, cy5 + 0.02, tone(j), { rx: 1 }); ln([[q[0] + 0.015, q[1] + 0.04], [q[0] + 0.06, q[1] + 0.04]], pl, 1); }); }
        else if (srt4 === 'toys') { C(w * 0.32, h * 0.3, Math.min(w, h) * 0.1, tone(1)); C(w * 0.32, h * 0.3, Math.min(w, h) * 0.04, pl); rr(0.46, 0.22, 0.62, cy5 + 0.02, tone(2), { rx: w * 0.02 }); rr(0.62, 0.28, 0.76, cy5 + 0.02, tone(3), { rx: w * 0.02 }); C(w * 0.36, h * 0.2, Math.min(w, h) * 0.035, tone(1)); C(w * 0.28, h * 0.2, Math.min(w, h) * 0.035, tone(1)); }
        else if (srt4 === 'bread') { [[0.3, -14], [0.46, -4], [0.62, 10]].forEach(function (q) { grp(function () { rr(q[0] - 0.05, 0.06, q[0] + 0.05, cy5 + 0.02, nat('#d9a35a'), { rx: w * 0.05 }); L('M' + pt([q[0] - 0.02, 0.12]) + 'l' + F(w * 0.04) + ' ' + F(-h * 0.02) + 'M' + pt([q[0] - 0.02, 0.2]) + 'l' + F(w * 0.04) + ' ' + F(-h * 0.02) + 'M' + pt([q[0] - 0.02, 0.28]) + 'l' + F(w * 0.04) + ' ' + F(-h * 0.02), nat('#a8743a'), 1.2); }, 'rotate(' + q[1] + ' ' + F(w * q[0]) + ' ' + F(h * cy5) + ')'); }); }
        else { [[0.24, 0.22, 0.12, tone(1)], [0.4, 0.26, 0.1, tone(2)], [0.54, 0.18, 0.1, pl], [0.68, 0.28, 0.1, tone(3)]].forEach(function (q) { rr(q[0], q[1], q[0] + q[2], cy5 + 0.02, q[3], { rx: w * 0.02 }); rr(q[0] + q[2] * 0.3, q[1] - 0.05, q[0] + q[2] * 0.7, q[1], metal, { rx: 1 }); }); }
        // the side of the box, in shade, its arrows
        pg([[0.72, 0.48], [0.9, 0.42], [0.9, 0.93], [0.72, 0.995]], boxD);
        ln([[0.72, 0.48], [0.72, 0.995]], crease, 1);
        [0.77, 0.83].forEach(function (x) { var yb = 0.62 - (x - 0.72) * 0.33; L('M' + pt([x, yb + 0.1]) + 'V' + F(h * yb) + 'M' + pt([x - 0.022, yb + 0.035]) + 'L' + pt([x, yb]) + 'L' + pt([x + 0.022, yb + 0.035]), boxDD, Math.max(1, w * 0.012)); });
        ln([[0.75, 0.75], [0.87, 0.71]], boxDD, Math.max(1, w * 0.01));
        // the front, the tape down it, the front flap folded over
        rr(0.06, 0.48, 0.72, 0.995, box3);
        rr(0.06, 0.48, 0.1, 0.995, boxL, { fillOpacity: 0.6 });
        rr(0.36, 0.5, 0.42, 0.995, tape, { fillOpacity: 0.75 });
        pg([[0.06, 0.48], [0.72, 0.48], [0.735, 0.565], [0.045, 0.565]], boxL);
        pg([[0.045, 0.565], [0.735, 0.565], [0.735, 0.575], [0.045, 0.575]], boxD);
        corr([0.045, 0.565], [0.735, 0.565], 16);
        ln([[0.06, 0.48], [0.72, 0.48]], crease, 1.2);
        rr(0.36, 0.48, 0.42, 0.565, tape, { fillOpacity: 0.85 });
        // the side flaps, thrown open
        pg([[0.06, 0.48], [0.26, 0.42], [0.13, 0.26], [-0.02, 0.33]], box3);
        pg([[0.06, 0.48], [0.26, 0.42], [0.2, 0.345], [0.03, 0.4]], boxL, { fillOpacity: 0.5 });
        ln([[0.06, 0.48], [0.26, 0.42]], crease, 1.2);
        corr([-0.02, 0.33], [0.13, 0.26], 7);
        pg([[0.72, 0.48], [0.9, 0.42], [1.0, 0.28], [0.84, 0.33]], boxD);
        pg([[0.72, 0.48], [0.9, 0.42], [0.95, 0.35], [0.78, 0.4]], boxDD, { fillOpacity: 0.35 });
        ln([[0.72, 0.48], [0.9, 0.42]], crease, 1.2);
        corr([0.84, 0.33], [1.0, 0.28], 7);
        var hr2 = Math.min(w * 0.14, h * 0.14), hcx = w * 0.39, hcy = h * 0.78;
        P('M' + F(hcx) + ' ' + F(hcy + hr2 * 0.95) + 'C' + F(hcx - hr2 * 1.6) + ' ' + F(hcy - hr2 * 0.1) + ' ' + F(hcx - hr2 * 0.9) + ' ' + F(hcy - hr2 * 1.3) + ' ' + F(hcx) + ' ' + F(hcy - hr2 * 0.55) + 'C' + F(hcx + hr2 * 0.9) + ' ' + F(hcy - hr2 * 1.3) + ' ' + F(hcx + hr2 * 1.6) + ' ' + F(hcy - hr2 * 0.1) + ' ' + F(hcx) + ' ' + F(hcy + hr2 * 0.95) + 'Z', pl, { stroke: c, strokeWidth: Math.max(1.5, hr2 * 0.12) });
        return true;
      }
      if (m === 'round-table') {
        var tb = wood, tbD = woodSh, tbL = woodLt, seats = nd.seats || [];
        C(w * 0.51, h * 0.52, w * 0.31, shadowC);
        seats.forEach(function (q, i) {
          var a8 = q[2], col5 = tone(i), sx4 = w * q[0], sy4 = h * q[1], sr3 = w * 0.072;
          var bx5 = w * (0.5 + Math.cos(a8) * 0.465), by5 = h * (0.5 + Math.sin(a8) * 0.465), perp = a8 + Math.PI / 2;
          kids.push(e('path', { key: 'bk' + i, d: 'M' + F(bx5 + Math.cos(perp) * sr3) + ' ' + F(by5 + Math.sin(perp) * sr3) + 'Q' + F(bx5 + Math.cos(a8) * sr3 * 0.4) + ' ' + F(by5 + Math.sin(a8) * sr3 * 0.4) + ' ' + F(bx5 - Math.cos(perp) * sr3) + ' ' + F(by5 - Math.sin(perp) * sr3), fill: 'none', stroke: col5, strokeWidth: Math.max(3, sr3 * 0.42), strokeLinecap: 'round' }));
          C(sx4, sy4, sr3, mockyVisualMix(pl, col5, 0.22), { stroke: col5, strokeWidth: Math.max(1.2, sr3 * 0.1) });
        });
        C(w * 0.5, h * 0.5, w * 0.3, tb); C(w * 0.5, h * 0.5, w * 0.3, 'none', { stroke: tbD, strokeWidth: Math.max(1.5, w * 0.008) });
        C(w * 0.5, h * 0.5, w * 0.22, 'none', { stroke: tbL, strokeWidth: 0.8 }); C(w * 0.5, h * 0.5, w * 0.12, 'none', { stroke: tbL, strokeWidth: 0.8 });
        P('M' + F(w * 0.26) + ' ' + F(h * 0.36) + 'A' + F(w * 0.28) + ' ' + F(w * 0.28) + ' 0 0 1 ' + F(w * 0.5) + ' ' + F(h * 0.22), 'none', { stroke: '#ffffff', strokeOpacity: 0.3, strokeWidth: Math.max(2, w * 0.012), strokeLinecap: 'round' });
        seats.forEach(function (q, i) {
          var a9 = q[2], px4 = w * (0.5 + Math.cos(a9) * 0.215), py4 = h * (0.5 + Math.sin(a9) * 0.215), deg = a9 * 180 / Math.PI + 90;
          kids.push(e('g', { key: 'pp' + i, transform: 'translate(' + F(px4) + ' ' + F(py4) + ') rotate(' + deg.toFixed(1) + ')' },
            e('rect', { x: -w * 0.03, y: -w * 0.04, width: w * 0.06, height: w * 0.08, fill: pl, stroke: mockyVisualMix(ground, ink, 0.2), strokeWidth: 0.6 }),
            e('path', { d: 'M' + F(-w * 0.018) + ' ' + F(-w * 0.02) + 'H' + F(w * 0.018) + 'M' + F(-w * 0.018) + ' 0H' + F(w * 0.012) + 'M' + F(-w * 0.018) + ' ' + F(w * 0.02) + 'H' + F(w * 0.016), stroke: mockyVisualMix(pl, ink, 0.3), strokeWidth: 0.7 }),
            e('circle', { cx: w * 0.05, cy: w * 0.01, r: w * 0.018, fill: tone(i), stroke: mockyVisualMix(ground, ink, 0.2), strokeWidth: 0.6 })));
        });
        C(w * 0.5, h * 0.5, w * 0.05, mockyVisualMix(pl, ink, 0.05)); [[0.49, 0.47], [0.52, 0.48], [0.5, 0.51], [0.47, 0.5], [0.53, 0.51]].forEach(function (q, j) { C(w * q[0], h * q[1], w * 0.018, [nat('#6c9f57'), nat('#e26d4f'), nat('#f2c95c'), nat('#8fbf6a'), accent][j]); });
        return true;
      }
      if (m === 'pillcell') {
        shadow();
        rr(0.04, 0.44, 0.96, 0.99, c, { rx: h * 0.05 });
        rr(0.04, 0.44, 0.96, 0.53, lt, { rx: h * 0.03 });
        rr(0.8, 0.5, 0.96, 0.99, sh, { rx: h * 0.04 });
        rr(0.12, 0.54, 0.84, 0.92, mockyVisualMix(c, '#ffffff', 0.6), { rx: h * 0.04 });
        rr(0.12, 0.54, 0.84, 0.6, mockyVisualMix(c, '#ffffff', 0.4));
        grp(function () { rr(0.18, 0.7, 0.5, 0.79, pl, { rx: h * 0.045 }); rr(0.34, 0.7, 0.5, 0.79, accent, { rx: h * 0.045 }); rr(0.34, 0.7, 0.4, 0.79, accent); }, 'rotate(-18 ' + F(w * 0.34) + ' ' + F(h * 0.745) + ')');
        C(w * 0.64, h * 0.8, Math.min(w, h) * 0.085, pl, o1);
        ln([[0.58, 0.8], [0.7, 0.8]], edge, 1);
        C(w * 0.5, h * 0.65, Math.min(w, h) * 0.05, mockyVisualMix(accent, '#ffffff', 0.4));
        pg([[0.04, 0.44], [0.96, 0.44], [0.88, 0.06], [0.12, 0.06]], lt);
        pg([[0.1, 0.4], [0.9, 0.4], [0.84, 0.11], [0.16, 0.11]], mockyVisualMix(lt, '#ffffff', 0.35));
        ln([[0.04, 0.44], [0.96, 0.44]], sh, Math.max(1.5, h * 0.015));
        C(w * 0.5, h * 0.25, Math.min(w, h) * 0.12, pl);
        return true;
      }
      if (m === 'monitor') {
        var scr = mockyVisualMix(ink, '#0b1a1f', 0.6), trace = nat('#8fd6a0'), beats = nd.beats || 3;
        el(0.5, 0.99, 0.3, 0.012, shadowC);
        rr(0.46, 0.84, 0.54, 0.95, metal); rr(0.38, 0.94, 0.62, 0.985, metal, { rx: h * 0.01 });
        rr(0, 0, 1, 0.86, mockyVisualMix(ink, ground, 0.35), { rx: h * 0.04 });
        rr(0.012, 0.03, 0.988, 0.83, scr, { rx: h * 0.025 });
        var gl = '';
        for (var gx = 1; gx < 24; gx++) gl += 'M' + F(w * (0.012 + 0.976 * gx / 24)) + ' ' + F(h * 0.03) + 'V' + F(h * 0.83);
        for (var gy = 1; gy < 8; gy++) gl += 'M' + F(w * 0.012) + ' ' + F(h * (0.03 + 0.8 * gy / 8)) + 'H' + F(w * 0.988);
        L(gl, mockyVisualMix(scr, trace, 0.14), 0.7);
        var hb0 = 0.56, trc = 'M' + F(w * 0.02) + ' ' + F(h * hb0);
        for (var bt = 0; bt < beats; bt++) {
          var x0 = (bt + 0.5) / beats, sp = Math.min(0.09, 0.4 / beats);
          [[-1, 0], [-0.75, -0.05], [-0.55, 0], [-0.25, 0], [-0.12, 0.08], [0, -0.44], [0.14, 0.16], [0.28, 0], [0.55, 0], [0.78, -0.07], [1, 0]].forEach(function (q) { trc += 'L' + F(w * Math.max(0.02, Math.min(0.98, x0 + q[0] * sp))) + ' ' + F(h * (hb0 + q[1])); });
        }
        trc += 'L' + F(w * 0.98) + ' ' + F(h * hb0);
        L(trc, mockyVisualMix(trace, scr, 0.55), Math.max(4, h * 0.03));
        L(trc, trace, Math.max(1.6, h * 0.01));
        for (var bt2 = 0; bt2 < beats; bt2++) C(w * (bt2 + 0.5) / beats, h * (hb0 - 0.44), Math.max(2.5, h * 0.02), tone(bt2));
        var hx = w * 0.03, hy = h * 0.07, hs = h * 0.045;
        P('M' + F(hx + hs) + ' ' + F(hy + hs * 1.7) + 'L' + F(hx) + ' ' + F(hy + hs * 0.6) + 'A' + F(hs * 0.5) + ' ' + F(hs * 0.5) + ' 0 0 1 ' + F(hx + hs) + ' ' + F(hy + hs * 0.25) + 'A' + F(hs * 0.5) + ' ' + F(hs * 0.5) + ' 0 0 1 ' + F(hx + hs * 2) + ' ' + F(hy + hs * 0.6) + 'Z', accent);
        rr(0.86, 0.07, 0.96, 0.1, trace); rr(0.88, 0.13, 0.96, 0.155, mockyVisualMix(trace, scr, 0.4)); rr(0.9, 0.18, 0.96, 0.205, mockyVisualMix(trace, scr, 0.4));
        C(w * 0.04, h * 0.93, h * 0.022, accent); C(w * 0.08, h * 0.93, h * 0.022, mockyVisualMix(ground, ink, 0.5));
        return true;
      }
      if (m === 'abacus') {
        var cnts = nd.counts || [], nr = cnts.length || 1, bead = Math.min(h * 0.84 / nr * 0.34, w * 0.034), pale = mockyVisualMix(ground, ink, 0.12);
        el(0.5, 0.995, 0.46, 0.012, shadowC);
        rr(0, 0.01, 0.07, 0.99, wood, { rx: w * 0.02 }); rr(0.93, 0.01, 1, 0.99, wood, { rx: w * 0.02 });
        rr(0.05, 0.01, 0.07, 0.99, woodSh); rr(0.98, 0.01, 1, 0.99, woodSh);
        rr(0.02, 0.02, 0.98, 0.07, woodSh, { rx: h * 0.01 }); rr(0.02, 0.92, 0.98, 0.97, woodSh, { rx: h * 0.01 });
        rr(0.02, 0.02, 0.98, 0.04, woodLt); rr(0.02, 0.92, 0.98, 0.935, woodLt);
        for (var ar2 = 0; ar2 < nr; ar2++) {
          var ry2 = h * (0.08 + 0.84 * (ar2 + 0.5) / nr), col = tone(ar2), colSh = mockyVisualMix(col, '#000000', 0.25), colLt = mockyVisualMix(col, '#ffffff', 0.4), cnt2 = cnts[ar2];
          L('M' + F(w * 0.07) + ' ' + F(ry2) + 'H' + F(w * 0.93), metal, Math.max(1.5, bead * 0.2));
          for (var bd = 0; bd < 10; bd++) {
            var onb = bd >= 10 - cnt2, bxp = onb ? w * 0.93 - bead * 1.9 * (10 - bd) + bead * 0.95 : w * 0.07 + bead * 1.9 * bd + bead * 0.95;
            kids.push(e('ellipse', { key: 'bd' + ar2 + '-' + bd, cx: bxp, cy: ry2, rx: bead * 0.92, ry: bead, fill: onb ? col : pale }));
            if (onb) {
              kids.push(e('ellipse', { key: 'bs' + ar2 + '-' + bd, cx: bxp, cy: ry2 + bead * 0.42, rx: bead * 0.78, ry: bead * 0.45, fill: colSh }));
              kids.push(e('ellipse', { key: 'bl' + ar2 + '-' + bd, cx: bxp - bead * 0.25, cy: ry2 - bead * 0.42, rx: bead * 0.35, ry: bead * 0.2, fill: colLt }));
            }
          }
        }
        return true;
      }
      if (m === 'diploma') {
        // A diploma: the sheet in its double border with a rosette at each
        // corner, the icon in a laurel wreath, the title and the lines of the
        // citation, two signatures, a seal with its ribbons — and the
        // diploma's rolled copy tied with a ribbon in front of it.
        var paper = mockyVisualMix(pl, nat('#f2e3c3'), 0.55), lineC = mockyVisualMix(paper, ink, 0.3), dark = mockyVisualMix(paper, ink, 0.62), laurel = mockyVisualMix(gold, c, 0.12), laurelD = mockyVisualMix(laurel, '#000000', 0.25);
        var seal = mockyVisualMix(nat('#c4473a'), c, 0.2), sealD = mockyVisualMix(seal, '#000000', 0.28), sealL = mockyVisualMix(seal, '#ffffff', 0.3), mm3 = Math.min(w, h);
        el(0.5, 0.985, 0.46, 0.015, shadowC);
        rr(0.1, 0.035, 0.95, 0.9, shadowC, { rx: 2 });
        rr(0.07, 0.015, 0.92, 0.88, paper);
        rr(0.1, 0.04, 0.89, 0.855, 'none', { stroke: c, strokeWidth: Math.max(2, w * 0.022) });
        rr(0.13, 0.065, 0.86, 0.83, 'none', { stroke: c, strokeWidth: Math.max(0.7, w * 0.006) });
        rr(0.142, 0.075, 0.848, 0.82, 'none', { stroke: mockyVisualMix(paper, c, 0.45), strokeWidth: 0.8, strokeDasharray: '2 2' });
        [[0.1, 0.04], [0.89, 0.04], [0.1, 0.855], [0.89, 0.855]].forEach(function (q) { C(w * q[0], h * q[1], mm3 * 0.04, c); C(w * q[0], h * q[1], mm3 * 0.018, paper); });
        var lwx = w * 0.5, lwy = h * 0.27, lwr = mm3 * 0.15;
        [-1, 1].forEach(function (sd) {
          L('M' + F(lwx + sd * lwr * 0.2) + ' ' + F(lwy + lwr * 1.02) + 'A' + F(lwr) + ' ' + F(lwr) + ' 0 0 ' + (sd < 0 ? 1 : 0) + ' ' + F(lwx + sd * lwr * 0.55) + ' ' + F(lwy - lwr * 0.85), laurelD, Math.max(0.8, mm3 * 0.008));
          for (var lf = 0; lf < 6; lf++) {
            var la = Math.PI / 2 + sd * (0.35 + lf * 0.4), lx = lwx + Math.cos(la) * lwr, ly = lwy + Math.sin(la) * lwr, deg = la * 180 / Math.PI + (sd < 0 ? -50 : 50);
            kids.push(e('ellipse', { key: 'lf' + sd + lf, cx: lx, cy: ly, rx: lwr * 0.26, ry: lwr * 0.1, fill: lf % 2 ? laurel : laurelD, transform: 'rotate(' + deg.toFixed(1) + ' ' + F(lx) + ' ' + F(ly) + ')' }));
          }
        });
        rr(0.26, 0.47, 0.74, 0.5, dark, { rx: h * 0.006 });
        [[0.2, 0.8, 0.55], [0.24, 0.76, 0.59], [0.3, 0.7, 0.63]].forEach(function (q) { ln([[q[0], q[2]], [q[1], q[2]]], lineC, 1); });
        ln([[0.17, 0.76], [0.42, 0.76]], lineC, 1);
        L('M' + pt([0.19, 0.745]) + 'c' + F(w * 0.03) + ' ' + F(-h * 0.04) + ' ' + F(w * 0.04) + ' ' + F(h * 0.01) + ' ' + F(w * 0.07) + ' ' + F(-h * 0.015) + 's' + F(w * 0.05) + ' ' + F(h * 0.02) + ' ' + F(w * 0.12) + ' ' + F(-h * 0.01), dark, Math.max(0.8, w * 0.006));
        var sx = w * 0.72, sy = h * 0.76, sr = mm3 * 0.095, burst = '';
        pg([[0.68, 0.78], [0.62, 0.95], [0.655, 0.92], [0.675, 0.96], [0.715, 0.8]], sealD);
        pg([[0.76, 0.78], [0.82, 0.95], [0.785, 0.92], [0.765, 0.96], [0.725, 0.8]], seal);
        for (var bq = 0; bq < 24; bq++) { var ba = bq * Math.PI / 12, br5 = bq % 2 ? sr * 0.86 : sr; burst += (bq ? 'L' : 'M') + F(sx + Math.cos(ba) * br5) + ' ' + F(sy + Math.sin(ba) * br5); }
        P(burst + 'Z', seal);
        C(sx, sy, sr * 0.66, sealL); C(sx, sy, sr * 0.52, seal);
        C(sx, sy, sr * 0.66, 'none', { stroke: sealD, strokeWidth: 0.8, strokeDasharray: '1.5 1.5' });
        C(sx - sr * 0.15, sy - sr * 0.15, sr * 0.15, '#ffffff', { fillOpacity: 0.35 });
        grp(function () {
          var rl = mockyVisualMix(paper, ink, 0.1), rlD = mockyVisualMix(paper, ink, 0.22), y0 = h * 0.86, rh = Math.min(h * 0.075, w * 0.1), x0 = w * 0.02, x1 = w * 0.5;
          R(x0, y0, x1 - x0, rh, rl, { rx: rh / 2 });
          R(x0, y0 + rh * 0.62, x1 - x0, rh * 0.38, rlD, { rx: rh * 0.19 });
          kids.push(e('ellipse', { key: 'rle', cx: x0 + rh * 0.3, cy: y0 + rh / 2, rx: rh * 0.3, ry: rh / 2, fill: paper, stroke: rlD, strokeWidth: 0.8 }));
          L('M' + F(x0 + rh * 0.3) + ' ' + F(y0 + rh * 0.5) + 'm' + F(-rh * 0.12) + ' 0a' + F(rh * 0.12) + ' ' + F(rh * 0.2) + ' 0 1 1 ' + F(rh * 0.12) + ' ' + F(rh * 0.2), rlD, 0.8);
          var tx2 = (x0 + x1) / 2 + rh * 0.4;
          R(tx2 - rh * 0.2, y0 - rh * 0.02, rh * 0.4, rh * 1.04, c);
          P('M' + F(tx2) + ' ' + F(y0 + rh * 0.5) + 'l' + F(-rh * 0.7) + ' ' + F(-rh * 0.45) + 'v' + F(rh * 0.9) + 'Z', c);
          P('M' + F(tx2) + ' ' + F(y0 + rh * 0.5) + 'l' + F(rh * 0.7) + ' ' + F(-rh * 0.45) + 'v' + F(rh * 0.9) + 'Z', sh);
          P('M' + F(tx2) + ' ' + F(y0 + rh * 0.6) + 'l' + F(-rh * 0.4) + ' ' + F(rh * 0.9) + 'l' + F(rh * 0.15) + ' ' + F(-rh * 0.12) + 'l' + F(rh * 0.12) + ' ' + F(rh * 0.14) + 'Z', c);
          P('M' + F(tx2) + ' ' + F(y0 + rh * 0.6) + 'l' + F(rh * 0.45) + ' ' + F(rh * 0.85) + 'l' + F(-rh * 0.16) + ' ' + F(-rh * 0.1) + 'l' + F(-rh * 0.1) + ' ' + F(rh * 0.15) + 'Z', sh);
          C(tx2, y0 + rh * 0.5, rh * 0.2, lt);
        }, 'rotate(-6 ' + F(w * 0.26) + ' ' + F(h * 0.9) + ')');
        return true;
      }
      if (m === 'notes') {
        // A pile of banknote bundles seen from a little above: the sheets'
        // edges along the front and the side, a paper band round each bundle,
        // and the note itself printed on top — not a stack of flat stripes.
        var nc = mockyVisualMix(c, nat('#a9c6a4'), 0.45), ncFace = mockyVisualMix(nc, '#ffffff', 0.42), ncSh = mockyVisualMix(nc, '#000000', 0.26), ncSide = mockyVisualMix(nc, '#000000', 0.12), ncEdge = mockyVisualMix(nc, '#ffffff', 0.6);
        var band = mockyVisualMix(pl, nat('#ecd3a4'), 0.7), bandSh = mockyVisualMix(band, '#000000', 0.16), nInk = mockyVisualMix(nc, ink, 0.55);
        var dX = w * 0.1, dY = Math.min(h * 0.24, w * 0.2), bW = w * 0.84, body = h - dY - h * 0.02;
        var nb = Math.max(1, Math.round(body / Math.max(8, w * 0.12))), bh0 = body / nb;
        var Q = function (q2, fill, extra) { P('M' + q2.map(function (q) { return F(q[0]) + ' ' + F(q[1]); }).join('L') + 'Z', fill, extra); };
        var jit = function (b) { return w * 0.02 + (((b * 37) % 5) - 2) * w * 0.007; };
        el(0.5, 0.99, 0.5, 0.02, shadowC);
        for (var bi = 0; bi < nb; bi++) {
          var y0 = h - h * 0.01 - bh0 * (bi + 1), x0 = jit(bi);
          Q([[x0 + bW, y0], [x0 + bW + dX, y0 - dY], [x0 + bW + dX, y0 - dY + bh0], [x0 + bW, y0 + bh0]], ncSide);
          R(x0, y0, bW, bh0, ncSh);
          var lns = '', sl = '';
          for (var li = 1; li < 6; li++) { var ly = y0 + bh0 * li / 6; lns += 'M' + F(x0 + 1) + ' ' + F(ly) + 'H' + F(x0 + bW - 1); sl += 'M' + F(x0 + bW + 1) + ' ' + F(ly - 1) + 'l' + F(dX - 2) + ' ' + F(-dY + 2); }
          L(lns, ncEdge, Math.max(0.5, bh0 * 0.05)); L(sl, mockyVisualMix(ncEdge, ncSide, 0.45), Math.max(0.5, bh0 * 0.045));
          // the band, round the front and the side of the bundle
          R(x0 + bW * 0.42, y0, bW * 0.14, bh0, band);
          R(x0 + bW * 0.42, y0 + bh0 * 0.8, bW * 0.14, bh0 * 0.2, bandSh);
          L('M' + F(x0) + ' ' + F(y0 + bh0) + 'H' + F(x0 + bW) + 'l' + F(dX) + ' ' + F(-dY), mockyVisualMix(ncSh, '#000000', 0.25), 0.8);
        }
        // the top of the pile: the note itself, in perspective
        var tY = h - h * 0.01 - bh0 * nb, tX = jit(nb - 1);
        var T = function (uu, vv) { return [tX + bW * uu + dX * vv, tY - dY * vv]; };
        Q([T(0, 0), T(1, 0), T(1, 1), T(0, 1)], ncFace, { stroke: ncSh, strokeWidth: 0.8 });
        Q([T(0.04, 0.14), T(0.96, 0.14), T(0.96, 0.86), T(0.04, 0.86)], 'none', { stroke: mockyVisualMix(ncFace, nInk, 0.45), strokeWidth: 0.8 });
        var gu = '';
        for (var gq = 0; gq < 3; gq++) {
          var gv = 0.32 + gq * 0.18, a0 = T(0.28, gv);
          gu += 'M' + F(a0[0]) + ' ' + F(a0[1]);
          for (var gs = 1; gs <= 8; gs++) { var a1 = T(0.28 + 0.1 * gs / 8 + 0.3 * gs / 8, gv + (gs % 2 ? 0.07 : -0.07)); gu += 'L' + F(a1[0]) + ' ' + F(a1[1]); }
        }
        L(gu, mockyVisualMix(ncFace, nInk, 0.32), 0.7);
        var cV = T(0.16, 0.5), cP = T(0.84, 0.5);
        kids.push(e('ellipse', { key: 'nv', cx: cV[0], cy: cV[1], rx: bW * 0.08, ry: dY * 0.3, fill: mockyVisualMix(ncFace, nc, 0.4), stroke: nInk, strokeWidth: Math.max(0.8, dY * 0.07) }));
        kids.push(e('ellipse', { key: 'np', cx: cP[0], cy: cP[1], rx: bW * 0.075, ry: dY * 0.32, fill: mockyVisualMix(ncFace, '#ffffff', 0.55), stroke: mockyVisualMix(ncFace, nInk, 0.4), strokeWidth: 0.7 }));
        Q([T(0.42, 0), T(0.56, 0), T(0.56, 1), T(0.42, 1)], band);
        Q([T(0.42, 0), T(0.56, 0), T(0.56, 0.12), T(0.42, 0.12)], bandSh);
        var bS = T(0.49, 0.55);
        C(bS[0], bS[1], Math.min(bW * 0.035, dY * 0.2), mockyVisualMix(band, c, 0.6));
        return true;
      }
      if (m === 'piggy') {
        var pk = mockyVisualMix(nat('#e3a3a3'), c, 0.25), pkSh = mockyVisualMix(pk, '#000000', 0.2), pkLt = mockyVisualMix(pk, '#ffffff', 0.35), mm2 = Math.min(w, h);
        el(0.5, 0.975, 0.38, 0.025, shadowC);
        rr(0.24, 0.7, 0.33, 0.96, pkSh, { rx: w * 0.02 }); rr(0.62, 0.7, 0.71, 0.96, pkSh, { rx: w * 0.02 });
        L('M' + F(w * 0.12) + ' ' + F(h * 0.5) + 'c' + F(-w * 0.06) + ' ' + F(-h * 0.02) + ' ' + F(-w * 0.07) + ' ' + F(-h * 0.12) + ' ' + F(-w * 0.02) + ' ' + F(-h * 0.13) + 'c' + F(w * 0.04) + ' ' + F(0) + ' ' + F(w * 0.03) + ' ' + F(h * 0.07) + ' ' + F(-w * 0.01) + ' ' + F(h * 0.06), pkSh, Math.max(1.5, w * 0.012));
        C(w * 0.48, h * 0.22, mm2 * 0.07, mockyVisualMix(c, gold, 0.6)); C(w * 0.48, h * 0.22, mm2 * 0.05, goldLt);
        el(0.48, 0.55, 0.38, 0.3, pk);
        el(0.5, 0.7, 0.32, 0.13, mockyVisualMix(pk, pkSh, 0.45));
        el(0.4, 0.4, 0.16, 0.07, pkLt);
        rr(0.3, 0.72, 0.39, 0.97, pk, { rx: w * 0.02 }); rr(0.55, 0.72, 0.64, 0.97, pk, { rx: w * 0.02 });
        el(0.86, 0.56, 0.075, 0.11, pkLt); C(w * 0.845, h * 0.54, mm2 * 0.016, pkSh); C(w * 0.875, h * 0.58, mm2 * 0.016, pkSh);
        pg([[0.64, 0.34], [0.7, 0.15], [0.77, 0.34]], pkSh);
        C(w * 0.72, h * 0.46, mm2 * 0.022, ink);
        rr(0.39, 0.26, 0.57, 0.3, mockyVisualMix(pkSh, '#000000', 0.35), { rx: h * 0.01 });
        return true;
      }
      if (m === 'coin') {
        var cg2 = mockyVisualMix(c, gold, 0.6), r3 = Math.min(w, h) / 2;
        C(w / 2, h / 2 + r3 * 0.07, r3 * 0.96, mockyVisualMix(cg2, '#000000', 0.25));
        C(w / 2, h / 2, r3 * 0.94, cg2);
        C(w / 2, h / 2, r3 * 0.72, mockyVisualMix(cg2, '#ffffff', 0.25));
        C(w / 2, h / 2, r3 * 0.72, 'none', { stroke: mockyVisualMix(cg2, '#000000', 0.25), strokeWidth: 1, strokeDasharray: '2 2' });
        kids.push(e('ellipse', { key: 'hl', cx: w * 0.38, cy: h * 0.34, rx: r3 * 0.22, ry: r3 * 0.12, fill: '#ffffff', fillOpacity: 0.5 }));
        return true;
      }
      if (m === 'fruit-tree') {
        var leaf = mockyVisualMix(nat('#7fae8a'), c, 0.12), leafSh = mockyVisualMix(leaf, '#000000', 0.22), leafLt = mockyVisualMix(leaf, '#ffffff', 0.28), mt = Math.min(w, h);
        el(0.5, 0.975, 0.42, 0.025, nat('#b9ceb8'));
        pg([[0.42, 0.98], [0.46, 0.62], [0.54, 0.62], [0.58, 0.98]], wood);
        pg([[0.52, 0.98], [0.54, 0.62], [0.56, 0.62], [0.58, 0.98]], woodSh);
        ln([[0.48, 0.7], [0.34, 0.52]], wood, Math.max(2, mt * 0.025)); ln([[0.53, 0.68], [0.68, 0.5]], wood, Math.max(2, mt * 0.025));
        [[0.5, 0.36, 0.3, leafSh], [0.28, 0.42, 0.2, leafSh], [0.72, 0.42, 0.2, leafSh], [0.5, 0.33, 0.28, leaf], [0.3, 0.38, 0.18, leaf], [0.7, 0.38, 0.18, leaf], [0.38, 0.2, 0.17, leaf], [0.62, 0.2, 0.17, leaf], [0.42, 0.22, 0.09, leafLt], [0.6, 0.26, 0.07, leafLt], [0.28, 0.34, 0.07, leafLt]].forEach(function (q) { C(w * q[0], h * q[1], mt * q[2], q[3]); });
        (nd.pts || []).forEach(function (q, i) {
          var fr = mt * 0.045, col = tone(i);
          L('M' + F(w * q[0]) + ' ' + F(h * q[1] - fr) + 'l' + F(fr * 0.3) + ' ' + F(-fr * 0.7), woodSh, 1.4);
          C(w * q[0], h * q[1], fr, col); C(w * q[0] - fr * 0.35, h * q[1] - fr * 0.35, fr * 0.3, mockyVisualMix(col, '#ffffff', 0.45));
        });
        return true;
      }
      if (m === 'planet') {
        // The Earth seen from space, so it cannot be read as anything else:
        // the oceans, the continents of the Atlantic side — Africa, Europe,
        // the bulge of South America, Greenland — deserts on the land, the
        // ice caps, clouds, the night side in shade and the thin blue air
        // around it; then a pin per item.
        var mp = Math.min(w, h), R0 = mp * 0.41, s9 = R0 / 40, ox9 = w / 2 - 50 * s9, oy9 = h / 2 - 50 * s9, cid9 = id + '-' + key + '-earth';
        var ocean = nat('#6fa9cc'), oceanD = nat('#4c88b3'), landC = nat('#8bb86a'), landD = nat('#6f9c55'), desert = nat('#dcc489'), air = nat('#bfe1ef');
        C(w / 2, h / 2, R0 * 1.09, mockyVisualMix(air, ground, 0.55));
        C(w / 2, h / 2, R0 * 1.035, mockyVisualMix(air, ground, 0.15));
        var at9 = kids.length;
        P('M0 0H100V100H0Z', ocean);
        P('M10 50A40 40 0 0 0 90 50A40 30 0 0 1 10 50Z', oceanD, { fillOpacity: 0.35 });
        P('M26 16C30 12 37 12 39 16C40 20 37 24 32 25C29 24 26 21 26 16Z', '#ffffff');
        P('M41 30C40 28 42 26 44 27C45 29 44 32 42 33Z', landC);
        P('M54 26C54 21 57 16 61 14C64 13 66 15 64 18C62 21 60 24 58 27Z', landD);
        P('M42 41C41 38 43 36 46 36L48 33C47 30 50 28 53 29L56 27C58 23 62 20 66 21L70 22C73 24 74 28 71 31C69 33 66 33 64 35C62 37 59 37 57 39C55 40 52 39 50 40C48 41 45 42 42 41Z', landC);
        P('M74 22C80 20 86 24 89 30C91 36 90 42 88 46C85 44 82 42 78 40C75 38 73 34 74 30Z', landD);
        P('M44 50C44 46 47 43 52 43L58 42C62 42 64 44 67 44L72 46C74 48 74 51 76 52L80 52C79 56 76 58 74 61C72 64 71 68 70 71C68 76 65 80 62 84C60 86 57 85 57 82C56 78 56 74 54 70C53 66 50 63 47 62C43 61 40 58 39 55C38 52 41 50 44 50Z', landC);
        P('M46 47C50 45 58 44 66 46C68 49 66 52 60 53C54 53 48 52 46 50Z', desert);
        P('M68 44C70 42 74 42 77 44L82 46C83 49 81 53 78 55C75 55 72 51 70 48Z', desert);
        P('M58 64C62 62 66 64 66 68C65 72 61 74 58 71Z', landD, { fillOpacity: 0.6 });
        kids.push(e('ellipse', { key: 'mdg', cx: 73, cy: 75, rx: 1.8, ry: 4, fill: landC, transform: 'rotate(20 73 75)' }));
        P('M12 54C17 52 24 54 28 57C31 59 32 62 30 66C28 70 26 74 24 80C22 84 20 86 18 84C17 78 15 72 13 66Z', landC);
        P('M16 58C20 57 24 59 25 62C23 65 19 66 17 63Z', landD, { fillOpacity: 0.7 });
        kids.push(e('ellipse', { key: 'icn', cx: 50, cy: 11, rx: 20, ry: 4.5, fill: '#ffffff' }));
        kids.push(e('ellipse', { key: 'ics', cx: 50, cy: 89.5, rx: 18, ry: 3.5, fill: '#ffffff' }));
        stroke('M18 38q6 -4 12 0t12 0M56 58q5 -3 10 0t9 1M28 74q7 -3 13 1M60 30q5 -2 10 0M34 52q4 -2 8 0', '#ffffff', 2.2, 0.75);
        P('M50 10A40 40 0 0 1 50 90A27 40 0 0 0 50 10Z', '#0b1a2a', { fillOpacity: 0.22, transform: 'rotate(-28 50 50)' });
        kids.push(e('ellipse', { key: 'shine', cx: 35, cy: 31, rx: 11, ry: 6, fill: '#ffffff', fillOpacity: 0.2, transform: 'rotate(-35 35 31)' }));
        var part9 = kids.splice(at9);
        kids.push(e('g', { key: 'earth', transform: 'translate(' + F(ox9) + ' ' + F(oy9) + ') scale(' + s9.toFixed(4) + ')' },
          e('defs', null, e('clipPath', { id: cid9 }, e('circle', { cx: 50, cy: 50, r: 40 }))),
          e('g', { clipPath: 'url(#' + cid9 + ')' }, part9),
          e('circle', { cx: 50, cy: 50, r: 40, fill: 'none', stroke: mockyVisualMix(air, '#ffffff', 0.4), strokeWidth: 1, strokeOpacity: 0.8 })));
        [[0.08, 0.12], [0.9, 0.2], [0.94, 0.78], [0.06, 0.86], [0.18, 0.04]].forEach(function (q) { var sz = mp * 0.012; L('M' + F(w * q[0] - sz) + ' ' + F(h * q[1]) + 'h' + F(sz * 2) + 'M' + F(w * q[0]) + ' ' + F(h * q[1] - sz) + 'v' + F(sz * 2), mockyVisualMix(ground, ink, 0.3), 0.9); });
        (nd.pts || []).forEach(function (q, i) {
          var px = w * q[0], py = h * q[1], pr = mp * 0.03, col = tone(i);
          kids.push(e('ellipse', { key: 'pps' + i, cx: px, cy: py, rx: pr * 0.6, ry: pr * 0.22, fill: '#000000', fillOpacity: 0.25 }));
          P('M' + F(px) + ' ' + F(py) + 'l' + F(-pr) + ' ' + F(-pr * 1.6) + 'a' + F(pr) + ' ' + F(pr) + ' 0 1 1 ' + F(pr * 2) + ' 0Z', col, { stroke: mockyVisualMix(col, '#000000', 0.3), strokeWidth: 0.8 });
          C(px, py - pr * 1.9, pr * 0.42, pl);
        });
        return true;
      }

      if (m === 'bowl') {
        el(0.5, 0.97, 0.42, 0.03, shadowC);
        el(0.5, 0.46, 0.38, 0.12, sh);
        for (var hp = 0; hp < 7; hp++) C(w * (0.22 + hp * 0.093), h * (0.44 - Math.sin(hp / 6 * Math.PI) * 0.16), Math.min(w * 0.075, h * 0.17), hp % 2 ? c : lt);
        P('M' + F(w * 0.06) + ' ' + F(h * 0.46) + 'H' + F(w * 0.94) + 'Q' + F(w * 0.9) + ' ' + F(h * 0.95) + ' ' + F(w * 0.5) + ' ' + F(h * 0.95) + 'Q' + F(w * 0.1) + ' ' + F(h * 0.95) + ' ' + F(w * 0.06) + ' ' + F(h * 0.46) + 'Z', pl, o1);
        rr(0.06, 0.44, 0.94, 0.51, mockyVisualMix(pl, ink, 0.08), { rx: h * 0.03 });
        L('M' + F(w * 0.15) + ' ' + F(h * 0.64) + 'Q' + F(w * 0.5) + ' ' + F(h * 0.74) + ' ' + F(w * 0.85) + ' ' + F(h * 0.64), c, Math.max(1.5, h * 0.05));
        kids.push(e('ellipse', { key: 'bh', cx: w * 0.26, cy: h * 0.62, rx: w * 0.04, ry: h * 0.1, fill: '#ffffff', fillOpacity: 0.45 }));
        return true;
      }
      if (m === 'pot') {
        var potC = mockyVisualMix(ink, ground, 0.3), potSh = mockyVisualMix(potC, '#000000', 0.3), potLt = mockyVisualMix(potC, '#ffffff', 0.25), soup = mockyVisualMix(accent, ground, 0.15);
        el(0.5, 0.98, 0.46, 0.02, shadowC);
        rr(0, 0.38, 0.1, 0.46, potSh, { rx: h * 0.02 }); rr(0.9, 0.38, 1, 0.46, potSh, { rx: h * 0.02 });
        P('M' + F(w * 0.08) + ' ' + F(h * 0.3) + 'H' + F(w * 0.92) + 'V' + F(h * 0.86) + 'Q' + F(w * 0.92) + ' ' + F(h * 0.97) + ' ' + F(w * 0.8) + ' ' + F(h * 0.97) + 'H' + F(w * 0.2) + 'Q' + F(w * 0.08) + ' ' + F(h * 0.97) + ' ' + F(w * 0.08) + ' ' + F(h * 0.86) + 'Z', potC);
        rr(0.74, 0.32, 0.88, 0.9, potSh, { rx: w * 0.03 });
        rr(0.13, 0.36, 0.19, 0.86, potLt, { rx: w * 0.02 });
        rr(0.04, 0.26, 0.96, 0.34, potSh, { rx: h * 0.03 });
        el(0.5, 0.29, 0.41, 0.035, soup);
        C(w * 0.38, h * 0.29, h * 0.015, mockyVisualMix(soup, '#ffffff', 0.4)); C(w * 0.6, h * 0.285, h * 0.012, mockyVisualMix(soup, '#ffffff', 0.4));
        [0.36, 0.5, 0.64].forEach(function (x) { L('M' + F(w * x) + ' ' + F(h * 0.22) + 'q' + F(w * 0.035) + ' ' + F(-h * 0.05) + ' 0 ' + F(-h * 0.1) + 'q' + F(-w * 0.035) + ' ' + F(-h * 0.05) + ' 0 ' + F(-h * 0.1), mockyVisualMix(ground, ink, 0.22), Math.max(1.5, w * 0.012)); });
        return true;
      }
      if (m === 'plate') {
        // A place set for one course, seen from a little above: a mat in the
        // item's colour, the napkin under the fork, the knife, a plate with a
        // filet of that colour — and a dish in the colours of FOOD, one per
        // course in turn: a soup, a main course, a tart, a salad, pasta, fish.
        var kk = (nd.item || 0) % 6, porc = mockyVisualMix(pl, '#ffffff', 0.55), porcSh = mockyVisualMix(pl, ink, 0.16), porcIn = mockyVisualMix(pl, ink, 0.05);
        var mat = mockyVisualMix(c, pl, 0.74), matLine = mockyVisualMix(c, pl, 0.45), silver = mockyVisualMix(metal, '#ffffff', 0.45), silverSh = mockyVisualMix(metal, '#ffffff', 0.1);
        var E = function (x, y, rx, ry, fill, extra) { kids.push(e('ellipse', Object.assign({ key: 'k' + kids.length, cx: x, cy: y, rx: rx, ry: ry, fill: fill }, extra || {}))); };
        var cx = w * 0.5, cy = h * 0.63, R0 = Math.min(w * 0.33, h * 0.46), S = 0.5, fy = R0 * S;
        // the mat, its stitched border
        pg([[0.07, 0.38], [0.93, 0.38], [0.99, 0.98], [0.01, 0.98]], mat);
        pg([[0.1, 0.41], [0.9, 0.41], [0.955, 0.95], [0.045, 0.95]], 'none', { stroke: matLine, strokeWidth: Math.max(0.8, w * 0.005), strokeDasharray: '3 3' });
        // the napkin, folded, and the fork on it
        pg([[0.04, 0.47], [0.19, 0.45], [0.215, 0.93], [0.05, 0.95]], c);
        pg([[0.04, 0.47], [0.19, 0.45], [0.193, 0.53], [0.043, 0.56]], lt);
        ln([[0.128, 0.46], [0.138, 0.94]], sh, 0.8);
        rr(0.114, 0.6, 0.134, 0.9, silverSh, { rx: w * 0.01 }); rr(0.11, 0.6, 0.128, 0.9, silver, { rx: w * 0.01 });
        P('M' + F(w * 0.094) + ' ' + F(h * 0.54) + 'Q' + F(w * 0.096) + ' ' + F(h * 0.62) + ' ' + F(w * 0.119) + ' ' + F(h * 0.62) + 'Q' + F(w * 0.142) + ' ' + F(h * 0.62) + ' ' + F(w * 0.144) + ' ' + F(h * 0.54) + 'Z', silver);
        L('M' + F(w * 0.097) + ' ' + F(h * 0.47) + 'V' + F(h * 0.56) + 'M' + F(w * 0.111) + ' ' + F(h * 0.465) + 'V' + F(h * 0.56) + 'M' + F(w * 0.127) + ' ' + F(h * 0.465) + 'V' + F(h * 0.56) + 'M' + F(w * 0.141) + ' ' + F(h * 0.47) + 'V' + F(h * 0.56), silver, Math.max(0.9, w * 0.006));
        // the knife
        rr(0.868, 0.66, 0.894, 0.93, silverSh, { rx: w * 0.012 });
        P('M' + F(w * 0.868) + ' ' + F(h * 0.67) + 'V' + F(h * 0.47) + 'Q' + F(w * 0.872) + ' ' + F(h * 0.44) + ' ' + F(w * 0.885) + ' ' + F(h * 0.45) + 'Q' + F(w * 0.9) + ' ' + F(h * 0.55) + ' ' + F(w * 0.892) + ' ' + F(h * 0.67) + 'Z', silver);
        L('M' + F(w * 0.874) + ' ' + F(h * 0.5) + 'V' + F(h * 0.65), mockyVisualMix(silver, '#ffffff', 0.6), 0.8);
        // the plate: its shadow, its rim, its coloured filet, its well
        E(cx + R0 * 0.05, cy + fy * 0.14, R0 * 1.01, fy * 1.02, mockyVisualMix(mat, '#000000', 0.12));
        E(cx, cy, R0, fy, porc, { stroke: porcSh, strokeWidth: 0.8 });
        E(cx, cy, R0 * 0.9, fy * 0.9, 'none', { stroke: c, strokeWidth: Math.max(1, R0 * 0.025) });
        E(cx, cy + fy * 0.04, R0 * 0.68, fy * 0.64, porcIn);
        E(cx, cy + fy * 0.07, R0 * 0.62, fy * 0.57, porc);
        L('M' + F(cx - R0 * 0.82) + ' ' + F(cy - fy * 0.42) + 'Q' + F(cx - R0 * 0.55) + ' ' + F(cy - fy * 0.92) + ' ' + F(cx - R0 * 0.05) + ' ' + F(cy - fy * 0.96), '#ffffff', Math.max(1, R0 * 0.03));
        var steam = false;
        if (kk === 0) {
          // a soup in a deep bowl: cream swirled in, herbs, croutons
          var soup = nat('#e59a48'), bcY = cy - fy * 0.12, bR = R0 * 0.56;
          P('M' + F(cx - bR) + ' ' + F(bcY) + 'Q' + F(cx - bR * 0.96) + ' ' + F(bcY + fy * 0.95) + ' ' + F(cx) + ' ' + F(bcY + fy * 0.98) + 'Q' + F(cx + bR * 0.96) + ' ' + F(bcY + fy * 0.95) + ' ' + F(cx + bR) + ' ' + F(bcY) + 'Z', porc, { stroke: porcSh, strokeWidth: 0.8 });
          P('M' + F(cx + bR * 0.55) + ' ' + F(bcY + fy * 0.3) + 'Q' + F(cx + bR * 0.6) + ' ' + F(bcY + fy * 0.8) + ' ' + F(cx + bR * 0.1) + ' ' + F(bcY + fy * 0.92) + 'Q' + F(cx + bR * 0.85) + ' ' + F(bcY + fy * 0.75) + ' ' + F(cx + bR * 0.96) + ' ' + F(bcY + fy * 0.1) + 'Z', porcIn);
          E(cx, bcY, bR, bR * S, porc, { stroke: porcSh, strokeWidth: 0.8 });
          E(cx, bcY + bR * S * 0.06, bR * 0.86, bR * S * 0.8, soup);
          E(cx - bR * 0.12, bcY - bR * S * 0.1, bR * 0.5, bR * S * 0.36, mockyVisualMix(soup, '#ffffff', 0.18));
          L('M' + F(cx + bR * 0.3) + ' ' + F(bcY) + 'A' + F(bR * 0.3) + ' ' + F(bR * S * 0.3) + ' 0 1 0 ' + F(cx) + ' ' + F(bcY + bR * S * 0.3) + 'A' + F(bR * 0.18) + ' ' + F(bR * S * 0.18) + ' 0 1 0 ' + F(cx + bR * 0.12) + ' ' + F(bcY), mockyVisualMix(soup, '#ffffff', 0.75), Math.max(1, bR * 0.05));
          [[-0.45, 0.1], [-0.3, -0.25], [0.42, -0.15], [0.5, 0.2]].forEach(function (q, j) { R(cx + bR * q[0] - bR * 0.05, bcY + bR * S * q[1] - bR * 0.04, bR * 0.1, bR * 0.08, j % 2 ? woodLt : wood, { rx: 1 }); });
          [[-0.1, 0.35], [0.25, 0.3], [-0.55, -0.2], [0.05, -0.38]].forEach(function (q) { C(cx + bR * q[0], bcY + bR * S * q[1], Math.max(0.8, bR * 0.025), nat('#5f8f4c')); });
          steam = true;
        } else if (kk === 1) {
          // a main course: a grilled piece, a dome of purée, green beans and a sauce
          var meat = nat('#9b5b3d'), puree = nat('#f0dfb4'), bean = nat('#6c9c55');
          P('M' + F(cx - R0 * 0.5) + ' ' + F(cy - fy * 0.05) + 'C' + F(cx - R0 * 0.52) + ' ' + F(cy - fy * 0.55) + ' ' + F(cx + R0 * 0.02) + ' ' + F(cy - fy * 0.6) + ' ' + F(cx + R0 * 0.06) + ' ' + F(cy - fy * 0.15) + 'C' + F(cx + R0 * 0.1) + ' ' + F(cy + fy * 0.3) + ' ' + F(cx - R0 * 0.46) + ' ' + F(cy + fy * 0.35) + ' ' + F(cx - R0 * 0.5) + ' ' + F(cy - fy * 0.05) + 'Z', meat);
          L('M' + F(cx - R0 * 0.4) + ' ' + F(cy - fy * 0.28) + 'l' + F(R0 * 0.3) + ' ' + F(fy * 0.3) + 'M' + F(cx - R0 * 0.42) + ' ' + F(cy + fy * 0.02) + 'l' + F(R0 * 0.3) + ' ' + F(fy * 0.3) + 'M' + F(cx - R0 * 0.26) + ' ' + F(cy - fy * 0.42) + 'l' + F(R0 * 0.24) + ' ' + F(fy * 0.24), mockyVisualMix(meat, '#000000', 0.35), Math.max(1, R0 * 0.03));
          E(cx - R0 * 0.26, cy - fy * 0.28, R0 * 0.1, fy * 0.08, mockyVisualMix(meat, '#ffffff', 0.25));
          E(cx + R0 * 0.3, cy - fy * 0.18, R0 * 0.24, fy * 0.36, mockyVisualMix(puree, '#000000', 0.08));
          E(cx + R0 * 0.28, cy - fy * 0.26, R0 * 0.22, fy * 0.3, puree);
          L('M' + F(cx + R0 * 0.18) + ' ' + F(cy - fy * 0.3) + 'q' + F(R0 * 0.1) + ' ' + F(-fy * 0.2) + ' ' + F(R0 * 0.2) + ' 0', mockyVisualMix(puree, '#000000', 0.15), 1);
          var bn = '';
          for (var bq = 0; bq < 6; bq++) bn += 'M' + F(cx - R0 * 0.08 + bq * R0 * 0.07) + ' ' + F(cy + fy * 0.42) + 'l' + F(R0 * 0.2) + ' ' + F(-fy * 0.32);
          L(bn, bean, Math.max(1.5, R0 * 0.05));
          [[0.1, 0.35], [0.2, 0.18], [0.36, 0.3]].forEach(function (q) { E(cx + R0 * q[0], cy + fy * q[1], R0 * 0.045, fy * 0.06, nat('#e8893b')); });
          L('M' + F(cx - R0 * 0.55) + ' ' + F(cy + fy * 0.35) + 'q' + F(R0 * 0.2) + ' ' + F(fy * 0.2) + ' ' + F(R0 * 0.45) + ' ' + F(fy * 0.05), mockyVisualMix(meat, '#000000', 0.15), Math.max(1.2, R0 * 0.035));
          steam = true;
        } else if (kk === 2) {
          // a slice of tart: its crust, its apples, a spoon of cream, a leaf of mint
          var crust = nat('#d9a95f'), crustSh = mockyVisualMix(crust, '#000000', 0.2), apple = nat('#f2d48c'), tip = [cx - R0 * 0.48, cy + fy * 0.3], b1 = [cx + R0 * 0.34, cy - fy * 0.55], b2 = [cx + R0 * 0.52, cy + fy * 0.15], th = fy * 0.22;
          P('M' + F(tip[0]) + ' ' + F(tip[1]) + 'L' + F(b2[0]) + ' ' + F(b2[1]) + 'V' + F(b2[1] + th) + 'L' + F(tip[0]) + ' ' + F(tip[1] + th) + 'Z', crustSh);
          P('M' + F(tip[0]) + ' ' + F(tip[1]) + 'L' + F(b1[0]) + ' ' + F(b1[1]) + 'Q' + F(cx + R0 * 0.56) + ' ' + F(cy - fy * 0.3) + ' ' + F(b2[0]) + ' ' + F(b2[1]) + 'Z', apple);
          L('M' + F(b1[0]) + ' ' + F(b1[1]) + 'Q' + F(cx + R0 * 0.56) + ' ' + F(cy - fy * 0.3) + ' ' + F(b2[0]) + ' ' + F(b2[1]), crust, Math.max(3, R0 * 0.1));
          for (var ap = 0; ap < 4; ap++) { var tt = 0.3 + ap * 0.17, ax = tip[0] + (b1[0] - tip[0]) * tt, ay = tip[1] + (b1[1] - tip[1]) * tt, bx2 = tip[0] + (b2[0] - tip[0]) * tt, by2 = tip[1] + (b2[1] - tip[1]) * tt; L('M' + F(ax) + ' ' + F(ay) + 'Q' + F((ax + bx2) / 2 + R0 * 0.06) + ' ' + F((ay + by2) / 2) + ' ' + F(bx2) + ' ' + F(by2), mockyVisualMix(apple, '#000000', 0.18), Math.max(0.8, R0 * 0.02)); }
          E(cx - R0 * 0.18, cy + fy * 0.5, R0 * 0.17, fy * 0.2, '#ffffff', { fillOpacity: 0.95, stroke: porcSh, strokeWidth: 0.6 });
          L('M' + F(cx - R0 * 0.28) + ' ' + F(cy + fy * 0.5) + 'q' + F(R0 * 0.1) + ' ' + F(-fy * 0.16) + ' ' + F(R0 * 0.2) + ' 0', porcSh, 0.8);
          pg([[(cx - R0 * 0.1) / w, (cy + fy * 0.42) / h], [(cx + R0 * 0.02) / w, (cy + fy * 0.3) / h], [(cx + R0 * 0.0) / w, (cy + fy * 0.46) / h]], nat('#5f9a58'));
          C(cx - R0 * 0.08, cy + fy * 0.36, Math.max(1.2, R0 * 0.04), nat('#c9443c'));
        } else if (kk === 3) {
          // a salad: leaves, half tomatoes, cucumber
          [[-0.35, -0.1, 0.22, 30, '#7fb062'], [0.1, -0.3, 0.24, -20, '#9cc471'], [0.32, 0.05, 0.22, 60, '#6c9e54'], [-0.1, 0.22, 0.24, -50, '#8fbd66'], [-0.05, -0.05, 0.18, 10, '#b3d488']].forEach(function (q, j) {
            kids.push(e('ellipse', { key: 'sl' + j, cx: cx + R0 * q[0], cy: cy + fy * q[1], rx: R0 * q[2], ry: fy * q[2] * 1.1, fill: nat(q[4]), transform: 'rotate(' + q[3] + ' ' + F(cx + R0 * q[0]) + ' ' + F(cy + fy * q[1]) + ')' }));
          });
          [[-0.25, 0.05], [0.25, -0.2], [0.05, 0.3]].forEach(function (q) { var tx = cx + R0 * q[0], ty = cy + fy * q[1]; E(tx, ty, R0 * 0.1, fy * 0.13, nat('#d4513d')); E(tx, ty, R0 * 0.06, fy * 0.08, nat('#ec8a6a')); });
          [[0.38, 0.3], [-0.4, -0.3]].forEach(function (q) { var tx = cx + R0 * q[0], ty = cy + fy * q[1]; E(tx, ty, R0 * 0.08, fy * 0.1, nat('#7aa860')); E(tx, ty, R0 * 0.06, fy * 0.075, nat('#d8ecc0')); });
        } else if (kk === 4) {
          // pasta: a nest of noodles, a red sauce, basil and cheese
          var pasta = nat('#edc867'), nest = '';
          for (var nq = 0; nq < 9; nq++) { var ang = nq * 0.7; nest += 'M' + F(cx + Math.cos(ang) * R0 * 0.42) + ' ' + F(cy + Math.sin(ang) * fy * 0.42) + 'Q' + F(cx + Math.cos(ang + 1.6) * R0 * 0.1) + ' ' + F(cy + Math.sin(ang + 1.6) * fy * 0.1) + ' ' + F(cx + Math.cos(ang + 3) * R0 * 0.42) + ' ' + F(cy + Math.sin(ang + 3) * fy * 0.42); }
          E(cx, cy, R0 * 0.46, fy * 0.46, mockyVisualMix(pasta, '#000000', 0.08));
          L(nest, pasta, Math.max(1.5, R0 * 0.05));
          E(cx + R0 * 0.02, cy - fy * 0.08, R0 * 0.2, fy * 0.2, nat('#c9473a'));
          E(cx - R0 * 0.03, cy - fy * 0.14, R0 * 0.08, fy * 0.07, nat('#e36f5c'));
          [[0.08, -0.22, 30], [-0.12, -0.1, -40]].forEach(function (q, j) { kids.push(e('ellipse', { key: 'ba' + j, cx: cx + R0 * q[0], cy: cy + fy * q[1], rx: R0 * 0.07, ry: fy * 0.07, fill: nat('#4f8c46'), transform: 'rotate(' + q[2] + ' ' + F(cx + R0 * q[0]) + ' ' + F(cy + fy * q[1]) + ')' })); });
          [[0.3, 0.2], [-0.3, 0.15], [0.2, -0.35], [-0.25, -0.3]].forEach(function (q) { C(cx + R0 * q[0], cy + fy * q[1], Math.max(0.8, R0 * 0.025), '#ffffff'); });
          steam = true;
        } else {
          // fish: a fillet, a wedge of lemon, potatoes and dill
          var fish = nat('#ef9f7e');
          P('M' + F(cx - R0 * 0.5) + ' ' + F(cy) + 'C' + F(cx - R0 * 0.3) + ' ' + F(cy - fy * 0.6) + ' ' + F(cx + R0 * 0.3) + ' ' + F(cy - fy * 0.5) + ' ' + F(cx + R0 * 0.48) + ' ' + F(cy - fy * 0.1) + 'C' + F(cx + R0 * 0.3) + ' ' + F(cy + fy * 0.3) + ' ' + F(cx - R0 * 0.3) + ' ' + F(cy + fy * 0.35) + ' ' + F(cx - R0 * 0.5) + ' ' + F(cy) + 'Z', fish);
          var fl = '';
          for (var fq = 0; fq < 5; fq++) fl += 'M' + F(cx - R0 * 0.3 + fq * R0 * 0.15) + ' ' + F(cy - fy * 0.3) + 'q' + F(R0 * 0.06) + ' ' + F(fy * 0.25) + ' 0 ' + F(fy * 0.5);
          L(fl, mockyVisualMix(fish, '#ffffff', 0.6), Math.max(0.8, R0 * 0.02));
          P('M' + F(cx + R0 * 0.3) + ' ' + F(cy + fy * 0.5) + 'A' + F(R0 * 0.16) + ' ' + F(fy * 0.2) + ' 0 0 1 ' + F(cx + R0 * 0.6) + ' ' + F(cy + fy * 0.4) + 'Z', nat('#f0cf4a'));
          [[-0.3, 0.45], [-0.12, 0.52]].forEach(function (q) { E(cx + R0 * q[0], cy + fy * q[1], R0 * 0.08, fy * 0.11, nat('#e9cf8c')); });
          L('M' + F(cx - R0 * 0.05) + ' ' + F(cy - fy * 0.4) + 'l' + F(R0 * 0.12) + ' ' + F(-fy * 0.1) + 'M' + F(cx + R0 * 0.05) + ' ' + F(cy - fy * 0.35) + 'l' + F(R0 * 0.1) + ' ' + F(-fy * 0.15), nat('#5f8f4c'), 1);
        }
        if (steam) [-0.18, 0.02, 0.22].forEach(function (x) { L('M' + F(cx + R0 * x) + ' ' + F(h * 0.42) + 'q' + F(w * 0.025) + ' ' + F(-h * 0.07) + ' 0 ' + F(-h * 0.14) + 'q' + F(-w * 0.025) + ' ' + F(-h * 0.07) + ' 0 ' + F(-h * 0.14), mockyVisualMix(ground, ink, 0.16), Math.max(1, w * 0.007)); });
        return true;
      }
      if (m === 'badge') {
        pg([[0.34, 0], [0.44, 0], [0.5, 0.36], [0.45, 0.36]], c); pg([[0.66, 0], [0.56, 0], [0.5, 0.36], [0.55, 0.36]], sh);
        rr(0.43, 0.32, 0.57, 0.4, metal, { rx: h * 0.01 });
        rr(0.06, 0.38, 0.94, 0.985, pl, { rx: w * 0.06, stroke: edge, strokeWidth: 1 });
        rr(0.06, 0.38, 0.94, 0.5, c, { rx: w * 0.06 }); rr(0.06, 0.45, 0.94, 0.5, c);
        rr(0.38, 0.41, 0.62, 0.44, mockyVisualMix(c, '#000000', 0.35), { rx: h * 0.01 });
        C(w * 0.5, h * 0.62, Math.min(w, h) * 0.15, mockyVisualMix(pl, c, 0.2));
        ln([[0.22, 0.81], [0.78, 0.81]], mockyVisualMix(pl, ink, 0.5), Math.max(2, h * 0.018));
        ln([[0.3, 0.87], [0.7, 0.87]], mockyVisualMix(pl, ink, 0.25), 1.2);
        var bc = ''; for (var bq = 0; bq < 12; bq++) bc += 'M' + F(w * (0.3 + bq * 0.035)) + ' ' + F(h * 0.91) + 'v' + F(h * (bq % 3 ? 0.03 : 0.04));
        L(bc, mockyVisualMix(pl, ink, 0.4), Math.max(0.8, w * 0.01));
        return true;
      }
      if (m === 'post') {
        el(0.5, 0.985, 0.5, 0.012, nat('#b9ceb8'));
        rr(0.33, 0.02, 0.67, 0.99, wood); rr(0.55, 0.02, 0.67, 0.99, woodSh); rr(0.36, 0.02, 0.42, 0.99, woodLt);
        pg([[0.28, 0.025], [0.5, 0], [0.72, 0.025]], woodSh);
        [0.1, 0.9].forEach(function (x) { L('M' + F(w * x) + ' ' + F(h) + 'l' + F(w * 0.05) + ' ' + F(-h * 0.02) + 'M' + F(w * x) + ' ' + F(h) + 'l' + F(-w * 0.05) + ' ' + F(-h * 0.018), nat('#769480'), 1.4); });
        return true;
      }
      if (m === 'board') {
        // A light board, so its words read as they do on the page; the item's
        // colour on the tip and along the edges.
        var bd2 = mockyVisualMix(pl, wood, 0.3), bdSh = mockyVisualMix(wood, '#000000', 0.15);
        var bpts = nd.left ? [[0, 0.5], [0.1, 0.04], [1, 0.04], [1, 0.96], [0.1, 0.96]] : [[1, 0.5], [0.9, 0.04], [0, 0.04], [0, 0.96], [0.9, 0.96]];
        pg(bpts.map(function (q) { return [q[0], q[1] + 0.04]; }), bdSh);
        pg(bpts, bd2);
        pg(nd.left ? [[0, 0.5], [0.1, 0.04], [0.13, 0.04], [0.13, 0.96], [0.1, 0.96]] : [[1, 0.5], [0.9, 0.04], [0.87, 0.04], [0.87, 0.96], [0.9, 0.96]], c);
        ln([[nd.left ? 0.13 : 0, 0.07], [nd.left ? 1 : 0.87, 0.07]], c, Math.max(1.5, h * 0.05));
        ln([[nd.left ? 0.13 : 0, 0.93], [nd.left ? 1 : 0.87, 0.93]], mockyVisualMix(c, '#000000', 0.2), Math.max(1.5, h * 0.04));
        C(w * (nd.left ? 0.95 : 0.05), h * 0.5, Math.max(1.5, h * 0.035), metal);
        return true;
      }
      if (m === 'stage') {
        var back = mockyVisualMix(ink, '#1d1630', 0.55), backLt = mockyVisualMix(back, '#ffffff', 0.08), lamps = nd.lamps || 3;
        rr(0, 0.06, 1, 0.86, back);
        for (var fo = 0; fo < 14; fo++) rr(fo / 14, 0.06, fo / 14 + 0.035, 0.86, backLt);
        for (var lp = 0; lp < lamps; lp++) {
          var lx = (lp + 0.5) / lamps, lc = tone(lp), sw2 = Math.min(0.3, 0.9 / lamps) / 2;
          pg([[lx - 0.012, 0.13], [lx + 0.012, 0.13], [lx + sw2, 0.86], [lx - sw2, 0.86]], lc, { fillOpacity: 0.28 });
          el(lx, 0.86, sw2 * 0.9, 0.035, mockyVisualMix(lc, '#ffffff', 0.45), { fillOpacity: 0.7 });
          rr(lx - 0.022, 0.07, lx + 0.022, 0.135, mockyVisualMix(ink, ground, 0.2), { rx: h * 0.01 });
          el(lx, 0.135, 0.018, 0.012, mockyVisualMix(lc, '#ffffff', 0.6));
        }
        rr(0, 0.02, 1, 0.065, metal);
        var tz = ''; for (var tq = 0; tq < 40; tq++) tz += (tq ? 'L' : 'M') + F(w * tq / 39) + ' ' + F(h * (tq % 2 ? 0.025 : 0.06));
        L(tz, mockyVisualMix(metal, '#000000', 0.25), 1);
        rr(0, 0.86, 1, 1, wood); rr(0, 0.86, 1, 0.885, woodLt);
        var pl2 = ''; for (var pq = 1; pq < 12; pq++) pl2 += 'M' + F(w * pq / 12) + ' ' + F(h * 0.885) + 'V' + F(h);
        L(pl2, woodSh, 1);
        return true;
      }
      if (m === 'calendar-page') {
        shadow();
        rr(0.06, 0.1, 0.94, 0.98, mockyVisualMix(pl, ink, 0.1), { rx: h * 0.03 });
        rr(0.04, 0.08, 0.92, 0.95, pl, { rx: h * 0.03, stroke: edge, strokeWidth: 1 });
        rr(0.04, 0.08, 0.92, 0.3, c, { rx: h * 0.03 }); rr(0.04, 0.2, 0.92, 0.3, c);
        rr(0.04, 0.27, 0.92, 0.3, sh);
        [0.26, 0.7].forEach(function (x) { rr(x - 0.02, 0.02, x + 0.02, 0.13, metal, { rx: w * 0.02 }); C(w * x, h * 0.12, Math.min(w, h) * 0.018, sh); });
        C(w * 0.5, h * 0.19, Math.min(w, h) * 0.11, pl);
        var gc = mockyVisualMix(pl, ink, 0.22), dayK = 3 + ((k || 0) * 5) % 16;
        for (var dr = 0; dr < 4; dr++) for (var dc = 0; dc < 6; dc++) {
          var dx = 0.12 + dc * 0.13, dy = 0.4 + dr * 0.13, idx = dr * 6 + dc;
          if (idx === dayK) { C(w * (dx + 0.04), h * (dy + 0.04), Math.min(w, h) * 0.065, 'none', { stroke: accent, strokeWidth: Math.max(1.6, h * 0.014) }); rr(dx, dy, dx + 0.08, dy + 0.08, accent, { rx: 1 }); }
          else rr(dx + 0.01, dy + 0.01, dx + 0.07, dy + 0.07, gc, { rx: 1 });
        }
        pg([[0.8, 0.95], [0.92, 0.83], [0.92, 0.95]], mockyVisualMix(pl, ink, 0.18));
        return true;
      }
      if (m === 'map-sheet') {
        // A street map as a phone shows one, not a folded sheet: blocks of
        // buildings between white streets, a yellow avenue, a park, a river,
        // the route laid ALONG the streets in one stroke, a marker per stop in
        // the item's colour, the zoom buttons, the north and the scale.
        var land = mockyVisualMix(pl, nat('#ebe7de'), 0.75), blockC = mockyVisualMix(land, ink, 0.045), roofC = mockyVisualMix(land, ink, 0.1);
        var parkC = nat('#c2dfb2'), treeC = mockyVisualMix(parkC, '#000000', 0.16), waterC = nat('#a7d0e4'), waterLt = mockyVisualMix(waterC, '#ffffff', 0.35);
        var streetC = mockyVisualMix(pl, '#ffffff', 0.85), streetEdge = mockyVisualMix(land, ink, 0.13), aveC = nat('#f4d57c'), aveEdge = mockyVisualMix(aveC, '#000000', 0.18);
        var routeC = nat('#4a82d4'), routeEdge = mockyVisualMix(routeC, '#000000', 0.32), uiC = mockyVisualMix(pl, '#ffffff', 0.9), uiInk = mockyVisualMix(ink, ground, 0.25);
        var pts = nd.pts || [], np = pts.length, rad = Math.min(w, h) * 0.035;
        var cols = Math.max(6, Math.round(w / Math.max(34, h * 0.24))), rows = 6, cw = w / cols, ch = h / rows, gap = Math.max(2, Math.min(cw, ch) * 0.13);
        var sw = Math.max(2.5, gap * 1.5), aw = Math.max(4, gap * 2.4), rw = Math.max(3.5, gap * 1.7);
        var snapY = function (y) { return Math.max(1, Math.min(rows - 1, Math.round(y * rows))) * ch; };
        var snapX = function (x) { return Math.max(1, Math.min(cols - 1, Math.round(x * cols))) * cw; };
        var mapAt = kids.length, mapId = id + '-' + key + '-map';
        rr(0, 0, 1, 1, land);
        for (var gx = 0; gx < cols; gx++) for (var gy = 0; gy < rows; gy++) {
          var sd2 = (gx * 7 + gy * 13) % 5;
          R(gx * cw + gap / 2, gy * ch + gap / 2, cw - gap, ch - gap, blockC, { rx: gap * 0.5 });
          [[0.08, 0.12, 0.34, 0.36], [0.5, 0.1, 0.4, 0.3], [0.12, 0.58, 0.28, 0.3], [0.52, 0.54, 0.38, 0.34]].forEach(function (q, j) { if ((sd2 + j) % 4 !== 3) R(gx * cw + gap / 2 + (cw - gap) * q[0], gy * ch + gap / 2 + (ch - gap) * q[1], (cw - gap) * q[2], (ch - gap) * q[3], roofC, { rx: 1 }); });
        }
        // a park over two blocks, its trees and its path
        var pkX = snapX(0.22), pkY = 0;
        R(pkX + gap / 2, pkY + gap / 2, cw * 2 - gap, ch * 2 - gap, parkC, { rx: gap });
        L('M' + F(pkX + gap) + ' ' + F(pkY + ch * 1.6) + 'Q' + F(pkX + cw) + ' ' + F(pkY + ch * 0.4) + ' ' + F(pkX + cw * 2 - gap) + ' ' + F(pkY + ch * 0.9), mockyVisualMix(parkC, '#ffffff', 0.5), Math.max(1, gap * 0.5));
        [[0.3, 0.35], [0.75, 0.3], [0.5, 0.7], [1.3, 0.5], [1.6, 1.2], [1.2, 1.55], [0.4, 1.4]].forEach(function (q) { C(pkX + cw * q[0], pkY + ch * q[1], Math.min(cw, ch) * 0.13, treeC); });
        // the streets: every gap between blocks, then the ones the route takes
        var minor = '';
        for (var vx = 1; vx < cols; vx++) minor += 'M' + F(vx * cw) + ' 0V' + F(h);
        for (var hy = 1; hy < rows; hy++) minor += 'M0 ' + F(hy * ch) + 'H' + F(w);
        L(minor, streetC, gap);
        // the river, over the side streets, under the main ones
        P('M0 ' + F(h * 0.8) + 'C' + F(w * 0.3) + ' ' + F(h * 0.7) + ' ' + F(w * 0.6) + ' ' + F(h * 0.94) + ' ' + F(w) + ' ' + F(h * 0.8) + 'V' + F(h * 0.92) + 'C' + F(w * 0.6) + ' ' + F(h * 1.06) + ' ' + F(w * 0.3) + ' ' + F(h * 0.82) + ' 0 ' + F(h * 0.92) + 'Z', waterC);
        L('M' + F(w * 0.05) + ' ' + F(h * 0.84) + 'q' + F(w * 0.06) + ' ' + F(-h * 0.02) + ' ' + F(w * 0.12) + ' 0M' + F(w * 0.6) + ' ' + F(h * 0.93) + 'q' + F(w * 0.06) + ' ' + F(h * 0.01) + ' ' + F(w * 0.12) + ' ' + F(-h * 0.02), waterLt, 1);
        var ys = pts.map(function (q) { return snapY(q[1]); }), mids = [], main = '';
        for (var pi3 = 0; pi3 < np - 1; pi3++) mids.push(snapX((pts[pi3][0] + pts[pi3 + 1][0]) / 2));
        ys.forEach(function (y) { main += 'M0 ' + F(y) + 'H' + F(w); });
        mids.forEach(function (x) { main += 'M' + F(x) + ' 0V' + F(h); });
        L(main, streetEdge, sw + 1.5); L(main, streetC, sw);
        var ave = 'M0 ' + F(h * 0.12) + 'C' + F(w * 0.35) + ' ' + F(h * 0.02) + ' ' + F(w * 0.62) + ' ' + F(h * 0.4) + ' ' + F(w) + ' ' + F(h * 0.3);
        L(ave, aveEdge, aw + 1.5); L(ave, aveC, aw);
        // the route, along the streets
        if (np > 1) {
          var rt = 'M' + F(w * pts[0][0]) + ' ' + F(ys[0]);
          for (var ri = 1; ri < np; ri++) rt += 'H' + F(mids[ri - 1]) + 'V' + F(ys[ri]) + 'H' + F(w * pts[ri][0]);
          L(rt, routeEdge, rw + 2.5); L(rt, routeC, rw);
        }
        // a marker per stop
        pts.forEach(function (q, i) {
          var px = w * q[0], py = ys[i], pr = Math.max(5, Math.min(w / Math.max(1, np) * 0.09, h * 0.075)), col = tone(i);
          kids.push(e('ellipse', { key: 'ps' + i, cx: px, cy: py, rx: pr * 0.6, ry: pr * 0.22, fill: '#000000', fillOpacity: 0.18 }));
          P('M' + F(px) + ' ' + F(py) + 'C' + F(px - pr * 0.25) + ' ' + F(py - pr * 0.6) + ' ' + F(px - pr) + ' ' + F(py - pr * 1.05) + ' ' + F(px - pr) + ' ' + F(py - pr * 1.7) + 'A' + F(pr) + ' ' + F(pr) + ' 0 1 1 ' + F(px + pr) + ' ' + F(py - pr * 1.7) + 'C' + F(px + pr) + ' ' + F(py - pr * 1.05) + ' ' + F(px + pr * 0.25) + ' ' + F(py - pr * 0.6) + ' ' + F(px) + ' ' + F(py) + 'Z', col, { stroke: mockyVisualMix(col, '#000000', 0.3), strokeWidth: 1 });
          C(px, py - pr * 1.7, pr * 0.4, '#ffffff');
        });
        // the controls: zoom, north, scale
        var zb = Math.max(10, Math.min(w * 0.045, h * 0.1)), zx = w - zb - h * 0.04, zy = h - zb * 2 - h * 0.06;
        R(zx, zy, zb, zb * 2, uiC, { rx: zb * 0.2, stroke: streetEdge, strokeWidth: 1 });
        L('M' + F(zx + zb * 0.3) + ' ' + F(zy + zb * 0.5) + 'h' + F(zb * 0.4) + 'M' + F(zx + zb * 0.5) + ' ' + F(zy + zb * 0.3) + 'v' + F(zb * 0.4) + 'M' + F(zx + zb * 0.3) + ' ' + F(zy + zb * 1.5) + 'h' + F(zb * 0.4), uiInk, Math.max(1, zb * 0.09));
        L('M' + F(zx + zb * 0.15) + ' ' + F(zy + zb) + 'h' + F(zb * 0.7), streetEdge, 0.8);
        var nx = w - zb / 2 - h * 0.04, ny = h * 0.05 + zb / 2;
        C(nx, ny, zb * 0.5, uiC, { stroke: streetEdge, strokeWidth: 1 });
        P('M' + F(nx) + ' ' + F(ny - zb * 0.36) + 'L' + F(nx + zb * 0.14) + ' ' + F(ny) + 'H' + F(nx - zb * 0.14) + 'Z', nat('#d4513d'));
        P('M' + F(nx) + ' ' + F(ny + zb * 0.36) + 'L' + F(nx + zb * 0.14) + ' ' + F(ny) + 'H' + F(nx - zb * 0.14) + 'Z', mockyVisualMix(uiInk, ground, 0.3));
        var scY = h * 0.95, scX = h * 0.05, scW = Math.min(w * 0.12, zb * 4);
        L('M' + F(scX) + ' ' + F(scY - zb * 0.25) + 'V' + F(scY) + 'H' + F(scX + scW) + 'V' + F(scY - zb * 0.25), uiC, Math.max(3, zb * 0.22));
        L('M' + F(scX) + ' ' + F(scY - zb * 0.25) + 'V' + F(scY) + 'H' + F(scX + scW) + 'V' + F(scY - zb * 0.25), uiInk, Math.max(1, zb * 0.08));
        var mapPart = kids.splice(mapAt);
        kids.push(e('defs', { key: 'mdefs' }, e('clipPath', { id: mapId }, e('rect', { x: 0, y: 0, width: w, height: h, rx: rad }))));
        kids.push(e('g', { key: 'mbody', clipPath: 'url(#' + mapId + ')' }, mapPart));
        R(0.5, 0.5, w - 1, h - 1, 'none', { rx: rad, stroke: streetEdge, strokeWidth: 1 });
        return true;
      }
      if (m === 'suitcase') {
        shadow();
        var sk = k || 0;
        if (sk % 2 === 0) { rr(0.36, 0.02, 0.4, 0.22, metal); rr(0.6, 0.02, 0.64, 0.22, metal); rr(0.34, 0.0, 0.66, 0.04, mockyVisualMix(metal, '#000000', 0.2), { rx: h * 0.01 }); }
        else { P('M' + F(w * 0.36) + ' ' + F(h * 0.2) + 'V' + F(h * 0.1) + 'Q' + F(w * 0.36) + ' ' + F(h * 0.06) + ' ' + F(w * 0.42) + ' ' + F(h * 0.06) + 'H' + F(w * 0.58) + 'Q' + F(w * 0.64) + ' ' + F(h * 0.06) + ' ' + F(w * 0.64) + ' ' + F(h * 0.1) + 'V' + F(h * 0.2), 'none', { stroke: sh, strokeWidth: Math.max(2, w * 0.04) }); }
        rr(0.08, 0.18, 0.92, 0.92, c, { rx: w * 0.1 });
        rr(0.72, 0.2, 0.92, 0.9, sh, { rx: w * 0.08 });
        rr(0.08, 0.18, 0.92, 0.26, lt, { rx: w * 0.08 });
        [0.3, 0.5, 0.7].forEach(function (x) { ln([[x, 0.3], [x, 0.86]], mockyVisualMix(c, '#000000', 0.15), 1.2); });
        rr(0.3, 0.44, 0.7, 0.66, pl, { rx: w * 0.04 });
        C(w * 0.22, h * 0.34, Math.min(w, h) * 0.07, accent); C(w * 0.22, h * 0.34, Math.min(w, h) * 0.04, mockyVisualMix(accent, '#ffffff', 0.45));
        rr(0.6, 0.74, 0.84, 0.82, mockyVisualMix(nat('#e8c25a'), c, 0.2), { rx: h * 0.01, transform: 'rotate(-8 ' + F(w * 0.72) + ' ' + F(h * 0.78) + ')' });
        C(w * 0.22, h * 0.95, Math.min(w, h) * 0.04, ink); C(w * 0.78, h * 0.95, Math.min(w, h) * 0.04, ink);
        return true;
      }
      if (m === 'laptop') {
        var frame = mockyVisualMix(ink, ground, 0.25), disp = mockyVisualMix(nat('#c7dfe0'), ground, 0.4), rows = nd.rows || 2;
        el(0.5, 0.86, 0.48, 0.02, shadowC);
        rr(0.1, 0.12, 0.9, 0.66, frame, { rx: h * 0.025 });
        rr(0.125, 0.145, 0.875, 0.635, disp);
        rr(0.125, 0.145, 0.875, 0.18, mockyVisualMix(disp, ink, 0.12));
        [0.15, 0.18, 0.21].forEach(function (x) { C(w * x, h * 0.1625, h * 0.007, mockyVisualMix(disp, ink, 0.35)); });
        var wh = Math.min(0.3 / rows, 0.14);
        (nd.pts || []).forEach(function (q, i) {
          var col = tone(i), x0 = q[0] - 0.16, y0 = q[1] - wh / 2;
          rr(x0 + 0.006, y0 + 0.008, x0 + 0.326, y0 + wh + 0.008, mockyVisualMix(disp, ink, 0.12), { rx: 2 });
          rr(x0, y0, x0 + 0.32, y0 + wh, pl, { rx: 2 });
          rr(x0, y0, x0 + 0.32, y0 + wh * 0.26, col, { rx: 2 });
          ln([[x0 + 0.03, y0 + wh * 0.55], [x0 + 0.22, y0 + wh * 0.55]], mockyVisualMix(pl, ink, 0.3), 1);
          ln([[x0 + 0.03, y0 + wh * 0.78], [x0 + 0.16, y0 + wh * 0.78]], mockyVisualMix(pl, ink, 0.2), 1);
        });
        pg([[0.1, 0.66], [0.9, 0.66], [0.99, 0.82], [0.01, 0.82]], mockyVisualMix(frame, '#ffffff', 0.2));
        pg([[0.01, 0.82], [0.99, 0.82], [0.98, 0.85], [0.02, 0.85]], frame);
        var ky = ''; for (var kr = 0; kr < 3; kr++) for (var kc = 0; kc < 12; kc++) { var kx = 0.17 + kc * 0.056 - kr * 0.012, kyy = 0.685 + kr * 0.03; ky += 'M' + F(w * kx) + ' ' + F(h * kyy) + 'h' + F(w * 0.04); }
        L(ky, mockyVisualMix(frame, '#000000', 0.15), Math.max(1.5, h * 0.016));
        rr(0.42, 0.78, 0.58, 0.81, mockyVisualMix(frame, '#000000', 0.12), { rx: 2 });
        return true;
      }
      if (m === 'phone-ui') {
        shadow();
        var body = mockyVisualMix(ink, ground, 0.15), scr2 = mockyVisualMix(c, ground, 0.2);
        rr(0.04, 0.01, 0.96, 0.97, body, { rx: w * 0.14 });
        rr(0.09, 0.05, 0.91, 0.93, scr2, { rx: w * 0.09 });
        rr(0.36, 0.06, 0.64, 0.085, body, { rx: h * 0.01 });
        C(w * 0.5, h * 0.36, Math.min(w, h) * 0.22, mockyVisualMix(scr2, '#ffffff', 0.75));
        rr(0.18, 0.6, 0.82, 0.66, mockyVisualMix(scr2, '#ffffff', 0.55), { rx: h * 0.01 });
        rr(0.18, 0.69, 0.66, 0.73, mockyVisualMix(scr2, '#ffffff', 0.35), { rx: h * 0.01 });
        rr(0.18, 0.8, 0.82, 0.87, accent, { rx: h * 0.03 });
        rr(0.38, 0.89, 0.62, 0.9, mockyVisualMix(scr2, '#ffffff', 0.5), { rx: 1 });
        kids.push(e('path', { key: 'gl', d: 'M' + F(w * 0.62) + ' ' + F(h * 0.05) + 'L' + F(w * 0.91) + ' ' + F(h * 0.05) + 'L' + F(w * 0.91) + ' ' + F(h * 0.3) + 'Z', fill: '#ffffff', fillOpacity: 0.12 }));
        return true;
      }
      if (m === 'storey') {
        var wall = mockyVisualMix(c, ground, 0.5), wallSh = mockyVisualMix(wall, '#000000', 0.14), glass = nat('#adcdd2'), frm = mockyVisualMix(wall, ink, 0.35);
        rr(0, 0, 1, 1, wall); rr(0.86, 0, 1, 1, wallSh);
        ln([[0, 0.02], [1, 0.02]], wallSh, Math.max(1.5, h * 0.04));
        var nw = 4, ww2 = 0.12, gap2 = (0.84 - nw * ww2) / (nw + 1);
        for (var wi = 0; wi < nw; wi++) {
          var wx = 0.03 + gap2 * (wi + 1) + ww2 * wi;
          if (k === 0 && wi === 1) { rr(wx - 0.02, 0.3, wx + ww2 + 0.02, 1, c); rr(wx, 0.36, wx + ww2, 1, mockyVisualMix(c, '#000000', 0.3)); continue; }
          rr(wx, 0.24, wx + ww2, 0.74, glass, { stroke: frm, strokeWidth: 1 });
          ln([[wx + ww2 / 2, 0.24], [wx + ww2 / 2, 0.74]], frm, 1);
          rr(wx - 0.01, 0.74, wx + ww2 + 0.01, 0.8, pl);
          if (k > 0 && wi % 2 === 0) C(w * (wx + ww2 * 0.3), h * 0.7, Math.min(w, h) * 0.04, nat('#7fae8a'));
        }
        if (k === 0) { pg([[0.24, 0.3], [0.5, 0.3], [0.46, 0.16], [0.28, 0.16]], c); }
        if (nd.last) { rr(-0.02, 0, 1.02, 0.08, mockyVisualMix(wall, ink, 0.4)); ln([[0.8, 0], [0.8, -0.2]], metal, 1.4); }
        return true;
      }
      if (m === 'key') {
        // A key per item, three kinds in turn — a pin-tumbler key with its
        // cut blade, an old key with its round shaft and its bit, a modern key
        // with a rubber head and a laser-cut groove — each hung by a split
        // ring through the hole of its head, the icon in the middle of it.
        var kv = (k || 0) % 3, kc = mockyVisualMix(c, gold, 0.4), kSh = mockyVisualMix(kc, '#000000', 0.28), kLt = mockyVisualMix(kc, '#ffffff', 0.4), steelK = mockyVisualMix(metal, '#ffffff', 0.45), steelD = mockyVisualMix(metal, '#000000', 0.05);
        var r4 = w * 0.42, hy = w * 0.58, xc = w * 0.5, holeY = hy - r4 * 0.72, ringR = w * 0.13, tipY = h * 0.975;
        var blade = kv === 1 ? kc : kv === 2 ? steelK : kc, bladeD = kv === 2 ? steelD : kSh;
        if (kv === 1) {
          // the old key: an iron-coloured ring with beads round it, a round shaft with two collars, a bit with its wards
          var oldC = mockyVisualMix(c, metal, 0.35), oldD = mockyVisualMix(oldC, '#000000', 0.3), oldL = mockyVisualMix(oldC, '#ffffff', 0.35);
          var sw2 = w * 0.11, sh0 = hy + r4 * 0.92;
          R(xc - sw2 / 2, sh0, sw2, tipY - sh0, oldC, { rx: sw2 / 2 }); R(xc + sw2 * 0.1, sh0, sw2 * 0.4, tipY - sh0, oldD, { rx: sw2 * 0.2 });
          L('M' + F(xc - sw2 * 0.22) + ' ' + F(sh0 + w * 0.05) + 'V' + F(tipY - w * 0.06), oldL, Math.max(1, w * 0.025));
          [sh0 + w * 0.02, sh0 + w * 0.12].forEach(function (y) { R(xc - sw2 * 0.85, y, sw2 * 1.7, w * 0.06, oldD, { rx: w * 0.03 }); R(xc - sw2 * 0.85, y, sw2 * 1.7, w * 0.022, oldL, { rx: w * 0.011 }); });
          var bitT = tipY - h * 0.14, bitW = w * 0.32;
          P('M' + F(xc) + ' ' + F(bitT) + 'H' + F(xc + bitW) + 'V' + F(bitT + h * 0.035) + 'H' + F(xc + bitW * 0.7) + 'V' + F(bitT + h * 0.06) + 'H' + F(xc + bitW) + 'V' + F(tipY - h * 0.01) + 'H' + F(xc + bitW * 0.45) + 'V' + F(bitT + h * 0.085) + 'H' + F(xc + bitW * 0.3) + 'V' + F(tipY - h * 0.01) + 'H' + F(xc) + 'Z', oldC);
          R(xc + bitW * 0.02, bitT, bitW * 0.98, h * 0.012, oldL);
          for (var bd = 0; bd < 12; bd++) { var bda = bd * Math.PI / 6; C(xc + Math.cos(bda) * r4 * 0.98, hy + Math.sin(bda) * r4 * 0.98, r4 * 0.13, oldD); }
          P('M' + F(xc - r4) + ' ' + F(hy) + 'a' + F(r4) + ' ' + F(r4) + ' 0 1 0 ' + F(r4 * 2) + ' 0a' + F(r4) + ' ' + F(r4) + ' 0 1 0 ' + F(-r4 * 2) + ' 0ZM' + F(xc - r4 * 0.64) + ' ' + F(hy) + 'a' + F(r4 * 0.64) + ' ' + F(r4 * 0.64) + ' 0 1 1 ' + F(r4 * 1.28) + ' 0a' + F(r4 * 0.64) + ' ' + F(r4 * 0.64) + ' 0 1 1 ' + F(-r4 * 1.28) + ' 0Z', oldC, { fillRule: 'evenodd' });
          C(xc, hy, r4 * 0.82, 'none', { stroke: oldL, strokeWidth: Math.max(0.8, w * 0.02), strokeOpacity: 0.7 });
          C(xc, hy, r4 * 0.6, mockyVisualMix(pl, oldC, 0.18));
          holeY = hy - r4 * 0.82;
        } else {
          // the blade: a straight back, cuts on the front, a groove down it, a pointed tip
          var bx2 = xc - w * 0.09, bxr = xc + w * 0.09, bt = hy + r4 * 1.02, cuts = 'M' + F(bx2) + ' ' + F(bt) + 'H' + F(bxr);
          var depth = [0.05, 0.09, 0.03, 0.08, 0.06], span = (tipY - bt - h * 0.05) / depth.length;
          if (kv === 0) { depth.forEach(function (d, j) { var y1 = bt + span * j; cuts += 'L' + F(bxr) + ' ' + F(y1 + span * 0.15) + 'L' + F(bxr + w * d) + ' ' + F(y1 + span * 0.5) + 'L' + F(bxr) + ' ' + F(y1 + span * 0.85); }); }
          cuts += 'L' + F(bxr) + ' ' + F(tipY - h * 0.05) + 'L' + F(xc - w * 0.02) + ' ' + F(tipY) + 'L' + F(bx2) + ' ' + F(tipY - h * 0.02) + 'Z';
          P(cuts, blade, { stroke: bladeD, strokeWidth: 0.8 });
          if (kv === 0) {
            L('M' + F(xc - w * 0.02) + ' ' + F(bt + w * 0.06) + 'V' + F(tipY - h * 0.05), bladeD, Math.max(1, w * 0.03));
            L('M' + F(bx2 + w * 0.03) + ' ' + F(bt + w * 0.06) + 'V' + F(tipY - h * 0.06), kLt, Math.max(1, w * 0.02));
          } else {
            var sw4 = 'M' + F(xc) + ' ' + F(bt + w * 0.06);
            for (var sq9 = 1; sq9 <= 6; sq9++) sw4 += 'Q' + F(xc + (sq9 % 2 ? 1 : -1) * w * 0.05) + ' ' + F(bt + w * 0.06 + (tipY - bt - h * 0.08) * (sq9 - 0.5) / 6) + ' ' + F(xc) + ' ' + F(bt + w * 0.06 + (tipY - bt - h * 0.08) * sq9 / 6);
            L(sw4, steelD, Math.max(1.4, w * 0.045)); L(sw4, mockyVisualMix(steelK, '#ffffff', 0.4), Math.max(0.6, w * 0.012));
          }
          R(xc - w * 0.13, bt - w * 0.04, w * 0.26, w * 0.07, kv === 2 ? steelD : kSh, { rx: w * 0.02 });
          if (kv === 0) {
            // the head: a round bow with a shoulder, in the item's brass
            P('M' + F(xc - r4 * 0.5) + ' ' + F(hy + r4 * 0.86) + 'L' + F(xc - w * 0.12) + ' ' + F(bt) + 'H' + F(xc + w * 0.12) + 'L' + F(xc + r4 * 0.5) + ' ' + F(hy + r4 * 0.86) + 'Z', kc);
            C(xc, hy + r4 * 0.05, r4, kSh); C(xc, hy, r4, kc);
            P('M' + F(xc - r4 * 0.85) + ' ' + F(hy - r4 * 0.3) + 'A' + F(r4 * 0.9) + ' ' + F(r4 * 0.9) + ' 0 0 1 ' + F(xc + r4 * 0.3) + ' ' + F(hy - r4 * 0.86), 'none', { stroke: kLt, strokeWidth: Math.max(1, w * 0.035), strokeLinecap: 'round' });
            C(xc, hy, r4 * 0.58, mockyVisualMix(kc, '#ffffff', 0.55));
          } else {
            // a rubber head in the item's colour, its grip lines down the sides
            R(xc - r4 * 0.98, hy - r4 * 1.02 + w * 0.02, r4 * 1.96, r4 * 2.02, sh, { rx: r4 * 0.5 });
            R(xc - r4 * 0.98, hy - r4 * 1.02, r4 * 1.96, r4 * 2, c, { rx: r4 * 0.5 });
            R(xc - r4 * 0.98, hy - r4 * 1.02, r4 * 1.96, r4 * 0.4, lt, { rx: r4 * 0.4, fillOpacity: 0.7 });
            var grip = ''; for (var gq9 = 0; gq9 < 5; gq9++) { var gy9 = hy - r4 * 0.4 + gq9 * r4 * 0.22; grip += 'M' + F(xc - r4 * 0.86) + ' ' + F(gy9) + 'h' + F(r4 * 0.14) + 'M' + F(xc + r4 * 0.72) + ' ' + F(gy9) + 'h' + F(r4 * 0.14); }
            L(grip, sh, Math.max(1, w * 0.02));
            C(xc, hy, r4 * 0.56, mockyVisualMix(c, '#ffffff', 0.62));
          }
        }
        C(xc, holeY, Math.max(1.5, r4 * 0.12), ground, { stroke: kv === 1 ? 'none' : kSh, strokeWidth: 0.8 });
        C(xc, holeY - ringR * 0.55, ringR, 'none', { stroke: metal, strokeWidth: Math.max(1.5, w * 0.04) });
        P('M' + F(xc - ringR * 0.3) + ' ' + F(holeY - ringR * 0.55 + ringR * 0.95) + 'a' + F(ringR) + ' ' + F(ringR) + ' 0 0 1 ' + F(ringR * 0.6) + ' 0', 'none', { stroke: mockyVisualMix(metal, '#ffffff', 0.5), strokeWidth: Math.max(1, w * 0.02) });
        return true;
      }
      if (m === 'clipboard') {
        var board = mockyVisualMix(wood, c, 0.2), sheet = pl, rows2 = nd.rows || 3, lc2 = mockyVisualMix(sheet, ink, 0.2);
        el(0.5, 0.995, 0.46, 0.01, shadowC);
        rr(0.02, 0.03, 0.98, 0.99, board, { rx: w * 0.06 }); rr(0.9, 0.05, 0.98, 0.97, mockyVisualMix(board, '#000000', 0.18), { rx: w * 0.04 });
        rr(0.09, 0.08, 0.91, 0.96, mockyVisualMix(sheet, ink, 0.08));
        rr(0.08, 0.07, 0.9, 0.95, sheet);
        rr(0.3, 0.005, 0.7, 0.08, metal, { rx: w * 0.03 }); rr(0.36, 0.04, 0.64, 0.11, mockyVisualMix(metal, '#000000', 0.2), { rx: w * 0.02 }); C(w * 0.5, h * 0.035, Math.min(w, h) * 0.02, pl);
        for (var cr = 0; cr < rows2; cr++) {
          var cy2 = 0.18 + 0.76 * (cr + 0.5) / rows2, bs = Math.min(0.09 * h, 0.12 * w), col = tone(cr);
          R(w * 0.16, h * cy2 - bs / 2, bs, bs, 'none', { stroke: lc2, strokeWidth: 1.3, rx: 2 });
          L('M' + F(w * 0.16 + bs * 0.2) + ' ' + F(h * cy2) + 'l' + F(bs * 0.28) + ' ' + F(bs * 0.3) + 'l' + F(bs * 0.6) + ' ' + F(-bs * 0.75), col, Math.max(2, bs * 0.16));
          ln([[0.36, cy2 - 0.012], [0.82, cy2 - 0.012]], lc2, 1.2); ln([[0.36, cy2 + 0.02], [0.66, cy2 + 0.02]], mockyVisualMix(sheet, ink, 0.12), 1);
        }
        return true;
      }
      if (m === 'envelope') {
        shadow();
        var env = mockyVisualMix(pl, nat('#e8d6b0'), 0.3), envSh = mockyVisualMix(env, ink, 0.12), envDk = mockyVisualMix(env, ink, 0.2);
        rr(0.03, 0.1, 0.97, 0.96, env, { stroke: envSh, strokeWidth: 1 });
        pg([[0.03, 0.96], [0.5, 0.58], [0.97, 0.96]], envSh);
        pg([[0.03, 0.1], [0.5, 0.62], [0.97, 0.1]], envDk);
        pg([[0.03, 0.1], [0.5, 0.56], [0.97, 0.1]], mockyVisualMix(env, ink, 0.06));
        rr(0.74, 0.16, 0.92, 0.42, pl, { stroke: c, strokeWidth: 1, strokeDasharray: '2 1.5' });
        rr(0.765, 0.19, 0.895, 0.39, c); C(w * 0.83, h * 0.27, Math.min(w, h) * 0.05, lt);
        L('M' + F(w * 0.6) + ' ' + F(h * 0.2) + 'q' + F(w * 0.04) + ' ' + F(-h * 0.04) + ' ' + F(w * 0.08) + ' 0t' + F(w * 0.08) + ' 0', mockyVisualMix(env, ink, 0.35), 1);
        C(w * 0.5, h * 0.6, Math.min(w, h) * 0.15, accent); C(w * 0.5, h * 0.6, Math.min(w, h) * 0.11, mockyVisualMix(accent, '#ffffff', 0.25));
        return true;
      }
      if (m === 'medal-hang') {
        var mtl = [nat('#e0b44c'), nat('#c9ccd0'), nat('#c9875a')][k] || mockyVisualMix(c, gold, 0.4), mtlSh = mockyVisualMix(mtl, '#000000', 0.25), mtlLt = mockyVisualMix(mtl, '#ffffff', 0.4), r5 = w * 0.46, my = h - r5 - h * 0.01;
        pg([[0.08, 0], [0.42, 0], [0.62, (my - r5 * 0.7) / h], [0.36, (my - r5 * 0.7) / h]], c);
        pg([[0.92, 0], [0.58, 0], [0.38, (my - r5 * 0.7) / h], [0.64, (my - r5 * 0.7) / h]], sh);
        ln([[0.2, 0], [0.47, (my - r5 * 0.8) / h]], lt, Math.max(1.5, w * 0.04));
        rr(0.38, (my - r5 * 1.08) / h, 0.62, (my - r5 * 0.86) / h, mtlSh, { rx: w * 0.04 });
        C(w * 0.5, my + r5 * 0.05, r5, mtlSh);
        C(w * 0.5, my, r5, mtl);
        C(w * 0.5, my, r5 * 0.76, mtlLt);
        C(w * 0.5, my, r5 * 0.76, 'none', { stroke: mtlSh, strokeWidth: 1, strokeDasharray: '2 2' });
        return true;
      }
      if (m === 'track') {
        // The straight of an athletics track: the grain of the rubber, a grass
        // verge and a white kerb each side, the lanes numbered at the start,
        // the starting blocks, the relay's changeover zone marked across every
        // lane, the chequered finish — and a runner per lane.
        var trk = mockyVisualMix(nat('#c9875a'), ground, 0.15), trkLt = mockyVisualMix(trk, '#ffffff', 0.85), trkSh = mockyVisualMix(trk, '#000000', 0.1), at = nd.at || [], nl2 = at.length || 1, lh = h / nl2;
        var grass = nat('#a7c995'), zoneC = nat('#f0cf5a'), vg = Math.min(h * 0.035, lh * 0.14);
        var trackAt0 = kids.length;
        rr(0, 0, 1, 1, trk);
        var grain = '', grain2 = '';
        for (var gq = 0; gq < 140; gq++) { var gx2 = w * ((gq * 53 + 11) % 197) / 197, gy2 = h * ((gq * 31 + 7) % 113) / 113; if (gq % 2) grain += 'M' + F(gx2) + ' ' + F(gy2) + 'h0.01'; else grain2 += 'M' + F(gx2) + ' ' + F(gy2) + 'h0.01'; }
        kids.push(e('path', { key: 'gr1', d: grain, stroke: trkLt, strokeOpacity: 0.35, strokeWidth: Math.max(1.4, h * 0.008), strokeLinecap: 'round', fill: 'none' }));
        kids.push(e('path', { key: 'gr2', d: grain2, stroke: trkSh, strokeOpacity: 0.5, strokeWidth: Math.max(1.4, h * 0.008), strokeLinecap: 'round', fill: 'none' }));
        R(0, 0, w, vg, grass); R(0, h - vg, w, vg, grass);
        L('M0 ' + F(vg) + 'H' + F(w) + 'M0 ' + F(h - vg) + 'H' + F(w), trkLt, Math.max(2, h * 0.012));
        for (var la = 1; la < nl2; la++) L('M0 ' + F(lh * la) + 'H' + F(w), trkLt, Math.max(1.2, h * 0.006));
        L('M' + F(w * 0.03) + ' ' + F(vg) + 'V' + F(h - vg), trkLt, Math.max(1.5, w * 0.006));
        // the changeover zone: two lines across each lane and its triangles
        [0.42, 0.6].forEach(function (zx2) {
          L('M' + F(w * zx2) + ' ' + F(vg) + 'V' + F(h - vg), zoneC, Math.max(1.2, w * 0.004));
          for (var zl = 0; zl < nl2; zl++) { var zy = lh * (zl + 0.5); P('M' + F(w * zx2) + ' ' + F(zy - lh * 0.12) + 'l' + F(lh * 0.16) + ' ' + F(lh * 0.12) + 'l' + F(-lh * 0.16) + ' ' + F(lh * 0.12) + 'Z', zoneC); }
        });
        // a lane number painted after the start, and the blocks on the line
        var seg = { 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg' };
        for (var ln2 = 0; ln2 < nl2; ln2++) {
          var dg = seg[(ln2 % 8) + 1], dh = Math.min(lh * 0.36, w * 0.04), dw = dh * 0.55, dx0 = w * 0.07, dy0 = lh * (ln2 + 0.5) - dh / 2, sg = '';
          var A = [dx0, dy0], B = [dx0 + dw, dy0], Cc = [dx0 + dw, dy0 + dh / 2], D = [dx0 + dw, dy0 + dh], E2 = [dx0, dy0 + dh], F2 = [dx0, dy0 + dh / 2];
          var segs = { a: [A, B], b: [B, Cc], c: [Cc, D], d: [D, E2], e: [E2, F2], f: [F2, A], g: [F2, Cc] };
          dg.split('').forEach(function (s2) { var q = segs[s2]; sg += 'M' + F(q[0][0]) + ' ' + F(q[0][1]) + 'L' + F(q[1][0]) + ' ' + F(q[1][1]); });
          L(sg, trkLt, Math.max(1, dh * 0.16));
          var by3 = lh * (ln2 + 0.5);
          P('M' + F(w * 0.038) + ' ' + F(by3 - lh * 0.2) + 'l' + F(w * 0.014) + ' ' + F(lh * 0.06) + 'v' + F(lh * 0.1) + 'h' + F(-w * 0.014) + 'Z', mockyVisualMix(ink, ground, 0.35));
          P('M' + F(w * 0.038) + ' ' + F(by3 + lh * 0.04) + 'l' + F(w * 0.014) + ' ' + F(lh * 0.06) + 'v' + F(lh * 0.1) + 'h' + F(-w * 0.014) + 'Z', mockyVisualMix(ink, ground, 0.35));
        }
        var cs = Math.max(3, Math.min(lh / 4, w * 0.02));
        for (var cy3 = 0; cy3 * cs < h; cy3++) for (var cx3 = 0; cx3 < 2; cx3++) R(w * 0.97 - cs * (2 - cx3), cy3 * cs, cs, Math.min(cs, h - cy3 * cs), (cy3 + cx3) % 2 ? ink : pl);
        at.forEach(function (f, i) {
          var ry3 = lh * (i + 0.5), rx3 = w * (0.14 + 0.72 * Math.max(0, Math.min(1, f))), rr3 = Math.min(lh * 0.3, w * 0.04), col = tone(i);
          L('M' + F(rx3 - rr3 * 4) + ' ' + F(ry3 - rr3 * 0.4) + 'h' + F(rr3 * 2.4) + 'M' + F(rx3 - rr3 * 3.4) + ' ' + F(ry3 + rr3 * 0.4) + 'h' + F(rr3 * 2), mockyVisualMix(trk, '#ffffff', 0.6), Math.max(1.2, rr3 * 0.2));
          kids.push(e('ellipse', { key: 'rs' + i, cx: rx3, cy: ry3 + rr3 * 0.8, rx: rr3 * 0.9, ry: rr3 * 0.25, fill: mockyVisualMix(trk, '#000000', 0.25) }));
          C(rx3, ry3, rr3, col); C(rx3, ry3, rr3 * 0.55, pl);
        });
        fadeEdges(trackAt0, 0.05, 0.03);
        return true;
      }
      if (m === 'party') {
        // The party itself, behind the balloons: bunting in two swags across
        // the top, a pennant in each item's colour in turn, confetti falling.
        var nPal = Math.max(1, nd.n || 3), y0 = h * 0.02, sag = h * 0.12, str = mockyVisualMix(ink, ground, 0.45);
        var swag = function (t) { var s2 = t < 0.5 ? t * 2 : t * 2 - 1, x0 = t < 0.5 ? 0 : w / 2; return [x0 + s2 * w / 2, y0 + 4 * sag * s2 * (1 - s2)]; };
        L('M0 ' + F(y0) + 'Q' + F(w / 4) + ' ' + F(y0 + sag * 2) + ' ' + F(w / 2) + ' ' + F(y0) + 'Q' + F(w * 3 / 4) + ' ' + F(y0 + sag * 2) + ' ' + F(w) + ' ' + F(y0), str, 1.2);
        var flags = Math.max(10, Math.round(w / 34)), fw = w / flags * 0.36;
        for (var fq = 0; fq < flags; fq++) {
          var t0 = (fq + 0.5) / flags, p0 = swag(t0 - 0.36 / flags), p1 = swag(t0 + 0.36 / flags), pm = swag(t0), col = tone(fq % nPal);
          P('M' + F(p0[0]) + ' ' + F(p0[1]) + 'L' + F(p1[0]) + ' ' + F(p1[1]) + 'L' + F(pm[0]) + ' ' + F(pm[1] + fw * 2.2) + 'Z', col);
          P('M' + F(pm[0]) + ' ' + F(pm[1]) + 'L' + F(p1[0]) + ' ' + F(p1[1]) + 'L' + F(pm[0]) + ' ' + F(pm[1] + fw * 2.2) + 'Z', mockyVisualMix(col, '#000000', 0.18));
        }
        for (var cq = 0; cq < 46; cq++) {
          var cx2 = w * ((cq * 61 + 17) % 101) / 101, cy2 = h * (0.24 + 0.72 * ((cq * 37 + 5) % 89) / 89), cs2 = Math.max(2, Math.min(w, h) * 0.012), colc = tone(cq % nPal);
          if (cq % 3 === 0) C(cx2, cy2, cs2 * 0.55, colc, { fillOpacity: 0.75 });
          else if (cq % 3 === 1) R(cx2, cy2, cs2 * 1.4, cs2 * 0.6, colc, { fillOpacity: 0.75, transform: 'rotate(' + ((cq * 47) % 180) + ' ' + F(cx2) + ' ' + F(cy2) + ')' });
          else L('M' + F(cx2) + ' ' + F(cy2) + 'q' + F(cs2) + ' ' + F(-cs2) + ' ' + F(cs2 * 2) + ' 0t' + F(cs2 * 2) + ' 0', colc, Math.max(1, cs2 * 0.4));
        }
        return true;
      }
      if (m === 'balloon') {
        // A latex balloon — a pear, not an egg — with its shine and its knot,
        // on a curled ribbon down to a present on the floor, the present's
        // ribbon and bow in the balloon's colour.
        var gW = w * 0.66, gH = Math.min(w * 0.5, h * 0.24), gX = (w - gW) / 2, gY = h - gH;
        var bR = Math.min(w * 0.46, (h - w * 0.5) * 0.3), bTop = h * 0.01, bH = bR * 2.25, bcx = w * 0.5, tipY = bTop + bH;
        var rib = mockyVisualMix(c, ink, 0.3), ry1 = tipY + bR * 0.12, rLen = Math.max(1, gY - gH * 0.1 - ry1), rp = 'M' + F(bcx) + ' ' + F(ry1) + 'C' + F(bcx + w * 0.2) + ' ' + F(ry1 + rLen * 0.3) + ' ' + F(bcx - w * 0.2) + ' ' + F(ry1 + rLen * 0.62) + ' ' + F(bcx) + ' ' + F(ry1 + rLen);
        L(rp, rib, Math.max(1, w * 0.016));
        var bp = 'M' + F(bcx) + ' ' + F(bTop) + 'C' + F(bcx + bR * 1.32) + ' ' + F(bTop) + ' ' + F(bcx + bR * 1.12) + ' ' + F(bTop + bH * 0.78) + ' ' + F(bcx) + ' ' + F(tipY) + 'C' + F(bcx - bR * 1.12) + ' ' + F(bTop + bH * 0.78) + ' ' + F(bcx - bR * 1.32) + ' ' + F(bTop) + ' ' + F(bcx) + ' ' + F(bTop) + 'Z';
        P(bp, c);
        P('M' + F(bcx + bR * 0.25) + ' ' + F(bTop + bH * 0.03) + 'C' + F(bcx + bR * 1.3) + ' ' + F(bTop + bH * 0.1) + ' ' + F(bcx + bR * 1.05) + ' ' + F(bTop + bH * 0.8) + ' ' + F(bcx) + ' ' + F(tipY) + 'C' + F(bcx + bR * 0.72) + ' ' + F(bTop + bH * 0.7) + ' ' + F(bcx + bR * 0.95) + ' ' + F(bTop + bH * 0.26) + ' ' + F(bcx + bR * 0.25) + ' ' + F(bTop + bH * 0.03) + 'Z', sh, { fillOpacity: 0.4 });
        kids.push(e('ellipse', { key: 'bg', cx: bcx - bR * 0.08, cy: bTop + bH * 0.4, rx: bR * 0.66, ry: bR * 0.76, fill: lt, fillOpacity: 0.3 }));
        kids.push(e('ellipse', { key: 'bl', cx: bcx - bR * 0.5, cy: bTop + bH * 0.2, rx: bR * 0.12, ry: bR * 0.3, fill: '#ffffff', fillOpacity: 0.7, transform: 'rotate(28 ' + F(bcx - bR * 0.5) + ' ' + F(bTop + bH * 0.2) + ')' }));
        C(bcx - bR * 0.22, bTop + bH * 0.07, Math.max(1, bR * 0.06), '#ffffff', { fillOpacity: 0.65 });
        C(bcx, bTop + bR * 0.945, bR * 0.5, mockyVisualMix(c, '#ffffff', 0.72));
        P('M' + F(bcx - bR * 0.13) + ' ' + F(tipY + bR * 0.15) + 'Q' + F(bcx) + ' ' + F(tipY + bR * 0.08) + ' ' + F(bcx + bR * 0.13) + ' ' + F(tipY + bR * 0.15) + 'L' + F(bcx) + ' ' + F(tipY - bR * 0.03) + 'Z', sh);
        // the present
        var box = mockyVisualMix(pl, c, 0.12), boxSh = mockyVisualMix(box, '#000000', 0.12), lid = mockyVisualMix(box, '#ffffff', 0.3);
        el(0.5, 0.995, 0.4, 0.02, shadowC);
        R(gX, gY + gH * 0.3, gW, gH * 0.7, box);
        R(gX + gW * 0.72, gY + gH * 0.3, gW * 0.28, gH * 0.7, boxSh);
        [[0.18, 0.55], [0.3, 0.85], [0.82, 0.6], [0.88, 0.88], [0.15, 0.85]].forEach(function (q) { C(gX + gW * q[0], gY + gH * q[1], Math.max(0.8, gW * 0.035), lt); });
        R(gX - gW * 0.05, gY + gH * 0.14, gW * 1.1, gH * 0.2, lid, { rx: 1 });
        R(gX + gW * 0.43, gY + gH * 0.14, gW * 0.14, gH * 0.86, c);
        R(gX - gW * 0.05, gY + gH * 0.2, gW * 1.1, gH * 0.08, c);
        kids.push(e('ellipse', { key: 'bw1', cx: bcx - gW * 0.14, cy: gY + gH * 0.06, rx: gW * 0.15, ry: gH * 0.12, fill: 'none', stroke: c, strokeWidth: Math.max(1.5, gW * 0.07), transform: 'rotate(-20 ' + F(bcx - gW * 0.14) + ' ' + F(gY + gH * 0.06) + ')' }));
        kids.push(e('ellipse', { key: 'bw2', cx: bcx + gW * 0.14, cy: gY + gH * 0.06, rx: gW * 0.15, ry: gH * 0.12, fill: 'none', stroke: c, strokeWidth: Math.max(1.5, gW * 0.07), transform: 'rotate(20 ' + F(bcx + gW * 0.14) + ' ' + F(gY + gH * 0.06) + ')' }));
        C(bcx, gY + gH * 0.14, Math.max(1.5, gW * 0.07), sh);
        return true;
      }
      if (m === 'crayon') {
        shadow();
        var tipH = Math.min(h * 0.18, w * 1.2), wrapT = tipH + h * 0.05;
        P('M' + F(w * 0.14) + ' ' + F(tipH) + 'L' + F(w * 0.5) + ' 0L' + F(w * 0.86) + ' ' + F(tipH) + 'Z', c);
        P('M' + F(w * 0.5) + ' 0L' + F(w * 0.86) + ' ' + F(tipH) + 'H' + F(w * 0.62) + 'Z', sh);
        R(w * 0.08, tipH, w * 0.84, h - tipH, c, { rx: w * 0.06 });
        R(w * 0.66, tipH, w * 0.26, h - tipH, sh);
        R(w * 0.06, wrapT, w * 0.88, h - wrapT - h * 0.03, mockyVisualMix(c, '#ffffff', 0.55));
        R(w * 0.66, wrapT, w * 0.28, h - wrapT - h * 0.03, mockyVisualMix(c, '#ffffff', 0.35));
        var zz = 'M' + F(w * 0.06) + ' ' + F(wrapT + h * 0.03);
        for (var zq = 1; zq <= 6; zq++) zz += 'L' + F(w * (0.06 + 0.88 * zq / 6)) + ' ' + F(wrapT + (zq % 2 ? 0.01 : 0.03) * h);
        L(zz, c, Math.max(1.2, w * 0.06));
        R(w * 0.06, h * 0.9, w * 0.88, h * 0.05, c);
        return true;
      }
      if (m === 'crate') {
        shadow();
        for (var fq = 0; fq < 9; fq++) { var fx2 = 0.14 + (fq % 5) * 0.18 + (fq > 4 ? 0.09 : 0), fy2 = fq > 4 ? 0.24 : 0.34; C(w * fx2, h * fy2, Math.min(w * 0.1, h * 0.14), fq % 3 ? c : sh); C(w * fx2 - w * 0.03, h * fy2 - h * 0.04, Math.min(w * 0.03, h * 0.04), lt); }
        rr(0.03, 0.36, 0.97, 0.98, wood);
        [0.36, 0.56, 0.76].forEach(function (y) { rr(0.03, y, 0.97, y + 0.16, wood); ln([[0.03, y + 0.17], [0.97, y + 0.17]], woodSh, 1.2); });
        rr(0.03, 0.36, 0.09, 0.98, woodSh); rr(0.91, 0.36, 0.97, 0.98, woodSh);
        rr(0.03, 0.36, 0.97, 0.4, woodLt);
        rr(0.32, 0.52, 0.68, 0.82, pl, { rx: h * 0.02, stroke: edge, strokeWidth: 1 });
        rr(0.32, 0.52, 0.68, 0.56, c, { rx: h * 0.02 });
        return true;
      }
      if (m === 'field') {
        // A kitchen garden: sky, sun and hills, a picket fence, then a raised
        // bed of planks per item from the back to the front, each growing its
        // own crop in turn — lettuces, staked tomatoes, squash, strawberries,
        // carrots, leeks — and a marker in the item's colour in its soil.
        var nr3 = nd.rows || 3, top0 = 0.2, sky = mockyVisualMix(nat('#d3e8ec'), ground, 0.25), hillA = nat('#bcd4a8'), hillB = nat('#a9c897'), lawn = nat('#c5dcae'), lawnSh = mockyVisualMix(lawn, '#000000', 0.08);
        var soil = nat('#86603f'), soilSh = mockyVisualMix(soil, '#000000', 0.28), soilLt = mockyVisualMix(soil, '#ffffff', 0.22), leafC = nat('#6c9f57'), leafLt = nat('#9cc77a'), leafSh = nat('#4d7c43');
        var fence = mockyVisualMix(pl, '#ffffff', 0.5), fenceSh = mockyVisualMix(fence, ink, 0.18);
        var fieldAt0 = kids.length;
        rr(0, 0, 1, 1, lawn);
        rr(0, 0, 1, top0, sky);
        C(w * 0.84, h * 0.07, Math.min(w, h) * 0.045, nat('#f1c85a'));
        [[0.2, 0.06, 0.07], [0.27, 0.05, 0.05], [0.55, 0.09, 0.05]].forEach(function (q) { el(q[0], q[1], q[2], q[2] * w / h * 0.45, '#ffffff', { fillOpacity: 0.85 }); });
        P('M0 ' + F(h * top0) + 'V' + F(h * 0.14) + 'Q' + F(w * 0.25) + ' ' + F(h * 0.08) + ' ' + F(w * 0.5) + ' ' + F(h * 0.15) + 'T' + F(w) + ' ' + F(h * 0.12) + 'V' + F(h * top0) + 'Z', hillA);
        P('M0 ' + F(h * top0) + 'V' + F(h * 0.17) + 'Q' + F(w * 0.4) + ' ' + F(h * 0.13) + ' ' + F(w * 0.7) + ' ' + F(h * 0.18) + 'T' + F(w) + ' ' + F(h * 0.17) + 'V' + F(h * top0) + 'Z', hillB);
        // the picket fence along the back
        var pk = Math.max(8, Math.round(w / 12)), pkw = w / pk;
        L('M0 ' + F(h * 0.175) + 'H' + F(w) + 'M0 ' + F(h * 0.205) + 'H' + F(w), fenceSh, Math.max(1, h * 0.008));
        for (var pq = 0; pq < pk; pq++) { var px0 = pq * pkw + pkw * 0.2; P('M' + F(px0) + ' ' + F(h * 0.22) + 'V' + F(h * 0.16) + 'L' + F(px0 + pkw * 0.3) + ' ' + F(h * 0.145) + 'L' + F(px0 + pkw * 0.6) + ' ' + F(h * 0.16) + 'V' + F(h * 0.22) + 'Z', fence, { stroke: fenceSh, strokeWidth: 0.6 }); }
        var band = (1 - top0 - 0.02) / nr3;
        for (var bi = 0; bi < nr3; bi++) {
          var b0 = top0 + band * bi, ix = 0.03 + 0.02 * (nr3 - 1 - bi), x0 = w * ix, x1 = w * (1 - ix), bH = h * band;
          var sTop = h * b0 + bH * 0.44, sFront = h * b0 + bH * 0.64, pBot = h * b0 + bH * 0.94, crop = bi % 6, col = tone(bi);
          kids.push(e('ellipse', { key: 'bs' + bi, cx: (x0 + x1) / 2, cy: pBot, rx: (x1 - x0) * 0.52, ry: bH * 0.06, fill: lawnSh }));
          // soil, then the front plank with its posts and its grain
          P('M' + F(x0 + w * 0.02) + ' ' + F(sTop) + 'H' + F(x1 - w * 0.02) + 'L' + F(x1) + ' ' + F(sFront) + 'H' + F(x0) + 'Z', soil);
          var dots = '';
          for (var dq = 0; dq < 16; dq++) dots += 'M' + F(x0 + (x1 - x0) * ((dq * 37 + 5) % 97) / 97) + ' ' + F(sTop + (sFront - sTop) * (0.2 + 0.6 * ((dq * 23) % 11) / 11)) + 'h0.01';
          kids.push(e('path', { key: 'sd' + bi, d: dots, stroke: soilLt, strokeWidth: Math.max(1.2, bH * 0.025), strokeLinecap: 'round', fill: 'none' }));
          R(x0, sFront, x1 - x0, pBot - sFront, wood);
          R(x0, sFront, x1 - x0, (pBot - sFront) * 0.14, woodLt);
          L('M' + F(x0) + ' ' + F((sFront + pBot) / 2) + 'H' + F(x1), woodSh, Math.max(0.8, bH * 0.012));
          L('M' + F(x0 + (x1 - x0) * 0.2) + ' ' + F(sFront + (pBot - sFront) * 0.3) + 'q' + F((x1 - x0) * 0.08) + ' ' + F(-(pBot - sFront) * 0.08) + ' ' + F((x1 - x0) * 0.16) + ' 0M' + F(x0 + (x1 - x0) * 0.6) + ' ' + F(sFront + (pBot - sFront) * 0.78) + 'q' + F((x1 - x0) * 0.08) + ' ' + F(-(pBot - sFront) * 0.08) + ' ' + F((x1 - x0) * 0.16) + ' 0', woodSh, 0.7);
          R(x0, sFront - bH * 0.04, w * 0.022, pBot - sFront + bH * 0.04, woodSh); R(x1 - w * 0.022, sFront - bH * 0.04, w * 0.022, pBot - sFront + bH * 0.04, woodSh);
          // the crop, along the bed
          var per = crop === 2 ? 3 : crop === 1 ? 4 : 6, gx0 = x0 + (x1 - x0) * 0.08, gx1 = x1 - (x1 - x0) * 0.18, base = (sTop + sFront) / 2, s = Math.min(bH * 0.55, (gx1 - gx0) / per * 0.75);
          for (var cq = 0; cq < per; cq++) {
            var gx = gx0 + (gx1 - gx0) * (per > 1 ? cq / (per - 1) : 0.5);
            if (crop === 0) {
              C(gx, base - s * 0.25, s * 0.42, leafSh);
              [[-0.25, -0.3], [0.25, -0.3], [0, -0.45], [-0.3, -0.1], [0.3, -0.1]].forEach(function (q) { C(gx + s * q[0], base + s * q[1], s * 0.24, leafLt); });
              C(gx, base - s * 0.32, s * 0.2, mockyVisualMix(leafLt, '#ffffff', 0.35));
            } else if (crop === 1) {
              L('M' + F(gx) + ' ' + F(base) + 'V' + F(base - s * 1.5), woodSh, Math.max(1, s * 0.06));
              [[-0.22, -1.25, -30], [0.22, -1.0, 30], [-0.24, -0.7, -30], [0.22, -0.45, 30]].forEach(function (q, j) { kids.push(e('ellipse', { key: 'tl' + bi + '-' + cq + '-' + j, cx: gx + s * q[0], cy: base + s * q[1], rx: s * 0.22, ry: s * 0.1, fill: j % 2 ? leafC : leafSh, transform: 'rotate(' + q[2] + ' ' + F(gx + s * q[0]) + ' ' + F(base + s * q[1]) + ')' })); });
              [[-0.12, -0.9], [0.15, -0.62], [-0.1, -0.35]].forEach(function (q) { var tx = gx + s * q[0], ty = base + s * q[1]; C(tx, ty, s * 0.15, nat('#d9533e')); C(tx - s * 0.05, ty - s * 0.05, s * 0.04, '#ffffff', { fillOpacity: 0.6 }); C(tx, ty - s * 0.13, s * 0.04, leafSh); });
            } else if (crop === 2) {
              // squash plants: big lobed leaves with their veins, a curl of
              // tendril, and the fruit — a ribbed pumpkin, or a butternut in turn
              var lf9 = function (lx, ly, r, rot, col) {
                kids.push(e('g', { key: 'lf' + bi + '-' + cq + '-' + kids.length, transform: 'translate(' + F(lx) + ' ' + F(ly) + ') rotate(' + rot + ') scale(' + F(r) + ')' },
                  e('path', { d: 'M0 0C-0.5 -0.08 -0.98 -0.42 -0.82 -0.84C-0.62 -1.06 -0.38 -0.9 -0.26 -1.0C-0.16 -1.16 0.16 -1.16 0.26 -1.0C0.38 -0.9 0.62 -1.06 0.82 -0.84C0.98 -0.42 0.5 -0.08 0 0Z', fill: col }),
                  e('path', { d: 'M0 0L0 -0.95M0 -0.2L-0.6 -0.75M0 -0.2L0.6 -0.75M0 -0.45L-0.3 -0.9M0 -0.45L0.3 -0.9', fill: 'none', stroke: leafLt, strokeWidth: 0.05, strokeLinecap: 'round' })));
              };
              lf9(gx - s * 0.35, base - s * 0.1, s * 0.5, -35, leafSh); lf9(gx + s * 0.45, base - s * 0.2, s * 0.48, 30, leafC); lf9(gx - s * 0.05, base - s * 0.35, s * 0.42, -5, leafC);
              L('M' + F(gx + s * 0.5) + ' ' + F(base - s * 0.25) + 'q' + F(s * 0.18) + ' ' + F(-s * 0.1) + ' ' + F(s * 0.14) + ' ' + F(-s * 0.22) + 'q' + F(-s * 0.04) + ' ' + F(-s * 0.08) + ' ' + F(-s * 0.1) + ' ' + F(-s * 0.02), leafLt, Math.max(0.6, s * 0.025));
              var sqx = gx + s * 0.08, sqy = base - s * 0.08, but = cq % 3 === 1;
              kids.push(e('ellipse', { key: 'sqs' + bi + '-' + cq, cx: sqx + s * 0.04, cy: sqy + s * 0.22, rx: s * 0.42, ry: s * 0.07, fill: '#000000', fillOpacity: 0.2 }));
              if (but) {
                var bc = nat('#e8c48a'), bcD = mockyVisualMix(bc, '#000000', 0.18);
                P('M' + F(sqx - s * 0.36) + ' ' + F(sqy + s * 0.1) + 'C' + F(sqx - s * 0.36) + ' ' + F(sqy - s * 0.12) + ' ' + F(sqx - s * 0.1) + ' ' + F(sqy - s * 0.12) + ' ' + F(sqx + s * 0.05) + ' ' + F(sqy - s * 0.06) + 'C' + F(sqx + s * 0.2) + ' ' + F(sqy - s * 0.02) + ' ' + F(sqx + s * 0.3) + ' ' + F(sqy - s * 0.12) + ' ' + F(sqx + s * 0.42) + ' ' + F(sqy - s * 0.06) + 'C' + F(sqx + s * 0.52) + ' ' + F(sqy) + ' ' + F(sqx + s * 0.48) + ' ' + F(sqy + s * 0.16) + ' ' + F(sqx + s * 0.36) + ' ' + F(sqy + s * 0.18) + 'C' + F(sqx + s * 0.2) + ' ' + F(sqy + s * 0.2) + ' ' + F(sqx + s * 0.1) + ' ' + F(sqy + s * 0.12) + ' ' + F(sqx - s * 0.04) + ' ' + F(sqy + s * 0.2) + 'C' + F(sqx - s * 0.2) + ' ' + F(sqy + s * 0.28) + ' ' + F(sqx - s * 0.36) + ' ' + F(sqy + s * 0.24) + ' ' + F(sqx - s * 0.36) + ' ' + F(sqy + s * 0.1) + 'Z', bc);
                kids.push(e('ellipse', { key: 'bb' + bi + '-' + cq, cx: sqx - s * 0.2, cy: sqy + s * 0.08, rx: s * 0.13, ry: s * 0.07, fill: bcD, fillOpacity: 0.5 }));
                kids.push(e('ellipse', { key: 'bh' + bi + '-' + cq, cx: sqx + s * 0.22, cy: sqy - s * 0.04, rx: s * 0.1, ry: s * 0.03, fill: '#ffffff', fillOpacity: 0.4 }));
                L('M' + F(sqx + s * 0.44) + ' ' + F(sqy - s * 0.04) + 'l' + F(s * 0.08) + ' ' + F(-s * 0.06), mockyVisualMix(leafSh, '#000000', 0.2), Math.max(1, s * 0.05));
              } else {
                var sqc = nat('#e8893a'), sqD = mockyVisualMix(sqc, '#000000', 0.2), sqL = mockyVisualMix(sqc, '#ffffff', 0.22), rx9 = s * 0.42, ry9 = s * 0.3;
                kids.push(e('ellipse', { key: 'pl' + bi + '-' + cq, cx: sqx - rx9 * 0.45, cy: sqy, rx: rx9 * 0.6, ry: ry9, fill: sqD }));
                kids.push(e('ellipse', { key: 'pr' + bi + '-' + cq, cx: sqx + rx9 * 0.45, cy: sqy, rx: rx9 * 0.6, ry: ry9, fill: sqD }));
                kids.push(e('ellipse', { key: 'pm' + bi + '-' + cq, cx: sqx, cy: sqy + ry9 * 0.02, rx: rx9 * 0.55, ry: ry9 * 1.02, fill: sqc }));
                L('M' + F(sqx - rx9 * 0.3) + ' ' + F(sqy - ry9 * 0.85) + 'Q' + F(sqx - rx9 * 0.5) + ' ' + F(sqy) + ' ' + F(sqx - rx9 * 0.3) + ' ' + F(sqy + ry9 * 0.88) + 'M' + F(sqx + rx9 * 0.3) + ' ' + F(sqy - ry9 * 0.85) + 'Q' + F(sqx + rx9 * 0.5) + ' ' + F(sqy) + ' ' + F(sqx + rx9 * 0.3) + ' ' + F(sqy + ry9 * 0.88), mockyVisualMix(sqD, '#000000', 0.2), Math.max(0.7, s * 0.025));
                kids.push(e('ellipse', { key: 'ph' + bi + '-' + cq, cx: sqx - rx9 * 0.12, cy: sqy - ry9 * 0.45, rx: rx9 * 0.12, ry: ry9 * 0.22, fill: sqL, fillOpacity: 0.8 }));
                L('M' + F(sqx) + ' ' + F(sqy - ry9 * 0.9) + 'q' + F(s * 0.02) + ' ' + F(-s * 0.14) + ' ' + F(s * 0.12) + ' ' + F(-s * 0.16), mockyVisualMix(leafSh, '#000000', 0.25), Math.max(1.2, s * 0.06));
              }
            } else if (crop === 3) {
              [[-0.2, -0.3, -30], [0.2, -0.3, 30], [0, -0.45, 0]].forEach(function (q, j) { kids.push(e('ellipse', { key: 'sw' + bi + '-' + cq + '-' + j, cx: gx + s * q[0], cy: base + s * q[1], rx: s * 0.18, ry: s * 0.24, fill: j === 2 ? leafC : leafSh, transform: 'rotate(' + q[2] + ' ' + F(gx + s * q[0]) + ' ' + F(base + s * q[1]) + ')' })); });
              [[-0.25, -0.05], [0.22, -0.02]].forEach(function (q) { var tx = gx + s * q[0], ty = base + s * q[1]; P('M' + F(tx - s * 0.11) + ' ' + F(ty - s * 0.08) + 'Q' + F(tx) + ' ' + F(ty - s * 0.16) + ' ' + F(tx + s * 0.11) + ' ' + F(ty - s * 0.08) + 'Q' + F(tx + s * 0.08) + ' ' + F(ty + s * 0.1) + ' ' + F(tx) + ' ' + F(ty + s * 0.16) + 'Q' + F(tx - s * 0.08) + ' ' + F(ty + s * 0.1) + ' ' + F(tx - s * 0.11) + ' ' + F(ty - s * 0.08) + 'Z', nat('#d8443f')); C(tx, ty, Math.max(0.6, s * 0.02), nat('#f3d36b')); });
              if (cq % 2) { C(gx, base - s * 0.62, s * 0.08, '#ffffff'); C(gx, base - s * 0.62, s * 0.03, nat('#f1c85a')); }
            } else if (crop === 4) {
              var tops = '';
              for (var fq = -2; fq <= 2; fq++) tops += 'M' + F(gx) + ' ' + F(base - s * 0.05) + 'Q' + F(gx + fq * s * 0.1) + ' ' + F(base - s * 0.5) + ' ' + F(gx + fq * s * 0.2) + ' ' + F(base - s * 0.85);
              L(tops, leafC, Math.max(0.8, s * 0.05));
              [-2, -1, 1, 2].forEach(function (fq2) { C(gx + fq2 * s * 0.2, base - s * 0.85, s * 0.07, leafLt); });
              kids.push(e('ellipse', { key: 'ca' + bi + '-' + cq, cx: gx, cy: base, rx: s * 0.12, ry: s * 0.08, fill: nat('#e9853a') }));
            } else {
              L('M' + F(gx) + ' ' + F(base) + 'Q' + F(gx - s * 0.05) + ' ' + F(base - s * 0.6) + ' ' + F(gx - s * 0.32) + ' ' + F(base - s * 1.1) + 'M' + F(gx) + ' ' + F(base) + 'V' + F(base - s * 1.25) + 'M' + F(gx) + ' ' + F(base) + 'Q' + F(gx + s * 0.05) + ' ' + F(base - s * 0.6) + ' ' + F(gx + s * 0.32) + ' ' + F(base - s * 1.05), nat('#6f9f8d'), Math.max(1.2, s * 0.1));
              R(gx - s * 0.07, base - s * 0.3, s * 0.14, s * 0.32, mockyVisualMix(pl, '#ffffff', 0.4), { rx: s * 0.05 });
            }
          }
          // the marker stuck in the soil, in the item's colour
          var mx = x1 - (x1 - x0) * 0.07;
          L('M' + F(mx) + ' ' + F(base + bH * 0.05) + 'V' + F(base - bH * 0.42), woodSh, Math.max(1, w * 0.006));
          R(mx - w * 0.035, base - bH * 0.5, w * 0.07, bH * 0.2, col, { rx: 1.5 });
          L('M' + F(mx - w * 0.022) + ' ' + F(base - bH * 0.4) + 'h' + F(w * 0.044), mockyVisualMix(col, '#ffffff', 0.7), Math.max(0.8, bH * 0.02));
        }
        fadeEdges(fieldAt0, 0.06, 0.08);
        return true;
      }
      if (m === 'conveyor') {
        // A production line: a belt on its legs under a gantry, a tool per item
        // hanging over the piece it works on — a saw first, a gripper last that
        // packs, a sander, a sprayer, a scanner or a press between — and the
        // piece changing on the way from a rough plank to a taped box.
        var nbx = nd.boxes || 3, slotF = 1 / nbx, frame = mockyVisualMix(ink, ground, 0.38), frameLt = mockyVisualMix(frame, '#ffffff', 0.22), frameSh = mockyVisualMix(frame, '#000000', 0.2);
        var beltTop = mockyVisualMix(ink, ground, 0.62), beltLine = mockyVisualMix(beltTop, '#000000', 0.15), hz = nat('#ecc75a'), carton = nat('#c9a06a'), cartonSh = mockyVisualMix(carton, '#000000', 0.18), cartonLt = mockyVisualMix(carton, '#ffffff', 0.22);
        var gT = 0.04, gB = 0.1, bY0 = 0.66, bY1 = 0.71, bY2 = 0.8;
        el(0.5, 0.985, 0.5, 0.015, shadowC);
        // the gantry and its posts
        rr(0.004, gT, 0.022, 0.97, frame); rr(0.978, gT, 0.996, 0.97, frame);
        rr(0, gT, 1, gB, frame, { rx: h * 0.01 }); rr(0, gT, 1, gT + 0.015, frameLt);
        var bolts = ''; for (var bq = 0; bq < 24; bq++) bolts += 'M' + F(w * (bq + 0.5) / 24) + ' ' + F(h * (gB - 0.02)) + 'h0.01';
        kids.push(e('path', { key: 'gb', d: bolts, stroke: frameLt, strokeWidth: Math.max(1.5, h * 0.012), strokeLinecap: 'round', fill: 'none' }));
        // the legs, the belt and its frame with a hazard stripe, the rollers
        [0.06, 0.35, 0.65, 0.94].forEach(function (x) { rr(x - 0.008, bY2, x + 0.008, 0.96, frame); rr(x - 0.02, 0.955, x + 0.02, 0.975, frameSh, { rx: 1 }); });
        pg([[0.03, bY0], [0.97, bY0], [0.985, bY1], [0.015, bY1]], beltTop);
        var cleats = ''; for (var cq = 0; cq < 40; cq++) { var tx = 0.03 + 0.94 * (cq + 0.5) / 40; cleats += 'M' + F(w * tx) + ' ' + F(h * bY0) + 'L' + F(w * (tx + (tx - 0.5) * 0.03)) + ' ' + F(h * bY1); }
        L(cleats, beltLine, 0.7);
        rr(0.015, bY1, 0.985, bY2, frame);
        var stripes = 'M' + F(w * 0.015) + ' ' + F(h * (bY1 + 0.012));
        var sw2 = Math.max(6, h * 0.04);
        for (var sx = w * 0.02; sx < w * 0.98; sx += sw2 * 2) P('M' + F(sx) + ' ' + F(h * (bY1 + 0.042)) + 'l' + F(sw2 * 0.6) + ' ' + F(-h * 0.03) + 'h' + F(sw2) + 'l' + F(-sw2 * 0.6) + ' ' + F(h * 0.03) + 'Z', hz);
        rr(0.015, bY1 + 0.012, 0.985, bY1 + 0.042, 'none', { stroke: hz, strokeWidth: 0.8 });
        for (var rq = 0; rq < 16; rq++) { var rx0 = w * (0.04 + 0.92 * (rq + 0.5) / 16); C(rx0, h * (bY2 - 0.022), Math.min(h * 0.016, w * 0.008), frameLt); }
        // each station: its tool, its piece
        for (var si = 0; si < nbx; si++) {
          var cx = w * slotF * (si + 0.5), col = tone(si), colSh = mockyVisualMix(col, '#000000', 0.25), colLt = mockyVisualMix(col, '#ffffff', 0.3), last = nbx > 1 && si === nbx - 1;
          var pw = Math.min(w * slotF * 0.5, h * 0.4), ph = Math.min(h * 0.2, pw * 0.6), pBase = h * (bY0 + 0.025), pTop = pBase - ph, dd = pw * 0.14;
          var kind = si === 0 ? 'saw' : last ? 'arm' : ['sand', 'spray', 'scan', 'press'][(si - 1) % 4];
          // the carriage on the gantry and the rod
          R(cx - pw * 0.22, h * (gB - 0.005), pw * 0.44, h * 0.035, frameLt, { rx: 2 });
          var toolBot = pTop - h * 0.06, rodTop = h * (gB + 0.03);
          // the piece — the model's drawing of it when it adapted one (G6)
          if (itemArt(si, cx - pw * 0.6, pBase - ph * 1.6, pw * 1.2, ph * 1.6)) {
            // drawn
          } else if (si === 0) {
            [[0, 0], [pw * 0.05, -ph * 0.42]].forEach(function (o, j) {
              var y1 = pBase + o[1], x1 = cx - pw * 0.55 + o[0];
              P('M' + F(x1) + ' ' + F(y1 - ph * 0.38) + 'L' + F(x1 + dd) + ' ' + F(y1 - ph * 0.38 - dd * 0.5) + 'H' + F(x1 + pw * 1.1 + dd) + 'L' + F(x1 + pw * 1.1) + ' ' + F(y1 - ph * 0.38) + 'Z', woodLt);
              R(x1, y1 - ph * 0.38, pw * 1.1, ph * 0.38, j ? wood : mockyVisualMix(wood, '#000000', 0.04));
              L('M' + F(x1 + pw * 0.05) + ' ' + F(y1 - ph * 0.26) + 'q' + F(pw * 0.3) + ' ' + F(-ph * 0.06) + ' ' + F(pw * 0.6) + ' 0t' + F(pw * 0.4) + ' 0M' + F(x1 + pw * 0.1) + ' ' + F(y1 - ph * 0.12) + 'q' + F(pw * 0.3) + ' ' + F(ph * 0.05) + ' ' + F(pw * 0.7) + ' 0', woodSh, 0.7);
              kids.push(e('ellipse', { key: 'kn' + j, cx: x1 + pw * 0.75, cy: y1 - ph * 0.2, rx: pw * 0.05, ry: ph * 0.06, fill: woodSh }));
            });
          } else if (last) {
            R(cx - pw * 0.45, pTop, pw * 0.9, ph, carton);
            P('M' + F(cx - pw * 0.45) + ' ' + F(pTop) + 'L' + F(cx - pw * 0.45 + dd) + ' ' + F(pTop - dd * 0.6) + 'H' + F(cx + pw * 0.45 + dd) + 'L' + F(cx + pw * 0.45) + ' ' + F(pTop) + 'Z', cartonLt);
            P('M' + F(cx + pw * 0.45) + ' ' + F(pTop) + 'L' + F(cx + pw * 0.45 + dd) + ' ' + F(pTop - dd * 0.6) + 'V' + F(pBase - dd * 0.6) + 'L' + F(cx + pw * 0.45) + ' ' + F(pBase) + 'Z', cartonSh);
            R(cx - pw * 0.06, pTop, pw * 0.12, ph * 0.5, mockyVisualMix(carton, '#ffffff', 0.45));
            P('M' + F(cx - pw * 0.06) + ' ' + F(pTop) + 'L' + F(cx - pw * 0.06 + dd) + ' ' + F(pTop - dd * 0.6) + 'h' + F(pw * 0.12) + 'L' + F(cx + pw * 0.06) + ' ' + F(pTop) + 'Z', mockyVisualMix(carton, '#ffffff', 0.55));
            R(cx - pw * 0.36, pTop + ph * 0.55, pw * 0.3, ph * 0.3, pl, { rx: 1 }); R(cx - pw * 0.36, pTop + ph * 0.55, pw * 0.3, ph * 0.08, col);
            L('M' + F(cx + pw * 0.2) + ' ' + F(pTop + ph * 0.85) + 'v' + F(-ph * 0.25) + 'm' + F(-pw * 0.05) + ' ' + F(ph * 0.07) + 'l' + F(pw * 0.05) + ' ' + F(-ph * 0.07) + 'l' + F(pw * 0.05) + ' ' + F(ph * 0.07), cartonSh, 1);
          } else {
            var tint = mockyVisualMix(wood, col, Math.min(0.85, 0.2 + 0.7 * si / Math.max(1, nbx - 1))), tintLt = mockyVisualMix(tint, '#ffffff', 0.3), tintSh = mockyVisualMix(tint, '#000000', 0.2);
            R(cx - pw * 0.45, pTop + ph * 0.2, pw * 0.9, ph * 0.8, tint, { rx: 1 });
            P('M' + F(cx - pw * 0.45) + ' ' + F(pTop + ph * 0.2) + 'L' + F(cx - pw * 0.45 + dd) + ' ' + F(pTop + ph * 0.2 - dd * 0.6) + 'H' + F(cx + pw * 0.45 + dd) + 'L' + F(cx + pw * 0.45) + ' ' + F(pTop + ph * 0.2) + 'Z', tintLt);
            P('M' + F(cx + pw * 0.45) + ' ' + F(pTop + ph * 0.2) + 'L' + F(cx + pw * 0.45 + dd) + ' ' + F(pTop + ph * 0.2 - dd * 0.6) + 'V' + F(pBase - dd * 0.6) + 'L' + F(cx + pw * 0.45) + ' ' + F(pBase) + 'Z', tintSh);
            R(cx - pw * 0.38, pTop + ph * 0.36, pw * 0.36, ph * 0.52, 'none', { stroke: tintSh, strokeWidth: 0.8, rx: 1 });
            R(cx + pw * 0.02, pTop + ph * 0.36, pw * 0.36, ph * 0.52, 'none', { stroke: tintSh, strokeWidth: 0.8, rx: 1 });
            C(cx - pw * 0.06, pTop + ph * 0.62, Math.max(1, pw * 0.02), tintSh); C(cx + pw * 0.06, pTop + ph * 0.62, Math.max(1, pw * 0.02), tintSh);
            if (si / Math.max(1, nbx - 1) > 0.4) L('M' + F(cx - pw * 0.4) + ' ' + F(pTop + ph * 0.3) + 'l' + F(pw * 0.2) + ' ' + F(ph * 0.4), '#ffffff', Math.max(1, pw * 0.03));
          }
          // the tool
          if (kind === 'saw') {
            var sr = Math.min(pw * 0.32, (toolBot - rodTop) * 0.45), sy = toolBot - sr * 0.3, teeth = 'M';
            L('M' + F(cx) + ' ' + F(rodTop) + 'V' + F(sy - sr), metal, Math.max(2, pw * 0.05));
            for (var tq = 0; tq < 32; tq++) { var an = Math.PI * 2 * tq / 32, rr2 = tq % 2 ? sr : sr * 0.86; teeth += (tq ? 'L' : '') + F(cx + Math.cos(an) * rr2) + ' ' + F(sy + Math.sin(an) * rr2); }
            P(teeth + 'Z', mockyVisualMix(metal, '#ffffff', 0.35), { stroke: mockyVisualMix(metal, '#000000', 0.2), strokeWidth: 0.6 });
            C(cx, sy, sr * 0.6, mockyVisualMix(metal, '#ffffff', 0.55));
            C(cx, sy, sr * 0.16, frame);
            P('M' + F(cx - sr * 1.15) + ' ' + F(sy) + 'A' + F(sr * 1.15) + ' ' + F(sr * 1.15) + ' 0 0 1 ' + F(cx + sr * 1.15) + ' ' + F(sy) + 'H' + F(cx + sr * 0.8) + 'A' + F(sr * 0.8) + ' ' + F(sr * 0.8) + ' 0 0 0 ' + F(cx - sr * 0.8) + ' ' + F(sy) + 'Z', col);
            [[1.3, 0.6], [1.5, 0.9], [1.1, 1.0], [-1.3, 0.8]].forEach(function (q) { C(cx + sr * q[0], sy + sr * q[1], Math.max(0.8, sr * 0.06), woodLt); });
          } else if (kind === 'sand') {
            var mH = (toolBot - rodTop) * 0.5;
            L('M' + F(cx) + ' ' + F(rodTop) + 'V' + F(toolBot - mH), metal, Math.max(2, pw * 0.05));
            R(cx - pw * 0.2, toolBot - mH, pw * 0.4, mH * 0.7, col, { rx: pw * 0.05 }); R(cx + pw * 0.08, toolBot - mH, pw * 0.12, mH * 0.7, colSh, { rx: pw * 0.04 });
            L('M' + F(cx - pw * 0.12) + ' ' + F(toolBot - mH * 0.8) + 'h' + F(pw * 0.16) + 'M' + F(cx - pw * 0.12) + ' ' + F(toolBot - mH * 0.62) + 'h' + F(pw * 0.16), colLt, 1);
            R(cx - pw * 0.03, toolBot - mH * 0.3, pw * 0.06, mH * 0.22, metal);
            kids.push(e('ellipse', { key: 'sd' + si, cx: cx, cy: toolBot, rx: pw * 0.36, ry: pw * 0.08, fill: mockyVisualMix(metal, '#ffffff', 0.3), stroke: frameSh, strokeWidth: 0.8 }));
            L('M' + F(cx - pw * 0.5) + ' ' + F(toolBot + h * 0.02) + 'q' + F(-pw * 0.06) + ' ' + F(-h * 0.02) + ' ' + F(-pw * 0.1) + ' 0M' + F(cx + pw * 0.5) + ' ' + F(toolBot + h * 0.02) + 'q' + F(pw * 0.06) + ' ' + F(-h * 0.02) + ' ' + F(pw * 0.1) + ' 0', woodLt, 1);
          } else if (kind === 'spray') {
            var bodyH = (toolBot - rodTop) * 0.55;
            L('M' + F(cx) + ' ' + F(rodTop) + 'V' + F(toolBot - bodyH), metal, Math.max(2, pw * 0.05));
            R(cx - pw * 0.14, toolBot - bodyH, pw * 0.28, bodyH * 0.75, col, { rx: pw * 0.14 });
            R(cx + pw * 0.04, toolBot - bodyH, pw * 0.1, bodyH * 0.75, colSh, { rx: pw * 0.05 });
            P('M' + F(cx - pw * 0.06) + ' ' + F(toolBot - bodyH * 0.25) + 'H' + F(cx + pw * 0.06) + 'L' + F(cx + pw * 0.03) + ' ' + F(toolBot) + 'H' + F(cx - pw * 0.03) + 'Z', metal);
            P('M' + F(cx) + ' ' + F(toolBot) + 'L' + F(cx + pw * 0.45) + ' ' + F(pTop + ph * 0.18) + 'H' + F(cx - pw * 0.45) + 'Z', col, { fillOpacity: 0.2 });
            [[-0.2, 0.4], [0.15, 0.5], [0, 0.7], [-0.3, 0.8], [0.3, 0.75], [0.08, 0.3]].forEach(function (q) { C(cx + pw * q[0], toolBot + (pTop + ph * 0.18 - toolBot) * q[1], Math.max(0.8, pw * 0.02), col); });
          } else if (kind === 'scan') {
            var aT = toolBot - (toolBot - rodTop) * 0.35;
            L('M' + F(cx) + ' ' + F(rodTop) + 'V' + F(aT), metal, Math.max(2, pw * 0.05));
            P('M' + F(cx - pw * 0.6) + ' ' + F(pBase) + 'V' + F(aT) + 'H' + F(cx + pw * 0.6) + 'V' + F(pBase) + 'H' + F(cx + pw * 0.5) + 'V' + F(aT + h * 0.04) + 'H' + F(cx - pw * 0.5) + 'V' + F(pBase) + 'Z', col);
            R(cx - pw * 0.2, aT + h * 0.04, pw * 0.4, h * 0.02, colSh);
            P('M' + F(cx - pw * 0.15) + ' ' + F(aT + h * 0.06) + 'H' + F(cx + pw * 0.15) + 'L' + F(cx + pw * 0.48) + ' ' + F(pTop + ph * 0.2) + 'H' + F(cx - pw * 0.48) + 'Z', accent, { fillOpacity: 0.18 });
            L('M' + F(cx - pw * 0.45) + ' ' + F(pTop + ph * 0.5) + 'H' + F(cx + pw * 0.45), accent, Math.max(1, h * 0.008));
          } else if (kind === 'press') {
            var cylH = (toolBot - rodTop) * 0.5;
            R(cx - pw * 0.18, rodTop, pw * 0.36, cylH, col, { rx: pw * 0.04 }); R(cx + pw * 0.06, rodTop, pw * 0.12, cylH, colSh);
            R(cx - pw * 0.04, rodTop + cylH, pw * 0.08, toolBot - rodTop - cylH - h * 0.03, mockyVisualMix(metal, '#ffffff', 0.4));
            R(cx - pw * 0.42, toolBot - h * 0.03, pw * 0.84, h * 0.035, frame, { rx: 2 });
          } else {
            // the gripper that packs: a jointed arm, its fingers round the box
            var j1 = [cx - pw * 0.4, rodTop + (toolBot - rodTop) * 0.45], j2 = [cx, toolBot - h * 0.02], aw2 = Math.max(3, pw * 0.11);
            C(cx, rodTop, aw2 * 0.9, colSh);
            L('M' + F(cx) + ' ' + F(rodTop) + 'L' + F(j1[0]) + ' ' + F(j1[1]) + 'L' + F(j2[0]) + ' ' + F(j2[1]), colSh, aw2 + 2);
            L('M' + F(cx) + ' ' + F(rodTop) + 'L' + F(j1[0]) + ' ' + F(j1[1]) + 'L' + F(j2[0]) + ' ' + F(j2[1]), col, aw2);
            C(j1[0], j1[1], aw2 * 0.75, colSh); C(j1[0], j1[1], aw2 * 0.35, colLt); C(j2[0], j2[1], aw2 * 0.6, colSh);
            L('M' + F(cx - pw * 0.3) + ' ' + F(pTop - dd * 0.6 + h * 0.015) + 'V' + F(j2[1]) + 'H' + F(cx + pw * 0.3) + 'V' + F(pTop - dd * 0.6 + h * 0.015), frame, Math.max(1.5, pw * 0.04));
          }
        }
        return true;
      }
      if (m === 'factory-hall') {
        shadow();
        var wallF = mockyVisualMix(c, ground, 0.45), wallFs = mockyVisualMix(wallF, '#000000', 0.15), roofF = mockyVisualMix(c, '#000000', 0.1), smoke = mockyVisualMix(ground, ink, 0.15);
        [[0.82, 0.14, 0.07], [0.86, 0.07, 0.09], [0.93, 0.02, 0.06]].forEach(function (q) { C(w * q[0], h * q[1], Math.min(w, h) * q[2], smoke); });
        rr(0.76, 0.12, 0.86, 0.5, mockyVisualMix(ink, ground, 0.35));
        rr(0.75, 0.12, 0.87, 0.16, mockyVisualMix(ink, ground, 0.2));
        rr(0.04, 0.48, 0.96, 0.98, wallF); rr(0.82, 0.48, 0.96, 0.98, wallFs);
        var saw = [[0.02, 0.5]];
        for (var sq3 = 0; sq3 < 4; sq3++) { saw.push([0.02 + sq3 * 0.24, 0.3]); saw.push([0.02 + (sq3 + 1) * 0.24, 0.5]); }
        pg(saw.concat([[0.98, 0.52], [0.02, 0.52]]), roofF);
        for (var gq = 0; gq < 4; gq++) pg([[0.03 + gq * 0.24, 0.47], [0.03 + gq * 0.24, 0.33], [0.2 + gq * 0.24, 0.45]], nat('#adcdd2'));
        C(w * 0.32, h * 0.66, Math.min(w, h) * 0.12, pl);
        rr(0.56, 0.62, 0.86, 0.98, mockyVisualMix(wallF, ink, 0.3));
        var dl = ''; for (var dq = 1; dq < 6; dq++) dl += 'M' + F(w * 0.56) + ' ' + F(h * (0.62 + dq * 0.06)) + 'H' + F(w * 0.86);
        L(dl, mockyVisualMix(wallF, ink, 0.45), 1);
        return true;
      }
      if (m === 'traffic-light') {
        var body2 = mockyVisualMix(ink, ground, 0.2), bodyLt = mockyVisualMix(body2, '#ffffff', 0.15), lampsC = [nat('#d9534f'), nat('#e8b84a'), nat('#4caf74')];
        rr(0.44, 0.76, 0.56, 1, metal); el(0.5, 0.995, 0.3, 0.008, shadowC);
        rr(0.1, 0.0, 0.9, 0.76, body2, { rx: w * 0.16 });
        rr(0.1, 0.0, 0.3, 0.76, bodyLt, { rx: w * 0.12 });
        for (var lq = 0; lq < 3; lq++) {
          var ly2 = 0.13 + 0.25 * lq, lr = Math.min(w * 0.3, h * 0.1), lc3 = lampsC[lq];
          P('M' + F(w * 0.16) + ' ' + F(h * ly2 - lr * 1.1) + 'H' + F(w * 0.84) + 'L' + F(w * 0.94) + ' ' + F(h * ly2 - lr * 1.5) + 'H' + F(w * 0.06) + 'Z', mockyVisualMix(body2, '#000000', 0.3));
          C(w * 0.5, h * ly2, lr * 1.08, mockyVisualMix(body2, '#000000', 0.35));
          C(w * 0.5, h * ly2, lr, lc3);
          C(w * 0.5 - lr * 0.3, h * ly2 - lr * 0.3, lr * 0.32, mockyVisualMix(lc3, '#ffffff', 0.55));
        }
        return true;
      }
      if (m === 'cone') {
        shadow();
        var cn = mockyVisualMix(nat('#e8763a'), c, 0.3), cnSh = mockyVisualMix(cn, '#000000', 0.2), band = pl;
        rr(0.04, 0.88, 0.96, 0.98, mockyVisualMix(ink, ground, 0.3), { rx: h * 0.02 });
        pg([[0.42, 0.04], [0.58, 0.04], [0.84, 0.88], [0.16, 0.88]], cn);
        pg([[0.5, 0.04], [0.58, 0.04], [0.84, 0.88], [0.6, 0.88]], cnSh);
        pg([[0.33, 0.32], [0.67, 0.32], [0.72, 0.48], [0.28, 0.48]], band);
        pg([[0.24, 0.6], [0.76, 0.6], [0.8, 0.74], [0.2, 0.74]], band);
        rr(0.42, 0.02, 0.58, 0.06, cnSh, { rx: h * 0.01 });
        return true;
      }
      if (m === 'theatre') {
        var cf = nd.curt || 0.12, curtain = mockyVisualMix(nat('#b03a3a'), c, 0.15), curtSh = mockyVisualMix(curtain, '#000000', 0.25), curtLt = mockyVisualMix(curtain, '#ffffff', 0.18), backC = mockyVisualMix(ink, '#241a2e', 0.5);
        rr(0, 0, 1, 1, backC, { rx: h * 0.02 });
        C(w * 0.5, h * 0.55, Math.min(w, h) * 0.4, mockyVisualMix(backC, nat('#e8c25a'), 0.12));
        rr(0, 0.9, 1, 1, wood); rr(0, 0.9, 1, 0.915, woodLt);
        for (var fl = 0; fl < 9; fl++) C(w * (0.15 + 0.7 * fl / 8), h * 0.905, Math.min(w, h) * 0.008, nat('#e8c25a'));
        [0, 1].forEach(function (sd) {
          var x0 = sd ? 1 - cf : 0, x1 = sd ? 1 : cf;
          rr(x0, 0, x1, 0.92, curtain);
          for (var pq3 = 0; pq3 < 4; pq3++) { var fx3 = x0 + (x1 - x0) * (pq3 + 0.5) / 4; ln([[fx3, 0.08], [fx3 + (sd ? 0.01 : -0.01), 0.9]], pq3 % 2 ? curtSh : curtLt, Math.max(1.5, w * cf * 0.06)); }
          C(w * (sd ? 1 - cf * 0.9 : cf * 0.9), h * 0.55, Math.min(w, h) * 0.015, nat('#e8c25a'));
        });
        rr(0, 0, 1, 0.12, curtSh);
        var swag = 'M0 ' + F(h * 0.12);
        for (var sw3 = 0; sw3 < 6; sw3++) swag += 'Q' + F(w * (sw3 + 0.5) / 6) + ' ' + F(h * 0.2) + ' ' + F(w * (sw3 + 1) / 6) + ' ' + F(h * 0.12);
        P(swag + 'V0H0Z', curtain);
        L('M0 ' + F(h * 0.03) + 'H' + F(w), nat('#e8c25a'), Math.max(1.5, h * 0.008));
        return true;
      }
      if (m === 'frame-art') {
        var gilt = mockyVisualMix(wood, gold, 0.5), giltSh = mockyVisualMix(gilt, '#000000', 0.25), canvas = mockyVisualMix(pl, c, 0.12), kk = (k || 0) % 3;
        L('M' + F(w * 0.3) + ' ' + F(h * 0.12) + 'L' + F(w * 0.5) + ' 0L' + F(w * 0.7) + ' ' + F(h * 0.12), mockyVisualMix(ground, ink, 0.4), 1);
        C(w * 0.5, h * 0.005, Math.max(1.5, w * 0.012), metal);
        rr(0.04, 0.14, 0.98, 0.99, mockyVisualMix(ground, ink, 0.12));
        rr(0.02, 0.12, 0.96, 0.97, gilt);
        rr(0.02, 0.12, 0.96, 0.15, mockyVisualMix(gilt, '#ffffff', 0.3)); rr(0.93, 0.12, 0.96, 0.97, giltSh);
        rr(0.1, 0.2, 0.88, 0.89, canvas);
        if (kk === 0) { pg([[0.1, 0.89], [0.1, 0.62], [0.32, 0.42], [0.52, 0.64], [0.66, 0.5], [0.88, 0.7], [0.88, 0.89]], c); pg([[0.32, 0.42], [0.4, 0.5], [0.24, 0.5]], pl); C(w * 0.72, h * 0.32, Math.min(w, h) * 0.06, accent); }
        else if (kk === 1) { C(w * 0.49, h * 0.5, Math.min(w, h) * 0.16, c); rr(0.3, 0.68, 0.68, 0.89, sh, { rx: w * 0.1 }); C(w * 0.49, h * 0.5, Math.min(w, h) * 0.16, 'none', { stroke: lt, strokeWidth: 1.2 }); }
        else { rr(0.18, 0.3, 0.5, 0.6, c); C(w * 0.64, h * 0.42, Math.min(w, h) * 0.12, accent); pg([[0.3, 0.82], [0.6, 0.62], [0.8, 0.82]], sh); }
        return true;
      }
      if (m === 'umbrella') {
        // A big umbrella in the rain: streaks of rain in two depths that stop
        // where the canopy shelters, beads of water on the panels, a sheen on
        // the wet fabric, its hem in shade, drops hanging from every rib tip
        // and falling from them, the shadow of the dry ground under it.
        var np2 = nd.panels || 3, rain = mockyVisualMix(nat('#9cc4d8'), ground, 0.15), rainD = mockyVisualMix(nat('#6c9fbd'), ground, 0.1), apx = 0.5, apy = 0.08, rimY = 0.64, cwF = Math.min(1, 2.3 * h / w);
        var ribX = function (q) { return 0.5 + (0.05 + 0.9 * q / np2 - 0.5) * cwF; }, cx0 = ribX(0), cx1 = ribX(np2), mm4 = Math.min(w, h);
        el(0.5, 0.985, (cx1 - cx0) * 0.42, 0.025, shadowC);
        var rFar = '', rNear = '', spl = '';
        for (var rq2 = 0; rq2 < 130; rq2++) {
          var rx4 = ((rq2 * 37) % 101) / 101, ry4 = ((rq2 * 53) % 89) / 89 * 0.9, len = 0.07 + ((rq2 * 29) % 7) / 7 * 0.09;
          if (rx4 > cx0 - 0.015 && rx4 < cx1 + 0.015 && ry4 + len > apy) continue;
          if (rq2 % 3) rFar += 'M' + F(w * rx4) + ' ' + F(h * ry4) + 'l' + F(-w * 0.006) + ' ' + F(h * len);
          else rNear += 'M' + F(w * rx4) + ' ' + F(h * ry4) + 'l' + F(-w * 0.009) + ' ' + F(h * len * 1.3);
        }
        stroke(rFar, rain, Math.max(0.8, mm4 * 0.008), 0.6); stroke(rNear, rainD, Math.max(1.1, mm4 * 0.013), 0.85);
        [[0.08, 0.1], [0.27, 0.07], [0.8, 0.09], [0.94, 0.06]].forEach(function (q) { if (q[0] > cx0 - 0.02 && q[0] < cx1 + 0.02) return; kids.push(e('ellipse', { key: 'pd' + q[0], cx: w * q[0], cy: h * 0.975, rx: w * q[1], ry: mm4 * 0.025, fill: rain, fillOpacity: 0.45 })); kids.push(e('ellipse', { key: 'pr' + q[0], cx: w * q[0], cy: h * 0.975, rx: w * q[1] * 0.5, ry: mm4 * 0.012, fill: 'none', stroke: rainD, strokeWidth: 0.8, strokeOpacity: 0.7 })); });
        for (var sp9 = 0; sp9 < 9; sp9++) { var sx9 = ((sp9 * 41) % 97) / 97; if (sx9 > cx0 - 0.02 && sx9 < cx1 + 0.02) continue; var sxp = w * sx9, syp = h * 0.97, sl = mm4 * 0.03; spl += 'M' + F(sxp - sl) + ' ' + F(syp - sl * 0.3) + 'l' + F(-sl * 0.4) + ' ' + F(-sl * 0.6) + 'M' + F(sxp) + ' ' + F(syp - sl * 0.4) + 'v' + F(-sl * 0.8) + 'M' + F(sxp + sl) + ' ' + F(syp - sl * 0.3) + 'l' + F(sl * 0.4) + ' ' + F(-sl * 0.6); }
        stroke(spl, rainD, Math.max(0.8, mm4 * 0.007), 0.8);
        var order4 = []; for (var oq = 0; oq < np2; oq++) order4.push(oq); order4.sort(function (x, y) { return Math.abs(y + 0.5 - np2 / 2) - Math.abs(x + 0.5 - np2 / 2); });
        order4.forEach(function (pq4) {
          var x0r = ribX(pq4), x1r = ribX(pq4 + 1), col = tone(pq4), face4 = pq4 % 2 ? mockyVisualMix(col, '#ffffff', 0.18) : col, xm = (x0r + x1r) / 2;
          P('M' + F(w * apx) + ' ' + F(h * apy) + 'Q' + F(w * (x0r + (x0r - 0.5) * 0.3)) + ' ' + F(h * 0.14) + ' ' + F(w * x0r) + ' ' + F(h * rimY) + 'Q' + F(w * xm) + ' ' + F(h * (rimY - 0.12)) + ' ' + F(w * x1r) + ' ' + F(h * rimY) + 'Q' + F(w * (x1r + (x1r - 0.5) * 0.3)) + ' ' + F(h * 0.14) + ' ' + F(w * apx) + ' ' + F(h * apy) + 'Z', face4);
          // the hem in shade, the inside of the fabric turning under
          P('M' + F(w * x0r) + ' ' + F(h * rimY) + 'Q' + F(w * xm) + ' ' + F(h * (rimY - 0.12)) + ' ' + F(w * x1r) + ' ' + F(h * rimY) + 'Q' + F(w * xm) + ' ' + F(h * (rimY - 0.2)) + ' ' + F(w * x0r) + ' ' + F(h * rimY) + 'Z', mockyVisualMix(col, '#000000', 0.22));
          // a wet sheen down the middle of the panel
          var mx = apx + (xm - apx) * 0.55;
          stroke('M' + F(w * (apx + (xm - apx) * 0.18)) + ' ' + F(h * (apy + 0.06)) + 'Q' + F(w * (mx + (xm - 0.5) * 0.12)) + ' ' + F(h * 0.22) + ' ' + F(w * (apx + (xm - apx) * 0.78)) + ' ' + F(h * (rimY - 0.14)), '#ffffff', Math.max(1.2, mm4 * 0.02), 0.28);
        });
        for (var rb2 = 1; rb2 < np2; rb2++) { var xr = ribX(rb2); L('M' + F(w * apx) + ' ' + F(h * apy) + 'Q' + F(w * (xr + (xr - 0.5) * 0.3)) + ' ' + F(h * 0.14) + ' ' + F(w * xr) + ' ' + F(h * rimY), mockyVisualMix(ink, ground, 0.35), 1); }
        for (var bd9 = 0; bd9 < 22; bd9++) {
          var bxq = cx0 + 0.06 + (cx1 - cx0 - 0.12) * (((bd9 * 37) % 23) / 23), byq = apy + 0.08 + (rimY - apy - 0.2) * (((bd9 * 17) % 13) / 13), dome = Math.abs(bxq - 0.5) / Math.max(0.01, (cx1 - cx0) / 2);
          if (byq < apy + 0.06 + dome * dome * 0.4) continue;
          var br9 = Math.max(0.9, mm4 * (0.008 + ((bd9 * 7) % 5) * 0.0015));
          C(w * bxq + br9 * 0.25, h * byq + br9 * 0.3, br9, '#000000', { fillOpacity: 0.12 }); C(w * bxq, h * byq, br9, '#ffffff', { fillOpacity: 0.7 }); C(w * bxq - br9 * 0.3, h * byq - br9 * 0.3, br9 * 0.35, '#ffffff');
        }
        for (var dq9 = 0; dq9 <= np2; dq9++) {
          var tx9 = w * ribX(dq9), ty9 = h * rimY, d9 = Math.max(1.6, mm4 * 0.022);
          C(tx9, ty9, Math.max(1, mm4 * 0.008), metal);
          P('M' + F(tx9) + ' ' + F(ty9 + d9 * 0.6) + 'q' + F(d9 * 0.9) + ' ' + F(d9 * 1.5) + ' 0 ' + F(d9 * 2.1) + 'q' + F(-d9 * 0.9) + ' ' + F(-d9 * 0.6) + ' 0 ' + F(-d9 * 2.1) + 'Z', rainD);
          P('M' + F(tx9) + ' ' + F(ty9 + d9 * (dq9 % 2 ? 6 : 4)) + 'q' + F(d9 * 0.8) + ' ' + F(d9 * 1.3) + ' 0 ' + F(d9 * 1.8) + 'q' + F(-d9 * 0.8) + ' ' + F(-d9 * 0.5) + ' 0 ' + F(-d9 * 1.8) + 'Z', rain);
        }
        L('M' + F(w * apx) + ' ' + F(h * apy) + 'V' + F(h * 0.005), metal, Math.max(2, w * 0.004));
        C(w * apx, h * 0.005, Math.max(1.5, w * 0.004), metal);
        var handle = mockyVisualMix(wood, c, 0.15);
        L('M' + F(w * apx) + ' ' + F(h * apy) + 'V' + F(h * 0.86), mockyVisualMix(ink, ground, 0.3), Math.max(2, w * 0.005));
        L('M' + F(w * apx) + ' ' + F(h * 0.84) + 'V' + F(h * 0.92) + 'q0 ' + F(h * 0.07) + ' ' + F(-w * 0.025) + ' ' + F(h * 0.07) + 'q' + F(-w * 0.02) + ' 0 ' + F(-w * 0.02) + ' ' + F(-h * 0.04), handle, Math.max(3, w * 0.009));
        R(w * apx - Math.max(2, w * 0.006), h * 0.82, Math.max(4, w * 0.012), h * 0.025, metal, { rx: 1 });
        return true;
      }
      if (m === 'bridge') {
        // A stone bridge in its landscape: sky, hills and the trees of the far
        // bank seen through the arches, the river and the bridge's reflection
        // in it, arches of dressed stones with their keystones, and a pier per
        // item — its cutwater in the current, a medallion in its colour, a
        // lamp above it on the balustrade. The bridge runs on past both edges.
        var npl = nd.pillars || 3, sp = 1 / npl, rad = Math.min(w, h) * 0.035;
        var sky = mockyVisualMix(nat('#d4e9ee'), ground, 0.2), skyLo = mockyVisualMix(sky, '#ffffff', 0.35), hillA = nat('#c1d7b0'), hillB = nat('#a8c79a'), treeC = nat('#87ad78'), treeSh = mockyVisualMix(treeC, '#000000', 0.18);
        var stone = mockyVisualMix(nat('#e2cda3'), ink, 0.06), stoneSh = mockyVisualMix(stone, '#000000', 0.2), stoneLt = mockyVisualMix(stone, '#ffffff', 0.32), jointC = mockyVisualMix(stone, '#000000', 0.13);
        var waterC = nat('#9cc7d3'), waterLt = mockyVisualMix(waterC, '#ffffff', 0.5), waterSh = mockyVisualMix(waterC, '#000000', 0.1);
        var parY = h * 0.17, deckY = h * 0.27, springY = h * 0.56, waterY = h * 0.76, pw = w * Math.min(0.07, 0.34 * sp), arx = (w * sp - pw) / 2, ary = h * 0.22, vt = Math.min(w * 0.025, h * 0.05);
        var clipId = id + '-' + key + '-brg', at0 = kids.length;
        // the landscape behind
        R(0, 0, w, waterY, sky); R(0, waterY * 0.55, w, waterY * 0.45, skyLo, { fillOpacity: 0.6 });
        [[0.18, 0.1, 0.06], [0.24, 0.085, 0.045], [0.7, 0.07, 0.05]].forEach(function (q) { kids.push(e('ellipse', { key: 'cl' + kids.length, cx: w * q[0], cy: h * q[1], rx: w * q[2], ry: w * q[2] * 0.35, fill: '#ffffff', fillOpacity: 0.85 })); });
        P('M0 ' + F(waterY) + 'V' + F(h * 0.5) + 'Q' + F(w * 0.2) + ' ' + F(h * 0.38) + ' ' + F(w * 0.42) + ' ' + F(h * 0.5) + 'T' + F(w * 0.8) + ' ' + F(h * 0.44) + 'T' + F(w) + ' ' + F(h * 0.48) + 'V' + F(waterY) + 'Z', hillA);
        P('M0 ' + F(waterY) + 'V' + F(h * 0.62) + 'Q' + F(w * 0.3) + ' ' + F(h * 0.55) + ' ' + F(w * 0.55) + ' ' + F(h * 0.63) + 'T' + F(w) + ' ' + F(h * 0.6) + 'V' + F(waterY) + 'Z', hillB);
        for (var tq = 0; tq < Math.round(w / 14); tq++) { var tx = w * ((tq * 37 + 9) % 101) / 101, tr = h * (0.03 + 0.015 * (tq % 3)), ty = waterY - h * 0.03 - tr * 0.6; R(tx - 1, ty, 2, waterY - ty, treeSh); C(tx, ty, tr, tq % 2 ? treeC : treeSh); }
        // the river
        R(0, waterY, w, h - waterY, waterC);
        // the bridge, as one shape with its arches cut out
        var body = 'M0 ' + F(deckY) + 'H' + F(w) + 'V' + F(waterY) + 'H0Z';
        var archAt = function (j) { return w * sp * j; };
        for (var aj = 0; aj <= npl; aj++) {
          var ax = archAt(aj), a0 = ax - arx, a1 = ax + arx;
          if (aj === 0) body += 'M0 ' + F(waterY) + 'V' + F(springY - ary) + 'A' + F(arx) + ' ' + F(ary) + ' 0 0 1 ' + F(a1) + ' ' + F(springY) + 'V' + F(waterY) + 'Z';
          else if (aj === npl) body += 'M' + F(w) + ' ' + F(waterY) + 'V' + F(springY - ary) + 'A' + F(arx) + ' ' + F(ary) + ' 0 0 0 ' + F(a0) + ' ' + F(springY) + 'V' + F(waterY) + 'Z';
          else body += 'M' + F(a0) + ' ' + F(waterY) + 'V' + F(springY) + 'A' + F(arx) + ' ' + F(ary) + ' 0 0 1 ' + F(a1) + ' ' + F(springY) + 'V' + F(waterY) + 'Z';
        }
        // its reflection, then the bridge itself
        kids.push(e('g', { key: 'refl', transform: 'matrix(1 0 0 -1 0 ' + F(waterY * 2) + ')', opacity: 0.28 }, e('path', { d: body, fill: stoneSh, fillRule: 'evenodd' })));
        var rip = '';
        for (var rq = 0; rq < 7; rq++) { var ry0 = waterY + (h - waterY) * (0.12 + 0.13 * rq), rx0 = w * ((rq * 29) % 17) / 17 * 0.5; rip += 'M' + F(rx0) + ' ' + F(ry0) + 'h' + F(w * 0.18) + 'M' + F(rx0 + w * 0.45) + ' ' + F(ry0 + h * 0.01) + 'h' + F(w * 0.12); }
        L(rip, waterLt, Math.max(1, h * 0.008));
        P(body, stone, { fillRule: 'evenodd' });
        // dressed stone: courses and staggered joints, kept inside the masonry
        var bClip = clipId + '-m', courses = '', ch2 = Math.max(6, h * 0.045);
        for (var cy4 = deckY + ch2, row = 0; cy4 < waterY; cy4 += ch2, row++) {
          courses += 'M0 ' + F(cy4) + 'H' + F(w);
          for (var jx = (row % 2 ? 0.5 : 0) * ch2 * 2; jx < w; jx += ch2 * 2) courses += 'M' + F(jx) + ' ' + F(cy4) + 'v' + F(-ch2);
        }
        kids.push(e('defs', { key: 'bdefs' }, e('clipPath', { id: bClip }, e('path', { d: body, clipRule: 'evenodd' }))));
        kids.push(e('g', { key: 'bjoints', clipPath: 'url(#' + bClip + ')' }, e('path', { d: courses, fill: 'none', stroke: jointC, strokeWidth: 0.7 })));
        // the arches: the shadow under each, its ring of voussoirs, its keystone
        for (var vj = 0; vj <= npl; vj++) {
          var vx = archAt(vj), ring = '', soffit = '';
          var arcPt = function (a, k2) { return [vx + Math.cos(a) * (arx + k2), springY - Math.sin(a) * (ary + k2)]; };
          for (var va = 0; va <= 12; va++) {
            var an = Math.PI * va / 12, p0 = arcPt(an, 0), p1 = arcPt(an, vt);
            if (p0[0] < 0 || p0[0] > w) continue;
            ring += 'M' + F(p0[0]) + ' ' + F(p0[1]) + 'L' + F(p1[0]) + ' ' + F(p1[1]);
          }
          var o0 = arcPt(Math.PI, vt), o1 = arcPt(0, vt);
          ring += 'M' + F(o0[0]) + ' ' + F(o0[1]) + 'A' + F(arx + vt) + ' ' + F(ary + vt) + ' 0 0 1 ' + F(o1[0]) + ' ' + F(o1[1]);
          soffit = 'M' + F(vx - arx) + ' ' + F(springY) + 'A' + F(arx) + ' ' + F(ary) + ' 0 0 1 ' + F(vx + arx) + ' ' + F(springY);
          L(soffit, stoneSh, Math.max(2, vt * 0.5));
          L(ring, stoneSh, 0.8);
          var kTop = springY - ary - vt * 1.25, kBot = springY - ary + 1;
          if (vx > 0 && vx < w) P('M' + F(vx - vt * 0.55) + ' ' + F(kTop) + 'H' + F(vx + vt * 0.55) + 'L' + F(vx + vt * 0.38) + ' ' + F(kBot) + 'H' + F(vx - vt * 0.38) + 'Z', stoneLt, { stroke: stoneSh, strokeWidth: 0.8 });
        }
        // the piers: a cutwater in the current, a medallion, a lamp
        for (var pi2 = 0; pi2 < npl; pi2++) {
          var pc = w * sp * (pi2 + 0.5), col = tone(pi2), cwT = springY + h * 0.05;
          R(pc - pw * 0.34, cwT, pw * 0.68, waterY - cwT + 1, stoneLt);
          R(pc, cwT, pw * 0.34, waterY - cwT + 1, stoneSh);
          P('M' + F(pc - pw * 0.34) + ' ' + F(cwT) + 'L' + F(pc) + ' ' + F(cwT - h * 0.045) + 'V' + F(cwT) + 'Z', stoneLt);
          P('M' + F(pc) + ' ' + F(cwT - h * 0.045) + 'L' + F(pc + pw * 0.34) + ' ' + F(cwT) + 'H' + F(pc) + 'Z', stoneSh);
          L('M' + F(pc - pw * 0.6) + ' ' + F(waterY + h * 0.012) + 'q' + F(pw * 0.6) + ' ' + F(h * 0.02) + ' ' + F(pw * 1.2) + ' 0', waterLt, Math.max(1, h * 0.01));
          var mR = Math.min(pw * 0.62, (springY - deckY) * 0.2), mY = (deckY + springY - ary * 0.2) / 2;
          C(pc, mY, mR * 1.25, stoneLt, { stroke: stoneSh, strokeWidth: 0.8 });
          C(pc, mY, mR, col);
          C(pc - mR * 0.25, mY - mR * 0.25, mR * 0.3, mockyVisualMix(col, '#ffffff', 0.4));
        }
        // the cornice, the balustrade, its pedestals and its lamps
        R(0, deckY - h * 0.025, w, h * 0.03, stoneLt); L('M0 ' + F(deckY + h * 0.005) + 'H' + F(w), stoneSh, 1);
        R(0, parY - h * 0.012, w, h * 0.022, stoneLt); L('M0 ' + F(parY + h * 0.01) + 'H' + F(w), stoneSh, 0.8);
        var balN = Math.max(16, Math.round(w / 9)), bal = '', bH = deckY - h * 0.025 - (parY + h * 0.01);
        for (var bq = 0; bq < balN; bq++) { var bxq = w * (bq + 0.5) / balN; bal += 'M' + F(bxq) + ' ' + F(parY + h * 0.01) + 'v' + F(bH); }
        L(bal, stone, Math.max(1.5, w / balN * 0.42));
        for (var lp = 0; lp < npl; lp++) {
          var lx = w * sp * (lp + 0.5), lc = tone(lp), lampY = h * 0.05, lr = Math.max(3, Math.min(pw * 0.32, h * 0.035));
          R(lx - pw * 0.4, parY - h * 0.03, pw * 0.8, deckY - parY + h * 0.01, stoneLt, { stroke: stoneSh, strokeWidth: 0.8 });
          L('M' + F(lx) + ' ' + F(parY - h * 0.03) + 'V' + F(lampY + lr), mockyVisualMix(ink, ground, 0.3), Math.max(1.2, w * 0.004));
          C(lx, lampY, lr * 2.2, lc, { fillOpacity: 0.18 });
          P('M' + F(lx - lr * 0.7) + ' ' + F(lampY - lr) + 'H' + F(lx + lr * 0.7) + 'L' + F(lx + lr * 0.5) + ' ' + F(lampY + lr) + 'H' + F(lx - lr * 0.5) + 'Z', lc);
          P('M' + F(lx - lr * 0.9) + ' ' + F(lampY - lr) + 'L' + F(lx) + ' ' + F(lampY - lr * 1.7) + 'L' + F(lx + lr * 0.9) + ' ' + F(lampY - lr) + 'Z', mockyVisualMix(ink, ground, 0.3));
          C(lx, lampY, lr * 0.35, mockyVisualMix(lc, '#ffffff', 0.7));
        }
        void clipId; void rad;
        fadeEdges(at0, 0.07, 0.1);
        return true;
      }
      if (m === 'kit') {
        shadow();
        if (k === 'roll') {
          rr(0.14, 0.34, 0.86, 0.98, pl, o1);
          rr(0.14, 0.6, 0.86, 0.7, c);
          ln([[0.14, 0.5], [0.86, 0.5]], mockyVisualMix(pl, ink, 0.12), 1); ln([[0.14, 0.82], [0.86, 0.82]], mockyVisualMix(pl, ink, 0.12), 1); ln([[0.14, 0.9], [0.86, 0.9]], mockyVisualMix(pl, ink, 0.12), 1);
          rr(0.7, 0.34, 0.86, 0.98, mockyVisualMix(pl, ink, 0.07));
          el(0.5, 0.34, 0.36, 0.07, mockyVisualMix(pl, ink, 0.05), o1); el(0.5, 0.34, 0.13, 0.03, mockyVisualMix(ground, ink, 0.22));
          pg([[0.84, 0.78], [1.02, 0.84], [0.98, 1], [0.82, 0.98]], pl, o1);
        } else if (k === 'pills') {
          rr(0.2, 0.28, 0.8, 0.98, c, { rx: w * 0.06 }); rr(0.62, 0.28, 0.8, 0.98, sh, { rx: w * 0.04 });
          rr(0.16, 0.12, 0.84, 0.3, sh, { rx: w * 0.04 });
          var rd = []; for (var q = 0; q < 8; q++) rd.push([[0.22 + q * 0.08, 0.15], [0.22 + q * 0.08, 0.27]]);
          rd.forEach(function (a) { ln(a, lt, 1); });
          rr(0.2, 0.48, 0.8, 0.8, pl); rr(0.2, 0.48, 0.8, 0.52, c);
          rr(0.46, 0.56, 0.54, 0.74, accent); R(w * 0.5 - h * 0.08, h * 0.61, h * 0.16, h * 0.08, accent);
          ln([[0.27, 0.34], [0.27, 0.44]], lt, 2); ln([[0.27, 0.84], [0.27, 0.92]], lt, 2);
        } else if (k === 'thermo') {
          rr(0.38, 0.04, 0.62, 0.84, pl, Object.assign({ rx: w * 0.12 }, o1));
          rr(0.46, 0.3, 0.54, 0.86, accent);
          C(w * 0.5, h * 0.88, Math.min(w * 0.18, h * 0.1), accent, o1);
          C(w * 0.46, h * 0.86, Math.min(w * 0.05, h * 0.03), pl);
          for (var tk = 0; tk < 9; tk++) ln([[0.62, 0.1 + tk * 0.075], [tk % 2 ? 0.7 : 0.76, 0.1 + tk * 0.075]], edge, 1);
          ln([[0.42, 0.1], [0.42, 0.7]], lt, 1.5);
        } else if (k === 'plaster') {
          grp(function () {
            rr(0.02, 0.4, 0.98, 0.66, nat('#e7c9a5'), Object.assign({ rx: h * 0.12 }, o1));
            rr(0.36, 0.43, 0.64, 0.63, pl, { rx: h * 0.03 });
            [0.1, 0.18, 0.26, 0.74, 0.82, 0.9].forEach(function (x) { [0.48, 0.58].forEach(function (y) { C(w * x, h * y, Math.max(0.8, h * 0.012), nat('#c9a582')); }); });
          }, 'rotate(-24 ' + F(w / 2) + ' ' + F(h * 0.55) + ')');
        } else if (k === 'gel') {
          rr(0.22, 0.36, 0.78, 0.98, c, { rx: w * 0.1 }); rr(0.62, 0.36, 0.78, 0.98, sh, { rx: w * 0.06 });
          rr(0.4, 0.24, 0.6, 0.37, sh);
          rr(0.46, 0.16, 0.54, 0.25, metal); rr(0.3, 0.1, 0.66, 0.18, metal, { rx: h * 0.02 }); rr(0.62, 0.11, 0.86, 0.15, metal);
          rr(0.3, 0.54, 0.7, 0.82, pl, { rx: w * 0.03 });
          P('M' + F(w * 0.5) + ' ' + F(h * 0.58) + 'C' + F(w * 0.56) + ' ' + F(h * 0.65) + ' ' + F(w * 0.58) + ' ' + F(h * 0.7) + ' ' + F(w * 0.5) + ' ' + F(h * 0.76) + 'C' + F(w * 0.42) + ' ' + F(h * 0.7) + ' ' + F(w * 0.44) + ' ' + F(h * 0.65) + ' ' + F(w * 0.5) + ' ' + F(h * 0.58) + 'Z', c);
          ln([[0.28, 0.42], [0.28, 0.5]], lt, 2);
        } else {
          pg([[0.5, 0.56], [0.64, 0.02], [0.69, 0.05], [0.55, 0.6]], metal); pg([[0.5, 0.56], [0.36, 0.02], [0.31, 0.05], [0.45, 0.6]], mockyVisualMix(metal, '#ffffff', 0.2));
          C(w * 0.5, h * 0.57, Math.min(w, h) * 0.04, pl);
          el(0.32, 0.8, 0.17, 0.12, c); el(0.32, 0.8, 0.09, 0.065, pl);
          el(0.68, 0.8, 0.17, 0.12, sh); el(0.68, 0.8, 0.09, 0.065, pl);
        }
        return true;
      }
      if (m === 'kit-front') {
        var cc = mockyVisualMix(accent, ground, 0.12);
        rr(0, 0, 1, 1, cc, { rx: h * 0.18 }); rr(0, 0, 1, 0.2, mockyVisualMix(cc, '#ffffff', 0.25), { rx: h * 0.1 });
        rr(0, 0.86, 1, 1, mockyVisualMix(cc, '#000000', 0.2), { rx: h * 0.1 });
        rr(0.1, 0.18, 0.16, 0.64, metal, { rx: w * 0.006 }); rr(0.84, 0.18, 0.9, 0.64, metal, { rx: w * 0.006 });
        var cs = h * 0.56; R(w / 2 - cs * 0.17, h * 0.5 - cs / 2, cs * 0.34, cs, pl); R(w / 2 - cs / 2, h * 0.5 - cs * 0.17, cs, cs * 0.34, pl);
        ln([[0.03, 0.5], [0.4, 0.5]], mockyVisualMix(cc, '#ffffff', 0.3), 1); ln([[0.6, 0.5], [0.97, 0.5]], mockyVisualMix(cc, '#ffffff', 0.3), 1);
        return true;
      }
      if (m === 'book') {
        var vary = (k * 37) % 3;
        rr(0.02, 0.0, 0.97, 0.16, pl, o1);
        for (var pgl = 0; pgl < 3; pgl++) ln([[0.05, 0.04 + pgl * 0.04], [0.94, 0.04 + pgl * 0.04]], mockyVisualMix(pl, ink, 0.12), 0.8);
        rr(0, 0.12, 1, 1, c, { rx: h * 0.08 });
        rr(0, 0.84, 1, 1, sh, { rx: h * 0.06 });
        rr(0.07, 0.12, 0.12, 1, sh); rr(0.88, 0.12, 0.93, 1, sh);
        ln([[0.135, 0.18], [0.135, 0.94]], gold, 1.2); ln([[0.865, 0.18], [0.865, 0.94]], gold, 1.2);
        if (vary === 0) { rr(0.34, 0.34, 0.66, 0.72, lt, { rx: h * 0.04 }); ln([[0.38, 0.53], [0.62, 0.53]], c, 1.2); }
        else if (vary === 1) { [0.3, 0.42, 0.54, 0.66].forEach(function (x) { ln([[x, 0.3], [x, 0.76]], lt, 1.4); }); }
        else { C(w * 0.5, h * 0.55, h * 0.18, lt); C(w * 0.5, h * 0.55, h * 0.09, c); }
        pg([[0.74, 0.86], [0.8, 0.86], [0.8, 1.14], [0.77, 1.08], [0.74, 1.14]], accent);
        return true;
      }
      if (m === 'book-top') {
        var ar = Math.min(h * 0.3, w * 0.13), ax = w * 0.26, ay = h - ar * 0.95;
        el(0.26, 0.995, (ar * 1.1) / w, 0.02, shadowC);
        C(ax - ar * 0.32, ay, ar * 0.78, accent); C(ax + ar * 0.32, ay, ar * 0.78, mockyVisualMix(accent, '#000000', 0.12));
        C(ax - ar * 0.4, ay - ar * 0.25, ar * 0.18, mockyVisualMix(accent, '#ffffff', 0.45));
        L('M' + F(ax) + ' ' + F(ay - ar * 0.6) + 'q' + F(ar * 0.05) + ' ' + F(-ar * 0.45) + ' ' + F(ar * 0.2) + ' ' + F(-ar * 0.6), woodSh, Math.max(1.5, ar * 0.12));
        P('M' + F(ax + ar * 0.12) + ' ' + F(ay - ar * 0.9) + 'c' + F(ar * 0.3) + ' ' + F(-ar * 0.4) + ' ' + F(ar * 0.75) + ' ' + F(-ar * 0.3) + ' ' + F(ar * 0.85) + ' ' + F(-ar * 0.1) + 'c' + F(-ar * 0.3) + ' ' + F(ar * 0.25) + ' ' + F(-ar * 0.6) + ' ' + F(ar * 0.25) + ' ' + F(-ar * 0.85) + ' ' + F(ar * 0.1) + 'Z', nat('#7fae8a'));
        var py = h - Math.max(3, h * 0.07), pw2 = w * 0.5, px2 = w * 0.44, phh = Math.max(4, Math.min(h * 0.12, w * 0.05));
        R(px2, py - phh, pw2 * 0.72, phh, nat('#e8c25a')); R(px2, py - phh, pw2 * 0.72, phh * 0.35, nat('#f1d68a'));
        R(px2 + pw2 * 0.72, py - phh, pw2 * 0.08, phh, metal); R(px2 + pw2 * 0.8, py - phh, pw2 * 0.1, phh, nat('#e3a3a3'), { rx: phh * 0.3 });
        P('M' + F(px2) + ' ' + F(py - phh) + 'L' + F(px2 - pw2 * 0.16) + ' ' + F(py - phh / 2) + 'L' + F(px2) + ' ' + F(py) + 'Z', woodLt);
        P('M' + F(px2 - pw2 * 0.1) + ' ' + F(py - phh * 0.68) + 'L' + F(px2 - pw2 * 0.16) + ' ' + F(py - phh / 2) + 'L' + F(px2 - pw2 * 0.1) + ' ' + F(py - phh * 0.32) + 'Z', ink);
        return true;
      }
      if (m === 'coins') {
        var ch = Math.min(h * 0.12, w * 0.22), step = ch * 0.62, cnt = Math.max(1, Math.floor((h - ch * 0.7) / step)), cg = mockyVisualMix(c, gold, 0.62);
        var cgs = mockyVisualMix(cg, '#000000', 0.25), cgl = mockyVisualMix(cg, '#ffffff', 0.4);
        el(0.5, 0.995, 0.5, 0.03, shadowC);
        for (var cn = 0; cn < cnt; cn++) {
          var cy = h - step * (cn + 1) - ch * 0.12, jx = (((cn * 53) % 5) - 2) * w * 0.012;
          R(w * 0.08 + jx, cy, w * 0.84, step, cgs);
          var rb = ''; for (var ri = 1; ri < 12; ri++) rb += 'M' + F(w * 0.08 + jx + w * 0.84 * ri / 12) + ' ' + F(cy + step * 0.2) + 'v' + F(step * 0.6);
          L(rb, mockyVisualMix(cgs, '#000000', 0.15), 0.8);
          kids.push(e('ellipse', { key: 'ce' + cn, cx: w / 2 + jx, cy: cy, rx: w * 0.42, ry: ch * 0.32, fill: cg }));
        }
        var tcy = h - step * cnt - ch * 0.12, tjx = ((((cnt - 1) * 53) % 5) - 2) * w * 0.012;
        kids.push(e('ellipse', { key: 'ct1', cx: w / 2 + tjx, cy: tcy, rx: w * 0.32, ry: ch * 0.22, fill: 'none', stroke: cgs, strokeWidth: 1.2 }));
        kids.push(e('ellipse', { key: 'ct2', cx: w / 2 + tjx - w * 0.12, cy: tcy - ch * 0.06, rx: w * 0.08, ry: ch * 0.05, fill: cgl }));
        return true;
      }
      if (m === 'bin') {
        // A wheelie bin seen from the front: the handle bar behind the lid,
        // the lid overhanging its rim with a grip, a body wider at the top
        // with its moulded ribs, the kick plate and the two wheels at the
        // back, and a white plaque in the middle that carries the icon.
        var binD = mockyVisualMix(c, '#000000', 0.24), binL = mockyVisualMix(c, '#ffffff', 0.3), lidC = mockyVisualMix(c, '#000000', 0.1), lidD = mockyVisualMix(lidC, '#000000', 0.22), lidL = mockyVisualMix(lidC, '#ffffff', 0.28);
        var tyre = mockyVisualMix(ink, ground, 0.1), hub = mockyVisualMix(metal, '#ffffff', 0.4), ribC = mockyVisualMix(c, '#000000', 0.16), wr = Math.min(w * 0.13, h * 0.085);
        el(0.5, 0.985, 0.44, 0.02, shadowC);
        L('M' + pt([0.22, 0.12]) + 'V' + F(h * 0.05) + 'Q' + pt([0.22, 0.02]) + ' ' + pt([0.28, 0.02]) + 'H' + F(w * 0.72) + 'Q' + pt([0.78, 0.02]) + ' ' + pt([0.78, 0.05]) + 'V' + F(h * 0.12), mockyVisualMix(c, '#000000', 0.42), Math.max(2.5, w * 0.045));
        rr(0.16, 0.9, 0.84, 0.925, tyre);
        [0.17, 0.83].forEach(function (x) { C(w * x, h - wr - h * 0.012, wr, tyre); C(w * x, h - wr - h * 0.012, wr * 0.48, hub); C(w * x, h - wr - h * 0.012, wr * 0.18, tyre); });
        var body = 'M' + pt([0.11, 0.21]) + 'H' + F(w * 0.89) + 'L' + pt([0.83, 0.9]) + 'Q' + pt([0.82, 0.94]) + ' ' + pt([0.76, 0.94]) + 'H' + F(w * 0.24) + 'Q' + pt([0.18, 0.94]) + ' ' + pt([0.17, 0.9]) + 'Z';
        P(body, c);
        pg([[0.74, 0.21], [0.89, 0.21], [0.83, 0.9], [0.82, 0.93], [0.71, 0.94]], binD, { fillOpacity: 0.55 });
        pg([[0.14, 0.25], [0.19, 0.25], [0.22, 0.86], [0.185, 0.86]], binL, { fillOpacity: 0.7 });
        [[0.27, 0.285], [0.73, 0.715]].forEach(function (q) { ln([[q[0], 0.3], [q[0] + (q[0] < 0.5 ? 0.012 : -0.012), 0.82]], ribC, 1.3); ln([[q[1], 0.3], [q[1] + (q[1] < 0.5 ? 0.012 : -0.012), 0.82]], binL, 0.9); });
        P('M' + pt([0.175, 0.84]) + 'H' + F(w * 0.825) + 'L' + pt([0.83, 0.9]) + 'Q' + pt([0.82, 0.94]) + ' ' + pt([0.76, 0.94]) + 'H' + F(w * 0.24) + 'Q' + pt([0.18, 0.94]) + ' ' + pt([0.17, 0.9]) + 'Z', binD);
        ln([[0.2, 0.865], [0.8, 0.865]], mockyVisualMix(binD, '#ffffff', 0.2), 0.9);
        pg([[0.09, 0.2], [0.91, 0.2], [0.9, 0.255], [0.1, 0.255]], binD);
        P('M' + pt([0.045, 0.205]) + 'L' + pt([0.07, 0.105]) + 'Q' + pt([0.08, 0.07]) + ' ' + pt([0.13, 0.07]) + 'H' + F(w * 0.87) + 'Q' + pt([0.92, 0.07]) + ' ' + pt([0.93, 0.105]) + 'L' + pt([0.955, 0.205]) + 'Z', lidC);
        pg([[0.09, 0.085], [0.91, 0.085], [0.918, 0.115], [0.082, 0.115]], lidL, { fillOpacity: 0.8 });
        rr(0.035, 0.185, 0.965, 0.222, lidD, { rx: h * 0.01 });
        rr(0.4, 0.205, 0.6, 0.245, mockyVisualMix(lidC, '#000000', 0.4), { rx: h * 0.012 });
        C(w * 0.06, h * 0.2, Math.max(1.2, w * 0.018), metal); C(w * 0.94, h * 0.2, Math.max(1.2, w * 0.018), metal);
        rr(0.29, 0.385, 0.71, 0.735, mockyVisualMix(pl, ink, 0.06), { rx: w * 0.05 });
        rr(0.3, 0.375, 0.7, 0.72, pl, { rx: w * 0.05, stroke: mockyVisualMix(c, '#000000', 0.2), strokeWidth: 1.2 });
        rr(0.33, 0.395, 0.67, 0.42, c, { rx: h * 0.006 });
        ln([[0.37, 0.775], [0.63, 0.775]], ribC, 1.3); ln([[0.41, 0.8], [0.59, 0.8]], ribC, 1);
        return true;
      }
      if (m === 'jar') {
        // A glass storage jar: a screw lid in the item's ink with its ridges,
        // a threaded neck, rounded shoulders, the contents in pieces through
        // the glass, light down its side and the embossed rings at its foot.
        var glass = mockyVisualMix(ground, nat('#d6e8ea'), 0.6), gEdge = mockyVisualMix(glass, ink, 0.28), lvl = nd.level || 0.5;
        el(0.5, 0.995, 0.46, 0.025, shadowC);
        var jarD = 'M' + F(w * 0.2) + ' ' + F(h * 0.26) + 'Q' + F(w * 0.08) + ' ' + F(h * 0.28) + ' ' + F(w * 0.08) + ' ' + F(h * 0.4) + 'V' + F(h * 0.93) + 'Q' + F(w * 0.08) + ' ' + F(h * 0.995) + ' ' + F(w * 0.18) + ' ' + F(h * 0.995) + 'H' + F(w * 0.82) + 'Q' + F(w * 0.92) + ' ' + F(h * 0.995) + ' ' + F(w * 0.92) + ' ' + F(h * 0.93) + 'V' + F(h * 0.4) + 'Q' + F(w * 0.92) + ' ' + F(h * 0.28) + ' ' + F(w * 0.8) + ' ' + F(h * 0.26) + 'Z';
        P(jarD, glass, { stroke: gEdge, strokeWidth: 1.2 });
        var cTop = 0.34 + (1 - lvl) * 0.56, cc3 = mockyVisualMix(c, ground, 0.12);
        P('M' + F(w * 0.12) + ' ' + F(h * cTop) + 'Q' + F(w * 0.3) + ' ' + F(h * (cTop - 0.035)) + ' ' + F(w * 0.5) + ' ' + F(h * cTop) + 'T' + F(w * 0.88) + ' ' + F(h * cTop) + 'V' + F(h * 0.92) + 'Q' + F(w * 0.88) + ' ' + F(h * 0.975) + ' ' + F(w * 0.8) + ' ' + F(h * 0.975) + 'H' + F(w * 0.2) + 'Q' + F(w * 0.12) + ' ' + F(h * 0.975) + ' ' + F(w * 0.12) + ' ' + F(h * 0.92) + 'Z', cc3);
        for (var pc2 = 0; pc2 < 14; pc2++) {
          var px3 = 0.18 + ((pc2 * 37) % 13) / 13 * 0.64, py3 = cTop + 0.04 + ((pc2 * 23) % 11) / 11 * (0.9 - cTop);
          kids.push(e('ellipse', { key: 'pc' + pc2, cx: w * px3, cy: h * py3, rx: w * 0.045, ry: h * 0.02, fill: pc2 % 3 ? mockyVisualMix(cc3, '#000000', 0.15) : mockyVisualMix(cc3, '#ffffff', 0.3), transform: 'rotate(' + ((pc2 * 47) % 180) + ' ' + F(w * px3) + ' ' + F(h * py3) + ')' }));
        }
        L('M' + F(w * 0.16) + ' ' + F(h * 0.4) + 'V' + F(h * 0.9), pl, Math.max(2, w * 0.035));
        L('M' + F(w * 0.84) + ' ' + F(h * 0.44) + 'V' + F(h * 0.6), mockyVisualMix(pl, glass, 0.3), Math.max(1.2, w * 0.018));
        ln([[0.1, 0.94], [0.9, 0.94]], gEdge, 0.9);
        rr(0.26, 0.16, 0.74, 0.27, glass, { stroke: gEdge, strokeWidth: 1 });
        ln([[0.27, 0.2], [0.73, 0.21]], gEdge, 0.8); ln([[0.27, 0.235], [0.73, 0.245]], gEdge, 0.8);
        rr(0.22, 0.04, 0.78, 0.17, c, { rx: h * 0.02 });
        rr(0.22, 0.04, 0.78, 0.07, lt, { rx: h * 0.015 });
        for (var rg3 = 0; rg3 < 10; rg3++) ln([[0.25 + rg3 * 0.056, 0.08], [0.25 + rg3 * 0.056, 0.16]], sh, 1);
        return true;
      }
      if (m === 'ladder') {
        var lx = function (base2, f) { return base2 + 0.28 * f; };
        var rail = function (b0) { pg([[lx(b0, 0), 1], [lx(b0, 1), 0.02], [lx(b0, 1) + 0.07, 0.02], [lx(b0, 0) + 0.07, 1]], wood); pg([[lx(b0, 0) + 0.045, 1], [lx(b0, 1) + 0.045, 0.02], [lx(b0, 1) + 0.07, 0.02], [lx(b0, 0) + 0.07, 1]], woodSh); };
        var nr = nd.rungs || 4;
        for (var rg = 0; rg < nr; rg++) {
          var ry2 = 1 - 0.06 - 0.86 * (rg + 0.5) / nr, f2 = 1 - ry2;
          rr(lx(0.12, f2) + 0.03, ry2 - 0.012, lx(0.6, f2) + 0.04, ry2 + 0.012, woodSh);
          rr(lx(0.12, f2) + 0.03, ry2 - 0.012, lx(0.6, f2) + 0.04, ry2 - 0.002, woodLt);
        }
        rail(0.12); rail(0.6);
        ln([[lx(0.6, 1) + 0.035, 0.02], [lx(0.6, 1) + 0.035, -0.06]], woodSh, 1.6);
        pg([[lx(0.6, 1) + 0.04, -0.06], [lx(0.6, 1) + 0.3, -0.035], [lx(0.6, 1) + 0.04, -0.01]], accent);
        el(0.45, 1, 0.42, 0.012, shadowC);
        return true;
      }
      if (m === 'ticket') {
        var stub = 0.27;
        R(w * 0.025, h * 0.06, w, h, shadowC, { rx: h * 0.05 });
        rr(0, 0, 1, 1, face, Object.assign({ rx: h * 0.05 }, o1));
        rr(0, 0, stub, 1, c, { rx: h * 0.05 });
        R(w * stub - h * 0.05, 0, h * 0.05, h, c);
        C(w * stub, 0, h * 0.08, ground); C(w * stub, h, h * 0.08, ground);
        L('M' + F(w * stub) + ' ' + F(h * 0.1) + 'V' + F(h * 0.9), pl, 1.4);
        kids[kids.length - 1] = e('path', { key: 'perf', d: 'M' + F(w * stub) + ' ' + F(h * 0.1) + 'V' + F(h * 0.9), stroke: pl, strokeWidth: 1.4, strokeDasharray: '3 3' });
        var bxs = [0.05, 0.07, 0.1, 0.11, 0.14, 0.17, 0.18, 0.21];
        bxs.forEach(function (x, j) { rr(x, 0.56, x + (j % 3 ? 0.008 : 0.016), 0.88, pl); });
        P('M' + F(w * 0.135) + ' ' + F(h * 0.16) + 'l' + F(h * 0.045) + ' ' + F(h * 0.1) + 'l' + F(h * 0.11) + ' ' + F(h * 0.01) + 'l' + F(-h * 0.085) + ' ' + F(h * 0.075) + 'l' + F(h * 0.03) + ' ' + F(h * 0.11) + 'l' + F(-h * 0.1) + ' ' + F(-h * 0.06) + 'l' + F(-h * 0.1) + ' ' + F(h * 0.06) + 'l' + F(h * 0.03) + ' ' + F(-h * 0.11) + 'l' + F(-h * 0.085) + ' ' + F(-h * 0.075) + 'l' + F(h * 0.11) + ' ' + F(-h * 0.01) + 'Z', pl);
        rr(stub + 0.03, 0.06, 0.97, 0.09, mockyVisualMix(face, c, 0.4));
        rr(stub + 0.03, 0.91, 0.97, 0.94, mockyVisualMix(face, c, 0.4));
        return true;
      }
      if (m === 'bus') {
        shadow();
        rr(0.02, 0.16, 0.98, 0.84, c, { rx: h * 0.1 });
        rr(0.06, 0.08, 0.94, 0.2, sh, { rx: h * 0.05 });
        rr(0.2, 0.2, 0.86, 0.27, mockyVisualMix(ink, ground, 0.1)); rr(0.24, 0.22, 0.6, 0.25, nat('#f2d98a'));
        pg([[0.02, 0.28], [0.15, 0.28], [0.15, 0.56], [0.02, 0.58]], mockyVisualMix(pl, c, 0.2));
        for (var wi = 0; wi < 4; wi++) rr(0.3 + wi * 0.165, 0.32, 0.43 + wi * 0.165, 0.54, mockyVisualMix(pl, c, 0.15), { stroke: sh, strokeWidth: 1, rx: h * 0.02 });
        rr(0.17, 0.3, 0.27, 0.8, mockyVisualMix(pl, c, 0.35), { stroke: sh, strokeWidth: 1 }); ln([[0.22, 0.32], [0.22, 0.78]], sh, 1);
        rr(0.02, 0.62, 0.98, 0.68, lt);
        rr(0, 0.76, 0.06, 0.84, metal, { rx: h * 0.02 }); C(w * 0.045, h * 0.7, h * 0.04, nat('#f2d98a'));
        ln([[0.01, 0.3], [-0.03, 0.34], [-0.03, 0.42]], metal, 1.6);
        [0.26, 0.78].forEach(function (x) { C(w * x, h * 0.84, h * 0.13, metal); C(w * x, h * 0.84, h * 0.06, pl); C(w * x, h * 0.84, h * 0.025, metal); });
        return true;
      }
      if (m === 'rocket') {
        var body = pl, bodySh = mockyVisualMix(pl, ink, 0.1);
        if (k === 'base') {
          pg([[0.22, 0.42], [0.0, 0.76], [0.0, 0.94], [0.22, 0.8]], c); pg([[0.78, 0.42], [1.0, 0.76], [1.0, 0.94], [0.78, 0.8]], sh);
          rr(0.22, 0, 0.78, 0.82, body, o1); rr(0.62, 0, 0.78, 0.82, bodySh);
          rr(0.22, 0.14, 0.78, 0.26, c); rr(0.62, 0.14, 0.78, 0.26, sh);
          pg([[0.32, 0.82], [0.68, 0.82], [0.78, 1], [0.22, 1]], metal); ln([[0.3, 0.9], [0.7, 0.9]], mockyVisualMix(metal, '#ffffff', 0.3), 1.2);
          for (var rv = 0; rv < 6; rv++) C(w * (0.28 + rv * 0.09), h * 0.06, Math.max(0.8, w * 0.012), edge);
          pg([[0.46, 0.4], [0.54, 0.4], [0.54, 0.7], [0.46, 0.7]], mockyVisualMix(body, c, 0.25));
        } else if (k === 'nose') {
          P('M0 ' + F(h) + 'C0 ' + F(h * 0.45) + ' ' + F(w * 0.28) + ' ' + F(h * 0.04) + ' ' + F(w / 2) + ' ' + F(h * 0.04) + 'C' + F(w * 0.72) + ' ' + F(h * 0.04) + ' ' + F(w) + ' ' + F(h * 0.45) + ' ' + F(w) + ' ' + F(h) + 'Z', c);
          P('M' + F(w / 2) + ' ' + F(h * 0.04) + 'C' + F(w * 0.72) + ' ' + F(h * 0.04) + ' ' + F(w) + ' ' + F(h * 0.45) + ' ' + F(w) + ' ' + F(h) + 'H' + F(w * 0.62) + 'C' + F(w * 0.64) + ' ' + F(h * 0.5) + ' ' + F(w * 0.58) + ' ' + F(h * 0.2) + ' ' + F(w / 2) + ' ' + F(h * 0.04) + 'Z', sh);
          rr(0, 0.84, 1, 0.92, body);
          ln([[0.5, 0.04], [0.5, -0.12]], metal, 1.6); C(w / 2, -h * 0.13, Math.max(1.5, w * 0.04), accent);
          L('M' + F(w * 0.3) + ' ' + F(h * 0.7) + 'Q' + F(w * 0.3) + ' ' + F(h * 0.35) + ' ' + F(w * 0.45) + ' ' + F(h * 0.18), lt, 2);
        } else {
          rr(0, 0, 1, 1, body, o1); rr(0.72, 0, 1, 1, bodySh);
          rr(0, 0.02, 1, 0.12, c); rr(0.72, 0.02, 1, 0.12, sh);
          for (var rv2 = 0; rv2 < 5; rv2++) { C(w * (0.1 + rv2 * 0.18), h * 0.2, Math.max(0.8, w * 0.018), edge); C(w * (0.1 + rv2 * 0.18), h * 0.94, Math.max(0.8, w * 0.018), edge); }
          if (nd.porthole) {
            var pr = Math.min(w, h) * 0.26;
            C(w * 0.44, h * 0.56, pr, metal); C(w * 0.44, h * 0.56, pr * 0.72, mockyVisualMix(c, '#ffffff', 0.45));
            L('M' + F(w * 0.44 - pr * 0.45) + ' ' + F(h * 0.56) + 'A' + F(pr * 0.45) + ' ' + F(pr * 0.45) + ' 0 0 1 ' + F(w * 0.44) + ' ' + F(h * 0.56 - pr * 0.45), pl, 2);
          } else {
            rr(0.18, 0.4, 0.6, 0.72, mockyVisualMix(body, c, 0.18), { rx: w * 0.03 }); ln([[0.22, 0.5], [0.56, 0.5]], edge, 1); ln([[0.22, 0.6], [0.56, 0.6]], edge, 1);
          }
        }
        return true;
      }
      if (m === 'house') {
        if (k === 'base') {
          rr(0, 0, 1, 1, nat('#b9ab95'));
          var rows = 3, sb = '';
          for (var r3 = 0; r3 < rows; r3++) { var y3 = r3 / rows; sb += 'M0 ' + F(h * y3) + 'H' + F(w); for (var c3 = 0; c3 < 8; c3++) { var x3 = (c3 + (r3 % 2 ? 0.5 : 0)) / 8; sb += 'M' + F(w * x3) + ' ' + F(h * y3) + 'V' + F(h * (y3 + 1 / rows)); } }
          L(sb, nat('#9c8f7a'), 1);
          rr(0, 0, 1, 0.12, nat('#cbbfac'));
        } else if (k === 'roof') {
          pg([[-0.02, 1], [0.5, 0.06], [1.02, 1]], c);
          pg([[0.5, 0.06], [1.02, 1], [0.6, 1]], sh);
          for (var tr2 = 1; tr2 < 6; tr2++) { var ty2 = 0.06 + tr2 * 0.16, half = 0.52 * (ty2 - 0.06) / 0.94; ln([[0.5 - half, ty2], [0.5 + half, ty2]], mockyVisualMix(c, '#000000', 0.2), 1); }
          rr(0.68, 0.16, 0.8, 0.56, nat('#b9806a')); rr(0.66, 0.12, 0.82, 0.18, nat('#8e6050'));
          C(w * 0.5, h * 0.66, Math.min(w, h) * 0.11, pl, o1); ln([[0.5, 0.66 - 0.1], [0.5, 0.66 + 0.1]], edge, 1); ln([[0.44, 0.66], [0.56, 0.66]], edge, 1);
          rr(-0.04, 0.94, 1.04, 1, mockyVisualMix(c, '#000000', 0.3));
        } else {
          var wall = mockyVisualMix(ground, c, 0.32);
          rr(0.03, 0, 0.97, 1, wall); rr(0.82, 0, 0.97, 1, mockyVisualMix(wall, '#000000', 0.06));
          for (var sd = 1; sd < 6; sd++) ln([[0.03, sd / 6], [0.97, sd / 6]], mockyVisualMix(wall, '#000000', 0.05), 0.8);
          rr(0, 0, 1, 0.08, sh);
          var nwin = w > h * 1.7 ? 3 : 2, ww2 = 0.16, gap2 = (0.94 - nwin * ww2) / (nwin + 1);
          for (var wn = 0; wn < nwin; wn++) {
            var wx2 = 0.03 + gap2 + wn * (ww2 + gap2);
            if (nd.door && wn === nwin - 1) {
              rr(wx2 + 0.01, 0.32, wx2 + ww2 - 0.01, 1, mockyVisualMix(c, '#000000', 0.25), { rx: w * 0.01 }); C(w * (wx2 + ww2 - 0.04), h * 0.68, Math.max(1, h * 0.025), gold);
              rr(wx2 - 0.02, 0.96, wx2 + ww2 + 0.02, 1, nat('#9c8f7a'));
              continue;
            }
            rr(wx2 - 0.04, 0.26, wx2, 0.76, c); rr(wx2 + ww2, 0.26, wx2 + ww2 + 0.04, 0.76, c);
            rr(wx2, 0.26, wx2 + ww2, 0.76, mockyVisualMix(pl, c, 0.22), { stroke: pl, strokeWidth: 2 });
            ln([[wx2 + ww2 / 2, 0.27], [wx2 + ww2 / 2, 0.75]], pl, 1.5); ln([[wx2, 0.5], [wx2 + ww2, 0.5]], pl, 1.5);
            rr(wx2 - 0.02, 0.76, wx2 + ww2 + 0.02, 0.81, pl);
          }
        }
        return true;
      }
      if (m === 'folder') {
        el(0.5, 0.995, 0.44, 0.02, shadowC);
        rr(0.04, 0.2, 0.96, 1, sh, { rx: h * 0.03 });
        P('M' + F(w * 0.06) + ' ' + F(h * 0.22) + 'V' + F(h * 0.13) + 'Q' + F(w * 0.06) + ' ' + F(h * 0.1) + ' ' + F(w * 0.1) + ' ' + F(h * 0.1) + 'H' + F(w * 0.36) + 'L' + F(w * 0.44) + ' ' + F(h * 0.2) + 'Z', sh);
        grp(function () { rr(0.12, 0.08, 0.86, 0.6, pl, o1); for (var pl2 = 0; pl2 < 5; pl2++) ln([[0.18, 0.15 + pl2 * 0.06], [pl2 === 4 ? 0.5 : 0.8, 0.15 + pl2 * 0.06]], edge, 1); }, 'rotate(-4 ' + F(w / 2) + ' ' + F(h * 0.3) + ')');
        grp(function () { rr(0.16, 0.12, 0.88, 0.6, mockyVisualMix(pl, c, 0.08), o1); }, 'rotate(3 ' + F(w / 2) + ' ' + F(h * 0.3) + ')');
        pg([[0.04, 0.38], [0.96, 0.34], [0.96, 1], [0.04, 1]], face);
        ln([[0.04, 0.38], [0.96, 0.34]], mockyVisualMix(face, '#ffffff', 0.4), 2);
        rr(0.7, 0.02, 0.76, 0.3, metal, { rx: w * 0.02 });
        return true;
      }
      if (m === 'step') {
        rr(0, 0.07, 1, 1, face);
        pg([[0, 0.07], [0.05, 0], [0.95, 0], [1, 0.07]], mockyVisualMix(face, '#ffffff', 0.35));
        rr(0.93, 0.07, 1, 1, mockyVisualMix(face, '#000000', 0.08));
        rr(0, 0.93, 1, 0.96, c);
        ln([[0, 0.07], [1, 0.07]], mockyVisualMix(face, '#000000', 0.12), 1);
        return true;
      }
      if (m === 'trophy') {
        P('M' + F(w * 0.24) + ' ' + F(h * 0.14) + 'C' + F(w * 0.02) + ' ' + F(h * 0.12) + ' ' + F(w * 0.04) + ' ' + F(h * 0.44) + ' ' + F(w * 0.32) + ' ' + F(h * 0.46), 'none', { stroke: gold, strokeWidth: Math.max(2, w * 0.05) });
        P('M' + F(w * 0.76) + ' ' + F(h * 0.14) + 'C' + F(w * 0.98) + ' ' + F(h * 0.12) + ' ' + F(w * 0.96) + ' ' + F(h * 0.44) + ' ' + F(w * 0.68) + ' ' + F(h * 0.46), 'none', { stroke: goldSh, strokeWidth: Math.max(2, w * 0.05) });
        P('M' + F(w * 0.22) + ' ' + F(h * 0.06) + 'H' + F(w * 0.78) + 'C' + F(w * 0.78) + ' ' + F(h * 0.42) + ' ' + F(w * 0.66) + ' ' + F(h * 0.56) + ' ' + F(w * 0.5) + ' ' + F(h * 0.58) + 'C' + F(w * 0.34) + ' ' + F(h * 0.56) + ' ' + F(w * 0.22) + ' ' + F(h * 0.42) + ' ' + F(w * 0.22) + ' ' + F(h * 0.06) + 'Z', gold);
        P('M' + F(w * 0.5) + ' ' + F(h * 0.06) + 'H' + F(w * 0.78) + 'C' + F(w * 0.78) + ' ' + F(h * 0.42) + ' ' + F(w * 0.66) + ' ' + F(h * 0.56) + ' ' + F(w * 0.5) + ' ' + F(h * 0.58) + 'Z', goldSh);
        rr(0.2, 0.03, 0.8, 0.09, goldLt, { rx: h * 0.02 });
        L('M' + F(w * 0.3) + ' ' + F(h * 0.14) + 'Q' + F(w * 0.3) + ' ' + F(h * 0.38) + ' ' + F(w * 0.42) + ' ' + F(h * 0.48), goldLt, Math.max(1.5, w * 0.025));
        var sx = w * 0.5, sy = h * 0.3, sr = Math.min(w, h) * 0.09, star = [];
        for (var st = 0; st < 10; st++) { var an = -Math.PI / 2 + st * Math.PI / 5, rad = st % 2 ? sr * 0.45 : sr; star.push(F(sx + Math.cos(an) * rad) + ' ' + F(sy + Math.sin(an) * rad)); }
        P('M' + star.join('L') + 'Z', pl);
        rr(0.45, 0.57, 0.55, 0.72, goldSh); rr(0.32, 0.7, 0.68, 0.78, gold, { rx: h * 0.02 });
        rr(0.24, 0.78, 0.76, 0.99, wood, { rx: h * 0.02 }); rr(0.24, 0.92, 0.76, 0.99, woodSh); rr(0.38, 0.83, 0.62, 0.9, goldLt);
        return true;
      }
      if (m === 'award') {
        var mc = nd.rank === 1 ? nat('#c9ced3') : nd.rank === 2 ? nat('#c98b5a') : mockyVisualMix(c, gold, 0.4);
        pg([[0.28, 0], [0.44, 0], [0.56, 0.5], [0.4, 0.5]], c); pg([[0.72, 0], [0.56, 0], [0.44, 0.5], [0.6, 0.5]], sh);
        var mr = Math.min(w, h) * 0.3;
        C(w * 0.5, h * 0.66, mr, mockyVisualMix(mc, '#000000', 0.2)); C(w * 0.5, h * 0.64, mr * 0.94, mc);
        C(w * 0.5, h * 0.64, mr * 0.68, 'none', { stroke: mockyVisualMix(mc, '#ffffff', 0.45), strokeWidth: 1.4 });
        C(w * 0.42, h * 0.56, mr * 0.18, mockyVisualMix(mc, '#ffffff', 0.5));
        return true;
      }
      if (m === 'block') {
        el(0.45, 0.995, 0.46, 0.025, shadowC);
        var fr2 = mockyVisualMix(ground, c, 0.2);
        pg([[0, 0.22], [0.22, 0], [1, 0], [0.78, 0.22]], mockyVisualMix(ground, c, 0.4));
        pg([[0.78, 0.22], [1, 0], [1, 0.78], [0.78, 1]], mockyVisualMix(c, '#000000', 0.08));
        for (var gl2 = 0; gl2 < 4; gl2++) ln([[0.82, 0.3 + gl2 * 0.16], [0.97, 0.12 + gl2 * 0.16]], mockyVisualMix(c, '#000000', 0.2), 0.8);
        rr(0, 0.22, 0.78, 1, fr2);
        rr(0.06, 0.28, 0.72, 0.94, 'none', { stroke: c, strokeWidth: Math.max(1.5, w * 0.025), rx: w * 0.03 });
        ln([[0.03, 0.25], [0.75, 0.25]], pl, 1.2);
        return true;
      }
      if (m === 'hex') {
        var hexP = function (inset) { var a = []; [[0.5, 0], [1, 0.25], [1, 0.75], [0.5, 1], [0, 0.75], [0, 0.25]].forEach(function (q) { a.push([0.5 + (q[0] - 0.5) * (1 - inset), 0.5 + (q[1] - 0.5) * (1 - inset)]); }); return a; };
        pg(hexP(0), mockyVisualMix(c, '#000000', 0.18));
        pg(hexP(0.1), face);
        var hp = hexP(0.06);
        ln([hp[4], hp[5], hp[0]], mockyVisualMix(face, '#ffffff', 0.5), 2);
        ln([hp[1], hp[2], hp[3]], mockyVisualMix(face, '#000000', 0.12), 2);
        if (nd.drip) P('M' + F(w * 0.44) + ' ' + F(h * 0.96) + 'C' + F(w * 0.46) + ' ' + F(h * 1.04) + ' ' + F(w * 0.44) + ' ' + F(h * 1.1) + ' ' + F(w * 0.48) + ' ' + F(h * 1.12) + 'C' + F(w * 0.52) + ' ' + F(h * 1.1) + ' ' + F(w * 0.52) + ' ' + F(h * 1.02) + ' ' + F(w * 0.56) + ' ' + F(h * 0.94) + 'Z', nat('#e8b44a'));
        return true;
      }
      if (m === 'gear') {
        // Teeth and turn come from the layout, which sets them so each gear meshes with the next.
        var R0 = Math.min(w, h) / 2, cx2 = w / 2, cy2 = h / 2, teeth = nd.teeth || Math.max(8, Math.min(18, Math.round(R0 / 6))), rot = nd.rot || 0, gpts = [];
        for (var t = 0; t < teeth; t++) {
          var a0 = rot + t * 2 * Math.PI / teeth, da = Math.PI / teeth;
          [[a0 - da * 0.55, 0.83], [a0 - da * 0.32, 1], [a0 + da * 0.32, 1], [a0 + da * 0.55, 0.83], [a0 + da * 1.45, 0.83]].forEach(function (q) { gpts.push(F(cx2 + Math.cos(q[0]) * R0 * q[1]) + ' ' + F(cy2 + Math.sin(q[0]) * R0 * q[1])); });
        }
        kids.push(e('path', { key: 'gs', d: 'M' + gpts.join('L') + 'Z', fill: mockyVisualMix(ground, ink, 0.14), transform: 'translate(' + F(R0 * 0.05) + ' ' + F(R0 * 0.07) + ')' }));
        P('M' + gpts.join('L') + 'Z', c);
        C(cx2, cy2, R0 * 0.7, lt); C(cx2, cy2, R0 * 0.6, c);
        for (var hl = 0; hl < 5; hl++) { var ha = rot + hl * 2 * Math.PI / 5; C(cx2 + Math.cos(ha) * R0 * 0.4, cy2 + Math.sin(ha) * R0 * 0.4, R0 * 0.1, mockyVisualMix(c, '#000000', 0.25)); }
        C(cx2, cy2, R0 * 0.24, pl); C(cx2, cy2, R0 * 0.24, 'none', { stroke: sh, strokeWidth: 1.5 });
        L('M' + F(cx2 - R0 * 0.62) + ' ' + F(cy2 - R0 * 0.2) + 'A' + F(R0 * 0.65) + ' ' + F(R0 * 0.65) + ' 0 0 1 ' + F(cx2 - R0 * 0.1) + ' ' + F(cy2 - R0 * 0.64), mockyVisualMix(lt, '#ffffff', 0.4), 1.6);
        return true;
      }
      if (m === 'sign') {
        var sw = w, sr2 = sw / 2;
        el(0.5, 0.995, 0.2, 0.015, shadowC);
        rr(0.46, sw * 0.5 / h, 0.54, 0.99, metal); rr(0.51, sw * 0.5 / h, 0.54, 0.99, mockyVisualMix(metal, '#000000', 0.2));
        var shape = function (inset, fill) {
          var s0 = sw * inset, S = sw - 2 * s0;
          if (k === 'disc') C(sr2, sr2, S / 2, fill);
          else if (k === 'square') R(s0, s0, S, S, fill, { rx: S * 0.1 });
          else if (k === 'octagon') { var oc = []; for (var o8 = 0; o8 < 8; o8++) { var aa = Math.PI / 8 + o8 * Math.PI / 4; oc.push(F(sr2 + Math.cos(aa) * S / 2) + ' ' + F(sr2 + Math.sin(aa) * S / 2)); } P('M' + oc.join('L') + 'Z', fill); }
          else if (k === 'diamond') P('M' + F(sr2) + ' ' + F(s0) + 'L' + F(sw - s0) + ' ' + F(sr2) + 'L' + F(sr2) + ' ' + F(sw - s0) + 'L' + F(s0) + ' ' + F(sr2) + 'Z', fill);
          else P('M' + F(sr2) + ' ' + F(s0 + S * 0.04) + 'L' + F(sw - s0) + ' ' + F(s0 + S * 0.9) + 'L' + F(s0) + ' ' + F(s0 + S * 0.9) + 'Z', fill, { strokeLinejoin: 'round' });
        };
        shape(0.02, mockyVisualMix(c, '#000000', 0.15)); shape(0.0, c); shape(k === 'triangle' ? 0.15 : 0.12, pl);
        C(sr2, sw * 0.08, Math.max(1, sw * 0.02), metal);
        return true;
      }
      if (m === 'reel') {
        var rR = Math.min(w, h) * 0.46, rcx = w * 0.5, rcy = h * 0.5, dark = mockyVisualMix(ink, ground, 0.15);
        C(rcx + rR * 0.05, rcy + rR * 0.06, rR, shadowC);
        C(rcx, rcy, rR, dark); C(rcx, rcy, rR * 0.86, mockyVisualMix(ink, ground, 0.35));
        C(rcx, rcy, rR * 0.72, mockyVisualMix(dark, '#000000', 0.2));
        for (var hr = 0; hr < 5; hr++) { var ra = hr * 2 * Math.PI / 5 - Math.PI / 2; C(rcx + Math.cos(ra) * rR * 0.46, rcy + Math.sin(ra) * rR * 0.46, rR * 0.17, ground); }
        C(rcx, rcy, rR * 0.14, metal); C(rcx, rcy, rR * 0.05, ground);
        L('M' + F(rcx - rR * 0.7) + ' ' + F(rcy - rR * 0.3) + 'A' + F(rR * 0.78) + ' ' + F(rR * 0.78) + ' 0 0 1 ' + F(rcx - rR * 0.1) + ' ' + F(rcy - rR * 0.78), mockyVisualMix(ink, '#ffffff', 0.45), 1.5);
        return true;
      }
      if (m === 'frame') {
        rr(0, 0, 1, 1, face, { rx: Math.min(w, h) * 0.04 });
        rr(0.02, 0.03, 0.98, 0.97, 'none', { stroke: mockyVisualMix(face, '#ffffff', 0.4), strokeWidth: 1, rx: Math.min(w, h) * 0.03 });
        return true;
      }
      if (m === 'stop') {
        // A bus stop: a sign in the item's ink (its number set on it), a post
        // striped in the ink, the timetable, the base plate.
        var ph = Math.min(h * 0.4, w * 0.84);
        el(0.5, 0.995, 0.3, 0.012, shadowC);
        R(w * 0.44, ph, w * 0.12, h - ph, metal); R(w * 0.5, ph, w * 0.06, h - ph, mockyVisualMix(metal, '#000000', 0.2));
        R(w * 0.44, ph + (h - ph) * 0.55, w * 0.12, (h - ph) * 0.05, c); R(w * 0.44, ph + (h - ph) * 0.64, w * 0.12, (h - ph) * 0.05, c);
        R(w * 0.16, ph + (h - ph) * 0.1, w * 0.68, (h - ph) * 0.34, pl, Object.assign({ rx: w * 0.04 }, o1));
        for (var tt2 = 0; tt2 < 4; tt2++) L('M' + F(w * 0.24) + ' ' + F(ph + (h - ph) * (0.17 + tt2 * 0.065)) + 'H' + F(w * (tt2 % 2 ? 0.6 : 0.76)), edge, 1);
        R(w * 0.28, h - (h - ph) * 0.03, w * 0.44, (h - ph) * 0.03, mockyVisualMix(metal, '#000000', 0.25));
        R(w * 0.02, ph * 0.06, w, ph, mockyVisualMix(c, '#000000', 0.3), { rx: w * 0.1 });
        R(0, 0, w, ph, c, { rx: w * 0.1 });
        R(w * 0.06, ph * 0.06, w * 0.88, ph * 0.88, 'none', { rx: w * 0.07, stroke: lt, strokeWidth: 1.5 });
        return true;
      }
      if (m === 'chain') {
        // The whole chain, so the crossings come out right: the flat links,
        // then the edgewise ones over them, then the bit of each flat link's
        // end that passes IN FRONT of the edgewise link's lower rail — under
        // one rail, over the other, the way a link passes through a link.
        var cs2 = nd.centres || [], LW = nd.lw, LH = nd.lh, T = Math.max(3, LH * 0.18), mid = h / 2;
        var stad = function (cx, lw2, lh2) { var r2 = lh2 / 2, x1 = cx - lw2 / 2 + r2, x2 = cx + lw2 / 2 - r2; return 'M' + F(x1) + ' ' + F(mid - r2) + 'H' + F(x2) + 'A' + F(r2) + ' ' + F(r2) + ' 0 0 1 ' + F(x2) + ' ' + F(mid + r2) + 'H' + F(x1) + 'A' + F(r2) + ' ' + F(r2) + ' 0 0 1 ' + F(x1) + ' ' + F(mid - r2) + 'Z'; };
        var inkOf = function (j) { return itemTone({ item: j, tone: j }); };
        var flatH = LH - T, edgeH = (LH - T) * 0.34;
        cs2.forEach(function (cx, j) { kids.push(e('path', { key: 'sh' + j, d: stad(cx, LW - T, j % 2 ? edgeH : flatH), fill: 'none', stroke: shadowC, strokeWidth: T, transform: 'translate(' + F(T * 0.25) + ' ' + F(T * 0.35) + ')' })); });
        cs2.forEach(function (cx, j) {
          if (j % 2) return;
          var col2 = inkOf(j);
          kids.push(e('path', { key: 'f' + j, d: stad(cx, LW - T, flatH), fill: 'none', stroke: col2, strokeWidth: T }));
          kids.push(e('path', { key: 'fh' + j, d: 'M' + F(cx - LW / 2 + LH / 2) + ' ' + F(mid - flatH / 2 - T * 0.18) + 'H' + F(cx + LW / 2 - LH / 2), fill: 'none', stroke: mockyVisualMix(col2, '#ffffff', 0.45), strokeWidth: Math.max(1, T * 0.22), strokeLinecap: 'round' }));
        });
        cs2.forEach(function (cx, j) {
          if (!(j % 2)) return;
          var col3 = inkOf(j);
          kids.push(e('path', { key: 'e' + j, d: stad(cx, LW - T, edgeH), fill: 'none', stroke: mockyVisualMix(col3, '#000000', 0.08), strokeWidth: T * 0.9 }));
          kids.push(e('path', { key: 'eh' + j, d: 'M' + F(cx - LW / 2 + edgeH) + ' ' + F(mid - edgeH / 2 - T * 0.15) + 'H' + F(cx + LW / 2 - edgeH), fill: 'none', stroke: mockyVisualMix(col3, '#ffffff', 0.5), strokeWidth: Math.max(1, T * 0.2), strokeLinecap: 'round' }));
          [j - 1, j + 1].forEach(function (f3) {
            if (f3 < 0 || f3 >= cs2.length) return;
            // Only across the lower rail, and along the end's own curve.
            var r2 = flatH / 2, right = f3 < j, cxc = right ? cs2[f3] + (LW - T) / 2 - r2 : cs2[f3] - (LW - T) / 2 + r2;
            var ya = mid + edgeH / 2 - T * 0.75, yb = Math.min(mid + r2 * 0.95, mid + edgeH / 2 + T * 0.8);
            var xa = cxc + (right ? 1 : -1) * Math.sqrt(Math.max(0, r2 * r2 - (ya - mid) * (ya - mid))), xb = cxc + (right ? 1 : -1) * Math.sqrt(Math.max(0, r2 * r2 - (yb - mid) * (yb - mid)));
            kids.push(e('path', { key: 'x' + j + '-' + f3, d: 'M' + F(xa) + ' ' + F(ya) + 'A' + F(r2) + ' ' + F(r2) + ' 0 0 ' + (right ? 1 : 0) + ' ' + F(xb) + ' ' + F(yb), fill: 'none', stroke: inkOf(f3), strokeWidth: T }));
          });
        });
        return true;
      }
      return false;
    }
    var creature = true;
    if (m === 'larva') {
      for (var sg = 0; sg < 9; sg++) {
        var sx2 = 14 + sg * 8.2, sy2 = 52 - Math.sin(sg / 8 * Math.PI) * 6, sr = sg === 8 ? 8.5 : 7 + Math.sin(sg / 8 * Math.PI) * 1.5;
        C(sx2, sy2, sr, sg % 2 ? c : lt);
        L('M' + (sx2 - sr * 0.2) + ' ' + (sy2 - sr * 0.8) + 'q' + sr * 0.5 + ' ' + sr * 0.8 + ' 0 ' + sr * 1.6, pl, 0.9);
        if (sg < 8) L('M' + sx2 + ' ' + (sy2 + sr * 0.9) + 'v3', sh, 1.4);
      }
      C(84, 41, 1.4, ink);
      L('M83 34q2 -8 -3 -10M87 35q4 -7 1 -11', sh, 1.2);
    } else if (m === 'pupa') {
      thread(64); cocoon(50, 64, 30, 40, 4);
    } else if (m === 'chrysalis') {
      thread(62); cocoon(50, 62, 34, 52, 5);
      V('M50 62l-6 6h12Z', sh);
    } else if (m === 'emerging') {
      thread(62); cocoon(46, 62, 32, 50, 4);
      // A wing, still crumpled, coming out of the split.
      wingSet(50, 88, 0.42, false, 30);
    } else if (m === 'hatching') {
      thread(62); cocoon(40, 62, 30, 46, 3);
      // The butterfly half out: its wings open on one side, its body still in the case.
      wingSet(47, 82, 0.72, false, 12);
      kids.push(e('ellipse', { key: 'hb', cx: 46, cy: 82, rx: 2.2, ry: 8, fill: ink, transform: 'rotate(12 46 82)' }));
    } else if (m === 'butterfly') {
      wingSet(50, 34, 1, false); wingSet(50, 34, 1, true);
      body();
    } else creature = false;
    if (creature) {
      // What hangs from the branch is drawn larger, from the point it hangs by.
      var grow2 = m === 'larva' ? 1.1 : m === 'butterfly' ? 1.15 : 1.4;
      children.push(e('svg', { key: key, 'aria-hidden': 'true', 'data-mocky-visual-motif': m, width: w, height: h, viewBox: '0 0 100 120', preserveAspectRatio: 'xMidYMid meet', style: { position: 'absolute', left: nd.x, top: nd.y, overflow: 'visible' } },
        e('g', { transform: 'translate(50 60) scale(' + grow2 + ') translate(-50 -60)' }, kids)));
      return;
    }
    if (drawObject()) {
      children.push(e('svg', { key: key, 'aria-hidden': 'true', 'data-mocky-visual-motif': m, width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, style: { position: 'absolute', left: nd.x, top: nd.y, overflow: 'visible' } }, kids));
      return;
    }
    if (m === 'plant') {
      // A pot, a band of the item's ink on it, the stem and leaves growing.
      var pw = nd.potW, ph = nd.potH, cx = w / 2, pTop = h - ph;
      kids.push(e('ellipse', { key: 'shd', cx: cx, cy: h, rx: pw * 0.55, ry: ph * 0.08, fill: mockyVisualMix(ground, ink, 0.12) }));
      P('M' + (cx - pw * 0.46) + ' ' + (pTop + ph * 0.18) + 'L' + (cx - pw * 0.36) + ' ' + h + 'H' + (cx + pw * 0.36) + 'L' + (cx + pw * 0.46) + ' ' + (pTop + ph * 0.18) + 'Z', pl, { stroke: mockyVisualMix(ground, ink, 0.3), strokeWidth: 1 });
      P('M' + (cx + pw * 0.1) + ' ' + (pTop + ph * 0.18) + 'L' + (cx + pw * 0.08) + ' ' + h + 'H' + (cx + pw * 0.36) + 'L' + (cx + pw * 0.46) + ' ' + (pTop + ph * 0.18) + 'Z', mockyVisualMix(pl, ink, 0.07));
      R(cx - pw * 0.52, pTop, pw * 1.04, ph * 0.2, pl, { rx: ph * 0.04, stroke: mockyVisualMix(ground, ink, 0.3), strokeWidth: 1 });
      R(cx - pw * 0.44, pTop + ph * 0.86, pw * 0.88, ph * 0.08, c);
      var stemH = pTop - h * 0.02, g = nd.grow, leafC = nat('#7fae8a'), leafD = nat('#5e9270');
      var bend = function (t) { return cx + Math.sin(t * Math.PI * 1.5) * pw * 0.06; };
      L('M' + cx + ' ' + pTop + 'C' + bend(0.3) + ' ' + (pTop - stemH * 0.4) + ' ' + bend(0.7) + ' ' + (pTop - stemH * 0.7) + ' ' + bend(1) + ' ' + (pTop - stemH * 0.98), leafD, Math.max(1.5, pw * 0.035 + g * 1.5));
      var nLeaf = 2 + Math.round(g * 7);
      for (var lf = 0; lf < nLeaf; lf++) {
        var t2 = nLeaf === 1 ? 1 : 0.25 + 0.75 * lf / (nLeaf - 1), ly3 = pTop - stemH * t2, side = lf % 2 ? 1 : -1;
        var sz = Math.min(w * 0.42, pw * (0.38 + 0.5 * g) * (1.1 - 0.45 * t2)), lx3 = bend(t2);
        var tipX = lx3 + side * sz, tipY = ly3 - sz * 0.45;
        P('M' + lx3 + ' ' + ly3 + 'C' + (lx3 + side * sz * 0.2) + ' ' + (ly3 - sz * 0.6) + ' ' + (tipX - side * sz * 0.2) + ' ' + (tipY - sz * 0.25) + ' ' + tipX + ' ' + tipY + 'C' + (tipX - side * sz * 0.1) + ' ' + (tipY + sz * 0.4) + ' ' + (lx3 + side * sz * 0.4) + ' ' + (ly3 + sz * 0.15) + ' ' + lx3 + ' ' + ly3 + 'Z', lf % 3 === 1 ? leafD : leafC);
        L('M' + lx3 + ' ' + ly3 + 'Q' + (lx3 + side * sz * 0.5) + ' ' + (ly3 - sz * 0.35) + ' ' + (tipX - side * sz * 0.12) + ' ' + (tipY + sz * 0.02), pl, 0.9);
      }
      var top3 = pTop - stemH * 0.98;
      P('M' + bend(1) + ' ' + top3 + 'c' + (-pw * 0.12) + ' ' + (-pw * 0.1) + ' ' + (-pw * 0.08) + ' ' + (-pw * 0.28) + ' 0 ' + (-pw * 0.3) + 'c' + pw * 0.08 + ' ' + pw * 0.02 + ' ' + pw * 0.12 + ' ' + pw * 0.2 + ' 0 ' + pw * 0.3 + 'Z', leafC);
    } else if (m === 'subject') {
      // The subject of a custom diagram when the model's drawing of it was too
      // thin to keep: a deep disc in a halo, as a hub's centre is drawn.
      var rs = Math.min(w, h) / 2;
      C(w / 2, h / 2, rs, c, { fillOpacity: 0.16 });
      C(w / 2, h / 2, rs * 0.78, deep);
      C(w / 2, h / 2, rs * 0.6, 'none', { stroke: pl, strokeWidth: 1.2, strokeDasharray: '2 3' });
    } else if (m === 'medal') {
      // A medallion: a ring of the item's ink, a paper face, a laurel of two
      // branches; the icon (or the number) set in it as HTML.
      var r0 = Math.min(w, h) / 2, cxm = w / 2, cym = h / 2;
      C(cxm, cym + r0 * 0.04, r0 * 0.96, sh);
      C(cxm, cym, r0 * 0.94, c);
      C(cxm, cym, r0 * 0.76, pl);
      C(cxm, cym, r0 * 0.68, 'none', { stroke: lt, strokeWidth: 1.2, strokeDasharray: '2 3' });
      for (var lv = 0; lv < 6; lv++) {
        [-1, 1].forEach(function (sd) {
          var an = Math.PI * (0.62 + lv * 0.07), lx4 = cxm + sd * Math.cos(an) * r0 * 0.86 * -1, ly4 = cym + Math.sin(an) * r0 * 0.86;
          kids.push(e('ellipse', { key: 'lv' + lv + sd, cx: lx4, cy: ly4, rx: r0 * 0.09, ry: r0 * 0.04, fill: lt, transform: 'rotate(' + (sd * (60 - lv * 14)) + ' ' + lx4.toFixed(1) + ' ' + ly4.toFixed(1) + ')' }));
        });
      }
      children.push(e('svg', { key: key, 'aria-hidden': 'true', 'data-mocky-visual-motif': m, width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, style: { position: 'absolute', left: nd.x, top: nd.y, overflow: 'visible' } }, kids));
      var mi = nd.icon ? iconOf(nd.icon, r0 * 0.7, mockyVisualMark(sh, pl, ink, 3)) : null;
      children.push(e('div', { key: key + 'c', style: { position: 'absolute', left: nd.x, top: nd.y, width: w, height: h, display: 'flex', alignItems: 'center', justifyContent: 'center', color: mockyVisualMark(sh, pl, ink, 4.5), fontFamily: headFace, fontSize: r0 * 0.6, lineHeight: 1 } }, mi || nd.num));
      return;
    }
    children.push(e('svg', { key: key, 'aria-hidden': 'true', 'data-mocky-visual-motif': m, width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, style: { position: 'absolute', left: nd.x, top: nd.y, overflow: 'visible' } }, kids));
  }
  function drawNode(nd, i) {
    var key = 'n' + i;
    var base = { position: 'absolute', left: nd.x, top: nd.y, width: nd.w, height: nd.h, boxSizing: 'border-box' };
    var c = itemTone(nd);
    if (nd.kind === 'dot') {
      var dc = mockyVisualInkOn(c, [ground, ink]);
      var content = nd.t.icon ? iconOf(nd.t.icon, nd.w * 0.5, dc) : null;
      var dotBg, dotBorder, dotShadow;
      // A surveyor's marker: a paper disc, the number in the accent ringed in
      // it; an icon in the item's deepened colour, ringed in its own.
      dotBg = paperHi;
      if (nd.t.icon) { dotBorder = Math.max(1.25, nd.w * 0.05).toFixed(1) + 'px solid ' + mockyVisualMix(ground, c, 0.6); dc = mockyVisualMark(mockyVisualMix(c, '#000000', 0.25), paperHi, ink, 3); content = iconOf(nd.t.icon, nd.w * 0.52, dc); }
      else { dotBorder = Math.max(1.75, nd.w * 0.09).toFixed(1) + 'px solid ' + accent; dc = mockyVisualMark(accent, paperHi, ink, 4.5); }
      children.push(e('div', { key: key, style: Object.assign(base, { borderRadius: '50%', background: dotBg, color: dc, border: dotBorder, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: nd.w * 0.48, lineHeight: 1, boxShadow: dotShadow }) }, content || nd.t.num || null));
      return;
    }
    if (nd.kind === 'disc') {
      // Venn sets overlap and must show through each other; an onion's rings
      // are opaque, each painted over the one around it, deeper towards the core.
      var depth = 1 - nd.tone / Math.max(1, lay.doc.items.length);
      var dfill = nd.alpha ? c : variant === 'solid' ? mockyVisualMix(ground, c, 0.45 + 0.4 * depth) : mockyVisualMix(ground, c, 0.1 + 0.25 * depth);
      var dborder = variant === 'outline' || !nd.alpha ? Math.max(1.5, u * 0.13).toFixed(1) + 'px solid ' + c : 'none';
      var discStyle = { borderRadius: '50%', background: variant === 'outline' && !nd.alpha ? ground : dfill, opacity: nd.alpha ? (variant === 'solid' ? 0.42 : 0.24) : 1, border: dborder };
      if (nd.alpha && !nd.ramp) {
        // Sets that overlap, printed in two inks: each a wash with a firm rim.
        discStyle.background = mockyVisualMix(ground, c, 0.5);
        discStyle.opacity = 0.55;
        discStyle.border = '1.5px solid ' + mockyVisualMix(ground, c, 0.75);
        if (mockyVisualLum(ground) > 0.45) discStyle.mixBlendMode = 'multiply';
      } else {
        // Rings of ONE ink deepening towards the core, the core the deep
        // colour, each ring traced inside with a dotted line of paper.
        var rn = Math.max(1, lay.doc.items.length), rk = Math.max(0, Math.min(rn - 1, nd.tone));
        var rt = rn > 1 ? 1 - rk / (rn - 1) : 1;
        var rh = tone(nd.rampTone || 0), rcore = nd.rampTone ? mockyVisualMix(rh, '#0c1a24', 0.45) : deep;
        discStyle.background = rk === 0 ? rcore : mockyVisualMix(ground, rh, 0.1 + 0.46 * rt * rt);
        discStyle.opacity = 1;
        discStyle.border = '1px solid ' + (rk === 0 ? mockyVisualMix(rcore, '#000000', 0.2) : mockyVisualMix(ground, rh, 0.24 + 0.46 * rt));
      }
      children.push(e('div', { key: key, style: Object.assign(base, discStyle) }));
      if (!(nd.alpha && !nd.ramp) && nd.w > u * 5) {
        var gi = Math.min(u * 0.75, nd.w * 0.06);
        children.push(e('div', { key: key + 'g', 'aria-hidden': 'true', style: { position: 'absolute', left: nd.x + gi, top: nd.y + gi, width: nd.w - 2 * gi, height: nd.h - 2 * gi, boxSizing: 'border-box', borderRadius: '50%', border: '1px dashed ' + (nd.tone === 0 ? rgba(paperHi, 0.55) : rgba(paperHi, 0.9)), pointerEvents: 'none' } }));
      }
      return;
    }
    if (nd.kind === 'motif') { drawMotif(nd, key, c); return; }
    if (nd.kind === 'gauge') {
      var gsw = Math.max(3, nd.w * 0.11), gr = nd.w / 2 - gsw / 2, circ = 2 * Math.PI * gr;
      children.push(e('svg', { key: key, width: nd.w, height: nd.h, viewBox: '0 0 ' + nd.w + ' ' + nd.h, 'aria-hidden': 'true', style: { position: 'absolute', left: nd.x, top: nd.y } },
        e('circle', { cx: nd.w / 2, cy: nd.h / 2, r: gr, fill: 'none', stroke: mockyVisualMix(ground, c, 0.16), strokeWidth: gsw }),
        nd.t.frac > 0 ? e('circle', { cx: nd.w / 2, cy: nd.h / 2, r: gr, fill: 'none', stroke: c, strokeWidth: gsw, strokeLinecap: 'round', strokeDasharray: (circ * nd.t.frac).toFixed(2) + ' ' + circ.toFixed(2), transform: 'rotate(-90 ' + nd.w / 2 + ' ' + nd.h / 2 + ')' }) : null));
      return;
    }
    if (nd.kind === 'icon') {
      var icol = nd.t.on ? c : mockyVisualMix(ground, ink, 0.18);
      var pic = iconOf(nd.t.icon, nd.w, icol);
      children.push(e('div', { key: key, 'aria-hidden': 'true', style: Object.assign(base, { display: 'flex', alignItems: 'center', justifyContent: 'center' }) }, pic || e('div', { style: { width: nd.w * 0.8, height: nd.w * 0.8, borderRadius: '50%', background: icol } })));
      return;
    }
    if (nd.kind === 'knob') {
      // A puzzle piece's knob, in the fill of the piece it belongs to.
      var kp = paint(nd.piece || nd);
      // No outline: the knob reads as a bump of the piece, not a disc on it.
      var kStyle = { borderRadius: '50%', background: kp.fill === 'transparent' ? ground : kp.fill };
      children.push(e('div', { key: key, 'aria-hidden': 'true', style: Object.assign(base, kStyle) }));
      return;
    }
    if (nd.kind === 'tag') {
      children.push(e('div', { key: key, style: Object.assign(base, { fontSize: Math.max(10, u * 0.95), lineHeight: 1.2, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: muted, overflow: 'hidden' }) }, nd.t.label));
      return;
    }
    if (nd.kind === 'track') { children.push(e('div', { key: key, style: Object.assign(base, { borderRadius: corner(nd.h / 2), background: mockyVisualMix(ground, c, 0.12) }) })); return; }
    // A bullet chart's target: a tick in the ink, whatever the look.
    if (nd.tickMark) { children.push(e('div', { key: key, style: Object.assign(base, { background: mockyVisualInkOn(ground, [ink]), borderRadius: 1 }) })); return; }
    if (nd.kind === 'bar' || nd.kind === 'swatch') { children.push(e('div', { key: key, style: Object.assign(base, { borderRadius: nd.col ? corner(Math.min(nd.w / 4, u * 0.5)) + 'px ' + corner(Math.min(nd.w / 4, u * 0.5)) + 'px 0 0' : corner(nd.kind === 'bar' ? nd.h / 2 : nd.h * 0.25), background: c }) })); return; }
    if (nd.kind === 'donut') {
      var total = nd.t.parts.reduce(function (a, v) { return a + v.v; }, 0) || 1;
      var a0 = -Math.PI / 2, cx = nd.w / 2, r1 = nd.w / 2, r0 = r1 * 0.58, gapA = nd.t.parts.length > 1 ? 0.012 : 0;
      children.push(e('svg', { key: key, width: nd.w, height: nd.h, viewBox: '0 0 ' + nd.w + ' ' + nd.h, 'aria-hidden': 'true', style: { position: 'absolute', left: nd.x, top: nd.y } },
        nd.t.parts.map(function (pt, j) {
          var sweep = 2 * Math.PI * pt.v / total;
          var d = sweep >= 2 * Math.PI - 1e-6
            ? mockyVisualDonutPath(cx, cx, r0, r1, a0, a0 + Math.PI) + ' ' + mockyVisualDonutPath(cx, cx, r0, r1, a0 + Math.PI, a0 + 2 * Math.PI - 1e-4)
            : sweep > gapA * 2 ? mockyVisualDonutPath(cx, cx, r0, r1, a0 + gapA, a0 + sweep - gapA) : '';
          a0 += sweep;
          return d ? e('path', { key: j, d: d, fill: toneOf(pt.tone) }) : null;
        })));
      return;
    }

    var fit = lay.type[nd.g];
    var s = fit ? fit.s : { L: 12, D: 10, V: 18 };
    var showDetail = fit ? fit.detail : false;
    var pnt = nd.kind === 'text' ? { fill: 'transparent', border: 'none', text: mockyVisualInkOn(ground, [ink]), mark: mockyVisualMark(c, ground, ink, 3), sub: muted } : paint(nd);
    if (nd.kind === 'text' && mockyVisualContrast(pnt.sub, ground) < 4.5) pnt.sub = pnt.text;
    if (nd.under === 'water' && sceneWater) {
      var wt = mockyVisualInkOn(sceneWater, [ink]), ws = mockyVisualMix(wt, sceneWater, 0.2);
      pnt = { fill: 'transparent', border: 'none', text: wt, mark: mockyVisualMark(c, sceneWater, ink, 3), sub: mockyVisualContrast(ws, sceneWater) >= 4.5 ? ws : wt };
    }
    var runsOut = [];
    var align = nd.align === 'left' ? 'flex-start' : nd.align === 'right' ? 'flex-end' : 'center';
    // Words beside a figure, reached by a leader (a thermometer's marks, a
    // clipboard's lines, a plank of a signpost): the icon on the label's line.
    // Stacked above it, the pair was centred on the leader, which then pointed
    // between the two and read as words set off their mark.
    var iconSide = !!(nd.t.icon && nd.t.label && !nd.t.value && nd.iconSide);
    var sideIcon = null;
    if (nd.t.icon) { var ic = iconOf(nd.t.icon, s.L * 1.35, pnt.mark); if (ic && iconSide) sideIcon = e('span', { key: 'i', style: { flex: 'none', display: 'inline-flex', order: nd.align === 'right' ? 2 : 0, marginLeft: nd.align === 'right' ? s.L * 0.4 : 0, marginRight: nd.align === 'right' ? 0 : s.L * 0.4 } }, ic); else if (ic) runsOut.push(e('div', { key: 'i', style: { marginBottom: s.L * 0.3 } }, ic)); }
    if (nd.t.value && !nd.inline) runsOut.push(e('div', { key: 'v', style: { fontSize: s.V, lineHeight: 1.08, fontWeight: atlasWeight, fontFamily: headFace, color: pnt.mark, letterSpacing: '-0.02em' } }, nd.t.value));
    if (nd.t.label) {
      // The star's own words are text, so measured at 4.5:1 rather than as a mark.
      var starInk = nd.starText ? mockyVisualMark(c, pnt.fill === 'transparent' ? ground : pnt.fill, ink, 4.5) : null;
      // A word cloud's words are in their own colour, measured as text.
      if (nd.colorWord) starInk = mockyVisualMark(c, ground, ink, 4.5);
      if (nd.t.kicker && !starInk) starInk = mockyVisualMark(accent, pnt.fill === 'transparent' ? ground : pnt.fill, ink, 4.5);
      var labelColor = starInk || (nd.t.kicker ? pnt.mark : pnt.text);
      if (nd.inline) {
        runsOut.push(e('div', { key: 'l', style: { fontSize: s.L, lineHeight: 1.25, color: starInk || pnt.text } },
          nd.t.value ? e('span', { style: { fontWeight: 800, color: starInk || pnt.text, marginRight: s.L * 0.5 } }, nd.t.value) : null,
          e('span', { style: { fontWeight: starInk ? 800 : 500 } }, nd.t.label)));
      } else if (nd.note) {
        // An annotation: lighter than any label, in italics, measured like a detail.
        runsOut.push(e('div', { key: 'l', 'data-mocky-visual-note': '', style: { fontSize: s.L, lineHeight: 1.3, fontWeight: 500, fontStyle: 'italic', color: pnt.sub } }, nd.t.label));
      } else {
        var lblStyle = { fontSize: s.L, lineHeight: 1.2, fontWeight: !nd.colorWord ? (nd.g === 'axis' || nd.g === 'barlabel' || nd.g === 'row' ? 600 : atlasWeight) : starInk ? 800 : 700, fontFamily: nd.g === 'axis' || nd.g === 'barlabel' || nd.g === 'row' ? undefined : headFace, color: nd.g === 'axis' ? muted : labelColor, marginTop: runsOut.length ? s.L * 0.35 : 0 };
        // Right-aligned words end on their icon, the side the figure is on.
        if (sideIcon) { lblStyle.display = 'flex'; lblStyle.alignItems = 'center'; lblStyle.maxWidth = '100%'; lblStyle.justifyContent = nd.align === 'right' ? 'flex-end' : nd.align === 'left' ? 'flex-start' : 'center'; }
        runsOut.push(e('div', { key: 'l', style: lblStyle },
          sideIcon, nd.t.mark ? e('span', { style: { fontWeight: 800, color: pnt.mark, marginRight: s.L * 0.45 } }, nd.t.mark) : null, sideIcon ? e('span', { style: { minWidth: 0 } }, nd.t.label) : nd.t.label));
      }
    }
    if (showDetail && nd.t.detail) runsOut.push(e('div', { key: 'd', style: { fontSize: s.D, lineHeight: 1.35, color: pnt.sub, marginTop: s.L * 0.35 } }, nd.t.detail));
    if (showDetail && nd.t.note) runsOut.push(e('div', { key: 'nt', 'data-mocky-visual-note': '', style: { fontSize: s.D, lineHeight: 1.35, fontStyle: 'italic', color: pnt.sub, marginTop: s.L * 0.35 } }, nd.t.note));
    if (showDetail && nd.t.list && nd.t.list.length) {
      runsOut.push(e('ul', { key: 'ls', style: { listStyle: 'none', margin: s.L * 0.35 + 'px 0 0', padding: 0, fontSize: s.D, lineHeight: 1.35, color: pnt.sub } },
        nd.t.list.map(function (x, j) { return e('li', { key: j, style: { paddingLeft: s.D, position: 'relative', marginTop: j ? s.D * 0.25 : 0 } }, e('span', { 'aria-hidden': 'true', style: { position: 'absolute', left: 0, color: pnt.mark } }, '\\u2022'), x); })));
    }
    var style = Object.assign(base, {
      display: 'flex', flexDirection: 'column', justifyContent: nd.valign === 'end' ? 'flex-end' : nd.valign === 'start' ? 'flex-start' : 'center',
      alignItems: align, textAlign: nd.align === 'left' ? 'left' : nd.align === 'right' ? 'right' : 'center',
      padding: nd.padY + 'px ' + nd.pad + 'px', background: pnt.fill, border: pnt.border, borderRadius: radius(nd), color: pnt.text,
      overflowWrap: 'break-word', boxShadow: nd.ring || (nd.star && variant === 'solid') ? '0 0 0 ' + Math.max(2, u * 0.2) + 'px ' + mockyVisualMark(c, ground, ink, 3) : undefined,
    });
    // Words laid ON a shape of their colour (a slice, a chevron): measured on it, no box of their own.
    if (nd.onFill) { style.background = 'transparent'; style.border = 'none'; style.boxShadow = undefined; style.borderRadius = 0; }
    // A label laid over ribbons (a Sankey's) sits on a patch of the ground it was measured on.
    if (nd.halo) { style.background = ground; style.borderRadius = Math.max(2, u * 0.3); }
    var face = pnt.fill === 'transparent' || nd.onFill ? null : pnt.fill;
    if (face && nd.kind !== 'text') {
      // Print has no shadow. A deep pane carries a second hairline inside its
      // edge, as an atlas frames its key.
      style.boxShadow = nd.ring ? style.boxShadow : undefined;
      if (face === deep && Math.min(nd.w, nd.h) > u * 3) {
        style.outline = '1px solid ' + rgba(paperHi, 0.42);
        style.outlineOffset = (-Math.min(u * 0.55, Math.min(nd.w, nd.h) * 0.09)).toFixed(1) + 'px';
      }
    }
    if (nd.vertical) {
      children.push(e('div', { key: key, style: Object.assign({}, base, { display: 'flex', alignItems: 'center', justifyContent: 'center' }) },
        e('div', { style: { transform: 'rotate(-90deg)', whiteSpace: 'nowrap', fontSize: s.L, fontWeight: 600, color: muted } }, nd.t.label)));
      return;
    }
    if (nd.plate) {
      // The card shrinks to its words inside the band the layout gave it.
      var plateSt = { background: style.background, border: style.border, borderRadius: corner(Math.min(u * 0.7, 10)), padding: (s.L * 0.45).toFixed(1) + 'px ' + (s.L * 0.9).toFixed(1) + 'px', display: 'flex', flexDirection: 'column', alignItems: align, maxWidth: '100%', boxSizing: 'border-box' };
      style.background = 'transparent'; style.border = 'none'; style.padding = 0; style.outline = undefined;
      runsOut = [e('div', { key: 'pl', style: plateSt }, runsOut)];
    }
    children.push(e('div', { key: key, style: style }, runsOut));
  }

  {
    children.push.apply(children, lateLabels);
    // Leaders laid OVER the rings they start in, and the dots that end them.
    var ov = [];
    lay.links.forEach(function (l, k) {
      if (!l.points || l.points.length < 2) return;
      if (l.over) ov.push(e('path', { key: 'op' + k, d: mockyVisualPath(l.points), fill: 'none', stroke: mockyVisualMix(ink, ground, 0.35), strokeWidth: 1.3, strokeLinejoin: 'round', strokeLinecap: 'round' }));
      var dr = Math.max(3, u * 0.34);
      [l.dotStart ? l.points[0] : null, l.dotEnd ? l.points[l.points.length - 1] : null].forEach(function (pt, j) {
        if (pt) ov.push(e('circle', { key: 'od' + k + '-' + j, cx: pt[0], cy: pt[1], r: dr, fill: accent, stroke: paperHi, strokeWidth: 1.4 }));
      });
    });
    if (ov.length) {
      var ovEl = e('svg', { key: 'over', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', style: { position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' } }, ov);
      children.push(tl ? withStyle(ovEl, anim('mocky-vz-fade', MOCKY_VZ_NODE_MS, timing.total * 0.8)) : ovEl);
    }
  }

  if (lay.footer) {
    var fst = { position: 'absolute', left: 0, top: lay.footer.y, width: W, fontSize: lay.footer.F, lineHeight: 1.5, color: muted, textAlign: 'left' };
    if (tl) Object.assign(fst, anim('mocky-vz-fade', MOCKY_VZ_NODE_MS, tl.footer));
    children.push(e('div', { key: 'f', style: fst }, lay.footer.text));
  }

  if (timing) {
    if (motion === 'flow') {
      /*
       * The pulse: a short dash running along every connector, once all of them
       * have arrived. Laid OVER the connectors and UNDER the boxes, so it leaves
       * one box and enters the next. Its speed is in pixels, not in laps, so a
       * long arrow does not race a short one; roads and filled areas carry none.
       */
      var pulseLinks = drawn.filter(function (l) { return !l.fill && !l.road && !l.asphalt && !l.faint && !l.ribbon; });
      if (pulseLinks.length) {
        var pulses = pulseLinks.map(function (l, k) {
          var len = 0;
          for (var q = 1; q < l.points.length; q++) len += Math.hypot(l.points[q][0] - l.points[q - 1][0], l.points[q][1] - l.points[q - 1][1]);
          if (!(len > 1)) return null;
          var dash = Math.min(0.35, (u * 2.4) / len);
          var secs = Math.max(1.1, len / (u * 12));
          var pc = mockyVisualMark(tone(l.tone != null ? l.tone : 0), ground, ink, 3);
          return e('path', { key: k, d: mockyVisualPath(l.points), fill: 'none', stroke: pc, strokeWidth: linkW(l) * 1.8, strokeLinecap: 'round', pathLength: 1, strokeDasharray: dash.toFixed(3) + ' ' + (1 - dash).toFixed(3),
            style: { animation: 'mocky-vz-flow ' + secs.toFixed(2) + 's linear ' + timing.total + 'ms infinite, mocky-vz-fade 400ms ease ' + timing.total + 'ms both', animationPlayState: play } });
        });
        var firstNode = nodesAt;
        var pulseSvg = e('svg', { key: 'pulse', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', 'data-mocky-visual-pulse': '', style: { position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' } }, pulses);
        children.splice(firstNode, 0, pulseSvg);
      }
    }
    if (tl || motion === 'flow') children.unshift(e('style', { key: 'kf' }, MOCKY_VZ_KEYFRAMES));
  }

  /*
   * PLAY: the frame round the current state, then the band under the drawing.
   * The frame is ONE element that changes place — its left, top, width and
   * height, never a transform (the pins and the 3D faces own it) — so the eye
   * follows it from the step it leaves to the step it reaches, which is the
   * whole of what a press has to show. Laid over the boxes and taking no
   * pointer: it marks a step, it never covers one. Its colour is the accent,
   * already measured against the ground at 4.5.
   */
  var playNow = -1;
  if (machine) {
    playNow = playAt[0] != null && playAt[0] >= 0 && playAt[0] < playCount ? playAt[0] : machine.start;
    var anchorAt = mockyVisualPlayAnchors(lay, playCount)[playNow];
    if (anchorAt) {
      var playPad = Math.max(4, u * 0.5), playLine = Math.max(2, u * 0.2), glide = '420ms ' + MOCKY_VZ_EASE;
      var frameEl = e('div', { key: 'play-frame', 'aria-hidden': 'true', 'data-mocky-visual-play-frame': '', style: {
        position: 'absolute', left: anchorAt.x - playPad, top: anchorAt.y - playPad, width: anchorAt.w + 2 * playPad, height: anchorAt.h + 2 * playPad, boxSizing: 'border-box',
        // Round a round mark (a numbered dot on a road), a ring and not a box.
        border: playLine.toFixed(1) + 'px solid ' + accent, borderRadius: anchorAt.round ? '50%' : corner(Math.max(6, u * 1.1)), pointerEvents: 'none',
        transition: stillRef.current ? undefined : 'left ' + glide + ', top ' + glide + ', width ' + glide + ', height ' + glide + ', border-radius ' + glide,
      } });
      children.push(tl ? withStyle(frameEl, anim('mocky-vz-fade', MOCKY_VZ_NODE_MS, timing.total * 0.8)) : frameEl);
    }
    var said = playSaid[0];
    var quiet = mockyVisualContrast(muted, ground) >= 4.5 ? muted : ink;
    var press = function (k) {
      return function () {
        var r = mockyVisualPlayPress(machine, playNow, k);
        // A move with no sentence says where it led; a refusal with none (a
        // screen edited by hand) says nothing rather than a word of ours.
        var item = lay.doc.items[r.at];
        playAt[1](r.at);
        playSaid[1]({ text: r.says || (r.refused ? '\\u2014' : item ? item.label : ''), refused: r.refused });
      };
    };
    var onDeep = mockyVisualInkOn(deep, [paperHi, '#ffffff', ink]);
    var buttons = machine.events.map(function (ev, k) {
      var open = ev.moves.some(function (mv) { return mv.from === playNow; });
      // What can happen NOW is filled in the deep colour; the rest stays an
      // outline and still answers a press — with the reason, which is the point.
      return e('button', { key: 'e' + k, type: 'button', onClick: press(k), 'data-mocky-visual-event': k, 'data-open': open ? 'true' : 'false', style: {
        font: 'inherit', fontSize: playBar.F, fontWeight: 600, lineHeight: 1, minHeight: playBar.button, padding: '0 ' + playBar.padX.toFixed(1) + 'px', margin: 0, whiteSpace: 'nowrap', cursor: 'pointer',
        borderRadius: corner(playBar.button / 2), border: '1px solid ' + (open ? deep : line), background: open ? deep : 'transparent', color: open ? onDeep : quiet,
      } }, ev.label);
    });
    // Starting over is offered once something has been pressed, and keeps its
    // place before that, so the row does not shift at the first press.
    buttons.push(e('button', { key: 'again', type: 'button', 'aria-label': machine.again || '\\u21ba', 'data-mocky-visual-again': '',
      onClick: function () { playAt[1](null); playSaid[1](null); },
      style: { font: 'inherit', fontSize: playBar.F, fontWeight: 500, lineHeight: 1, minHeight: playBar.button, minWidth: playBar.button, padding: machine.again ? '0 ' + (playBar.padX * 0.6).toFixed(1) + 'px' : 0, margin: 0, whiteSpace: 'nowrap', cursor: 'pointer', border: 'none', background: 'transparent', color: quiet, visibility: said ? 'visible' : 'hidden' },
    }, '\\u21ba' + (machine.again ? ' ' + machine.again : '')));
    var barEl = e('div', { key: 'play', 'data-mocky-visual-playbar': '', style: { position: 'absolute', left: 0, top: H + playBar.top, width: W, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: playBar.gap } },
      e('div', { key: 's', role: 'status', 'aria-live': 'polite', 'data-refused': said && said.refused ? 'true' : undefined, style: {
        minHeight: playBar.statusH, maxWidth: '94%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', textAlign: 'center', fontSize: playBar.F, lineHeight: 1.45,
        color: said ? (said.refused ? accent : ink) : quiet, fontStyle: said ? 'normal' : 'italic', fontWeight: said && said.refused ? 600 : 400,
      } }, said ? said.text : machine.hint),
      e('div', { key: 'b', style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: playBar.gap } }, buttons));
    children.push(tl ? withStyle(barEl, anim('mocky-vz-fade', MOCKY_VZ_NODE_MS, tl.footer)) : barEl);
  }

  /*
   * The DECOR (lib/visuals/decor.ts, G5): ornaments the model drew, cleaned by
   * the same allow-list the post-generation check runs, its colours snapped to
   * this visual's own, laid UNDER everything in a 0–100 box stretched to the
   * visual — and masked away around every box, every word, the header and the
   * footer, so it can never sit under a word whose contrast was measured.
   */
  var decorClean = p.decor ? mockyVisualDecorClean(p.decor, colors.concat([ink, ground])) : null;
  if (decorClean && decorClean.svg) {
    var dm = u * 0.45, maskId = id + '-decor-mask';
    // A hole under every box that holds words: a filled box hides the decor
    // anyway, so it gets no margin; words set on the ground (a plain card, a
    // label) get a margin of clear ground around them.
    var holes = [];
    lay.nodes.forEach(function (nd, k) {
      var t = nd.t || {};
      if (!(t.label || t.value || t.detail || t.note || t.num || t.list)) return;
      var bare = nd.kind === 'text' || nd.plain;
      var mm = bare ? dm : 0;
      holes.push(e('rect', { key: 'h' + k, x: nd.x - mm, y: nd.y - mm, width: nd.w + 2 * mm, height: nd.h + 2 * mm, rx: mm, fill: '#000000' }));
    });
    if (lay.header.h) holes.push(e('rect', { key: 'hh', x: -dm, y: -dm, width: W + 2 * dm, height: lay.header.h - u * 0.6 + dm, fill: '#000000' }));
    if (lay.footer) holes.push(e('rect', { key: 'hf', x: -dm, y: lay.footer.y - dm, width: W + 2 * dm, height: H - lay.footer.y + 2 * dm, fill: '#000000' }));
    lay.links.forEach(function (l, k) {
      if (!l.label || !l.points || l.points.length < 2) return;
      var mid = l.points[Math.floor(l.points.length / 2)], fs = Math.max(11, u * 1.05), lw = l.label.length * fs * 0.6 + fs;
      holes.push(e('rect', { key: 'hl' + k, x: mid[0] - lw / 2 - dm, y: mid[1] - fs - dm, width: lw + 2 * dm, height: fs * 2 + 2 * dm, fill: '#000000' }));
    });
    // Its ids live in the page's namespace: renamed per visual, like Handwriting's.
    var scoped = decorClean.svg.replace(/id="([A-Za-z][A-Za-z0-9_-]*)"/g, 'id="' + id + '-$1"').replace(/url\\(#([A-Za-z][A-Za-z0-9_-]*)\\)/g, 'url(#' + id + '-$1)');
    children.unshift(e('svg', { key: 'decor', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', 'data-mocky-visual-decor': '', style: { position: 'absolute', left: 0, top: 0, overflow: 'hidden', pointerEvents: 'none' } },
      e('defs', null, e('mask', { id: maskId, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H },
        [e('rect', { key: 'all', x: 0, y: 0, width: W, height: H, fill: '#ffffff' })].concat(holes))),
      e('g', { mask: 'url(#' + maskId + ')' },
        e('svg', { x: 0, y: 0, width: W, height: H, viewBox: '0 0 100 100', preserveAspectRatio: 'none', dangerouslySetInnerHTML: { __html: scoped } }))));
  }

  var label = lay.doc.title || lay.doc.subtitle || undefined;
  return e('div', {
    ref: ref, role: 'group', 'aria-label': label, 'data-mocky-visual': lay.family, 'data-mocky-visual-motion': timing ? motion : undefined, 'data-mocky-visual-play': machine ? playNow : undefined, className: p.className,
    style: Object.assign({ position: 'relative', width: p.width ? p.width : '100%', height: p.height ? p.height : '100%', minHeight: size[2] ? boxH : undefined, color: ink, overflow: 'visible' },
      // No sheet of its own: the page shows through (VISUAL_FRAMELESS).
      p.style || {}),
    'data-mocky-visual-look': 'atlas',
  }, children);
}
`
