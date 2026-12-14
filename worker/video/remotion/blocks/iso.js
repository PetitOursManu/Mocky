/**
 * The arithmetic of an `isoFigure`: a page's technical figure (`<IsoFigure>`,
 * src/lib/capabilities/snippets/Figure.ts) drawn by the worker, plus what a
 * film adds to it — its named parts coming apart and back, and a FINISH.
 *
 * ── Why a copy, and what holds it to the original ───────────────────────────
 *
 * The worker image carries `worker/video/` and nothing else, and the page's
 * figure is a STRING inside a TypeScript module, so neither can import the
 * other. The geometry is therefore copied — projection, bounds, the painter's
 * order, the fit, and the shapes of all four solids with their slopes and the
 * five things drawn on a face — and `iso.test.js` evaluates the page's own
 * source and asks both for the same answers on a corpus. A page and its film
 * then draw one object the same way: the film is the plate the page showed.
 *
 * The first version left the rod, the slope and the face details out "because
 * a film is seen for four seconds". Rendered, that was a pile of grey boxes —
 * the user's word was "moche" — and the four seconds were the wrong argument:
 * detail is what makes a drawing read as an OBJECT at a glance.
 *
 * ── The finish, which no model has to write ─────────────────────────────────
 *
 * `isoFrame` lays a finish over the copied drawing, computed from the solids
 * alone so it is there whatever model wrote them: a shadow under the object, a
 * contact shadow where one solid rests on another, a shade down every wall, a
 * catch-light along the front edges of every top, a sheen on a standing
 * cylinder, a seam and screws on a large bare face, a rim on a large cap, and,
 * in an exploded view, the dashed path each part travelled. A model that wrote
 * twelve plain boxes still gets a drawing that looks made; a model that wrote
 * eighty detailed solids gets the same finish on top of its detail.
 *
 * What is NOT copied, on purpose: the tones (mixed out of `composedPalette`'s
 * ground and display ink — see `isoTones`) and the control (nobody holds a
 * film: the moving part becomes the exploded view, driven by `life`).
 *
 * Pure: no React, no die, no clock. One document, one film.
 */

import { easeOutCubic } from '../composition.js'

/** cos 30° and sin 30°: x runs to the lower right, y to the lower left, z up. */
export const ISO_C = 0.8660254
export const ISO_S = 0.5

/**
 * Where an exploded view stops, as a share of the scene, and where it starts.
 * The object is SEEN whole before it comes apart — an exploded view of a thing
 * nobody saw assembled is a pile of parts — and held apart long enough to be
 * read before the scene ends.
 */
export const ISO_EXPLODE_FROM = 0.12
export const ISO_EXPLODE_TO = 0.62

/** How far apart the parts end, per rank, as a share of the object's own extent along that axis. */
export const ISO_STEP_SHARE = 0.26
/** …and never less than this share of the object's largest extent, or a flat lid would barely lift. */
export const ISO_STEP_FLOOR = 0.08

/**
 * Below this many pixels on its box's short side a `plate` draws no numbers
 * and no legend: they would be set under the caption floor, and a numbered
 * plate whose numbers cannot be read is a mark pretending. Said in the card as
 * "a plate wants the frame"; enforced here so a wrong anchor degrades (Q1).
 */
export const ISO_PLATE_MIN_PX = 360

/** The share of a plate's box its legend may take at the foot. */
export const ISO_LEGEND_CEILING = 0.3

/**
 * The finish's own numbers, as shares — of the object's largest extent for
 * sizes, of full strength for inks. One table, so a reader can see the whole
 * finish at once and a test can hold it.
 */
export const ISO_FINISH = {
  /** A face this large on both of its sides, and bare, gets a seam and four screws. */
  seamFace: 0.28,
  /** A box this thin and this wide is a plate: screws at the corners of its top. */
  plateThin: 0.05,
  plateWide: 0.3,
  /** A standing cylinder this wide gets a rim on its cap. */
  rimWidth: 0.14,
  /** Inks. */
  groundShadow: 0.34,
  contactShadow: 0.3,
  wallShade: 0.32,
  glint: 0.7,
  sheen: 0.32,
  guide: 0.55,
}

// ── what the document wrote, as the page's component reads it ────────────────

/**
 * The film's solids in the page's own shape, so the copied functions below
 * read them unchanged. A ball's and a cylinder's `w` is a DIAMETER and `cap` the
 * top diameter of a tapered one — whole units are the document's grammar, and
 * a radius of 2.5 is not a whole number. A detail's `rect` is in percent for
 * the same reason; the page's is 0 to 1.
 */
