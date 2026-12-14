import { describe, expect, it } from 'vitest'
import React from 'react'
import { FigureSource } from '../../../../src/lib/capabilities/snippets/Figure.ts'
import { ISO_PLATE_MIN_PX, isoBounds, isoCarriers, isoExplosion, isoFrame, isoOrder, isoShapes, isoSolids, isoSpread, isoTones, isoView } from './iso.js'
import { ESPRESSO } from './isoFixtures.js'

/**
 * The `isoFigure` block is the page's technical figure drawn by the worker. The
 * worker cannot import the page's component, so its geometry is copied — and
 * this is what holds the copy to the original: the page's own source,
 * evaluated, asked the same questions on the same objects.
 */
const page = new Function(
  'React',
  `${FigureSource}\nreturn { solid: mockyIsoSolid, bounds: mockyIsoBounds, order: mockyIsoOrder, view: mockyIsoView, shapes: mockyIsoShapes, palette: mockyIsoPalette }`,
)(React)

/** A coffee grinder: a base, a body, a hopper, a lid and a knob — what a film would write. */
const GRINDER = {
  kind: 'isoFigure',
  solids: [
    { k: 'box', x: -8, y: -8, z: 0, w: 16, d: 16, h: 2, tone: 'dark' },
    { k: 'box', x: -6, y: -6, z: 2, w: 12, d: 12, h: 14, tone: 'body' },
    { k: 'box', x: -4, y: 6, z: 4, w: 8, d: 2, h: 6, tone: 'light', part: 'drawer' },
    { k: 'cyl', x: 0, y: 0, z: 16, w: 10, h: 8, tone: 'light', part: 'hopper' },
    { k: 'cyl', x: 0, y: 0, z: 24, w: 11, h: 1, tone: 'accent', part: 'lid' },
    { k: 'ball', x: 0, y: 0, z: 26, w: 2, tone: 'accent', part: 'lid' },
    { k: 'cyl', x: 6, y: 0, z: 10, w: 2, h: 5, axis: 'x', tone: 'dark', part: 'crank' },
  ],
  parts: [
    { id: 'lid', label: 'Couvercle', away: '+z' },
    { id: 'hopper', label: 'Trémie', away: '+z' },
    { id: 'drawer', label: 'Tiroir', away: '+y' },
    { id: 'crank', label: 'Manivelle', away: '+x' },
  ],
  look: 'plate',
  motion: 'explode',
  size: 'large',
}

/**
 * The same solids, as a page's `<IsoFigure solids>` would carry them — scaled
 * by `k`, because the page clamps every coordinate to its own ±40 grid and a
 * film's grid is ±200. A uniform scale changes the view's `k` and nothing the
 * drawing looks like, which is what the comparison below relies on.
 */
function pageSolids(block, k = 1) {
  const pt = (p) => [p.x * k, p.y * k, p.z * k]
  return block.solids.map((s) => {
    const base = { tone: s.tone, part: s.part }
    if (s.k === 'box') {
      return page.solid({
        ...base,
        k: 'box',
        at: pt(s),
        size: [s.w * k, (s.d ?? 1) * k, (s.h ?? 1) * k],
        slope: s.slope ? { to: s.slope.to, drop: s.slope.drop * k } : undefined,
        details: (s.details ?? []).map((d) => ({ ...d, rect: d.rect ? d.rect.map((v) => v / 100) : undefined })),
      })
    }
    if (s.k === 'cyl') return page.solid({ ...base, k: 'cyl', at: pt(s), r: (s.w / 2) * k, r2: s.cap !== undefined ? (s.cap / 2) * k : undefined, h: (s.h ?? 1) * k, axis: s.axis })
    if (s.k === 'ball') return page.solid({ ...base, k: 'ball', at: pt(s), r: (s.w / 2) * k })
    return page.solid({ ...base, k: 'rod', from: pt(s), to: pt(s.to), via: (s.via ?? []).map(pt), w: s.w * k })
  })
}

const geometry = (shapes) => shapes.map(({ d, c, r }) => ({ d, c: c?.map((v) => Math.round(v * 10) / 10), r: r === undefined ? undefined : Math.round(r * 10) / 10 }))

describe('the copy of the page’s figure', () => {
  const mine = isoSolids(GRINDER)
  const theirs = pageSolids(GRINDER)

  it('reads the film’s solids into the page’s own shape', () => {
    for (let i = 0; i < mine.length; i++) expect(isoBounds(mine[i])).toEqual(page.bounds(theirs[i]))
  })

  it('paints them in the same order, assembled and moved', () => {
    const o = [0, 0, 9]
    expect(isoOrder(mine.map((s) => isoBounds(s)))).toEqual(page.order(theirs.map((s) => page.bounds(s))))
    const moved = (list, bounds) => list.map((s) => bounds(s, s.part === 'lid' ? o : null))
    expect(isoOrder(moved(mine, isoBounds))).toEqual(page.order(moved(theirs, page.bounds)))
  })

  it('fits and draws every solid exactly as the page does', () => {
    const boxes = mine.map((s) => isoBounds(s))
    const a = isoView(boxes, 800, 600, 24, 40)
    const b = page.view(theirs.map((s) => page.bounds(s)), 800, 600, 24, 40)
    expect(a.k).toBeCloseTo(b.k, 9)
    expect(a.at(3, -2, 7)).toEqual(b.at(3, -2, 7))
    const pal = page.palette('#101014', '#f2f2f2', '#c6f432')
    for (let i = 0; i < mine.length; i++) {
      expect(geometry(isoShapes(mine[i], null, a, pal)), `solid ${i}`).toEqual(geometry(page.shapes(theirs[i], null, b, pal, 0)))
    }
  })
})

