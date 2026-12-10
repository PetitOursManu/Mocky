import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Gallery3DSource, GALLERY3D_CAPTIONS, GALLERY3D_COMPONENTS, GALLERY3D_EXPORTS, GALLERY3D_LAYOUTS } from './Gallery3D'

/**
 * The gallery pack rendered by the real React, from the very string the
 * preview prepends. A server render has no frame loop and no ResizeObserver,
 * so what it shows is the first frame — the one a capture keeps and the one
 * that must already be complete.
 */

type Pose = { x: number; y: number; z: number; m: number[]; s: number; o: number; b: number; f: number; k?: number }
type Axis = { x: number; v: number; t: number | null }
type State = { pos: Axis; yaw: Axis; pitch: Axis; side: number; hover: number[]; cur: number }
type Geo = Record<string, unknown> & { n: number; w: number; h: number; P: number; loop?: boolean; periodic?: boolean; blurOn?: boolean; pts?: { lat: number; lon: number }[] }

const pack = new Function(
  'React',
  `${Gallery3DSource}\nreturn { AnimatedGallery, layouts: mockyG3Layouts, captions: mockyG3Captions, cfg: mockyG3Cfg, pose: mockyG3Pose, geo: mockyG3Geo, css: mockyG3Css, axis: mockyG3Axis, wrap: mockyG3Wrap, RX: mockyG3RX, RY: mockyG3RY, RZ: mockyG3RZ, mul: mockyG3Mul, points: mockyG3SpherePoints, front: mockyG3Front, neighbour: mockyG3Neighbour, state: mockyG3NewState, aspect: mockyG3Aspect }`,
)(React) as {
  AnimatedGallery: React.FC<Record<string, unknown>>
  layouts: string[]
  captions: string[]
  cfg: Record<string, { periodic: boolean; drift: boolean }>
  pose: (i: number, g: Geo, s: State) => Pose
  geo: (layout: string, W: number, H: number, n: number, itemWidth: number | undefined, aspect: number) => Geo
  css: (p: Pose, g: Geo, flat: boolean) => Record<string, string | number>
  axis: (a: Axis, dt: number, drift: number, live: boolean) => boolean
  wrap: (d: number, n: number) => number
  RX: (a: number) => number[]
  RY: (a: number) => number[]
  RZ: (a: number) => number[]
  mul: (a: number[], b: number[]) => number[]
  points: (n: number) => { lat: number; lon: number }[]
  front: (s: State, g: Geo) => number
  neighbour: (g: Geo, c: number, dx: number, dy: number) => number
  state: (layout: string, n: number, initial: number, g: Geo) => State
  aspect: (v: unknown, d: number) => number
}

const g = globalThis as Record<string, unknown>
const ITEMS = Array.from({ length: 14 }, (_, i) => ({ src: `/p/${i}.jpg`, alt: `Picture ${i}`, title: `Title ${i}`, caption: `Caption ${i}` }))
const html = (props: Record<string, unknown>) => renderToStaticMarkup(React.createElement(pack.AnimatedGallery, props))

function liveWindow(extra: Record<string, unknown> = {}) {
  g.window = { matchMedia: () => ({ matches: false }), ...extra }
  g.document = { hidden: false }
}
afterEach(() => {
  delete g.window
  delete g.document
})

/** The geometry a layout really runs with, loop flags included. */
function geoFor(layout: string, n: number) {
  const geo = pack.geo(layout, 1200, 620, n, undefined, 0.75)
  const cfg = pack.cfg[layout]
  geo.loop = cfg.periodic || (layout === 'helix' ? n >= 8 : false)
  geo.periodic = cfg.periodic && !geo.open
  geo.blurOn = true
  return geo
}
const apply = (M: number[], v: number[]) => [0, 1, 2].map((r) => M[r * 3] * v[0] + M[r * 3 + 1] * v[1] + M[r * 3 + 2] * v[2])

describe('the closed vocabulary', () => {
  it('draws exactly the layouts and caption modes the card lists', () => {
    expect(pack.layouts).toEqual([...GALLERY3D_LAYOUTS])
    expect(pack.captions).toEqual([...GALLERY3D_CAPTIONS])
    expect(Object.keys(pack.cfg).sort()).toEqual([...GALLERY3D_LAYOUTS].sort())
    const card = GALLERY3D_COMPONENTS.find((c) => c.name === 'AnimatedGallery')!.description
    for (const l of GALLERY3D_LAYOUTS) expect(card, l).toContain(`"${l}"`)
    for (const c of GALLERY3D_CAPTIONS) expect(card, c).toContain(`"${c}"`)
  })

  it('documents every export, and keeps the card short enough to print on every screen', () => {
    expect(GALLERY3D_COMPONENTS.map((c) => c.name).sort()).toEqual([...GALLERY3D_EXPORTS].sort())
    const size = GALLERY3D_COMPONENTS.reduce((n, c) => n + c.signature.length + c.description.length, 0)
    expect(size).toBeLessThan(6000)
  })
})

