import { afterEach, describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as Babel from '@babel/standalone'
import {
  CarouselSource, CAROUSEL_EXPORTS, CAROUSEL_COMPONENTS,
  CAROUSEL_EFFECTS, CAROUSEL_PAGINATIONS, CAROUSEL_ARROWS, CAROUSEL_ALIGNS,
} from './Carousel'
import { CAPABILITY_MAP, CAPABILITIES } from '../registry'
import { capabilitiesUsedBy, selectCapabilities } from '../select'

/**
 * The carousel pack, run by the real React from the very string the preview
 * prepends. A server render has no frame loop, no observer and no measurement,
 * so what it shows is the first frame — the frame a capture keeps, and the one
 * that must already be the finished, readable resting state.
 */

type C = React.FC<Record<string, unknown>>
interface Cfg { n: number; m: number; pv: number; a: number; max: number; loop: boolean; positions: number; align: string; effect: string; gap: number; unit: number; flat: boolean; rtl: boolean; vertical: boolean; parallax: number }
interface Look { transform: string; opacity: number; z: number; hidden: boolean; inView: boolean; full: boolean; pos: number }

const pack = new Function('React', `${CarouselSource}
return { AnimatedCarousel, AnimatedLightbox, AnimatedRuler,
  effects: MOCKY_CA_EFFECTS, paginations: MOCKY_CA_PAGINATIONS, arrows: MOCKY_CA_ARROWS, aligns: MOCKY_CA_ALIGNS,
  config: mockyCaConfig, look: mockyCaLook, release: mockyCaRelease, spring: mockyCaSpring, rubber: mockyCaRubber,
  near: mockyCaNear, wrap: mockyCaWrap, perView: mockyCaPerView, knob: mockyCaKnob, dot: mockyCaDot, bring: mockyCaBring,
  fit: mockyCaFit, morph: mockyCaMorph, pan: mockyCaPan, scale: mockyCaScale, snapTo: mockyCaSnapTo, words: mockyCaWords,
  drift: mockyCaDrift, engine: mockyCaEngine, items: mockyCaItems, flatten: mockyCaFlatten, depth: mockyCaDepth, css: MOCKY_CA_CSS,
  aspect: mockyCaAspect, ratio: mockyCaRatio, heir: mockyCaHeir, iconName: mockyCaIconName }`)(React) as {
  heir: (pos: number, c: Cfg, ins: (j: number) => boolean) => number
  iconName: (name: string, flip?: boolean) => string
  AnimatedCarousel: C
  AnimatedLightbox: C
  AnimatedRuler: C
  aspect: (a: unknown) => string
  ratio: (a: unknown) => number
  effects: string[]
  paginations: string[]
  arrows: string[]
  aligns: string[]
  config: (o: Record<string, unknown>) => Cfg
  look: (d: number, c: Cfg) => Look
  release: (p: number, v: number, c: Partial<Cfg>, from?: number) => number
  spring: (st: { x: number; v: number }, target: number, dt: number, k: number, zeta: number, eps: number) => boolean
  rubber: (x: number) => number
  near: (d: number, n: number) => number
  wrap: (x: number, n: number) => number
  perView: (pv: unknown, width: number, d: number) => number
  knob: (p: number, c: Cfg) => { left: number; width: number; wrap: number | null }
  dot: (dist: number, edge: number | null, more?: number[] | null) => { scale: number; opacity: number }
  bring: (p: number, d: number, lk: Look, c: Cfg) => number
  fit: (ratio: number, A: { x: number; y: number; w: number; h: number }) => { x: number; y: number; w: number; h: number }
  morph: (S: Rect, T: Rect, t: number, r0: number, zoom: number, o?: { x: number; y: number; k: number }) => { transform: string; clip: string }
  pan: (x: number, y: number, z: number, T: Rect, W: number, H: number) => { x: number; y: number }
  scale: (min: number, max: number, step: number, spacing: number) => { count: number; every: number; ticks: number; ppu: number }
  snapTo: (v: number, min: number, max: number, step: number) => number
  words: (lang: string) => Record<string, string>
  drift: (d: number, c: Cfg) => string
  engine: (h: Record<string, unknown>) => { s: { p: number; target: number; mode: string }; place: (t: number) => void; to: (t: number) => void; go: (i: number) => void; step: (d: number) => void; jump: (t: number) => void }
  items: (raw: unknown) => { src: string; alt?: string }[] | null
  flatten: (shift: number, rotDeg: number, z: number, sc: number, c: Cfg) => { shift: number; along: number; across: number }
  depth: (c: Cfg) => number
  css: string
}
interface Rect { x: number; y: number; w: number; h: number }

const g = globalThis as Record<string, unknown>
const html = (comp: C, props: Record<string, unknown>, children?: React.ReactNode) =>
  renderToStaticMarkup(React.createElement(comp, props, children))
const PICS = ['a', 'b', 'c', 'd', 'e', 'f'].map((k) => ({ src: `https://img.test/${k}.jpg`, alt: `Photo ${k}`, title: `Title ${k}` }))

/** A visible page where motion is allowed, with nothing else of a browser. */
function liveWindow(extra: Record<string, unknown> = {}) {
  g.window = { matchMedia: () => ({ matches: false }), innerWidth: 1280, innerHeight: 800, ...extra }
  g.document = { hidden: false, documentElement: { lang: '' } }
}
afterEach(() => {
  delete g.window
  delete g.document
})

/** `transform: translate3d(calc(X * (100% + Gpx)), …)` → X */
const xOf = (style: string) => {
  const m = /translate3d\(calc\((-?[\d.]+) \* \(100% \+ [\d.]+px\)\)/.exec(style)
  return m ? parseFloat(m[1]) : NaN
}
const slideStyles = (out: string) => [...out.matchAll(/data-mocky-slide="(\d+)"[^>]*?style="([^"]*)"/g)].map((m) => ({ li: +m[1], style: m[2] }))

describe('the card and the source say the same thing', () => {
  it('holds every closed list to the source and to the card', () => {
    expect(pack.effects).toEqual([...CAROUSEL_EFFECTS])
    expect(pack.paginations).toEqual([...CAROUSEL_PAGINATIONS])
    expect(pack.arrows).toEqual([...CAROUSEL_ARROWS])
    expect(pack.aligns).toEqual([...CAROUSEL_ALIGNS])
    const card = CAROUSEL_COMPONENTS.find((c) => c.name === 'AnimatedCarousel')!.description
    for (const v of [...CAROUSEL_EFFECTS, ...CAROUSEL_PAGINATIONS, ...CAROUSEL_ARROWS, ...CAROUSEL_ALIGNS]) expect(card, v).toContain(`"${v}"`)
  })

  it('has a card for every export and stays short enough to print on every screen that loads it', () => {
    expect(CAROUSEL_COMPONENTS.map((c) => c.name).sort()).toEqual([...CAROUSEL_EXPORTS].sort())
    const total = CAROUSEL_COMPONENTS.reduce((n, c) => n + c.signature.length + c.description.length, 0)
    expect(total).toBeLessThan(6000)
  })

  it('declares only var and function at the top level, every name public or prefixed', () => {
    // One scope with the model's code: a duplicate const is a SyntaxError that
    // blanks the frame, and an unprefixed helper is a name a model may also write.
    expect(CarouselSource).not.toMatch(/^(const|let|class)\s/m)
    const names = [...CarouselSource.matchAll(/^(?:var|function)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1])
    expect(names.length).toBeGreaterThan(20)
    for (const name of names) {
      const ok = CAROUSEL_EXPORTS.includes(name) || /^(mockyCa|MOCKY_CA_|MockyCa)/.test(name)
      expect(ok, name).toBe(true)
    }
    for (const name of CAROUSEL_EXPORTS) expect(CarouselSource).toMatch(new RegExp(`^var ${name} = function`, 'm'))
  })

  it('shares no export with any other pack and no name a model writes for itself', () => {
    for (const cap of CAPABILITIES) {
      if (cap.id === 'carousel' || !cap.snippets) continue
      for (const s of cap.snippets) for (const name of s.exports) expect(CAROUSEL_EXPORTS, `${name} in ${cap.id}`).not.toContain(name)
    }
    for (const name of CAROUSEL_EXPORTS) expect(name).toMatch(/^Animated[A-Z]/)
  })

  it('stays ASCII, so sanitizeSource has nothing to change in it', () => {
    expect(/[^\x09\x0A\x20-\x7E]/.test(CarouselSource)).toBe(false)
  })

  it('compiles with the transform the preview runs', () => {
    expect(() => Babel.transform(CarouselSource, { presets: [['react', { runtime: 'classic' }]] })).not.toThrow()
  })
})

describe('how the pack is found', () => {
  it('is loaded by a screen that names any one of its components', () => {
    expect(capabilitiesUsedBy('<AnimatedCarousel items={pics} />')).toContain('carousel')
    expect(capabilitiesUsedBy('<AnimatedLightbox items={pics} />')).toContain('carousel')
    expect(capabilitiesUsedBy('<AnimatedRuler min={0} max={10} />')).toContain('carousel')
  })

  it('is offered on the words of a brief, in both languages, and not on an animation brief', () => {
    expect(selectCapabilities('Un carrousel de nos réalisations')).toContain('carousel')
    expect(selectCapabilities('A product page with a photo gallery and a lightbox')).toContain('carousel')
    expect(selectCapabilities('Un diaporama plein écran')).toContain('carousel')
    expect(selectCapabilities('A hero where the headline slides in and fades')).not.toContain('carousel')
    expect(selectCapabilities('Un slider d\'images pour la page produit')).toContain('carousel')
    expect(selectCapabilities('Une galerie de photos du chantier')).toContain('carousel')
    // The French web brief says "slider" for a carousel; each of these missed
    // the pack once "slider" alone stopped being a trigger.
    for (const brief of [
      "Page d'accueil avec un slider en haut",
      'Un slider de produits',
      'Un slider avec nos réalisations',
      'Une galerie de nos réalisations',
      'A product page with a gallery',
      'A portfolio with a gallery of projects',
      'Product images gallery with zoom',
    ]) expect(selectCapabilities(brief), brief).toContain('carousel')
  })

  it('stays out of briefs where its words mean something else', () => {
    // Matching is a substring over the brief and the DESIGN.md: each of these
    // loaded the card and ~90 KB of prelude before the triggers became phrases.
    for (const brief of [
      'Landing page avec un hero plein écran',
      'Un menu plein écran sur mobile',
      'Des vignettes de catégories en grille',
      'Boutique de miniatures et figurines',
      'A settings page with a volume slider and a range slider',
      'Direction: a calm portfolio for an architect',
      'A coverflow of album covers',
    ]) expect(selectCapabilities(brief), brief).not.toContain('carousel')
    expect(CAPABILITY_MAP.carousel.requires ?? []).toEqual([])
  })
})

describe('where the slides stand', () => {
  it('counts positions so the last slide ends flush with a start-aligned view', () => {
    const c = pack.config({ n: 10, perView: 3 })
    expect(c.align).toBe('start')
    expect(c.max).toBe(7)
    expect(c.positions).toBe(8)
    const frac = pack.config({ n: 10, perView: 2.5, align: 'start' })
    expect(frac.max).toBe(7.5)
    expect(frac.positions).toBe(9)
    expect(pack.config({ n: 10, perView: 2.5 }).align).toBe('center')
  })

  it('centres every effect, and gives each one the view it was designed for', () => {
    for (const e of CAROUSEL_EFFECTS.filter((x) => x !== 'slide')) expect(pack.config({ n: 6, effect: e, align: 'start' }).align, e).toBe('center')
    expect(pack.config({ n: 6, effect: 'coverflow' }).pv).toBe(3)
    expect(pack.config({ n: 6, effect: 'fade', perView: 3 }).pv).toBe(1)
    expect(pack.config({ n: 6, effect: 'nonsense' }).effect).toBe('slide')
  })

  it('resolves a responsive perView on the viewport width, like Tailwind', () => {
    const pv = { base: 1, md: 2, xl: 4 }
    expect(pack.perView(pv, 500, 1)).toBe(1)
    expect(pack.perView(pv, 800, 1)).toBe(2)
    expect(pack.perView(pv, 1100, 1)).toBe(2)
    expect(pack.perView(pv, 1400, 1)).toBe(4)
    expect(pack.perView(12, 1400, 1)).toBe(8)
  })

  it('makes enough copies on a loop that the wrap always happens out of sight', () => {
    for (const [n, pv] of [[2, 1], [3, 1], [5, 3], [12, 1.2], [4, 2.2]] as const) {
      const c = pack.config({ n, perView: pv, loop: true })
      expect(c.m % n).toBe(0)
      // The copy that jumps sides is m/2 away, which must be past the bleed margin.
      expect(c.m / 2 - c.a, `${n}×${pv}`).toBeGreaterThan(pv + 2.5)
    }
    expect(pack.config({ n: 1, loop: true }).loop).toBe(false)
  })

  it('draws a child once on a loop whenever the ring is long enough, and wraps it outside the box', () => {
    // A copy of a child is a second React tree: typed text stayed in a hidden copy.
    expect(pack.config({ n: 3, loop: true, kids: true }).m).toBe(3)
    expect(pack.config({ n: 7, perView: 3, loop: true, kids: true }).m).toBe(7)
    // A bleed shows past the box, a coverflow shows three neighbours a side: those keep the copies.
    expect(pack.config({ n: 3, loop: true, kids: true, bleed: true }).m).toBeGreaterThan(3)
    expect(pack.config({ n: 6, loop: true, kids: true, effect: 'coverflow' }).m).toBeGreaterThan(6)
    expect(pack.config({ n: 2, loop: true, kids: true }).m).toBeGreaterThan(2)
    for (const effect of ['slide', 'scale', 'arc', 'fade'])
      for (const align of ['start', 'center'])
        for (const pv of [1, 1.2, 2, 3])
          for (let n = 2; n <= 12; n++) {
            const c = pack.config({ n, perView: pv, loop: true, kids: true, effect, align })
            expect(c.m % n).toBe(0)
            if (c.m !== n) continue
            // The slide that changes sides is m/2 away: on both sides of the jump it is out of the box.
            for (const d of [c.m / 2 - 1e-6, -c.m / 2 + 1e-6]) {
              const lk = pack.look(d, c)
              const out = effect === 'fade' ? lk.opacity === 0 : lk.pos + 1 <= 0 || lk.pos >= c.pv
              expect(out, `${effect} ${align} ${pv}/${n} at ${d}`).toBe(true)
            }
          }
  })

  it('places a slide by its own width, exact before anything is measured', () => {
    const c = pack.config({ n: 6, perView: 3, gap: 24 })
    expect(pack.look(2, c).transform).toBe('translate3d(calc(2.0000 * (100% + 24px)), 0.00px, 0)')
    expect(xOf(pack.look(-1, c).transform)).toBe(-1)
    const center = pack.config({ n: 6, perView: 3, align: 'center' })
    expect(xOf(pack.look(0, center).transform)).toBe(1)
    const rtl = pack.config({ n: 6, perView: 1, rtl: true })
    expect(xOf(pack.look(1, rtl).transform)).toBe(-1)
  })

  it('knows which slides can be seen, read and focused', () => {
    const c = pack.config({ n: 6, perView: 3 })
    expect([-1, 0, 1, 2, 3].map((d) => pack.look(d, c).inView)).toEqual([false, true, true, true, false])
    expect(pack.look(0.5, c).inView).toBe(true)
    expect(pack.look(2.5, c).full).toBe(false)
    expect(pack.look(9, c).hidden).toBe(true)
  })

  it('draws a coverflow flat in a capture, where 3D cannot be photographed', () => {
    const live = pack.look(1, pack.config({ n: 6, effect: 'coverflow', unit: 400 }))
    expect(live.transform).toContain('rotateY(50.000deg)')
    expect(live.transform).toContain('translateZ(-200.0px)')
    const still = pack.look(1, pack.config({ n: 6, effect: 'coverflow', flat: true, unit: 400 }))
    expect(still.transform).not.toMatch(/rotate|translateZ/)
    expect(still.transform).toMatch(/scale\([\d.]+, [\d.]+\)/)
    expect(pack.look(0, pack.config({ n: 6, effect: 'coverflow', flat: true, unit: 400 })).transform).not.toContain('scale')
  })

  it('flattens a coverflow to the box the live slide is SEEN in, not to a wall of its own', () => {
    // The live slide, projected corner by corner through the same perspective
    // the view is given, must land where the flat one is drawn: the capture
    // spread twice as wide as the screen before.
    const unit = 360
    const c = pack.config({ n: 7, effect: 'coverflow', unit })
    const flat = pack.config({ n: 7, effect: 'coverflow', unit, flat: true })
    const P = pack.depth(c)
    for (const d of [1, 2, -1, 2.5, 0.4]) {
      const t = pack.look(d, c).transform
      const X = xOf(t) - c.a
      const z = parseFloat((/translateZ\((-?[\d.]+)px\)/.exec(t) || ['', '0'])[1])
      const rot = (parseFloat((/rotateY\((-?[\d.]+)deg\)/.exec(t) || ['', '0'])[1]) * Math.PI) / 180
      let lo = Infinity, hi = -Infinity
      for (const x of [-unit / 2, unit / 2]) {
        const px = X * (unit + c.gap) + x * Math.cos(rot)
        const pz = z - x * Math.sin(rot)
        const f = P / (P - pz)
        lo = Math.min(lo, px * f); hi = Math.max(hi, px * f)
      }
      const ft = pack.look(d, flat).transform
      const centre = (xOf(ft) - flat.a) * (unit + c.gap)
      const sx = parseFloat(/scale\(([\d.]+),/.exec(ft)![1])
      expect(centre, `d=${d}`).toBeCloseTo((lo + hi) / 2, 0)
      expect(sx * unit, `d=${d}`).toBeCloseTo(hi - lo, 0)
    }
    // The whole wall stays inside what the live one covers on a 3-up view.
    const edge = (d: number) => {
      const ft = pack.look(d, flat).transform
      return (xOf(ft) - flat.a) * unit + (parseFloat(/scale\(([\d.]+),/.exec(ft)![1]) * unit) / 2
    }
    expect(edge(2)).toBeLessThan(1.45 * unit)
  })

  it('pushes a coverflow side slide back far enough that its near edge never outgrows the front one', () => {
    // The near edge sits at z = translateZ + (w/2)·sin(rotation): it must stay behind the screen plane.
    const c = pack.config({ n: 6, effect: 'coverflow', unit: 500 })
    for (const d of [0.5, 1, 2]) {
      const t = pack.look(d, c).transform
      const z = parseFloat(/translateZ\((-?[\d.]+)px\)/.exec(t)![1])
      const rot = parseFloat(/rotateY\((-?[\d.]+)deg\)/.exec(t)![1])
      expect(z + 250 * Math.sin((Math.abs(rot) * Math.PI) / 180), `d=${d}`).toBeLessThanOrEqual(0)
    }
  })

  it('cross-fades one slide at a time and hides the rest', () => {
    const c = pack.config({ n: 4, effect: 'fade' })
    expect(pack.look(0, c).opacity).toBe(1)
    expect(pack.look(0.25, c).opacity).toBe(0.75)
    expect(pack.look(1, c).hidden).toBe(true)
    expect(xOf(pack.look(0.4, c).transform)).toBe(0)
  })

  it('moves a parallax picture against its frame, never far enough to show an edge', () => {
    const c = pack.config({ n: 4, parallax: 0.3 })
    const t = pack.drift(1, c)
    const at = (d: number) => {
      const t = pack.drift(d, c)
      return { shift: Math.abs(parseFloat(/translate3d\((-?[\d.]+)%/.exec(t)![1])), scale: parseFloat(/scale\(([\d.]+)\)/.exec(t)![1]) }
    }
    expect(t.startsWith('translate3d(-')).toBe(true)
    // The extra half-width the scale gives must cover the largest shift, at every distance.
    for (const d of [0.5, 1, 1.5, 3]) expect(((at(d).scale - 1) / 2) * 100 + 1e-9, String(d)).toBeGreaterThanOrEqual(at(d).shift)
    expect(at(1).shift).toBeCloseTo(15, 5)
    expect(at(3).shift).toBeCloseTo(15, 5)
  })
})

describe('the physics', () => {
  const c1 = { pv: 1, loop: false, max: 9 }
  it('lets a slow drag land on the nearest slide', () => {
    expect(pack.release(0.4, 0, c1, 0)).toBe(0)
    expect(pack.release(0.6, 0, c1, 0)).toBe(1)
  })

  it('turns a page on a flick, however short, and never past a view on a throw', () => {
    expect(pack.release(0.15, 1.2, c1, 0)).toBe(1)
    expect(pack.release(-0.1, -2, c1, 0)).toBe(0)
    expect(pack.release(3.9, -1, c1, 4)).toBe(3)
    expect(pack.release(2, 40, c1, 2)).toBe(3)
    expect(pack.release(2, 40, { pv: 3, loop: false, max: 9 }, 2)).toBe(5)
    expect(pack.release(8.8, 5, c1, 8)).toBe(9)
    expect(pack.release(-30, -5, { pv: 1, loop: true, max: Infinity }, -30)).toBe(-31)
  })

  it('resists past the ends, more the further it is pulled, never half a slide', () => {
    expect(pack.rubber(0)).toBe(0)
    expect(pack.rubber(1)).toBeGreaterThan(pack.rubber(0.5))
    expect(pack.rubber(1)).toBeLessThan(0.5)
    expect(pack.rubber(1000)).toBeLessThan(0.5)
  })

  it('settles a spring without overshoot from rest, and survives a long frame', () => {
    const st = { x: 0, v: 0 }
    let max = 0, t = 0, done = false
    while (!done && t < 3) { done = pack.spring(st, 1, 1 / 60, 210, 1, 0.0004); max = Math.max(max, st.x); t += 1 / 60 }
    expect(done).toBe(true)
    expect(max).toBeLessThanOrEqual(1.0005)
    expect(t).toBeLessThan(0.9)
    const big = { x: 0, v: 0 }
    pack.spring(big, 1, 0.064, 300, 1, 0.0004)
    expect(Number.isFinite(big.x) && Math.abs(big.x) < 2).toBe(true)
  })

  it('wraps a loop to the nearest copy', () => {
    expect(pack.near(5, 6)).toBe(-1)
    expect(pack.near(-4, 6)).toBe(2)
    expect(pack.wrap(-1, 6)).toBe(5)
  })

  it('goes the short way round a loop, and stays in bounds otherwise', () => {
    let cfg = pack.config({ n: 6, loop: true })
    const painted: number[] = []
    const make = () => pack.engine({ cfg: () => cfg, paint: () => painted.push(1), settle: () => {}, may: () => false })
    const e = make()
    e.place(0)
    e.go(5)
    expect(e.s.p).toBe(-1)
    e.step(-1)
    expect(e.s.p).toBe(-2)
    cfg = pack.config({ n: 6, perView: 3 })
    const f = make()
    f.place(0)
    f.to(10)
    expect(f.s.p).toBe(3)
    f.step(-5)
    expect(f.s.p).toBe(0)
    expect(painted.length).toBeGreaterThan(0)
  })

  it('brings a slide into view by the least travel, or to the centre', () => {
    const c = pack.config({ n: 10, perView: 3 })
    expect(pack.bring(2, 3, pack.look(3, c), c)).toBe(3)
    expect(pack.bring(2, -1, pack.look(-1, c), c)).toBe(1)
    const cf = pack.config({ n: 10, effect: 'coverflow' })
    expect(pack.bring(2, 2, pack.look(2, cf), cf)).toBe(4)
  })
})

describe('the controls', () => {
  it('sizes and places the scrubber knob, wrapping on a loop', () => {
    const c = pack.config({ n: 10, perView: 2 })
    expect(pack.knob(0, c)).toEqual({ left: 0, width: 0.2, wrap: null })
    expect(pack.knob(c.max, c).left).toBeCloseTo(0.8, 6)
    const l = pack.config({ n: 10, loop: true })
    const k = pack.knob(9.5, l)
    expect(k.left).toBeCloseTo(0.95, 6)
    expect(k.wrap).toBeCloseTo(-0.05, 6)
  })

  it('shrinks dots with distance and folds the edges of a long row away', () => {
    expect(pack.dot(0, null).scale).toBe(1)
    expect(pack.dot(1, null).scale).toBeLessThan(1)
    expect(pack.dot(2, null).scale).toBeLessThan(pack.dot(1, null).scale)
    expect(pack.dot(5, null).scale).toBeGreaterThan(0.3)
    expect(pack.dot(4, 4, [0, 5]).scale).toBe(0)
    // At an end of the row, the end dot keeps its size: nothing is hidden past it.
    expect(pack.dot(0, -3, [0, 5]).scale).toBe(1)
    expect(pack.dot(6, 3, [0, 5]).scale).toBeLessThan(pack.dot(6, null, null).scale)
    expect(pack.dot(3, 3, [0, 5]).scale).toBeGreaterThan(0)
  })

  it('names the controls in the page language', () => {
    expect(pack.words('fr-FR').prev).toBe('Diapositive précédente')
    expect(pack.words('').prev).toBe('Previous slide')
  })
})

describe('AnimatedCarousel, first frame', () => {
  it('draws the resting state at once, readable, with every label', () => {
    const out = html(pack.AnimatedCarousel, { items: PICS, label: 'Work', perView: 2 })
    expect(out).toContain('role="region"')
    expect(out).toContain('aria-roledescription="carousel"')
    expect(out).toContain('aria-label="Work"')
    expect(out).toContain('aria-label="1 of 6"')
    for (const p of PICS) expect(out).toContain(p.src)
    expect(out).toContain('alt="Photo a"')
    expect(out).toContain('Title a')
    const styles = slideStyles(out)
    expect(styles.length).toBe(6)
    expect(xOf(styles[0].style)).toBe(0)
    expect(xOf(styles[1].style)).toBe(1)
    // Nothing that is meant to be read starts invisible.
    for (const s of styles.slice(0, 2)) {
      expect(s.style).not.toContain('opacity:0;')
      expect(s.style).not.toContain('visibility:hidden')
    }
    expect(out).not.toContain('<figure aria-hidden')
    expect(out).toContain('aria-label="Next slide"')
    expect(out).toContain('disabled=""')
  })

  it('draws the same frame with animations on and off, and no autoplay control where nothing may move', () => {
    liveWindow()
    const on = html(pack.AnimatedCarousel, { items: PICS, autoplay: true, label: 'x' })
    expect(on).toContain('Pause the slideshow')
    expect(on).toContain('mocky-ca-ring')
    liveWindow({ __mockyAnimations: false })
    const off = html(pack.AnimatedCarousel, { items: PICS, autoplay: true, label: 'x' })
    expect(off).not.toContain('Pause the slideshow')
    expect(slideStyles(off).map((s) => xOf(s.style))).toEqual(slideStyles(on).map((s) => xOf(s.style)))
    liveWindow({ __mockyStill: true })
    expect(html(pack.AnimatedCarousel, { items: PICS, autoplay: 3000, label: 'x' })).not.toContain('mocky-ca-ring')
  })

  it('draws its pictures as cover backgrounds in a capture frame, which html2canvas crops instead of stretching', () => {
    liveWindow({ __mockyStill: true })
    const out = html(pack.AnimatedCarousel, { items: PICS, thumbnails: true, label: 'x' })
    expect(out).not.toContain('<img')
    expect(out).toContain('role="img" aria-label="Photo a"')
    expect(out).toContain('background-image:url(&quot;https://img.test/a.jpg&quot;);background-size:cover')
    expect(html(pack.AnimatedLightbox, { items: PICS })).toContain('background-size:cover')
    // Without a size class the grid keeps the picture's own proportions: an <img> has nothing to stretch.
    expect(html(pack.AnimatedLightbox, { items: PICS, thumbClassName: 'rounded' })).toContain('<img')
  })

  it('starts where it is told, and a loop has its neighbour on both sides', () => {
    const out = html(pack.AnimatedCarousel, { items: PICS, defaultIndex: 2, loop: true, label: 'x' })
    const styles = slideStyles(out)
    expect(styles.length).toBeGreaterThan(6)
    const at = (li: number) => styles.filter((s) => s.li === li).map((s) => xOf(s.style))
    expect(at(2)).toContain(0)
    expect(at(1)).toContain(-1)
    expect(at(3)).toContain(1)
    expect(out).toContain('aria-label="Slide 3"')
  })

  it('renders children as slides, each once on a loop long enough, and copies are hidden from readers', () => {
    const kids = ['One', 'Two', 'Three'].map((t) => React.createElement('div', { key: t, className: 'h-full' }, t))
    const once = html(pack.AnimatedCarousel, { loop: true, label: 'x' }, kids)
    expect(once.match(/>One</g)!.length).toBe(1)
    expect(once.match(/aria-label="2 of 3"/g)!.length).toBe(1)
    // A bleed keeps the copies, inert and hidden from readers.
    const out = html(pack.AnimatedCarousel, { loop: true, bleed: true, label: 'x' }, kids)
    expect(out).toContain('One')
    expect(out.match(/aria-label="2 of 3"/g)!.length).toBeGreaterThan(1)
    const visible = [...out.matchAll(/data-mocky-slide="\d+" role="group"[^>]*?aria-label="(\d) of 3"(?! aria-hidden)/g)]
    expect(visible.length).toBe(1)
  })

  it('draws every pagination and arrow layout with something to press', () => {
    expect(html(pack.AnimatedCarousel, { items: PICS, pagination: 'count' })).toMatch(/<span[^>]*>1<\/span><\/span> \/ 6/)
    const bar = html(pack.AnimatedCarousel, { items: PICS, pagination: 'bar' })
    expect(bar).toContain('role="slider"')
    expect(bar).toContain('aria-valuenow="1"')
    expect(bar).toContain('aria-valuemax="6"')
    const scaled = html(pack.AnimatedCarousel, { items: PICS, pagination: 'dots-scale' })
    expect(scaled.match(/class="mocky-ca-dot"/g)!.length).toBe(6)
    expect(scaled).toContain('transform:scale(1)')
    const sides = html(pack.AnimatedCarousel, { items: PICS, arrows: 'sides', pagination: 'none' })
    expect(sides).toContain('mocky-ca-glass')
    expect(html(pack.AnimatedCarousel, { items: PICS.slice(0, 1) })).not.toContain('mocky-ca-btn')
  })

  it('draws no control for moving when every slide is already in view, unless it loops', () => {
    const still = html(pack.AnimatedCarousel, { items: PICS.slice(0, 3), perView: 4, thumbnails: true, autoplay: true })
    expect(still).not.toContain('mocky-ca-btn')
    expect(still).not.toContain('mocky-ca-dot')
    expect(still).not.toContain('mocky-ca-thumb')
    expect(still).not.toContain('cursor:grab')
    const loop = html(pack.AnimatedCarousel, { items: PICS.slice(0, 3), perView: 4, loop: true })
    expect(loop).toContain('mocky-ca-btn')
  })

  it('reads an aspect as a ratio or one of three names, and never hands CSS one it drops', () => {
    expect(pack.aspect('4/3')).toBe('4 / 3')
    expect(pack.aspect('16:9')).toBe('16 / 9')
    expect(pack.aspect(' 3 / 4 ')).toBe('3 / 4')
    expect(pack.aspect(1.5)).toBe('1.5')
    expect(pack.aspect('2')).toBe('2')
    expect(pack.aspect('square')).toBe('1 / 1')
    expect(pack.aspect('video')).toBe('16 / 9')
    expect(pack.aspect('aspect-video')).toBe('16 / 9')
    expect(pack.aspect('Portrait')).toBe('3 / 4')
    expect(pack.aspect('[4/5]')).toBe('4 / 5')
    for (const bad of ['auto', 'wide', '0/1', '4/0', '', '1/2; color:red', -1, NaN, null, {}]) expect(pack.aspect(bad), String(bad)).toBe('4 / 3')
    expect(pack.ratio('square')).toBe(1)
    expect(pack.ratio('auto')).toBeCloseTo(4 / 3)
    expect(html(pack.AnimatedCarousel, { items: PICS, aspect: 'square' })).toContain('aspect-ratio:1 / 1')
  })

  it('adds thumbnails and a lightbox opener only where they have pictures', () => {
    const out = html(pack.AnimatedCarousel, { items: PICS, thumbnails: true, lightbox: true, label: 'x' })
    expect(out.match(/class="mocky-ca-thumb"/g)!.length).toBe(6)
    // A max-content row must not hand its width up: on a phone, the product column grew past the screen.
    expect(out).toMatch(/class="mocky-ca-strip" style="[^"]*contain:inline-size/)
    expect(out).toContain('aria-current="true"')
    expect(out).toContain('aria-haspopup="dialog"')
    expect(out).toContain('aria-label="Open the picture: Photo a"')
    const kids = html(pack.AnimatedCarousel, { lightbox: true }, [React.createElement('p', { key: 1 }, 'a'), React.createElement('p', { key: 2 }, 'b')])
    expect(kids).not.toContain('aria-haspopup')
  })

  it('gives a vertical carousel a height when the page did not, and RTL its direction', () => {
    expect(html(pack.AnimatedCarousel, { items: PICS, vertical: true })).toContain('height:480px')
    expect(html(pack.AnimatedCarousel, { items: PICS, vertical: true, className: 'h-[600px]' })).not.toContain('height:480px')
    const rtl = html(pack.AnimatedCarousel, { items: PICS, dir: 'rtl' })
    expect(rtl).toContain('dir="rtl"')
    expect(xOf(slideStyles(rtl)[1].style)).toBe(-1)
  })

  it('points the arrows of a right-to-left carousel with their own path, never a mirror a capture loses', () => {
    // html2canvas draws an <svg> without its CSS transform: the mirrored
    // chevrons came out pointing the wrong way in every RTL thumbnail.
    expect(pack.iconName('prev', true)).toBe('next')
    expect(pack.iconName('next', true)).toBe('prev')
    expect(pack.iconName('up', true)).toBe('up')
    expect(pack.iconName('prev')).toBe('prev')
    const out = html(pack.AnimatedCarousel, { items: PICS, dir: 'rtl', arrows: 'sides', pagination: 'none' })
    expect(out).not.toContain('scaleX')
    const pathAfter = (label: string) => new RegExp(`aria-label="${label}"[^]*?<path d="([^"]+)"`).exec(out)?.[1]
    expect(pathAfter('Previous slide')).toBe('M9 6l6 6-6 6')
    expect(pathAfter('Next slide')).toBe('M15 6l-6 6 6 6')
    const ltr = html(pack.AnimatedCarousel, { items: PICS, arrows: 'sides', pagination: 'none' })
    expect(new RegExp('aria-label="Previous slide"[^]*?<path d="([^"]+)"').exec(ltr)?.[1]).toBe('M15 6l-6 6 6 6')
  })

  it('hands the focus to the slide arriving when the one holding it leaves the view', () => {
    // The arrows work from a control inside a slide; the slide they send away
    // becomes inert, which drops its focus on <body>. The heir is the slide in
    // view nearest to where the strip is going.
    const c = pack.config({ n: 6, perView: 1 })
    const only = (...js: number[]) => (j: number) => js.includes(j)
    expect(pack.heir(1, c, only(0, 1))).toBe(1)
    expect(pack.heir(0.4, c, only(0, 1))).toBe(0)
    expect(pack.heir(3, c, only())).toBe(-1)
    // On a loop, the copy nearest round the ring, not the nearest by index.
    const loop = pack.config({ n: 4, perView: 1, loop: true })
    expect(pack.heir(-1, loop, only(0, loop.m - 1))).toBe(loop.m - 1)
  })

  it('speaks French when asked', () => {
    const out = html(pack.AnimatedCarousel, { items: PICS, lang: 'fr' })
    expect(out).toContain('aria-roledescription="carrousel"')
    expect(out).toContain('aria-label="1 sur 6"')
    expect(out).toContain('Diapositive suivante')
  })

  it('never throws on what a model may hand it', () => {
    for (const items of [undefined, [], [null], ['https://img.test/x.jpg'], [{ alt: 'no src' }]]) {
      expect(() => html(pack.AnimatedCarousel, { items, effect: 'warp', pagination: 'stars', arrows: 'top', perView: 'lots', gap: -5 })).not.toThrow()
    }
    expect(pack.items(['u', { src: 'v' }, { src: '' }, 3])).toEqual([{ src: 'u' }, { src: 'v' }])
  })

  it('takes the picture under the names a model reaches for instead of src', () => {
    // { image, name } items were all dropped, and the carousel was an empty box nobody could see had failed.
    const got = pack.items([{ image: 'a.jpg', name: 'A' }, { url: 'b.jpg' }, { img: { src: 'c.jpg' } }, { photo: 'd.jpg', alt: 'D' }])!
    expect(got.map((i) => i.src)).toEqual(['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg'])
    expect(got[0].alt).toBe('A')
    expect(got[3].alt).toBe('D')
    const out = html(pack.AnimatedCarousel, { items: [{ image: 'https://img.test/a.jpg', name: 'Pic' }, { image: 'https://img.test/b.jpg' }], label: 'x' })
    expect(out).toContain('src="https://img.test/a.jpg"')
    expect(out).toContain('alt="Pic"')
  })

  it('fills the width of its container by a rule any w-* class beats, never inline', () => {
    // In a centred column, a place-items-center grid or a flex row it shrank to its dots: 220 px of a 1280 px page.
    expect(pack.css).toMatch(/:where\(\.mocky-ca-root,\.mocky-ca-grid,\.mocky-ca-ruler\)\{width:100%/)
    const out = html(pack.AnimatedCarousel, { items: PICS, className: 'w-80 mx-auto', label: 'x' })
    expect(out).toContain('class="mocky-ca-root w-80 mx-auto"')
    expect(out).not.toMatch(/role="region"[^>]*style="[^"]*(?<![-\w])width:/)
    expect(html(pack.AnimatedLightbox, { items: PICS, className: 'grid grid-cols-3' })).toContain('class="mocky-ca-grid grid grid-cols-3"')
    const ruler = html(pack.AnimatedRuler, { className: 'w-80' })
    expect(ruler).toContain('class="mocky-ca-ruler w-80"')
    expect(ruler).not.toMatch(/^<div[^>]*style="[^"]*(?<![-\w])width:100%/)
  })
})

describe('AnimatedLightbox, first frame', () => {
  it('draws the grid of openers, closed, with its own layout by default', () => {
    const out = html(pack.AnimatedLightbox, { items: PICS })
    expect(out).toContain('class="mocky-ca-grid grid grid-cols-2 sm:grid-cols-3 gap-3"')
    expect(out.match(/aria-haspopup="dialog"/g)!.length).toBe(6)
    expect(out).toContain('class="mocky-ca-gthumb aspect-square rounded-xl"')
    expect(out).not.toContain('role="dialog"')
    expect(out).toContain('object-fit:cover')
    // A flex-wrap class: without a basis each item shrank to 0 and the gallery with it.
    expect(out).toContain('flex:1 1 160px')
  })

  it('keeps a picture in its own proportions when the thumbnail has no size', () => {
    const out = html(pack.AnimatedLightbox, { items: PICS, thumbClassName: 'rounded-lg' })
    expect(out).toContain('height:auto')
    expect(out).not.toContain('object-fit:cover')
  })
})

describe('the viewer geometry', () => {
  const T = { x: 100, y: 60, w: 800, h: 600 }
  it('fits a picture inside its area, centred', () => {
    expect(pack.fit(2, { x: 0, y: 0, w: 1000, h: 1000 })).toEqual({ x: 0, y: 250, w: 1000, h: 500 })
    expect(pack.fit(0.5, { x: 0, y: 0, w: 1000, h: 1000 })).toEqual({ x: 250, y: 0, w: 500, h: 1000 })
  })

  it('starts exactly on the thumbnail, cropped as it was, and ends untransformed', () => {
    const S = { x: 10, y: 20, w: 200, h: 200 }
    const start = pack.morph(S, T, 0, 12, 1)
    // A cover crop of a 4:3 picture into a square: scaled by the height.
    const k = parseFloat(/scale\(([\d.]+)\)/.exec(start.transform)![1])
    expect(k).toBeCloseTo(200 / 600, 5)
    const [iy, ix] = /inset\(([\d.]+)px ([\d.]+)px/.exec(start.clip)!.slice(1).map(Number)
    expect((T.w - 2 * ix) * k).toBeCloseTo(200, 1)
    expect((T.h - 2 * iy) * k).toBeCloseTo(200, 1)
    const centre = /translate3d\((-?[\d.]+)px,(-?[\d.]+)px/.exec(start.transform)!.slice(1).map(Number)
    expect(T.x + T.w / 2 + centre[0]).toBeCloseTo(110, 4)
    expect(T.y + T.h / 2 + centre[1]).toBeCloseTo(120, 4)
    const end = pack.morph(S, T, 1, 12, 1)
    expect(end.transform).toBe('translate3d(0.00px,0.00px,0) scale(1.00000)')
    expect(end.clip).toBe('')
  })

  it('closes from wherever the picture was pulled to', () => {
    const open = pack.morph({ x: 0, y: 0, w: 100, h: 100 }, T, 1, 0, 1, { x: 0, y: 140, k: 0.9 })
    expect(open.transform).toBe('translate3d(0.00px,140.00px,0) scale(0.90000)')
  })

  it('pans a zoomed picture until its edge meets the screen, and centres a small one', () => {
    const W = 1000, H = 720
    expect(pack.pan(5000, 0, 2, T, W, H).x).toBe(800 - 500)
    expect(pack.pan(-5000, 0, 2, T, W, H).x).toBe(W - (500 + 800))
    expect(pack.pan(300, 300, 1, T, W, H)).toEqual({ x: 0, y: 0 })
  })
})

describe('AnimatedRuler', () => {
  it('keeps a long range to a few hundred ticks', () => {
    expect(pack.scale(-100, 100, 1, 10)).toEqual({ count: 200, every: 1, ticks: 201, ppu: 10 })
    const big = pack.scale(0, 10000, 1, 10)
    expect(big.ticks).toBeLessThanOrEqual(401)
    expect(big.every).toBe(25)
  })

  it('snaps to the step without a float artefact, inside the range', () => {
    expect(pack.snapTo(0.30000000000000004, 0, 1, 0.1)).toBe(0.3)
    expect(pack.snapTo(7.4, 0, 10, 0.5)).toBe(7.5)
    expect(pack.snapTo(99, 0, 10, 1)).toBe(10)
  })

  it('draws its value, a slider for the keyboard, and the strip at the value', () => {
    const out = html(pack.AnimatedRuler, { min: -100, max: 100, defaultValue: 20, unit: '%', label: 'Exposure' })
    expect(out).toContain('role="slider"')
    expect(out).toContain('aria-valuenow="20"')
    expect(out).toContain('aria-valuetext="+20%"')
    expect(out).toContain('aria-label="Exposure"')
    expect(out).toContain('+20%')
    expect(out).toContain('translate3d(-1200.00px,0,0)')
    expect(html(pack.AnimatedRuler, { showValue: false })).not.toContain('border-radius:9999px;border:1.5px')
  })
})
