import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { FigureSource } from './Figure'
import { FIGURE_BOUNDS } from '../../figures'

/**
 * `<IsoFigure>` from the very string the preview prepends: what hides what,
 * the fit, the tones taken from the page, what a model's list is read as, and
 * the states of the card. Renders were looked at in the kit lab; what can be
 * proved is proved here.
 */

type Box = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
type Pt = [number, number]
type Shape = { d?: string; c?: Pt; r?: number; fill?: string; stroke?: string; face?: string; mark?: boolean }
type View = { k: number; at: (x: number, y: number, z?: number) => Pt }
type Tone = { top: string; left: string; right: string; deep: string }
type Palette = { dark: boolean; line: string; accent: string; tones: Record<string, Tone> }

const lib = new Function(
  'React',
  `${FigureSource}\nreturn { IsoFigure: IsoFigure, order: mockyIsoOrder, view: mockyIsoView, bounds: mockyIsoBounds, solid: mockyIsoSolid, solids: mockyIsoSolids, parts: mockyIsoParts, control: mockyIsoControl, readout: mockyIsoReadout, palette: mockyIsoPalette, shapes: mockyIsoShapes, rgb: mockyIsoRgb, lum: mockyIsoLum, hull: mockyIsoHull };`,
)(React) as {
  IsoFigure: React.FC<Record<string, unknown>>
  order: (boxes: Box[]) => number[]
  view: (boxes: Box[], W: number, H: number, pad: number, padTop?: number) => View
  bounds: (solid: unknown, off?: number[] | null) => Box
  solid: (raw: unknown) => Record<string, unknown> | null
  solids: (list: unknown) => Record<string, unknown>[]
  parts: (list: unknown) => { id: string; label: string; detail: string }[]
  control: (raw: unknown) => Record<string, unknown> | null
  readout: (control: unknown, v: number, comma?: boolean) => string
  palette: (ground: string, ink: string, accent?: string) => Palette
  shapes: (solid: unknown, off: number[] | null, view: View, pal: Palette, turn?: number) => Shape[]
  rgb: (c: unknown) => number[] | null
  lum: (c: string) => number
  hull: (pts: Pt[]) => Pt[]
}

const box = (x: number, y: number, z: number, w: number, d: number, h: number): Box => ({ x0: x, x1: x + w, y0: y, y1: y + d, z0: z, z1: z + h })
const before = (order: number[], a: number, b: number) => order.indexOf(a) < order.indexOf(b)

describe('what hides what', () => {
  it('paints a tall thin part before the long low one standing in front of it', () => {
    // Sorting by the centre's depth puts the long part first — and the post is then drawn over it.
    const post = box(0, 0, 0, 1, 1, 10), rail = box(2, -5, 0, 1, 10, 1)
    expect(before(lib.order([post, rail]), 0, 1)).toBe(true)
    expect(before(lib.order([rail, post]), 1, 0)).toBe(true)
  })

  it('paints what carries before what it carries, and the far side before the near one', () => {
    const plate = box(0, 0, 0, 10, 10, 1), block = box(4, 4, 1, 2, 2, 3), cap = box(4.5, 4.5, 4, 1, 1, 0.5)
    const far = box(0, 0, 1, 1, 1, 2), near = box(8, 8, 1, 1, 1, 2)
    const order = lib.order([cap, near, block, far, plate])
    expect(order[0]).toBe(4)
    expect(before(order, 2, 0)).toBe(true)
    expect(before(order, 3, 1)).toBe(true)
  })

  it('names every solid once, whatever they do to each other', () => {
    // Three boxes that each hide the next, and two that run through each other: no order exists, and it must not hang.
    const ring = [box(0, 2, 0, 6, 1, 1), box(2, 0, 0.5, 1, 6, 1), box(0, 0, 0, 3, 3, 3), box(1, 1, 1, 3, 3, 3)]
    expect(lib.order(ring).slice().sort()).toEqual([0, 1, 2, 3])
    expect(lib.order([])).toEqual([])
  })
})