export function isoSolids(block) {
  const list = Array.isArray(block?.solids) ? block.solids : []
  const out = []
  const pt = (p) => [Number(p?.x) || 0, Number(p?.y) || 0, Number(p?.z) || 0]
  for (const s of list) {
    const at = pt(s)
    const part = typeof s.part === 'string' ? s.part : ''
    const tone = s.tone ?? 'body'
    if (s.k === 'box') {
      const size = [s.w, s.d ?? 1, s.h ?? 1]
      const slope = s.slope ? { to: s.slope.to, drop: Math.max(0, Math.min(size[2], s.slope.drop)) } : null
      const details = (Array.isArray(s.details) ? s.details : []).map((d) => ({
        face: d.face,
        kind: d.kind,
        rect: Array.isArray(d.rect) && d.rect[2] > d.rect[0] && d.rect[3] > d.rect[1] ? d.rect.map((v) => v / 100) : [0.14, 0.14, 0.86, 0.86],
        n: d.n ?? 4,
        m: d.m ?? 1,
        accent: d.accent === true,
      }))
      out.push({ k: 'box', at, size, slope, details, tone, part })
    } else if (s.k === 'cyl') {
      out.push({ k: 'cyl', at, r: s.w / 2, r2: s.cap !== undefined ? s.cap / 2 : s.w / 2, h: s.h ?? 1, axis: s.axis ?? 'z', mark: false, tone, part })
    } else if (s.k === 'ball') {
      out.push({ k: 'ball', at, r: s.w / 2, tone, part })
    } else if (s.k === 'rod') {
      const pts = [at, ...(Array.isArray(s.via) ? s.via.map(pt) : []), pt(s.to ?? s)]
      out.push({ k: 'rod', pts, w: s.w, tone, part })
    }
  }
  return out
}

// ── geometry: a copy of Figure.ts, held by iso.test.js ───────────────────────

/** The box a solid stands in, moved by o. */
export function isoBounds(s, o) {
  const ox = o ? o[0] : 0
  const oy = o ? o[1] : 0
  const oz = o ? o[2] : 0
  if (s.k === 'box') {
    return { x0: s.at[0] + ox, x1: s.at[0] + s.size[0] + ox, y0: s.at[1] + oy, y1: s.at[1] + s.size[1] + oy, z0: s.at[2] + oz, z1: s.at[2] + s.size[2] + oz }
  }
  if (s.k === 'cyl') {
    const R = Math.max(s.r, s.r2)
    if (s.axis === 'x') return { x0: s.at[0] + ox, x1: s.at[0] + s.h + ox, y0: s.at[1] - R + oy, y1: s.at[1] + R + oy, z0: s.at[2] - R + oz, z1: s.at[2] + R + oz }
    if (s.axis === 'y') return { x0: s.at[0] - R + ox, x1: s.at[0] + R + ox, y0: s.at[1] + oy, y1: s.at[1] + s.h + oy, z0: s.at[2] - R + oz, z1: s.at[2] + R + oz }
    return { x0: s.at[0] - R + ox, x1: s.at[0] + R + ox, y0: s.at[1] - R + oy, y1: s.at[1] + R + oy, z0: s.at[2] + oz, z1: s.at[2] + s.h + oz }
  }
  if (s.k === 'ball') return { x0: s.at[0] - s.r + ox, x1: s.at[0] + s.r + ox, y0: s.at[1] - s.r + oy, y1: s.at[1] + s.r + oy, z0: s.at[2] - s.r + oz, z1: s.at[2] + s.r + oz }
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity }
  const w = s.w / 2
  for (const p of s.pts) {
    b.x0 = Math.min(b.x0, p[0] - w + ox)
    b.x1 = Math.max(b.x1, p[0] + w + ox)
    b.y0 = Math.min(b.y0, p[1] - w + oy)
    b.y1 = Math.max(b.y1, p[1] + w + oy)
    b.z0 = Math.min(b.z0, p[2] - w + oz)
    b.z1 = Math.max(b.z1, p[2] + w + oz)
  }
  return b
}

/**
 * The order solids are painted in, far to near, as indices — a topological sort
 * of "this one is behind that one", asked only of pairs whose drawings touch.
 * The page's comment says why a sort by depth is wrong; this is that function.
 */
export function isoOrder(boxes) {
  const n = boxes.length
  const e = 1e-6
  const rect = []
  const key = []
  const after = []
  const need = []
  const done = []
  const out = []
  for (let i = 0; i < n; i++) {
    const b = boxes[i]
    rect.push([(b.x0 - b.y1) * ISO_C, (b.x1 - b.y0) * ISO_C, (b.x0 + b.y0) * ISO_S - b.z1, (b.x1 + b.y1) * ISO_S - b.z0])
    key.push(b.x0 + b.x1 + b.y0 + b.y1 + b.z0 + b.z1)
    after.push([])
    need.push(0)
    done.push(false)
  }
  const behind = (a, c) => a.x1 <= c.x0 + e || a.y1 <= c.y0 + e || a.z1 <= c.z0 + e
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const p = rect[i]
      const q = rect[j]
      if (p[1] <= q[0] + e || q[1] <= p[0] + e || p[3] <= q[2] + e || q[3] <= p[2] + e) continue
      const ab = behind(boxes[i], boxes[j])
      const ba = behind(boxes[j], boxes[i])
      if (ab && !ba) {
        after[i].push(j)
        need[j]++
      } else if (ba && !ab) {
        after[j].push(i)
        need[i]++
      }
    }
  }
  for (let step = 0; step < n; step++) {
    let pick = -1
    let free = false
    for (let i = 0; i < n; i++) {
      if (done[i]) continue
      const ok = need[i] === 0
      if (pick < 0 || (ok && !free) || (ok === free && key[i] < key[pick])) {
        pick = i
        free = ok
      }
    }
    done[pick] = true
    out.push(pick)
    for (const j of after[pick]) need[j]--
  }
  return out
}

