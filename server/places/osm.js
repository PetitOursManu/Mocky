/**
 * A neighbourhood read off OpenStreetMap, made into the compact SCENE that
 * `<PlaceScene>` draws (src/lib/capabilities/snippets/Place.ts).
 *
 * Pure: no network, no clock. `overpassQuery` writes the question, `buildScene`
 * reads the answer. Everything measurable in a scene comes from the map; the
 * one thing that is guessed — the height of a building the map gives none for
 * — is marked (`g: 1`), because a plan that shows relief shows that guess as a
 * fact and the page has to be able to say which ones they are.
 *
 * WHY A SCENE AND NOT THE MAP'S OWN ANSWER
 *
 * The answer for 300 m of a town centre is about a megabyte of tags and of
 * coordinates to seven decimals. The frame that draws it cannot fetch (its CSP
 * says `connect-src 'none'`): the data reaches it as a script from Mocky's
 * origin, once per page, so its size is the page's weight. A scene keeps what
 * is drawn — outlines in decimetres from the plot's centre, a height, a kind, a
 * name where the map has one — and comes out thirty to fifty times smaller.
 *
 * Coordinates: metres from the centre, x EAST and y NORTH, stored as integers
 * of decimetres in flat arrays (`[x0, y0, x1, y1, …]`). The plot is the square
 * of side `size` around the centre; what crosses its edge is cut there, except
 * a building, which is kept whole when its centre is inside and left out when
 * it is not — half a house is the first thing a reader of a diorama sees.
 */
import { createHash } from 'node:crypto'

const EARTH = 6371008.8

/** The plot's side, in metres: under the minimum there is no street to show, over the maximum the page weighs too much. */
export const PLACE_SIZES = { min: 150, max: 600, default: 300 }

/** What one scene may hold; past it the smallest go first. */
export const PLACE_LIMITS = { buildings: 700, roads: 400, areas: 160, trees: 500 }

/** The credit every scene carries and `<PlaceScene>` always shows (ODbL, section 4.3). */
export const OSM_CREDIT = '© OpenStreetMap contributors'

export function clampSize(v) {
  const n = Number(v)
  if (!Number.isFinite(n)) return PLACE_SIZES.default
  return Math.round(Math.max(PLACE_SIZES.min, Math.min(PLACE_SIZES.max, n)))
}

export function validCentre(lat, lon) {
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 85 && Math.abs(lon) <= 180
}

/**
 * The Overpass question for a plot. One round trip: `out geom` returns every
 * way with its own coordinates, so no second query fetches the nodes. The
 * radius is three quarters of the side — the corners of the square are 0.71 of
 * it away from the centre.
 */
export function overpassQuery(lat, lon, size) {
  const around = `(around:${Math.ceil(clampSize(size) * 0.75)},${lat.toFixed(6)},${lon.toFixed(6)})`
  const sets = [
    'way["building"]',
    'relation["building"]["type"="multipolygon"]',
    'way["highway"]',
    'way["railway"~"^(rail|tram|light_rail|narrow_gauge)$"]',
    'way["natural"~"^(water|wood|scrub|grassland|beach|sand)$"]',
    'relation["natural"="water"]',
    'way["waterway"~"^(river|canal|stream)$"]',
    'way["leisure"~"^(park|garden|pitch|playground|common)$"]',
    'way["landuse"~"^(grass|forest|meadow|cemetery|recreation_ground|village_green|orchard|vineyard|allotments)$"]',
    'node["natural"="tree"]',
  ]
  return `[out:json][timeout:25];(${sets.map((s) => s + around + ';').join('')});out body geom qt;`
}

/** Degrees to local metres round a centre. Flat-earth, which 600 m forgives to a centimetre. */
export function projector(lat0, lon0) {
  const k = (Math.PI / 180) * EARTH
  const c = Math.cos((lat0 * Math.PI) / 180)
  return (lat, lon) => [(lon - lon0) * c * k, (lat - lat0) * k]
}

const area2 = (ring) => {
  let a = 0
  for (let i = 0, n = ring.length; i < n; i++) {
    const p = ring[i], q = ring[(i + 1) % n]
    a += p[0] * q[1] - q[0] * p[1]
  }
  return a
}
export const ringArea = (ring) => Math.abs(area2(ring)) / 2