describe('the fit', () => {
  it('holds every corner of the object inside the plot, with the room asked for at the top', () => {
    const boxes = [box(0, 0, 0, 16, 10, 1), box(7, 4, 1, 2, 2, 12)]
    const view = lib.view(boxes, 800, 500, 30, 60)
    for (const b of boxes) {
      for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) {
        const [sx, sy] = view.at(x, y, z)
        expect(sx).toBeGreaterThanOrEqual(30 - 0.5)
        expect(sx).toBeLessThanOrEqual(770 + 0.5)
        expect(sy).toBeGreaterThanOrEqual(60 - 0.5)
        expect(sy).toBeLessThanOrEqual(470 + 0.5)
      }
    }
  })

  it('sends heights straight up and keeps the three axes at one scale', () => {
    const view = lib.view([box(0, 0, 0, 10, 10, 10)], 600, 600, 20)
    const o = view.at(0, 0, 0)
    const up = view.at(0, 0, 1), east = view.at(1, 0, 0), south = view.at(0, 1, 0)
    expect(up[0]).toBeCloseTo(o[0])
    expect(o[1] - up[1]).toBeCloseTo(view.k)
    expect(Math.hypot(east[0] - o[0], east[1] - o[1])).toBeCloseTo(view.k)
    expect(Math.hypot(south[0] - o[0], south[1] - o[1])).toBeCloseTo(view.k)
    // x to the lower right, y to the lower left.
    expect(east[0]).toBeGreaterThan(o[0])
    expect(south[0]).toBeLessThan(o[0])
    expect(east[1]).toBeGreaterThan(o[1])
  })

  it('draws an empty figure without dividing by nothing', () => {
    const view = lib.view([], 400, 300, 10)
    expect(Number.isFinite(view.k)).toBe(true)
    expect(view.at(0, 0, 0).every(Number.isFinite)).toBe(true)
  })
})

describe('the tones, taken from the page', () => {
  it('lights the top most and the +x face least, on a dark page and on paper alike', () => {
    for (const [ground, ink] of [['#0b0b0c', '#e5e7eb'], ['#ffffff', '#111827'], ['#f6efe2', '#2b2118']] as const) {
      const pal = lib.palette(ground, ink, '#f59e0b')
      for (const tone of ['body', 'light', 'dark']) {
        const t = pal.tones[tone]
        expect(lib.lum(t.top), `${ground} ${tone}`).toBeGreaterThan(lib.lum(t.left))
        expect(lib.lum(t.left), `${ground} ${tone}`).toBeGreaterThan(lib.lum(t.right))
        expect(lib.lum(t.right), `${ground} ${tone}`).toBeGreaterThan(lib.lum(t.deep))
      }
    }
  })

  it('is dark on a dark page and ink on paper on a light one', () => {
    const night = lib.palette('#0b0b0c', '#e5e7eb'), paper = lib.palette('#ffffff', '#111827')
    expect(night.dark).toBe(true)
    expect(paper.dark).toBe(false)
    // On paper a top is all but the paper itself: the drawing is its line, not a flood of ink.
    expect(lib.lum(paper.tones.body.top)).toBeGreaterThan(0.9)
    expect(lib.lum(night.tones.body.top)).toBeLessThan(0.5)
    // The line is what is seen first, on both.
    expect(Math.abs(lib.lum(paper.line) - 1)).toBeGreaterThan(0.6)
    expect(lib.lum(night.line)).toBeGreaterThan(0.4)
  })

  it('has one accent, and falls back on the ink when it is given none it can read', () => {
    expect(lib.palette('#ffffff', '#111827', '#F59E0B').tones.accent.left).toBe('#f59e0b')
    expect(lib.palette('#ffffff', '#111827', 'tomato').accent).toBe('#111827')
  })

  it('reads a colour as the page states it, and nothing through a transparent one', () => {
    expect(lib.rgb('#abc')).toEqual([170, 187, 204])
    expect(lib.rgb('rgb(12, 34, 56)')).toEqual([12, 34, 56])
    expect(lib.rgb('rgba(12, 34, 56, 1)')).toEqual([12, 34, 56])
    expect(lib.rgb('rgb(12 34 56 / 80%)')).toEqual([12, 34, 56])
    expect(lib.rgb('rgba(0, 0, 0, 0)')).toBeNull()
    expect(lib.rgb('oklch(0.7 0.1 200)')).toBeNull()
    expect(lib.rgb(undefined)).toBeNull()
  })
})

