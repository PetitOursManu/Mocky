import { describe, expect, it } from 'vitest'
import { renderedFindingsFrom, RENDER_RULES } from './renderedChecks'

const empty = { overflow: { page: 0, items: [] }, overlaps: [], contrast: [] }

describe('what a rendered Libre screen measures, as findings (ADR 002, phase 4)', () => {
  it('finds nothing on a clean render, and nothing for rounding', () => {
    expect(renderedFindingsFrom(empty)).toEqual([])
    expect(
      renderedFindingsFrom({ ...empty, overflow: { page: 3, items: [{ selector: 'p', tag: 'P', kind: 'outside', px: 2, text: 'x', cls: '' }] } }),
    ).toEqual([])
  })

  it('names what is cut, what overlaps and what is unreadable, under fixed rule ids', () => {
    const f = renderedFindingsFrom({
      overflow: { page: 120, items: [{ selector: 'h1', tag: 'H1', kind: 'outside', px: 84, text: 'Grand titre', cls: '' }] },
      overlaps: [{ a: 'Bienvenue', b: 'Découvrir' }],
      contrast: [{ text: 'Réserver', ratio: 2.14, need: 4.5 }],
    })
    expect(f.map((x) => x.rule)).toEqual([...RENDER_RULES])
    expect(f.every((x) => x.disposition === 'enforce' && x.source === 'mocky')).toBe(true)
    expect(f[0].description).toContain('“Grand titre” by 84 px')
    expect(f[0].description).toContain('scrolls 120 px sideways')
    expect(f[1].description).toContain('“Bienvenue” over “Découvrir”')
    expect(f[2].description).toContain('“Réserver” at 2.1:1 (needs 4.5:1)')
  })

  it('says nothing about contrast it did not measure', () => {
    expect(renderedFindingsFrom({ ...empty, contrast: null })).toEqual([])
  })
})