export function ringCentre(ring) {
  const a = area2(ring)
  if (Math.abs(a) < 1e-9) {
    let x = 0, y = 0
    for (const p of ring) { x += p[0]; y += p[1] }
    return [x / ring.length, y / ring.length]
  }
  let cx = 0, cy = 0
  for (let i = 0, n = ring.length; i < n; i++) {
    const p = ring[i], q = ring[(i + 1) % n]
    const f = p[0] * q[1] - q[0] * p[1]
    cx += (p[0] + q[0]) * f
    cy += (p[1] + q[1]) * f
  }
  return [cx / (3 * a), cy / (3 * a)]
}

/** Douglas–Peucker on an open line; the ends stay. */
export function simplifyLine(points, tolerance) {
  if (points.length <= 2) return points.slice()
  const keep = new Uint8Array(points.length)
  keep[0] = keep[points.length - 1] = 1
  const stack = [[0, points.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    const [ax, ay] = points[a], [bx, by] = points[b]
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1
    let far = -1, most = tolerance
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((points[i][0] - ax) * dy - (points[i][1] - ay) * dx) / len
      if (d > most) { most = d; far = i }
    }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]) }
  }
  return points.filter((_, i) => keep[i])
}

/** A closed outline simplified without opening it: cut at its two farthest points, each half on its own. */
export function simplifyRing(ring, tolerance) {
  if (ring.length <= 4) return ring.slice()
  let far = 0, most = -1
  for (let i = 1; i < ring.length; i++) {
    const d = Math.hypot(ring[i][0] - ring[0][0], ring[i][1] - ring[0][1])
    if (d > most) { most = d; far = i }
  }
  const a = simplifyLine(ring.slice(0, far + 1), tolerance)
  const b = simplifyLine([...ring.slice(far), ring[0]], tolerance)
  const out = [...a.slice(0, -1), ...b.slice(0, -1)]
  return out.length >= 3 ? out : ring.slice()
}

/** A polygon cut to the square of half-side `h` (Sutherland–Hodgman); [] when nothing is left. */
export function clipRing(ring, h) {
  const edges = [
    [(p) => p[0] >= -h, (p, q) => [-h, p[1] + ((q[1] - p[1]) * (-h - p[0])) / (q[0] - p[0])]],
    [(p) => p[0] <= h, (p, q) => [h, p[1] + ((q[1] - p[1]) * (h - p[0])) / (q[0] - p[0])]],
    [(p) => p[1] >= -h, (p, q) => [p[0] + ((q[0] - p[0]) * (-h - p[1])) / (q[1] - p[1]), -h]],
    [(p) => p[1] <= h, (p, q) => [p[0] + ((q[0] - p[0]) * (h - p[1])) / (q[1] - p[1]), h]],
  ]
  let out = ring
  for (const [inside, cut] of edges) {
    const src = out
    out = []
    for (let i = 0; i < src.length; i++) {
      const p = src[i], q = src[(i + 1) % src.length]
      const pi = inside(p), qi = inside(q)
      if (pi) out.push(p)
      if (pi !== qi) out.push(cut(p, q))
    }
    if (out.length < 3) return []
  }
  return out
}

/** A line cut to the square: the pieces that are inside, each with at least two points. */
export function clipLine(points, h) {
  const pieces = []
  let run = []
  const flush = () => { if (run.length >= 2) pieces.push(run); run = [] }
  for (let i = 0; i + 1 < points.length; i++) {
    const [x0, y0] = points[i], [x1, y1] = points[i + 1]
    const dx = x1 - x0, dy = y1 - y0
    let t0 = 0, t1 = 1, out = false
    for (const [p, q] of [[-dx, x0 + h], [dx, h - x0], [-dy, y0 + h], [dy, h - y0]]) {
      if (p === 0) { if (q < 0) { out = true; break } continue }
      const r = q / p
      if (p < 0) { if (r > t1) { out = true; break } if (r > t0) t0 = r }
      else { if (r < t0) { out = true; break } if (r < t1) t1 = r }
    }
    if (out) { flush(); continue }
    const a = [x0 + t0 * dx, y0 + t0 * dy], b = [x0 + t1 * dx, y0 + t1 * dy]
    if (t0 > 0) flush()
    if (!run.length) run.push(a)
    run.push(b)
    if (t1 < 1) flush()
  }
  flush()
  return pieces
}

const flat = (points) => {
  const out = []
  for (const p of points) out.push(Math.round(p[0] * 10), Math.round(p[1] * 10))
  return out
}
const round1 = (v) => Math.round(v * 10) / 10
const label = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 48) : '')

