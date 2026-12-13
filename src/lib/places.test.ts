import { describe, expect, it } from 'vitest'
import { PLACE_CAP, drawsPlace, placeQueryIn, placeSection, placesIn, type PlaceForRun } from './places'

/** The place a request names, read with no model, and what the run is told about it. */

const HASH = 'a'.repeat(64)
const RUN: PlaceForRun = {
  place: { hash: HASH, name: 'Place du Tertre, Paris', lat: 48.8866, lon: 2.3407, size: 300, counts: { buildings: 218, guessedHeights: 70, roads: 159, trees: 112, water: 0, green: 14 }, fromCache: false },
  streets: ['Rue Cortot', 'Rue Gabrielle'],
  buildings: ['Église Saint-Pierre'],
}

describe('reading the place off the request', () => {
  it('takes what follows the phrase that announces a plan, to the end of its sentence', () => {
    expect(placeQueryIn('Une page pour la boulangerie. Plan de quartier : 12 rue des Lilas, 69003 Lyon. Horaires en bas.')).toBe('12 rue des Lilas, 69003 Lyon')
    expect(placeQueryIn('un plan du quartier autour de la Place du Tertre, Paris')).toBe('la Place du Tertre, Paris')
    expect(placeQueryIn('avec le quartier en relief de Honfleur')).toBe('Honfleur')
    expect(placeQueryIn('a neighbourhood map of Gion, Kyoto; then the menu')).toBe('Gion, Kyoto')
    expect(placeQueryIn('Add a relief map around 48.8566, 2.3522')).toBe('48.8566, 2.3522')
    expect(placeQueryIn('page d’accueil\nplan en relief : « Vieux Bassin, Honfleur »\ncontact')).toBe('Vieux Bassin, Honfleur')
    expect(placeQueryIn('a neighborhood plan for the Old Port of Marseille — with opening hours')).toBe('the Old Port of Marseille')
  })

  it('leaves every other plan alone', () => {
    expect(placeQueryIn('un plan tarifaire en trois colonnes')).toBeNull()
    expect(placeQueryIn('le plan du site et une carte de visite')).toBeNull()
    expect(placeQueryIn('notre quartier est vivant, venez nous voir rue des Lilas')).toBeNull()
    expect(placeQueryIn('a floor plan of the apartment')).toBeNull()
    expect(placeQueryIn('a roadmap of the next quarter')).toBeNull()
    expect(placeQueryIn('plan de quartier : ab')).toBeNull()
    expect(placeQueryIn('')).toBeNull()
    expect(placeQueryIn(null)).toBeNull()
  })
})

describe('what the run is told', () => {
  it('hands over the id and the names, and nothing of the map', () => {
    const s = placeSection(RUN)
    expect(s).toContain(`exactly "${HASH}"`)
    expect(s).toContain('<PlaceScene>')
    expect(s).toContain('"Rue Cortot", "Rue Gabrielle"')
    expect(s).toContain('"Église Saint-Pierre"')
    expect(s).toContain('Place du Tertre, Paris')
    expect(s.length).toBeLessThan(1500)
    // A scene with no name in it says so by saying nothing: no empty list for a model to fill.
    expect(placeSection({ ...RUN, streets: [], buildings: [] }).includes('Streets it names')).toBe(false)
    expect(PLACE_CAP).toBe('place')
  })

  it('knows whether the page drew the place it was handed', () => {
    expect(drawsPlace(`<PlaceScene place="${HASH}" className="w-full" />`, HASH)).toBe(true)
    expect(drawsPlace(`<PlaceScene\n  colors={c}\n  place={"${HASH}"} />`, HASH)).toBe(true)
    expect(drawsPlace(`<PlaceScene place="${'b'.repeat(64)}" />`, HASH)).toBe(false)
    expect(drawsPlace(`<div>${HASH}</div>`, HASH)).toBe(false)
    expect(placesIn(`<PlaceScene place="${HASH}" /><PlaceScene place='${'b'.repeat(64)}' /><PlaceScene place="${HASH}" /><PlaceScene place="nope" />`)).toEqual([HASH, 'b'.repeat(64)])
  })
})

describe('an export', () => {
  it('writes the scenes its screens name into the component file, with the map’s notice', async () => {
    const { placeJsx, uiFiles } = await import('./export/snippets')
    const scene = { v: 1, name: 'Place du Marché', size: 300, buildings: [], roads: [], credit: '© OpenStreetMap contributors' }
    const file = placeJsx({ [HASH]: scene })
    expect(file).toContain('OpenStreetMap contributors')
    expect(file).toContain('Open Database Licence')
    expect(file).toContain(`"${HASH}"`)
    expect(file).toContain('window.MockyPlaces = Object.assign(window.MockyPlaces || {}, PLACES)')
    expect(file).toContain('PlaceScene')
    // No scene named, no data and no notice: the module alone.
    expect(placeJsx().includes('const PLACES')).toBe(false)
    const files = uiFiles({ places: { [HASH]: scene } })
    expect(files.find((f) => f.path === 'src/components/ui/place.jsx')?.content).toContain(HASH)
    expect(files.some((f) => f.path === 'src/components/ui/place.d.ts')).toBe(true)
  })
})
