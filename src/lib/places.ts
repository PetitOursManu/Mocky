/**
 * A real neighbourhood for a new screen: reading the place a request names,
 * asking the server for its scene (server/places/index.js), and the section
 * that hands the model the scene's id.
 *
 * The MODEL never sees a map. It is given a 64-character id and the names the
 * scene knows, and writes `<PlaceScene place="…">` (snippets/Place.ts); the
 * drawing is the component's and the geometry never passes through a prompt —
 * a hundred kilobytes of coordinates copied by a model lose a street corner
 * at every edit.
 *
 * The place is read off the request with NO model, and on purpose narrowly: a
 * few phrases that say "the plan of a neighbourhood" followed by where. A
 * looser reading would send to a geocoder — a service run by volunteers, one
 * question a second — the middle of every brief that mentions a street.
 */
import { api, type ResolvedPlace } from './api'

export const PLACE_CAP = 'place'
export const PLACE_COMPONENT = 'PlaceScene'

/*
 * What announces a plan: French and English, the noun first. "quartier" and
 * "relief" carry it — "un plan" alone is a floor plan, a pricing plan, a plan
 * of action.
 */
const HEAD = String.raw`(?:(?:plan|carte|maquette|vue)\s+(?:en\s+relief\s+)?(?:de\s+|du\s+)?quartier(?:\s+en\s+relief)?|quartier\s+en\s+relief|(?:plan|carte)\s+en\s+relief|neighbou?rhood\s+(?:map|plan|model)|relief\s+(?:map|plan)|(?:map|plan|model)\s+of\s+the\s+neighbou?rhood)`
/* What joins it to the place: a colon, or the word that says "of" or "around". */
const LINK = String.raw`\s*(?::|—|–|\bautour\s+d['’]\s*|\bautour\s+du\s+|\bautour\s+des?\s+|\bde\s+la\s+|\bde\s+l['’]\s*|\bdes\s+|\bdu\s+|\bde\s+|\bd['’]\s*|\baround\s+|\bof\s+|\bfor\s+|\bat\s+|\bnear\s+)\s*`
const ASKS_FOR_PLACE = new RegExp(`${HEAD}${LINK}(.+)`, 'iu')

/**
 * The place a request asks the plan of — "plan de quartier : 12 rue des
 * Lilas, Lyon", "a neighbourhood map of Gion, Kyoto" — or null. The place
 * runs to the end of its sentence: an address has commas, so a comma does not
 * end it; a full stop followed by a space, a semicolon or a new line does.
 */
export function placeQueryIn(text: string | null | undefined): string | null {
  if (!text) return null
  for (const line of text.split(/\r?\n/)) {
    const m = ASKS_FOR_PLACE.exec(line)
    if (!m) continue
    const raw = m[1].split(/[;!?]|\.(?:\s|$)|\s[—–]\s/)[0]
    const place = raw.replace(/^[\s«"“'‘(]+|[\s»"”'’).,:]+$/g, '').replace(/\s+/g, ' ')
    if (place.length >= 3 && place.length <= 160) return place
  }
  return null
}

export interface PlaceForRun {
  place: ResolvedPlace
  /** The streets and buildings the scene names, most present first: what a pin may stand at. */
  streets: string[]
  buildings: string[]
}

type NamedList = { n?: unknown }[]
const namesOf = (list: unknown, max: number): string[] => {
  const out: string[] = []
  for (const it of Array.isArray(list) ? (list as NamedList) : []) {
    const n = typeof it?.n === 'string' ? it.n.trim() : ''
    if (n && !out.includes(n)) out.push(n)
    if (out.length >= max) break
  }
  return out
}

/** The scene of a place, and the names in it. Throws what the server said (`code`: disabled, not-found, empty, busy…). */
export async function resolvePlaceForRun(query: string, signal?: AbortSignal): Promise<PlaceForRun> {
  const place = await api.places.resolve({ query }, signal)
  let scene: Record<string, unknown> = {}
  try {
    scene = await api.places.scene(place.hash)
  } catch {
    // The names are a help to the model, not a condition: without them every pin stands at the centre.
  }
  return { place, streets: namesOf(scene.roads, 10), buildings: namesOf(scene.buildings, 10) }
}

/** The section that hands a run its place. Said after the page's own brief: it names a component the brief does not know. */
export function placeSection(run: PlaceForRun): string {
  const { place } = run
  const list = (label: string, names: string[]) => (names.length ? ` ${label}: ${names.map((n) => `"${n}"`).join(', ')}.` : '')
  return `A REAL PLACE: the request asks for the plan of a neighbourhood, and Mocky has read it off OpenStreetMap — ${place.name || 'the place asked for'} (${place.size} m across, ${place.counts.buildings} buildings). Draw it with ONE <${PLACE_COMPONENT}> and nothing else: no map, no streets, no row of houses of your own, no picture of a map. Its \`place\` is exactly "${place.hash}".${list(' Streets it names', run.streets)}${list(' Buildings it names', run.buildings)} A pin's \`at\` is one of those names, written exactly; a pin with no \`at\` stands at the centre, which is the address the request gave — use it for the page's own subject. Give the plan a full-width band with a real height, and keep the practical facts (the address, the hours, how to come) in the page's own text beside it: the plan shows where, the page says what. State nothing about the place that neither the request nor this section says.`
}

/** Whether a screen's code draws the place it was handed. */
export function drawsPlace(code: string, hash: string): boolean {
  return new RegExp(`<${PLACE_COMPONENT}\\b[^>]*\\bplace=["'{\`\\s]*["']?${hash}`).test(code)
}

/**
 * The scenes a project's screens name, by hash — what an export writes into
 * the component's file, since an exported project has no `/api/places/` to be
 * handed them by. One that cannot be read is left out, never guessed.
 */
export async function scenesFor(codes: readonly string[]): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {}
  for (const hash of new Set(codes.flatMap(placesIn))) {
    try {
      out[hash] = await api.places.scene(hash)
    } catch {
      // Left out: the plan draws its tile and waits for nothing.
    }
  }
  return out
}

/** The place ids a screen's code names, for an export that has to carry their scenes. */
export function placesIn(code: string): string[] {
  const out: string[] = []
  const re = new RegExp(`<${PLACE_COMPONENT}\\b[^>]*?\\bplace=\\{?["'\`]([a-f0-9]{64})["'\`]`, 'g')
  for (let m = re.exec(code); m; m = re.exec(code)) if (!out.includes(m[1])) out.push(m[1])
  return out
}
