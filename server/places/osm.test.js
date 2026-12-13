import { describe, expect, it } from 'vitest'
import { OSM_CREDIT, PLACE_LIMITS, PLACE_SIZES, buildScene, buildingHeight, buildingKind, clampSize, clipLine, clipRing, overpassQuery, projector, ringArea, ringCentre, sceneCounts, sceneHash, simplifyLine, simplifyRing, validCentre } from './osm.js'

/**
 * The neighbourhood scene, from a small answer written by hand in Overpass's
 * own shape (`out body geom`): what a real one holds, at a size a test can read.
 */

const LAT = 48.8566, LON = 2.3522
const M = 1 / 111195 // one metre of latitude, in degrees
const LM = M / Math.cos((LAT * Math.PI) / 180) // one metre of longitude
const at = (x, y) => ({ lat: LAT + y * M, lon: LON + x * LM })
const square = (cx, cy, half) => [at(cx - half, cy - half), at(cx + half, cy - half), at(cx + half, cy + half), at(cx - half, cy + half), at(cx - half, cy - half)]

const ANSWER = {
  elements: [
    { type: 'way', id: 1, tags: { building: 'house', 'building:levels': '2', name: '  Maison   du coin ' }, geometry: square(20, 10, 5) },
    { type: 'way', id: 2, tags: { building: 'apartments', height: '21,5' }, geometry: square(-40, 30, 12) },
    { type: 'way', id: 3, tags: { building: 'yes' }, geometry: square(60, -50, 8) },
    // Its centre is outside the plot: left out whole, never cut.
    { type: 'way', id: 4, tags: { building: 'yes' }, geometry: square(152, 0, 10) },
    { type: 'way', id: 5, tags: { building: 'church' }, geometry: square(-80, -80, 15) },
    { type: 'relation', id: 6, tags: { building: 'yes', type: 'multipolygon' }, members: [{ type: 'way', role: 'outer', geometry: square(0, 100, 10) }, { type: 'way', role: 'inner', geometry: square(0, 100, 3) }] },
    { type: 'way', id: 10, tags: { highway: 'residential', name: 'Rue des Lilas' }, geometry: [at(-400, 0), at(0, 0), at(400, 0)] },
    { type: 'way', id: 11, tags: { highway: 'footway', name: 'Sentier' }, geometry: [at(0, -20), at(0, -100)] },
    { type: 'way', id: 12, tags: { highway: 'primary', tunnel: 'yes' }, geometry: [at(-100, 50), at(100, 50)] },
    { type: 'way', id: 13, tags: { waterway: 'canal' }, geometry: [at(-100, -120), at(100, -120)] },
    { type: 'way', id: 20, tags: { natural: 'water' }, geometry: square(140, 140, 30) },
    { type: 'way', id: 21, tags: { leisure: 'park' }, geometry: square(-100, 100, 30) },
    { type: 'way', id: 22, tags: { landuse: 'industrial' }, geometry: square(0, 0, 30) },
    { type: 'node', id: 30, lat: at(10, 40).lat, lon: at(10, 40).lon, tags: { natural: 'tree' } },
    { type: 'node', id: 31, lat: at(149.5, 0).lat, lon: at(149.5, 0).lon, tags: { natural: 'tree' } },
    { type: 'node', id: 32, lat: at(0, 0).lat, lon: at(0, 0).lon, tags: { amenity: 'bench' } },
  ],
}
const scene = buildScene(ANSWER, { lat: LAT, lon: LON, size: 300, name: 'Hôtel de Ville, Paris' })
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i] / 10, flat[2 * i + 1] / 10])

describe('the question', () => {
  it('asks once, with the geometry inline, for a circle that covers the square', () => {
    const q = overpassQuery(LAT, LON, 300)
    expect(q.startsWith('[out:json]')).toBe(true)
    expect(q).toContain('out body geom')
    expect(q).toContain(`(around:225,${LAT.toFixed(6)},${LON.toFixed(6)})`)
    expect(q).toContain('way["building"]')
    expect(q).toContain('node["natural"="tree"]')
  })

  it('bounds the plot and refuses a centre that is not on the map', () => {
    expect(clampSize(10)).toBe(PLACE_SIZES.min)
    expect(clampSize(99999)).toBe(PLACE_SIZES.max)
    expect(clampSize('abc')).toBe(PLACE_SIZES.default)
    expect(validCentre(48.8, 2.3)).toBe(true)
    expect(validCentre(91, 0)).toBe(false)
    expect(validCentre(NaN, 0)).toBe(false)
  })
})

describe('geometry', () => {
  it('projects degrees to metres round the centre, x east and y north', () => {
    const p = projector(LAT, LON)(at(100, -50).lat, at(100, -50).lon)
    expect(p[0]).toBeCloseTo(100, 1)
    expect(p[1]).toBeCloseTo(-50, 1)
  })

  it('measures an outline and finds its centre', () => {
    const ring = [[0, 0], [10, 0], [10, 4], [0, 4]]
    expect(ringArea(ring)).toBe(40)
    expect(ringCentre(ring)).toEqual([5, 2])
  })

  it('drops the points a line does not need and keeps its ends', () => {
    expect(simplifyLine([[0, 0], [5, 0.01], [10, 0]], 0.4)).toEqual([[0, 0], [10, 0]])
    expect(simplifyLine([[0, 0], [5, 3], [10, 0]], 0.4)).toHaveLength(3)
    const ring = simplifyRing([[0, 0], [5, 0.01], [10, 0], [10, 10], [5, 10.01], [0, 10]], 0.4)
    expect(ring).toHaveLength(4)
    expect(ringArea(ring)).toBeCloseTo(100, 0)
  })

  it('cuts a polygon and a line at the edge of the plot', () => {
    const cut = clipRing([[-20, -5], [20, -5], [20, 5], [-20, 5]], 10)
    expect(ringArea(cut)).toBeCloseTo(200, 6)
    expect(clipRing([[30, 30], [40, 30], [40, 40]], 10)).toEqual([])
    // A road that leaves the plot and comes back is two pieces, never one that jumps the gap.
    const pieces = clipLine([[-20, 0], [0, 0], [0, 20], [5, 20], [5, 0], [20, 0]], 10)
    expect(pieces).toHaveLength(2)
    expect(pieces[0]).toEqual([[-10, 0], [0, 0], [0, 10]])
    expect(pieces[1]).toEqual([[5, 10], [5, 0], [10, 0]])
  })
})

