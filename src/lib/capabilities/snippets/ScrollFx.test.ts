import { afterEach, describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ScrollFxSource, SCROLL_FX_COMPONENTS, SCROLL_FX_EXPORTS, SCROLL_HEADER_POSITIONS, SCROLL_HIGHLIGHT_LOOKS, SCROLL_HIGHLIGHT_MODES, SCROLL_HIGHLIGHT_UNITS, SCROLL_HORIZONTAL_ALIGNS } from './ScrollFx'
import { CAPABILITY_MAP } from '../registry'
import { capabilitiesUsedBy, selectCapabilities } from '../select'

/**
 * The scroll-fx pack rendered by the real React from the string the preview
 * prepends. A server render has no layout, no observer and no scroll, so it is
 * exactly the first frame a capture keeps: it must never be empty.
 */
type C = React.FC<Record<string, unknown>>
const pack = new Function(
  'React',
  `${ScrollFxSource}\nreturn { AnimatedHeader, AnimatedFooterReveal, AnimatedVelocity, AnimatedHorizontal, AnimatedScrollHighlight, clamp: mockySfClamp, num: mockySfNum, may: mockySfMay, rest: mockySfRest, words: mockySfWordsOf, headerNext: mockySfHeaderNext, run: mockySfRun, hideBy: mockySfHideBy, placed: mockySfPlaced, contrast: mockySfContrast, parse: mockySfParse, tone: mockySfTone, lineQ: mockySfLineQ, shiftY: mockySfShiftY, wordFill: mockySfWordFill, runway: mockySfRunway, progress: mockySfProgress, overflowOf: mockySfOverflowOf, uncovered: mockySfUncovered, ease: mockySfEase, align: mockySfAlign, held: mockySfHeld, keepSticky: mockySfKeepSticky, len: mockySfLen, lenPx: mockySfLenPx, blend: mockySfBlend, markerInk: mockySfMarkerInk }`,
)(React) as Record<'AnimatedHeader' | 'AnimatedFooterReveal' | 'AnimatedVelocity' | 'AnimatedHorizontal' | 'AnimatedScrollHighlight', C> & {
  clamp: (v: number, lo: number, hi: number) => number
  num: (v: unknown, f: number) => number
  may: () => boolean
  rest: (p: Record<string, unknown>, own: string[]) => Record<string, unknown>
  words: (t: string) => string[]
  headerNext: (was: boolean, y: number, run: number, th: number, focus: boolean) => boolean
  run: (run: number, dy: number) => number
  hideBy: (off: number) => string
  placed: (cls: string, side: string) => boolean
  contrast: (a: number[], b: number[]) => number
  parse: (c: string) => number[] | null
  tone: (text: number[], page: number[] | null) => number[]
  lineQ: (y: number, vh: number, mode: string) => number
  shiftY: (y: number, sy: number, max: number, vh: number, mode: string) => number
  wordFill: (q: number, i: number, n: number) => number
  runway: (span: number, pace: number, vh: number) => { total: number; height: number }
  progress: (top: number, total: number) => number
  overflowOf: (w: number[], gap: number, inset: number, room: number) => number
  uncovered: (top: number, vh: number, h: number) => number
  ease: (v: number, t: number, dt: number) => number
  align: (v: unknown) => string
  held: unknown[]
  keepSticky: (el: unknown) => () => void
  len: (v: unknown, f: number | string) => number | string
  lenPx: (v: number | string, cw: number, vw: number, vh: number, rem: number) => number
  blend: (c: number[], page: number[]) => number[]
  markerInk: (text: number[], marker: number[]) => number[] | null
}
const g = globalThis as Record<string, unknown>
const html = (Comp: C, props: Record<string, unknown>, children?: React.ReactNode) => renderToStaticMarkup(React.createElement(Comp, props, children))

function live(extra: Record<string, unknown> = {}) {
  g.window = { matchMedia: () => ({ matches: false }), requestAnimationFrame: () => 1, CSS: { supports: () => true }, ...extra }
  g.document = { hidden: false }
}
afterEach(() => {
  delete g.window
  delete g.document
})

