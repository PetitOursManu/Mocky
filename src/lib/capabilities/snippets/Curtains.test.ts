import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as Babel from '@babel/standalone'
import { CurtainsSource, CURTAINS_EXPORTS, CURTAINS_COMPONENTS, CURTAIN_VARIANTS, CURTAIN_DIRECTIONS, mockyCtEngine, type CurtainPiece } from './Curtains'
import { CAPABILITY_MAP } from '../registry'
import { capabilitiesUsedBy } from '../select'

/**
 * The curtains pack, run from the very string the preview prepends, and its
 * engine from the very function the demo player imports. A server render is
 * the first frame a capture keeps; the geometry is checked by arithmetic,
 * because "the curtain is closed" is a statement about rectangles.
 */

const pack = new Function('React', `${CurtainsSource}\nreturn { AnimatedCurtain, engine: mockyCt, mayAnimate: mockyCtMayAnimate }`)(React) as {
  AnimatedCurtain: React.FC<Record<string, unknown>>
  engine: ReturnType<typeof mockyCtEngine>
  mayAnimate: () => boolean
}
const g = globalThis as Record<string, unknown>
const html = (props: Record<string, unknown>, children?: React.ReactNode) =>
  renderToStaticMarkup(React.createElement(pack.AnimatedCurtain, props, children))

function liveWindow(extra: Record<string, unknown> = {}) {
  g.window = { matchMedia: () => ({ matches: false }), ...extra }
  g.document = { hidden: false }
}

afterEach(() => {
  delete g.window
  delete g.document
})

