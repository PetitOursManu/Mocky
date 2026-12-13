/**
 * Neighbourhood scenes: an address in, the scene of the streets round it out
 * (osm.js), kept on disk under its own hash.
 *
 * Two outside services, both OpenStreetMap's, both OFF until an administrator
 * switches them on (Admin → Images → Plans de quartier): Nominatim turns the
 * words into a point, Overpass gives what stands round that point. Switching it
 * on is a decision and not a default because of what leaves the server — the
 * address somebody typed — and because both services are run by volunteers
 * with a usage policy: one question a second to Nominatim, an identifying
 * User-Agent, answers kept rather than asked again. This file is where each of
 * those is honoured, once: `geocode` goes through a queue spaced a second
 * apart and a cache, and a plot already read is never read again inside
 * `SCENE_TTL`.
 *
 * The two addresses are the administrator's to change (an instance of their
 * own, a mirror). They are NOT an SSRF bypass: every call goes through the
 * guard, and no redirect is followed — a public service that answers with a
 * redirect to a private address is exactly what the guard is for.
 *
 * Nothing here bills, so nothing here is gated for the free plan; and nothing
 * here records what was asked: the cache is keyed by the words, in memory, and
 * a scene on disk carries a point and its streets, never who wanted them.
 */
import fs from 'node:fs'
import path from 'node:path'
import { SpacedQueue } from '../images/queue.js'
import { OSM_CREDIT, buildScene, clampSize, overpassQuery, sceneCounts, sceneHash, validCentre } from './osm.js'

export const PLACES_DEFAULTS = Object.freeze({
  enabled: false,
  nominatim: 'https://nominatim.openstreetmap.org',
  // Several addresses, tried in order: the main instance answers 502 or 504
  // for minutes at a time (it did on the day this was written), and a plan
  // that cannot be drawn because one volunteer's server is busy is a feature
  // that works on some afternoons. Both are public instances listed by the
  // OpenStreetMap wiki; the administrator sees the list and owns it.
  overpass: 'https://overpass-api.de/api/interpreter https://overpass.kumi.systems/api/interpreter',
})

/** How many map servers a setting may list. */
const OVERPASS_MAX = 4

export const HASH_RE = /^[a-f0-9]{64}$/
const USER_AGENT = 'Mocky-Places/1.0 (+https://github.com/PetitOursManu/Mocky)'
/** A plot read is kept this long: streets change slowly, and the policy asks for it. */
const SCENE_TTL = 30 * 24 * 3600 * 1000
const GEOCODE_TTL = 24 * 3600 * 1000
const GEOCODE_KEPT = 300
const QUERY_MAX = 200

export class PlaceError extends Error {
  constructor(code, message, statusCode) {
    super(message)
    this.code = code
    this.statusCode = statusCode
  }
}

/** An https address an administrator may set, or null. Http is kept for an instance of their own on a private network name the guard still has to accept. */
export function cleanServiceUrl(v) {
  if (typeof v !== 'string') return null
  const s = v.trim()
  if (!s || s.length > 300) return null
  try {
    const u = new URL(s)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    if (u.username || u.password) return null
    u.hash = ''
    return u.toString().replace(/\/+$/, '')
  } catch {
    return null
  }
}

/** The addresses a setting lists, separated by spaces, commas or new lines — only the usable ones, in order. */
export function cleanServiceList(v) {
  if (typeof v !== 'string') return []
  const out = []
  for (const part of v.split(/[\s,]+/)) {
    const url = cleanServiceUrl(part)
    if (url && !out.includes(url)) out.push(url)
    if (out.length >= OVERPASS_MAX) break
  }
  return out
}

/** The settings with a patch laid over them; a value that is not usable keeps the one in force. */
export function mergePlacesConfig(current, patch) {
  const base = { ...PLACES_DEFAULTS, ...(current && typeof current === 'object' ? current : {}) }
  const p = patch && typeof patch === 'object' ? patch : {}
  return {
    enabled: typeof p.enabled === 'boolean' ? p.enabled : !!base.enabled,
    nominatim: (p.nominatim !== undefined && cleanServiceUrl(p.nominatim)) || cleanServiceUrl(base.nominatim) || PLACES_DEFAULTS.nominatim,
    overpass: (p.overpass !== undefined && cleanServiceList(p.overpass).join(' ')) || cleanServiceList(base.overpass).join(' ') || PLACES_DEFAULTS.overpass,
  }
}