describe('the pack and its card', () => {
  it('exports exactly the components it describes, each one a function', () => {
    expect([...SCROLL_FX_COMPONENTS.map((c) => c.name)].sort()).toEqual([...SCROLL_FX_EXPORTS].sort())
    for (const n of SCROLL_FX_EXPORTS) expect(typeof pack[n as keyof typeof pack], n).toBe('function')
  })

  it('lists every closed enum in full on the card, and the source reads the same words', () => {
    const card = (n: string) => SCROLL_FX_COMPONENTS.find((c) => c.name === n)!.description
    for (const p of SCROLL_HEADER_POSITIONS) expect(card('AnimatedHeader'), p).toContain(`"${p}"`)
    for (const v of SCROLL_HORIZONTAL_ALIGNS) expect(card('AnimatedHorizontal'), v).toContain(`"${v}"`)
    for (const v of SCROLL_HORIZONTAL_ALIGNS) expect(ScrollFxSource, v).toContain(`${v}:`)
    for (const v of [...SCROLL_HIGHLIGHT_LOOKS, ...SCROLL_HIGHLIGHT_MODES, ...SCROLL_HIGHLIGHT_UNITS]) expect(card('AnimatedScrollHighlight'), v).toContain(`"${v}"`)
    expect(ScrollFxSource).toContain("p.position === 'fixed'")
    expect(ScrollFxSource).toContain("p.look === 'marker'")
    expect(ScrollFxSource).toContain("p.mode === 'focus'")
    expect(ScrollFxSource).toContain("p.unit === 'block'")
  })

  it('keeps the whole card small enough to print on every screen that loads it', () => {
    const total = SCROLL_FX_COMPONENTS.reduce((n, c) => n + c.name.length + c.signature.length + c.description.length, 0)
    expect(total).toBeLessThan(6000)
  })

  it('is registered, needs no Motion, and is found from each public name', () => {
    const cap = CAPABILITY_MAP['scroll-fx']
    expect(cap).toBeTruthy()
    expect(cap.requires ?? []).toEqual([])
    for (const n of SCROLL_FX_EXPORTS) expect(capabilitiesUsedBy(`<${n}>x</${n}>`), n).toContain('scroll-fx')
  })

  it('is offered on a phrase and not on a word half of all briefs contain', () => {
    expect(selectCapabilities('a header that hides on scroll')).toContain('scroll-fx')
    expect(selectCapabilities('une section en scroll horizontal')).toContain('scroll-fx')
    expect(selectCapabilities('footer reveal at the end')).toContain('scroll-fx')
    expect(selectCapabilities('a landing page with a header, a footer and a scroll')).not.toContain('scroll-fx')
    expect(selectCapabilities('une liste de cartes en scroll horizontal sur mobile')).not.toContain('scroll-fx')
    expect(selectCapabilities('un tableau rempli ligne par ligne')).not.toContain('scroll-fx')
    expect(selectCapabilities('un titre avec un effet surligneur sur un mot')).not.toContain('scroll-fx')
    expect(selectCapabilities('a heading with a marker highlight on one word')).not.toContain('scroll-fx')
  })
})

describe('the source obeys the shared-scope rules', () => {
  const lines = ScrollFxSource.split('\n')
  it('declares nothing at top level but var and function', () => {
    for (const l of lines) expect(l, l).not.toMatch(/^(const|let|class)\s/)
  })
  it('gives every top-level name the pack prefix or a public export', () => {
    const names = [...ScrollFxSource.matchAll(/^(?:var|function)\s+([A-Za-z0-9_$]+)/gm)].map((m) => m[1])
    expect(names.length).toBeGreaterThan(10)
    for (const n of names) expect(n.startsWith('mockySf') || (SCROLL_FX_EXPORTS as string[]).includes(n), n).toBe(true)
  })
  it('is ASCII, with no network and no import', () => {
    expect(/[^\x00-\x7f]/.test(ScrollFxSource)).toBe(false)
    expect(ScrollFxSource).not.toMatch(/\b(fetch|import|XMLHttpRequest|https?:)/)
  })
  it('does not depend on a pack that may not be loaded', () => {
    expect(ScrollFxSource).not.toMatch(/\b(mockyMayAnimate|mockyBus|mockyFx|mockySeq|window\.Motion)\b/)
  })
})

