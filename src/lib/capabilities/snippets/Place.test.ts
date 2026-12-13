import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PlaceSource } from './Place'

/**
 * `<PlaceScene>` from the very string the preview prepends: the view's
 * arithmetic, what a scene draws, and the states of the component. Two real
 * neighbourhoods were looked at in a browser; what can be proved is proved here.
 */

type Pt = [number, number]
type Shape = { d: string; fill?: string; stroke?: string; o?: number }
type View = { k: number; at: (x: number, y: number, z?: number) => Pt; depth: (x: number, y: number) => number; side: (x: number, y: number) => number; slab: number }
const lib = new Function(
  'React',
  `${PlaceSource}\nreturn { PlaceScene: PlaceScene, view: mockyPlaceView, shapes: mockyPlaceShapes, palette: mockyPlacePalette, pinAt: mockyPlacePinAt, tile: mockyPlaceTile, rect: mockyPlaceRect };`,
)(React) as {
  PlaceScene: React.FC<Record<string, unknown>>
  view: (size: number, W: number, H: number, turn: number, rise: number) => View
  shapes: (scene: unknown, view: View, pal: unknown, night: boolean) => { ground: Shape[]; solids: { depth: number; shapes: Shape[]; rise?: boolean }[] }
  palette: (colors: string[], ink: string, ground: string, night: boolean) => Record<string, unknown>
  pinAt: (scene: unknown, pin: unknown) => [number, number, number]
  tile: (size: number, view: View) => { top: Pt[]; sides: { pts: Pt[] }[] }
  rect: (ring: Pt[]) => { c: Pt[]; long: number; short: number } | null
}

const flat = (pts: Pt[]) => pts.flatMap(([x, y]) => [Math.round(x * 10), Math.round(y * 10)])
const box = (cx: number, cy: number, w: number, d: number): Pt[] => [[cx - w, cy - d], [cx + w, cy - d], [cx + w, cy + d], [cx - w, cy + d]]
const SCENE = {
  v: 1, name: 'Place du Marché', lat: 48.85, lon: 2.35, size: 300,
  buildings: [
    { p: flat(box(-60, 40, 14, 9)), h: 18, k: 'block', n: 'Mairie' },
    { p: flat(box(40, -30, 6, 4)), h: 7, k: 'house', g: 1 },
    { p: flat(box(90, 90, 12, 7)), h: 14, k: 'worship' },
    { p: flat(box(-100, -100, 4, 4)), h: 3, k: 'shed' },
  ],
  roads: [{ p: flat([[-150, 0], [150, 0]]), k: 'main', w: 9, n: 'Rue des Lilas' }, { p: flat([[0, -150], [0, 150]]), k: 'path', w: 1.8 }],
  water: [{ p: flat(box(100, -100, 30, 20)) }],
  green: [{ p: flat(box(-90, 110, 30, 20)), k: 'wood' }],
  trees: flat([[20, 60]]),
  credit: '© OpenStreetMap contributors',
}
const HASH = 'c'.repeat(64)

describe('the view', () => {
  it('fits the turned plot and its tallest building in the box, at every quarter turn', () => {
    for (const [W, H] of [[900, 600], [420, 520], [1200, 400]] as Pt[]) {
      for (let turn = 0; turn < 4; turn++) {
        const v = lib.view(300, W, H, turn, 40)
        const pts: Pt[] = []
        for (const [x, y] of box(0, 0, 150, 150)) pts.push(v.at(x, y, 0), v.at(x, y, 40), v.at(x, y, -v.slab))
        for (const [sx, sy] of pts) {
          expect(sx, `${W}x${H} turn ${turn}`).toBeGreaterThanOrEqual(-0.5)
          expect(sx).toBeLessThanOrEqual(W + 0.5)
          expect(sy).toBeGreaterThanOrEqual(-0.5)
          expect(sy).toBeLessThanOrEqual(H + 0.5)
        }
      }
    }
  })

  it('sends heights straight up and keeps the far side far', () => {
    const v = lib.view(300, 900, 600, 0, 20)
    const ground = v.at(10, 20, 0), roof = v.at(10, 20, 15)
    expect(roof[0]).toBeCloseTo(ground[0], 6)
    expect(roof[1]).toBeLessThan(ground[1])
    // A quarter turn is a quarter turn: four of them come back.
    expect(lib.view(300, 900, 600, 4, 20).at(50, -30, 5)).toEqual(lib.view(300, 900, 600, 0, 20).at(50, -30, 5))
    expect(lib.view(300, 900, 600, -1, 20).at(50, -30, 5)).toEqual(lib.view(300, 900, 600, 3, 20).at(50, -30, 5))
    // One mast does not make the town small: a rise past a fifth of the plot is bounded.
    expect(lib.view(300, 900, 600, 0, 4000).k).toBe(lib.view(300, 900, 600, 0, 60).k)
  })

  it('draws the tile with the two edges that face the visitor, whichever way it is turned', () => {
    for (let turn = 0; turn < 4; turn++) expect(lib.tile(300, lib.view(300, 900, 600, turn, 20)).sides).toHaveLength(2)
  })
})