describe('a building', () => {
  it('is drawn as what it is', () => {
    expect(buildingKind({ building: 'house' })).toBe('house')
    expect(buildingKind({ building: 'yes', amenity: 'place_of_worship' })).toBe('worship')
    expect(buildingKind({ building: 'garage' })).toBe('shed')
    expect(buildingKind({ building: 'retail' })).toBe('block')
  })

  it('takes its height from the map, and says when it is the usual one for its kind', () => {
    expect(buildingHeight({ height: '21,5' }, 'block')).toEqual({ h: 21.5, guessed: false })
    expect(buildingHeight({ 'building:levels': '2' }, 'house')).toEqual({ h: 8.2, guessed: false })
    expect(buildingHeight({ height: 'tall' }, 'block')).toEqual({ h: 9, guessed: true })
    expect(buildingHeight({}, 'worship').guessed).toBe(true)
  })
})

describe('the scene', () => {
  it('keeps the buildings whose centre is in the plot, whole, largest first', () => {
    expect(scene.buildings).toHaveLength(5)
    expect(scene.buildings.map((b) => b.k)).toEqual(['worship', 'block', 'block', 'block', 'house'])
    const house = scene.buildings.find((b) => b.k === 'house')
    expect(house.n).toBe('Maison du coin')
    expect(house.h).toBe(8.2)
    expect(house.g).toBeUndefined()
    expect(pairs(house.p)).toHaveLength(4)
    // The tower gave its height; the plain one did not, and is marked.
    expect(scene.buildings.filter((b) => b.g)).toHaveLength(3)
    // A multipolygon is its outer ring; the courtyard is not a second building.
    expect(scene.buildings.some((b) => Math.abs(ringArea(pairs(b.p)) - 400) < 2)).toBe(true)
  })

  it('cuts the streets at the edge, names them, and leaves a tunnel underground', () => {
    const street = scene.roads.find((r) => r.n === 'Rue des Lilas')
    expect(street.k).toBe('street')
    expect(pairs(street.p)[0][0]).toBeCloseTo(-150, 0)
    expect(pairs(street.p).at(-1)[0]).toBeCloseTo(150, 0)
    expect(scene.roads.find((r) => r.k === 'path').n).toBeUndefined()
    expect(scene.roads.some((r) => r.k === 'main')).toBe(false)
    expect(scene.roads.find((r) => r.k === 'stream').w).toBe(9)
  })

  it('cuts water and green to the plot and keeps what is neither out', () => {
    expect(scene.water).toHaveLength(1)
    // A pond half outside: the corner that is in, 40 m by 40.
    expect(ringArea(pairs(scene.water[0].p))).toBeCloseTo(1600, -1)
    expect(scene.green).toEqual([{ p: expect.any(Array), k: 'park' }])
  })

  it('plants the trees that have room for their crown', () => {
    expect(pairs(scene.trees)).toHaveLength(1)
    expect(pairs(scene.trees)[0][0]).toBeCloseTo(10, 0)
  })

  it('carries its credit, and is the same bytes for the same answer', () => {
    expect(scene.credit).toBe(OSM_CREDIT)
    expect(scene.name).toBe('Hôtel de Ville, Paris')
    expect(scene.size).toBe(300)
    const again = buildScene(ANSWER, { lat: LAT, lon: LON, size: 300, name: 'Hôtel de Ville, Paris' })
    expect(JSON.stringify(again)).toBe(JSON.stringify(scene))
    expect(sceneHash(scene)).toMatch(/^[a-f0-9]{64}$/)
    expect(sceneHash(again)).toBe(sceneHash(scene))
    expect(sceneHash(buildScene(ANSWER, { lat: LAT, lon: LON, size: 200 }))).not.toBe(sceneHash(scene))
  })

  it('counts what the map vouches for', () => {
    expect(sceneCounts(scene)).toEqual({ buildings: 5, guessedHeights: 3, roads: 3, trees: 1, water: 1, green: 1 })
  })

  it('survives an answer that is not one, and a neighbourhood larger than its limits', () => {
    expect(buildScene(null, { lat: LAT, lon: LON, size: 300 }).buildings).toEqual([])
    expect(buildScene({ elements: [null, {}, { type: 'way', tags: { building: 'yes' } }] }, { lat: LAT, lon: LON, size: 300 }).buildings).toEqual([])
    const many = { elements: Array.from({ length: PLACE_LIMITS.buildings + 40 }, (_, i) => ({ type: 'way', tags: { building: 'yes' }, geometry: square((i % 30) * 9 - 130, Math.floor(i / 30) * 9 - 130, 2 + (i % 3)) })) }
    expect(buildScene(many, { lat: LAT, lon: LON, size: 300 }).buildings).toHaveLength(PLACE_LIMITS.buildings)
  })
})
