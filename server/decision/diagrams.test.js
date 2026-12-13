import { describe, expect, it } from 'vitest'
import { DIAGRAM_PROPOSALS, DRAWING_FLOOR, DRAWING_IDS, DRAWING_SUPPORT, diagramInputFrom, diagramQuestions, drawingsFor, rankDiagrams, rankedDrawings } from './diagrams.js'
import { VISUAL_OFFERED_IDS } from '../mcp/visual-families.js'

const fake = (available, answers) => ({ available, engines: () => [available], decide: async () => answers })

describe('the diagrams a request could be drawn as (G6)', () => {
  it('asks Jev one choice over the catalogue, a text model three', () => {
    expect(diagramQuestions('jev').map((q) => q.id)).toEqual(['diagram', 'drawing'])
    expect(diagramQuestions('llm').map((q) => q.id)).toEqual(['diagram', 'diagram_second', 'diagram_third', 'drawing'])
    // Never the made-to-measure family: the model no longer draws one of its own.
    expect(Object.keys(diagramQuestions('jev')[0].options)).not.toContain('custom')
    expect(Object.keys(diagramQuestions('jev')[0].options)).toEqual(VISUAL_OFFERED_IDS)
  })

  it('ranks by the decision model’s probabilities, its answer first', async () => {
    // `hub` and `tiles` were retired on 2026-12-13: a decision model that still names one is not followed.
    const probabilities = { conveyor: 0.5, gears: 0.2, factory: 0.15, chain: 0.1, hub: 0.04, venn: 0.03, ring: 0.01, radar: 0.005, tiles: 0.0001 }
    const out = await rankDiagrams({ text: 'De la planche au meuble', lang: 'fr' }, { decider: fake('jev', { diagram: { type: 'choice', value: 'conveyor', probabilities } }) })
    expect(out.families.map((f) => f.id)).toEqual(['conveyor', 'gears', 'factory', 'chain', 'venn', 'ring'])
    expect(out.families).toHaveLength(DIAGRAM_PROPOSALS)
    expect(out.families[0].p).toBe(0.5)
  })

  it('keeps a text model’s three answers in order, without repeats or strangers', async () => {
    const answers = {
      diagram: { type: 'choice', value: 'bridge' },
      diagram_second: { type: 'choice', value: 'bridge' },
      diagram_third: { type: 'choice', value: 'umbrella' },
    }
    const out = await rankDiagrams({ text: 'Nos partenaires', lang: 'fr' }, { decider: fake('llm', answers) })
    expect(out.families).toEqual([{ id: 'bridge', p: null }, { id: 'umbrella', p: null }])
  })

  it('answers nothing rather than guessing', async () => {
    expect((await rankDiagrams({ text: '', lang: 'fr' }, { decider: fake('jev', {}) })).families).toEqual([])
    expect((await rankDiagrams({ text: 'x', lang: 'fr' }, { decider: { available: null } })).families).toEqual([])
    expect(diagramInputFrom({ text: '  a\n b ', lang: 'xx', screenType: 'visual' })).toEqual({ lang: 'fr', text: 'a b', screenType: 'visual' })
  })
})

/**
 * The worked drawings (2026-12-13): a diagram to operate, a technical figure, a
 * pop-up card, a neighbourhood plan — proposed by the same call, before the
 * catalogue's families, and only when they are the right drawing.
 */
describe('the worked drawings a request could be drawn as', () => {
  const drawing = (q) => q.find((x) => x.id === 'drawing')

  it('offers a web page all four, and paper only the ones that are complete as a still', () => {
    expect(drawingsFor('web')).toEqual(DRAWING_IDS)
    expect(drawingsFor(undefined)).toEqual(DRAWING_IDS)
    expect(drawingsFor('print')).toEqual(['figure', 'place'])
    for (const id of DRAWING_IDS) expect(['web', 'both'], id).toContain(DRAWING_SUPPORT[id])
    expect(Object.keys(drawing(diagramQuestions('jev', 'print')).options)).toEqual(['figure', 'place', 'none'])
    expect(Object.keys(drawing(diagramQuestions('llm', 'web')).options)).toEqual([...DRAWING_IDS, 'none'])
  })

  it('proposes none when the decision says a plain diagram says it better', async () => {
    const answers = { diagram: { type: 'choice', value: 'conveyor', probabilities: { conveyor: 0.9 } }, drawing: { type: 'choice', value: 'none', probabilities: { none: 0.7, play: 0.2, figure: 0.1 } } }
    const out = await rankDiagrams({ text: 'Le programme du festival', lang: 'fr' }, { decider: fake('jev', answers) })
    expect(out.drawings).toEqual([])
    expect(out.families[0].id).toBe('conveyor')
  })

  it('ranks them by the decision’s probabilities, and leaves out what has no real share', () => {
    const answer = { type: 'choice', value: 'figure', probabilities: { figure: 0.6, play: 0.25, none: 0.1, popup: DRAWING_FLOOR / 2, place: 0.01 } }
    expect(rankedDrawings(answer, 'web')).toEqual([{ id: 'figure', p: 0.6 }, { id: 'play', p: 0.25 }])
    // On paper a drawing that must be handled is not a proposal, whatever its share.
    expect(rankedDrawings(answer, 'print')).toEqual([{ id: 'figure', p: 0.6 }])
  })

  it('takes a text model’s one answer, and nothing from a stranger', () => {
    expect(rankedDrawings({ type: 'choice', value: 'popup' }, 'web')).toEqual([{ id: 'popup', p: null }])
    expect(rankedDrawings({ type: 'choice', value: 'popup' }, 'print')).toEqual([])
    expect(rankedDrawings({ type: 'choice', value: 'none' }, 'web')).toEqual([])
    expect(rankedDrawings({ type: 'choice', value: 'hologram' }, 'web')).toEqual([])
    expect(rankedDrawings(undefined, 'web')).toEqual([])
  })

  it('tells the decision where the screen goes, when the caller knows', async () => {
    let seen = null
    const decider = { available: 'jev', engines: () => ['jev'], decide: async (req) => ((seen = req), {}) }
    await rankDiagrams(diagramInputFrom({ text: 'La pompe', support: 'print' }), { decider })
    expect(seen.state.goesTo).toMatch(/paper/)
    expect(Object.keys(drawing(seen.questions).options)).not.toContain('play')
    await rankDiagrams(diagramInputFrom({ text: 'La pompe', support: 'holo' }), { decider })
    expect(seen.state.goesTo).toBeUndefined()
    expect((await rankDiagrams({ text: '', lang: 'fr' }, { decider })).drawings).toEqual([])
  })
})
