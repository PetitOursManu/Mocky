import { describe, expect, it } from 'vitest'
import { chosenFamilySection, readRanking } from './choose'
import { enforceChosenFamily } from './check'
import { findScreenVisuals } from './read'

const screen = (attrs: string) =>
  `export default function App() {\n  return <div className="p-8"><Visual ${attrs} doc={{ title: "Atelier", items: [{ label: "Découpe" }, { label: "Ponçage" }, { label: "Emballage" }] }} /></div>\n}`

describe('the diagram the person chose (G6)', () => {
  it('reads a ranking safely: offered families only, in order, once', () => {
    expect(readRanking({ families: [{ id: 'conveyor', p: 0.6 }, { id: 'custom' }, { id: 'nope' }, { id: 'conveyor' }, { id: 'gears', p: 'x' }] })).toEqual([
      { id: 'conveyor', p: 0.6 },
      { id: 'gears', p: null },
    ])
    expect(readRanking(null)).toEqual([])
  })

  it('tells the generation the family, and that only its objects may change', () => {
    const s = chosenFamilySection('conveyor')
    expect(s).toContain('<Visual family="conveyor">')
    expect(s).toMatch(/never another family, never `custom`/)
    expect(s).toMatch(/Set no `scene`/)
  })

  it('puts the chosen family back when the model wrote another, keeping its words', async () => {
    const out = await enforceChosenFamily(screen('family="hub" layout="around"'), 'conveyor')
    expect(out.changed).toBe(true)
    const [v] = await findScreenVisuals(out.code)
    expect(v.family).toBe('conveyor')
    expect(v.doc?.items.map((i) => i.label)).toEqual(['Découpe', 'Ponçage', 'Emballage'])
  })

  it('turns a diagram drawn from scratch into the chosen one, and takes its scene off', async () => {
    const out = await enforceChosenFamily(screen(`family="custom" layout="branches" scene="<rect width='100' height='100'/>"`), 'bridge')
    const [v] = await findScreenVisuals(out.code)
    expect([v.family, v.layout, v.scene]).toEqual(['bridge', null, null])
  })

  it('leaves a page that already draws it alone, and says when there is no diagram at all', async () => {
    const ok = screen('family="conveyor"')
    expect(await enforceChosenFamily(ok, 'conveyor')).toEqual({ code: ok, changed: false, missing: false })
    expect((await enforceChosenFamily('export default function App() { return <div /> }', 'conveyor')).missing).toBe(true)
  })
})