describe('what the model wrote, read tolerantly', () => {
  it('draws only the closed vocabulary, and never a solid of no size', () => {
    expect(lib.solid({ k: 'box', at: [0, 0, 0], size: [2, 3, 1] })).toMatchObject({ k: 'box', tone: 'body', part: '' })
    expect(lib.solid({ k: 'cyl', at: [1, 1, 0], r: 1, h: 2, axis: 'q', tone: 'accent' })).toMatchObject({ k: 'cyl', axis: 'z', r2: 1, tone: 'accent' })
    expect(lib.solid({ k: 'ball', at: [0, 0, 1], r: 1 })).toMatchObject({ k: 'ball' })
    expect(lib.solid({ k: 'rod', from: [0, 0, 0], to: [0, 0, 4], via: [[1, 0, 2], 'x'] })).toMatchObject({ k: 'rod', pts: [[0, 0, 0], [1, 0, 2], [0, 0, 4]] })
    for (const bad of [null, 'box', { k: 'pyramid', at: [0, 0, 0] }, { k: 'box', at: [0, 0, 0], size: [2, 0, 1] }, { k: 'box', at: [0, 0], size: [1, 1, 1] }, { k: 'cyl', at: [0, 0, 0], r: -1, h: 2 }, { k: 'box', at: [0, NaN, 0], size: [1, 1, 1] }]) {
      expect(lib.solid(bad), JSON.stringify(bad)).toBeNull()
    }
  })

  it('keeps coordinates on the grid and the list within its bound', () => {
    const s = lib.solid({ k: 'box', at: [9999, 0, 0], size: [1, 1, 1] }) as { at: number[] }
    expect(s.at[0]).toBe(FIGURE_BOUNDS.grid)
    const many = Array.from({ length: FIGURE_BOUNDS.solids + 40 }, (_, i) => ({ k: 'box', at: [i % 10, 0, 0], size: [1, 1, 1] }))
    expect(lib.solids(many)).toHaveLength(FIGURE_BOUNDS.solids)
    expect(lib.solids('nothing')).toEqual([])
  })

  it('reads a slope, and what is drawn on a face, or leaves them out', () => {
    const s = lib.solid({ k: 'box', at: [0, 0, 0], size: [4, 4, 4], slope: { to: '+x', drop: 99 }, details: [{ face: 'left', kind: 'grille', n: 5 }, { face: 'back', kind: 'panel' }, { face: 'top', kind: 'stars' }, { face: 'top', kind: 'dots', rect: [0.5, 0.5, 0.2, 0.9] }] }) as { slope: { drop: number }; details: unknown[] }
    expect(s.slope.drop).toBe(4)
    expect(s.details).toHaveLength(1)
    expect((lib.solid({ k: 'box', at: [0, 0, 0], size: [1, 1, 1], slope: { to: 'up' } }) as { slope: unknown }).slope).toBeNull()
  })

  it('names parts once each, by an id and a label', () => {
    expect(lib.parts([{ id: 'a', label: 'Base' }, { id: 'a', label: 'Again' }, { id: 'b' }, { label: 'No id' }, { id: 'c', label: 'Cap', detail: 'Moves down.' }])).toEqual([
      { id: 'a', label: 'Base', detail: '' },
      { id: 'c', label: 'Cap', detail: 'Moves down.' },
    ])
    expect(lib.parts(Array.from({ length: 20 }, (_, i) => ({ id: `p${i}`, label: `P${i}` })))).toHaveLength(FIGURE_BOUNDS.parts)
  })

  it('says the control’s real quantity, never the fraction', () => {
    const slide = lib.control({ kind: 'slide', part: 'plunger', move: [0, 0, -2], readout: { from: 0, to: 10, unit: 'mm', decimals: 1, label: 'reads' } })
    expect(lib.readout(slide, 0)).toBe('reads · 0.0 mm')
    expect(lib.readout(slide, 0.5)).toBe('reads · 5.0 mm')
    expect(lib.readout(slide, 0.5, true)).toBe('reads · 5,0 mm')
    const press = lib.control({ kind: 'press', part: 'cap', move: [0, 0, -1], states: ['open · 0 A', 'closed · 0.3 A'] })
    expect(lib.readout(press, 0)).toBe('open · 0 A')
    expect(lib.readout(press, 1)).toBe('closed · 0.3 A')
    expect(lib.readout(null, 0.3)).toBe('')
    for (const bad of [null, { kind: 'shake', part: 'a' }, { kind: 'slide' }]) expect(lib.control(bad)).toBeNull()
  })
})