/** The view that fits these boxes in a W × H plot: `at(x, y, z)` in pixels, `k` the pixels of one unit. */
export function isoView(boxes, W, H, pad, padTop) {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const b of boxes) {
    minX = Math.min(minX, (b.x0 - b.y1) * ISO_C)
    maxX = Math.max(maxX, (b.x1 - b.y0) * ISO_C)
    minY = Math.min(minY, (b.x0 + b.y0) * ISO_S - b.z1)
    maxY = Math.max(maxY, (b.x1 + b.y1) * ISO_S - b.z0)
  }
  if (!(maxX > minX) || !(maxY > minY)) {
    minX = -1
    maxX = 1
    minY = -1
    maxY = 1
  }
  const top = padTop === undefined ? pad : padTop
  const w = Math.max(1, W - 2 * pad)
  const h = Math.max(1, H - top - pad)
  const k = Math.max(0.2, Math.min(w / (maxX - minX), h / (maxY - minY), 96))
  const ox = pad + (w - (maxX - minX) * k) / 2 - minX * k
  const oy = top + (h - (maxY - minY) * k) / 2 - minY * k
  return { k, at: (x, y, z) => [ox + (x - y) * ISO_C * k, oy + ((x + y) * ISO_S - (z || 0)) * k] }
}

export function isoPath(pts, closed) {
  let d = ''
  for (let i = 0; i < pts.length; i++) d += (i ? 'L' : 'M') + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1)
  return d + (closed ? 'Z' : '')
}

/** A point of a face's quad at (u, v): u along its first edge, v up from it. */
export function isoOn(q, u, v) {
  const x0 = q[0][0] + (q[1][0] - q[0][0]) * u
  const y0 = q[0][1] + (q[1][1] - q[0][1]) * u
  const x1 = q[3][0] + (q[2][0] - q[3][0]) * u
  const y1 = q[3][1] + (q[2][1] - q[3][1]) * u
  return [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v]
}

/** The outline round a cloud of points, for a lying cylinder. */
export function isoHull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lo = []
  const up = []
  for (let i = 0; i < p.length; i++) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop()
    lo.push(p[i])
  }
  for (let i = p.length - 1; i >= 0; i--) {
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop()
    up.push(p[i])
  }
  lo.pop()
  up.pop()
  return lo.concat(up)
}