describe('the helpers', () => {
  it('clamps and reads numbers without ever returning NaN', () => {
    expect(pack.clamp(5, 0, 3)).toBe(3)
    expect(pack.clamp(-1, 0, 3)).toBe(0)
    expect(pack.num('abc', 7)).toBe(7)
    expect(pack.num(undefined, 7)).toBe(7)
    expect(pack.num(0, 7)).toBe(0)
    expect(pack.num('12', 7)).toBe(12)
  })
  it('passes through props the component does not own and drops the ones it does', () => {
    expect(pack.rest({ id: 'x', hide: false, children: 1, className: 'c', style: {}, 'aria-label': 'n' }, ['hide'])).toEqual({ id: 'x', 'aria-label': 'n' })
  })
  it('splits a sentence into words', () => {
    expect(pack.words('  one two\n three ')).toEqual(['one', 'two', 'three'])
  })
  it('says no when any of the four reasons holds', () => {
    live()
    expect(pack.may()).toBe(true)
    live({ __mockyAnimations: false })
    expect(pack.may()).toBe(false)
    live({ __mockyStill: true })
    expect(pack.may()).toBe(false)
    live({ matchMedia: () => ({ matches: true }) })
    expect(pack.may()).toBe(false)
    live()
    ;(g.document as { hidden: boolean }).hidden = true
    expect(pack.may()).toBe(false)
  })
})

describe('AnimatedHeader', () => {
  it('renders its children whole at the first frame, with its own attributes', () => {
    live()
    const out = html(pack.AnimatedHeader, { id: 'top', className: 'px-6', 'aria-label': 'Main' }, React.createElement('a', null, 'Home'))
    expect(out).toContain('<a>Home</a>')
    expect(out).toContain('id="top"')
    expect(out).toContain('class="px-6"')
    expect(out).toContain('position:sticky')
    expect(out).not.toContain('translate:0')
    expect(out.startsWith('<header')).toBe(true)
  })
  it('is fixed on request and can be another tag', () => {
    live()
    const out = html(pack.AnimatedHeader, { position: 'fixed', as: 'div' }, 'x')
    expect(out).toContain('position:fixed')
    expect(out.startsWith('<div')).toBe(true)
  })
  it('is a plain header, still in place and never hidden, with animations off or in a capture', () => {
    for (const extra of [{ __mockyAnimations: false }, { __mockyStill: true }]) {
      live(extra)
      const out = html(pack.AnimatedHeader, {}, 'Logo')
      expect(out).toContain('Logo')
      expect(out).not.toContain('translate')
      expect(out).not.toContain('transition:translate')
    }
    live({ __mockyStill: true })
    expect(html(pack.AnimatedHeader, {}, 'Logo')).not.toContain('backdrop-filter')
  })
  it('draws the frosted layer behind the content, and none when switched off', () => {
    live()
    expect(html(pack.AnimatedHeader, {}, 'x')).toContain('aria-hidden="true"')
    expect(html(pack.AnimatedHeader, { backdrop: false }, 'x')).not.toContain('aria-hidden')
  })
})

describe('AnimatedFooterReveal', () => {
  it('is a footer in the normal flow at the first frame, content and all', () => {
    live()
    const out = html(pack.AnimatedFooterReveal, { className: 'bg-black' }, React.createElement('p', null, 'Contact'))
    expect(out).toContain('<footer')
    expect(out).toContain('Contact')
    expect(out).toContain('data-sf-reveal="flow"')
    expect(out).not.toContain('position:fixed')
    expect(out).not.toContain('clip-path')
  })
  it('is the same markup with animations off', () => {
    live({ __mockyAnimations: false })
    expect(html(pack.AnimatedFooterReveal, {}, 'x')).toContain('data-sf-reveal="flow"')
  })
})

