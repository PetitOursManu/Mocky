import { afterEach, describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as Babel from '@babel/standalone'
import { AnimateSource, ANIMATE_EXPORTS, ANIMATE_PRESETS, ANIMATED_ODOMETER_FORMATS, ANIMATED_ODOMETER_TRENDS, ANIMATED_TEXT_PRESETS, ANIMATED_WORD_PRESETS } from './Animate'
import { FX_ENTRANCES, FX_POINTER, FX_SCROLL } from './AnimateFx'
import { CAPABILITY_MAP } from '../registry'
import { capabilitiesUsedBy, selectCapabilities } from '../select'

/**
 * What came from motion.dev's examples into the animation pack: the blurred
 * entrances, the flare and the tilt-shift, "type" and "explode", and the
 * odometer. Read from the very string the preview prepends, like Animate.test.
 */

type Comp = React.FC<Record<string, unknown>>
interface Col { pos: number; vel: number; target: number; d?: number }
interface Part { k: string; d?: number; t: string }
const pack = new Function('React', `${AnimateSource}\nreturn {
  Animated, AnimatedText, AnimatedWord, AnimatedOdometer,
  fx: MOCKY_FX, fn: MOCKY_FX_FN, ease: mockyEase, trends: MOCKY_NUM_TRENDS, formats: MOCKY_NUM_FORMATS,
  cadence: mockyTxtCadence, erase: mockyTxtErase, parts: mockyNumParts, target: mockyNumTarget,
  fit: mockyNumFit, spring: mockyNumSpring, y: mockyNumY, read: mockyNumRead, format: mockyNumFormat,
  clear: mockyInkClear, holdX: mockyFxHoldX, dx: mockyFxDx, affix: mockyNumAffix, live: mockyNumLive, mask: MOCKY_NUM_MASK
}`)(React) as {
  Animated: Comp
  AnimatedText: Comp
  AnimatedWord: Comp
  AnimatedOdometer: Comp
  fx: Record<string, { f: string; k?: Record<string, unknown>[]; ms?: number; e?: string; mb?: string; d?: number; fn?: string }>
  fn: Record<string, unknown>
  ease: Record<string, string>
  trends: string[]
  formats: string[]
  cadence: (chars: string[], base: number) => number[]
  erase: (count: number, base: number, seed?: number) => number[]
  parts: (value: number, locale: string, format?: Record<string, unknown>, decimals?: unknown) => { parts: Part[]; text: string; digits: string[] }
  target: (pos: number, digit: number, dir: number) => number
  fit: (c: Col) => void
  spring: (c: Col, dt: number) => boolean
  y: (pos: number) => string
  read: (p: Record<string, unknown>) => number
  format: (p: Record<string, unknown>) => Record<string, unknown>
  clear: (c: string) => boolean
  holdX: (els: unknown[], dx: number) => (() => void) | null
  dx: (cfg: unknown) => number
  affix: (raw: unknown, parts: Part[], code?: string) => string
  live: (col: unknown, on: boolean) => void
  mask: string
}

const g = globalThis as Record<string, unknown>
const html = (C: Comp, props: Record<string, unknown>, children?: React.ReactNode) => renderToStaticMarkup(React.createElement(C, props, children))
/** A visible document. `animate` on the root is what tells the pack the Web Animations API is there. */
function liveWindow(extra: Record<string, unknown> = {}, root: Record<string, unknown> = {}) {
  g.window = { matchMedia: () => ({ matches: false }), ...extra }
  g.document = { hidden: false, documentElement: { animate: () => ({}), ...root } }
}
afterEach(() => {
  delete g.window
  delete g.document
})
const card = (name: string) => CAPABILITY_MAP.animate.components!.find((c) => c.name === name)!.description

describe('the pack, as one scope with the screen', () => {
  const body = (Babel.transform(AnimateSource, { ast: true, code: false, presets: [['react', { runtime: 'classic' }]] }) as unknown as { ast: { program: { body: { type: string; kind?: string; declarations?: { id: { name: string } }[]; id?: { name: string } }[] } } }).ast.program.body

  it('declares nothing at the top level with const, let or class', () => {
    // Two `const`s of one name in the shared scope is a SyntaxError that blanks
    // the whole screen.
    for (const node of body) {
      expect(node.type).not.toBe('ClassDeclaration')
      if (node.type === 'VariableDeclaration') expect(node.kind).toBe('var')
    }
  })

  it('names every top-level binding as an export or with the private prefix', () => {
    const names = body.flatMap((n) => (n.type === 'VariableDeclaration' ? n.declarations!.map((d) => d.id.name) : n.type === 'FunctionDeclaration' ? [n.id!.name] : []))
    expect(names.length).toBeGreaterThan(50)
    for (const name of names) {
      if ((ANIMATE_EXPORTS as readonly string[]).includes(name)) continue
      expect(name, name).toMatch(/^(mocky|MOCKY_|Mocky)/)
    }
  })

  it('loads the pack for a screen that names AnimatedOdometer alone', () => {
    expect(ANIMATE_EXPORTS).toContain('AnimatedOdometer')
    expect(capabilitiesUsedBy('<p><AnimatedOdometer value={price} /></p>')).toContain('animate')
  })

  it('takes no name a screen writes for its own counter', () => {
    // It was AnimatedNumber: a screen with its own `function AnimatedNumber`
    // loaded the pack by that name and died on "already declared".
    expect(ANIMATE_EXPORTS as readonly string[]).not.toContain('AnimatedNumber')
    for (const own of ['function AnimatedNumber({ end }) { return end }\n<AnimatedNumber end={3} />', 'const AnimatedCounter = () => null; <AnimatedCounter />', '<Odometer value={1} />', '<RollingNumber value={1} />']) {
      expect(capabilitiesUsedBy(own), own).not.toContain('animate')
    }
  })
})

describe('the blurred entrances, the flare and the tilt-shift', () => {
  it('are in the families the card is printed from, and in the card', () => {
    expect(FX_ENTRANCES.blur).toEqual(['motion-blur-left', 'motion-blur-right', 'motion-blur-up', 'spin-blur', 'rack-focus'])
    expect(FX_POINTER).toContain('flare')
    expect(FX_POINTER).toContain('tilt-shift')
    expect(FX_SCROLL).toContain('scroll-flare')
    const text = card('Animated')
    for (const p of [...FX_ENTRANCES.blur, 'flare', 'tilt-shift', 'scroll-flare']) {
      expect(ANIMATE_PRESETS).toContain(p)
      expect(text, p).toContain(`"${p}"`)
    }
  })

  it('hands the smear of a moving entrance to the driver, measured on its real travel', () => {
    for (const p of ['motion-blur-left', 'motion-blur-right', 'motion-blur-up', 'spin-blur']) {
      const cfg = pack.fx[p]
      expect(cfg.f, p).toBe('in')
      expect(['x', 'y', 'spin'], p).toContain(cfg.mb)
      // A keyframe blur on top of the driven one would smear an element at rest.
      expect(cfg.k!.some((f) => 'filter' in f), p).toBe(false)
      const moved = String(cfg.k![0].translate ?? cfg.k![0].rotate)
      expect(Math.abs(parseFloat(cfg.mb === 'y' ? moved.split(' ')[1] : moved)), p).toBe(cfg.d)
    }
    expect(pack.ease.swing).toBeTruthy()
    expect(pack.ease.glide).toBeTruthy()
  })

  it('racks focus past sharp and back, which is what tells it from focus-in', () => {
    const blurs = pack.fx['rack-focus'].k!.map((f) => parseFloat(String(f.filter).replace('blur(', '')))
    expect(blurs[0]).toBeGreaterThan(blurs[1])
    expect(blurs).toContain(0)
    const firstSharp = blurs.indexOf(0)
    expect(Math.max(...blurs.slice(firstSharp))).toBeGreaterThan(0)
    expect(blurs[blurs.length - 1]).toBe(0)
  })

  it('tells the card where a spin and a scroll-flare belong', () => {
    // A 540° turn of a wide title swept over the cards beside it for a second.
    const text = card('Animated')
    expect(text).toMatch(/"spin-blur" ONLY for a round badge, icon or logo and never a line of text/)
    expect(text).toMatch(/"scroll-flare" bends it towards the reader/)
  })

  it('clips the page sideways only while an entrance from the right overhangs it', () => {
    const style: Record<string, string> = { overflowX: '' }
    const at = (right: number) => ({ getBoundingClientRect: () => ({ right }) })
    const computed = { overflowX: 'visible' }
    g.window = { getComputedStyle: () => computed }
    g.document = { documentElement: { clientWidth: 1280, scrollWidth: 1280 }, body: { style } }
    expect(pack.dx(pack.fx['motion-blur-right'])).toBe(180)
    expect(pack.dx(pack.fx['motion-blur-left'])).toBe(-180)
    expect(pack.dx(pack.fx['rack-focus'])).toBe(0)
    // Leftwards, or with room to spare on the right: nothing to clip.
    expect(pack.holdX([at(1280)], -180)).toBeNull()
    expect(pack.holdX([at(900)], 180)).toBeNull()
    // Two overlapping entrances: the clip outlives the first.
    const a = pack.holdX([at(1280)], 180)!, b = pack.holdX([at(1260)], 32)!
    expect(style.overflowX).toBe('clip')
    a()
    a()
    expect(style.overflowX).toBe('clip')
    b()
    expect(style.overflowX).toBe('')
    // A page that already scrolls sideways, or sets its own overflow, keeps it.
    ;(g.document as { documentElement: { scrollWidth: number } }).documentElement.scrollWidth = 1600
    expect(pack.holdX([at(1280)], 180)).toBeNull()
    ;(g.document as { documentElement: { scrollWidth: number } }).documentElement.scrollWidth = 1280
    computed.overflowX = 'hidden'
    expect(pack.holdX([at(1280)], 180)).toBeNull()
    expect(style.overflowX).toBe('')
  })

  it('lets go once the page turns out to scroll sideways on its own', () => {
    // At mount Tailwind has not written the classes: a w-[640px] block on a phone
    // is not there yet, and the guard passes. The viewport reports it afterwards.
    const style: Record<string, string> = { overflowX: '' }
    const timers: (() => void)[] = []
    const de = { clientWidth: 390, scrollWidth: 390 }
    g.window = { getComputedStyle: () => ({ overflowX: 'visible' }), setTimeout: (fn: () => void) => timers.push(fn), clearTimeout: () => {}, pageXOffset: 0 }
    g.document = { documentElement: de, body: { style } }
    const el = { getBoundingClientRect: () => ({ right: 390 }) }
    const off = pack.holdX([el], 180)!
    expect(style.overflowX).toBe('clip')
    expect(timers).toHaveLength(2)
    // Only its own overhang: the clip stays.
    de.scrollWidth = 570
    el.getBoundingClientRect = () => ({ right: 570 })
    timers[0]()
    expect(style.overflowX).toBe('clip')
    // Wider than anything this entrance moves: the page's own, so it shows.
    de.scrollWidth = 664
    timers[1]()
    expect(style.overflowX).toBe('')
    off()
    expect(style.overflowX).toBe('')
    // A fresh entrance is counted from zero again.
    de.scrollWidth = 390
    el.getBoundingClientRect = () => ({ right: 390 })
    const again = pack.holdX([el], 180)!
    expect(style.overflowX).toBe('clip')
    again()
    expect(style.overflowX).toBe('')
  })

  it('bends a scroll-flare band inside its own box, at every height and every instant', () => {
    // Turned about its centre and scaled 1.04, the near edge was projected ~7%
    // wider than the box: a full-bleed band made the page scroll sideways for the
    // rest of the page. The projection is worked out here as a browser does it.
    const frames = pack.fx['scroll-flare'].k! as { transform: string; transformOrigin: string; offset?: number }[]
    const read = (f: { transform: string; transformOrigin: string }) => {
      const p = Number(/perspective\(([\d.]+)px\)/.exec(f.transform)![1])
      const a = Number(/rotateX\((-?[\d.]+)deg\)/.exec(f.transform)![1])
      const s = Number(/scale\(([\d.]+)\)/.exec(f.transform)?.[1] ?? 1)
      const [ox, oy] = f.transformOrigin.split(' ').map((v) => parseFloat(v) / 100)
      return { p, a, s, ox, oy }
    }
    const inside = (t: ReturnType<typeof read>, w: number, h: number) => {
      const rad = (t.a * Math.PI) / 180
      for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h]]) {
        const x = (cx - t.ox * w) * t.s, y = (cy - t.oy * h) * t.s
        const z = y * Math.sin(rad), k = t.p / (t.p - z)
        const X = x * k + t.ox * w, Y = y * Math.cos(rad) * k + t.oy * h
        if (X < -0.01 || X > w + 0.01 || Y < -0.01 || Y > h + 0.01) return false
      }
      return true
    }
    const lerp = (a: number, b: number, u: number) => a + (b - a) * u
    for (let i = 0; i < frames.length - 1; i++) {
      const A = read(frames[i]), B = read(frames[i + 1])
      // The origin only travels where the band is flat, or it would slide.
      if (A.ox !== B.ox || A.oy !== B.oy) expect(A.a === 0 && B.a === 0, `frames ${i}-${i + 1}`).toBe(true)
      for (let u = 0; u <= 1; u += 0.05) {
        const t = { p: A.p, a: lerp(A.a, B.a, u), s: lerp(A.s, B.s, u), ox: lerp(A.ox, B.ox, u), oy: lerp(A.oy, B.oy, u) }
        for (const w of [390, 1280]) for (const h of [40, 120, 288, 600, 1200]) expect(inside(t, w, h), `${i}+${u.toFixed(2)} ${w}x${h}`).toBe(true)
      }
    }
    // Still a bend, and the two ends towards the reader in opposite senses.
    expect(read(frames[0]).a).toBeLessThan(0)
    expect(read(frames[frames.length - 1]).a).toBeGreaterThan(0)
  })

  it('draws the flare and the tilt-shift with a function of their own', () => {
    expect(typeof pack.fn[pack.fx['flare'].fn!]).toBe('function')
    expect(typeof pack.fn[pack.fx['tilt-shift'].fn!]).toBe('function')
  })

  it('renders each of them whole and still when nothing may move', () => {
    for (const preset of [...FX_ENTRANCES.blur, 'flare', 'tilt-shift', 'scroll-flare']) {
      liveWindow({ __mockyAnimations: false })
      expect(html(pack.Animated, { preset, className: 'p-4' }, 'Bonjour'), preset).toBe('<div class="p-4">Bonjour</div>')
      liveWindow()
      expect(html(pack.Animated, { preset, as: 'section' }, 'Bonjour'), preset).toBe('<section>Bonjour</section>')
    }
  })
})