describe('what a scene draws', () => {
  const view = lib.view(300, 900, 600, 0, 40)
  const pal = lib.palette(['#0f766e', '#d97706'], '#1f2937', '#ffffff', false)
  const drawn = lib.shapes(SCENE, view, pal, false)

  it('paints far to near, a building after everything behind it', () => {
    const depths = drawn.solids.map((s) => s.depth)
    expect([...depths].sort((a, b) => b - a)).toEqual(depths)
    // Four buildings rise; the trees (the map's one and the wood's) do not.
    expect(drawn.solids.filter((s) => s.rise)).toHaveLength(4)
    expect(drawn.solids.filter((s) => !s.rise).length).toBeGreaterThan(1)
  })

  it('gives a house a ridge and a block a flat roof, and no path it draws is broken', () => {
    expect(lib.rect(box(0, 0, 6, 4))?.long).toBe(12)
    expect(lib.rect([[0, 0], [10, 0], [14, 8], [0, 8]])).toBeNull()
    expect(lib.rect([[0, 0], [10, 0], [10, 8], [5, 12], [0, 8]] as Pt[])).toBeNull()
    for (const s of [...drawn.ground, ...drawn.solids.flatMap((x) => x.shapes)]) {
      expect(s.d.startsWith('M')).toBe(true)
      expect(s.d.includes('NaN')).toBe(false)
      expect(!!(s.fill || s.stroke)).toBe(true)
    }
  })

  it('lights the windows at night and keeps the town readable on a dark page', () => {
    const night = lib.palette(['#0f766e'], '#1f2937', '#ffffff', true)
    expect(night.windowLit).toBe('#ffd27a')
    const lit = lib.shapes(SCENE, view, night, true).solids.flatMap((s) => s.shapes).filter((s) => s.stroke === '#ffd27a')
    expect(lit.length).toBeGreaterThan(0)
    expect(drawn.solids.flatMap((s) => s.shapes).some((s) => s.stroke === '#ffd27a')).toBe(false)
    const dark = lib.palette(['#0f766e'], '#e2e8f0', '#0f172a', false)
    expect(dark.paper).not.toBe(pal.paper)
  })

  it('is the same drawing twice: the trees of a wood are planted by the scene, not by chance', () => {
    const again = lib.shapes(SCENE, view, pal, false)
    expect(JSON.stringify(again)).toBe(JSON.stringify(drawn))
  })
})

describe('a pin', () => {
  it('stands at a name the scene knows, at metres from the centre, or at the centre', () => {
    expect(lib.pinAt(SCENE, { label: 'x', at: 'mairie' })).toEqual([-60, 40, 18])
    // The middle of the street by LENGTH: a straight one has two vertices, and its middle is neither.
    expect(lib.pinAt(SCENE, { label: 'x', at: 'Rue des Lilas' })).toEqual([0, 0, 0])
    expect(lib.pinAt(SCENE, { label: 'x', x: 12, y: -4 })).toEqual([12, -4, 0])
    expect(lib.pinAt(SCENE, { label: 'x', at: 'Nowhere Street' })).toEqual([0, 0, 0])
    expect(lib.pinAt(SCENE, { label: 'x' })).toEqual([0, 0, 0])
  })
})