const HOUSES = new Set(['house', 'detached', 'semidetached_house', 'terrace', 'bungalow', 'farm', 'cabin', 'residential', 'hut'])
const WORSHIP = new Set(['church', 'chapel', 'cathedral', 'mosque', 'temple', 'synagogue', 'shrine', 'monastery'])
const SHEDS = new Set(['garage', 'garages', 'shed', 'roof', 'greenhouse', 'carport', 'kiosk', 'service', 'barn', 'stable'])
/** What a building is drawn as: its roof and its windows follow it. */
export function buildingKind(tags) {
  const b = String(tags?.building || '')
  if (WORSHIP.has(b) || tags?.amenity === 'place_of_worship') return 'worship'
  if (HOUSES.has(b)) return 'house'
  if (SHEDS.has(b)) return 'shed'
  return 'block'
}
const GUESSED = { house: 6.5, shed: 3, worship: 14, block: 9 }
/** The height in metres, and whether the map gave it (a `height`, or a count of storeys) or it is the usual one for its kind. */
export function buildingHeight(tags, kind) {
  const h = parseFloat(String(tags?.height ?? '').replace(',', '.'))
  if (h > 1 && h < 450) return { h: round1(h), guessed: false }
  const levels = parseFloat(tags?.['building:levels'])
  if (levels > 0 && levels < 130) return { h: round1(levels * 3 + (kind === 'house' ? 2.2 : 1.2)), guessed: false }
  return { h: GUESSED[kind], guessed: true }
}

const ROADS = {
  motorway: ['main', 12], trunk: ['main', 11], primary: ['main', 10], secondary: ['main', 8.5], tertiary: ['main', 7.5],
  motorway_link: ['main', 7], trunk_link: ['main', 7], primary_link: ['main', 6.5], secondary_link: ['main', 6], tertiary_link: ['main', 6],
  residential: ['street', 6], unclassified: ['street', 6], living_street: ['street', 5.5], road: ['street', 6],
  service: ['street', 3.6], pedestrian: ['walk', 6],
  footway: ['path', 1.8], path: ['path', 1.6], steps: ['path', 1.8], cycleway: ['path', 2], track: ['path', 2.6], bridleway: ['path', 1.8],
}
const STREAMS = { river: 14, canal: 9, stream: 3 }
const GREENS = {
  park: 'park', garden: 'park', common: 'park', village_green: 'park', recreation_ground: 'park', cemetery: 'park', playground: 'park',
  wood: 'wood', forest: 'wood', scrub: 'wood', orchard: 'wood', vineyard: 'wood', allotments: 'park',
  grass: 'grass', meadow: 'grass', grassland: 'grass', pitch: 'pitch', beach: 'sand', sand: 'sand',
}

/** The outer rings an element draws: a closed way is one, a multipolygon one per `outer` member. */
function ringsOf(el, project) {
  const ring = (geometry) => {
    const pts = (geometry || []).filter((g) => g && Number.isFinite(g.lat) && Number.isFinite(g.lon)).map((g) => project(g.lat, g.lon))
    if (pts.length > 3 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.05) pts.pop()
    return pts.length >= 3 ? pts : null
  }
  if (el.type === 'way') { const r = ring(el.geometry); return r ? [r] : [] }
  if (el.type !== 'relation') return []
  return (el.members || []).filter((m) => m && m.type === 'way' && m.role !== 'inner').map((m) => ring(m.geometry)).filter(Boolean)
}

/**
 * The scene of a plot, from Overpass's answer. `name` is the place as the
 * geocoder called it, kept short. Deterministic: the same answer gives the
 * same scene byte for byte, which is what makes its hash an address.
 */