/** The page's `mockyIsoMix`, on the palette's hex values. */
function hexRgb(c) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c ?? '').trim())
  if (!m) return null
  const h = m[1].length === 3 ? m[1].replace(/./g, (x) => x + x) : m[1]
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}
function rgbHex(v) {
  const c = (i) => {
    const n = Math.max(0, Math.min(255, Math.round(v[i])))
    return (n < 16 ? '0' : '') + n.toString(16)
  }
  return `#${c(0)}${c(1)}${c(2)}`
}
export function isoMix(a, b, t) {
  const x = hexRgb(a) ?? [128, 128, 128]
  const y = hexRgb(b) ?? x
  return rgbHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t])
}
function lum(c) {
  const v = hexRgb(c) ?? [128, 128, 128]
  return (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255
}

/**
 * The four tones of each material, mixed between the GROUND and the INK the
 * palette measured — the page's proportions, so a dark film gets the dark
 * figure and a paper film gets ink lines on paper. The accent's lit top and
 * shaded side lean towards the lighter and the darker of those same two, never
 * towards a white or a black nobody stated.
 *
 * Every colour this answers lies on the segment from the ground to the ink, or
 * from the accent towards one of them: that is the claim `FIELD_PAINTS` makes
 * for this block (`type`), and the reason the claim is true. The finish's
 * shadow is the darker end and its catch-light the lighter one, for the same
 * reason.
 */
export function isoTones(ground, ink, accent) {
  const dark = lum(ground) < 0.42
  const t = dark
    ? { body: [0.3, 0.2, 0.12, 0.05], light: [0.5, 0.36, 0.24, 0.1], dark: [0.15, 0.09, 0.05, 0.02] }
    : { body: [0.03, 0.1, 0.2, 0.36], light: [0, 0.05, 0.11, 0.24], dark: [0.2, 0.3, 0.42, 0.58] }
  const lighter = lum(ground) > lum(ink) ? ground : ink
  const darker = lighter === ground ? ink : ground
  const pal = { dark, ground, ink, line: isoMix(ground, ink, dark ? 0.58 : 0.82), lighter, darker, tones: {} }
  for (const k of ['body', 'light', 'dark']) {
    const s = t[k]
    pal.tones[k] = { top: isoMix(ground, ink, s[0]), left: isoMix(ground, ink, s[1]), right: isoMix(ground, ink, s[2]), deep: isoMix(ground, ink, s[3]) }
  }
  pal.accent = accent
  pal.tones.accent = { top: isoMix(accent, lighter, 0.24), left: accent, right: isoMix(accent, darker, 0.2), deep: isoMix(accent, darker, 0.42) }
  for (const k of Object.keys(pal.tones)) pal.tones[k].glint = isoMix(pal.tones[k].top, lighter, 0.55)
  return pal
}

/** What is drawn on one face of a box: a plate, a grille, a field of dots, a slot, screws. The page's `mockyIsoDetail`. */
export function isoDetail(d, quad, tone, pal, lw) {
  const r = d.rect
  const out = []
  const fill = d.accent ? pal.accent : tone.deep
  if (d.kind === 'panel') {
    out.push({ d: isoPath([isoOn(quad, r[0], r[1]), isoOn(quad, r[2], r[1]), isoOn(quad, r[2], r[3]), isoOn(quad, r[0], r[3])], true), fill, stroke: pal.line, w: lw * 0.8 })
  } else if (d.kind === 'grille') {
    for (let i = 1; i <= d.n; i++) {
      const v = r[1] + ((r[3] - r[1]) * i) / (d.n + 1)
      out.push({ d: isoPath([isoOn(quad, r[0], v), isoOn(quad, r[2], v)], false), stroke: d.accent ? pal.accent : pal.line, w: lw })
    }
  } else if (d.kind === 'slot') {
    const mid = (r[1] + r[3]) / 2
    out.push({ d: isoPath([isoOn(quad, r[0], mid), isoOn(quad, r[2], mid)], false), stroke: fill, w: Math.max(lw * 2.4, 2), cap: 'round' })
  } else if (d.kind === 'screws') {
    const a0 = isoOn(quad, r[0], r[1])
    const a1 = isoOn(quad, r[2], r[3])
    const sr = Math.max(1.2, Math.min(4, Math.sqrt((a1[0] - a0[0]) ** 2 + (a1[1] - a0[1]) ** 2) * 0.022))
    for (const uv of [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]) out.push({ c: isoOn(quad, uv[0], uv[1]), r: sr, fill, stroke: pal.line, w: lw * 0.7 })
  } else {
    for (let i = 0; i < d.n; i++) {
      for (let j = 0; j < d.m; j++) {
        const c = isoOn(quad, r[0] + ((r[2] - r[0]) * (i + 0.5)) / d.n, r[1] + ((r[3] - r[1]) * (j + 0.5)) / d.m)
        const nx = isoOn(quad, r[0] + ((r[2] - r[0]) * (i + 1.5)) / d.n, r[1] + ((r[3] - r[1]) * (j + 0.5)) / d.m)
        const ny = isoOn(quad, r[0] + ((r[2] - r[0]) * (i + 0.5)) / d.n, r[1] + ((r[3] - r[1]) * (j + 1.5)) / d.m)
        const step = Math.min(Math.hypot(nx[0] - c[0], nx[1] - c[1]), Math.hypot(ny[0] - c[0], ny[1] - c[1]))
        out.push({ c, r: Math.max(1, step * 0.26), fill })
      }
    }
  }
  return out
}

/** The three visible quads of a box at an offset, as the page builds them — slope included. */
function boxQuads(s, o, P) {
  const x0 = s.at[0] + (o ? o[0] : 0)
  const y0 = s.at[1] + (o ? o[1] : 0)
  const z0 = s.at[2] + (o ? o[2] : 0)
  const x1 = x0 + s.size[0]
  const y1 = y0 + s.size[1]
  const z1 = z0 + s.size[2]
  let h00 = z1
  let h10 = z1
  let h11 = z1
  let h01 = z1
  let seen = true
  let lean = null
  if (s.slope) {
    const low = z1 - s.slope.drop
    if (s.slope.to === '+x') {
      h10 = low
      h11 = low
      lean = 'right'
    } else if (s.slope.to === '+y') {
      h11 = low
      h01 = low
      lean = 'left'
    } else if (s.slope.to === '-x') {
      h00 = low
      h01 = low
      seen = s.slope.drop < s.size[0]
    } else {
      h00 = low
      h10 = low
      seen = s.slope.drop < s.size[1]
    }
  }
  const quads = {}
  if (h11 > z0 + 1e-6 || h01 > z0 + 1e-6) quads.left = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, h11), P(x0, y1, h01)]
  if (h11 > z0 + 1e-6 || h10 > z0 + 1e-6) quads.right = [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, h10), P(x1, y1, h11)]
  if (seen) quads.top = [P(x0, y1, h01), P(x1, y1, h11), P(x1, y0, h10), P(x0, y0, h00)]
  return { quads, lean, flat: !s.slope, corners: { x0, x1, y0, y1, z0, z1 } }
}

/**
 * The shapes of one solid, in paint order: a path `{ d, fill, stroke, w }` or a
 * disc `{ c, r, fill, stroke, w }`. The page's `mockyIsoShapes`.
 */