describe('the source shares one scope with the screen', () => {
  const top = Gallery3DSource.split('\n')

  it('declares nothing with const, let or class at the top level', () => {
    // A duplicate top-level const is a fatal SyntaxError that blanks the frame.
    expect(top.filter((l) => /^(const|let|class)\s/.test(l))).toEqual([])
  })

  it('names every top-level binding as an export or with the pack prefix', () => {
    const names = top.flatMap((l) => {
      const m = /^(?:var|function)\s+([A-Za-z_$][\w$]*)/.exec(l)
      return m ? [m[1]] : []
    })
    expect(names.length).toBeGreaterThan(10)
    for (const n of names) expect(GALLERY3D_EXPORTS.includes(n) || n.startsWith('mockyG3'), n).toBe(true)
  })

  it('never reaches the network, Motion or the module system', () => {
    expect(Gallery3DSource).not.toMatch(/\bimport\s|\brequire\(|fetch\(|https?:\/\/|window\.Motion/)
  })
})

describe('the first frame', () => {
  for (const layout of GALLERY3D_LAYOUTS) {
    for (const anim of [true, false]) {
      it(`${layout}, animations ${anim ? 'on' : 'off'}: every picture, the front one visible, its caption written`, () => {
        liveWindow(anim ? {} : { __mockyAnimations: false })
        const out = html({ layout, items: ITEMS })
        for (const it of ITEMS) {
          expect(out).toContain(`src="${it.src}"`)
          expect(out).toContain(`aria-label="${it.alt} (`)
        }
        // The front card carries aria-current and is fully drawn.
        const front = /<button[^>]*aria-current="true"[^>]*style="([^"]*)"/.exec(out)
        expect(front, 'a front card').not.toBeNull()
        expect(front![1]).toContain('opacity:1')
        expect(front![1]).toContain('visibility:visible')
        expect(front![1]).toContain('matrix3d(')
        // The caption under the gallery names that same card, not a blank.
        const label = /aria-current="true"[^>]*aria-label="Picture (\d+)|aria-label="Picture (\d+) \([^"]*\)" aria-current="true"/.exec(out)
        const k = label![1] ?? label![2]
        expect(out).toContain(`>Title ${k}<`)
        expect(out).toContain(`>Caption ${k}<`)
        expect(out).toContain('role="region"')
        expect(out).toContain('aria-roledescription="carousel"')
      })
    }
  }

  it('draws the still pose for the capture shell: 2D matrices, no perspective, depth as z-index', () => {
    liveWindow({ __mockyStill: true })
    const out = html({ layout: 'sphere', items: ITEMS })
    expect(out).not.toContain('matrix3d(')
    expect(out).not.toContain('perspective')
    expect(out).not.toContain('preserve-3d')
    expect(out).toMatch(/transform:matrix\(/)
    expect(out).toMatch(/z-index:\d+/)
  })

  it('renders a server first frame with no window at all', () => {
    const out = html({ layout: 'coverflow', items: ITEMS.slice(0, 5) })
    expect(out).toContain('aria-current="true"')
    expect(out).toContain('Title 2')
  })

  it('falls back to coverflow on an unknown layout, and survives no items', () => {
    liveWindow()
    expect(html({ layout: 'carousel-3d', items: ITEMS })).toContain('data-g3-layout="coverflow"')
    expect(() => html({ layout: 'sphere' })).not.toThrow()
    // A globe of four is three faint cards round one small one: it is drawn as
    // a coverflow until there are pictures enough for a surface.
    expect(html({ layout: 'sphere', items: ITEMS.slice(0, 4) })).toContain('data-g3-layout="coverflow"')
    expect(html({ layout: 'sphere', items: ITEMS.slice(0, 7) })).toContain('data-g3-layout="sphere"')
    expect(() => html({ layout: 'stack', items: [] })).not.toThrow()
    expect(() => html({ layout: 'ring', items: [ITEMS[0]] })).not.toThrow()
  })

  it('keeps one card in the tab order (roving focus) and real buttons for every control', () => {
    liveWindow()
    const out = html({ layout: 'cards', items: ITEMS, autoplay: 3, labels: { prev: 'Précédente', next: 'Suivante', pause: 'Pause' } })
    expect(out.match(/data-g3-item="" tabindex="0"/g)?.length).toBe(1)
    expect(out).toContain('aria-label="Précédente"')
    expect(out).toContain('aria-label="Suivante"')
    expect(out).toContain('aria-label="Pause"')
  })

  it('offers no pause button when nothing may move', () => {
    liveWindow({ __mockyAnimations: false })
    expect(html({ layout: 'barrel', items: ITEMS, autoplay: 3 })).not.toContain('aria-label="Pause"')
  })

  it('puts the titles over the pictures in overlay mode, and writes none in none', () => {
    liveWindow()
    const over = html({ layout: 'coverflow', items: ITEMS, captions: 'overlay' })
    for (const it of ITEMS) expect(over).toContain(`>${it.title}<`)
    const none = html({ layout: 'coverflow', items: ITEMS, captions: 'none', controls: false })
    expect(none).not.toContain('Caption 0')
  })

  it('holds still under reduced motion and in a hidden document, and offers no pause there', () => {
    for (const win of [{ matchMedia: () => ({ matches: true }) }, {}]) {
      g.window = win
      g.document = { hidden: !('matchMedia' in win) }
      const out = html({ layout: 'barrel', items: ITEMS, autoplay: 3 })
      expect(out).not.toContain('aria-label="Pause"')
      expect(out).not.toContain('will-change')
      expect(out).toMatch(/aria-current="true"[^>]*style="[^"]*opacity:1/)
      expect(out).toContain('>Title 0<')
    }
  })

  it('reads the item shapes a model is likely to write', () => {
    liveWindow()
    expect(html({ items: ['/a.jpg', '/b.jpg', '/c.jpg'] }).match(/<img /g)?.length).toBe(3)
    const aliases = html({ items: [{ image: '/a.jpg', name: 'A' }, { url: '/b.jpg', label: 'B' }, { img: { src: '/c.jpg' }, description: 'C' }] })
    for (const s of ['/a.jpg', '/b.jpg', '/c.jpg']) expect(aliases).toContain(`src="${s}"`)
    expect(aliases).toContain('aria-label="A (1/3)"')
    const kids = html({ layout: 'stack', children: [React.createElement('img', { key: 1, src: '/x.jpg', alt: 'X' }), React.createElement('img', { key: 2, src: '/y.jpg', alt: 'Y' })] })
    expect(kids).toContain('src="/x.jpg"')
    expect(kids).toContain('aria-label="Y (2/2)"')
  })

  it('never lays the stage out at zero height: its height is a flex basis, whatever the classes say', () => {
    liveWindow()
    for (const className of ['w-full h-full', 'h-auto', '', 'h-[560px]']) {
      const out = html({ layout: 'coverflow', items: ITEMS, className })
      expect(out, className).toMatch(/flex:1 1 \d{3}px;min-height:0/)
    }
    // An aspect-ratio box would otherwise grow to fit that basis.
    // Anywhere in the class list: the source is a template literal, and a
    // regex whose backslash it ate matched "aspect-" only at the start.
    for (const className of ['aspect-video', 'w-full aspect-video', 'rounded-xl aspect-[4/3] mt-6', 'w-full\taspect-square']) {
      expect(html({ items: ITEMS, className }), className).toMatch(/data-g3-layout="coverflow" style="position:relative;display:flex;flex-direction:column;min-height:0/)
    }
    for (const className of ['w-full aspect-video min-h-[300px]', 'w-full h-[400px]', 'xaspect-video']) {
      expect(html({ items: ITEMS, className }), className).not.toMatch(/flex-direction:column;min-height:0/)
    }
  })

  it('turns autoplay into a loop on the layouts that end, unless the page says loop={false}', () => {
    liveWindow()
    const open = html({ layout: 'coverflow', items: ITEMS, autoplay: 3 })
    expect(open).not.toMatch(/aria-disabled="true"[^>]*aria-label="Next"/)
    expect(open).not.toMatch(/aria-disabled="true"[^>]*aria-label="Previous"/)
    const ends = html({ layout: 'coverflow', items: ITEMS, autoplay: 3, loop: false, initial: 0 })
    expect(ends).toMatch(/aria-disabled="true"[^>]*aria-label="Previous"/)
    // Never the attribute: a disabled button drops the keyboard's focus.
    expect(ends).not.toMatch(/<button[^>]* disabled=""/)
  })

  it('draws a card face with renderItem instead of the picture', () => {
    liveWindow()
    const out = html({ layout: 'stack', items: ITEMS.slice(0, 4), renderItem: (it: { title: string }) => React.createElement('b', null, 'Face ' + it.title) })
    expect(out).toContain('<b>Face Title 0</b>')
    expect(out).not.toContain('<img')
  })
})

describe('the geometry', () => {
  it('builds rotations the way CSS does (y down, z towards the viewer)', () => {
    const a = 0.7
    const fy = apply(pack.RY(a), [0, 0, 1])
    expect(fy[0]).toBeCloseTo(Math.sin(a))
    expect(fy[2]).toBeCloseTo(Math.cos(a))
    const fx = apply(pack.RX(a), [0, 0, 1])
    expect(fx[1]).toBeCloseTo(-Math.sin(a)) // rotateX(+) tilts the face UP
    const fz = apply(pack.RZ(a), [1, 0, 0])
    expect(fz[1]).toBeCloseTo(Math.sin(a)) // rotateZ(+) turns clockwise on screen
  })

  it('spreads the sphere evenly, in reading order, and brings any card to the front', () => {
    const pts = pack.points(30)
    // Every point once, from the top band to the bottom one.
    expect(new Set(pts.map((p) => `${p.lat},${p.lon}`)).size).toBe(30)
    expect(Math.max(...pts.slice(0, 3).map((p) => p.lat))).toBeGreaterThan(1.2)
    expect(Math.min(...pts.slice(-3).map((p) => p.lat))).toBeLessThan(-1.2)
    // Consecutive items are neighbours on the globe — "Next" moves one card,
    // where raw Fibonacci order jumped 137° every time.
    const angle = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) =>
      Math.acos(Math.min(1, Math.sin(a.lat) * Math.sin(b.lat) + Math.cos(a.lat) * Math.cos(b.lat) * Math.cos(a.lon - b.lon)))
    const steps = pts.slice(1).map((p, i) => angle(pts[i], p))
    const spacing = Math.sqrt((4 * Math.PI) / 30)
    expect(Math.max(...steps)).toBeLessThan(spacing * 2.2)
    expect(steps.reduce((a, b) => a + b, 0) / steps.length).toBeLessThan(spacing * 1.3)
    const geo = geoFor('sphere', 30)
    for (const i of [7, 15, 22]) {
      const s = pack.state('sphere', 30, i, geo)
      const p = pack.pose(i, geo, s)
      expect(p.f).toBeCloseTo(1, 5)
      expect(Math.hypot(p.x, p.y, p.z)).toBeLessThan(1e-6)
      expect(pack.front(s, geo)).toBe(i)
    }
  })

  it('finds a sphere neighbour that really lies in the direction asked', () => {
    const geo = geoFor('sphere', 30)
    const c = 15
    const right = pack.neighbour(geo, c, 1, 0)
    expect(right).not.toBe(c)
    const s = pack.state('sphere', 30, c, geo)
    expect(pack.pose(right, geo, s).x).toBeGreaterThan(0)
    expect(pack.pose(pack.neighbour(geo, c, 0, -1), geo, s).y).toBeLessThan(0)
  })

  it('never shows a picture from behind: a card past edge-on is turned to face the viewer', () => {
    for (const layout of ['barrel', 'sphere']) {
      const geo = geoFor(layout, 14)
      const s = pack.state(layout, 14, 0, geo)
      for (let i = 0; i < 14; i++) {
        const p = pack.pose(i, geo, s)
        // The face normal after the pose always points at the EYE (the camera
        // sits P in front of the stage), not merely towards +z.
        const nrm = apply(p.m, [0, 0, 1])
        const v = [p.x, p.y, p.z - geo.P]
        expect(-(nrm[0] * v[0] + nrm[1] * v[1] + nrm[2] * v[2]), `${layout} #${i}`).toBeGreaterThanOrEqual(-1e-6)
      }
    }
  })

  it('darkens the far cards of a deck and a helix rather than letting the front ones show through', () => {
    // A card at an opacity under 1 shows the cards in front of it THROUGH its
    // picture: the depth cue is brightness, opacity only where nothing overlaps.
    const deck = geoFor('stack', 8)
    const sd = pack.state('stack', 8, 0, deck)
    for (let i = 0; i <= (deck.depth as number); i++) {
      const p = pack.pose(i, deck, sd)
      expect(p.o, `stack #${i}`).toBe(1)
      if (i > 0) expect(p.k!, `stack #${i}`).toBeGreaterThan(pack.pose(i - 1, deck, sd).k ?? 0)
    }
    expect(String(pack.css(pack.pose(3, deck, sd), deck, false).filter)).toMatch(/^brightness\(0\.\d+\)$/)
    expect(pack.css(pack.pose(0, deck, sd), deck, false).filter).toBe('none')
    const hx = geoFor('helix', 14)
    const sh = pack.state('helix', 14, 0, hx)
    for (const i of [1, 2, 3, 4]) {
      const p = pack.pose(i, hx, sh)
      expect(p.o, `helix #${i}`).toBe(1)
    }
    expect(pack.pose(3, hx, sh).k!).toBeGreaterThan(0.3)
  })

  it('keeps a stage with no height of its own above the fold of a desktop screen', () => {
    liveWindow()
    for (const layout of GALLERY3D_LAYOUTS) {
      const out = html({ layout, items: ITEMS })
      const basis = Number(/flex:1 1 (\d+)px/.exec(out)![1])
      expect(basis, layout).toBeLessThanOrEqual(640)
      expect(basis, layout).toBeGreaterThanOrEqual(300)
    }
  })

  it('moves every layout without a jump, across loops and wraps', () => {
    // Stepping the position by a hundredth of a card, no visible card may leap
    // or flash: that is how a seam at the wrap point, or a stack card changing
    // places, would show.
    const jumps: string[] = []
    for (const layout of GALLERY3D_LAYOUTS) {
      const n = 12
      const geo = geoFor(layout, n)
      const s = pack.state(layout, n, 0, geo)
      const wraps = geo.loop || layout === 'stack'
      let prev: Pose[] | null = null
      for (let k = 0; k <= (wraps ? 2 * n : n - 1) * 100; k++) {
        if (layout === 'sphere') { s.yaw.x = (k / 100) * 0.4; s.pitch.x = Math.sin(k / 300) * 0.9 }
        else s.pos.x = wraps ? k / 100 - n : k / 100
        const poses = Array.from({ length: n }, (_, i) => pack.pose(i, geo, s))
        if (prev) {
          for (let i = 0; i < n; i++) {
            const a = prev[i], b = poses[i]
            if (Math.max(a.o, b.o) <= 0.03) continue
            if (Math.abs(b.o - a.o) >= 0.08) jumps.push(`${layout} #${i} opacity at step ${k}`)
            if (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) >= geo.w * 0.12) jumps.push(`${layout} #${i} position at step ${k}`)
          }
        }
        prev = poses
      }
    }
    expect(jumps.slice(0, 10)).toEqual([])
  })

  it('projects the same pose for the capture, nearer cards on top', () => {
    const geo = geoFor('coverflow', 9)
    const s = pack.state('coverflow', 9, 4, geo)
    const front = pack.css(pack.pose(4, geo, s), geo, true)
    const side = pack.css(pack.pose(6, geo, s), geo, true)
    expect(String(front.transform)).toMatch(/^matrix\(1,0,0,1,0,0\)$/)
    expect(String(side.transform)).toMatch(/^matrix\(/)
    expect(Number(front.zIndex)).toBeGreaterThan(Number(side.zIndex))
    // A turned card is foreshortened, never mirrored.
    const a = Number(String(side.transform).slice(7).split(',')[0])
    expect(a).toBeGreaterThan(0)
    expect(a).toBeLessThan(1)
  })

  it('reads an aspect written as a fraction', () => {
    expect(pack.aspect('4/5', 0.75)).toBeCloseTo(0.8)
    expect(pack.aspect('nonsense', 0.75)).toBe(0.75)
    expect(pack.aspect(99, 0.75)).toBe(3.5)
  })
})

describe('the motion', () => {
  it('springs onto its target and stops, even with long frames', () => {
    const a: Axis = { x: 0, v: 0, t: 3 }
    let moving = true
    for (let k = 0; k < 400 && moving; k++) moving = pack.axis(a, 0.05, 0, true)
    expect(moving).toBe(false)
    expect(a.x).toBe(3)
    expect(a.v).toBe(0)
  })

  it('jumps to the target at once when it may not animate', () => {
    const a: Axis = { x: 0, v: 5, t: 7 }
    expect(pack.axis(a, 1 / 60, 0, false)).toBe(false)
    expect(a.x).toBe(7)
  })

  it('carries a fling with no target, then comes to rest; a drift reaches its speed', () => {
    const fling: Axis = { x: 0, v: 4, t: null }
    let k = 0
    while (pack.axis(fling, 1 / 60, 0, true) && k < 2000) k++
    expect(fling.v).toBe(0)
    expect(fling.x).toBeGreaterThan(1)
    expect(fling.x).toBeLessThan(3)
    const drift: Axis = { x: 0, v: 0, t: null }
    for (let j = 0; j < 600; j++) pack.axis(drift, 1 / 60, 0.25, true)
    expect(drift.v).toBeCloseTo(0.25, 3)
  })
})

describe('the pack in the registry', () => {
  it('is loaded by a screen that names AnimatedGallery, and offered on the words that ask for it', async () => {
    const { capabilitiesUsedBy, selectCapabilities } = await import('../select')
    expect(capabilitiesUsedBy('<AnimatedGallery layout="sphere" items={PICS} />')).toContain('gallery3d')
    expect(selectCapabilities('Une galerie 3D de nos projets, en sphère de photos')).toContain('gallery3d')
    expect(selectCapabilities('A coverflow of album covers')).toContain('gallery3d')
    expect(selectCapabilities('A gallery of our latest work, simple grid')).not.toContain('gallery3d')
    expect(selectCapabilities('Une galerie de photos du restaurant')).not.toContain('gallery3d')
  }, 60_000)
})

/* ------------------------------------------------------------------------ *
 * Mounted: the effects, the rebuilds and the cleanups.
 *
 * The repository has no jsdom, and a server render runs no effect — which is
 * where the bugs of a gallery whose list changes live: a state rebuilt under a
 * stale caption, a frame loop cancelled on the wrong object, listeners left on
 * window. So these tests mount the gallery with the real react-dom/client on a
 * DOM just large enough for React and the pack, with a frame queue the test
 * drives by hand (nothing moves unless a test advances it).
 * ------------------------------------------------------------------------ */

type Listener = { fn: (e: FakeEvent) => void; capture: boolean }
type FakeEvent = Record<string, unknown> & { type: string; target: FakeNode; defaultPrevented: boolean }
class FakeNode {
  childNodes: FakeNode[] = []
  parentNode: FakeNode | null = null
  listeners: Record<string, Listener[]> = {}
  nodeType = 1
  nodeName = ''
  data = ''
  constructor(public ownerDocument: FakeDocument | null) {}
  get firstChild() { return this.childNodes[0] ?? null }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] ?? null }
  get nextSibling(): FakeNode | null {
    const p = this.parentNode
    return p ? p.childNodes[p.childNodes.indexOf(this) + 1] ?? null : null
  }
  appendChild(c: FakeNode) {
    c.parentNode?.removeChild(c)
    c.parentNode = this
    this.childNodes.push(c)
    return c
  }
  insertBefore(c: FakeNode, ref: FakeNode | null) {
    if (!ref) return this.appendChild(c)
    c.parentNode?.removeChild(c)
    this.childNodes.splice(this.childNodes.indexOf(ref), 0, c)
    c.parentNode = this
    return c
  }
  removeChild(c: FakeNode) {
    this.childNodes.splice(this.childNodes.indexOf(c), 1)
    c.parentNode = null
    return c
  }
  contains(n: FakeNode | null) {
    for (let k = n; k; k = k.parentNode) if (k === this) return true
    return false
  }
  get nodeValue() { return this.data }
  set nodeValue(v: string) { this.data = v }
  get textContent(): string { return this.nodeType === 3 ? this.data : this.childNodes.map((c) => c.textContent).join('') }
  set textContent(v: string) {
    for (const c of this.childNodes) c.parentNode = null
    this.childNodes = []
    if (v) this.appendChild(this.ownerDocument!.createTextNode(v))
  }
  addEventListener(type: string, fn: Listener['fn'], opts?: boolean | { capture?: boolean }) {
    const capture = typeof opts === 'boolean' ? opts : !!opts?.capture
    ;(this.listeners[type] ??= []).push({ fn, capture })
  }
  removeEventListener(type: string, fn: Listener['fn'], opts?: boolean | { capture?: boolean }) {
    const capture = typeof opts === 'boolean' ? opts : !!opts?.capture
    this.listeners[type] = (this.listeners[type] ?? []).filter((l) => l.fn !== fn || l.capture !== capture)
  }
}
class FakeElement extends FakeNode {
  attrs = new Map<string, string>()
  style: Record<string, unknown> & {
    setProperty: (k: string, v: string, p?: string) => void
    removeProperty: (k: string) => void
    getPropertyPriority: (k: string) => string
  }
  namespaceURI: string
  tagName: string
  /** The task in which visibility last went from hidden to visible. */
  shownInTask = -1
  constructor(doc: FakeDocument, tag: string, ns = 'http://www.w3.org/1999/xhtml') {
    super(doc)
    this.tagName = this.nodeName = tag.toUpperCase()
    this.namespaceURI = ns
    const style: Record<string, unknown> = {}
    const prio: Record<string, string> = {}
    let visibility = ''
    this.style = Object.assign(style, {
      setProperty: (k: string, v: string, p?: string) => { style[k] = v; prio[k] = p ?? '' },
      removeProperty: (k: string) => { delete style[k]; delete prio[k] },
      getPropertyPriority: (k: string) => prio[k] ?? '',
    })
    // Assigning style.transition through the camel-cased attribute is a
    // setProperty with no priority, as in a browser.
    let transition = ''
    Object.defineProperty(style, 'transition', {
      enumerable: true,
      get: () => transition,
      set: (v: string) => { transition = v; prio.transition = '' },
    })
    Object.defineProperty(style, 'visibility', {
      enumerable: true,
      get: () => visibility,
      set: (v: string) => {
        if (visibility === 'hidden' && v !== 'hidden') this.shownInTask = doc.task
        visibility = v
      },
    })
  }
  /** What a transition-duration reset in the page leaves of a visibility flip. */
  private computedHidden() {
    if (this.style.visibility === 'hidden') return true
    const doc = this.ownerDocument!
    if (!doc.transitionReset || this.shownInTask !== doc.task) return false
    if (doc.refuseFresh) return true
    // Only an inline !important `none` outranks the page's !important rule.
    return !(this.style.transition === 'none' && this.style.getPropertyPriority('transition') === 'important')
  }
  setAttribute(k: string, v: unknown) { this.attrs.set(k, String(v)) }
  getAttribute(k: string) { return this.attrs.get(k) ?? null }
  hasAttribute(k: string) { return this.attrs.has(k) }
  removeAttribute(k: string) { this.attrs.delete(k) }
  get clientWidth() { return 1000 }
  get clientHeight() { return 560 }
  getBoundingClientRect() { return { left: 0, top: 0, right: 1000, bottom: 560, width: 1000, height: 560, x: 0, y: 0 } }
  // As a browser does: focus() on an element that COMPUTES as hidden does
  // nothing — including one made visible in this task under a transition, since
  // a visibility transition starts from its old value.
  focus() { if (!this.computedHidden()) this.ownerDocument!.activeElement = this }
  blur() { if (this.ownerDocument!.activeElement === this) this.ownerDocument!.activeElement = this.ownerDocument!.body }
  matches() { return false }
}
class FakeDocument extends FakeNode {
  documentElement: FakeElement
  head: FakeElement
  body: FakeElement
  activeElement: FakeElement | null = null
  hidden = false
  /** Counts the browser's tasks: each batch of frames, each fired key. */
  task = 0
  /** The page carries `*{transition-duration:.01ms!important}` ("Sans animation", a reduced-motion reset). */
  transitionReset = false
  /** focus() refuses a card made visible in this task WHATEVER its inline transition: proves the retry stands alone. */
  refuseFresh = false
  constructor() {
    super(null)
    this.nodeType = 9
    this.nodeName = '#document'
    this.ownerDocument = null
    this.documentElement = new FakeElement(this, 'html')
    this.head = new FakeElement(this, 'head')
    this.body = new FakeElement(this, 'body')
    this.appendChild(this.documentElement)
    this.documentElement.appendChild(this.head)
    this.documentElement.appendChild(this.body)
    this.activeElement = this.body
  }
  createElement(tag: string) { return new FakeElement(this, tag) }
  createElementNS(ns: string, tag: string) { return new FakeElement(this, tag, ns) }
  createTextNode(text: string) {
    const t = new FakeNode(this)
    t.nodeType = 3
    t.nodeName = '#text'
    t.data = text
    return t
  }
  getElementById(id: string) { return all(this, (n) => n.getAttribute('id') === id)[0] ?? null }
}
function all(root: FakeNode, pred: (n: FakeElement) => boolean): FakeElement[] {
  const out: FakeElement[] = []
  const walk = (n: FakeNode) => {
    if (n instanceof FakeElement && pred(n)) out.push(n)
    n.childNodes.forEach(walk)
  }
  walk(root)
  return out
}
/** A bubbling event through capture then bubble listeners, as React expects to receive it on its root. */
function fire(target: FakeNode, type: string, extra: Record<string, unknown> = {}) {
  const path: FakeNode[] = []
  for (let n: FakeNode | null = target; n; n = n.parentNode) path.push(n)
  let stopped = false
  const ev = {
    type, target, bubbles: true, cancelable: true, defaultPrevented: false, timeStamp: Date.now(), isTrusted: true, eventPhase: 0,
    preventDefault() { ev.defaultPrevented = true },
    stopPropagation() { stopped = true },
    ...extra,
  } as FakeEvent
  for (const n of [...path].reverse()) for (const l of n.listeners[type] ?? []) if (l.capture && !stopped) l.fn.call(n, { ...ev, currentTarget: n } as FakeEvent)
  for (const n of path) for (const l of n.listeners[type] ?? []) if (!l.capture && !stopped) l.fn.call(n, ev)
  return ev
}

