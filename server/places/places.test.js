import { afterEach, describe, expect, it } from 'vitest'
import express from 'express'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import vm from 'node:vm'
import { PLACES_DEFAULTS, PlaceError, cleanServiceList, cleanServiceUrl, createPlaces, mergePlacesConfig, parseCoordinates, shortName } from './index.js'
import { PUBLIC_PLACE_PATH, createPlacesRouter, placeScript } from './routes.js'

/**
 * The service round the scene: what leaves the server, how often, and what a
 * frame is handed. No network — a fetch that answers as Nominatim and Overpass do.
 */

const LAT = 48.8566, LON = 2.3522
const M = 1 / 111195, LM = M / Math.cos((LAT * Math.PI) / 180)
const at = (x, y) => ({ lat: LAT + y * M, lon: LON + x * LM })
const box = (cx, cy, h) => [at(cx - h, cy - h), at(cx + h, cy - h), at(cx + h, cy + h), at(cx - h, cy + h), at(cx - h, cy - h)]
const TOWN = {
  elements: [
    { type: 'way', tags: { building: 'yes', name: 'Café </script><b>' }, geometry: box(10, 10, 6) },
    { type: 'way', tags: { highway: 'residential', name: 'Rue des Lilas' }, geometry: [at(-200, 0), at(200, 0)] },
  ],
}

const dirs = []
afterEach(() => { for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true }) })

function setup({ geo = [{ lat: String(LAT), lon: String(LON), display_name: 'Hôtel de Ville, Paris, Île-de-France, France' }], town = TOWN, status = 200 } = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mocky-places-'))
  dirs.push(dataDir)
  const calls = [], guarded = []
  const fetchImpl = async (url, init) => {
    calls.push({ url: String(url), init })
    const body = String(url).includes('/search?') ? geo : town
    return { ok: status >= 200 && status < 300, status, json: async () => body }
  }
  const places = createPlaces({ dataDir, fetchImpl, guard: async (u) => { guarded.push(String(u)) }, delay: async () => {} })
  return { places, calls, guarded, dataDir }
}

describe('the settings', () => {
  it('are off until somebody decides, and keep only an address they can use', () => {
    expect(PLACES_DEFAULTS.enabled).toBe(false)
    expect(mergePlacesConfig(null, null)).toEqual({ ...PLACES_DEFAULTS })
    expect(mergePlacesConfig(null, { enabled: true, overpass: ' https://maps.example.org/api/interpreter/ ' })).toEqual({ enabled: true, nominatim: PLACES_DEFAULTS.nominatim, overpass: 'https://maps.example.org/api/interpreter' })
    // Nothing usable keeps what was in force, never an empty address.
    expect(mergePlacesConfig({ enabled: true, nominatim: 'https://geo.example.org' }, { nominatim: 'ftp://x', enabled: 'yes' })).toMatchObject({ enabled: true, nominatim: 'https://geo.example.org' })
    expect(cleanServiceUrl('https://user:pass@example.org')).toBeNull()
    expect(cleanServiceUrl('javascript:alert(1)')).toBeNull()
    expect(cleanServiceUrl('')).toBeNull()
  })

  it('take several map servers, in order, and only the usable ones', () => {
    expect(cleanServiceList(PLACES_DEFAULTS.overpass)).toHaveLength(2)
    expect(cleanServiceList('https://a.example/api, ftp://b  https://c.example/api/\nhttps://a.example/api')).toEqual(['https://a.example/api', 'https://c.example/api'])
    expect(cleanServiceList(null)).toEqual([])
    expect(mergePlacesConfig(null, { overpass: 'https://a.example/api https://c.example/api' }).overpass).toBe('https://a.example/api https://c.example/api')
    // A list with nothing usable in it keeps the one in force.
    expect(mergePlacesConfig(null, { overpass: 'not an address' }).overpass).toBe(PLACES_DEFAULTS.overpass)
  })

  it('are written to disk and read back by the next start', () => {
    const { places, dataDir } = setup()
    expect(places.enabled()).toBe(false)
    places.setConfig({ enabled: true })
    const again = createPlaces({ dataDir, guard: async () => {}, fetchImpl: async () => ({ ok: false, status: 500 }) })
    expect(again.config()).toEqual({ ...PLACES_DEFAULTS, enabled: true })
  })
})

describe('reading what was typed', () => {
  it('takes coordinates as a point, with no question to anybody', () => {
    expect(parseCoordinates('48.8566, 2.3522')).toEqual({ lat: 48.8566, lon: 2.3522 })
    expect(parseCoordinates(' 48,8566 ; 2,3522 ')).toEqual({ lat: 48.8566, lon: 2.3522 })
    expect(parseCoordinates('12 rue de la Paix')).toBeNull()
    expect(parseCoordinates('95, 2')).toBeNull()
  })

  it('names a place by the first two parts of the long name', () => {
    expect(shortName('Hôtel de Ville, Paris, Île-de-France, France')).toBe('Hôtel de Ville, Paris')
    expect(shortName('')).toBe('')
  })
})