describe('the source', () => {
  it('declares nothing at the top level a screen could collide with', () => {
    const ast = Babel.transform(CurtainsSource, { ast: true, code: false, presets: [['react', { runtime: 'classic' }]] }).ast as unknown as {
      program: { body: { type: string; kind?: string; id?: { name: string }; declarations?: { id: { name: string } }[] }[] }
    }
    const names: string[] = []
    for (const node of ast.program.body) {
      expect(node.type, 'no class at the top level').not.toBe('ClassDeclaration')
      if (node.type === 'VariableDeclaration') {
        expect(node.kind, 'top-level bindings are var, never const or let').toBe('var')
        for (const d of node.declarations!) names.push(d.id.name)
      } else if (node.type === 'FunctionDeclaration') names.push(node.id!.name)
    }
    for (const n of names) expect(CURTAINS_EXPORTS.includes(n) || /^mockyCt/.test(n), n).toBe(true)
    for (const e of CURTAINS_EXPORTS) expect(names).toContain(e)
  })

  it('inlines a self-contained engine', () => {
    // A helper the bundler injected, or a backtick, would break the frame.
    expect(CurtainsSource).not.toMatch(/__name|__vite|`/)
    expect(() => new Function(`return (${mockyCtEngine.toString()})()`)()).not.toThrow()
  })

  it('is loaded by a screen that names it', () => {
    expect(capabilitiesUsedBy('<AnimatedCurtain on={tab}>{x}</AnimatedCurtain>')).toContain('curtains')
    expect(capabilitiesUsedBy('const Curtain = () => null')).not.toContain('curtains')
  })

  it('needs no Motion, so it draws the same with and without it', () => {
    expect(CAPABILITY_MAP.curtains.requires ?? []).toEqual([])
    expect(CurtainsSource).not.toContain('window.Motion')
  })
})

describe('the vocabulary', () => {
  it('tells the model exactly the variants and directions the engine draws', () => {
    expect([...CURTAIN_VARIANTS].sort()).toEqual([...pack.engine.variants].sort())
    expect([...CURTAIN_DIRECTIONS].sort()).toEqual([...pack.engine.directions].sort())
    const card = CURTAINS_COMPONENTS.find((c) => c.name === 'AnimatedCurtain')!.description
    for (const v of CURTAIN_VARIANTS) expect(card, v).toContain(`"${v}"`)
    for (const d of CURTAIN_DIRECTIONS) expect(card, d).toContain(`"${d}"`)
    expect(CAPABILITY_MAP.curtains.components).toBe(CURTAINS_COMPONENTS)
  })

  it('keeps the whole card short enough to print on every screen that loads it', () => {
    const size = CURTAINS_COMPONENTS.reduce((n, c) => n + c.signature.length + c.description.length, 0)
    expect(size).toBeLessThan(6000)
  })

  it('falls back to a fade on a name it does not know, and to each variant’s own direction', () => {
    const e = pack.engine
    expect(e.variantOf('curtain-call')).toBe('fade')
    expect(e.dirOf('stagger-wipe', undefined)).toBe('up')
    expect(e.dirOf('blinds', 'sideways')).toBe('down')
    expect(e.dirOf('wipe', 'left')).toBe('left')
    expect(e.msOf('wipe', 10)).toBe(3000)
    expect(e.msOf('wipe', 0.01)).toBe(300)
    expect(e.msOf('pixels', undefined)).toBeGreaterThan(e.msOf('fade', undefined))
  })

  it('reads a duration written in milliseconds as milliseconds', () => {
    const e = pack.engine
    expect(e.msOf('wipe', 800)).toBe(800)
    expect(e.msOf('wipe', 600)).toBe(600)
    expect(e.msOf('wipe', 1200)).toBe(1200)
    expect(e.msOf('wipe', 20)).toBe(300)
    expect(e.msOf('wipe', 9000)).toBe(3000)
    expect(e.msOf('wipe', 1.5)).toBe(1500)
  })
})

describe('the first frame', () => {
  it('is the children, whole, with or without animations', () => {
    for (const extra of [{}, { __mockyAnimations: false }, { __mockyStill: true }]) {
      liveWindow(extra)
      const out = html({ on: 'a', variant: 'iris', className: 'rounded-2xl p-6', id: 'panel' }, React.createElement('p', null, 'Plans'))
      expect(out).toBe('<div id="panel" class="rounded-2xl p-6" style="position:relative"><p>Plans</p></div>')
    }
  })

  it('keeps a position the screen chose, and its own tag', () => {
    liveWindow()
    expect(html({ on: 1, className: 'absolute inset-0' }, 'x')).toBe('<div class="absolute inset-0">x</div>')
    expect(html({ on: 1, as: 'section', style: { position: 'sticky' } }, 'x')).toBe('<section style="position:sticky">x</section>')
  })

  it('renders the curtain nowhere until something changes', () => {
    liveWindow()
    expect(html({ on: 'a', variant: 'pixels' }, 'x')).not.toContain('data-mocky-curtain')
  })

  it('refuses to animate a capture, a hidden page, reduced motion or "Sans animation"', () => {
    liveWindow()
    expect(pack.mayAnimate()).toBe(true)
    liveWindow({ __mockyStill: true })
    expect(pack.mayAnimate()).toBe(false)
    liveWindow({ __mockyAnimations: false })
    expect(pack.mayAnimate()).toBe(false)
    liveWindow({ matchMedia: () => ({ matches: true }) })
    expect(pack.mayAnimate()).toBe(false)
    g.window = { matchMedia: () => ({ matches: false }) }
    g.document = { hidden: true }
    expect(pack.mayAnimate()).toBe(false)
  })
})

/* ---------------------------------------------------------------- geometry */

const W = 900
const H = 560
const engine = mockyCtEngine()

/** The scale a transform string leaves on an axis: scaleX(0) → 0, none → 1. */
function scaleOf(transform: string | undefined, axis: 'X' | 'Y'): number {
  const m = transform?.match(new RegExp(`scale${axis}\\(([\\d.]+)\\)`))
  return m ? Number(m[1]) : 1
}
function translateOf(transform: string | undefined): number {
  const m = transform?.match(/translate[XY]\((-?[\d.]+)(px|%)\)/)
  return m ? Number(m[1]) : 0
}

/** Is point (x, y) under piece p in the given keyframe state (a = start, b = end) of a half? */
function covers(p: CurtainPiece, half: 'c' | 'v', state: 'a' | 'b', x: number, y: number): boolean {
  const k = p[half][state]
  if (k.opacity === '0') return false
  if (k.clipPath) return insideClip(k.clipPath, x, y)
  const t = k.transform
  if (t && /skew/.test(t)) return insideWipe(p, t, x, y)
  const origin = (half === 'v' && p.vo) || p.o || ''
  let { l, t: top, w, h } = p
  const sx = scaleOf(t, 'X')
  const sy = scaleOf(t, 'Y')
  if (sx === 0 || sy === 0) return false
  if (sx !== 1) { const nw = w * sx; if (origin === 'right') l += w - nw; w = nw }
  if (sy !== 1) { const nh = h * sy; if (origin === 'bottom') top += h - nh; h = nh }
  if (t && /translate/.test(t)) {
    const v = translateOf(t)
    const d = /%/.test(t) ? (v / 100) * (/X/.test(t) ? w : h) : v
    if (/X/.test(t)) l += d
    else top += d
  }
  return x >= l && x <= l + w && y >= top && y <= top + h
}
function insideWipe(p: CurtainPiece, t: string, x: number, y: number): boolean {
  const tr = Number(t.match(/translate[XY]\((-?[\d.]+)px\)/)![1])
  const deg = Number(t.match(/skew[XY]\((-?[\d.]+)deg\)/)![1])
  const tan = Math.tan((deg * Math.PI) / 180)
  if (/skewX/.test(t)) {
    const shift = (y - (p.t + p.h / 2)) * tan + tr
    return x >= p.l + shift && x <= p.l + p.w + shift
  }
  const shift = (x - (p.l + p.w / 2)) * tan + tr
  return y >= p.t + shift && y <= p.t + p.h + shift
}
function insideClip(clip: string, x: number, y: number): boolean {
  const c = clip.match(/circle\(([\d.]+)px at (-?[\d.]+)px (-?[\d.]+)px\)/)
  if (c) return Math.hypot(x - Number(c[2]), y - Number(c[3])) < Number(c[1])
  const pts = clip.slice('polygon('.length, -1).split(',').map((s) => s.trim().split(' ').map((n) => parseFloat(n)))
  let inside = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]
    const [xj, yj] = pts[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
/** A grid of probes, corners and edges included (nudged half a pixel inside). */
const PROBES: [number, number][] = []
for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) PROBES.push([Math.min(W - 0.5, Math.max(0.5, (i / 12) * W)), Math.min(H - 0.5, Math.max(0.5, (j / 8) * H))])
const anyCovers = (ps: CurtainPiece[], half: 'c' | 'v', state: 'a' | 'b', x: number, y: number) => ps.some((p) => covers(p, half, state, x, y))

describe('the curtain closes over all of the area, and opens all of it', () => {
  for (const variant of CURTAIN_VARIANTS) {
    for (const dir of CURTAIN_DIRECTIONS) {
      it(`${variant} ${dir}`, () => {
        const ps = engine.pieces(variant, dir, W, H, [120, -40], 0)
        expect(ps.length).toBeGreaterThan(0)
        for (const [x, y] of PROBES) {
          expect(anyCovers(ps, 'c', 'b', x, y), `closed at ${x},${y}`).toBe(true)
          expect(anyCovers(ps, 'c', 'a', x, y), `open before covering at ${x},${y}`).toBe(false)
          expect(anyCovers(ps, 'v', 'a', x, y), `still closed when the reveal starts at ${x},${y}`).toBe(true)
          expect(anyCovers(ps, 'v', 'b', x, y), `open after the reveal at ${x},${y}`).toBe(false)
        }
        for (const p of ps) {
          for (const k of [p.c, p.v]) {
            expect(k.at).toBeGreaterThanOrEqual(0)
            expect(k.at + k.len).toBeLessThanOrEqual(1.0000001)
            expect(Object.keys(k.a).sort()).toEqual(Object.keys(k.b).sort())
          }
        }
      })
    }
  }
})

describe('the shape of each curtain', () => {
  it('leaves no hairline between two strips', () => {
    for (const variant of ['blinds', 'shutter', 'stagger-wipe']) {
      const ps = engine.pieces(variant, 'down', W, H, null, 0)
      const across = variant === 'blinds' ? ps.map((p) => [p.t, p.t + p.h]) : ps.map((p) => [p.l, p.l + p.w])
      across.sort((a, b) => a[0] - b[0])
      for (let i = 1; i < across.length; i++) expect(across[i][0], variant).toBeLessThan(across[i - 1][1])
    }
  })

  it('closes blinds from the edge it travels from', () => {
    const down = engine.pieces('blinds', 'down', W, H, null, 0)
    expect(down[0].t).toBe(0)
    expect(down[0].c.at).toBe(0)
    const up = engine.pieces('blinds', 'up', W, H, null, 0)
    expect(up[0].t + up[0].h).toBe(H)
    expect(up[0].o).toBe('bottom')
    expect(up[0].vo).toBe('top')
  })

  it('brings shutter teeth from both edges', () => {
    const ps = engine.pieces('shutter', 'down', W, H, null, 0)
    expect(ps[0].o).toBe('top')
    expect(ps[1].o).toBe('bottom')
    expect(ps[0].vo).toBe('bottom')
  })

  it('opens an iris from the click, wherever it was, and reaches the farthest corner', () => {
    const [p] = engine.pieces('iris-click', 'right', W, H, [0, 0], 0)
    expect(p.c.a.clipPath).toContain('at 0px 0px')
    expect(Number(p.c.b.clipPath.match(/circle\((\d+)px/)![1])).toBeGreaterThanOrEqual(Math.hypot(W, H))
    const [centre] = engine.pieces('iris', 'right', W, H, [0, 0], 0)
    expect(centre.c.a.clipPath).toContain(`at ${W / 2}px ${H / 2}px`)
    const [none] = engine.pieces('iris-click', 'right', W, H, null, 0)
    expect(none.c.a.clipPath).toContain(`at ${W / 2}px ${H / 2}px`)
  })

  it('dissolves pixels in a bounded, deterministic grid that starts at the start edge', () => {
    const a = engine.pieces('pixels', 'down', 2560, 1600, null, 0)
    expect(a.length).toBeLessThanOrEqual(260)
    expect(engine.pieces('pixels', 'down', 2560, 1600, null, 0)).toEqual(a)
    const small = engine.pieces('pixels', 'down', W, H, null, 0)
    const top = small.filter((p) => p.t === 0).map((p) => p.c.at)
    const bottom = small.filter((p) => p.t + p.h === H).map((p) => p.c.at)
    const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length
    expect(mean(top)).toBeLessThan(mean(bottom))
    expect(engine.pieces('pixels', 'down', 3, 3, null, 0).length).toBe(1)
  })

  it('gives doors two leaves that meet and part', () => {
    const ps = engine.pieces('doors', 'right', W, H, null, 0)
    expect(ps).toHaveLength(2)
    expect(ps[0].c.a.transform).toBe('translateX(-100%)')
    expect(ps[1].v.b.transform).toBe('translateX(100%)')
    expect(engine.pieces('doors', 'down', W, H, null, 0)[0].c.a.transform).toBe('translateY(-100%)')
  })
})

/* ---------------------------------------------------------------- playing */

interface FakeAnim { finished: Promise<void>; done: () => void; reversed: boolean; cancelled: boolean; cancel: () => void; reverse: () => void }
function fakeHost(animate = true) {
  const anims: FakeAnim[] = []
  const children: Record<string, unknown>[] = []
  const makeAnim = (): FakeAnim => {
    let done = () => {}
    const a: FakeAnim = {
      finished: new Promise<void>((r) => (done = r)),
      done: () => done(),
      reversed: false,
      cancelled: false,
      cancel: () => { a.cancelled = true },
      reverse: () => {
        a.reversed = true
        a.finished = new Promise<void>((r) => (a.done = r))
      },
    }
    a.done = () => done()
    return a
  }
  const doc = {
    createElement: () => {
      const el: Record<string, unknown> = { style: {} }
      if (animate) el.animate = () => { const a = makeAnim(); anims.push(a); return a }
      return el
    },
  }
  const host = {
    clientWidth: W,
    clientHeight: H,
    style: {} as Record<string, string>,
    ownerDocument: doc,
    get firstChild() { return children[0] ?? null },
    appendChild: (c: Record<string, unknown>) => children.push(c),
    removeChild: (c: Record<string, unknown>) => children.splice(children.indexOf(c), 1),
  }
  return { host: host as unknown as HTMLElement, anims, children }
}
const tick = () => new Promise((r) => setTimeout(r, 0))

describe('a curtain playing', () => {
  it('covers, waits to be told, uncovers, and cleans up after itself', async () => {
    const { host, anims, children } = fakeHost()
    const log: string[] = []
    const ctl = engine.play(host, { variant: 'blinds', color: '#123456', onCovered: () => log.push('covered'), onDone: () => log.push('done') })
    expect(ctl.state()).toBe('covering')
    expect(children.length).toBeGreaterThan(4)
    expect((children[0].style as Record<string, string>).background).toBe('#123456')
    expect(host.style.pointerEvents).toBe('auto')
    anims.forEach((a) => a.done())
    await tick()
    expect(log).toEqual(['covered'])
    expect(host.style.background).toBe('#123456')
    ctl.reveal(0)
    await tick()
    expect(ctl.state()).toBe('revealing')
    expect(host.style.pointerEvents).toBe('none')
    anims.slice(-children.length).forEach((a) => a.done())
    await tick()
    expect(log).toEqual(['covered', 'done'])
    expect(children).toHaveLength(0)
    expect(host.style.background).toBe('')
  })

  it('closes again from where it is when the view changes while it opens', async () => {
    const { host, anims } = fakeHost()
    let covered = 0
    const ctl = engine.play(host, { variant: 'wipe', onCovered: () => covered++ })
    anims.forEach((a) => a.done())
    await tick()
    ctl.reveal(0)
    await tick()
    const opening = anims.slice(-1)
    ctl.again()
    expect(opening[0].reversed).toBe(true)
    expect(ctl.state()).toBe('covering')
    opening[0].done()
    await tick()
    expect(covered).toBe(2)
    expect(ctl.state()).toBe('covered')
  })

  it('takes the newest view when it changes again while closed', async () => {
    const { host, anims } = fakeHost()
    let covered = 0
    const ctl = engine.play(host, { variant: 'fade', onCovered: () => covered++ })
    anims.forEach((a) => a.done())
    await tick()
    ctl.again()
    expect(covered).toBe(2)
  })

  it('still swaps the view where the browser has no Web Animations', async () => {
    const { host, children } = fakeHost(false)
    const log: string[] = []
    const ctl = engine.play(host, { variant: 'doors', onCovered: () => log.push('c'), onDone: () => log.push('d') })
    await tick()
    expect(log).toEqual(['c'])
    ctl.reveal(0)
    await tick()
    await tick()
    expect(log).toEqual(['c', 'd'])
    expect(children).toHaveLength(0)
  })

  it('asks an origin given as a function again for the reveal, at the new size', async () => {
    const { host, anims, children } = fakeHost()
    const ctl = engine.play(host, { variant: 'iris-click', origin: (w, h) => [w * 0.25, h * 0.5] })
    expect((children[0].style as Record<string, string>).clipPath).toBe(`circle(0px at ${W * 0.25}px ${H * 0.5}px)`)
    anims.forEach((a) => a.done())
    await tick()
    ;(host as unknown as { clientWidth: number }).clientWidth = 400
    ctl.reveal(0)
    await tick()
    expect((children[0].style as Record<string, string>).clipPath).toMatch(/ at 100px 280px\)$/)
  })

  it('goes back the way it came when told to retract while covering, and never covers', async () => {
    const { host, anims, children } = fakeHost()
    const log: string[] = []
    const ctl = engine.play(host, { variant: 'stagger-wipe', onCovered: () => log.push('c'), onDone: () => log.push('d') })
    const closing = anims.slice()
    ctl.retract()
    expect(closing.every((a) => a.reversed)).toBe(true)
    expect(ctl.state()).toBe('revealing')
    expect(host.style.pointerEvents).toBe('none')
    closing.forEach((a) => a.done())
    await tick()
    expect(log).toEqual(['d'])
    expect(children).toHaveLength(0)
    // Only while covering: a closed curtain has made its change already.
    const b = fakeHost()
    const shut = engine.play(b.host, { variant: 'fade' })
    b.anims.forEach((a) => a.done())
    await tick()
    shut.retract()
    expect(shut.state()).toBe('covered')
  })

  it('stops at once when cancelled, and never calls back afterwards', async () => {
    const { host, anims, children } = fakeHost()
    const log: string[] = []
    const ctl = engine.play(host, { variant: 'pixels', onCovered: () => log.push('c') })
    ctl.cancel()
    expect(children).toHaveLength(0)
    expect(anims.every((a) => a.cancelled)).toBe(true)
    anims.forEach((a) => a.done())
    await tick()
    expect(log).toEqual([])
    expect(ctl.state()).toBe('done')
  })
})

/* ---------------------------------------------------------------- the component, mounted */

/*
 * The suite has no DOM, so AnimatedCurtain is mounted by a few lines that play
 * React's part: hooks by call order, effects after each render with their
 * dependencies compared, refs attached to fake nodes by their place in the
 * tree. Enough to run the component's own state machine — which view is on
 * screen, when the curtain is closed, what is cleaned up — rather than only
 * its engine on a fake host.
 */
class FakeNode {
  style: Record<string, string> = {}
  kids: FakeNode[] = []
  listeners: Record<string, ((e: unknown) => void)[]> = {}
  clientWidth = W
  clientHeight = H
  rect = { left: 0, top: 0, width: W, height: H }
  animate?: () => FakeAnim
  constructor(public ownerDocument: { createElement: () => FakeNode }) {}
  get firstChild() { return this.kids[0] ?? null }
  appendChild(c: FakeNode) { this.kids.push(c) }
  removeChild(c: FakeNode) { this.kids.splice(this.kids.indexOf(c), 1) }
  getBoundingClientRect() { return { ...this.rect, right: this.rect.left + this.rect.width, bottom: this.rect.top + this.rect.height } }
  addEventListener(t: string, f: (e: unknown) => void) { (this.listeners[t] ||= []).push(f) }
  removeEventListener(t: string, f: (e: unknown) => void) { this.listeners[t] = (this.listeners[t] || []).filter((x) => x !== f) }
}

interface El { type: unknown; props: Record<string, unknown> & { children?: unknown } }

function mount(opts: { animate?: boolean; window?: Record<string, unknown>; css?: unknown } = {}) {
  const anims: FakeAnim[] = []
  const makeAnim = (): FakeAnim => {
    const a = { reversed: false, cancelled: false } as FakeAnim
    let resolve = () => {}
    a.finished = new Promise<void>((r) => (resolve = r))
    a.done = () => resolve()
    a.cancel = () => { a.cancelled = true }
    a.reverse = () => { a.reversed = !a.reversed }
    return a
  }
  const doc = {
    hidden: false,
    activeElement: null,
    body: {},
    createElement: (): FakeNode => {
      const n = new FakeNode(doc)
      if (opts.animate !== false) n.animate = () => { const a = makeAnim(); anims.push(a); return a }
      return n
    },
  }
  const winListeners: Record<string, ((e: unknown) => void)[]> = {}
  const scrolls: unknown[] = []
  const win: Record<string, unknown> = {
    matchMedia: () => ({ matches: false }),
    scrollY: 0,
    scrollTo: (...a: unknown[]) => { scrolls.push(a[0]); win.scrollY = 0 },
    addEventListener: (t: string, f: (e: unknown) => void) => { (winListeners[t] ||= []).push(f) },
    removeEventListener: (t: string, f: (e: unknown) => void) => { winListeners[t] = (winListeners[t] || []).filter((x) => x !== f) },
    ...opts.window,
  }

  const slots: unknown[] = []
  let cursor = 0
  let pending: { k: number; fn: () => unknown; deps?: unknown[] }[] = []
  let dirty = false
  let rendering = false
  let scheduled = false
  let props: Record<string, unknown> = {}
  let tree: El | null = null
  const nodes = new Map<string, FakeNode>()
  let attached = new Map<{ current: unknown }, string>()

  const schedule = () => {
    dirty = true
    if (rendering || scheduled) return
    scheduled = true
    queueMicrotask(() => { scheduled = false; if (dirty) render() })
  }
  const FakeReact = {
    useRef(init: unknown) {
      const k = cursor++
      if (!(k in slots)) slots[k] = { current: init }
      return slots[k]
    },
    useState(init: unknown) {
      const k = cursor++
      if (!(k in slots)) {
        const cell: [unknown, (v: unknown) => void] = [init, (v) => {
          const next = typeof v === 'function' ? (v as (x: unknown) => unknown)(cell[0]) : v
          if (!Object.is(next, cell[0])) { cell[0] = next; schedule() }
        }]
        slots[k] = cell
      }
      const cell = slots[k] as [unknown, unknown]
      return [cell[0], cell[1]]
    },
    useCallback(fn: unknown) {
      const k = cursor++
      if (!(k in slots)) slots[k] = fn
      return slots[k]
    },
    useEffect(fn: () => unknown, deps?: unknown[]) {
      const k = cursor++
      const prev = slots[k] as { deps?: unknown[] } | undefined
      if (!prev || !deps || !prev.deps || deps.some((d, j) => !Object.is(d, prev.deps![j]))) pending.push({ k, fn, deps })
    },
    createElement(type: unknown, p: Record<string, unknown> | null, ...children: unknown[]): El {
      return { type, props: { ...(p || {}), children: children.length <= 1 ? children[0] : children } }
    },
  }
  const kit = new Function('React', 'window', 'document', 'CSS', `${CurtainsSource}\nreturn { AnimatedCurtain }`)(FakeReact, win, doc, opts.css) as {
    AnimatedCurtain: (p: Record<string, unknown>) => El
  }

  function walk(el: unknown, path: string, seen: Map<{ current: unknown }, string>) {
    if (!el || typeof el !== 'object') return
    if (Array.isArray(el)) { el.forEach((c, i) => walk(c, `${path}.${i}`, seen)); return }
    const e = el as El
    const ref = e.props?.ref as { current: unknown } | undefined
    if (ref) {
      let n = nodes.get(path)
      if (!n) { n = doc.createElement(); nodes.set(path, n) }
      ref.current = n
      seen.set(ref, path)
    }
    walk(e.props?.children, `${path}/`, seen)
  }
  function render() {
    rendering = true
    dirty = false
    cursor = 0
    tree = kit.AnimatedCurtain(props)
    rendering = false
    const seen = new Map<{ current: unknown }, string>()
    walk(tree, '0', seen)
    // A ref whose element is gone is nulled, and its node forgotten: the
    // element mounted again is a new node, as in a browser.
    for (const [ref, path] of attached) if (!seen.has(ref)) { ref.current = null; nodes.delete(path) }
    attached = seen
    const run = pending
    pending = []
    for (const e of run) {
      const prev = slots[e.k] as { cleanup?: unknown } | undefined
      if (prev && typeof prev.cleanup === 'function') prev.cleanup()
      const slot: { deps?: unknown[]; cleanup?: unknown } = { deps: e.deps }
      slots[e.k] = slot
      slot.cleanup = e.fn()
    }
    if (dirty) render()
  }

  const api = {
    anims,
    win,
    winListeners,
    scrolls,
    set(p: Record<string, unknown>) { props = p; render() },
    get box() { return nodes.get('0')! },
    /** The curtain's host, while one is mounted. */
    get host(): FakeNode | null { for (const [p, n] of nodes) if (p !== '0') return n; return null },
    /** What the area shows: its children, as the text they render. */
    get shown(): string {
      const kids = tree!.props.children as unknown[]
      return String(kids[0])
    },
    get boxStyle() { return tree!.props.style as Record<string, string> },
    get busy() { return tree!.props['aria-busy'] === true },
    unmount() {
      for (const s of slots) if (s && typeof (s as { cleanup?: unknown }).cleanup === 'function') (s as { cleanup: () => void }).cleanup()
      for (const [ref] of attached) ref.current = null
    },
    /** Finish every animation still running, and let the promises settle. */
    async finish() {
      for (const a of anims) a.done()
      await vi.advanceTimersByTimeAsync(0)
    },
  }
  return api
}

describe('AnimatedCurtain, mounted', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }) })
  afterEach(() => { vi.useRealTimers() })

  it('keeps the old view under the closing curtain, then swaps it, then opens', async () => {
    const m = mount()
    m.set({ on: 'a', variant: 'blinds', children: 'A' })
    expect(m.shown).toBe('A')
    expect(m.host).toBeNull()
    m.set({ on: 'b', variant: 'blinds', children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    expect(m.busy).toBe(true)
    expect(m.host!.kids.length).toBeGreaterThan(0)
    expect(m.shown, 'the old view, frozen while the curtain closes').toBe('A')
    await m.finish()
    expect(m.shown, 'swapped once closed').toBe('B')
    await vi.advanceTimersByTimeAsync(100)
    expect(m.host!.style.pointerEvents).toBe('none')
    await m.finish()
    expect(m.busy).toBe(false)
    expect(m.host).toBeNull()
    expect(m.shown).toBe('B')
  })

  it('takes the NEWEST view when the key changes again while it closes', async () => {
    const m = mount()
    m.set({ on: 1, children: 'one' })
    m.set({ on: 2, children: 'two' })
    await vi.advanceTimersByTimeAsync(0)
    m.set({ on: 3, children: 'three' })
    expect(m.shown).toBe('one')
    await m.finish()
    expect(m.shown).toBe('three')
  })

  it('closes again from where it is when the key changes while it opens', async () => {
    const m = mount()
    m.set({ on: 'a', variant: 'wipe', children: 'A' })
    m.set({ on: 'b', variant: 'wipe', children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    await m.finish()
    await vi.advanceTimersByTimeAsync(100)
    const opening = m.anims.slice(-1)[0]
    m.set({ on: 'c', variant: 'wipe', children: 'C' })
    expect(opening.reversed).toBe(true)
    expect(m.shown, 'B stays until the curtain is closed again').toBe('B')
    opening.done()
    await vi.advanceTimersByTimeAsync(0)
    expect(m.shown).toBe('C')
  })

  it('lets a view that keeps its key update in place, with no curtain', async () => {
    const m = mount()
    m.set({ on: 'a', children: 'count 1' })
    m.set({ on: 'a', children: 'count 2' })
    await vi.advanceTimersByTimeAsync(0)
    expect(m.shown).toBe('count 2')
    expect(m.busy).toBe(false)
  })

  it('compares an array or object key by its items, not by identity', async () => {
    const m = mount()
    m.set({ on: ['plans', 2], children: 'P' })
    m.set({ on: ['plans', 2], children: 'P, ticked' })
    await vi.advanceTimersByTimeAsync(0)
    expect(m.busy).toBe(false)
    expect(m.shown).toBe('P, ticked')
    m.set({ on: ['plans', 3], children: 'P3' })
    await vi.advanceTimersByTimeAsync(0)
    expect(m.busy).toBe(true)
    const o = mount()
    o.set({ on: { tab: 'plans' }, children: 'P' })
    o.set({ on: { tab: 'plans' }, children: 'P again' })
    await vi.advanceTimersByTimeAsync(0)
    expect(o.busy).toBe(false)
    o.set({ on: { tab: 'team' }, children: 'T' })
    await vi.advanceTimersByTimeAsync(0)
    expect(o.busy).toBe(true)
  })

  it('swaps at once, with no curtain, when animations are off — and still swaps', async () => {
    const m = mount({ window: { __mockyAnimations: false } })
    m.set({ on: 'a', children: 'A' })
    m.set({ on: 'b', children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    expect(m.shown).toBe('B')
    expect(m.busy).toBe(false)
    expect(m.host).toBeNull()
    expect(m.winListeners.pointerdown ?? []).toHaveLength(0)
  })

  it('is a stacking context of its own only while it plays, and never fullscreen', async () => {
    const m = mount()
    m.set({ on: 'a', children: 'A' })
    expect(m.boxStyle.isolation).toBeUndefined()
    m.set({ on: 'b', children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    expect(m.boxStyle.isolation).toBe('isolate')
    const f = mount()
    f.set({ on: 'a', fullscreen: true, children: 'A' })
    f.set({ on: 'b', fullscreen: true, children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    expect(f.busy).toBe(true)
    expect(f.boxStyle.isolation).toBeUndefined()
  })

  it('opens a fullscreen iris from the click itself, not shifted by the area', async () => {
    const m = mount()
    m.set({ on: 'home', variant: 'iris-click', fullscreen: true, children: 'Home' })
    m.box.rect = { left: 0, top: 192, width: W, height: H }
    m.winListeners.pointerdown[0]({ clientX: 256, clientY: 150 })
    m.set({ on: 'about', variant: 'iris-click', fullscreen: true, children: 'About' })
    await vi.advanceTimersByTimeAsync(0)
    // The fullscreen host is fixed to the window: its rect is the window's.
    expect(m.host!.kids[0].style.clipPath).toBe('circle(0px at 256px 150px)')
  })

  it('scrolls a fullscreen page back to the top under the closed curtain', async () => {
    const m = mount()
    m.set({ on: 1, fullscreen: true, children: 'one' })
    m.win.scrollY = 400
    m.set({ on: 2, fullscreen: true, children: 'two' })
    await vi.advanceTimersByTimeAsync(0)
    expect(m.scrolls).toHaveLength(0)
    await m.finish()
    expect(m.scrolls).toEqual([{ top: 0, left: 0, behavior: 'instant' }])
    const area = mount()
    area.set({ on: 1, children: 'one' })
    area.win.scrollY = 400
    area.set({ on: 2, children: 'two' })
    await vi.advanceTimersByTimeAsync(0)
    await area.finish()
    expect(area.scrolls, 'an area that is not the page keeps the scroll').toHaveLength(0)
  })

  it('drops a click inside the area while the curtain covers it, and only then', async () => {
    const m = mount()
    m.set({ on: 'a', children: 'A' })
    const click = () => {
      const e = { stopped: false, prevented: false, stopPropagation() { e.stopped = true }, preventDefault() { e.prevented = true } }
      for (const f of m.box.listeners.click ?? []) f(e)
      return e.stopped && e.prevented
    }
    expect(click()).toBe(false)
    m.set({ on: 'b', children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    expect(click(), 'covering').toBe(true)
    await m.finish()
    expect(click(), 'covered').toBe(true)
    await vi.advanceTimersByTimeAsync(100)
    expect(click(), 'opening: the new view is in sight').toBe(false)
  })

  it('drops typing inside the area while the curtain covers it, but lets Tab move', async () => {
    const m = mount()
    m.set({ on: 'a', children: 'A' })
    const send = (type: string, key?: string) => {
      const e = { key, stopped: false, prevented: false, stopPropagation() { e.stopped = true }, preventDefault() { e.prevented = true } }
      for (const f of m.box.listeners[type] ?? []) f(e)
      return e.prevented
    }
    expect(send('keydown', 'a')).toBe(false)
    m.set({ on: 'b', children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    expect(send('keydown', 'i')).toBe(true)
    expect(send('beforeinput')).toBe(true)
    expect(send('paste')).toBe(true)
    expect(send('keydown', 'Tab'), 'Tab still moves the focus').toBe(false)
    await m.finish()
    await vi.advanceTimersByTimeAsync(100)
    expect(send('keydown', 'i'), 'opening: the new view takes the keys').toBe(false)
    m.unmount()
    expect(m.box === undefined || (m.box.listeners.keydown ?? []).length === 0).toBe(true)
  })

  it('plays nothing when the key goes back to the view on show before it closes', async () => {
    const m = mount()
    m.set({ on: 'a', variant: 'pixels', children: 'A' })
    m.set({ on: 'b', variant: 'pixels', children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    const closing = m.anims.slice()
    m.set({ on: 'a', variant: 'pixels', children: 'A again' })
    expect(m.shown, 'the view on show is live again at once').toBe('A again')
    expect(closing.every((a) => a.reversed)).toBe(true)
    await m.finish()
    expect(m.busy).toBe(false)
    expect(m.host).toBeNull()
    expect(m.anims, 'no second curtain').toHaveLength(closing.length)
  })

  it('lays the curtain in the padding box of a bordered, rounded area', async () => {
    const cs = {
      borderTopWidth: '8px', borderRightWidth: '8px', borderBottomWidth: '8px', borderLeftWidth: '8px',
      borderTopLeftRadius: '24px', borderTopRightRadius: '24px', borderBottomRightRadius: '6px', borderBottomLeftRadius: '30px 20px',
    }
    const m = mount({ window: { getComputedStyle: () => cs } })
    m.set({ on: 'a', children: 'A' })
    m.set({ on: 'b', children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    expect(m.host!.style.borderTopLeftRadius).toBe('16px 16px')
    expect(m.host!.style.borderBottomRightRadius).toBe('0px 0px')
    expect(m.host!.style.borderBottomLeftRadius).toBe('22px 12px')
    const plain = mount({ window: { getComputedStyle: () => ({ ...cs, borderTopWidth: '0px', borderRightWidth: '0px', borderBottomWidth: '0px', borderLeftWidth: '0px' }) } })
    plain.set({ on: 'a', children: 'A' })
    plain.set({ on: 'b', children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    expect(plain.host!.style.borderTopLeftRadius, 'no border: inherit is already right').toBeUndefined()
  })

  it('lays a fullscreen curtain on the body, out of every stacking context of the page', async () => {
    const targets: unknown[] = []
    g.ReactDOM = { createPortal: (node: unknown, target: unknown) => { targets.push(target); return { type: 'portal', props: { children: node } } } }
    try {
      const m = mount()
      m.set({ on: 'a', fullscreen: true, children: 'A' })
      m.set({ on: 'b', fullscreen: true, children: 'B' })
      await vi.advanceTimersByTimeAsync(0)
      expect(m.host).not.toBeNull()
      expect(targets.length).toBeGreaterThan(0)
      expect(m.shown).toBe('A')
      const area = mount()
      targets.length = 0
      area.set({ on: 'a', children: 'A' })
      area.set({ on: 'b', children: 'B' })
      await vi.advanceTimersByTimeAsync(0)
      expect(targets, 'an area curtain stays in the area').toHaveLength(0)
    } finally {
      delete g.ReactDOM
    }
  })

  it('reads `transition` as `variant`, and never hands it to the DOM', async () => {
    const m = mount()
    m.set({ on: 'a', transition: 'doors', children: 'A' })
    m.set({ on: 'b', transition: 'doors', children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    expect(m.host!.kids).toHaveLength(2)
    liveWindow()
    expect(html({ on: 'a', transition: 'doors' }, 'x')).not.toContain('transition')
  })

  it('paints the text colour instead of a colour the browser cannot paint', async () => {
    const css = { supports: (_: string, v: string) => /^(#|rgb|oklch|red$)/.test(v) }
    const m = mount({ css })
    m.set({ on: 'a', color: 'indigo-600', variant: 'fade', children: 'A' })
    m.set({ on: 'b', color: 'indigo-600', variant: 'fade', children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    expect(m.host!.kids[0].style.background).toBe('currentColor')
    const e = mockyCtEngine()
    g.CSS = css
    try {
      expect(e.colorOf('#4f46e5')).toBe('#4f46e5')
      expect(e.colorOf(' red ')).toBe('red')
      expect(e.colorOf('bg-indigo-600')).toBe('currentColor')
      expect(e.colorOf('transparent')).toBe('currentColor')
      expect(e.colorOf(undefined)).toBe('currentColor')
    } finally {
      delete g.CSS
    }
  })

  it('cleans up after itself when unmounted mid-curtain', async () => {
    const m = mount()
    m.set({ on: 'a', children: 'A' })
    expect(m.winListeners.pointerdown).toHaveLength(1)
    const second = mount()
    second.set({ on: 'x', children: 'X' })
    m.set({ on: 'b', children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    const host = m.host!
    expect(host.kids.length).toBeGreaterThan(0)
    m.unmount()
    expect(host.kids).toHaveLength(0)
    expect(m.anims.every((a) => a.cancelled)).toBe(true)
    expect(m.winListeners.pointerdown ?? []).toHaveLength(0)
    expect(m.box === undefined || (m.box.listeners.click ?? []).length === 0).toBe(true)
    await m.finish()
    await vi.advanceTimersByTimeAsync(500)
    expect(host.kids).toHaveLength(0)
  })

  it('still swaps where the browser has no Web Animations', async () => {
    const m = mount({ animate: false })
    m.set({ on: 'a', children: 'A' })
    m.set({ on: 'b', children: 'B' })
    await vi.advanceTimersByTimeAsync(0)
    await vi.advanceTimersByTimeAsync(0)
    expect(m.shown).toBe('B')
    await vi.advanceTimersByTimeAsync(200)
    expect(m.busy).toBe(false)
  })
})
