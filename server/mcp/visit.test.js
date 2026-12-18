import { describe, it, expect } from 'vitest'
import { MAX_STOPS, planStops, visitViewport } from './visit.js'

const ys = (p) => planStops(p).map((s) => s.y)

describe('where a visit stops', () => {
  it('photographs a page that does not scroll once', () => {
    expect(ys({ height: 900, vh: 900 })).toEqual([0])
  })

  it('always ends at the bottom: a footer is part of the page', () => {
    for (const height of [950, 1700, 3000, 5918, 12_000, 30_000]) {
      const list = ys({ height, vh: 900 })
      expect(list[0], String(height)).toBe(0)
      expect(list.at(-1), String(height)).toBe(height - 900)
    }
  })

  it('leaves no hole between two stops until the page outgrows the limit', () => {
    const list = ys({ height: 9000, vh: 900 })
    list.slice(1).forEach((y, i) => expect(y - list[i]).toBeLessThanOrEqual(990))
    expect(ys({ height: 60_000, vh: 900 })).toHaveLength(MAX_STOPS)
  })

  it('sees a scroll-driven video at its start, on the way and at its end, however long', () => {
    for (const travel of [1800, 2250, 5400]) {
      const stops = planStops({ height: 900 + travel + 3000, vh: 900, pinned: [{ top: 900, bottom: 900 + travel }] })
      const through = stops.filter((s) => s.pinned !== null)
      expect(through[0]).toEqual({ y: 900, pinned: 0 })
      expect(through.at(-1)).toEqual({ y: 900 + travel, pinned: 1 })
      expect(through.length).toBeGreaterThanOrEqual(3)
      expect(through.length).toBeLessThanOrEqual(4)
      // In order, and never the same place twice.
      const list = stops.map((s) => s.y)
      expect(list).toEqual([...new Set(list)].sort((a, b) => a - b))
    }
  })

  it('reads a video that opens the page, and one that ends it', () => {
    expect(planStops({ height: 5000, vh: 900, pinned: [{ top: 0, bottom: 2000 }] })[0]).toEqual({ y: 0, pinned: 0 })
    expect(planStops({ height: 5000, vh: 900, pinned: [{ top: 2000, bottom: 4100 }] }).at(-1)).toEqual({ y: 4100, pinned: 1 })
  })

  it('merges stretches that overlap: a deck of stacked cards is one', () => {
    const stops = planStops({ height: 6000, vh: 900, pinned: [{ top: 900, bottom: 3600 }, { top: 1800, bottom: 3600 }, { top: 2700, bottom: 3600 }] })
    expect(stops.filter((s) => s.pinned === 0)).toHaveLength(1)
  })

  it('reads a page through the window its visitor has, whatever the frame on the canvas', () => {
    expect(visitViewport(1440, 6200, false)).toEqual({ width: 1440, height: 900 })
    expect(visitViewport(390, 4000, false)).toEqual({ width: 390, height: 844 })
    expect(visitViewport(794, 1123, true)).toEqual({ width: 794, height: 1123 })
  })
})

/**
 * A visit is laid out at the window it was asked for, in every Chrome.
 *
 * It used to shrink its pictures with a device scale factor under 1, and the
 * Chrome stable of CI's Ubuntu answered that by laying the PAGE out larger —
 * a 1280 × 900 window seen as ~1575 × 1108 CSS px, a screen past its
 * breakpoints, and a visit that stopped 209 px short of the foot. Chrome for
 * Testing does not, so the end-to-end test could not catch it everywhere: the
 * rule is held here, on the source, and the pictures are made small in the
 * browser instead (src/lib/visit.ts, `shotSize`).
 */
describe('the scale a visit is photographed at', () => {
  it('never asks the browser for less than one device pixel per CSS pixel', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(new URL('./visit.js', import.meta.url), 'utf8')
    const call = src.match(/await d\.open\(([^)]*)\)/)?.[1] ?? ''
    expect(call).not.toMatch(/scale/)
  })
})