export function isoShapes(s, o, view, pal) {
  const ox = o ? o[0] : 0
  const oy = o ? o[1] : 0
  const oz = o ? o[2] : 0
  const tone = pal.tones[s.tone] || pal.tones.body
  const P = view.at
  let out = []
  const lw = Math.max(0.75, Math.min(1.6, view.k * 0.045))
  if (s.k === 'box') {
    const { quads, lean } = boxQuads(s, o, P)
    const topFill = lean === 'right' ? isoMix(tone.top, tone.right, 0.5) : lean === 'left' ? isoMix(tone.top, tone.left, 0.5) : tone.top
    const fills = { left: tone.left, right: tone.right, top: topFill }
    for (const face of ['right', 'left', 'top']) {
      const q = quads[face]
      if (!q) continue
      out.push({ d: isoPath(q, true), fill: fills[face], stroke: pal.line, w: lw, face })
      for (const d of s.details) if (d.face === face) out = out.concat(isoDetail(d, q, tone, pal, lw))
    }
    return out
  }
  if (s.k === 'cyl') {
    const n = 28
    const cx = s.at[0] + ox
    const cy = s.at[1] + oy
    const cz = s.at[2] + oz
    if (s.axis === 'z') {
      const arc = (z, R, a0, a1, steps) => {
        const pts = []
        for (let q = 0; q <= steps; q++) {
          const t = a0 + ((a1 - a0) * q) / steps
          pts.push(P(cx + R * Math.cos(t), cy + R * Math.sin(t), z))
        }
        return pts
      }
      const L = Math.PI * 0.75
      const F = Math.PI * 0.25
      const Rr = -Math.PI * 0.25
      const zt = cz + s.h
      out.push({ d: isoPath(arc(cz, s.r, L, F, n / 4).concat(arc(zt, s.r2, F, L, n / 4)), true), fill: tone.left })
      out.push({ d: isoPath(arc(cz, s.r, F, Rr, n / 4).concat(arc(zt, s.r2, Rr, F, n / 4)), true), fill: tone.right })
      out.push({
        d: isoPath([P(cx + s.r2 * Math.cos(L), cy + s.r2 * Math.sin(L), zt)].concat(arc(cz, s.r, L, Rr, n / 2), [P(cx + s.r2 * Math.cos(Rr), cy + s.r2 * Math.sin(Rr), zt)]), false),
        stroke: pal.line,
        w: lw,
      })
      if (s.r2 > 0) out.push({ d: isoPath(arc(zt, s.r2, 0, Math.PI * 2, n), true), fill: tone.top, stroke: pal.line, w: lw, face: 'top' })
      return out
    }
    const ring = (along, R) => {
      const pts = []
      for (let q = 0; q < n; q++) {
        const t = (Math.PI * 2 * q) / n
        pts.push(s.axis === 'x' ? P(cx + along, cy + R * Math.cos(t), cz + R * Math.sin(t)) : P(cx + R * Math.cos(t), cy + along, cz + R * Math.sin(t)))
      }
      return pts
    }
    const far = ring(0, s.r)
    const near = ring(s.h, s.r2)
    out.push({ d: isoPath(isoHull(far.concat(near)), true), fill: isoMix(tone.top, s.axis === 'x' ? tone.left : tone.right, 0.5), stroke: pal.line, w: lw })
    if (s.r2 > 0) out.push({ d: isoPath(near, true), fill: s.axis === 'x' ? tone.right : tone.left, stroke: pal.line, w: lw })
    return out
  }
  if (s.k === 'ball') {
    const c = P(s.at[0] + ox, s.at[1] + oy, s.at[2] + oz)
    const R = s.r * view.k * 0.94
    out.push({ c, r: R, fill: tone.right, stroke: pal.line, w: lw })
    out.push({ c: [c[0] - R * 0.14, c[1] - R * 0.14], r: R * 0.8, fill: tone.left })
    out.push({ c: [c[0] - R * 0.3, c[1] - R * 0.3], r: R * 0.42, fill: tone.top })
    return out
  }
  const pts = s.pts.map((p) => P(p[0] + ox, p[1] + oy, p[2] + oz))
  const d = isoPath(pts, false)
  const wide = Math.max(1.5, s.w * view.k)
  out.push({ d, stroke: pal.line, w: wide + lw * 2, cap: 'round' })
  out.push({ d, stroke: tone.left, w: wide, cap: 'round' })
  return out
}

// ── the finish: what Mocky adds, whatever model wrote the solids ─────────────

/** The union of a set of bounds. */
function union(list) {
  const u = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity }
  for (const b of list) {
    u.x0 = Math.min(u.x0, b.x0)
    u.x1 = Math.max(u.x1, b.x1)
    u.y0 = Math.min(u.y0, b.y0)
    u.y1 = Math.max(u.y1, b.y1)
    u.z0 = Math.min(u.z0, b.z0)
    u.z1 = Math.max(u.z1, b.z1)
  }
  return u
}

/** The quad of a horizontal rectangle at height z, in screen points. */
function flatQuad(P, x0, x1, y0, y1, z) {
  return [P(x0, y1, z), P(x1, y1, z), P(x1, y0, z), P(x0, y0, z)]
}

/**
 * Which solid each one RESTS on at rest: the highest solid whose top is its
 * bottom and whose footprint it overlaps. Index or -1. The contact shadow is
 * drawn on that carrier's top, under the resting solid's footprint.
 */
export function isoCarriers(solids) {
  const rest = solids.map((s) => isoBounds(s))
  const e = 0.01
  return rest.map((b, i) => {
    let best = -1
    rest.forEach((c, j) => {
      if (j === i || Math.abs(c.z1 - b.z0) > e) return
      if (b.x1 <= c.x0 || c.x1 <= b.x0 || b.y1 <= c.y0 || c.y1 <= b.y0) return
      if (solids[j].k !== 'box' || solids[j].slope) return
      if (best < 0 || c.z1 > rest[best].z1) best = j
    })
    return best
  })
}