export function buildScene(osm, { lat, lon, size, name = '' }) {
  const side = clampSize(size)
  const half = side / 2
  const project = projector(lat, lon)
  const buildings = [], roads = [], water = [], green = [], trees = []
  const inPlot = (p) => Math.abs(p[0]) <= half && Math.abs(p[1]) <= half
  for (const el of Array.isArray(osm?.elements) ? osm.elements : []) {
    if (!el || typeof el !== 'object') continue
    const tags = el.tags || {}
    if (el.type === 'node') {
      if (tags.natural !== 'tree' || !Number.isFinite(el.lat) || !Number.isFinite(el.lon)) continue
      const p = project(el.lat, el.lon)
      // A tree keeps a margin: its crown is drawn round the point.
      if (Math.abs(p[0]) <= half - 2 && Math.abs(p[1]) <= half - 2) trees.push(p)
      continue
    }
    if (tags.building && tags.building !== 'no') {
      for (const raw of ringsOf(el, project)) {
        const ring = simplifyRing(raw, 0.35)
        const area = ringArea(ring)
        if (area < 9 || !inPlot(ringCentre(ring))) continue
        const kind = buildingKind(tags)
        const height = buildingHeight(tags, kind)
        const b = { p: flat(ring), h: height.h, k: kind, area }
        if (height.guessed) b.g = 1
        const n = label(tags.name)
        if (n) b.n = n
        buildings.push(b)
      }
      continue
    }
    if (el.type === 'way' && (tags.highway || tags.railway || STREAMS[tags.waterway])) {
      const spec = tags.railway ? ['rail', 3] : STREAMS[tags.waterway] ? ['stream', STREAMS[tags.waterway]] : ROADS[tags.highway]
      if (!spec || tags.area === 'yes' || tags.tunnel === 'yes') continue
      const line = (el.geometry || []).filter((g) => g && Number.isFinite(g.lat) && Number.isFinite(g.lon)).map((g) => project(g.lat, g.lon))
      for (const piece of clipLine(simplifyLine(line, 0.4), half)) {
        let length = 0
        for (let i = 1; i < piece.length; i++) length += Math.hypot(piece[i][0] - piece[i - 1][0], piece[i][1] - piece[i - 1][1])
        if (length < 3) continue
        const w = parseFloat(tags.width)
        const r = { p: flat(piece), k: spec[0], w: round1(w > 1 && w < 40 && spec[0] !== 'path' ? w : spec[1]), length }
        const n = spec[0] === 'path' || spec[0] === 'rail' ? '' : label(tags.name)
        if (n) r.n = n
        roads.push(r)
      }
      continue
    }
    const isWater = tags.natural === 'water'
    const kind = isWater ? 'water' : GREENS[tags.leisure] || GREENS[tags.landuse] || GREENS[tags.natural]
    if (!kind) continue
    for (const raw of ringsOf(el, project)) {
      const ring = clipRing(simplifyRing(raw, 0.6), half)
      const area = ring.length >= 3 ? ringArea(ring) : 0
      if (area < 12) continue
      if (isWater) water.push({ p: flat(ring), area })
      else green.push({ p: flat(ring), k: kind, area })
    }
  }
  // Past a limit the smallest go first; the order left is the map's own, large
  // to small, so a scene cut short keeps what a reader would name.
  const top = (list, n, key) => list.sort((a, b) => b[key] - a[key]).slice(0, n).map(({ area, length, ...rest }) => rest)
  const areas = [...water.map((w) => ({ ...w, k: 'water' })), ...green].sort((a, b) => b.area - a.area).slice(0, PLACE_LIMITS.areas)
  return {
    v: 1,
    name: label(name),
    lat: Math.round(lat * 1e5) / 1e5,
    lon: Math.round(lon * 1e5) / 1e5,
    size: side,
    buildings: top(buildings, PLACE_LIMITS.buildings, 'area'),
    roads: top(roads, PLACE_LIMITS.roads, 'length'),
    water: areas.filter((a) => a.k === 'water').map((a) => ({ p: a.p })),
    green: areas.filter((a) => a.k !== 'water').map((a) => ({ p: a.p, k: a.k })),
    trees: flat(trees.slice(0, PLACE_LIMITS.trees)),
    credit: OSM_CREDIT,
  }
}

/**
 * A scene's address: its SHA-256, whole. The frame that draws a scene has no
 * session (its origin is opaque), so the route that serves one is open and the
 * hash is the capability — the rule `/api/images/<hash>` already lives by. A
 * scene says which streets somebody asked about; sixty-four hex cannot be
 * guessed, twenty-four could be walked.
 */
export function sceneHash(scene) {
  return createHash('sha256').update(JSON.stringify(scene)).digest('hex')
}

/** How much of a scene the map vouches for, for the notice and the page's footnote. */
export function sceneCounts(scene) {
  const b = scene?.buildings || []
  return { buildings: b.length, guessedHeights: b.filter((x) => x.g).length, roads: (scene?.roads || []).length, trees: (scene?.trees || []).length / 2, water: (scene?.water || []).length, green: (scene?.green || []).length }
}