describe('<PlaceScene>', () => {
  const html = (props: Record<string, unknown>) => renderToStaticMarkup(React.createElement(lib.PlaceScene, { width: 900, height: 600, ground: '#ffffff', ink: '#111827', ...props }))
  const withScene = <T,>(fn: () => T): T => {
    const g = globalThis as { window?: unknown }
    const before = g.window
    g.window = { MockyPlaces: { [HASH]: SCENE } }
    try { return fn() } finally { if (before === undefined) delete g.window; else g.window = before }
  }

  it('draws the tile and waits while its scene travels, and never a place nobody read', () => {
    const waiting = html({ place: HASH })
    expect(waiting).toContain('data-mocky-place="waiting"')
    expect(waiting.includes('data-mocky-place-credit')).toBe(false)
    expect(html({ place: 'my-street' })).toContain('data-mocky-place="none"')
    expect(html({})).toContain('data-mocky-place="none"')
  })

  it('draws the scene with its credit, its street names flat, its pins and its two buttons', () => {
    const out = withScene(() => html({ place: HASH, pins: [{ label: 'Nous sommes ici', detail: 'Place du Marché' }, { label: 'La mairie', at: 'Mairie' }, { label: '   ' }], turnLabel: 'Tourner', nightLabel: 'Nuit', dayLabel: 'Jour' }))
    expect(out).toContain('data-mocky-place="drawn"')
    expect(out).toContain('© OpenStreetMap contributors')
    expect(out.match(/data-mocky-place-pin/g)).toHaveLength(2)
    expect(out).toContain('Rue des Lilas')
    expect(out.includes('rotate(')).toBe(false)
    expect(out.match(/data-mocky-place-control=/g)).toHaveLength(2)
    expect(out).toContain('aria-label="Tourner"')
    expect(out).toContain('aria-label="Nuit"')
    expect(out).toContain('aria-label="Place du Marché"')
  })

  it('keeps the credit whatever is switched off, and starts where the page says', () => {
    const bare = withScene(() => html({ place: HASH, controls: false, streets: false, mood: 'night', turn: 2 }))
    expect(bare).toContain('© OpenStreetMap contributors')
    expect(bare.includes('data-mocky-place-control')).toBe(false)
    expect(bare.includes('data-mocky-place-street')).toBe(false)
    expect(bare).toContain('data-mocky-place-mood="night"')
    expect(bare).toContain('data-mocky-place-turn="2"')
  })

  it('is a plan and not a plan with two buttons, in a capture and inside a document', () => {
    const g = globalThis as { window?: unknown }
    const before = g.window
    g.window = { MockyPlaces: { [HASH]: SCENE }, __mockyStill: true }
    let captured = ''
    try { captured = html({ place: HASH }) } finally { if (before === undefined) delete g.window; else g.window = before }
    expect(captured).toContain('data-mocky-place="drawn"')
    expect(captured.includes('data-mocky-place-control')).toBe(false)
    expect(captured).toContain('© OpenStreetMap contributors')

    // The page kit declares MockyDocContext before this pack; here it is declared the same way.
    const inDoc = new Function('React', `var MockyDocContext = React.createContext(null);\n${PlaceSource}\nreturn { PlaceScene: PlaceScene, Ctx: MockyDocContext };`)(React) as {
      PlaceScene: React.FC<Record<string, unknown>>
      Ctx: React.Context<unknown>
    }
    const props = { place: HASH, width: 900, height: 600, ground: '#ffffff', ink: '#111827' }
    const onPaper = withScene(() => renderToStaticMarkup(React.createElement(inDoc.Ctx.Provider, { value: { id: 'a4' } }, React.createElement(inDoc.PlaceScene, props))))
    expect(onPaper).toContain('data-mocky-place="drawn"')
    expect(onPaper.includes('data-mocky-place-control')).toBe(false)
    // The same pack on a web page keeps its two buttons.
    expect(withScene(() => renderToStaticMarkup(React.createElement(inDoc.PlaceScene, props))).match(/data-mocky-place-control=/g)).toHaveLength(2)
  })
})
