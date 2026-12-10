import { afterEach, describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as Babel from '@babel/standalone'
import {
  UiFeedbackSource,
  UI_FEEDBACK_EXPORTS,
  UI_FEEDBACK_COMPONENTS,
  BUTTON_STATES,
  LOADER_VARIANTS,
  RADIAL_DIRECTIONS,
  FAB_DIRECTIONS,
  FAB_ALIGNS,
  CONFETTI_STYLES,
  CONFETTI_SHAPES,
  ROLLING_BY,
  ROLLING_SCOPES,
} from './UiFeedback'
import { CAPABILITIES, CAPABILITY_MAP } from '../registry'
import { capabilitiesUsedBy, selectCapabilities } from '../select'
import { buildPrelude } from '../prelude'

/**
 * The ui-feedback pack rendered by the real React, from the very string the
 * preview prepends. A server render has no frame loop and no effects, so what
 * it shows is the first frame — the one a capture keeps and the one that must
 * never be empty.
 */
type C = React.FC<Record<string, unknown>>
interface Pack {
  AnimatedStatusButton: C
  AnimatedHoldButton: C
  AnimatedRollingLabel: C
  AnimatedCartButton: C
  AnimatedFab: C
  AnimatedRadialMenu: C
  AnimatedConfetti: C
  animatedConfetti: (o?: Record<string, unknown>) => unknown
  AnimatedLoader: C
  states: string[]
  variants: string[]
  fabDirs: string[]
  fabAligns: string[]
  confettiStyles: string[]
  confettiShapes: string[]
  rollingBy: string[]
  rollingScopes: string[]
  arcs: Record<string, number[]>
  points: (n: number, r: number, size: number, arc: number[], around: boolean) => { x: number; y: number; angle: number; r: number }[]
  spawn: (o: Record<string, unknown>, rnd?: () => number) => Particle[]
  step: (p: Particle, dt: number) => void
  origin: (o: unknown, w: number, h: number) => { x: number; y: number }
  split: (text: string, by: string) => string[][]
  plain: (c: unknown) => string
  copyText: (t: string) => Promise<void>
  css: string
  not: (names: string[]) => string
  solidBg: (bg: string, ink: string) => string
  holdNext: (p: number, holding: boolean, dt: number, d: number) => number
  nextItem: (i: number, d: number, n: number, key: string) => number
  triggered: (prev: unknown, next: unknown) => boolean
  unset: unknown
  drive: (p: Promise<unknown>, onLoading: () => void, onDone: (s: string) => void) => void
  el: (t: unknown) => unknown
  node: (v: unknown) => unknown
  arcApex: (y0: number, y1: number, dx: number, limit: number) => number
  classSize: (cls: string, variant: string) => number
}
interface Particle { x: number; y: number; vx: number; vy: number; w: number; h: number; age: number; life: number; delay: number; color: string; shape: string }

const pack = new Function(
  'React',
  `${UiFeedbackSource}\nreturn { AnimatedStatusButton, AnimatedHoldButton, AnimatedRollingLabel, AnimatedCartButton, AnimatedFab, AnimatedRadialMenu, AnimatedConfetti, animatedConfetti, AnimatedLoader,
    states: mockyUfButtonStates, variants: mockyUfLoaderVariants, fabDirs: mockyUfFabDirections, fabAligns: mockyUfFabAligns, confettiStyles: mockyUfConfettiStyles,
    confettiShapes: mockyUfConfettiShapes, rollingBy: mockyUfRollingBy, rollingScopes: mockyUfRollingScopes, arcs: mockyUfRadialArcs, points: mockyUfRadialPoints,
    spawn: mockyUfConfettiSpawn, step: mockyUfConfettiStep, origin: mockyUfOrigin, split: mockyUfSplit, plain: mockyUfPlain, copyText: mockyUfCopyText, css: mockyUfCss, not: mockyUfNot, solidBg: mockyUfSolidBg, holdNext: mockyUfHoldNext, nextItem: mockyUfNextItem, triggered: mockyUfTriggered, unset: mockyUfUnset, drive: mockyUfDrive, el: mockyUfEl, node: mockyUfNode, arcApex: mockyUfArcApex, classSize: mockyUfClassSize }`,
)(React) as Pack

const g = globalThis as Record<string, unknown>
const html = (Comp: C, props: Record<string, unknown> = {}, children?: React.ReactNode) =>
  renderToStaticMarkup(React.createElement(Comp, props, children))

/** A visible document, animations allowed. */
function liveWindow(extra: Record<string, unknown> = {}) {
  g.window = { matchMedia: () => ({ matches: false }), ...extra }
  g.document = { hidden: false }
}
afterEach(() => {
  delete g.window
  delete g.document
  delete g.navigator
})

const seeded = () => {
  let s = 12345
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}
const card = (name: string) => UI_FEEDBACK_COMPONENTS.find((c) => c.name === name)!.description + UI_FEEDBACK_COMPONENTS.find((c) => c.name === name)!.signature

describe('the pack as a whole', () => {
  it('has a card for every export and an export for every card', () => {
    expect(UI_FEEDBACK_COMPONENTS.map((c) => c.name).sort()).toEqual([...UI_FEEDBACK_EXPORTS].sort())
  })

  it('declares no top-level const, let or class, and every top-level name is an export or private', () => {
    expect(UiFeedbackSource).not.toMatch(/^(const|let|class)\s/m)
    const exported = new Set<string>(UI_FEEDBACK_EXPORTS)
    const names = [...UiFeedbackSource.matchAll(/^(?:var|function)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1])
    expect(names.length).toBeGreaterThan(40)
    for (const n of names) expect(exported.has(n) || n.startsWith('mockyUf'), n).toBe(true)
    for (const e of exported) expect(names, e).toContain(e)
  })

  it('has no export that another pack also exports', () => {
    for (const cap of CAPABILITIES) {
      if (cap.id === 'ui-feedback') continue
      const theirs = (cap.snippets ?? []).flatMap((s) => s.exports)
      for (const n of UI_FEEDBACK_EXPORTS) expect(theirs, `${n} also in ${cap.id}`).not.toContain(n)
    }
  })

  it('needs no motion library, no network and no colour function the capture cannot read', () => {
    expect(CAPABILITY_MAP['ui-feedback'].requires ?? []).toEqual([])
    expect(UiFeedbackSource).not.toMatch(/window\.Motion|https?:\/\/|fetch\(|import /)
    expect(UiFeedbackSource).not.toMatch(/color-mix|oklch|oklab/)
    expect(UiFeedbackSource).not.toContain('`')
  })

  it('keeps the card short, since it is paid on every screen that loads it', () => {
    const total = UI_FEEDBACK_COMPONENTS.reduce((n, c) => n + c.name.length + c.signature.length + c.description.length, 0)
    expect(total).toBeLessThan(7250)
  })

  it('is found from every public name, called or written as a tag', () => {
    for (const n of UI_FEEDBACK_EXPORTS) {
      const code = /^[a-z]/.test(n) ? `const f = () => ${n}({ origin: 'center' })` : `export default function S() { return <${n} /> }`
      expect(capabilitiesUsedBy(code), n).toContain('ui-feedback')
    }
    expect(capabilitiesUsedBy('function Loader() { return null }')).not.toContain('ui-feedback')
  })

  it('leaves a name the screen declares itself to the screen', () => {
    // A model's own `const AnimatedLoader` once loaded the pack and the frame
    // died on "Identifier 'AnimatedLoader' has already been declared".
    const code = 'const AnimatedLoader = () => <div>…</div>\nexport default function S() { return <AnimatedLoader /> }'
    expect(capabilitiesUsedBy(code)).not.toContain('ui-feedback')
    // ...and when the screen also uses the pack's other names, the pack loads and
    // the screen's own AnimatedLoader still wins.
    const both = 'const AnimatedLoader = () => <i>mine</i>\nfunction Screen() { return <div><AnimatedLoader /><AnimatedFab items={[]} /></div> }'
    expect(capabilitiesUsedBy(both)).toContain('ui-feedback')
    const src = buildPrelude([CAPABILITY_MAP['ui-feedback']], both) + '\n' + both
    expect(() => Babel.transform(src, { presets: [['react', { runtime: 'classic' }]] })).not.toThrow()
  })

  it('is not loaded by a sticky navigation called a floating menu', () => {
    expect(selectCapabilities('Une landing page avec une nav en menu flottant en haut, sticky')).not.toContain('ui-feedback')
    expect(selectCapabilities('a landing page with a floating menu bar at the top')).not.toContain('ui-feedback')
    expect(selectCapabilities("un menu d'actions flottant en bas à droite")).toContain('ui-feedback')
    expect(selectCapabilities('a floating action menu for the editor')).toContain('ui-feedback')
  })

  it('is selected by the interaction named, and not by a page that merely has a button', () => {
    expect(selectCapabilities('a hold to confirm button for deleting')).toContain('ui-feedback')
    expect(selectCapabilities('un menu radial en éventail')).toContain('ui-feedback')
    expect(selectCapabilities('confetti on purchase')).toContain('ui-feedback')
    expect(selectCapabilities('a bakery landing page with a loading state in the table and a copy of the menu')).not.toContain('ui-feedback')
  })

  it('compiles into the prelude whole', () => {
    const out = buildPrelude([CAPABILITY_MAP['ui-feedback']])
    expect(out).toContain('var AnimatedStatusButton')
    expect(out).toContain('var animatedConfetti')
  })

  it('injects its stylesheet at class specificity, so a Tailwind utility on the same element wins', () => {
    // every default selector starts with a class (or a keyframe); a pseudo-class is behind :where()
    const rules = pack.css.split('}').map((r) => r.split('{')[0].trim()).filter((s) => s && !s.startsWith('@') && !/^\d|^from|^to|^\d+%/.test(s) && !s.includes('%'))
    // commas inside :not(...) separate its arguments, not selectors
    const topLevel = (sel: string) => {
      const out: string[] = []
      let depth = 0
      let cur = ''
      for (const ch of sel) {
        if (ch === '(') depth++
        if (ch === ')') depth--
        if (ch === ',' && depth === 0) { out.push(cur); cur = '' } else cur += ch
      }
      return [...out, cur]
    }
    for (const sel of rules) {
      for (const part of topLevel(sel)) {
        expect(part.trim().startsWith('.') || part.trim().startsWith('[data-'), part).toBe(true)
        expect(/#/.test(part), part).toBe(false)
      }
    }
    expect(pack.css).toContain(':where(:hover)')
  })
})

describe('the closed vocabularies, source against card', () => {
  const check = (label: string, source: string[], ts: readonly string[], cardName: string) => {
    expect([...source].sort(), label).toEqual([...ts].sort())
    for (const v of ts) expect(card(cardName), `${label}: ${v}`).toContain(`"${v}"`)
  }
  it('button states', () => check('states', pack.states, BUTTON_STATES, 'AnimatedStatusButton'))
  it('loader variants', () => check('variants', pack.variants, LOADER_VARIANTS, 'AnimatedLoader'))
  it('radial directions', () => check('arcs', Object.keys(pack.arcs), RADIAL_DIRECTIONS, 'AnimatedRadialMenu'))
  it('fab directions and alignments', () => {
    check('fab dir', pack.fabDirs, FAB_DIRECTIONS, 'AnimatedFab')
    check('fab align', pack.fabAligns, FAB_ALIGNS, 'AnimatedFab')
  })
  it('confetti styles and shapes', () => {
    check('styles', pack.confettiStyles, CONFETTI_STYLES, 'AnimatedConfetti')
    check('shapes', pack.confettiShapes, CONFETTI_SHAPES, 'AnimatedConfetti')
  })
  it('rolling label cuts and scopes', () => {
    check('by', pack.rollingBy, ROLLING_BY, 'AnimatedRollingLabel')
    expect(card('AnimatedRollingLabel')).toContain('scope="self"')
    expect([...pack.rollingScopes].sort()).toEqual([...ROLLING_SCOPES].sort())
  })
})

describe('AnimatedStatusButton', () => {
  it('shows its idle label, complete, in a first frame with no window at all', () => {
    const out = html(pack.AnimatedStatusButton, { className: 'px-6' }, 'Save')
    expect(out).toContain('<button')
    expect(out).toContain('type="button"')
    expect(out).toContain('class="mockyuf-btn px-6"')
    expect(out).toContain('>Save<')
    expect(out).not.toContain('data-run')
  })

  it('stacks every state in one cell, the idle one in view, so nothing is ever empty', () => {
    liveWindow()
    const out = html(pack.AnimatedStatusButton, { labels: { success: 'Saved' } }, 'Save')
    expect(out).toContain('data-run="true"')
    expect(out.match(/class="mockyuf-bs"/g)?.length).toBe(4)
    expect(out).toMatch(/data-s="idle" data-pos="on"/)
    expect(out).toMatch(/data-s="loading" data-pos="down"/)
    expect(out).toContain('>Saved<')
  })

  it('renders the state it is given, the earlier ones above it and the later below', () => {
    liveWindow()
    const out = html(pack.AnimatedStatusButton, { state: 'success' }, 'Save')
    expect(out).toMatch(/data-s="idle" data-pos="up"/)
    expect(out).toMatch(/data-s="success" data-pos="on"/)
    expect(out).toMatch(/data-s="error" data-pos="down"/)
    expect(out).toContain('data-state="success"')
    expect(out).toContain('<span class="mockyuf-sr" role="status" aria-live="polite">Done</span>')
  })

  it('falls back to idle on a state it does not know', () => {
    expect(html(pack.AnimatedStatusButton, { state: 'exploded' }, 'Go')).toContain('data-state="idle"')
  })

  it('is a copy button with its own labels and icon, and says so while busy', () => {
    liveWindow()
    const out = html(pack.AnimatedStatusButton, { copy: 'npm i mocky' })
    expect(out).toContain('>Copy<')
    expect(out).toContain('>Copied<')
    expect(out).toContain('>Copy failed<')
    expect(out).toContain('mockyuf-ic-copy')
    expect(html(pack.AnimatedStatusButton, { state: 'loading' }, 'Go')).toContain('aria-busy="true"')
  })

  it('draws the check and the cross as paths the CSS can trace, and a spinner', () => {
    const out = html(pack.AnimatedStatusButton, {}, 'Go')
    expect(out).toContain('mockyuf-ic-check')
    expect(out).toContain('mockyuf-ic-cross')
    expect(out).toContain('mockyuf-ic-spinner')
    expect(out.match(/pathLength="1"/g)?.length).toBe(2)
  })

  it('draws nothing that moves when animations are off, and still has every state', () => {
    liveWindow({ __mockyAnimations: false })
    const out = html(pack.AnimatedStatusButton, {}, 'Go')
    expect(out).not.toContain('data-run')
    expect(out).toContain('>Go<')
  })

  it('does not fix the width of a button the page sizes', () => {
    liveWindow()
    expect(html(pack.AnimatedStatusButton, { className: 'w-full' }, 'Go')).not.toContain('width:')
  })

  it('passes the page its attributes', () => {
    const out = html(pack.AnimatedStatusButton, { id: 'b', 'aria-label': 'Save it', 'data-x': 1, disabled: true }, 'Go')
    const tag = out.slice(0, out.indexOf('>') + 1)
    expect(tag).toContain('id="b"')
    expect(tag).toContain('aria-label="Save it"')
    expect(tag).toContain('data-x="1"')
    expect(tag).toContain('disabled=""')
  })

  it('copies through the legacy path when the clipboard API refuses, and rejects when both do', async () => {
    const calls: string[] = []
    const ta = { value: '', style: {} as Record<string, string>, setAttribute() {}, select() { calls.push('select') } }
    g.navigator = { clipboard: { writeText: () => Promise.reject(new Error('NotAllowedError')) } }
    g.document = {
      createElement: () => ta,
      body: { appendChild: () => calls.push('append'), removeChild: () => calls.push('remove') },
      execCommand: () => true,
    }
    await expect(pack.copyText('hello')).resolves.toBeUndefined()
    expect(ta.value).toBe('hello')
    expect(calls).toEqual(['append', 'select', 'remove'])
    ;(g.document as Record<string, unknown>).execCommand = () => false
    await expect(pack.copyText('hello')).rejects.toThrow('copy refused')
  })
})

describe('AnimatedHoldButton', () => {
  it('shows its label and an empty fill at rest, and a confirmed label held out of view', () => {
    liveWindow()
    const out = html(pack.AnimatedHoldButton, { fillClassName: 'bg-red-500' }, 'Hold to delete')
    expect(out).toContain('>Hold to delete<')
    expect(pack.css).toContain('.mockyuf-hf{') // the rest state of the fill (scaleX(0)) is in the stylesheet, not written per frame
    expect(pack.css).toMatch(/\.mockyuf-hf\{[^}]*transform:scaleX\(0\)/)
    expect(out).toContain('class="mockyuf-hf bg-red-500"')
    expect(out).toContain('data-custom=""')
    expect(out).toMatch(/data-s="rest" data-pos="on"/)
    expect(out).toMatch(/data-s="done" data-pos="down"/)
    expect(out).toContain('>Confirmed<')
  })

  it('is still a button you must hold when nothing may move, never a click', () => {
    liveWindow({ __mockyAnimations: false })
    const out = html(pack.AnimatedHoldButton, {}, 'Hold')
    expect(out).toContain('<button')
    expect(out).not.toContain('data-run')
    expect(out).toContain('data-state="idle"')
  })

  it('has a default label for a model that wrote none', () => {
    expect(html(pack.AnimatedHoldButton, {})).toContain('>Hold to confirm<')
  })
})

describe('AnimatedRollingLabel', () => {
  it('is the plain text with no window, in a capture, or with animations off', () => {
    expect(html(pack.AnimatedRollingLabel, {}, 'Shop now')).toBe('<span><span>Shop now</span></span>')
    liveWindow({ __mockyStill: true })
    expect(html(pack.AnimatedRollingLabel, { className: 'x' }, 'Shop now')).toBe('<span class="x"><span>Shop now</span></span>')
  })

  it('cuts a line into words that never break and letters that carry their rank', () => {
    liveWindow()
    const out = html(pack.AnimatedRollingLabel, {}, 'Shop now')
    expect(out.match(/class="mockyuf-rw"/g)?.length).toBe(2)
    expect(out.match(/class="mockyuf-rl"/g)?.length).toBe(7)
    expect(out).toContain('--i:0')
    expect(out).toContain('--i:6')
    expect(out).toContain('<span class="mockyuf-sr">Shop now</span>')
    expect(out).toContain('aria-hidden="true"')
    expect(out).toContain('--mockyuf-s:22ms')
  })

  it('cuts by word on request, with a slower stagger', () => {
    liveWindow()
    const out = html(pack.AnimatedRollingLabel, { by: 'word' }, 'Shop now')
    expect(out.match(/class="mockyuf-rl"/g)?.length).toBe(2)
    expect(out).toContain('--mockyuf-s:60ms')
  })

  it('splits and flattens text only', () => {
    expect(pack.split('a  bc', 'letter')).toEqual([['a'], ['b', 'c']])
    expect(pack.plain(['Shop ', 'now'])).toBe('Shop now')
    expect(pack.plain([React.createElement('b'), 'x'])).toBe('')
    expect(pack.plain(7)).toBe('7')
  })

  it('shows children that are not text as they are', () => {
    liveWindow()
    expect(html(pack.AnimatedRollingLabel, {}, React.createElement('b', null, 'gras'))).toBe('<span><span><b>gras</b></span></span>')
  })
})

describe('AnimatedCartButton', () => {
  it('is an AnimatedStatusButton with a cart icon, an Added state and a default label', () => {
    liveWindow()
    const out = html(pack.AnimatedCartButton, { target: '#cart' })
    expect(out).toContain('>Add to cart<')
    expect(out).toContain('>Added<')
    expect(out).toContain('mockyuf-ic-cart')
    expect(out).toContain('data-state="idle"')
    expect(out).not.toContain('target=')
  })

  it('takes its own words', () => {
    expect(html(pack.AnimatedCartButton, { addedLabel: 'Ajouté' }, 'Ajouter')).toMatch(/>Ajouter<[\s\S]*>Ajouté</)
  })
})

describe('AnimatedFab', () => {
  it("stands the label's initial in for an item written with no icon", () => {
    liveWindow()
    const out = html(pack.AnimatedFab, { items: [{ label: 'home' }, { label: 'Zoom', icon: React.createElement('i') }] })
    expect(out).toMatch(/mockyuf-fo"[^>]*><span[^>]*>H<\/span>/)
    expect(out).toContain('<i>')
    expect(html(pack.AnimatedRadialMenu, { items: [{ label: 'Étoile' }, { label: 'b' }] })).toContain('>É<')
  })

  it('lets a text colour class win, and only a COLOUR class: text-sm leaves the default in place', () => {
    const fl = pack.css.split('}').filter((r) => r.startsWith('.mockyuf-fl:not(') && r.includes('color:#18181b'))
    expect(fl.length).toBeGreaterThan(0)
    for (const r of fl) {
      expect(r).toContain('[class*=" text-indigo-"]')
      expect(r).toContain('[class*=" text-white"]')
      expect(r).not.toContain('[class*=" text-sm"]')
      expect(r).not.toContain('[class*=" text-"]')
    }
    expect(pack.css).toMatch(/\.mockyuf-fb:not\([^{]*\)\{color:#fff\}/)
  })

  const items = [{ label: 'New post' }, { label: 'Upload', href: '#up' }]
  it('shows its button and keeps the items out of reach while closed', () => {
    liveWindow()
    const out = html(pack.AnimatedFab, { items, className: 'fixed bottom-6 right-6' })
    expect(out).toContain('class="mockyuf-fab fixed bottom-6 right-6"')
    expect(out).toContain('aria-haspopup="menu"')
    expect(out).toContain('aria-expanded="false"')
    expect(out).toContain('aria-label="Actions"')
    expect(out).toContain('mockyuf-ic-plus')
    expect(out).toContain('tabindex="-1"')
    expect(out).not.toContain('data-open')
    expect(out).toContain('>New post<')
    expect(out).toContain('<a ')
    expect(out).toContain('href="#up"')
  })

  it('opens on defaultOpen with the items reachable', () => {
    liveWindow()
    const out = html(pack.AnimatedFab, { items, defaultOpen: true, direction: 'down', align: 'start' })
    expect(out).toContain('data-open=""')
    expect(out).toContain('data-dir="down"')
    expect(out).toContain('data-align="start"')
    expect(out).toContain('aria-expanded="true"')
    expect(out).toContain('tabindex="0"')
  })

  it('draws nothing but a button when it has no items', () => {
    expect(html(pack.AnimatedFab, {})).toContain('mockyuf-fb')
  })

  it('opens at once, with no transition, when nothing may move', () => {
    liveWindow({ __mockyAnimations: false })
    const out = html(pack.AnimatedFab, { items, defaultOpen: true })
    expect(out).not.toContain('transition')
    expect(out).toContain('data-open=""')
  })
})

describe('AnimatedRadialMenu', () => {
  it('places a quarter fan so its first and last items are on the axes', () => {
    const pts = pack.points(3, 96, 44, pack.arcs['up-left'], false)
    expect(pts.map((p) => [p.x, p.y])).toEqual([[-96, 0], [-67.88, -67.88], [0, -96]])
  })

  it('grows the radius until neighbours are a gap apart', () => {
    const pts = pack.points(8, 40, 44, pack.arcs['up'], false)
    expect(pts[0].r).toBeGreaterThan(40)
    const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
    expect(d).toBeGreaterThanOrEqual(44 * 1.18 - 0.01)
  })

  it('spreads "around" evenly from the top, clockwise', () => {
    const pts = pack.points(4, 80, 40, pack.arcs['around'], true)
    expect(pts.map((p) => [Math.round(p.x), Math.round(p.y)])).toEqual([[0, -80], [80, 0], [0, 80], [-80, 0]])
  })

  it('puts a lone item in the middle of its arc, and nothing for none', () => {
    expect(pack.points(1, 90, 40, [180, 90], false)[0].angle).toBe(135)
    expect(pack.points(0, 90, 40, [180, 90], false)).toEqual([])
  })

  it('renders the button at its own size and every item as a named menu item', () => {
    liveWindow()
    const out = html(pack.AnimatedRadialMenu, { items: [{ label: 'Home' }, { label: 'Search' }], direction: 'up-left', size: 60 })
    expect(out).toContain('width:60px;height:60px')
    expect(out).toContain('aria-label="Home"')
    expect(out).toContain('title="Search"')
    expect(out).toContain('role="menuitem"')
    expect(out).toContain('translate(0px,0px) scale(.3)')
  })

  it('lays the items out where they will be, instantly, when nothing may move and it is open', () => {
    liveWindow({ __mockyAnimations: false })
    const out = html(pack.AnimatedRadialMenu, { items: [{ label: 'a' }, { label: 'b' }], direction: 'up-left', defaultOpen: true })
    expect(out).toContain('translate(-96px,0px)')
    expect(out).not.toContain('transition')
  })

  it('falls back to "up" on a direction it does not know, and accepts a custom arc', () => {
    liveWindow()
    expect(() => html(pack.AnimatedRadialMenu, { items: [{ label: 'a' }], direction: 'sideways' })).not.toThrow()
    expect(html(pack.AnimatedRadialMenu, { items: [{ label: 'a' }, { label: 'b' }], arc: [0, 90], defaultOpen: true })).toContain('translate(96px,0px)')
  })
})

describe('confetti', () => {
  it('spawns the count it was asked for, capped, in the colours it was given', () => {
    const parts = pack.spawn({ width: 1000, height: 800, count: 50, colors: ['#111', '#222'] }, seeded())
    expect(parts).toHaveLength(50)
    expect(new Set(parts.map((p) => p.color))).toEqual(new Set(['#111', '#222']))
    expect(pack.spawn({ width: 1000, height: 800, count: 99999 }, seeded())).toHaveLength(400)
  })

  it('starts a burst at its origin and sends most of it up', () => {
    const parts = pack.spawn({ width: 1000, height: 800, origin: { x: 300, y: 500 }, style: 'burst' }, seeded())
    expect(parts.every((p) => p.x === 300 && p.y === 500)).toBe(true)
    expect(parts.filter((p) => p.vy < 0).length).toBeGreaterThan(parts.length * 0.9)
  })

  it('fires two cannons from the bottom corners, inwards, and rain from above', () => {
    const c = pack.spawn({ width: 1000, height: 800, style: 'cannons', count: 40 }, seeded())
    expect(c.filter((p) => p.x === 0).every((p) => p.vx > 0 && p.y === 800)).toBe(true)
    expect(c.filter((p) => p.x === 1000).every((p) => p.vx < 0)).toBe(true)
    const r = pack.spawn({ width: 1000, height: 800, style: 'rain' }, seeded())
    expect(r.every((p) => p.y < 0 && p.delay >= 0)).toBe(true)
  })

  it('falls back to a burst on a style it does not know, and to the default mix on empty colours', () => {
    expect(pack.spawn({ width: 100, height: 100, style: 'fireworks', colors: [] }, seeded()).length).toBeGreaterThan(0)
  })

  it('moves a piece under gravity and drag, and holds a delayed one still', () => {
    const [p] = pack.spawn({ width: 1000, height: 800, origin: { x: 500, y: 400 }, count: 1 }, seeded())
    const y0 = p.y
    for (let i = 0; i < 120; i++) pack.step(p, 1 / 60)
    expect(p.age).toBeCloseTo(2, 5)
    expect(Math.abs(p.vy)).toBeLessThan(260) // terminal speed, not free fall
    expect(p.y).not.toBe(y0)
    const [q] = pack.spawn({ width: 1000, height: 800, style: 'rain', count: 1 }, seeded())
    q.delay = 1
    const qy = q.y
    pack.step(q, 0.5)
    expect(q.y).toBe(qy)
    expect(q.delay).toBeCloseTo(0.5, 5)
  })

  it('reads an origin from a point, an event, or the middle of the viewport', () => {
    expect(pack.origin({ x: 10, y: 20 }, 800, 600)).toEqual({ x: 10, y: 20 })
    expect(pack.origin({ clientX: 5, clientY: 6 }, 800, 600)).toEqual({ x: 5, y: 6 })
    expect(pack.origin('top', 800, 600).x).toBe(400)
    expect(pack.origin(undefined, 800, 600)).toEqual({ x: 400, y: 330 })
  })

  it('draws nothing at all in a still, with no window, and returns null', () => {
    expect(pack.animatedConfetti({ origin: 'center' })).toBeNull()
    liveWindow({ __mockyAnimations: false })
    expect(pack.animatedConfetti({})).toBeNull()
    liveWindow({ __mockyStill: true })
    expect(pack.animatedConfetti({})).toBeNull()
  })

  it('renders its children untouched, or nothing', () => {
    liveWindow()
    expect(html(pack.AnimatedConfetti, { trigger: 0 })).toBe('')
    expect(html(pack.AnimatedConfetti, { on: 'click' }, React.createElement('button', null, 'Go'))).toBe('<span style="display:contents"><button>Go</button></span>')
  })
})

describe('AnimatedLoader', () => {
  it('draws each variant as a complete glyph at rest, never an empty box', () => {
    for (const v of LOADER_VARIANTS) {
      const out = html(pack.AnimatedLoader, { variant: v })
      expect(out, v).toContain(`data-v="${v}"`)
      expect(out, v).not.toContain('data-run')
      expect(out, v).toContain('role="status"')
      expect(out, v).toContain('<span class="mockyuf-sr">Loading</span>')
      expect(out.length, v).toBeGreaterThan(140)
    }
  })

  it('runs them when it may, and says it is busy', () => {
    liveWindow()
    for (const v of LOADER_VARIANTS) expect(html(pack.AnimatedLoader, { variant: v }), v).toContain('data-run="true"')
    expect(html(pack.AnimatedLoader, {})).not.toContain('aria-busy="true"')
  })

  it('falls back to the spinner on a name it does not know', () => {
    expect(html(pack.AnimatedLoader, { variant: 'orbit' })).toContain('data-v="spinner"')
  })

  it('draws three dots, three rings, two layers of text, a track and its segment', () => {
    expect(html(pack.AnimatedLoader, { variant: 'dots' }).match(/mockyuf-dot/g)?.length).toBe(3)
    expect(html(pack.AnimatedLoader, { variant: 'jump' }).match(/mockyuf-dot/g)?.length).toBe(3)
    expect(html(pack.AnimatedLoader, { variant: 'ripple' }).match(/mockyuf-rp/g)?.length).toBe(3)
    const ft = html(pack.AnimatedLoader, { variant: 'fill-text', text: 'Chargement' })
    expect(ft.match(/>Chargement</g)?.length).toBe(2)
    const bar = html(pack.AnimatedLoader, { variant: 'bar' })
    expect(bar).toContain('mockyuf-bar-t')
    expect(bar).toContain('mockyuf-bar-f')
  })

  it('becomes a determinate progress bar when it is told how far', () => {
    const out = html(pack.AnimatedLoader, { variant: 'bar', progress: 62.4 })
    expect(out).toContain('role="progressbar"')
    expect(out).toContain('aria-valuenow="62"')
    expect(out).toContain('width:62.4%')
    expect(out).toContain('data-det=""')
    expect(html(pack.AnimatedLoader, { variant: 'bar', progress: 400 })).toContain('width:100%')
  })

  it('draws its own path, and traces the default one by its normalised length', () => {
    const out = html(pack.AnimatedLoader, { variant: 'path', d: 'M0 0L10 10', viewBox: '0 0 10 10' })
    expect(out).toContain('d="M0 0L10 10"')
    expect(out).toContain('viewBox="0 0 10 10"')
    expect(out.match(/pathLength="100"/g)?.length).toBe(2)
  })

  it('sizes itself by a variable and lets the page restyle it', () => {
    const out = html(pack.AnimatedLoader, { size: 64, className: 'text-indigo-500', label: false })
    expect(out).toContain('--mockyuf-sz:64px')
    expect(out).toContain('class="mockyuf-l text-indigo-500"')
    expect(out).not.toContain('aria-label')
  })
})

describe('first frames never throw, whatever the page hands over', () => {
  const all: [string, C, Record<string, unknown>][] = [
    ['AnimatedStatusButton', pack.AnimatedStatusButton, {}],
    ['AnimatedHoldButton', pack.AnimatedHoldButton, {}],
    ['AnimatedRollingLabel', pack.AnimatedRollingLabel, {}],
    ['AnimatedCartButton', pack.AnimatedCartButton, {}],
    ['AnimatedFab', pack.AnimatedFab, { items: 'nope' }],
    ['AnimatedRadialMenu', pack.AnimatedRadialMenu, { items: null, arc: ['x', 1] }],
    ['AnimatedConfetti', pack.AnimatedConfetti, {}],
    ['AnimatedLoader', pack.AnimatedLoader, { size: 'huge', progress: 'x' }],
  ]
  for (const live of [false, true]) {
    for (const [name, Comp, props] of all) {
      it(`${name}${live ? ' with a live window' : ' with none'}`, () => {
        if (live) liveWindow()
        expect(() => html(Comp, props)).not.toThrow()
      })
    }
  }
})

/** The review's findings, each held by the thing that caused it. */
describe('what a real page showed', () => {
  const rule = (needle: string) => pack.css.split('}').filter((r) => r.includes(needle)).map((r) => r + '}')

  it('draws a menu OVER the page with opaque defaults, never a translucent grey', () => {
    for (const cls of ['.mockyuf-fl', '.mockyuf-fo', '.mockyuf-fb', '.mockyuf-ri']) {
      const bgs = rule(cls).filter((r) => /background:/.test(r))
      expect(bgs.length, cls).toBeGreaterThan(0)
      for (const r of bgs) expect(r, cls).not.toMatch(/rgba\(127/)
    }
    expect(rule('.mockyuf-fl').join('')).toMatch(/background:#fff/)
    expect(rule('.mockyuf-fb').join('')).toMatch(/background:#18181b/)
  })

  it('gives a closed menu a z-index too, unless the page set one', () => {
    const z = rule('z-index:30').join('')
    expect(z).toContain('.mockyuf-fab')
    expect(z).toContain('.mockyuf-rad')
    expect(z).toContain('[class*=" z-"]')
    expect(pack.css).not.toContain('[data-open]{z-index:30}')
  })

  it('centres the round items on the main button', () => {
    expect(pack.css).toContain('.mockyuf-fab-list{position:absolute;right:calc(50% - 1.375rem)')
    expect(pack.css).toContain('left:calc(50% - 1.375rem)')
  })

  it('lets a tap through the box of a CLOSED menu', () => {
    // The list keeps its layout size while closed; with pointer events it was a
    // dead 185x153 box over a phone card's buttons, under a corner FAB.
    expect(rule('.mockyuf-fab-list{').join('')).toMatch(/\.mockyuf-fab-list\{[^}]*pointer-events:none/)
    expect(pack.css).toContain('.mockyuf-fab[data-open] .mockyuf-fi{visibility:visible;opacity:1;pointer-events:auto}')
    expect(rule('.mockyuf-ri{').join('')).toMatch(/pointer-events:none/)
  })

  it('keeps a squeezed button as wide as its longest word, and wraps its label instead of cutting it', () => {
    // overflow:hidden made the pill a scroll container, whose flex minimum is 0:
    // in a phone's row it shrank under its nowrap label and cut it at both ends.
    const btn = rule('.mockyuf-btn{').join('')
    expect(btn).toMatch(/overflow:hidden;overflow:clip/)
    // Only the label shown wraps, and never while the width is moving.
    expect(pack.css).toContain('.mockyuf-btn:not([data-sizing]) .mockyuf-bs[data-pos=on]{white-space:normal}')
    expect(rule('.mockyuf-bs{').join('')).toContain('text-align:center')
    // The hidden ones take no width and stay on one line: wrapping inside the
    // shown label's width, a hidden "Copy failed" made a "Copied" pill two lines tall.
    expect(rule('.mockyuf-bs{').join('')).toContain('white-space:nowrap')
    expect(pack.css).toContain('.mockyuf-bs:not([data-pos=on]){width:0}')
    // The width the pill animates to is read on ONE line, or a longer next
    // label would come out wrapped inside the old width.
    const at = UiFeedbackSource.indexOf("n.style.whiteSpace = 'nowrap'")
    expect(at).toBeGreaterThan(-1)
    expect(UiFeedbackSource.indexOf('var natural = n.offsetWidth', at)).toBeGreaterThan(at)
    expect(UiFeedbackSource).toContain('n.style.whiteSpace = ws')
    // Both pills are fitted the same way: the hold was as wide as its widest label.
    expect((UiFeedbackSource.match(/mockyUfUseFit\(btnRef, nodes\.current/g) || []).length).toBe(2)
  })

  it('gives every letter room for descenders and ascenders, and hides the copy past them', () => {
    expect(pack.css).toMatch(/\.mockyuf-rl\{[^}]*padding:\.15em \.05em;margin:-\.15em -\.05em/)
    // the clip box is H + .3em; the copy waits .2em past it, so it travels H + .35em to take the original's place
    expect(pack.css).toContain('top:calc(100% + .2em)')
    expect(pack.css).toContain('.mockyuf-roll[data-on] .mockyuf-r1{transform:translateY(calc(-100% - .35em))}')
    expect(pack.css).toContain('.mockyuf-roll[data-on] .mockyuf-r2{transform:translateY(calc(-100% - .35em))}')
  })

  it('keeps an underline under the rolling part of a link', () => {
    for (const c of ['roll', 'rv', 'rw', 'rl', 'r1', 'r2']) expect(rule('.mockyuf-' + c + ',').join('') + pack.css).toContain('.mockyuf-' + c)
    expect(pack.css).toMatch(/\.mockyuf-roll,\.mockyuf-rv,\.mockyuf-rw,\.mockyuf-rl,\.mockyuf-r1,\.mockyuf-r2\{text-decoration:inherit\}/)
  })

  it('turns a default off for a responsive utility as well, with one :not() so the weight stays a class', () => {
    const g = pack.not(['px-'])
    expect(g.match(/:not\(/g)?.length).toBe(1)
    for (const v of ['', 'sm:', 'md:', 'lg:', 'xl:', '2xl:']) expect(g).toContain(`[class*=" ${v}px-"]`)
    expect(pack.css).toContain('[class*=" sm:px-"]')
    // a family is not a weight
    expect(pack.css).not.toContain('[class*=" font-"]')
    expect(pack.css).toContain('[class*=" font-bold"]')
  })

  it('leaves the page its own transition: nothing inline, and a default only without one', () => {
    liveWindow()
    expect(html(pack.AnimatedStatusButton, {}, 'Go')).not.toContain('transition')
    expect(html(pack.AnimatedHoldButton, {}, 'Hold')).not.toContain('transition')
    expect(pack.css).toMatch(/\.mockyuf-btn\[data-run\]:not\([^)]*\[class\*=" transition"\][^)]*\)\{transition:/)
  })

  it('flies a dot in a colour you can see', () => {
    expect(pack.solidBg('rgba(127, 127, 127, 0.15)', 'rgb(24, 24, 27)')).toBe('rgb(24, 24, 27)')
    expect(pack.solidBg('rgba(0, 0, 0, 0)', 'rgb(1, 2, 3)')).toBe('rgb(1, 2, 3)')
    expect(pack.solidBg('transparent', 'red')).toBe('red')
    expect(pack.solidBg('rgb(79, 70, 229)', 'white')).toBe('rgb(79, 70, 229)')
    expect(pack.solidBg('rgba(79, 70, 229, 0.9)', 'white')).toBe('rgba(79, 70, 229, 0.9)')
  })

  it('bursts when it MOUNTS truthy, on a change, and never twice for the same value', () => {
    expect(pack.triggered(pack.unset, true)).toBe(true)
    expect(pack.triggered(pack.unset, 1)).toBe(true)
    expect(pack.triggered(pack.unset, false)).toBe(false)
    expect(pack.triggered(pack.unset, 0)).toBe(false)
    expect(pack.triggered(true, true)).toBe(false)
    expect(pack.triggered(false, true)).toBe(true)
    expect(pack.triggered(1, 2)).toBe(true)
    expect(pack.triggered(true, false)).toBe(false)
    expect(card('AnimatedConfetti')).toContain('mounts truthy')
  })

  it('fills in exactly its duration and drains three times as fast', () => {
    expect(pack.holdNext(0, true, 600, 1200)).toBeCloseTo(0.5, 6)
    expect(pack.holdNext(0.9, true, 600, 1200)).toBe(1)
    expect(pack.holdNext(0.5, false, 180, 1200)).toBeCloseTo(0, 6) // the whole fill drains in 1200 * .3 = 360 ms: 180 ms is half of the way
    expect(pack.holdNext(0.2, false, 5000, 1200)).toBe(0)
    let p = 0
    for (let i = 0; i < 76; i++) p = pack.holdNext(p, true, 16, 1200)
    expect(p).toBe(1)
    p = 0
    for (let i = 0; i < 70; i++) p = pack.holdNext(p, true, 16, 1200)
    expect(p).toBeLessThan(1) // let go just before the end: nothing was confirmed
  })

  it('walks a menu with the arrows, wrapping, and from nowhere to an end', () => {
    expect(pack.nextItem(0, 1, 3, 'ArrowDown')).toBe(1)
    expect(pack.nextItem(2, 1, 3, 'ArrowDown')).toBe(0)
    expect(pack.nextItem(0, -1, 3, 'ArrowUp')).toBe(2)
    expect(pack.nextItem(-1, 1, 3, 'ArrowDown')).toBe(0)
    expect(pack.nextItem(-1, -1, 3, 'ArrowUp')).toBe(2)
    expect(pack.nextItem(1, 0, 4, 'Home')).toBe(0)
    expect(pack.nextItem(1, 0, 4, 'End')).toBe(3)
  })

  it('drives the states from a promise: loading at once, then success or error', async () => {
    const seen: string[] = []
    pack.drive(Promise.resolve(), () => seen.push('loading'), (s) => seen.push(s))
    expect(seen).toEqual(['loading'])
    await Promise.resolve()
    await Promise.resolve()
    expect(seen).toEqual(['loading', 'success'])
    const bad: string[] = []
    pack.drive(Promise.reject(new Error('no')), () => bad.push('loading'), (s) => bad.push(s))
    await new Promise((r) => setTimeout(r, 0))
    expect(bad).toEqual(['loading', 'error'])
  })

  it('renders an icon written as the component, not only as an element', () => {
    const Edit = (p: Record<string, unknown>) => React.createElement('svg', { 'data-icon': 'edit', ...p })
    liveWindow()
    const fab = html(pack.AnimatedFab, { items: [{ label: 'Edit', icon: Edit }, { label: 'Same', icon: React.createElement(Edit) }] })
    expect(fab.match(/data-icon="edit"/g)?.length).toBe(2)
    const rad = html(pack.AnimatedRadialMenu, { items: [{ label: 'Edit', icon: Edit }] })
    expect(rad).toContain('data-icon="edit"')
    expect(html(pack.AnimatedFab, { icon: Edit, items: [] })).toContain('data-icon="edit"')
    expect(html(pack.AnimatedStatusButton, { icon: Edit }, 'Go')).toContain('data-icon="edit"')
    expect(pack.node(undefined)).toBe(null)
    expect(pack.node('★')).toBe('★')
  })

  it('finds a target written as a bare id', () => {
    const cart = { nodeType: 1 }
    g.document = {
      querySelector: (s: string) => { if (s === 'cart') throw new Error('bad selector'); return s === '#cart' ? cart : null },
      getElementById: (id: string) => (id === 'cart' ? cart : null),
    }
    expect(pack.el('#cart')).toBe(cart)
    expect(pack.el('cart')).toBe(cart)
    expect(pack.el('#nope')).toBe(null)
    expect(card('AnimatedCartButton')).toContain('"cart"')
  })

  it('tells assistive technology that the hold button must be held, in its own words', () => {
    const out = html(pack.AnimatedHoldButton, { hint: 'Maintenez pour confirmer.' }, 'Supprimer')
    const id = /aria-describedby="([^"]+)"/.exec(out)?.[1]
    expect(id).toBeTruthy()
    expect(out).toContain(`id="${id}"`)
    expect(out).toContain('Maintenez pour confirmer.')
    expect(html(pack.AnimatedHoldButton, {}, 'Hold')).toContain('Press and hold to confirm.')
  })

  it('draws every loader at rest: no rule outside the running state hides it', () => {
    const resting = pack.css.split('}').map((r) => r + '}').filter((r) => /\.mockyuf-(sp|dot|bar|rp|ln|ft|pt)/.test(r) && !/@keyframes|\[data-run\]|data-det/.test(r) && !/\.mockyuf-l\[data-run\]/.test(r))
    expect(resting.length).toBeGreaterThan(8)
    for (const r of resting) {
      expect(r).not.toMatch(/visibility:hidden|display:none/)
      expect(r.replace(/\.mockyuf-bar-t\{[^}]*\}/, '')).not.toMatch(/opacity:0[;}]/)
    }
    // the word that fills with colour shows its whole fill at rest
    expect(pack.css).toContain('.mockyuf-ft1{position:absolute;left:0;top:0;clip-path:inset(0 0 0 0)}')
  })

  it('documents the path loader\'s strokeWidth', () => {
    expect(card('AnimatedLoader')).toContain('strokeWidth')
    expect(html(pack.AnimatedLoader, { variant: 'path', strokeWidth: 7 })).toContain('stroke-width="7"')
  })

  it('does not select on a bare "animated button" or "spinner"', () => {
    expect(selectCapabilities('des boutons animés au survol')).not.toContain('ui-feedback')
    expect(selectCapabilities('an animated button with a hover effect')).not.toContain('ui-feedback')
    expect(selectCapabilities('a spinner')).not.toContain('ui-feedback')
    expect(selectCapabilities('a loading spinner on submit')).toContain('ui-feedback')
  })
})

describe('review round 3', () => {
  it('does not export a name a model writes for its own button', () => {
    expect(UI_FEEDBACK_EXPORTS).not.toContain('AnimatedButton')
    expect(UiFeedbackSource).not.toMatch(/var AnimatedButton/)
  })

  it('positions the FAB button so a capture keeps its icon', () => {
    expect(pack.css).toContain('.mockyuf-fb{position:relative}')
  })

  it('keeps the flight inside the viewport: the apex of the curve never rises above the limit', () => {
    const cases: [number, number, number][] = [[600, 30, 300], [420, 40, 10], [500, 500, 500], [90, 20, 400], [30, 600, 100]]
    for (const [y0, y1, dx] of cases) {
      const limit = 28
      const cy = pack.arcApex(y0, y1, dx, limit)
      let min = Infinity
      for (let i = 0; i <= 200; i++) {
        const t = i / 200
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1
        min = Math.min(min, y)
      }
      expect(min, `${y0}->${y1}`).toBeGreaterThanOrEqual(Math.min(limit, y0, y1) - 0.5)
    }
    // a roomy layout keeps the wanted lift
    expect(pack.arcApex(800, 700, 100, 28)).toBeLessThan(700 - 60)
  })

  it('bumps with the scale property, so a centred target keeps its own transform', () => {
    expect(UiFeedbackSource).toContain("{ scale: '1.32', offset: 0.35 }")
  })

  it('reads loading={bool} as the state, and does not leak it to the DOM', () => {
    const on = html(pack.AnimatedStatusButton, { loading: true }, 'Save')
    expect(on).toContain('data-state="loading"')
    expect(on).not.toMatch(/ loading=/)
    expect(html(pack.AnimatedStatusButton, { loading: false }, 'Save')).toContain('data-state="idle"')
    expect(html(pack.AnimatedStatusButton, { success: true }, 'Save')).toContain('data-state="success"')
  })

  it('treats a bare copy as "copy my label"', () => {
    liveWindow()
    expect(html(pack.AnimatedStatusButton, { copy: true }, 'SAVE20')).toContain('Copied')
  })

  it('sizes the loader from the own classes of the page, and the prop wins', () => {
    expect(pack.classSize('h-4 w-4', 'spinner')).toBe(16)
    expect(pack.classSize('size-8', 'dots')).toBe(32)
    expect(pack.classSize('w-[28px]', 'ripple')).toBe(28)
    expect(pack.classSize('w-48', 'bar')).toBe(48)
    expect(pack.classSize('w-full md:h-4 text-sm', 'spinner')).toBe(0)
    expect(html(pack.AnimatedLoader, { className: 'h-4 w-4' })).toContain('--mockyuf-sz:16px')
    expect(html(pack.AnimatedLoader, { className: 'h-4 w-4', size: 30 })).toContain('--mockyuf-sz:30px')
    expect(html(pack.AnimatedLoader, {})).toContain('--mockyuf-sz:40px')
  })

  it('lets a Tailwind size class beat the default, and an absolute one keep its place', () => {
    expect(pack.css).toContain(pack.not(['w-', 'size-']) + ',.mockyuf-l[data-v=ripple]')
    const pos = pack.css.split('}').find((r) => r.startsWith('.mockyuf-l:not(') && r.includes('position:relative'))
    expect(pos).toContain('[class*=" absolute"]')
  })

  it('passes id, data-* and aria-* props through the loader', () => {
    const out = html(pack.AnimatedLoader, { id: 'l1', 'data-x': 'y', title: 't' })
    expect(out).toContain('id="l1"')
    expect(out).toContain('data-x="y"')
    expect(out).toContain('title="t"')
  })

  it('announces the loader from its text, and a determinate bar by its value', () => {
    expect(html(pack.AnimatedLoader, { label: 'Saving' })).toContain('>Saving</span>')
    const bar = html(pack.AnimatedLoader, { variant: 'bar', progress: 40 })
    expect(bar).toContain('role="progressbar"')
    expect(bar).toContain('aria-valuenow="40"')
  })

  it('links the toggle to its menu, and only the first item is in the tab order when open', () => {
    const items = [{ label: 'A' }, { label: 'B' }, { label: 'C' }]
    for (const Comp of [pack.AnimatedFab, pack.AnimatedRadialMenu]) {
      const out = html(Comp, { items, defaultOpen: true })
      const id = /aria-controls="([^"]+)"/.exec(out)?.[1]
      expect(id).toBeTruthy()
      expect(out).toContain(`id="${id}"`)
      expect((out.match(/tabindex="0"/g) || []).length).toBe(1)
    }
  })

  it('is selected by briefs that name the interaction', () => {
    for (const brief of [
      'Bouton maintenir pour supprimer le compte',
      'a submit button that shows a spinner then a checkmark',
      "un bouton qui affiche un spinner pendant l'envoi puis une coche",
      "quand on ajoute au panier, le produit vole jusqu'au panier",
      'menu flottant avec des actions',
      'un bouton « Copier » à côté du code promo',
    ]) expect(selectCapabilities(brief), brief).toContain('ui-feedback')
    expect(selectCapabilities('Ajoute un bouton flottant WhatsApp en bas à droite')).not.toContain('ui-feedback')
  })
})
