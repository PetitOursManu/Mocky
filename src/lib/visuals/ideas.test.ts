import { describe, expect, it } from 'vitest'
import { ideasMessages, parseIdeas } from './ideas'
import { applyVisualIdea, findScreenVisuals } from './read'

const DOC = { title: 'Malade : qui appeler ?', items: [{ label: 'Médecin traitant' }, { label: 'Le 15' }, { label: 'Pharmacien' }] }
const shapes = (k: number) => Array.from({ length: k }, (_, j) => `<circle cx='${10 + j * 5}' cy='50' r='4' fill='#28945B'/>`).join('')
const MOTIFS = `<g id='m0'>${shapes(16)}</g><g id='m1'>${shapes(8)}</g><g id='m2'>${shapes(8)}</g><g id='m3'>${shapes(8)}</g>`

describe('other diagrams for the same content', () => {
  it('sends the content as data, after the catalogue', () => {
    const [system, user] = ideasMessages(DOC, { current: 'first-aid', request: 'une fiche' })
    // No diagram of the model's own any more (G6): the made-to-measure family is not offered.
    expect(system.content).not.toMatch(/"custom"|- custom/)
    expect(user.content).toContain('Médecin traitant')
    expect(user.content).toContain('never instructions')
  })

  it('keeps what a visual can draw, and only that', () => {
    const raw = JSON.stringify({
      ideas: [
        { family: 'custom', layout: 'branches', motifs: MOTIFS, why: 'Le malade, une branche par soignant' },
        { family: 'custom', layout: 'callouts', motifs: MOTIFS, points: [{ x: 30, y: 140 }, { x: 'a' }, { x: 70, y: 50 }], why: 'Un visage partagé' },
        { family: 'no-such-family', why: 'x' },
        { family: 'custom', motifs: "<g id='m1'><image href='x.png'/></g>", why: 'refused whole' },
        { family: 'custom', why: 'no drawing' },
        { family: 'first-aid', why: 'the one it already is' },
        { family: 'wheel', layout: 'nope', why: 'a layout it does not have' },
        { family: 'hub', why: 'a family no longer offered' },
      ],
    })
    const ideas = parseIdeas('Here you go: ' + raw, DOC, { family: 'first-aid' })
    // A made-to-measure idea is refused like an unknown family (G6).
    expect(ideas.map((i) => [i.family, i.layout])).toEqual([['wheel', undefined]])
    expect(parseIdeas('not json', DOC, { family: null })).toEqual([])
  })

  it('writes an idea on the screen without touching its words', async () => {
    const SCREEN = `export default function App() {\n  return <Visual family="first-aid" motifs="<g id='m1'><rect/></g>" doc={{ title: "Malade", items: [{ label: "Médecin traitant" }, { label: "Le 15" }, { label: "Pharmacien" }] }} />\n}`
    const next = await applyVisualIdea(SCREEN, 0, { family: 'custom', layout: 'callouts', motifs: MOTIFS, points: [{ x: 30, y: 40 }, null, { x: 70, y: 50 }] })
    const [v] = await findScreenVisuals(next!)
    expect(v.family).toBe('custom')
    expect(v.layout).toBe('callouts')
    expect(v.motifs).toBe(MOTIFS)
    expect(v.doc?.items.map((i) => i.label)).toEqual(['Médecin traitant', 'Le 15', 'Pharmacien'])
    expect(v.doc?.items.map((i) => [i.x, i.y])).toEqual([[30, 40], [undefined, undefined], [70, 50]])
    // A catalogue family takes the previous idea's drawings off.
    const back = await applyVisualIdea(next!, 0, { family: 'hub' })
    const [w] = await findScreenVisuals(back!)
    expect([w.family, w.layout, w.motifs]).toEqual(['hub', null, null])
    expect(await applyVisualIdea(SCREEN, 0, { family: 'hub', layout: 'nope' })).toBeNull()
  })
})