describe('the shapes of a solid', () => {
  const pal = lib.palette('#ffffff', '#111827', '#f59e0b')
  const view = lib.view([box(0, 0, 0, 10, 10, 10)], 600, 600, 20)
  const shapes = (raw: unknown, turn = 0) => lib.shapes(lib.solid(raw), null, view, pal, turn)

  it('draws the three faces a visitor sees, the top last', () => {
    const faces = shapes({ k: 'box', at: [0, 0, 0], size: [4, 3, 2] }).map((s) => s.face)
    expect(faces).toEqual(['right', 'left', 'top'])
    const s = shapes({ k: 'box', at: [0, 0, 0], size: [4, 3, 2] })
    expect(s[0].fill).toBe(pal.tones.body.right)
    expect(s[1].fill).toBe(pal.tones.body.left)
    expect(s[2].fill).toBe(pal.tones.body.top)
    expect(s.every((x) => x.stroke === pal.line && !/NaN/.test(x.d!))).toBe(true)
  })

  it('does not draw a top that has turned its back, nor a wall of no height', () => {
    // A ramp that rises towards the visitor faster than it runs is seen from behind.
    expect(shapes({ k: 'box', at: [0, 0, 0], size: [1, 4, 6], slope: { to: '-x', drop: 6 } }).some((s) => s.face === 'top')).toBe(false)
    expect(shapes({ k: 'box', at: [0, 0, 0], size: [8, 4, 2], slope: { to: '-x', drop: 2 } }).some((s) => s.face === 'top')).toBe(true)
    // A full ramp down to the ground on the +x side has no +x wall left.
    expect(shapes({ k: 'box', at: [0, 0, 0], size: [4, 4, 2], slope: { to: '+x', drop: 2 } }).some((s) => s.face === 'right')).toBe(false)
  })

  it('draws what a face carries on that face, in the recess tone or the accent', () => {
    const s = shapes({ k: 'box', at: [0, 0, 0], size: [6, 6, 4], details: [{ face: 'left', kind: 'panel', accent: true }, { face: 'top', kind: 'dots', n: 3, m: 2 }, { face: 'right', kind: 'grille', n: 4 }] })
    expect(s.filter((x) => x.fill === pal.accent)).toHaveLength(1)
    expect(s.filter((x) => x.c)).toHaveLength(6)
    expect(s.filter((x) => x.c).every((x) => x.fill === pal.tones.body.deep && x.r! >= 1)).toBe(true)
    expect(s.filter((x) => !x.fill && x.stroke === pal.line)).toHaveLength(4)
  })

  it('gives a standing cylinder two tones, a top, and a mark that turns', () => {
    const still = shapes({ k: 'cyl', at: [5, 5, 0], r: 2, h: 3, mark: true })
    expect(still[0].fill).toBe(pal.tones.body.left)
    expect(still[1].fill).toBe(pal.tones.body.right)
    expect(still.find((s) => s.face === 'top')!.fill).toBe(pal.tones.body.top)
    const mark = still.find((s) => s.mark)!
    expect(mark.stroke).toBe(pal.accent)
    expect(shapes({ k: 'cyl', at: [5, 5, 0], r: 2, h: 3, mark: true }, Math.PI / 2).find((s) => s.mark)!.d).not.toBe(mark.d)
    // A cone has no top to draw a mark on.
    expect(shapes({ k: 'cyl', at: [5, 5, 0], r: 2, r2: 0, h: 3, mark: true }).some((s) => s.face === 'top' || s.mark)).toBe(false)
  })

  it('draws a lying cylinder as the outline round its two ends, and the end that faces the visitor', () => {
    const x = shapes({ k: 'cyl', at: [1, 5, 2], r: 1, h: 6, axis: 'x' })
    expect(x).toHaveLength(2)
    expect(x[1].fill).toBe(pal.tones.body.right)
    expect(shapes({ k: 'cyl', at: [5, 1, 2], r: 1, h: 6, axis: 'y' })[1].fill).toBe(pal.tones.body.left)
    const square: Pt[] = [[0, 0], [2, 0], [2, 2], [0, 2], [1, 1]]
    expect(lib.hull(square)).toHaveLength(4)
  })

  it('moves a solid by the offset it is given, shape for shape', () => {
    const solid = lib.solid({ k: 'box', at: [2, 2, 2], size: [2, 2, 2] })
    const moved = lib.shapes(solid, [0, 0, -1], view, pal)
    const there = lib.shapes(lib.solid({ k: 'box', at: [2, 2, 1], size: [2, 2, 2] }), null, view, pal)
    expect(moved.map((s) => s.d)).toEqual(there.map((s) => s.d))
    expect(lib.bounds(solid, [0, 0, -1])).toEqual({ x0: 2, x1: 4, y0: 2, y1: 4, z0: 1, z1: 3 })
  })
})