/**
 * The finish of one solid, as two lists: what is painted UNDER its own shapes
 * (the contact shadow it casts on what carries it) and what is painted OVER
 * them (the shade down its walls, the catch-light, a seam, screws, a rim).
 * Pure; every number is in `ISO_FINISH` or a share of the drawing's own scale.
 */
export function isoFinish(s, o, view, pal, { extent, carrier, lift = 0 }) {
  const tone = pal.tones[s.tone] || pal.tones.body
  const P = view.at
  const lw = Math.max(0.75, Math.min(1.6, view.k * 0.045))
  const under = []
  const over = []
  const b = isoBounds(s, o)

  // The contact shadow, on the top of what carries it — fading as the solid lifts off.
  if (carrier) {
    const fade = Math.max(0, 1 - lift / Math.max(1, (b.z1 - b.z0) * 1.5))
    if (fade > 0) {
      const m = Math.min(b.x1 - b.x0, b.y1 - b.y0) * 0.12
      const x0 = Math.max(carrier.x0, b.x0 - m * 0.3)
      const x1 = Math.min(carrier.x1, b.x1 + m * 1.4)
      const y0 = Math.max(carrier.y0, b.y0 - m * 1.4)
      const y1 = Math.min(carrier.y1, b.y1 + m * 0.3)
      if (x1 > x0 && y1 > y0) under.push({ d: isoPath(flatQuad(P, x0, x1, y0, y1, carrier.z1), true), fill: pal.darker, opacity: ISO_FINISH.contactShadow * fade, blur: true })
    }
  }

  if (s.k === 'box') {
    const { quads, flat, corners } = boxQuads(s, o, P)
    // A shade down each wall, light at the top to the shadow at the foot: the
    // wall reads as standing, not as a flat parallelogram.
    for (const face of ['left', 'right']) if (quads[face]) over.push({ d: isoPath(quads[face], true), shade: true, opacity: ISO_FINISH.wallShade })
    // The catch-light: the two front edges of a flat top, and the near corner.
    if (flat && quads.top) {
      const { x0, x1, y0, y1, z0, z1 } = corners
      over.push({ d: isoPath([P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], false), stroke: tone.glint, w: lw * 1.15, opacity: ISO_FINISH.glint, cap: 'round' })
      over.push({ d: isoPath([P(x1, y1, z1), P(x1, y1, z0)], false), stroke: tone.glint, w: lw * 0.8, opacity: ISO_FINISH.glint * 0.45, cap: 'round' })
    }
    // Detail on a large BARE face: a seam inset from its edges, screws at its corners.
    if (!s.details.length) {
      const [w, d, h] = s.size
      const seam = (q) => {
        over.push({ d: isoPath([isoOn(q, 0.07, 0.09), isoOn(q, 0.93, 0.09), isoOn(q, 0.93, 0.91), isoOn(q, 0.07, 0.91)], true), stroke: pal.line, w: lw * 0.7, opacity: 0.8 })
        over.push(...isoDetail({ kind: 'screws', rect: [0.035, 0.045, 0.965, 0.955], n: 4, m: 1 }, q, tone, pal, lw))
      }
      if (quads.right && w >= extent * ISO_FINISH.seamFace && h >= extent * ISO_FINISH.seamFace) seam(quads.right)
      if (quads.left && d >= extent * ISO_FINISH.seamFace && h >= extent * ISO_FINISH.seamFace) seam(quads.left)
      if (quads.top && flat && h <= extent * ISO_FINISH.plateThin && w >= extent * ISO_FINISH.plateWide && d >= extent * ISO_FINISH.plateWide) {
        over.push(...isoDetail({ kind: 'screws', rect: [0.04, 0.04, 0.96, 0.96], n: 4, m: 1 }, quads.top, tone, pal, lw))
      }
    }
    return { under, over }
  }

  if (s.k === 'cyl' && s.axis === 'z') {
    const cx = s.at[0] + (o ? o[0] : 0)
    const cy = s.at[1] + (o ? o[1] : 0)
    const cz = s.at[2] + (o ? o[2] : 0)
    const zt = cz + s.h
    const arc = (z, R, a0, a1, steps = 8) => {
      const pts = []
      for (let q = 0; q <= steps; q++) {
        const t = a0 + ((a1 - a0) * q) / steps
        pts.push(P(cx + R * Math.cos(t), cy + R * Math.sin(t), z))
      }
      return pts
    }
    // A vertical sheen on the wall, left of the front: the turned look of metal.
    const a0 = Math.PI * 0.36
    const a1 = Math.PI * 0.52
    over.push({ d: isoPath(arc(cz, s.r, a0, a1).concat(arc(zt, s.r2, a1, a0)), true), fill: tone.glint, opacity: ISO_FINISH.sheen })
    // The front half of the cap's edge catches the light.
    if (s.r2 > 0) over.push({ d: isoPath(arc(zt, s.r2, -Math.PI * 0.25, Math.PI * 0.75, 16), false), stroke: tone.glint, w: lw * 1.1, opacity: ISO_FINISH.glint })
    // A large cap gets a rim inset from its edge.
    if (s.r2 * 2 >= extent * ISO_FINISH.rimWidth) over.push({ d: isoPath(arc(zt, s.r2 * 0.8, 0, Math.PI * 2, 28), true), stroke: pal.line, w: lw * 0.7, opacity: 0.75 })
    return { under, over }
  }
  return { under, over }
}