describe('AnimatedVelocity', () => {
  it('repeats its content for the first frame and hides the copies from screen readers', () => {
    live()
    const out = html(pack.AnimatedVelocity, { className: 'text-7xl' }, 'Design')
    expect(out.match(/Design/g)?.length).toBe(2)
    expect(out.match(/aria-hidden="true"/g)?.length).toBe(1)
    expect(out).toContain('overflow:hidden')
    expect(out).toContain('white-space:nowrap')
  })
  it('is ONE still row when nothing may move', () => {
    live({ __mockyAnimations: false })
    const out = html(pack.AnimatedVelocity, {}, 'Design')
    expect(out.match(/Design/g)?.length).toBe(1)
    expect(out).not.toContain('aria-hidden')
    expect(out).not.toContain('will-change')
  })
  it('wraps its still row instead of cutting the end off', () => {
    live({ __mockyAnimations: false })
    const out = html(pack.AnimatedVelocity, {}, 'DESIGN CRAFT CODE')
    expect(out).toContain('flex-wrap:wrap')
    expect(out).toContain('white-space:normal')
    expect(out).not.toContain('width:max-content')
  })
})

describe('AnimatedHorizontal', () => {
  it('starts as the pinned layout, whose first panel is in view, with every panel in the markup', () => {
    live()
    const out = html(pack.AnimatedHorizontal, { className: 'bg-black' }, [React.createElement('div', { key: 1 }, 'One'), React.createElement('div', { key: 2 }, 'Two')])
    expect(out).toContain('data-sf-horizontal="pinned"')
    expect(out).toContain('position:sticky')
    expect(out).toContain('One')
    expect(out).toContain('Two')
  })
  it('WRAPS into a stack when nothing may move, so a full-page export sees every panel', () => {
    for (const extra of [{ __mockyAnimations: false }, { __mockyStill: true }]) {
      live(extra)
      const out = html(pack.AnimatedHorizontal, {}, [React.createElement('div', { key: 1 }, 'One'), React.createElement('div', { key: 2 }, 'Two')])
      expect(out).toContain('data-sf-horizontal="stack"')
      expect(out).toContain('flex-wrap:wrap')
      expect(out).not.toContain('position:sticky')
      expect(out).not.toContain('overflow:hidden')
    }
  })
  it('draws the progress line only when asked, and only while pinned', () => {
    live()
    expect(html(pack.AnimatedHorizontal, {}, 'x')).not.toContain('scaleX')
    expect(html(pack.AnimatedHorizontal, { indicator: true }, 'x')).toContain('scaleX(0)')
    live({ __mockyStill: true })
    expect(html(pack.AnimatedHorizontal, { indicator: true }, 'x')).not.toContain('scaleX')
  })
})

describe('AnimatedScrollHighlight', () => {
  it('shows every word at full ink on the first frame, each one a unit of its own', () => {
    live()
    const out = html(pack.AnimatedScrollHighlight, { className: 'text-4xl' }, 'We design interfaces')
    expect(out.startsWith('<p class="text-4xl">')).toBe(true)
    expect(out.match(/data-sf="0"/g)?.length).toBe(3)
    expect(out).not.toContain('opacity')
    expect(out.replace(/<[^>]+>/g, '')).toBe('We design interfaces')
  })
  it('starts the marker at nothing, with the text itself untouched', () => {
    live()
    const out = html(pack.AnimatedScrollHighlight, { look: 'marker', color: '#fde047' }, 'Hello world')
    expect(out).toContain('background-size:0% 100%')
    expect(out).toContain('#fde047')
    expect(out.replace(/<[^>]+>/g, '')).toBe('Hello world')
  })
  it('takes several paragraphs as data and puts them in a div of paragraphs', () => {
    live()
    const out = html(pack.AnimatedScrollHighlight, { paragraphs: ['One two', 'Three'] })
    expect(out.startsWith('<div>')).toBe(true)
    expect(out.match(/<p>/g)?.length).toBe(2)
    expect(out.match(/data-sf="1"/g)?.length).toBe(1)
  })
  it('is the plain text when animations are off, or when the children are not text', () => {
    live({ __mockyAnimations: false })
    expect(html(pack.AnimatedScrollHighlight, { className: 'x' }, 'Bonjour')).toBe('<p class="x">Bonjour</p>')
    expect(html(pack.AnimatedScrollHighlight, { paragraphs: ['a', 'b'] })).toBe('<div><p>a</p><p>b</p></div>')
    live()
    expect(html(pack.AnimatedScrollHighlight, {}, React.createElement('b', null, 'gras'))).toBe('<p><b>gras</b></p>')
  })
  it('joins the string pieces JSX makes of "Hello {name}" into one sentence', () => {
    live()
    const out = renderToStaticMarkup(React.createElement(pack.AnimatedScrollHighlight, null, 'Hello ', 'Bob'))
    expect(out.replace(/<[^>]+>/g, '')).toBe('Hello Bob')
  })
})