describe('typing like a person', () => {
  const base = 50
  const delays = (s: string) => pack.cadence(Array.from(s), base)

  it('is the same rhythm on every reload, one wait per character', () => {
    const s = 'Bonjour, je suis Ada.'
    expect(delays(s)).toEqual(delays(s))
    expect(delays(s)).toHaveLength(Array.from(s).length)
    expect(delays(s).every((d) => d > 0)).toBe(true)
  })

  it('is uneven, and stops after punctuation', () => {
    const s = 'the quick brown fox jumps over the lazy dog, then it rests. And again.'
    const d = delays(s)
    expect(new Set(d).size).toBeGreaterThan(15)
    const median = [...d].sort((a, b) => a - b)[Math.floor(d.length / 2)]
    expect(d[s.indexOf(', then') + 1]).toBeGreaterThan(median * 3)
    expect(d[s.indexOf('. And') + 1]).toBeGreaterThan(median * 4)
    // A long line still finishes in a reasonable time: under 120 ms a character on average.
    expect(d.reduce((a, b) => a + b, 0) / d.length).toBeLessThan(120)
  })

  it('rolls through a pair the fingers know faster than through a rare one', () => {
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
    const pairs = (w: string) => Array.from({ length: 40 }, (_, i) => pack.cadence(Array.from(`x${i} ${w}`), base)[`x${i} `.length + 3])
    expect(mean(pairs('then'))).toBeLessThan(mean(pairs('tqzx')))
  })

  it('deletes after a beat, then fast', () => {
    const e = pack.erase(8, base)
    expect(e).toHaveLength(8)
    expect(e[0]).toBeGreaterThan(base * 2)
    expect(Math.max(...e.slice(1))).toBeLessThan(base)
  })

  it('lists its presets in the card, in the source and in the test list', () => {
    for (const p of ['type', 'explode']) {
      expect(ANIMATED_TEXT_PRESETS).toContain(p)
      expect(card('AnimatedText')).toContain(`"${p}"`)
    }
    for (const p of ANIMATED_WORD_PRESETS) {
      expect(card('AnimatedWord'), p).toContain(`"${p}"`)
      expect(AnimateSource, p).toContain(`'${p}'`)
    }
  })

  it('is the plain text when nothing may move, or in a capture', () => {
    for (const extra of [{ __mockyAnimations: false }, { __mockyStill: true }]) {
      for (const preset of ['type', 'explode']) {
        liveWindow(extra)
        expect(html(pack.AnimatedText, { as: 'h1', preset, className: 'x' }, 'Bonjour'), preset).toBe('<h1 class="x">Bonjour</h1>')
      }
      liveWindow(extra)
      expect(html(pack.AnimatedWord, { preset: 'type', words: ['un', 'deux'] })).toBe('<span>un</span>')
    }
  })

  it('reserves the whole line from the first frame, and names it for screen readers', () => {
    liveWindow()
    const out = html(pack.AnimatedText, { as: 'h1', preset: 'type' }, 'Bonjour le monde')
    expect(out).toMatch(/^<h1 aria-label="Bonjour le monde">/)
    // A name on a generic tag is not read: a span or a p says it with a clipped copy.
    for (const preset of ['type', 'explode', 'scramble', 'typewriter', 'scroll-fill', 'up']) {
      const p = html(pack.AnimatedText, { as: 'p', preset }, 'Bonjour le monde')
      expect(p, preset).not.toContain('aria-label')
      expect(p, preset).toMatch(/^<p><span style="position:absolute;[^"]*clip:rect\(0,0,0,0\)[^"]*">Bonjour le monde<\/span><span aria-hidden="true"/)
    }
    // Not yet typed, but laid out: the line will not reflow as it is typed.
    expect(out).toContain('<span style="visibility:hidden">Bonjour le monde</span>')
  })

  it('explodes letter by letter, the whole text readable on the first frame', () => {
    liveWindow()
    const out = html(pack.AnimatedText, { as: 'p', preset: 'explode' }, 'Cinq quatre')
    expect(out).toMatch(/^<p><span style="position:absolute;[^>]*>Cinq quatre<\/span>/)
    expect(out.match(/data-l="1"/g)?.length).toBe(10)
    // The letters are at rest in the markup; the scatter is only ever added by the effect.
    expect(out).not.toContain('opacity')
    expect(out.replace(/^<p><span[^>]*>Cinq quatre<\/span>/, '').replace(/<[^>]+>/g, '')).toBe('Cinq quatre')
  })

  it('types the changing word in a box sized for the widest one', () => {
    liveWindow()
    const out = html(pack.AnimatedWord, { preset: 'type', words: ['mmm', 'iiii', 'un'] })
    expect(out).toContain('display:inline-grid')
    // Every word is laid out unseen: the widest is not always the longest in letters.
    for (const w of ['mmm', 'iiii', 'un']) expect(out, w).toContain(`visibility:hidden;white-space:nowrap">${w}</span>`)
    // The word on screen is said as text, never as a name on a span (which nothing reads).
    expect(out).not.toContain('aria-label')
    expect(out).toMatch(/clip:rect\(0,0,0,0\)[^"]*">mmm<\/span>/)
  })

  it('draws the caret out of the flow, so it never changes the height of a line', () => {
    // An inline bar 1.05em tall grew a leading-none heading by 3 px, and the
    // page under it jumped when the caret went.
    liveWindow()
    const out = html(pack.AnimatedText, { as: 'h1', preset: 'type' }, 'Hello')
    expect(out).toContain('<span style="display:inline-block;position:relative;width:0;height:0"><span style="position:absolute;')
  })

  it('keeps an id on every text preset and on the number, so an anchor still lands', () => {
    for (const extra of [{}, { __mockyAnimations: false }]) {
      for (const preset of ['type', 'explode', 'up', 'typewriter']) {
        liveWindow(extra)
        expect(html(pack.AnimatedText, { as: 'h2', preset, id: 'hero' }, 'Bonjour'), preset).toMatch(/^<h2 [^>]*id="hero"/)
      }
      liveWindow(extra)
      expect(html(pack.AnimatedOdometer, { value: 3, id: 'total' })).toMatch(/^<span id="total"/)
    }
  })

  it('renders children that are not plain text as they are, rather than throwing', () => {
    liveWindow()
    for (const preset of ['type', 'explode']) {
      const out = html(pack.AnimatedText, { as: 'p', preset }, ['Prix ', React.createElement('b', { key: 1 }, '19 €')])
      expect(out, preset).toBe('<p>Prix <b>19 €</b></p>')
    }
  })
})

describe('AnimatedOdometer', () => {
  it('names each digit by its place, so a new digit is a new column on the left', () => {
    const keys = (v: number) => pack.parts(v, 'en-US').parts.map((p) => p.k)
    expect(keys(99)).toEqual(['i1', 'i0'])
    expect(keys(100)).toEqual(['i2', 'i1', 'i0'])
    expect(keys(1234.5)).toEqual(['i3', 'g3', 'i2', 'i1', 'i0', 'd', 'f0'])
    const eur = pack.parts(1234.5, 'fr-FR', { style: 'currency', currency: 'EUR' })
    expect(eur.text).toBe(new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(1234.5))
    expect(eur.parts.map((p) => p.t).join('')).toBe(eur.text)
    expect(eur.parts.find((p) => p.k === 'currency>')?.t).toBe('€')
    expect(pack.parts(-3, 'en-US').parts[0]).toEqual({ k: 'minusSign<', t: '-' })
  })

  it('applies decimals, currency, percent and compact through Intl, and survives a bad format', () => {
    expect(pack.parts(19, 'en-US', { style: 'currency', currency: 'USD' }, 2).text).toBe('$19.00')
    expect(pack.parts(0.25, 'en-US', { style: 'percent' }).text).toBe('25%')
    expect(pack.parts(123490, 'en-US', { notation: 'compact' }).text).toBe('123K')
    expect(pack.parts(5, 'xx-invalid-locale-!!').text).toBe('5')
    expect(pack.parts(5, 'en-US', { style: 'currency' }).text).toBe('5')
  })

  it('rolls the figures of the locale, not Latin ones', () => {
    const ar = pack.parts(42, 'ar-EG')
    expect(ar.digits[4]).toBe(new Intl.NumberFormat('ar-EG').format(4))
    expect(ar.parts.map((p) => p.d)).toEqual([4, 2])
  })

  it('rolls the way the number went, through the shortest stretch that way', () => {
    expect(pack.target(19, 2, 1)).toBe(22) // 9 -> 0 -> 1 -> 2, up like a counter
    expect(pack.target(19, 2, -1)).toBe(12) // 9 -> 8 ... -> 2, down
    expect(pack.target(14, 4, 1)).toBe(14) // unchanged: no roll
    expect(pack.target(14.6, 4, 1)).toBe(24) // halfway through a roll, it keeps going forward
  })

  it('keeps both ends of a roll inside the strip, moving them by whole turns only', () => {
    for (const [pos, target] of [[3, 12], [27, 18], [19, 28], [12, 3]]) {
      const c = { pos, target, vel: 0 }
      pack.fit(c)
      expect(c.pos - pos).toBe(c.target - target)
      expect(Math.abs((c.pos - pos) % 10)).toBe(0)
      expect(Math.min(c.pos, c.target)).toBeGreaterThanOrEqual(0)
      expect(Math.max(c.pos, c.target)).toBeLessThanOrEqual(29)
    }
  })

  it('settles on its digit, briefly past it, in well under a second, whatever the frame rate', () => {
    for (const dt of [8, 16, 33, 48]) {
      const c = { pos: 10, target: 18, vel: 0 }
      let t = 0, peak = 0
      while (pack.spring(c, dt) && t < 3000) { t += dt; peak = Math.max(peak, c.pos) }
      expect(c.pos, `dt ${dt}`).toBe(18)
      expect(t, `dt ${dt}`).toBeLessThan(900)
      expect(peak - 18, `dt ${dt}`).toBeGreaterThan(0)
      expect(peak - 18, `dt ${dt}`).toBeLessThan(0.5)
    }
  })

  it('is the formatted value alone when nothing may move, and in a capture', () => {
    for (const extra of [{ __mockyAnimations: false }, { __mockyStill: true }]) {
      liveWindow(extra)
      expect(html(pack.AnimatedOdometer, { value: 19, locale: 'en-US', format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }, suffix: '/mo', className: 'x' }))
        .toBe('<span class="x" style="position:relative;white-space:nowrap;font-variant-numeric:tabular-nums">$19/mo</span>')
    }
  })

  it('shows its value on the first frame when it may move, and says it once to a screen reader', () => {
    liveWindow({}, { lang: 'fr-FR' })
    const out = html(pack.AnimatedOdometer, { value: 1234, suffix: ' pts' })
    const said = new Intl.NumberFormat('fr-FR').format(1234) + ' pts'
    expect(out).toContain(`clip:rect(0,0,0,0)`)
    expect(out).toContain(`>${said}</span>`)
    expect(out).toContain('aria-hidden="true"')
    // Each column's strip sits on its own digit, in the middle turn.
    for (const [k, d] of [['i3', 1], ['i2', 2], ['i1', 3], ['i0', 4]] as const) {
      expect(out).toMatch(new RegExp(`data-k="${k}" data-t="${d}" data-d="${d}"[^>]*><span>${d}</span><span style="display:none;[^"]*translate:${pack.y(10 + d).replace(/[.%]/g, '\\$&')}`))
    }
    expect(out).toContain('data-k="suf" data-t=" pts"')
  })

  it('is the plain digit at rest, and masks and clips a column only while it rolls', () => {
    // Masked at rest, the foot of every digit of a text-8xl price was grey (the
    // display sizes are leading-none) and a glow was cut into rectangles.
    liveWindow({}, { lang: 'en-US' })
    const out = html(pack.AnimatedOdometer, { value: 42 })
    const columns = out.match(/data-d="\d"[^>]*style="[^"]*"/g) ?? []
    expect(columns).toHaveLength(2)
    for (const c of columns) expect(c).not.toMatch(/mask|overflow|contain/)
    // Nor wider than the digit: a window kept at rest stuck out 0.3em past a
    // right-aligned "$129" and made a phone page scroll sideways.
    for (const c of columns) expect(c).not.toMatch(/padding|margin/)
    // At rest the strip is not drawn, which is no scrollable overflow either.
    expect(out.match(/<span style="display:none;position:absolute/g)).toHaveLength(2)
    const props: Record<string, string> = {}
    const col = {
      style: { overflow: '', contain: '', padding: '', margin: '', setProperty: (k: string, v: string) => { props[k] = v } },
      firstChild: { style: { visibility: '' } },
      lastChild: { style: { display: 'none' } },
    }
    pack.live(col, true)
    // Masked but not clipped, twenty digits hung under every column: a short page
    // grew a blank band and an overflow-auto card scrolled nine times its height.
    // `hidden` would move an inline-block's baseline to its bottom edge.
    expect(col.style.overflow).toBe('clip')
    expect(col.style.contain).toBe('paint')
    expect(props['mask-image']).toBe(pack.mask)
    expect(props['-webkit-mask-image']).toBe(pack.mask)
    expect(col.firstChild.style.visibility).toBe('hidden')
    expect(col.lastChild.style.display).toBe('block')
    // The window, given back by a negative margin so the line does not move.
    expect(col.style.padding).toBe('0.12em 0.3em')
    expect(col.style.margin).toBe('-0.12em -0.3em')
    pack.live(col, false)
    expect(col.style.padding).toBe('')
    expect(col.style.margin).toBe('')
    // The sides only for a glow or a slant: a plain digit at a phone's edge widened
    // the page for the length of every roll.
    const computed: Record<string, string> = { textShadow: 'none', fontStyle: 'normal' }
    ;(g.window as Record<string, unknown>).getComputedStyle = () => computed
    pack.live(col, true)
    expect(col.style.padding).toBe('0.12em 0')
    computed.textShadow = '0 0 12px lime'
    pack.live(col, true)
    expect(col.style.padding).toBe('0.12em 0.3em')
    computed.textShadow = 'none'
    computed.fontStyle = 'italic'
    pack.live(col, true)
    expect(col.style.margin).toBe('-0.12em -0.3em')
    pack.live(col, false)
    expect(col.style.padding).toBe('')
    expect(col.style.overflow).toBe('')
    expect(col.style.contain).toBe('')
    expect(props['mask-image']).toBe('')
    expect(col.firstChild.style.visibility).toBe('')
    expect(col.lastChild.style.display).toBe('none')
  })

  it('drops a prefix or suffix that only repeats what Intl already wrote', () => {
    const usd = pack.parts(19, 'en-US', { style: 'currency', currency: 'USD' }).parts
    const eur = pack.parts(19, 'fr-FR', { style: 'currency', currency: 'EUR' }).parts
    const pct = pack.parts(0.25, 'en-US', { style: 'percent' }).parts
    const plain = pack.parts(19, 'en-US').parts
    expect(pack.affix('$', usd, 'USD')).toBe('')
    expect(pack.affix('€ ', eur, 'EUR')).toBe('')
    expect(pack.affix(' EUR', eur, 'EUR')).toBe('')
    expect(pack.affix('%', pct)).toBe('')
    expect(pack.affix(' /mo', usd, 'USD')).toBe(' /mo')
    expect(pack.affix('$', plain)).toBe('$')
    expect(pack.affix(undefined, usd)).toBe('')
    // Where Intl writes the dollar with its country: "US$", "$US", "USD".
    for (const loc of ['en-CA', 'fr-FR', 'en-AU', 'es-MX', 'en-US']) {
      const parts = pack.parts(19, loc, { style: 'currency', currency: 'USD' }).parts
      expect(pack.affix('$', parts, 'USD'), loc).toBe('')
      expect(pack.affix('US$', parts, 'USD'), loc).toBe('')
      expect(pack.affix(' /mo', parts, 'USD'), loc).toBe(' /mo')
      expect(pack.affix('USD/mo', parts, 'USD'), loc).toBe('USD/mo')
      expect(pack.affix('€', parts, 'USD'), loc).toBe('€')
    }
    // Letters that are not the currency's country are the person's word: a price
    // "hors taxes" lost its "HT" when the letters were stripped before comparing.
    expect(pack.affix(' € HT', eur, 'EUR')).toBe(' HT')
    expect(pack.affix(' HT', eur, 'EUR')).toBe(' HT')
    expect(pack.affix('$US', eur, 'EUR')).toBe('$US')
    const cad = pack.parts(19, 'en-US', { style: 'currency', currency: 'CAD' }).parts
    expect(pack.affix('CA$', cad, 'CAD')).toBe('')
    expect(pack.affix('$ HT', usd, 'USD')).toBe(' HT')
    // A figure is never a symbol, and a lone letter is not one either.
    expect(pack.affix('$5', usd, 'USD')).toBe('$5')
    expect(pack.affix('x', usd, 'USD')).toBe('x')
    for (const extra of [{ __mockyAnimations: false }, {}]) {
      liveWindow(extra)
      const out = html(pack.AnimatedOdometer, { value: 19, locale: 'en-US', format: 'currency', currency: 'USD', prefix: '$', suffix: '/mo' })
      expect(out).toContain('>$19.00/mo<')
      expect(out).not.toContain('$$')
    }
  })

  it('lists its trends and its format words in the card and the source', () => {
    expect(pack.trends).toEqual([...ANIMATED_ODOMETER_TRENDS])
    expect(pack.formats).toEqual([...ANIMATED_ODOMETER_FORMATS])
    for (const t of [...ANIMATED_ODOMETER_TRENDS, ...ANIMATED_ODOMETER_FORMATS]) expect(card('AnimatedOdometer'), t).toContain(`"${t}"`)
  })

  it('treats a value that is not a number as 0 rather than printing NaN', () => {
    liveWindow({ __mockyAnimations: false })
    expect(html(pack.AnimatedOdometer, { value: 'abc', locale: 'en-US' })).toContain('>0<')
  })

  it('reads the price a model writes in the wrong place, instead of showing 0', () => {
    // `to` is CountUp's prop on the same card; children and a formatted string are
    // the other two guesses. Each one put a wrong price on screen, silently.
    expect(pack.read({ to: 1284 })).toBe(1284)
    expect(pack.read({ children: 1234 })).toBe(1234)
    expect(pack.read({ children: ['12', '34'] })).toBe(1234)
    expect(pack.read({ value: 0, to: 9 })).toBe(0)
    for (const [s, n] of [['1 284', 1284], ['1\u202f284,50', 1284.5], ['1,284', 1284], ['19,90', 19.9], ['1.284.000', 1284000], ['1,234.56', 1234.56], ['1.234,56', 1234.56], ['$19/mo', 19], ['\u221212', -12], ['-3.5', -3.5], ['n/a', 0]] as const) {
      expect(pack.read({ value: s }), s).toBe(n)
    }
    liveWindow({ __mockyAnimations: false })
    expect(html(pack.AnimatedOdometer, { locale: 'en-US' }, 1234)).toContain('>1,234<')
  })

  it('takes a format word for the Intl options it stands for', () => {
    expect(pack.format({ format: 'currency', currency: 'EUR' })).toEqual({ style: 'currency', currency: 'EUR' })
    expect(pack.format({ currency: 'EUR' })).toEqual({ style: 'currency', currency: 'EUR' })
    expect(pack.format({ format: 'percent' })).toEqual({ style: 'percent' })
    expect(pack.format({ format: 'compact' })).toEqual({ notation: 'compact' })
    expect(pack.format({ format: { style: 'unit', unit: 'kilometer' } })).toEqual({ style: 'unit', unit: 'kilometer' })
    expect(pack.format({ format: 'sparkly' })).toEqual({})
    liveWindow({ __mockyAnimations: false })
    expect(html(pack.AnimatedOdometer, { value: 42, locale: 'en-US', format: 'currency', currency: 'EUR' })).toContain('>€42.00<')
  })
})

describe('gradient ink', () => {
  it('knows a clear text fill from a coloured one, in every way a browser writes it', () => {
    for (const c of ['transparent', 'rgba(0, 0, 0, 0)', 'rgb(0 0 0 / 0)', '']) expect(pack.clear(c), c).toBe(true)
    for (const c of ['rgb(15, 23, 42)', 'rgba(255, 255, 255, 0.5)', 'rgb(0 0 0 / 0.4)']) expect(pack.clear(c), c).toBe(false)
  })
})

describe('the card', () => {
  it('is selected by the briefs these components answer, in French and in English', () => {
    for (const brief of ['Une page tarifs avec un switch mensuel ou annuel', 'A hero with a typewriter headline', 'un titre en machine à écrire', 'un compte à rebours', 'a photo grid with a tilt-shift effect', 'un titre avec un flou de mouvement']) {
      expect(selectCapabilities(brief), brief).toContain('animate')
    }
  })


  it('stays within its budget, since it is printed into the prompt of every screen that animates', () => {
    // About 8.4k before the motion.dev additions, 9.7k after: a hundred and sixty
    // names "never invent one" depends on, and for each family the sentence that
    // keeps it off the wrong element. A new preset earns its words; a sentence that
    // only restates a name does not. Held tight on purpose: a word added here is
    // paid on every screen with a hero or a landing page.
    // The six-thousand target is below the card as it stood before any of this.
    const size = (CAPABILITY_MAP.animate.components ?? []).reduce((n, c) => n + c.signature.length + c.description.length, 0)
    expect(size).toBeLessThan(9750)
  })
})