// ── the exploded view: what a film adds ──────────────────────────────────────

const AXIS = { '+x': [0, 1], '-x': [0, -1], '+y': [1, 1], '-y': [1, -1], '+z': [2, 1], '-z': [2, -1] }
const lo = (b, axis) => [b.x0, b.y0, b.z0][axis]
const hi = (b, axis) => [b.x1, b.y1, b.z1][axis]

/**
 * Where each named part stands when the view is fully exploded, as a grid
 * offset per part id. Pure.
 *
 * Parts leaving the same way are RANKED along that way, the outermost first,
 * and each travels one step further than the part it was resting on — so a
 * stack of lid, tray and filter opens like a stack and never passes through
 * itself. A solid naming no part, or a part nobody listed, is the body: it
 * stays where it is, which is what makes the motion read as parts leaving a
 * thing rather than a thing scattering.
 */
export function isoExplosion(solids, parts) {
  const listed = new Map((Array.isArray(parts) ? parts : []).map((p) => [p.id, p]))
  const byPart = new Map()
  for (const s of solids) {
    if (!s.part || !listed.has(s.part)) continue
    if (!byPart.has(s.part)) byPart.set(s.part, [])
    byPart.get(s.part).push(isoBounds(s))
  }
  const whole = union(solids.map((s) => isoBounds(s)))
  const largest = Math.max(whole.x1 - whole.x0, whole.y1 - whole.y0, whole.z1 - whole.z0)
  const offsets = {}
  const groups = new Map()
  for (const [id, list] of byPart) {
    const away = listed.get(id).away ?? '+z'
    const [axis, sense] = AXIS[away] ?? AXIS['+z']
    const b = union(list)
    const key = `${axis}${sense}`
    if (!groups.has(key)) groups.set(key, { axis, sense, members: [] })
    groups.get(key).members.push({ id, at: sense > 0 ? hi(b, axis) : -lo(b, axis) })
  }
  for (const { axis, sense, members } of groups.values()) {
    const extent = hi(whole, axis) - lo(whole, axis)
    const step = Math.max(largest * ISO_STEP_FLOOR, extent * ISO_STEP_SHARE)
    // The outermost travels farthest: rank 0 is the part nearest the side it leaves by.
    members.sort((a, b) => b.at - a.at || (a.id < b.id ? -1 : 1))
    members.forEach((m, rank) => {
      const o = [0, 0, 0]
      o[axis] = sense * step * (members.length - rank)
      offsets[m.id] = o
    })
  }
  return offsets
}

/**
 * How far apart the parts are on this frame, 0 assembled to 1 exploded.
 *
 * Driven by `life`, the scene's own clock, and eased by the house curve — a
 * part that leaves linearly reads as a part being dragged. `breathe` opens and
 * closes once, so a film that loops (or a scroll that scrubs back) meets the
 * object whole at both ends. `open` and `closed` hold still, which is what a
 * figure CARRIED into the next scene wants: it arrives the way it left and the
 * movement of that scene is its journey, not its parts.
 */
export function isoSpread(motion, life) {
  const t = Math.min(1, Math.max(0, Number(life) || 0))
  const span = (from, to) => easeOutCubic((t - from) / (to - from))
  if (motion === 'open') return 1
  if (motion === 'closed') return 0
  if (motion === 'assemble') return 1 - span(ISO_EXPLODE_FROM, ISO_EXPLODE_TO)
  if (motion === 'breathe') return t < 0.5 ? span(0.1, 0.42) : 1 - span(0.58, 0.9)
  return span(ISO_EXPLODE_FROM, ISO_EXPLODE_TO)
}

/** The number each listed part carries on a plate, by its order in `parts`. */
export function isoNumbers(parts) {
  const out = {}
  ;(Array.isArray(parts) ? parts : []).forEach((p, i) => {
    out[p.id] = i + 1
  })
  return out
}

/**
 * Everything the component draws on one frame, laid out in a W × H box. Pure.
 *
 * The view is fitted ONCE on the union of the assembled and the fully exploded
 * object, so the drawing never rescales as the parts travel — a figure that
 * zoomed out while it opened would read as the camera moving, not the parts.
 *
 * Paint order: the shadow under the object, the dashed paths the parts
 * travelled, then each solid far to near — the contact shadow it casts, its
 * own shapes, the finish over them.
 */