describe('the arithmetic', () => {
  it('hides a header only after a direction has lasted, never above the threshold, never under focus', () => {
    expect(pack.headerNext(false, 500, 3, 96, false)).toBe(false)
    expect(pack.headerNext(false, 500, 12, 96, false)).toBe(true)
    expect(pack.headerNext(true, 500, -12, 96, false)).toBe(false)
    expect(pack.headerNext(true, 500, 2, 96, false)).toBe(true)
    expect(pack.headerNext(false, 40, 99, 96, false)).toBe(false)
    expect(pack.headerNext(false, 500, 99, 96, true)).toBe(false)
  })
  it('keeps a run of scroll in one direction and restarts it on a reversal', () => {
    expect(pack.run(4, 3)).toBe(7)
    expect(pack.run(7, -2)).toBe(-2)
    expect(pack.run(-5, -4)).toBe(-9)
    expect(pack.run(5, 0)).toBe(5)
  })
  it('hides by the height plus the offset the header floats at', () => {
    expect(pack.hideBy(0)).toBe('0 calc(-100% - 48px)')
    expect(pack.hideBy(16)).toBe('0 calc(-100% - 64px)')
    expect(pack.hideBy(-5)).toBe('0 calc(-100% - 48px)')
  })
  it('leaves the top to the model when a class or a style already places the header', () => {
    expect(pack.placed('top-4 mx-auto', 'top')).toBe(true)
    expect(pack.placed('md:top-6', 'top')).toBe(true)
    expect(pack.placed('inset-0', 'top')).toBe(true)
    expect(pack.placed('inset-x-0 px-4', 'top')).toBe(false)
    expect(pack.placed('px-6 py-4 stop-bar', 'top')).toBe(false)
    expect(pack.placed('inset-x-4', 'left')).toBe(true)
    expect(pack.placed('left-6', 'left')).toBe(true)
    expect(pack.placed('mx-auto max-w-3xl', 'left')).toBe(false)
  })
  it('puts the top where the model said, and 0 only when it said nothing', () => {
    live()
    expect(html(pack.AnimatedHeader, { style: { top: 16 }, className: 'top-4' }, 'x')).toContain('top:16px')
    expect(html(pack.AnimatedHeader, { className: 'top-4' }, 'x')).not.toMatch(/<header[^>]*;top:/)
    expect(html(pack.AnimatedHeader, { className: 'px-4' }, 'x')).toMatch(/<header[^>]*;top:0/)
    expect(html(pack.AnimatedHeader, { position: 'fixed', className: 'inset-x-4 top-4' }, 'x')).not.toMatch(/<header[^>]*;left:0/)
    expect(html(pack.AnimatedHeader, { position: 'fixed' }, 'x')).toMatch(/<header[^>]*;left:0/)
  })
  it('judges a wrapper on its own classes, after Tailwind has painted, against the window', () => {
    // The wrapper walk is DOM-only (checked in the lab); these hold its three rules in the shipped source.
    expect(ScrollFxSource).toMatch(/par\.style\.position = held\.pos/) // our inline sticky never hides the model's fixed
    expect(ScrollFxSource).toMatch(/\[50, 150, 450, 1500\]/) // no synchronous check before the CSS exists
    expect(ScrollFxSource).not.toMatch(/^ {4}check\(\);/m)
    expect(ScrollFxSource).toMatch(/par\.offsetHeight - el\.offsetHeight >= enough/) // room, not a ratio of h
  })
  it('reads the colours a browser reports', () => {
    expect(pack.parse('rgb(10, 20, 30)')).toEqual([10, 20, 30, 1])
    expect(pack.parse('rgba(10, 20, 30, 0)')).toEqual([10, 20, 30, 0])
    expect(pack.parse('rgb(10 20 30 / 0.5)')).toEqual([10, 20, 30, 0.5])
    expect(pack.parse('color(srgb 1 0 0 / 0.2)')).toEqual([255, 0, 0, 0.2])
    expect(pack.parse('transparent')).toBe(null)
  })
  it('tints the frosted bar so the text always reads on it', () => {
    const dark = [20, 20, 20], white = [255, 255, 255]
    expect(pack.tone(dark, white)).toEqual(white)
    expect(pack.tone(white, dark)).toEqual(dark)
    // white text over a LIGHT page bar: the opposite of the text
    const t = pack.tone(white, [240, 240, 240])
    expect(pack.contrast(white, t)).toBeGreaterThan(4.5)
    // dark text on a dark page: the opposite again
    expect(pack.contrast(dark, pack.tone(dark, [30, 30, 30]))).toBeGreaterThan(4.5)
    expect(pack.tone(white, null)).toEqual([14, 14, 16])
  })
  it('lights a line between just below the middle and just above it', () => {
    expect(pack.lineQ(1000, 800, 'fill')).toBe(0)
    expect(pack.lineQ(400, 800, 'fill')).toBe(1)
    const mid = pack.lineQ(0.69 * 800, 800, 'fill')
    expect(mid).toBeGreaterThan(0)
    expect(mid).toBeLessThan(1)
    expect(pack.lineQ(400, 800, 'focus')).toBe(1)
    expect(pack.lineQ(40, 800, 'focus')).toBe(0)
  })
  it('lights the last lines of a page that cannot scroll them to the reading line', () => {
    const vh = 800
    // a line 700px below the top of a viewport scrolled to the end of a page with 100px left
    const max = 100
    const y = 760 // at max scroll, its viewport y: below the 0.56 vh bar
    expect(pack.lineQ(y, vh, 'fill')).toBe(0)
    expect(pack.lineQ(pack.shiftY(y, max, max, vh, 'fill'), vh, 'fill')).toBeCloseTo(1, 6)
    // and not before the scroll has run: at the start it is still untouched
    expect(pack.lineQ(pack.shiftY(y + max, 0, max, vh, 'fill'), vh, 'fill')).toBe(0)
    // the order of lines survives the shift
    const a = pack.shiftY(700, 50, max, vh, 'fill'), b = pack.shiftY(760, 50, max, vh, 'fill')
    expect(a).toBeLessThan(b)
    // a page that does not scroll at all is lit whole
    expect(pack.lineQ(pack.shiftY(500, 0, 0, vh, 'fill'), vh, 'fill')).toBe(1)
    // a line that CAN reach the bar is not touched
    expect(pack.shiftY(300, 400, 2000, vh, 'fill')).toBe(300)
  })
  it('sweeps a line word by word', () => {
    expect(pack.wordFill(0, 0, 4)).toBe(0)
    expect(pack.wordFill(1, 3, 4)).toBe(1)
    expect(pack.wordFill(0.5, 0, 4)).toBe(1)
    expect(pack.wordFill(0.2, 3, 4)).toBe(0)
  })
  it('makes the runway as tall as the track is long plus one window, and none for a track that fits', () => {
    expect(pack.runway(1500, 1, 800)).toEqual({ total: 1500, height: 2300 })
    expect(pack.runway(1000, 2, 800)).toEqual({ total: 2000, height: 2800 })
    expect(pack.runway(1, 1, 800)).toEqual({ total: 0, height: 0 })
  })
  it('measures the progress from the runway, so padding on the section cannot shift it', () => {
    expect(pack.progress(100, 1500)).toBe(0)
    expect(pack.progress(-750, 1500)).toBe(0.5)
    expect(pack.progress(-1500, 1500)).toBe(1)
    expect(pack.progress(-3000, 1500)).toBe(1)
    expect(pack.progress(-10, 0)).toBe(0)
  })
  it('decides from the panels in a stack whether one row would overflow', () => {
    expect(pack.overflowOf([1280, 1280, 1280], 0, 0, 1280)).toBe(2560)
    expect(pack.overflowOf([400, 400], 32, 48, 1280)).toBeLessThan(2)
    expect(pack.overflowOf([600, 600, 600], 40, 60, 1280)).toBe(600 * 3 + 80 + 120 - 1280)
  })
  it('names how much of the footer is uncovered', () => {
    expect(pack.uncovered(900, 800, 300)).toBe(0)
    expect(pack.uncovered(650, 800, 300)).toBe(0.5)
    expect(pack.uncovered(400, 800, 300)).toBe(1)
  })
  it('eases the velocity and lets it settle to exactly zero', () => {
    let v = 3
    for (let i = 0; i < 200; i++) v = pack.ease(v, 0, 16)
    expect(v).toBe(0)
    expect(pack.ease(0, 4, 16)).toBeGreaterThan(0)
    expect(pack.ease(0, 4, 16)).toBeLessThan(4)
  })
  it('reads an alignment from a closed list and falls back to the centre', () => {
    expect(pack.align('end')).toBe('flex-end')
    expect(pack.align('stretch')).toBe('stretch')
    expect(pack.align('constructor')).toBe('center')
    expect(pack.align(undefined)).toBe('center')
  })
})