describe('mounted', () => {
  let doc: FakeDocument
  let win: FakeNode & Record<string, unknown>
  let frames: Map<number, (t: number) => void>
  let clock = 0
  let rafCalls = 0
  let client: typeof import('react-dom/client')
  const saved: Record<string, unknown> = {}
  const GLOBALS = ['window', 'document', 'requestAnimationFrame', 'cancelAnimationFrame', 'IS_REACT_ACT_ENVIRONMENT']

  function install(opts: { animations?: boolean } = {}) {
    for (const k of GLOBALS) saved[k] = g[k]
    doc = new FakeDocument()
    win = Object.assign(new FakeNode(null), {
      document: doc,
      matchMedia: () => ({ matches: false }),
      HTMLIFrameElement: class {},
      __mockyAnimations: opts.animations === false ? false : undefined,
    }) as unknown as FakeNode & Record<string, unknown>
    frames = new Map()
    let id = 0
    g.window = win
    g.document = doc
    g.requestAnimationFrame = (cb: (t: number) => void) => { rafCalls++; frames.set(++id, cb); return id }
    g.cancelAnimationFrame = (k: number) => { frames.delete(k) }
    g.IS_REACT_ACT_ENVIRONMENT = true
  }
  function restore() {
    for (const k of GLOBALS) { if (saved[k] === undefined) delete g[k]; else g[k] = saved[k] }
  }
  /** Runs queued animation frames, 16 ms apart, until none is asked for (or the cap). */
  function runFrames(cap = 400) {
    let k = 0
    while (frames.size && k++ < cap) {
      const batch = [...frames.values()]
      frames.clear()
      clock += 16
      doc.task++
      React.act(() => { for (const cb of batch) cb(clock) })
    }
    return k
  }
  async function mount(el: React.ReactElement, cap = 400) {
    client ??= await import('react-dom/client')
    const container = doc.createElement('div')
    doc.body.appendChild(container)
    const root = client.createRoot(container as unknown as Element)
    React.act(() => root.render(el))
    runFrames(cap)
    return {
      container,
      render: (next: React.ReactElement, c = 400) => { React.act(() => root.render(next)); runFrames(c) },
      unmount: () => React.act(() => root.unmount()),
    }
  }
  const front = (c: FakeNode) => all(c, (n) => n.getAttribute('aria-current') === 'true').map((n) => n.getAttribute('aria-label'))
  const button = (c: FakeNode, label: string) => all(c, (n) => n.tagName === 'BUTTON' && n.getAttribute('aria-label') === label)[0]
  const click = (el: FakeElement) => { React.act(() => { fire(el, 'click', { button: 0, detail: 1 }) }); runFrames() }

  beforeEach(() => { rafCalls = 0 })
  afterEach(() => restore())

  it('keeps the front picture, the caption and the arrows true when a filter changes the list', async () => {
    install({ animations: false })
    const onChange = vi.fn()
    const view = await mount(React.createElement(pack.AnimatedGallery, { layout: 'coverflow', items: ITEMS, onChange }))
    expect(front(view.container)).toEqual(['Picture 6 (7/14)'])
    // Picture 6 survives the filter: it stays in front, at its NEW index.
    view.render(React.createElement(pack.AnimatedGallery, { layout: 'coverflow', items: ITEMS.filter((_, i) => i % 3 === 0), onChange }))
    expect(front(view.container)).toEqual(['Picture 6 (3/5)'])
    expect(view.container.textContent).toContain('Title 6')
    expect(view.container.textContent).toContain('03 / 05')
    expect(button(view.container, 'Next').getAttribute('aria-disabled')).toBeNull()
    expect(all(view.container, (n) => n.getAttribute('tabindex') === '0').map((n) => n.getAttribute('aria-label'))).toEqual(['Picture 6 (3/5)'])
    expect(onChange).toHaveBeenLastCalledWith(2)
    // It does not: the new list starts at its usual pose and says so.
    view.render(React.createElement(pack.AnimatedGallery, { layout: 'coverflow', items: ITEMS.slice(1, 3), onChange }))
    expect(front(view.container)).toEqual(['Picture 1 (1/2)'])
    expect(view.container.textContent).toContain('Title 1')
    expect(onChange).toHaveBeenLastCalledWith(0)
    // And the next card is reached by the arrow, on the new list.
    click(button(view.container, 'Next'))
    expect(front(view.container)).toEqual(['Picture 2 (2/2)'])
    view.unmount()
  })

  it('keeps the same picture in front when the layout changes', async () => {
    install({ animations: false })
    const view = await mount(React.createElement(pack.AnimatedGallery, { layout: 'coverflow', items: ITEMS }))
    for (const layout of ['stack', 'sphere', 'ring', 'cards', 'barrel']) {
      view.render(React.createElement(pack.AnimatedGallery, { layout, items: ITEMS }))
      expect(front(view.container), layout).toEqual(['Picture 6 (7/14)'])
      expect(view.container.textContent, layout).toContain('Title 6')
    }
    view.unmount()
  })

  it('turns the sphere with its previous and next buttons', async () => {
    install({ animations: false })
    const view = await mount(React.createElement(pack.AnimatedGallery, { layout: 'sphere', items: ITEMS }))
    expect(front(view.container)).toEqual(['Picture 7 (8/14)'])
    click(button(view.container, 'Next'))
    expect(front(view.container)).toEqual(['Picture 8 (9/14)'])
    click(button(view.container, 'Previous'))
    click(button(view.container, 'Previous'))
    expect(front(view.container)).toEqual(['Picture 6 (7/14)'])
    view.unmount()
  })

  async function homeEnd(opts: { animations?: boolean; reset?: boolean; refuse?: boolean; label: string }) {
    for (const layout of GALLERY3D_LAYOUTS) {
      install({ animations: opts.animations })
      doc.transitionReset = !!opts.reset || !!opts.refuse
      doc.refuseFresh = !!opts.refuse
      const view = await mount(React.createElement(pack.AnimatedGallery, { layout, items: ITEMS.slice(0, 12) }))
      const first = all(view.container, (n) => n.getAttribute('aria-current') === 'true')[0]
      first.focus()
      expect(doc.activeElement, layout).toBe(first)
      for (const key of ['End', 'Home', 'End', 'ArrowLeft', 'Home']) {
        doc.task++
        const was = front(view.container)[0]
        React.act(() => { fire(doc.activeElement!, 'keydown', { key }) })
        let k = 0
        while (frames.size && k++ < 400) {
          const batch = [...frames.values()]
          frames.clear()
          clock += 16
          doc.task++
          React.act(() => { for (const cb of batch) cb(clock) })
          const act = doc.activeElement!
          const where = `${opts.label} ${layout} ${key} frame ${k}`
          // What a browser would do to a focused element that turned hidden.
          expect(act.style.visibility, where).not.toBe('hidden')
          expect(act.getAttribute('data-g3-item'), where).toBe('')
        }
        const want = key === 'End' ? 'Picture 11 (12/12)' : key === 'Home' ? 'Picture 0 (1/12)' : null
        const now = front(view.container)[0]
        if (want) expect(now, `${opts.label} ${layout} ${key}`).toBe(want)
        else expect(now, `${opts.label} ${layout} ${key}`).not.toBe(was)
        expect(doc.activeElement!.getAttribute('aria-label'), `${opts.label} ${layout} ${key}`).toBe(now)
      }
      view.unmount()
      restore()
    }
  }

  it('keeps the keyboard focus through Home and End, on every layout, animations on', async () => {
    // End starts its target far out of sight, where focus() does nothing; the
    // card left behind then turned hidden and the focus fell to <body>.
    await homeEnd({ label: 'live' })
  })

  it('keeps the keyboard focus through Home and End under a page-wide transition reset', async () => {
    // "Sans animation" puts *{transition-duration:.01ms!important} on the
    // page: a card flipped to visible still computed hidden when focus() ran,
    // the old card was hidden anyway, and the focus fell to <body> on the one
    // frame still mode draws. A reduced-motion reset in a page does the same.
    await homeEnd({ animations: false, reset: true, label: 'still+reset' })
    await homeEnd({ reset: true, label: 'live+reset' })
  })

  it('offers the focus again on the next frame when focus() was refused, even in still mode', async () => {
    // The inline none is one defence; the other is that the old card hides only
    // once the focus has really left it, and a refused hand-off asks for another
    // frame. Still mode draws one frame per key: without the retry, a refusal
    // there left the focus on a card nobody would offer it from again.
    await homeEnd({ animations: false, refuse: true, label: 'still+refused' })
    await homeEnd({ refuse: true, label: 'live+refused' })
  })

  it('takes the cards out of any transition the page sets, and morphs past a reset', async () => {
    install()
    const view = await mount(React.createElement(pack.AnimatedGallery, { layout: 'coverflow', items: ITEMS }))
    const cards = () => all(view.container, (n) => n.getAttribute('data-g3-item') === '')
    for (const c of cards()) {
      expect(c.style.transition).toBe('none')
      expect(c.style.getPropertyPriority('transition')).toBe('important')
    }
    // A layout change glides, with a priority that beats the page's reset.
    React.act(() => { view.render(React.createElement(pack.AnimatedGallery, { layout: 'ring', items: ITEMS })) })
    for (const c of cards()) {
      expect(c.style.transition).toContain('transform')
      expect(c.style.getPropertyPriority('transition')).toBe('important')
    }
    view.unmount()
  })

  it('keeps an arrow focusable at the end of the gallery, and inert', async () => {
    install({ animations: false })
    const view = await mount(React.createElement(pack.AnimatedGallery, { layout: 'runway', items: ITEMS.slice(0, 3), loop: false }))
    const next = () => button(view.container, 'Next')
    next().focus()
    click(next())
    click(next())
    expect(front(view.container)).toEqual(['Picture 2 (3/3)'])
    expect(next().getAttribute('aria-disabled')).toBe('true')
    expect(next().hasAttribute('disabled')).toBe(false)
    expect(doc.activeElement).toBe(next())
    click(next())
    expect(front(view.container)).toEqual(['Picture 2 (3/3)'])
    view.unmount()
  })

  it('lets go of a drag whose pointerup never arrived', async () => {
    install()
    const view = await mount(React.createElement(pack.AnimatedGallery, { layout: 'coverflow', items: ITEMS }))
    const cards = () => all(view.container, (n) => n.getAttribute('aria-current') === 'true')
    const restPose = cards()[0].style.transform
    const stage = all(view.container, (n) => n.style.touchAction === 'pan-y')[0]
    const press = (x: number) => React.act(() => { fire(stage, 'pointerdown', { pointerType: 'mouse', button: 0, buttons: 1, clientX: x, clientY: 280 }) })
    const moveTo = (x: number, buttons = 1) => React.act(() => { fire(win, 'pointermove', { pointerType: 'mouse', buttons, clientX: x, clientY: 282 }) })
    press(500); moveTo(420); moveTo(330)
    runFrames(30)
    expect(frames.size).toBe(1) // a drag holds the loop
    // The pointerup is lost; the next press-and-release (no move) is a click.
    press(500)
    React.act(() => { fire(win, 'pointerup', { pointerType: 'mouse', button: 0 }) })
    runFrames()
    expect(frames.size).toBe(0) // the loop came to rest
    const was = front(view.container)[0]
    click(button(view.container, 'Next'))
    expect(front(view.container)[0]).not.toBe(was)
    // The pictures moved with the caption: the new front card stands where a front card stands.
    expect(cards()[0].style.transform).toBe(restPose)
    expect(frames.size).toBe(0)

    // A mouse moving with no button down ends the drag it belonged to.
    press(500); moveTo(420)
    expect((win.listeners.pointermove ?? []).length).toBe(1)
    moveTo(400, 0)
    expect((win.listeners.pointermove ?? []).length).toBe(0)
    runFrames()
    expect(frames.size).toBe(0)
    expect(cards()[0].style.transform).toBe(restPose)
    view.unmount()
  })

  it('folds the caption bar to one line in a short box, and only there', async () => {
    install({ animations: false })
    const tall = await mount(React.createElement(pack.AnimatedGallery, { layout: 'coverflow', items: ITEMS }))
    expect(all(tall.container, (n) => n.getAttribute('data-g3-bar') === 'compact')).toHaveLength(0)
    tall.unmount()
    const proto = Object.getPrototypeOf(doc.body) as object
    const own = Object.getOwnPropertyDescriptor(proto, 'clientHeight')!
    Object.defineProperty(proto, 'clientHeight', { configurable: true, get: () => 192 })
    try {
      const short = await mount(React.createElement(pack.AnimatedGallery, { layout: 'coverflow', items: ITEMS }))
      expect(all(short.container, (n) => n.getAttribute('data-g3-bar') === 'compact')).toHaveLength(1)
      expect(button(short.container, 'Next').style.width).toBe('32px')
      expect(short.container.textContent).toContain('Title 6')
      expect(short.container.textContent).toContain('07 / 14')
      expect(short.container.textContent).not.toContain('Caption 6')
      short.unmount()
    } finally {
      Object.defineProperty(proto, 'clientHeight', own)
    }
  })

  describe('with timers', () => {
    beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance', 'Date'] }) })
    afterEach(() => { vi.useRealTimers() })
    const tick = (ms: number, cap = 400) => { React.act(() => { vi.advanceTimersByTime(ms) }); runFrames(cap) }

    it('keeps an autoplay going past the last card: a loop from five pictures, a rewind below that', async () => {
      install()
      const six = await mount(React.createElement(pack.AnimatedGallery, { layout: 'coverflow', items: ITEMS.slice(0, 6), autoplay: 2 }))
      expect(front(six.container)).toEqual(['Picture 0 (1/6)'])
      for (let k = 0; k < 6; k++) tick(2000)
      expect(front(six.container)).toEqual(['Picture 0 (1/6)'])
      tick(2000)
      expect(front(six.container)).toEqual(['Picture 1 (2/6)'])
      six.unmount()

      const three = await mount(React.createElement(pack.AnimatedGallery, { layout: 'cards', items: ITEMS.slice(0, 3), autoplay: 2 }))
      expect(front(three.container)).toEqual(['Picture 1 (2/3)'])
      tick(2000)
      expect(front(three.container)).toEqual(['Picture 2 (3/3)'])
      tick(2000)
      expect(front(three.container)).toEqual(['Picture 0 (1/3)'])
      three.unmount()
    })

    it('steps a helix too short to loop rather than drifting every card off the stage', async () => {
      install()
      const view = await mount(React.createElement(pack.AnimatedGallery, { layout: 'helix', items: ITEMS.slice(0, 6), autoplay: 1.5 }))
      const seen = new Set<string>()
      for (let k = 0; k < 24; k++) {
        tick(1500)
        const card = all(view.container, (n) => n.getAttribute('aria-current') === 'true')[0]
        seen.add(card.getAttribute('aria-label')!)
        expect(card.style.visibility, `step ${k}`).not.toBe('hidden')
        expect(Number(card.style.opacity), `step ${k}`).toBeGreaterThan(0.6)
        // Between two steps the loop rests: it is not drifting.
        expect(frames.size, `step ${k}`).toBe(0)
      }
      // It went round, back to the first card after the last.
      expect(seen.size).toBe(6)
      view.unmount()
    })

    it('leaves no frame loop or window listener behind when the list changed and the gallery went away', async () => {
      install()
      // A drifting autoplay never comes to rest: the loop is always live.
      const view = await mount(React.createElement(pack.AnimatedGallery, { layout: 'barrel', items: ITEMS, autoplay: 3 }), 0)
      tick(3000, 20)
      expect(frames.size).toBe(1)
      // The list changes mid-drift: the loop now runs on a NEW state object.
      view.render(React.createElement(pack.AnimatedGallery, { layout: 'barrel', items: ITEMS.slice(0, 9), autoplay: 3 }), 20)
      expect(frames.size).toBe(1)
      // A drag in progress holds listeners on window.
      const stage = all(view.container, (n) => n.style.touchAction === 'pan-y')[0]
      React.act(() => { fire(stage, 'pointerdown', { pointerType: 'mouse', button: 0, clientX: 500, clientY: 280 }) })
      expect((win.listeners.pointermove ?? []).length).toBe(1)
      view.unmount()
      expect(frames.size).toBe(0)
      const before = rafCalls
      tick(5000, 20)
      expect(rafCalls).toBe(before)
      expect((win.listeners.pointermove ?? []).length).toBe(0)
      expect((win.listeners.pointerup ?? []).length).toBe(0)
      expect((doc.listeners.visibilitychange ?? []).length).toBe(0)
    })

    it('keeps the visitor’s pause when the list changes', async () => {
      install()
      const view = await mount(React.createElement(pack.AnimatedGallery, { layout: 'runway', items: ITEMS, autoplay: 2 }))
      click(button(view.container, 'Pause'))
      view.render(React.createElement(pack.AnimatedGallery, { layout: 'runway', items: ITEMS.slice(0, 10), autoplay: 2 }))
      const was = front(view.container)
      for (let k = 0; k < 5; k++) tick(2000)
      expect(front(view.container)).toEqual(was)
      expect(button(view.container, 'Play')).toBeTruthy()
      view.unmount()
    })
  })
})
