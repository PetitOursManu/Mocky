import { afterEach, describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as Babel from '@babel/standalone'
import {
  CursorSource,
  CURSOR_EXPORTS,
  CURSOR_COMPONENTS,
  CURSOR_SCOPES,
  CURSOR_LAYERS,
  CURSOR_TRAIL_SHAPES,
  CURSOR_TRAIL_EXITS,
  CURSOR_SNAP_SHAPES,
  CURSOR_LABEL_VARIANTS,
  CURSOR_LABEL_PLACEMENTS,
  CURSOR_FIELD_VARIANTS,
  CURSOR_FIELD_MARKS,
} from './Cursor'
import { pack } from '../packs/cursor'
import { CAPABILITY_MAP } from '../registry'
import { capabilitiesUsedBy } from '../select'
import { selectCapabilities } from '../select'

/**
 * The cursor pack rendered by the real React, from the very string the preview
 * prepends. A server render has no pointer, no effects and no frame loop, so it
 * is the first frame a capture keeps: for the two components that carry content
 * it must be complete, and for the overlays it must be exactly nothing.
 */

type C = React.FC<Record<string, unknown>>
const pure = new Function(
  'React',
  `${CursorSource}\nreturn { AnimatedCursorTrail, AnimatedCursorFollow, AnimatedCursorSnap, AnimatedCursorLabel, AnimatedCursorTarget, AnimatedCursorField,
    spring: mockyCuSpring, step: mockyCuStep, rest: mockyCuRest, grid: mockyCuGrid, fieldTarget: mockyCuFieldTarget, fall: mockyCuFall, gap: mockyCuGap,
    markBox: mockyCuMarkBox, onInk: mockyCuOnInk, rgb: mockyCuRgb, num: mockyCuNum, pick: mockyCuPick, live: mockyCuLive, serve: mockyCuServe, instant: mockyCuInstant, isText: mockyCuIsText,
    rgba: mockyCuRgba, gradientRgb: mockyCuGradientRgb, backdrop: mockyCuBackdrop, backdropAt: mockyCuBackdropAt, pageInk: mockyCuPageInk, cancel: mockyCuCancel }`,
)(React) as {
  AnimatedCursorTrail: C
  AnimatedCursorFollow: C
  AnimatedCursorSnap: C
  AnimatedCursorLabel: C
  AnimatedCursorTarget: C
  AnimatedCursorField: C
  spring: (k: number, b: number) => { k: number; c: number }
  step: (s: { x: number; v: number }, target: number, sp: { k: number; c: number }, dt: number) => void
  rest: (s: { x: number; v: number }, target: number, eps: number) => boolean
  grid: (w: number, h: number, gap: number, max: number) => { gap: number; cols: number; rows: number; ox: number; oy: number }
  fieldTarget: (v: string, cx: number, cy: number, px: number | null, py: number | null, o: { radius: number; rest: number; strength: number }) => { ang: number; sx: number; sy: number; dx: number; dy: number; op: number }
  fall: (d: number, r: number) => number
  gap: (px: number, py: number, l: number, t: number, r: number, b: number) => number
  markBox: (mark: string, variant: string, gap: number, size: number, thick: number) => { w: number; h: number }
  onInk: (rgb: number[] | null) => string
  rgb: (css: string) => number[] | null
  num: (v: unknown, lo: number, hi: number, d: number) => number
  pick: (v: unknown, list: string[], d: string) => string
  live: () => boolean
  serve: () => boolean
  instant: () => boolean
  isText: (el: unknown) => boolean
  rgba: (css: string) => number[] | null
  gradientRgb: (img: string) => number[] | null
  backdrop: (el: unknown) => number[] | null
  pageInk: (x: number, y: number, skip: unknown, fallback: unknown) => string
  backdropAt: (x: number, y: number, skip: unknown, fallback: unknown) => number[] | null
  cancel: (id: number) => void
}

const g = globalThis as Record<string, unknown>
const html = (Cmp: C, props: Record<string, unknown> = {}, children?: React.ReactNode) => renderToStaticMarkup(React.createElement(Cmp, props, children))

/** A document with a mouse, unless said otherwise. */
function world(opts: { mouse?: boolean; reduced?: boolean; off?: boolean; still?: boolean } = {}) {
  const { mouse = true, reduced = false, off = false, still = false } = opts
  g.window = {
    matchMedia: (q: string) => ({ matches: q.includes('reduce') ? reduced : q.includes('hover') ? mouse : false }),
    ...(off ? { __mockyAnimations: false } : {}),
    ...(still ? { __mockyStill: true } : {}),
  }
  g.document = { hidden: false }
}
afterEach(() => {
  delete g.window
  delete g.document
})

const OVERLAYS: Array<[string, C]> = [
  ['AnimatedCursorTrail', pure.AnimatedCursorTrail],
  ['AnimatedCursorFollow', pure.AnimatedCursorFollow],
]
const SERVING: Array<[string, C]> = [
  ['AnimatedCursorSnap', pure.AnimatedCursorSnap],
  ['AnimatedCursorLabel', pure.AnimatedCursorLabel],
]

describe('what the source is made of', () => {
  it('has only var and function at the top level', () => {
    expect(CursorSource).not.toMatch(/^(const|let|class) /m)
  })

  it('exports every public name and prefixes every other top-level one', () => {
    const names = [...CursorSource.matchAll(/^(?:var|function)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1])
    expect(names.length).toBeGreaterThan(40)
    for (const n of names) {
      expect(CURSOR_EXPORTS.includes(n as never) || n.startsWith('mockyCu'), n).toBe(true)
    }
    for (const e of CURSOR_EXPORTS) expect(names, e).toContain(e)
  })

  it('carries no backtick and no template placeholder past the TypeScript layer', () => {
    // A backtick would end the string it lives in; a placeholder would have been evaluated.
    expect(CursorSource).not.toContain('`')
    expect(CursorSource).not.toContain('${')
  })

  it('compiles with the compiler the preview runs', () => {
    expect(() => Babel.transform(CursorSource, { presets: [['react', { runtime: 'classic' }]] })).not.toThrow()
  })

  it('reaches no network and no library', () => {
    expect(CursorSource).not.toMatch(/fetch\(|XMLHttpRequest|import\(|window\.Motion|https?:\/\//)
  })

  it('names nothing another pack already exports', () => {
    for (const name of CURSOR_EXPORTS) {
      const owners = Object.values(CAPABILITY_MAP).filter((c) => c.id !== 'cursor' && (c.snippets ?? []).some((s) => s.exports.includes(name)))
      expect(owners.map((c) => c.id), name).toEqual([])
    }
  })
})

describe('the closed vocabulary, source against card', () => {
  const enums: Record<string, readonly string[]> = {
    mockyCuScopes: CURSOR_SCOPES,
    mockyCuLayers: CURSOR_LAYERS,
    mockyCuTrailShapes: CURSOR_TRAIL_SHAPES,
    mockyCuTrailExits: CURSOR_TRAIL_EXITS,
    mockyCuSnapShapes: CURSOR_SNAP_SHAPES,
    mockyCuLabelVariants: CURSOR_LABEL_VARIANTS,
    mockyCuLabelPlacements: CURSOR_LABEL_PLACEMENTS,
    mockyCuFieldVariants: CURSOR_FIELD_VARIANTS,
    mockyCuFieldMarks: CURSOR_FIELD_MARKS,
  }

  it('hands the source the very lists the tests and the card use', () => {
    for (const [name, values] of Object.entries(enums)) {
      expect(CursorSource, name).toContain(`var ${name} = ${JSON.stringify(values)};`)
    }
  })

  it('prints every value of every enum in the card of the component that takes it', () => {
    const card = (n: string) => CURSOR_COMPONENTS.find((c) => c.name === n)!.description
    for (const v of [...CURSOR_TRAIL_SHAPES, ...CURSOR_TRAIL_EXITS, ...CURSOR_SCOPES, ...CURSOR_LAYERS]) expect(card('AnimatedCursorTrail'), v).toContain(`"${v}"`)
    for (const v of CURSOR_SNAP_SHAPES) expect(card('AnimatedCursorSnap'), v).toContain(`"${v}"`)
    for (const v of [...CURSOR_LABEL_VARIANTS, ...CURSOR_LABEL_PLACEMENTS]) expect(card('AnimatedCursorLabel'), v).toContain(`"${v}"`)
    for (const v of [...CURSOR_FIELD_VARIANTS, ...CURSOR_FIELD_MARKS]) expect(card('AnimatedCursorField'), v).toContain(`"${v}"`)
  })

  it('draws a default for every variant the card lists', () => {
    for (const v of CURSOR_FIELD_VARIANTS) {
      world()
      expect(html(pure.AnimatedCursorField, { variant: v }), v).toContain('data-mocky-cursor="field"')
    }
  })

  it('has one card per export and one export per card, with a signature that names it', () => {
    expect(CURSOR_COMPONENTS.map((c) => c.name)).toEqual([...CURSOR_EXPORTS])
    for (const c of CURSOR_COMPONENTS) {
      expect(c.signature, c.name).toContain(`<${c.name}`)
      expect(c.tags.length, c.name).toBeGreaterThan(2)
    }
  })

  it('keeps the whole card inside the budget a prompt can afford', () => {
    const total = CURSOR_COMPONENTS.reduce((n, c) => n + c.signature.length + c.description.length, 0)
    expect(total).toBeLessThan(6000)
  })

  it('says, on the cards, which neighbouring tool to use instead', () => {
    const all = CURSOR_COMPONENTS.map((c) => c.description).join('\n')
    expect(all).toContain('AnimatedCursorGlow')
    expect(all).toContain('PointerRing')
    expect(all).toContain('preset="magnetic"')
  })
})

describe('the overlays that decorate', () => {
  it.each(OVERLAYS)('%s draws a layer with a mouse', (_n, Cmp) => {
    world()
    const out = html(Cmp)
    expect(out).toContain('aria-hidden="true"')
    expect(out).toContain('pointer-events:none')
  })

  it.each(OVERLAYS)('%s draws nothing on a touch screen', (_n, Cmp) => {
    world({ mouse: false })
    expect(html(Cmp)).toBe('')
  })

  it.each(OVERLAYS)('%s draws nothing with animations off, under reduced motion, or in a capture', (_n, Cmp) => {
    world({ off: true })
    expect(html(Cmp)).toBe('')
    world({ reduced: true })
    expect(html(Cmp)).toBe('')
    world({ still: true })
    expect(html(Cmp)).toBe('')
  })

  it('draws nothing at all where there is no window, rather than throwing', () => {
    for (const [, Cmp] of [...OVERLAYS, ...SERVING]) expect(html(Cmp)).toBe('')
  })

  it('a trail of pictures with no pictures is a trail of squares, and never empty', () => {
    world()
    const out = html(pure.AnimatedCursorTrail, { shape: 'image' })
    expect(out).not.toContain('<img')
    expect(out).toContain('border-radius:2px')
  })

  it('a trail of pictures draws the pictures it was given, empty alt', () => {
    world()
    const out = html(pure.AnimatedCursorTrail, { shape: 'image', images: ['a.jpg', 'b.jpg'], count: 4 })
    expect(out).toContain('src="a.jpg"')
    expect(out).toContain('src="b.jpg"')
    expect(out).toContain('alt=""')
  })

  it('bounds the number of nodes it will ever create', () => {
    world()
    expect((html(pure.AnimatedCursorTrail, { count: 9999 }).match(/<div/g) || []).length).toBe(49)
    expect((html(pure.AnimatedCursorFollow, { count: 9999 }).match(/<div/g) || []).length).toBe(1 + 12 * 3)
  })

  it('makes every child of a follower group a follower, centred on its point', () => {
    world()
    const out = html(pure.AnimatedCursorFollow, {}, [React.createElement('i', { key: 'a' }), React.createElement('b', { key: 'b' })])
    expect(out).toContain('<i></i>')
    expect(out).toContain('<b></b>')
    expect(out.match(/translate\(-50%,-50%\)/g)!.length).toBe(2)
  })

  it('positions against its parent when asked, and against the window otherwise', () => {
    world()
    expect(html(pure.AnimatedCursorTrail, { scope: 'parent' })).toContain('position:absolute')
    expect(html(pure.AnimatedCursorTrail, {})).toContain('position:fixed')
    expect(html(pure.AnimatedCursorTrail, { scope: 'nonsense' })).toContain('position:fixed')
  })
})

describe('the overlays that inform', () => {
  it.each(SERVING)('%s is kept under reduced motion and with animations off, because it carries information', (_n, Cmp) => {
    world({ reduced: true })
    expect(html(Cmp)).toContain('data-mocky-cursor')
    world({ off: true })
    expect(html(Cmp)).toContain('data-mocky-cursor')
  })

  it.each(SERVING)('%s is absent from a capture and from a touch screen', (_n, Cmp) => {
    world({ still: true })
    expect(html(Cmp)).toBe('')
    world({ mouse: false })
    expect(html(Cmp)).toBe('')
  })

  it('starts the pill invisible and scaled to nothing, so nothing sits at the origin before a pointer arrives', () => {
    world()
    const out = html(pure.AnimatedCursorLabel)
    expect(out).toContain('opacity:0')
    expect(out).toContain('scale(0)')
  })

  it('the snap blob is a filled shape by default and four corners in brackets mode', () => {
    world()
    expect(html(pure.AnimatedCursorSnap)).toContain('background:currentColor')
    const b = html(pure.AnimatedCursorSnap, { shape: 'brackets' })
    expect(b.match(/<span/g)!.length).toBe(4)
    expect(b).toContain('background:none')
  })

  it('decides instant from the user, not from the document', () => {
    world({ reduced: true })
    expect(pure.instant()).toBe(true)
    world({ off: true })
    expect(pure.instant()).toBe(true)
    world()
    expect(pure.instant()).toBe(false)
  })
})

describe('the two that carry content', () => {
  it.each([{}, { off: true }, { reduced: true }, { still: true }, { mouse: false }])('Target renders its children untouched, in every state: %j', (state) => {
    world(state)
    const out = html(pure.AnimatedCursorTarget, { className: 'inline-flex', id: 'cta', 'aria-label': 'x' }, React.createElement('button', null, 'Go'))
    expect(out).toContain('<button>Go</button></div>')
    expect(out).toContain('class="inline-flex"')
    expect(out).toContain('id="cta"')
    expect(out).toContain('aria-label="x"')
    expect(out).not.toContain('style=')
  })

  it('Target takes the tag it is told', () => {
    world()
    expect(html(pure.AnimatedCursorTarget, { as: 'span' }, 'x')).toBe('<span>x</span>')
  })

  it.each([{}, { off: true }, { reduced: true }, { still: true }, { mouse: false }])('Field shows its whole resting grid, and its children, in every state: %j', (state) => {
    world(state)
    const out = html(pure.AnimatedCursorField, { className: 'h-96' }, React.createElement('h1', null, 'Hello'))
    expect(out).toContain('<h1>Hello</h1>')
    expect((out.match(/<div style="position:absolute/g) || []).length).toBeGreaterThan(100)
    expect(out).toContain('aria-hidden="true"')
    expect(out).not.toMatch(/opacity:0[;"]/)
  })

  it('Field lays its marks under the content, inside an isolated box, without a wrapper around the children', () => {
    world()
    const out = html(pure.AnimatedCursorField, {}, React.createElement('p', null, 'x'))
    expect(out).toContain('isolation:isolate')
    expect(out).toContain('z-index:-1')
    expect(out.endsWith('<p>x</p></div>')).toBe(true)
  })

  it('Field draws the mark it was asked for, each from currentColor', () => {
    world()
    expect(html(pure.AnimatedCursorField, { mark: 'plus' })).toContain('linear-gradient(currentColor,currentColor)')
    expect(html(pure.AnimatedCursorField, { mark: 'dot' })).toContain('border-radius:50%')
    expect(html(pure.AnimatedCursorField, { variant: 'pixels' })).toContain('border-radius:1px')
    expect(html(pure.AnimatedCursorField, { color: '#ff0000' })).toContain('background:#ff0000')
  })

  it('Field rests lines at the angle asked for and leaves the other variants unrotated', () => {
    world()
    expect(html(pure.AnimatedCursorField, { rest: 20 })).toContain('transform:rotate(20deg)')
    expect(html(pure.AnimatedCursorField, { variant: 'push', rest: 20 })).not.toContain('rotate(')
    expect(html(pure.AnimatedCursorField, { variant: 'swell' })).not.toContain('rotate(')
  })
})

describe('the hooks trap', () => {
  /** A React whose hooks only count themselves, so a component can be called bare. */
  const sequence = (name: string, props: Record<string, unknown>) => {
    const calls: string[] = []
    const fake = {
      ...React,
      useRef: (v: unknown) => { calls.push('ref'); return { current: v } },
      useState: (v: unknown) => { calls.push('state'); return [typeof v === 'function' ? (v as () => unknown)() : v, () => {}] },
      useEffect: () => { calls.push('effect') },
      useLayoutEffect: () => { calls.push('layout') },
      useCallback: (f: unknown) => { calls.push('callback'); return f },
    }
    const api = new Function('React', `${CursorSource}
return { ${name} }`)(fake) as Record<string, (p: unknown) => unknown>
    api[name](props)
    return calls
  }

  it.each(CURSOR_EXPORTS)('%s calls the same hooks whether or not it may exist', (name) => {
    const seen = new Set<string>()
    for (const state of [{}, { mouse: false }, { still: true }, { off: true }, { reduced: true }]) {
      world(state)
      seen.add(sequence(name, { children: 'x' }).join(','))
    }
    // (A document with no window at all is not a case here: the layout-effect
    // choice is made once, when the source is evaluated, and a preview always has one.)
    expect([...seen], name).toHaveLength(1)
    expect([...seen][0].length, name).toBeGreaterThan(0)
  })
})

describe('the arithmetic', () => {
  it('a critically damped spring arrives without overshooting, and a bouncy one does overshoot', () => {
    const run = (bounce: number) => {
      const s = { x: 0, v: 0 }
      const sp = pure.spring(300, bounce)
      let peak = 0
      for (let i = 0; i < 300; i++) {
        pure.step(s, 100, sp, 1 / 60)
        peak = Math.max(peak, s.x)
      }
      return { peak, end: s.x }
    }
    const flat = run(0)
    expect(flat.peak).toBeLessThanOrEqual(100.01)
    expect(flat.end).toBeCloseTo(100, 1)
    const bouncy = run(0.5)
    expect(bouncy.peak).toBeGreaterThan(105)
    expect(bouncy.end).toBeCloseTo(100, 1)
  })

  it('stays finite for a frame time of a whole second (a tab coming back from the background)', () => {
    const s = { x: 0, v: 0 }
    pure.step(s, 500, pure.spring(1500, 0.7), 1)
    expect(Number.isFinite(s.x)).toBe(true)
    expect(Number.isFinite(s.v)).toBe(true)
  })

  it('a stiffer spring is faster to arrive', () => {
    const t = (k: number) => {
      const s = { x: 0, v: 0 }
      const sp = pure.spring(k, 0)
      let n = 0
      while (!pure.rest(s, 100, 0.5) && n < 2000) { pure.step(s, 100, sp, 1 / 60); n++ }
      return n
    }
    expect(t(800)).toBeLessThan(t(100))
  })

  it('reads the rest of a spring only when position AND velocity have settled', () => {
    expect(pure.rest({ x: 100, v: 0 }, 100, 0.1)).toBe(true)
    expect(pure.rest({ x: 100, v: 50 }, 100, 0.1)).toBe(false)
    expect(pure.rest({ x: 90, v: 0 }, 100, 0.1)).toBe(false)
  })

  it('falls off from one at the edge to nothing at the reach, monotonically', () => {
    expect(pure.fall(0, 100)).toBe(1)
    expect(pure.fall(100, 100)).toBe(0)
    expect(pure.fall(250, 100)).toBe(0)
    let prev = 1
    for (let d = 5; d < 100; d += 5) {
      const f = pure.fall(d, 100)
      expect(f).toBeLessThanOrEqual(prev)
      prev = f
    }
  })

  it('measures the distance to a box as zero inside and as the corner distance outside', () => {
    expect(pure.gap(50, 50, 0, 0, 100, 100)).toBe(0)
    expect(pure.gap(130, 50, 0, 0, 100, 100)).toBe(30)
    expect(pure.gap(130, 140, 0, 0, 100, 100)).toBe(50)
  })

  it('clamps and picks defensively', () => {
    expect(pure.num('nope', 1, 5, 3)).toBe(3)
    expect(pure.num(99, 1, 5, 3)).toBe(5)
    expect(pure.num('2.5', 1, 5, 3)).toBe(2.5)
    expect(pure.pick('x', ['a', 'b'], 'a')).toBe('a')
    expect(pure.pick('b', ['a', 'b'], 'a')).toBe('b')
  })

  it('chooses the ink that reads on a fill', () => {
    expect(pure.onInk([0, 0, 0])).toBe('#ffffff')
    expect(pure.onInk([255, 255, 255])).toBe('#0a0a0a')
    expect(pure.onInk([20, 20, 40])).toBe('#ffffff')
    expect(pure.onInk([250, 204, 21])).toBe('#0a0a0a')
    expect(pure.onInk(null)).toBe('#ffffff')
  })

  it('gives no colour where there is no canvas, instead of throwing', () => {
    expect(pure.rgb('red')).toBeNull()
  })
})

describe('the grid', () => {
  it('fits as many marks as the gap allows and centres them', () => {
    const grid = pure.grid(300, 200, 30, 1500)
    expect(grid.cols).toBe(10)
    expect(grid.rows).toBe(6)
    expect(grid.ox + (grid.cols - 1) * grid.gap + grid.ox).toBeCloseTo(300, 5)
    expect(grid.oy + (grid.rows - 1) * grid.gap + grid.oy).toBeCloseTo(200, 5)
  })

  it('never exceeds its cap: the gap grows instead', () => {
    const grid = pure.grid(3000, 2000, 12, 1500)
    expect(grid.cols * grid.rows).toBeLessThanOrEqual(1500)
    expect(grid.gap).toBeGreaterThan(12)
  })

  it('survives a box with no size', () => {
    const grid = pure.grid(0, 0, 30, 1500)
    expect(grid.cols).toBe(1)
    expect(grid.rows).toBe(1)
  })

  it('sizes each mark from the gap unless told', () => {
    expect(pure.markBox('line', 'filings', 30, 0, 2)).toEqual({ w: 30 * 0.62, h: 2 })
    expect(pure.markBox('dot', 'push', 30, 8, 2)).toEqual({ w: 8, h: 8 })
    const px = pure.markBox('square', 'pixels', 26, 0, 2)
    expect(px.w).toBe(24)
  })
})

describe('what a cell wants, by variant', () => {
  const o = { radius: 200, rest: 45, strength: 1 }

  it('every variant leaves a cell where it was when the pointer is away or beyond its reach', () => {
    for (const v of CURSOR_FIELD_VARIANTS) {
      const away = pure.fieldTarget(v, 100, 100, null, null, o)
      expect(away, v).toEqual({ ang: 45, sx: 1, sy: 1, dx: 0, dy: 0, op: 0 })
      expect(pure.fieldTarget(v, 100, 100, 700, 100, o), v).toEqual(away)
    }
  })

  it('filings turn to point at the pointer, along the short way, and lengthen', () => {
    // Pointer straight to the right, close: the line wants to be horizontal.
    const right = pure.fieldTarget('filings', 100, 100, 130, 100, o)
    expect(right.ang).toBeCloseTo(0, 0)
    expect(right.sx).toBeGreaterThan(1.5)
    // Pointer straight below: vertical, 90 degrees, reached by turning +45 not -135.
    const below = pure.fieldTarget('filings', 100, 100, 100, 130, o)
    expect(below.ang).toBeCloseTo(90, 0)
    // Far inside the reach it only leans.
    const far = pure.fieldTarget('filings', 100, 100, 100 + 190, 100, o)
    expect(Math.abs(far.ang - 45)).toBeLessThan(Math.abs(right.ang - 45))
  })

  it('a filing is a line with no head: the same pointer behind it and in front of it give the same angle', () => {
    const a = pure.fieldTarget('filings', 100, 100, 130, 100, o).ang
    const b = pure.fieldTarget('filings', 100, 100, 70, 100, o).ang
    expect(((a - b) % 180 + 180) % 180).toBeCloseTo(0, 0)
  })

  it('push shoves a mark directly away and shrinks it', () => {
    const t = pure.fieldTarget('push', 100, 100, 140, 100, o)
    expect(t.dx).toBeLessThan(-5)
    expect(t.dy).toBeCloseTo(0, 5)
    expect(t.sx).toBeLessThan(1)
    const centred = pure.fieldTarget('push', 100, 100, 100, 100, o)
    expect(Number.isFinite(centred.dx)).toBe(true)
  })

  it('swell grows a mark that is near the pointer, more the nearer it is', () => {
    const near = pure.fieldTarget('swell', 100, 100, 120, 100, o)
    const mid = pure.fieldTarget('swell', 100, 100, 220, 100, o)
    expect(near.sx).toBeGreaterThan(mid.sx)
    expect(mid.sx).toBeGreaterThan(1)
  })

  it('strength scales the whole effect', () => {
    const full = pure.fieldTarget('swell', 100, 100, 150, 100, { ...o, strength: 1 })
    const half = pure.fieldTarget('swell', 100, 100, 150, 100, { ...o, strength: 0.5 })
    expect(half.sx - 1).toBeCloseTo((full.sx - 1) / 2, 5)
  })
})

describe('being found, and being chosen', () => {
  it('loads the pack for a screen that names any one of its components', () => {
    for (const name of CURSOR_EXPORTS) {
      expect(capabilitiesUsedBy(`export default function S(){ return <main><${name} /></main> }`), name).toContain('cursor')
    }
  })

  it('is selected on its phrases, in both languages', () => {
    for (const brief of [
      'a portfolio hero with a cursor trail of images',
      'un site avec une traînée de souris colorée',
      'a landing page where a ball follows the cursor on a spring',
      'un bouton qui suit la souris',
      'an iPad cursor that snaps to buttons',
      'iron filings that point at the mouse',
      'a custom cursor that says View over the projects',
    ]) {
      expect(selectCapabilities(brief), brief).toContain('cursor')
    }
  })

  it('stays out of the way of a brief that only mentions a hover or a pointer cursor', () => {
    for (const brief of [
      'a pricing table with a hover state on each card',
      'buttons that show the pointer cursor and a focus ring',
      'a dashboard with sortable columns',
      'un site vitrine pour une boulangerie',
      'a mobile app with a floating button for new messages',
      'une grille interactive de produits avec filtres',
      'a dashboard that shows the value label on hover',
      'a pixel grid art gallery of retro sprites',
    ]) {
      expect(selectCapabilities(brief), brief).not.toContain('cursor')
    }
  })

  it('is a pack of its own, registered with no dependency on a library', () => {
    expect(pack.id).toBe('cursor')
    expect(CAPABILITY_MAP.cursor).toBe(pack)
    expect(pack.requires ?? []).toEqual([])
    expect(pack.forcedOnly).toBeFalsy()
  })
})

describe('what the review of round 1 found', () => {
  it('portals the page-level overlays out of any transformed ancestor', () => {
    // Snap and Label hide the system cursor: drawn 300 px off inside a
    // translate-* wrapper they would leave a mouse user with no pointer. A
    // stand-in createPortal tags what it was handed, since a server render
    // cannot portal for real.
    world()
    g.ReactDOM = { createPortal: (n: React.ReactNode) => React.createElement('div', { 'data-portal': '' }, n) }
    g.document = { hidden: false, body: {} }
    try {
      for (const [name, Cmp] of [...SERVING, ['trail', pure.AnimatedCursorTrail], ['follow', pure.AnimatedCursorFollow]] as Array<[string, C]>) {
        expect(html(Cmp), name).toMatch(/data-portal=""><div[^>]*aria-hidden="true"[^>]*data-mocky-cursor=/)
      }
      // "under" and a parent scope stay among the content they belong to.
      expect(html(pure.AnimatedCursorTrail, { layer: 'under' })).not.toContain('data-portal')
      expect(html(pure.AnimatedCursorTrail, { scope: 'parent' })).not.toContain('data-portal')
    } finally {
      delete g.ReactDOM
    }
  })

  it('leaves a marker where a portalled overlay was written, so it keeps the ink of that place', () => {
    // Portalled to <body>, an overlay inherited the UA's black on a dark page.
    // The marker sits in place, the hook reads its colour, the layer is given it.
    world()
    g.ReactDOM = { createPortal: (n: React.ReactNode) => React.createElement('div', { 'data-portal': '' }, n) }
    g.document = { hidden: false, body: {} }
    try {
      for (const Cmp of [pure.AnimatedCursorTrail, pure.AnimatedCursorFollow, pure.AnimatedCursorLabel]) {
        const out = html(Cmp)
        expect(out).toContain('data-mocky-cu-ink')
        expect(out.indexOf('data-mocky-cu-ink')).toBeLessThan(out.indexOf('data-portal'))
      }
      // A parent-scoped overlay is not portalled: it already inherits, and needs no marker.
      expect(html(pure.AnimatedCursorTrail, { scope: 'parent' })).not.toContain('data-mocky-cu-ink')
    } finally {
      delete g.ReactDOM
    }
  })

  it('draws its marks at the end of the queue as faded as the clock would have made them', () => {
    // The frame takes the larger of a mark's age and its place in the pool; the
    // arithmetic is the whole defect (a recycled pool never reached its exit).
    expect(CursorSource).toContain('Math.max(age, (seq - 1 - nd.n) / pool.length)')
  })

  it('never moves page content under reduced motion: the nudge is a spring, skipped when instant', () => {
    expect(CursorSource).not.toContain('translate 220ms')
    expect(CursorSource).toMatch(/nudges = cs\.display !== 'inline' && !live && !mockyCuInstant\(\)/)
  })

  it('lets only one Snap and one Label own the pointer', () => {
    expect(CursorSource).toContain('__mockyCuSnapOwner')
    expect(CursorSource).toContain('__mockyCuLabelOwner')
  })

  it('caps the whole lean of a Target, depth included', () => {
    expect(CursorSource).toContain('var cap = max / (1 + depth)')
  })

  it('leans a bare label beside the pointer as well', () => {
    expect(CursorSource).toMatch(/'px,0\) rotate\(' \+ rot\.toFixed\(2\) \+ 'deg\) scale\('/)
  })

  it('does not promote a layer per mark of a Field, and gives an empty one a height', () => {
    expect(CursorSource).not.toMatch(/willChange: variant === 'swell'/)
    expect(CursorSource).toContain('minHeight: 320')
  })

  it('states the Snap defaults the code really has', () => {
    const snap = CURSOR_COMPONENTS.find((c) => c.name === 'AnimatedCursorSnap')!
    expect(snap.description).toContain('(0.14)')
    expect(CursorSource).toContain('mockyCuNum(o().opacity, 0.04, 0.6, 0.14)')
  })
})

describe('what the review of round 2 found', () => {
  const el = (bg: string, img: string, parent: unknown = null) => ({ bg, img, parentElement: parent })
  const withStyles = (fn: () => void) => {
    g.getComputedStyle = (n: { bg: string; img: string }) => ({ backgroundColor: n.bg, backgroundImage: n.img, color: 'rgb(0, 0, 0)' })
    try { fn() } finally { delete g.getComputedStyle }
  }

  it('parses a computed colour with its alpha, without a canvas', () => {
    expect(pure.rgba('rgb(244, 244, 245)')).toEqual([244, 244, 245, 1])
    expect(pure.rgba('rgba(0, 0, 0, 0)')).toEqual([0, 0, 0, 0])
    expect(pure.rgba('rgb(0 0 0 / 50%)')).toEqual([0, 0, 0, 0.5])
    expect(pure.rgba('transparent')).toEqual([0, 0, 0, 0])
  })

  it('reads a gradient as the mean of its opaque stops', () => {
    expect(pure.gradientRgb('linear-gradient(rgb(0, 0, 0), rgb(20, 20, 20))')).toEqual([10, 10, 10])
    expect(pure.gradientRgb('linear-gradient(rgb(0, 0, 0), rgba(0, 0, 0, 0))')).toEqual([0, 0, 0])
    expect(pure.gradientRgb('none')).toBeNull()
    expect(pure.gradientRgb('url("a.png")')).toBeNull()
  })

  it('draws the free pointer in white on a dark page whose <body> never said a colour', () => {
    // The real failure: main (dark) > p, and body left at the UA black. The ink
    // came from the PARENT's text colour: black, at 28% opacity, on near-black.
    const root = el('rgba(0, 0, 0, 0)', 'none')
    const main = el('rgb(9, 9, 11)', 'none', root)
    const p = el('rgba(0, 0, 0, 0)', 'none', main)
    withStyles(() => {
      expect(pure.pageInk(0, 0, null, p)).toBe('#ffffff')
      expect(pure.backdrop(p)).toEqual([9, 9, 11, 1])
    })
  })

  it('draws it in black on a light page, and on a bare one', () => {
    const light = el('rgb(250, 250, 250)', 'none', el('rgba(0, 0, 0, 0)', 'none'))
    const bare = el('rgba(0, 0, 0, 0)', 'none', el('rgba(0, 0, 0, 0)', 'none'))
    withStyles(() => {
      expect(pure.pageInk(0, 0, null, light)).toBe('#0a0a0a')
      expect(pure.pageInk(0, 0, null, bare)).toBe('#0a0a0a')
    })
  })

  it('reads a dark gradient hero, which has no background colour at all', () => {
    const hero = el('rgba(0, 0, 0, 0)', 'linear-gradient(rgb(5, 5, 8), rgb(24, 24, 27))')
    const h1 = el('rgba(0, 0, 0, 0)', 'none', hero)
    withStyles(() => expect(pure.pageInk(0, 0, null, h1)).toBe('#ffffff'))
  })

  it('keeps the system cursor on a slider, on a field marked off and inside a native modal', () => {
    expect(CursorSource).toContain('input[type=range],[role=slider],[data-cursor-snap="off"],[data-cursor-keep]')
    expect(CursorSource).toContain('dialog:modal,dialog:modal *{cursor:auto!important}')
    expect(CursorSource).toContain('[popover]:popover-open,[popover]:popover-open *{cursor:auto!important}')
    const closest = (matches: string) => ({ closest: (sel: string) => (sel.includes(matches) ? {} : null) })
    expect(pure.isText(closest('input[type=range]'))).toBe(true)
    expect(pure.isText({ closest: () => null })).toBe(false)
  })

  it('cancels a pending frame by the id space it drew from, and ignores none', () => {
    const seen: number[] = []
    g.window = { requestAnimationFrame: () => 1, cancelAnimationFrame: (id: number) => seen.push(id) }
    pure.cancel(7)
    pure.cancel(0)
    expect(seen).toEqual([7])
  })
  /* The stack a browser reports under a point, top first, as elementsFromPoint
     gives it: the text, its wrapper, the translucent overlay, the picture, the
     section, the page. The failure was a hero painted by SIBLINGS. */
  const node = (tag: string, bg: string, img = 'none') => ({ tagName: tag, bg, img, parentElement: null })
  const withStack = (stack: unknown[], fn: () => void) => {
    g.document = { elementsFromPoint: () => stack }
    g.getComputedStyle = (n: { bg: string; img: string }) => ({ backgroundColor: n.bg, backgroundImage: n.img })
    try { fn() } finally { delete g.getComputedStyle; delete g.document }
  }
  const clear = 'rgba(0, 0, 0, 0)'

  it('reads the layers painted under the pointer, not the ancestors of what it is over', () => {
    // <section><img/><div bg-black/40/><div relative><h1/></div></section> in <main bg-white>
    const stack = [node('H1', clear), node('DIV', clear), node('DIV', 'rgba(0, 0, 0, 0.4)'), node('IMG', clear), node('SECTION', clear), node('MAIN', 'rgb(255, 255, 255)')]
    withStack(stack, () => {
      const c = pure.backdropAt(10, 10, null, null)!
      expect(c[0]).toBeCloseTo(128 * 0.6, 0)
      expect(pure.pageInk(10, 10, null, null)).toBe('#ffffff')
    })
  })

  it('reads an opaque sibling layer under transparent text, never the white page beyond it', () => {
    const stack = [node('P', clear), node('DIV', clear), node('DIV', 'rgb(2, 6, 23)'), node('MAIN', 'rgb(255, 255, 255)')]
    withStack(stack, () => expect(pure.pageInk(10, 10, null, null)).toBe('#ffffff'))
  })

  it('lays a translucent layer over the opaque one beneath it, and ignores what an opaque layer hides', () => {
    const stack = [node('DIV', 'rgba(255, 255, 255, 0.9)'), node('DIV', 'rgb(0, 0, 0)'), node('MAIN', 'rgb(255, 255, 255)')]
    withStack(stack, () => expect(pure.backdropAt(1, 1, null, null)!.map(Math.round)).toEqual([230, 230, 230]))
  })

  it('leaves out the element the pointer is on (and what is inside it) when asked what is AROUND it', () => {
    const btn = node('BUTTON', 'rgb(20, 20, 20)')
    const label = { ...node('SPAN', clear), parentElement: btn }
    const stack = [label, btn, node('MAIN', 'rgb(250, 250, 250)')]
    withStack(stack, () => {
      const skip = { contains: (n: unknown) => n === btn || n === label }
      expect(pure.pageInk(1, 1, skip, null)).toBe('#0a0a0a')
      expect(pure.pageInk(1, 1, null, null)).toBe('#ffffff')
    })
  })

  it('treats a gradient or a picture background as painted, and falls back to the ancestors with no stack', () => {
    withStack([node('DIV', clear, 'linear-gradient(rgb(5, 5, 8), rgb(24, 24, 27))'), node('MAIN', 'rgb(255, 255, 255)')], () => expect(pure.pageInk(1, 1, null, null)).toBe('#ffffff'))
    withStack([node('DIV', clear, 'url("a.jpg")'), node('MAIN', 'rgb(255, 255, 255)')], () => expect(pure.backdropAt(1, 1, null, null)).toEqual([128, 128, 128]))
    g.document = {}
    const dark = el('rgb(9, 9, 11)', 'none')
    withStyles(() => expect(pure.pageInk(1, 1, null, dark)).toBe('#ffffff'))
    delete g.document
  })

  it('keeps the field overflow on its own marks layer, never on the box that holds the content of the page', () => {
    const out = html(pure.AnimatedCursorField, { className: 'h-96' }, React.createElement('nav', null, 'menu'))
    const shell = out.match(/^<div[^>]*style="([^"]*)"/)![1]
    expect(shell).not.toContain('overflow')
    expect(out).toMatch(/data-mocky-cursor="field"[^>]*style="[^"]*overflow:hidden/)
  })

  it('writes a trail mark z-index that only grows, so a mark born later is never under an older one', () => {
    expect(CursorSource).not.toContain('seq % 1000')
  })

})

/**
 * Snap's nudge driven end to end: the effect run by hand with a React that only
 * records, a window whose frames are called by the test, and a button whose
 * inline `translate` SERIALISES like the CSSOM does — '7.00px 2.80px' reads back
 * '7px 2.8px', '0.40px 0.00px' reads back '0.4px'. That normalisation is what
 * this exists for: Snap once compared what it read with the string it had
 * built, took every value ending in a zero (the maxShift clamp, always) for
 * another writer, froze the nudge within two frames and never gave the button
 * back. A test with a plain-object style could not have seen it.
 */
describe('AnimatedCursorSnap, the nudge against a real serialiser', () => {
  const cssom = (v: string) => {
    if (!String(v).trim()) return ''
    const n = String(v).trim().split(/\s+/).map((t) => parseFloat(t))
    while (n.length > 1 && n[n.length - 1] === 0) n.pop()
    return n.map((x) => `${x}px`).join(' ')
  }
  const parse = (v: string) => {
    const n = v ? v.split(' ').map((t) => parseFloat(t)) : [0]
    return { x: n[0] || 0, y: n[1] || 0 }
  }

  function harness() {
    const refs: Array<{ current: unknown }> = []
    const effects: Array<() => void | (() => void)> = []
    const R = {
      useRef: (v: unknown) => { const r = { current: v }; refs.push(r); return r },
      useEffect: (f: () => void | (() => void)) => { effects.push(f) },
      useLayoutEffect: (f: () => void | (() => void)) => { effects.push(f) },
      useState: (v: unknown) => [v, () => {}],
      createElement: () => ({}),
      Fragment: 'f',
      Children: { toArray: () => [] },
    }
    const handlers: Record<string, Array<(e?: unknown) => void>> = {}
    const listen = (n: string, f: (e?: unknown) => void) => { (handlers[n] ||= []).push(f) }
    const unlisten = (n: string, f: (e?: unknown) => void) => { handlers[n] = (handlers[n] || []).filter((h) => h !== f) }
    let queue: Array<(t: number) => void> = []
    let now = 1000
    g.window = {
      matchMedia: (q: string) => ({ matches: !q.includes('reduce') }),
      addEventListener: listen,
      removeEventListener: unlisten,
      requestAnimationFrame: (f: (t: number) => void) => { queue.push(f); return queue.length },
      cancelAnimationFrame: () => { queue = [] },
    }
    g.document = {
      hidden: false,
      head: { appendChild: () => {} },
      createElement: () => ({ setAttribute: () => {}, style: {}, getContext: () => null }),
      documentElement: { addEventListener: listen, removeEventListener: unlisten },
      elementFromPoint: () => null,
    }
    g.getComputedStyle = () => ({ display: 'inline-flex', color: 'rgb(0, 0, 0)', borderTopLeftRadius: '8px', backgroundColor: 'rgba(0, 0, 0, 0)', backgroundImage: 'none', position: 'static' })

    let translate = ''
    const writes: string[] = []
    const btn = {
      tagName: 'BUTTON',
      isConnected: true,
      style: {
        get translate() { return translate },
        set translate(v: string) { translate = cssom(v); writes.push(translate) },
      },
      // The box as the browser reports it: the nudge included.
      getBoundingClientRect: () => { const t = parse(translate); return { left: 100 + t.x, top: 100 + t.y, width: 80, height: 40, right: 180 + t.x, bottom: 140 + t.y } },
      closest: (s: string) => (s.includes('button:not') ? btn : null),
      hasAttribute: () => false,
      getAttribute: () => null,
      parentElement: null,
    }

    const Snap = new Function('React', `${CursorSource}\nreturn AnimatedCursorSnap`)(R) as (p: object) => unknown
    Snap({})
    refs[2].current = { style: {}, children: [], isConnected: true }
    const cleanup = effects[0]() as () => void

    const fire = (name: string, e: object = {}) => { for (const h of handlers[name] || []) h({ pointerType: 'mouse', ...e }) }
    const frames = (max = 900) => {
      let n = 0
      while (queue.length && n < max) { const q = queue; queue = []; now += 16; for (const f of q) f(now); n++ }
      return n
    }
    const done = () => { cleanup(); delete g.getComputedStyle }
    return { btn, fire, frames, writes, get translate() { return translate }, set translate(v: string) { translate = cssom(v) }, done, pending: () => queue.length }
  }

  it('follows the pointer all the way to the maxShift clamp, and keeps following it', () => {
    const h = harness()
    // Past the right edge: (200 - 140) × 0.14 = 8.4, clamped at 7. 2.8 below.
    h.fire('pointermove', { clientX: 200, clientY: 140, target: h.btn })
    h.frames()
    expect(h.pending()).toBe(0)
    expect(h.translate).toBe('7px 2.8px')
    expect(h.writes.length).toBeGreaterThan(10)
    // Then up and to the left: the nudge goes with it rather than freezing where it was.
    h.fire('pointermove', { clientX: 110, clientY: 100, target: h.btn })
    h.frames()
    expect(h.translate).toBe('-4.2px -2.8px')
    h.done()
  })

  it('hands the button back exactly as it found it when the pointer leaves, and nudges it again on the next visit', () => {
    const h = harness()
    h.fire('pointermove', { clientX: 200, clientY: 100, target: h.btn })
    h.frames()
    expect(h.translate).toBe('7px -2.8px')
    h.fire('pointerleave')
    h.frames()
    expect(h.pending()).toBe(0)
    expect(h.translate).toBe('')
    h.fire('pointermove', { clientX: 80, clientY: 140, target: h.btn })
    h.frames()
    expect(h.translate).toBe('-7px 2.8px')
    h.done()
    expect(h.translate).toBe('')
  })

  it('still yields to another writer, and gives back nothing it no longer owns', () => {
    const h = harness()
    h.fire('pointermove', { clientX: 200, clientY: 140, target: h.btn })
    h.frames(5)
    h.translate = '20px 5px'
    h.frames()
    expect(h.translate).toBe('20px 5px')
    h.fire('pointerleave')
    h.frames()
    expect(h.translate).toBe('20px 5px')
    h.done()
    expect(h.translate).toBe('20px 5px')
  })
})