/** "48.8566, 2.3522" (or with a semicolon or a space) as a point, else null. */
export function parseCoordinates(text) {
  const m = /^\s*(-?\d{1,2}(?:[.,]\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:[.,]\d+)?)\s*$/.exec(String(text ?? ''))
  if (!m) return null
  const lat = Number(m[1].replace(',', '.')), lon = Number(m[2].replace(',', '.'))
  return validCentre(lat, lon) ? { lat, lon } : null
}

/** What a place is called on the page: the first two parts of the geocoder's long name. */
export function shortName(display) {
  const parts = String(display || '').split(',').map((s) => s.trim()).filter(Boolean)
  return parts.slice(0, 2).join(', ').slice(0, 48)
}

function writeAtomic(file, text) {
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(tmp, text)
  fs.renameSync(tmp, file)
}
function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return fallback
  }
}

/**
 * @param {object} deps
 * @param {string} deps.dataDir  server/data
 * @param {(url: string) => Promise<unknown>} deps.guard  assertSafeTargetResolved
 * @param {typeof fetch} [deps.fetchImpl]
 * @param {() => number} [deps.now]
 * @param {(ms: number) => Promise<void>} [deps.delay]
 */
export function createPlaces({ dataDir, guard, fetchImpl = fetch, now = () => Date.now(), delay }) {
  const dir = path.join(dataDir, 'places')
  const configFile = path.join(dataDir, 'places.json')
  const indexFile = path.join(dir, 'index.json')
  const queue = new SpacedQueue(1100, { now, ...(delay ? { delay } : {}) })
  const geocoded = new Map()
  let config = mergePlacesConfig(readJson(configFile, null), null)
  let index = null

  const ensureDir = () => fs.mkdirSync(dir, { recursive: true })
  const loadIndex = () => (index ??= readJson(indexFile, {}) || {})
  const fileOf = (hash) => path.join(dir, `${hash}.json`)

  // `what` names the service in the message: "the map answered 502" sends an
  // administrator to the right field, "the service" sends them nowhere.
  async function ask(url, init, timeout, what) {
    await guard(url)
    let res
    try {
      res = await fetchImpl(url, { ...init, redirect: 'manual', headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', ...init?.headers }, signal: AbortSignal.timeout(timeout) })
    } catch (err) {
      throw new PlaceError('upstream', `Le service de ${what} ne répond pas (${err?.name === 'TimeoutError' ? 'délai dépassé' : 'réseau'}).`, 504)
    }
    if (res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) throw new PlaceError('busy', `Le service de ${what} est occupé (${res.status}) : réessayez dans une minute.`, 503)
    if (!res.ok) throw new PlaceError('upstream', `Le service de ${what} a répondu ${res.status}.`, 502)
    try {
      return await res.json()
    } catch {
      throw new PlaceError('upstream', `Le service de ${what} a répondu autre chose que des données.`, 502)
    }
  }

  /** The map's answer, from the first server of the list that gives one. */
  async function readMap(query) {
    const body = new URLSearchParams({ data: query }).toString()
    let last = null
    for (const url of cleanServiceList(config.overpass)) {
      try {
        return await ask(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body }, 40000, 'carte')
      } catch (err) {
        // Busy or broken: the next one. Anything else (the guard's refusal of
        // an address) is the same for every server and is said at once.
        if (!(err instanceof PlaceError)) throw err
        last = err
      }
    }
    throw last || new PlaceError('upstream', 'Aucun serveur de carte n’est configuré.', 502)
  }

  async function geocode(query) {
    const key = query.toLowerCase().replace(/\s+/g, ' ')
    const hit = geocoded.get(key)
    if (hit && now() - hit.at < GEOCODE_TTL) return hit.value
    const url = `${config.nominatim}/search?${new URLSearchParams({ q: query, format: 'jsonv2', limit: '1', addressdetails: '0' })}`
    const list = await queue.add(() => ask(url, {}, 15000, 'géocodage'))
    const first = Array.isArray(list) ? list[0] : null
    const lat = Number(first?.lat), lon = Number(first?.lon)
    if (!first || !validCentre(lat, lon)) throw new PlaceError('not-found', `Aucun lieu trouvé pour « ${query.slice(0, 80)} ».`, 404)
    const value = { lat, lon, name: shortName(first.display_name) }
    if (geocoded.size >= GEOCODE_KEPT) geocoded.delete(geocoded.keys().next().value)
    geocoded.set(key, { at: now(), value })
    return value
  }

  return {
    /** The settings as the administrator's page shows them: nothing in them is secret. */
    config: () => ({ ...config }),
    setConfig(patch) {
      config = mergePlacesConfig(config, patch)
      fs.mkdirSync(dataDir, { recursive: true })
      writeAtomic(configFile, JSON.stringify(config, null, 2))
      return { ...config }
    },
    enabled: () => !!config.enabled,
    /** The folder the scenes are in, for the disk budget. */
    dir,

    /**
     * The scene of a plot. `query` is an address, a place name or "lat, lon";
     * `lat`/`lon` given as numbers win over it. Reads the map at most once per
     * plot and per `SCENE_TTL`.
     */
    async resolve({ query, lat, lon, size } = {}) {
      if (!config.enabled) throw new PlaceError('disabled', "Les plans de quartier ne sont pas activés sur cette instance — un administrateur peut les ouvrir dans Admin.", 409)
      const side = clampSize(size)
      const words = typeof query === 'string' ? query.replace(/\s+/g, ' ').trim().slice(0, QUERY_MAX) : ''
      let centre = validCentre(Number(lat), Number(lon)) && lat != null && lon != null ? { lat: Number(lat), lon: Number(lon), name: words } : null
      if (!centre) {
        const typed = parseCoordinates(words)
        if (typed) centre = { ...typed, name: '' }
        else if (words.length >= 3) centre = await geocode(words)
        else throw new PlaceError('no-query', 'Indiquez une adresse, un lieu ou des coordonnées.', 400)
      }
      const key = `${centre.lat.toFixed(5)},${centre.lon.toFixed(5)},${side}`
      const known = loadIndex()[key]
      if (known && HASH_RE.test(known.hash) && now() - known.at < SCENE_TTL && fs.existsSync(fileOf(known.hash))) {
        const scene = readJson(fileOf(known.hash), null)
        if (scene) return { hash: known.hash, name: scene.name, lat: scene.lat, lon: scene.lon, size: scene.size, counts: sceneCounts(scene), fromCache: true }
      }
      const answer = await readMap(overpassQuery(centre.lat, centre.lon, side))
      const scene = buildScene(answer, { lat: centre.lat, lon: centre.lon, size: side, name: centre.name })
      const counts = sceneCounts(scene)
      // A plot with neither a building nor a street is open sea or a typo that
      // landed somewhere: said, never drawn as an empty tile.
      if (!counts.buildings && !counts.roads) throw new PlaceError('empty', "La carte ne montre ni bâtiment ni rue à cet endroit.", 422)
      const hash = sceneHash(scene)
      ensureDir()
      if (!fs.existsSync(fileOf(hash))) writeAtomic(fileOf(hash), JSON.stringify(scene))
      loadIndex()[key] = { hash, at: now() }
      writeAtomic(indexFile, JSON.stringify(index))
      return { hash, name: scene.name, lat: scene.lat, lon: scene.lon, size: scene.size, counts, fromCache: false }
    },

    /** A scene as the text it was stored as, or null. */
    read(hash) {
      if (!HASH_RE.test(String(hash))) return null
      try {
        return fs.readFileSync(fileOf(hash), 'utf8')
      } catch {
        return null
      }
    },

    /**
     * A scene as the script the frame loads: the frame cannot fetch, so the
     * data arrives the way an icon set does, by filling a global. `<` is
     * escaped so a street name can never close the script it travels in.
     */
    script(hash) {
      const text = this.read(hash)
      if (text == null) return null
      // U+2028 and U+2029 end a line in a script and not in JSON: escaped too.
      const safe = text.replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
      return `(function(){var d=window.MockyPlaces=window.MockyPlaces||{};d[${JSON.stringify(hash)}]=${safe};})();`
    },
    credit: OSM_CREDIT,
  }
}