describe('a neighbourhood', () => {
  it('is refused by name while the instance has not switched it on', async () => {
    const { places, calls } = setup()
    await expect(places.resolve({ query: 'Hôtel de Ville, Paris' })).rejects.toMatchObject({ code: 'disabled', statusCode: 409 })
    expect(calls).toHaveLength(0)
  })

  it('asks the geocoder once, then the map once, through the guard, as itself, following no redirect', async () => {
    const { places, calls, guarded } = setup()
    places.setConfig({ enabled: true })
    const out = await places.resolve({ query: '  Hôtel de   Ville, Paris ', size: 300 })
    expect(out).toMatchObject({ name: 'Hôtel de Ville, Paris', size: 300, fromCache: false, counts: { buildings: 1, roads: 1 } })
    expect(out.hash).toMatch(/^[a-f0-9]{64}$/)
    expect(calls).toHaveLength(2)
    expect(calls[0].url.startsWith('https://nominatim.openstreetmap.org/search?')).toBe(true)
    expect(calls[0].url).toContain('q=H%C3%B4tel+de+Ville%2C+Paris')
    expect(calls[1].url).toBe('https://overpass-api.de/api/interpreter')
    expect(calls[1].init.method).toBe('POST')
    expect(decodeURIComponent(calls[1].init.body)).toContain('out+body+geom')
    for (const c of calls) {
      expect(c.init.redirect).toBe('manual')
      expect(c.init.headers['User-Agent']).toMatch(/^Mocky-Places\//)
    }
    expect(guarded).toEqual(calls.map((c) => c.url))
  })

  it('never asks twice for a plot it has', async () => {
    const { places, calls } = setup()
    places.setConfig({ enabled: true })
    const first = await places.resolve({ query: 'Hôtel de Ville, Paris' })
    const again = await places.resolve({ query: 'hôtel de ville,  paris' })
    expect(again.hash).toBe(first.hash)
    expect(again.fromCache).toBe(true)
    expect(calls).toHaveLength(2)
    // Another size is another plot: the map is asked, the geocoder is not.
    await places.resolve({ query: 'Hôtel de Ville, Paris', size: 200 })
    expect(calls).toHaveLength(3)
  })

  it('takes a point without the geocoder', async () => {
    const { places, calls } = setup()
    places.setConfig({ enabled: true })
    await places.resolve({ query: `${LAT}, ${LON}` })
    await places.resolve({ lat: LAT, lon: LON })
    expect(calls.filter((c) => c.url.includes('/search?'))).toHaveLength(0)
    expect(calls).toHaveLength(1)
  })

  it('says what went wrong, in words a person can act on', async () => {
    const none = setup({ geo: [] })
    none.places.setConfig({ enabled: true })
    await expect(none.places.resolve({ query: 'nulle part ailleurs' })).rejects.toMatchObject({ code: 'not-found', statusCode: 404 })
    const sea = setup({ town: { elements: [] } })
    sea.places.setConfig({ enabled: true })
    await expect(sea.places.resolve({ lat: 0, lon: 0 })).rejects.toMatchObject({ code: 'empty', statusCode: 422 })
    const busy = setup({ status: 429 })
    busy.places.setConfig({ enabled: true })
    await expect(busy.places.resolve({ lat: LAT, lon: LON })).rejects.toMatchObject({ code: 'busy' })
    // A redirect is not followed: it is an answer that is not one.
    const moved = setup({ status: 302 })
    moved.places.setConfig({ enabled: true })
    await expect(moved.places.resolve({ lat: LAT, lon: LON })).rejects.toBeInstanceOf(PlaceError)
    await expect(setupEnabled().resolve({ query: 'ab' })).rejects.toMatchObject({ code: 'no-query', statusCode: 400 })
  })

  it('goes to the next map server when one is busy, and names the service when all are', async () => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mocky-places-'))
    dirs.push(dataDir)
    const asked = []
    const fetchImpl = async (url) => {
      asked.push(String(url))
      return String(url).startsWith('https://overpass-api.de') ? { ok: false, status: 502 } : { ok: true, status: 200, json: async () => TOWN }
    }
    const places = createPlaces({ dataDir, fetchImpl, guard: async () => {} })
    places.setConfig({ enabled: true })
    const out = await places.resolve({ lat: LAT, lon: LON })
    expect(out.counts.buildings).toBe(1)
    expect(asked).toEqual(['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'])
    const down = createPlaces({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'mocky-places-')), fetchImpl: async () => ({ ok: false, status: 502 }), guard: async () => {} })
    dirs.push(down.dir.replace(/[\\/]places$/, ''))
    down.setConfig({ enabled: true })
    await expect(down.resolve({ lat: LAT, lon: LON })).rejects.toThrow(/carte est occupé \(502\)/)
  })

  it('stops at the guard: an address it refuses is never fetched', async () => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mocky-places-'))
    dirs.push(dataDir)
    let fetched = 0
    const places = createPlaces({ dataDir, fetchImpl: async () => { fetched++; return { ok: true, status: 200, json: async () => TOWN } }, guard: async () => { throw new Error('Refused: private address') } })
    places.setConfig({ enabled: true, overpass: 'http://10.0.0.5/api/interpreter' })
    await expect(places.resolve({ lat: LAT, lon: LON })).rejects.toThrow('Refused: private address')
    expect(fetched).toBe(0)
  })
})