export function isoFrame(block, pal, W, H, spread, { legend = 0, pad = 0, padTop } = {}) {
  const solids = isoSolids(block)
  const explosion = isoExplosion(solids, block?.parts)
  const offsetOf = (s, t) => {
    const o = s.part && explosion[s.part]
    return o ? [o[0] * t, o[1] * t, o[2] * t] : null
  }
  const both = []
  for (const s of solids) {
    both.push(isoBounds(s))
    if (s.part && explosion[s.part]) both.push(isoBounds(s, offsetOf(s, 1)))
  }
  const view = isoView(both, W, Math.max(1, H - legend), pad, padTop)
  const P = view.at
  const rest = solids.map((s) => isoBounds(s))
  const whole = union(rest)
  const extent = Math.max(whole.x1 - whole.x0, whole.y1 - whole.y0, whole.z1 - whole.z0)
  const boxes = solids.map((s) => isoBounds(s, offsetOf(s, spread)))
  const order = isoOrder(boxes)
  const carriers = isoCarriers(solids)
  const lw = Math.max(0.75, Math.min(1.6, view.k * 0.045))
  const shapes = []

  // The object's shadow on the floor it stands on: the footprint of what
  // touches the lowest plane, spread a little and pushed away from the light.
  const feet = rest.filter((b) => b.z0 <= whole.z0 + 0.01)
  if (feet.length) {
    const f = union(feet)
    const m = extent * 0.06
    shapes.push({ d: isoPath(flatQuad(P, f.x0 - m * 0.2, f.x1 + m * 1.6, f.y0 - m * 1.2, f.y1 + m * 0.6, whole.z0), true), fill: pal.darker, opacity: ISO_FINISH.groundShadow, blur: true })
  }

  // The paths the parts travelled: a dashed line from where each part sat to
  // where it is, the convention that makes an exploded view readable as one.
  if (spread > 0.02) {
    const seen = new Set()
    for (const s of solids) {
      if (!s.part || !explosion[s.part] || seen.has(s.part)) continue
      seen.add(s.part)
      const home = union(solids.filter((t) => t.part === s.part).map((t) => isoBounds(t)))
      const o = offsetOf(s, spread)
      const c = [(home.x0 + home.x1) / 2, (home.y0 + home.y1) / 2, (home.z0 + home.z1) / 2]
      shapes.push({ d: isoPath([P(c[0], c[1], c[2]), P(c[0] + o[0], c[1] + o[1], c[2] + o[2])], false), stroke: pal.line, w: lw, dash: [lw * 4, lw * 3], opacity: ISO_FINISH.guide * Math.min(1, spread * 3) })
    }
  }

  for (const i of order) {
    const s = solids[i]
    const o = offsetOf(s, spread)
    const carrierIndex = carriers[i]
    let carrier = null
    let lift = 0
    if (carrierIndex >= 0) {
      carrier = boxes[carrierIndex]
      lift = Math.max(0, boxes[i].z0 - carrier.z1) + Math.hypot(boxes[i].x0 - rest[i].x0 - (carrier.x0 - rest[carrierIndex].x0), boxes[i].y0 - rest[i].y0 - (carrier.y0 - rest[carrierIndex].y0))
    }
    const finish = isoFinish(s, o, view, pal, { extent, carrier, lift })
    for (const shape of finish.under) shapes.push(shape)
    for (const shape of isoShapes(s, o, view, pal)) shapes.push(shape)
    for (const shape of finish.over) shapes.push(shape)
  }

  // Where a part's leader lands, and on which side its number stands. A part
  // left of the object's middle is called from the left, its leader landing on
  // its left-most edge (x0, y1, half way up); a part on the right from the
  // right, on (x1, y0). The first render called everything from the left, and
  // the crank — on the right — drew its leader straight across the body.
  const byPart = {}
  boxes.forEach((b, i) => {
    const id = solids[i].part
    if (id) (byPart[id] ??= []).push(b)
  })
  const now = union(boxes)
  const middle = P((now.x0 + now.x1) / 2, (now.y0 + now.y1) / 2, 0)[0]
  const tips = {}
  const sides = {}
  for (const [id, list] of Object.entries(byPart)) {
    const u = union(list)
    const z = (u.z0 + u.z1) / 2
    const centre = P((u.x0 + u.x1) / 2, (u.y0 + u.y1) / 2, z)[0]
    sides[id] = centre > middle ? 'right' : 'left'
    tips[id] = sides[id] === 'right' ? P(u.x1, u.y0, z) : P(u.x0, u.y1, z)
  }
  return { view, shapes, tips, sides }
}

/**
 * Where each number of a plate stands: a column beside the drawing, in the
 * order the parts stand on screen, never closer than `gap` to the next and
 * never outside `0…height`. Pure. A number keeps its part's height when it can,
 * so the leader is level — the reading a plate's callouts are drawn for.
 */
export function isoCallouts(parts, tips, numbers, gap, height, sides = null, side = null) {
  const list = (Array.isArray(parts) ? parts : [])
    .filter((p) => tips[p.id] && (!side || !sides || sides[p.id] === side))
    .map((p) => ({ id: p.id, n: numbers[p.id], tip: tips[p.id], y: tips[p.id][1] }))
    .sort((a, b) => a.y - b.y || a.n - b.n)
  const top = gap / 2
  const bottom = Math.max(top, height - gap / 2)
  for (let i = 0; i < list.length; i++) list[i].y = Math.max(list[i].y, i ? list[i - 1].y + gap : top)
  // Pushed past the bottom: walk back up, so the column fits rather than spills.
  for (let i = list.length - 1; i >= 0; i--) list[i].y = Math.min(list[i].y, i < list.length - 1 ? list[i + 1].y - gap : bottom)
  return list
}
