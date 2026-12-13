import { describe, expect, it } from 'vitest'
import { DIAGRAM_PROPOSALS, diagramInputFrom, diagramQuestions, rankDiagrams } from './diagrams.js'
import { VISUAL_OFFERED_IDS } from '../mcp/visual-families.js'

const fake = (available, answers) => ({ available, engines: () => [available], decide: async () => answers })

describe('the diagrams a request could be drawn as (G6)', () => {
  it('asks Jev one choice over the catalogue, a text model three', () => {
    expect(diagramQuestions('jev').map((q) => q.id)).toEqual(['diagram'])
    expect(diagramQuestions('llm').map((q) => q.id)).toEqual(['diagram', 'diagram_second', 'diagram_third'])
    // Never the made-to-measure family: the model no longer draws one of its own.
    expect(Object.keys(diagramQuestions('jev')[0].options)).not.toContain('custom')
    expect(Object.keys(diagramQuestions('jev')[0].options)).toEqual(VISUAL_OFFERED_IDS)
  })

  it('ranks by the decision model’s probabilities, its answer first', async () => {
    // `hub` and `tiles` were retired on 2026-12-13: a decision model that still names one is not followed.
    const probabilities = { conveyor: 0.5, gears: 0.2, factory: 0.15, chain: 0.1, hub: 0.04, venn: 0.03, wheel: 0.01, ring: 0.005, tiles: 0.0001 }
    const out = await rankDiagrams({ text: 'De la planche au meuble', lang: 'fr' }, { decider: fake('jev', { diagram: { type: 'choice', value: 'conveyor', probabilities } }) })
    expect(out.families.map((f) => f.id)).toEqual(['conveyor', 'gears', 'factory', 'chain', 'venn', 'wheel'])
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