function setupEnabled() {
  const s = setup()
  s.places.setConfig({ enabled: true })
  return s.places
}

describe('what the frame is handed', () => {
  it('is a script that fills one global and cannot be closed by a street name', async () => {
    const places = setupEnabled()
    const { hash } = await places.resolve({ lat: LAT, lon: LON })
    const script = places.script(hash)
    expect(script.includes('</script>')).toBe(false)
    const sandbox = { window: {} }
    vm.runInNewContext(script, sandbox)
    const scene = sandbox.window.MockyPlaces[hash]
    expect(scene.buildings[0].n).toBe('Café </script><b>')
    expect(scene.credit).toBe(places.credit)
    expect(JSON.parse(places.read(hash))).toEqual(scene)
    expect(places.script('0'.repeat(64))).toBeNull()
    expect(places.read('../../users')).toBeNull()
  })
})

describe('the routes', () => {
  async function serve() {
    const places = setupEnabled()
    const app = express()
    app.use(express.json())
    app.use('/api/places', (req, res, next) => (req.method === 'GET' && PUBLIC_PLACE_PATH.test(req.path) ? placeScript(places)(req, res) : next()))
    app.use('/api/places', (req, res, next) => (req.headers['x-user'] ? next() : res.status(401).json({ error: 'sign in' })), createPlacesRouter({ places }))
    const server = await new Promise((r) => { const s = app.listen(0, () => r(s)) })
    const base = `http://127.0.0.1:${server.address().port}/api/places`
    return { base, close: () => new Promise((r) => server.close(r)), places }
  }

  it('resolve for an account, and serve the script to a frame that has no session', async () => {
    const { base, close } = await serve()
    try {
      const signedIn = { 'x-user': '1', 'content-type': 'application/json' }
      expect((await fetch(`${base}/status`)).status).toBe(401)
      expect(await (await fetch(`${base}/status`, { headers: signedIn })).json()).toEqual({ enabled: true })
      const res = await fetch(`${base}/resolve`, { method: 'POST', headers: signedIn, body: JSON.stringify({ lat: LAT, lon: LON, size: 200 }) })
      const out = await res.json()
      expect(res.status).toBe(200)
      expect(out.size).toBe(200)
      // No session: the hash is the capability.
      const script = await fetch(`${base}/${out.hash}.js`)
      expect(script.status).toBe(200)
      expect(script.headers.get('content-type')).toContain('application/javascript')
      expect(script.headers.get('cache-control')).toContain('immutable')
      expect((await script.text()).startsWith('(function(){var d=window.MockyPlaces')).toBe(true)
      // The JSON is the app's, behind the session.
      expect((await fetch(`${base}/${out.hash}`)).status).toBe(401)
      expect((await (await fetch(`${base}/${out.hash}`, { headers: signedIn })).json()).size).toBe(200)
      expect((await fetch(`${base}/${'a'.repeat(64)}.js`)).status).toBe(404)
      const bad = await fetch(`${base}/resolve`, { method: 'POST', headers: signedIn, body: JSON.stringify({ query: 'x' }) })
      expect(bad.status).toBe(400)
      expect((await bad.json()).code).toBe('no-query')
    } finally {
      await close()
    }
  })

  it('opens exactly one path to the world', () => {
    expect(PUBLIC_PLACE_PATH.test(`/${'a'.repeat(64)}.js`)).toBe(true)
    expect(PUBLIC_PLACE_PATH.test(`/${'a'.repeat(64)}`)).toBe(false)
    expect(PUBLIC_PLACE_PATH.test('/resolve')).toBe(false)
    expect(PUBLIC_PLACE_PATH.test(`/${'a'.repeat(63)}.js`)).toBe(false)
    expect(PUBLIC_PLACE_PATH.test(`/${'A'.repeat(64)}.js`)).toBe(false)
  })
})