describe('the copy, on a figure with every kind of solid', () => {
  /**
   * The espresso machine carries all four solids, a slope, a tapered cup and
   * the five things a face can hold — the parts of the page's drawing the
   * first film version left out and came back "moche" without.
   */
  const K = 0.25
  const mine = isoSolids(ESPRESSO)
  const theirs = pageSolids(ESPRESSO, K)

  it('reads every solid, none dropped', () => {
    expect(mine.length).toBe(ESPRESSO.solids.length)
    expect(theirs.every(Boolean)).toBe(true)
    expect(new Set(mine.map((s) => s.k))).toEqual(new Set(['box', 'cyl', 'ball', 'rod']))
  })

  it('orders and draws them exactly as the page does', () => {
    const a = mine.map((s) => isoBounds(s))
    const b = theirs.map((s) => page.bounds(s))
    expect(isoOrder(a)).toEqual(page.order(b))
    const va = isoView(a, 900, 900, 20)
    const vb = page.view(b, 900, 900, 20)
    const pal = page.palette('#101014', '#f2f2f2', '#c6f432')
    for (let i = 0; i < mine.length; i++) {
      expect(geometry(isoShapes(mine[i], null, va, pal)), `solid ${i} (${mine[i].k})`).toEqual(geometry(page.shapes(theirs[i], null, vb, pal, 0)))
    }
  })
})

describe('the finish', () => {
  const pal = isoTones('#101014', '#f2f2f2', '#c6f432')

  /** What makes the drawing look made, and it must not depend on what the model wrote. */
  it('adds shadows, shades and catch-lights to plain boxes nobody detailed', () => {
    const plain = {
      kind: 'isoFigure',
      solids: [
        { k: 'box', x: 0, y: 0, z: 0, w: 60, d: 60, h: 2 },
        { k: 'box', x: 10, y: 10, z: 2, w: 40, d: 40, h: 40 },
      ],
      parts: [],
    }
    const bare = isoSolids(plain).flatMap((s) => isoShapes(s, null, isoView([isoBounds(s)], 900, 900, 20), pal))
    const { shapes } = isoFrame(plain, pal, 900, 900, 0)
    expect(shapes.length).toBeGreaterThan(bare.length * 3)
    expect(shapes.some((s) => s.blur)).toBe(true)
    expect(shapes.some((s) => s.shade)).toBe(true)
    // The big bare block gets its seam and screws; the plate its corner screws.
    expect(shapes.filter((s) => s.c).length).toBeGreaterThanOrEqual(12)
  })

  it('finds what each solid rests on', () => {
    const carriers = isoCarriers(isoSolids(ESPRESSO))
    // The body rests on the plinth; the plinth on nothing.
    expect(carriers[1]).toBe(0)
    expect(carriers[0]).toBe(-1)
  })

  it('draws the path each part travelled once the view opens, and none while it is shut', () => {
    const shut = isoFrame(ESPRESSO, pal, 900, 900, 0).shapes.filter((s) => s.dash)
    const open = isoFrame(ESPRESSO, pal, 900, 900, 1).shapes.filter((s) => s.dash)
    expect(shut).toEqual([])
    expect(open.length).toBe(ESPRESSO.parts.length)
  })
})

describe('the exploded view', () => {
  const solids = isoSolids(GRINDER)
  const offsets = isoExplosion(solids, GRINDER.parts)

  it('moves every listed part, along its own way, and nothing else', () => {
    expect(Object.keys(offsets).sort()).toEqual(['crank', 'drawer', 'hopper', 'lid'])
    expect(offsets.drawer[1]).toBeGreaterThan(0)
    expect(offsets.crank[0]).toBeGreaterThan(0)
    expect(offsets.lid[0]).toBe(0)
  })

  /** A stack opens like a stack: the lid, on top, travels further than the hopper under it. */
  it('ranks the parts leaving the same way, the outermost furthest', () => {
    expect(offsets.lid[2]).toBeGreaterThan(offsets.hopper[2])
    expect(offsets.hopper[2]).toBeGreaterThan(0)
  })

  it('opens, holds, and is whole where a loop or a scroll meets it again', () => {
    expect(isoSpread('explode', 0)).toBe(0)
    expect(isoSpread('explode', 1)).toBe(1)
    expect(isoSpread('assemble', 0)).toBe(1)
    expect(isoSpread('assemble', 1)).toBe(0)
    expect(isoSpread('breathe', 0)).toBe(0)
    expect(isoSpread('breathe', 0.5)).toBe(1)
    expect(isoSpread('breathe', 1)).toBe(0)
    expect(isoSpread('open', 0)).toBe(1)
    expect(isoSpread('closed', 1)).toBe(0)
    for (let t = 0; t < 1; t += 0.05) expect(isoSpread('explode', t + 0.05)).toBeGreaterThanOrEqual(isoSpread('explode', t))
  })

  /** Fitted once on both ends: the drawing never rescales while the parts travel. */
  it('keeps one scale across the whole scene', () => {
    const pal = isoTones('#101014', '#f2f2f2', '#c6f432')
    const ks = [0, 0.3, 0.7, 1].map((t) => isoFrame(GRINDER, pal, 900, 900, t).view.k)
    expect(new Set(ks).size).toBe(1)
  })
})

describe('the tones', () => {
  it('are mixed from the ground and the ink, never from a colour of their own', () => {
    const pal = isoTones('#101014', '#f2f2f2', '#c6f432')
    expect(pal.dark).toBe(true)
    expect(pal.tones.body.top).not.toBe(pal.tones.body.right)
    const paper = isoTones('#faf8f2', '#1a1a1a', '#d4351c')
    expect(paper.dark).toBe(false)
  })

  it('names a threshold a plate degrades below', () => {
    expect(ISO_PLATE_MIN_PX).toBeGreaterThan(0)
  })
})