describe('the round 2 fixes', () => {
  it('lights the first lines of a spotlight page as the scroll starts', () => {
    const vh = 800, max = 3000
    // a line at the top of the document, 200px down: the reading line (400) is below it
    const at = (sy: number) => pack.lineQ(pack.shiftY(200 - sy, sy, max, vh, 'focus'), vh, 'focus')
    expect(at(0)).toBe(0)
    expect(at(0)).toBe(0)
    // once scrolled a little it passes through the reading line, which it never did
    let best = 0
    for (let sy = 0; sy <= 400; sy += 10) best = Math.max(best, at(sy))
    expect(best).toBe(1)
    // a line the page can reach normally is not touched
    expect(pack.shiftY(300, 500, max, vh, 'focus')).toBe(300)
    // the order of two top lines survives
    expect(pack.shiftY(100, 100, max, vh, 'focus')).toBeLessThan(pack.shiftY(160, 100, max, vh, 'focus'))
  })
  it('lights every line of a spotlight page that scrolls only a little', () => {
    const vh = 800, max = 41, last = 1000
    const sh = (y: number, sy: number) => (pack.shiftY as any)(y, sy, max, vh, 'focus', last)
    const at = (d: number, sy: number) => pack.lineQ(sh(d - sy, sy), vh, 'focus')
    // the first line (doc y 200) is lit at the top, the last (doc y 1000) at the bottom
    let first = 0
    for (let sy = 0; sy <= max; sy++) first = Math.max(first, at(200, sy))
    expect(first).toBeGreaterThan(0.5)
    expect(at(1000, max)).toBe(1)
    // monotone: the shift never runs backwards
    expect(sh(500 - 20, 20)).toBeGreaterThanOrEqual(sh(500 - 21, 21) - 1e-9)
  })
  it('reads a length as pixels or as a CSS length, and resolves it', () => {
    expect(pack.len(32, 0)).toBe(32)
    expect(pack.len('2rem', 0)).toBe('2rem')
    expect(pack.len('5vw', 0)).toBe('5vw')
    expect(pack.len('calc(1px)', 0)).toBe(0)
    expect(pack.len('nope', 0)).toBe(0)
    expect(pack.lenPx('2rem', 1000, 1000, 800, 16)).toBe(32)
    expect(pack.lenPx('5vw', 1000, 390, 800, 16)).toBeCloseTo(19.5)
    expect(pack.lenPx(12, 1000, 390, 800, 16)).toBe(12)
  })
  it('writes string spacing to the markup', () => {
    live()
    const out = html(pack.AnimatedHorizontal, { gap: '2rem', inset: '5vw' }, 'x')
    expect(out).toContain('gap:2rem')
    expect(out).toContain('padding-left:5vw')
  })
  it('keeps the inset off a stack, where it only pushed full-window panels out', () => {
    live({ __mockyStill: true })
    const out = html(pack.AnimatedHorizontal, { inset: 48 }, 'x')
    expect(out).not.toContain('padding-left')
  })
  it('gives a marker the text cannot be read on a dark or light ink', () => {
    expect(pack.markerInk([255, 255, 255], [163, 230, 53])).toEqual([14, 14, 16])
    expect(pack.markerInk([20, 20, 20], [250, 204, 21])).toBeNull()
    expect(pack.markerInk([20, 20, 20], [20, 40, 120])).toEqual([250, 250, 250])
    expect(pack.blend([100, 100, 100, 0.5], [0, 0, 0])).toEqual([50, 50, 50])
  })
  it('keeps the own corners of the header on the frosted layer', () => {
    live()
    const out = html(pack.AnimatedHeader, { className: 'rounded-full' }, 'x')
    expect(out).toContain('border-radius:inherit')
  })
})