describe('<IsoFigure>', () => {
  const SOLIDS = [
    { k: 'box', at: [0, 0, 0], size: [16, 10, 1], tone: 'dark', part: 'base' },
    { k: 'cyl', at: [8, 5, 1], r: 0.6, h: 9, tone: 'light', part: 'post' },
    { k: 'box', at: [6, 4, 7], size: [6, 2, 1.5], part: 'arm' },
    { k: 'cyl', at: [11, 5, 5], r: 0.4, h: 2, tone: 'accent', part: 'plunger' },
    { k: 'ball', at: [11, 5, 4.6], r: 0.4, tone: 'accent', part: 'plunger' },
    { k: 'rod', from: [2, 2, 1], to: [2, 2, 4], tone: 'light' },
    { k: 'pyramid', at: [0, 0, 0] },
  ]
  const PARTS = [{ id: 'base', label: 'Marbre', detail: 'La surface de référence.' }, { id: 'plunger', label: 'Palpeur', detail: 'Il descend sur la pièce.' }, { id: 'ghost', label: 'Nothing draws me' }]
  const CONTROL = { kind: 'slide', part: 'plunger', move: [0, 0, -2], label: 'Palpeur', rest: 0.25, readout: { from: 0, to: 10, unit: 'mm', decimals: 1 } }
  const props = { fig: '1', title: 'Comparateur', hint: 'Glissez pour descendre le palpeur', ground: '#0b0b0c', ink: '#e5e7eb', accent: '#f59e0b', solids: SOLIDS, parts: PARTS, control: CONTROL, width: 900, height: 600 }
  const html = (over: Record<string, unknown> = {}) => renderToStaticMarkup(React.createElement(lib.IsoFigure, { ...props, ...over }))

  it('draws the card: its number, its title, what to do, the control and the readout', () => {
    const out = html()
    expect(out).toContain('data-mocky-iso="6"')
    expect(out).toContain('fig. 1')
    expect(out).toContain('Comparateur')
    expect(out).toContain('Glissez pour descendre le palpeur')
    expect(out).toContain('data-mocky-iso-control="slide"')
    expect(out).toMatch(/<input[^>]*type="range"[^>]*aria-label="Palpeur"/)
    expect(out).toContain('role="status"')
    expect(out).toContain('2.5 mm')
    expect(out.match(/data-mocky-iso-solid=/g)).toHaveLength(6)
    expect(out.includes('NaN')).toBe(false)
  })

  it('names the parts it draws with a flat number and a line of legend, and no part it does not draw', () => {
    const out = html()
    expect(out.match(/data-mocky-iso-number=/g)).toHaveLength(2)
    expect(out.match(/data-mocky-iso-part=/g)).toHaveLength(3)
    expect(out).toContain('Marbre')
    expect(out).toContain('La surface de référence.')
    // Every word is flat: nothing in the drawing is turned.
    expect(out.includes('rotate(')).toBe(false)
    expect(out.includes('<text')).toBe(false)
  })

  it('is the figure at rest, with no control and no hint, in a capture and inside a document', () => {
    const g = globalThis as { window?: unknown }
    const before = g.window
    g.window = { __mockyStill: true }
    let captured = ''
    try { captured = html() } finally { if (before === undefined) delete g.window; else g.window = before }
    expect(captured).toContain('data-mocky-iso-paper')
    expect(captured.includes('data-mocky-iso-control')).toBe(false)
    expect(captured.includes('Glissez pour descendre')).toBe(false)
    expect(captured).toContain('2.5 mm')

    // The page kit declares MockyDocContext before this pack; here it is declared the same way.
    const inDoc = new Function('React', `var MockyDocContext = React.createContext(null);\n${FigureSource}\nreturn { IsoFigure: IsoFigure, Ctx: MockyDocContext };`)(React) as { IsoFigure: React.FC<Record<string, unknown>>; Ctx: React.Context<unknown> }
    const onPaper = renderToStaticMarkup(React.createElement(inDoc.Ctx.Provider, { value: { id: 'a4' } }, React.createElement(inDoc.IsoFigure, props)))
    expect(onPaper).toContain('data-mocky-iso-paper')
    expect(onPaper.includes('<input')).toBe(false)
    expect(onPaper.match(/data-mocky-iso-number=/g)).toHaveLength(2)
    // The legend is not a row of things to hover on paper.
    expect(onPaper.includes('tabindex')).toBe(false)
    // The same pack on a web page keeps its control.
    expect(renderToStaticMarkup(React.createElement(inDoc.IsoFigure, props))).toContain('data-mocky-iso-control="slide"')
  })

  it('is a button to hold when the control is a press, and says its two states', () => {
    const out = html({ control: { kind: 'press', part: 'plunger', move: [0, 0, -1], label: 'Appuyer', states: ['ouvert · 0 A', 'fermé · 0,3 A'] } })
    expect(out).toMatch(/<button[^>]*aria-pressed="false"[^>]*data-mocky-iso-control="press"/)
    expect(out).toContain('ouvert · 0 A')
    expect(out).toContain('Appuyer')
  })

  it('follows the page: paper under ink when it is given a light ground, and it draws with no colour at all', () => {
    const paper = html({ ground: '#ffffff', ink: '#111827' })
    expect(paper).toContain('background:#ffffff')
    const bare = html({ ground: undefined, ink: undefined, accent: undefined })
    expect(bare).toContain('data-mocky-iso="6"')
    expect(bare.includes('NaN')).toBe(false)
    // An ink that cannot be told from the ground is replaced, or the card would be blank.
    const blank = html({ ground: '#101010', ink: '#111111' })
    expect(blank).toContain('color:#f3f4f6')
  })

  it('names a part above one of its solids, never in the air between two of them', () => {
    // Two terminals at the two ends of a switch: the number stands over the nearer one,
    // exactly where it stands when that terminal is the whole part.
    const plate = { k: 'box', at: [0, 0, 0], size: [14, 9, 1] }
    const far = { k: 'cyl', at: [3, 1, 1], r: 0.5, h: 2 }, near = { k: 'cyl', at: [11, 5, 1], r: 0.5, h: 2 }
    const at = (out: string) => /data-mocky-iso-number="1" style="[^"]*left:([\d.]+)px;top:([\d.]+)px/.exec(out)!.slice(1, 3)
    const both = html({ solids: [plate, { ...far, part: 'post' }, { ...near, part: 'post' }], parts: [{ id: 'post', label: 'Bornes' }], control: undefined })
    const one = html({ solids: [plate, far, { ...near, part: 'post' }], parts: [{ id: 'post', label: 'Bornes' }], control: undefined })
    expect(at(both)).toEqual(at(one))
    const other = html({ solids: [plate, { ...far, part: 'post' }, near], parts: [{ id: 'post', label: 'Bornes' }], control: undefined })
    expect(at(both)).not.toEqual(at(other))
  })

  it('gives the hint a line of its own on a phone', () => {
    expect(html({ width: 390 })).toMatch(/data-mocky-iso-hint=""[^>]*flex:1 1 100%/)
    expect(html({ width: 900 })).toMatch(/data-mocky-iso-hint=""[^>]*flex:1 1 0/)
  })

  it('draws its card with nothing in it rather than nothing at all', () => {
    const empty = html({ solids: [], parts: [], control: undefined, hint: undefined })
    expect(empty).toContain('data-mocky-iso="0"')
    expect(empty).toContain('Comparateur')
    expect(empty.includes('NaN')).toBe(false)
  })
})
