import { describe, expect, it } from 'vitest'
import { filmPlacementInstruction, placementCapability } from './filmPlacement'

const scroll = { mode: 'scroll' as const, base: 'https://mocky.test/api/videos/abc123', frames: 96, hash: 'abc123', brief: 'Le moulin se démonte.' }
const loop = { mode: 'loop' as const, src: 'https://mocky.test/api/video/def456', brief: 'Le moulin se démonte.' }

describe('filmPlacementInstruction', () => {
  it('quotes the scroll sequence’s exact values and names its component', () => {
    const text = filmPlacementInstruction(scroll)
    expect(text).toContain('<ScrollSequence base="https://mocky.test/api/videos/abc123" frames={96}')
    // A film whose length nobody gave is scrolled through over the three screens it always was;
    // a short one over less — a hero's film that still cost three screens was not short.
    expect(text).toContain('frames={96} height={300}>')
    expect(filmPlacementInstruction({ ...scroll, seconds: 7 })).toContain('frames={96} height={210}>')
    expect(filmPlacementInstruction({ ...scroll, seconds: 5 })).toContain('frames={96} height={150}>')
    expect(text).toMatch(/`height` is how long the visitor scrolls through it/)
    // In the hero's place, the header kept first; the buttons after it, since the overlay takes no clicks.
    expect(text).toMatch(/IN PLACE OF THE HERO/)
    expect(text).toMatch(/header or navigation bar, which stays first/)
    expect(text).toMatch(/buttons and links of the hero go in a short block right AFTER the sequence/)
    // The component centres its children, and the film's subject is in its middle.
    expect(text).toContain('flex h-full w-full flex-col justify-end')
    expect(text).toMatch(/lower left/)
    expect(text).toMatch(/never across the middle of the frame/)
    // A rendered test: the headline turned light, its olive accent word did not.
    expect(text).toMatch(/lightest colour, an accent word included/)
  })

  it('quotes the looping film’s exact src and names its component', () => {
    const text = filmPlacementInstruction(loop)
    expect(text).toContain('<MotionFilm src="https://mocky.test/api/video/def456"')
    expect(text).not.toContain('ScrollSequence')
  })

  it('asks for what the film replaces to be DELETED, and the rest kept', () => {
    for (const p of [scroll, loop]) {
      const text = filmPlacementInstruction(p)
      expect(text).toMatch(/REPLACE, do not add beside/)
      expect(text).toMatch(/DELETED/)
      expect(text).toMatch(/Keep every word of the page/)
      expect(text).toContain('Le moulin se démonte.')
    }
  })

  it('loads the capability of the component it names', () => {
    expect(placementCapability(scroll)).toBe('scrollvideo')
    expect(placementCapability(loop)).toBe('motionfilm')
  })
})