describe('the review fixes at the first frame', () => {
  it('lets the horizontal section carry its own spacing, and wraps the same in a stack', () => {
    live()
    const out = html(pack.AnimatedHorizontal, { gap: 32, inset: 48, align: 'end', className: 'py-24' }, 'x')
    expect(out).toContain('gap:32px')
    expect(out).toContain('padding-left:48px')
    expect(out).toContain('align-items:flex-end')
    // the section carries the padding, the runway carries the height: two elements
    expect(out).toMatch(/<section class="py-24"[^>]*><div style="position:relative">/)
    live({ __mockyStill: true })
    const flat = html(pack.AnimatedHorizontal, { gap: 32 }, 'x')
    expect(flat).toContain('gap:32px')
    expect(flat).toContain('flex-wrap:wrap')
  })
  it('keeps the props the highlight does not own in every mode', () => {
    for (const extra of [{}, { __mockyAnimations: false }, { __mockyStill: true }]) {
      live(extra)
      const out = html(pack.AnimatedScrollHighlight, { id: 'manifesto', 'aria-label': 'M', look: 'marker', dim: 0.3 }, 'Hello world')
      expect(out).toContain('id="manifesto"')
      expect(out).toContain('aria-label="M"')
      expect(out).not.toContain('look=')
      expect(out).not.toContain('dim=')
    }
  })
  it('never nests a paragraph in a paragraph', () => {
    for (const extra of [{}, { __mockyAnimations: false }]) {
      live(extra)
      const out = html(pack.AnimatedScrollHighlight, { as: 'p', paragraphs: ['One two', 'Three'] })
      expect(out.startsWith('<p>')).toBe(true)
      expect(out.slice(3)).not.toContain('<p')
      expect(out.replace(/<[^>]+>/g, '')).toBe('One twoThree')
    }
  })
  it('survives children that stop being text between two renders', () => {
    live()
    const R = pack.AnimatedScrollHighlight
    expect(() => {
      renderToStaticMarkup(React.createElement(R, null, 'Plain text'))
      renderToStaticMarkup(React.createElement(R, null, React.createElement('b', null, 'bold')))
    }).not.toThrow()
  })
  it('takes the links of a velocity band\'s copies out of the tab order', () => {
    live()
    const out = html(pack.AnimatedVelocity, {}, React.createElement('a', { href: '#' }, 'Logo'))
    expect(out).toContain('inert=""')
    expect(out.match(/inert=""/g)?.length).toBe(1)
    expect(out.match(/<a /g)?.length).toBe(2)
  })
})

describe('the sticky list is shared, so one unmount cannot free the other', () => {
  it('restores an ancestor only when its last owner has gone', () => {
    const style: Record<string, string> = { overflowX: 'hidden', overflowY: 'hidden' }
    const parent = { style, contains: () => true, parentElement: null as unknown }
    const el = { parentElement: parent }
    live({ requestAnimationFrame: () => 0, addEventListener: () => {}, removeEventListener: () => {} })
    g.CSS = { supports: () => true }
    g.getComputedStyle = () => ({ overflowX: style.overflowX === 'clip' ? 'clip' : 'hidden', overflowY: style.overflowY === 'clip' ? 'clip' : 'hidden' })
    ;(g.document as Record<string, unknown>).documentElement = {}
    const a = pack.keepSticky(el)
    const b = pack.keepSticky(el)
    expect(style.overflowX).toBe('clip')
    a()
    expect(style.overflowX).toBe('clip')
    b()
    expect(style.overflowX).toBe('hidden')
    expect(pack.held.length).toBe(0)
    delete g.getComputedStyle
    delete g.CSS
  })
})
