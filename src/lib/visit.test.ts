import { describe, it, expect } from 'vitest'
import { SHOT_MAX_WIDTH, shotSize } from './visit'

// The runner photographs a visit at one device pixel per CSS pixel
// (server/mcp/visit.js says why); the sheet the model reads makes it small.
describe('a capture on the sheet', () => {
  it('keeps a narrow capture as it is', () => {
    expect(shotSize(390, 844)).toEqual({ w: 390, h: 844 })
    expect(shotSize(SHOT_MAX_WIDTH, 700)).toEqual({ w: SHOT_MAX_WIDTH, h: 700 })
  })

  it('brings a desktop capture down to the width it used to be photographed at, in proportion', () => {
    expect(shotSize(1280, 900)).toEqual({ w: 1040, h: 731 })
    expect(shotSize(1440, 900)).toEqual({ w: 1040, h: 650 })
  })

  it('never answers a size of nothing', () => {
    expect(shotSize(0, 0)).toEqual({ w: 1, h: 1 })
  })
})
