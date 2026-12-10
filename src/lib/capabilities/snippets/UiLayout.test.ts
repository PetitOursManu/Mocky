import { afterEach, describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as Babel from '@babel/standalone'
import {
  UiLayoutSource,
  UI_LAYOUT_EXPORTS,
  UI_LAYOUT_COMPONENTS,
  UL_TAB_INDICATORS,
  UL_TAB_PANELS,
  UL_REORDER_LAYOUTS,
  UL_EXPAND_LAYOUTS,
} from './UiLayout'
import { pack } from '../packs/ui-layout'
import { CAPABILITY_MAP } from '../registry'
import { capabilitiesUsedBy, selectCapabilities } from '../select'

/**
 * The shared-layout pack rendered by the real React, from the very string the
 * preview prepends. A server render has no layout, no effects and no WAAPI, so
 * what it prints is the first frame a capture keeps: every component must be
 * complete and readable there, with nothing waiting at opacity 0 for a motion
 * that a still never plays.
 */

type FC = React.FC<Record<string, unknown>>
interface Rect { left: number; top: number; width: number; height: number }
interface FakeAnim {
  frames: Record<string, unknown>[]; opts: Record<string, unknown>; playState: string; pending: boolean
  currentTime: number; playbackRate: number; cancelled?: boolean; finished: Promise<void>
  cancel: () => void; finish: () => void; reverse: () => void; updatePlaybackRate: (r: number) => void
}
const pure = new Function('React', `${UiLayoutSource}
return {
  AnimatedTabs, AnimatedExpand, AnimatedDialog, AnimatedFolder, AnimatedReorder, AnimatedLayoutGrid,
  indicators: mockyUlIndicators, panels: mockyUlPanels, layouts: mockyUlLayouts, sheets: mockyUlSheets,
  spring: mockyUlSpring, close: mockyUlEaseClose, frames: mockyUlFrames, move: mockyUlMove, target: mockyUlTarget,
  shifts: mockyUlShifts, cols: mockyUlCols, keyed: mockyUlKeyed, rgb: mockyUlRgb, hasInk: mockyUlHasInk, hasBg: mockyUlHasBg,
  lerpRect: mockyUlLerpRect, say: mockyUlSay, may: mockyUlMay,
  setter: mockyUlSetter, inkFor: mockyUlInkFor, contrast: mockyUlContrast, revealX: mockyUlRevealX, hide: mockyUlHide,
  guessInk: mockyUlGuessInk, lock: mockyUlLock, edgeScroll: mockyUlEdgeScroll, scrolled: mockyUlScrolled, same: mockyUlSame, scrollEnds: mockyUlScrollEnds,
  morph: mockyUlMorph, runWait: mockyUlRunWait, aim: mockyUlAim, keepsPress: mockyUlKeepsPress, styled: mockyUlStyled
}`)(React) as {
  morph: (s: Record<string, unknown>, spec: Record<string, unknown>, dir: string) => { anims: FakeAnim[]; cleanup: () => void; P: Rect }
  runWait: (s: Record<string, unknown>, run: Record<string, unknown>) => void
  aim: (s: Record<string, unknown>) => void
  keepsPress: (el: unknown, t: unknown) => boolean
  styled: (node: unknown) => boolean
  AnimatedTabs: FC; AnimatedExpand: FC; AnimatedDialog: FC; AnimatedFolder: FC; AnimatedReorder: FC; AnimatedLayoutGrid: FC
  indicators: string[]; panels: string[]; layouts: string[]; sheets: string[]
  spring: (bounce?: number) => (t: number) => number
  close: (t: number) => number
  frames: (n: number, f: (t: number) => number, make: (e: number, t: number) => Record<string, unknown>) => Record<string, unknown>[]
  move: <T>(a: T[], from: number, to: number) => T[]
  target: (layout: string, slots: Rect[], from: number, cx: number, cy: number) => number
  shifts: (layout: string, slots: Rect[], from: number, to: number) => [number, number][]
  cols: (rects: { top: number }[]) => number
  keyed: (items: unknown[], by?: unknown, memo?: Record<string, unknown>) => { key: string; item: unknown }[]
  rgb: (c: string) => number[] | null
  hasInk: (cls?: string) => boolean
  hasBg: (cls?: string) => boolean
  lerpRect: (a: Rect, b: Rect, e: number) => Rect
  say: (tpl: string, o: Record<string, unknown>) => string
  may: () => boolean
  setter: (undo: (() => void)[]) => (el: { style: Record<string, string> } | null, k: string, v: string) => void
  inkFor: (fill: string, label: string, strict?: boolean) => string | null
  contrast: (a: number[], b: number[]) => number
  revealX: (l: number, r: number, x: number, w: number, pad: number) => number
  hide: (on: boolean) => Record<string, string> | null
  guessInk: (cls?: string, strict?: boolean) => string | null
  lock: (on: boolean) => void
  edgeScroll: (chain: unknown[], axisY: boolean, at: number, ends: number[]) => { el: unknown; v: number } | null
  scrolled: (chain: { scrollLeft: number; scrollTop: number }[]) => [number, number]
  same: (a: number[], b: number[]) => boolean
  scrollEnds: (chain: unknown[], axisY: boolean) => number[]
}

const g = globalThis as Record<string, unknown>
const html = (C: FC, props: Record<string, unknown>, children?: React.ReactNode) =>
  renderToStaticMarkup(children === undefined ? React.createElement(C, props) : React.createElement(C, props, children))
function liveWindow(extra: Record<string, unknown> = {}) {
  g.window = { matchMedia: () => ({ matches: false }), innerWidth: 1280, ...extra }
  g.document = { hidden: false, documentElement: { animate: () => ({}), lang: 'en' } }
}
afterEach(() => {
  delete g.window
  delete g.document
})

/* The three ways a screen holds still, plus "nothing at all" (a server render). */
const MODES: [string, () => void][] = [
  ['server render', () => {}],
  ['animations on', () => liveWindow()],
  ['Sans animation', () => liveWindow({ __mockyAnimations: false })],
  ['capture still', () => liveWindow({ __mockyStill: true })],
]

const TABS = [
  { id: 'a', label: 'Overview', content: React.createElement('p', null, 'Panel A body') },
  { id: 'b', label: 'Activity', content: React.createElement('p', null, 'Panel B body') },
  { id: 'c', label: 'Settings', content: React.createElement('p', null, 'Panel C body'), disabled: true },
]

describe('the first frame of every component', () => {
  for (const [mode, set] of MODES) {
    describe(mode, () => {
      it('AnimatedTabs: every tab, the chosen panel shown, the others hidden, the indicator already in place', () => {
        set()
        const out = html(pure.AnimatedTabs, { tabs: TABS, defaultValue: 'b', label: 'Sections' })
        for (const t of ['Overview', 'Activity', 'Settings', 'Panel A body', 'Panel B body']) expect(out).toContain(t)
        expect(out).toContain('role="tablist"')
        expect(out).toContain('aria-label="Sections"')
        expect((out.match(/role="tab"/g) || []).length).toBe(3)
        expect(out).toMatch(/aria-selected="true"[^>]*>(?:(?!<\/button>).)*data-ul-ind="pill"(?:(?!<\/button>).)*Activity/)
        expect((out.match(/data-ul-ind=/g) || []).length).toBe(1)
        expect(out).toMatch(/role="tabpanel"[^>]*hidden=""[^>]*><p>Panel A body/)
        expect(out).not.toMatch(/role="tabpanel"[^>]*hidden=""[^>]*><p>Panel B body/)
        expect(out).toMatch(/disabled=""[^>]*>.*Settings/)
        expect(out).not.toMatch(/opacity:0[;"]/)
      })

      it('AnimatedTabs with no content is a segmented control: no panels at all', () => {
        set()
        const out = html(pure.AnimatedTabs, { tabs: [{ label: 'Week' }, { label: 'Month' }], indicator: 'underline' })
        expect(out).not.toContain('tabpanel')
        expect(out).toContain('data-ul-ind="underline"')
        expect(out).toContain('Week')
      })

      it('AnimatedExpand: the card, its picture and its words, and no dialog until it is opened', () => {
        set()
        const out = html(pure.AnimatedExpand, { image: 'https://x.test/p.jpg', eyebrow: 'Travel', title: 'Five apps', summary: 'Plan and go' }, 'The long body')
        for (const t of ['Travel', 'Five apps', 'Plan and go', 'https://x.test/p.jpg', 'aria-haspopup="dialog"', 'aria-expanded="false"']) expect(out).toContain(t)
        expect(out).not.toContain('The long body')
        expect(out).not.toContain('role="dialog"')
        expect(out).not.toContain('visibility:hidden')
        expect(out).not.toMatch(/opacity:0[;"]/)
      })

      it('AnimatedExpand held open: the open view, complete, labelled by its title', () => {
        set()
        const out = html(pure.AnimatedExpand, { title: 'Five apps', open: true }, 'The long body')
        expect(out).toContain('role="dialog"')
        expect(out).toContain('The long body')
        expect(out).toMatch(/aria-labelledby="(ul[\w-]+)"[\s\S]*id="\1"[^>]*>Five apps/)
        expect(out).toContain('aria-label="Close"')
        expect(out).not.toMatch(/opacity:0[;"]/)
      })

      it('AnimatedDialog: its trigger closed, its whole dialog open', () => {
        set()
        expect(html(pure.AnimatedDialog, { trigger: 'Book a demo', title: 'Book' }, 'Form')).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*>Book a demo<\/button>/)
        const open = html(pure.AnimatedDialog, { trigger: 'Book a demo', title: 'Book', description: 'Pick a time', open: true }, 'Form body')
        for (const t of ['role="dialog"', 'Book', 'Pick a time', 'Form body', 'aria-modal="true"']) expect(open).toContain(t)
      })

      it('AnimatedFolder: a tile with its first icons, named for a screen reader, and its label', () => {
        set()
        const items = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].map((l) => ({ label: 'App ' + l, icon: l }))
        const out = html(pure.AnimatedFolder, { name: 'Tools', items })
        expect(out).toContain('aria-label="Tools, folder, 9 items"')
        expect(out).toContain('>Tools</span>')
        // Three large, four small: seven icons drawn, the eighth and ninth wait in the panel.
        for (const l of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) expect(out).toContain('>' + l + '</span>')
        expect(out).not.toContain('>H</span>')
        expect(out).not.toContain('role="dialog"')
        const open = html(pure.AnimatedFolder, { name: 'Tools', items, open: true })
        for (const l of ['App A', 'App H', 'App I']) expect(open).toContain(l)
      })

      it('AnimatedReorder: a list with every item, the keyboard instructions and a live region', () => {
        set()
        const out = html(pure.AnimatedReorder, { items: [{ id: 1, title: 'One' }, { id: 2, title: 'Two' }], label: 'Tasks', children: (t: { title: string }) => React.createElement('b', null, t.title) })
        expect(out).toContain('role="list"')
        expect(out).toContain('aria-label="Tasks"')
        expect((out.match(/role="listitem"/g) || []).length).toBe(2)
        expect(out).toContain('<b>One</b>')
        expect(out).toContain('Press Space to pick up an item')
        expect(out).toContain('aria-live="assertive"')
        expect(out).toContain('data-ul-reorder="list"')
        expect(out).toContain('data-ul-plain=""')
        expect(out).toMatch(/tabindex="0"/)
        // Strings render themselves without a function child.
        expect(html(pure.AnimatedReorder, { items: ['Tomato', 'Cucumber'], layout: 'grid' })).toMatch(/Tomato[\s\S]*Cucumber/)
      })

      it('AnimatedLayoutGrid: the mapped children, each in its own wrapper, in order', () => {
        set()
        const kids = ['x', 'y', 'z'].map((k) => React.createElement('div', { key: k }, 'Item ' + k))
        const out = html(pure.AnimatedLayoutGrid, { className: 'grid grid-cols-3', itemClassName: 'col-span-1' }, kids)
        expect(out).toMatch(/class="grid grid-cols-3"/)
        expect(out).toMatch(/Item x[\s\S]*Item y[\s\S]*Item z/)
        expect((out.match(/class="col-span-1"/g) || []).length).toBe(3)
        const fromItems = html(pure.AnimatedLayoutGrid, { items: [{ id: 'p' }, { id: 'q' }], as: 'ul', children: (it: { id: string }) => 'Card ' + it.id })
        expect(fromItems).toMatch(/<ul[\s\S]*<li[^>]*>Card p<\/li><li[^>]*>Card q<\/li><\/ul>/)
      })
    })
  }
})

describe('the closed vocabularies', () => {
  it('draws exactly the enums the card lists', () => {
    expect(pure.indicators).toEqual([...UL_TAB_INDICATORS])
    expect(pure.panels).toEqual([...UL_TAB_PANELS])
    expect(pure.layouts).toEqual([...UL_REORDER_LAYOUTS])
    expect(pure.sheets).toEqual([...UL_EXPAND_LAYOUTS])
    const card = (n: string) => UI_LAYOUT_COMPONENTS.find((c) => c.name === n)!.description
    for (const v of UL_TAB_INDICATORS) expect(card('AnimatedTabs'), v).toContain(`"${v}"`)
    for (const v of UL_TAB_PANELS) expect(card('AnimatedTabs'), v).toContain(`"${v}"`)
    for (const v of UL_REORDER_LAYOUTS) expect(card('AnimatedReorder'), v).toContain(`"${v}"`)
    for (const v of UL_EXPAND_LAYOUTS) expect(card('AnimatedExpand'), v).toContain(`"${v}"`)
  })

  it('falls back to the default on a value outside the enum, never to nothing', () => {
    const out = html(pure.AnimatedTabs, { tabs: TABS, indicator: 'glow', panel: 'zoom' })
    expect(out).toContain('data-ul-ind="pill"')
    expect(html(pure.AnimatedReorder, { items: ['a'], layout: 'spiral' })).toContain('data-ul-reorder="list"')
  })

  it('degrades a missing required prop to an empty, unbroken element', () => {
    expect(() => html(pure.AnimatedTabs, {})).not.toThrow()
    expect(() => html(pure.AnimatedFolder, {})).not.toThrow()
    expect(() => html(pure.AnimatedReorder, {})).not.toThrow()
    expect(() => html(pure.AnimatedLayoutGrid, {})).not.toThrow()
    expect(() => html(pure.AnimatedExpand, {})).not.toThrow()
  })
})

describe('the card', () => {
  it('describes exactly what the pack exports', () => {
    expect(UI_LAYOUT_COMPONENTS.map((c) => c.name).sort()).toEqual([...UI_LAYOUT_EXPORTS].sort())
    expect(CAPABILITY_MAP['ui-layout']).toBe(pack)
  })

  it('stays short enough to print into every prompt that loads it', () => {
    const size = UI_LAYOUT_COMPONENTS.reduce((n, c) => n + c.signature.length + c.description.length, 0)
    expect(size).toBeLessThan(6000)
  })

  it('needs no library: the pack runs where Motion is never loaded', () => {
    expect(pack.requires ?? []).toEqual([])
  })

  it('is loaded from the code by every public name', () => {
    for (const name of UI_LAYOUT_EXPORTS) {
      expect(capabilitiesUsedBy(`<${name} />`), name).toContain('ui-layout')
    }
    // `<Animated>` is another pack's tag; it must not pull this one in, nor the reverse.
    expect(capabilitiesUsedBy('<Animated preset="fade-up">x</Animated>')).not.toContain('ui-layout')
    expect(capabilitiesUsedBy('<AnimatedTabs tabs={t} />')).not.toContain('animate')
  })

  it('is offered on the words that ask for it, in both languages', () => {
    for (const brief of [
      'A dashboard with animated tabs',
      'une page produit avec des onglets animés',
      'An App Store card grid that opens into a detail view',
      'Une liste de tâches à réordonner par glisser-déposer',
      'A filterable gallery with a layout animation',
      'Un dossier d\'apps comme sur iOS',
      'a segmented control for the period',
    ]) expect(selectCapabilities(brief), brief).toContain('ui-layout')
  })

  it('stays out of briefs that only share a word with it', () => {
    for (const brief of [
      'A settings page with tabs for profile and billing',
      'A music player with a shuffle button',
      'Order history with a reorder button',
      'Une recette : mélanger la farine et le sucre',
      'An upload zone with drag & drop',
      'A mobile app with a tab bar at the bottom',
      'A landing page with a feature grid and a modal',
      // Matched against DESIGN.md too: a design system's own sentences.
      'A hero over an animated grid pattern background',
      'Une grille animée en fond du hero',
      'Careers: this job is a springboard for your career',
      'Every page uses a shared layout with the sidebar on the left',
      'Réordonner les sections : les témoignages avant les tarifs',
      'Changer l\'ordre des colonnes du pied de page',
      'Une vidéo qui s\'ouvre en plein écran au clic',
    ]) expect(selectCapabilities(brief), brief).not.toContain('ui-layout')
  })
})

describe('what the source is made of', () => {
  it('has only var and function at the top level', () => {
    expect(UiLayoutSource).not.toMatch(/^(const|let|class)\s/m)
  })

  it('exports every public name and prefixes every other top-level one', () => {
    const names = [...UiLayoutSource.matchAll(/^(?:var|function)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1])
    expect(names.length).toBeGreaterThan(40)
    // mockyUl is a prefix of Ultra's mockyUltra…: a helper named that way would
    // pass a plain startsWith and collide with the other pack.
    for (const n of names) expect(UI_LAYOUT_EXPORTS.includes(n as never) || (n.startsWith('mockyUl') && !n.startsWith('mockyUltra')), n).toBe(true)
    for (const e of UI_LAYOUT_EXPORTS) expect(names, e).toContain(e)
  })

  it('declares each top-level name once', () => {
    const names = [...UiLayoutSource.matchAll(/^(?:var|function)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1])
    expect(names.length).toBe(new Set(names).size)
  })

  it('carries no backtick and no template placeholder past the TypeScript layer', () => {
    expect(UiLayoutSource).not.toContain('`')
    expect(UiLayoutSource).not.toContain('${')
  })

  it('compiles with the compiler the preview runs', () => {
    expect(() => Babel.transform(UiLayoutSource, { presets: [['react', { runtime: 'classic' }]] })).not.toThrow()
  })

  it('reaches no network and no library', () => {
    expect(UiLayoutSource).not.toMatch(/fetch\(|XMLHttpRequest|import\(|window\.Motion|\burl\(\s*['"]?https?:/)
  })

  it('names nothing another pack already exports', () => {
    for (const name of UI_LAYOUT_EXPORTS) {
      const owners = Object.values(CAPABILITY_MAP).filter((c) => c.id !== 'ui-layout' && (c.snippets ?? []).some((s) => s.exports.includes(name)))
      expect(owners.map((c) => c.id), name).toEqual([])
    }
  })

  it('animates nothing but transform and opacity in its moves, and says why where it must', () => {
    // A height is animated in one place — the tab panels' wrapper, because the
    // content BELOW has to move — and the reason is written there.
    // A height is animated in two places — the tab panels' wrapper and a
    // re-flowing list's container — because the content BELOW has to move, and
    // the reason is written at both.
    const heights = [...UiLayoutSource.matchAll(/\{ height: h0 \+ 'px' \}|\{ height: mockyUlLerp\(h0, h1, e\)/g)]
    expect(heights.length).toBe(2)
    expect(UiLayoutSource.split('only layout moves it').length - 1).toBe(2)
    expect(UiLayoutSource).not.toMatch(/\{\s*(?:width|left|top):\s*[\w.]+\s*\+\s*'px'\s*\}\s*,\s*\{\s*(?:width|left|top):/)
  })

  it('asks before every motion whether it may move at all', () => {
    expect(UiLayoutSource).toContain('window.__mockyAnimations === false')
    expect(UiLayoutSource).toContain('window.__mockyStill')
    expect(UiLayoutSource).toContain('document.hidden')
    expect(UiLayoutSource).toContain('prefers-reduced-motion')
  })
})

describe('mockyUlMay', () => {
  it('refuses for each of the visitor\'s reasons, and with no WAAPI', () => {
    liveWindow()
    expect(pure.may()).toBe(true)
    liveWindow({ __mockyAnimations: false })
    expect(pure.may()).toBe(false)
    liveWindow({ __mockyStill: true })
    expect(pure.may()).toBe(false)
    liveWindow({ matchMedia: () => ({ matches: true }) })
    expect(pure.may()).toBe(false)
    liveWindow()
    ;(g.document as Record<string, unknown>).hidden = true
    expect(pure.may()).toBe(false)
    liveWindow()
    ;(g.document as Record<string, unknown>).documentElement = {}
    expect(pure.may()).toBe(false)
    delete g.window
    delete g.document
    expect(pure.may()).toBe(false)
  })
})

describe('the arithmetic', () => {
  it('a spring starts at 0, ends exactly at 1, and has settled before its last frame', () => {
    for (const b of [0, 0.1, 0.15, 0.2, 0.4]) {
      const f = pure.spring(b)
      expect(f(0)).toBe(0)
      expect(f(1)).toBe(1)
      // Within 0.5 % of rest by 90 % of the time, or the last keyframe snaps.
      expect(Math.abs(f(0.9) - 1), String(b)).toBeLessThan(0.005)
      for (let t = 0.01; t < 1; t += 0.01) expect(Number.isFinite(f(t))).toBe(true)
    }
  })

  it('a critically damped spring never overshoots; a bouncy one overshoots a little', () => {
    const f0 = pure.spring(0)
    let max0 = 0
    for (let t = 0; t <= 1; t += 0.005) max0 = Math.max(max0, f0(t))
    expect(max0).toBeLessThanOrEqual(1)
    const f = pure.spring(0.15)
    let max = 0
    for (let t = 0; t <= 1; t += 0.005) max = Math.max(max, f(t))
    expect(max).toBeGreaterThan(1)
    expect(max).toBeLessThan(1.05)
  })

  it('the close curve is symmetric and bounded', () => {
    expect(pure.close(0)).toBe(0)
    expect(pure.close(1)).toBe(1)
    expect(pure.close(0.5)).toBeCloseTo(0.5)
    for (let t = 0; t <= 1; t += 0.05) expect(pure.close(t)).toBeGreaterThanOrEqual(0)
  })

  it('samples keyframes with ordered offsets from 0 to 1', () => {
    const fr = pure.frames(8, (t) => t * t, (e) => ({ v: e }))
    expect(fr.length).toBe(9)
    expect(fr[0]).toEqual({ v: 0, offset: 0 })
    expect(fr[8]).toEqual({ v: 1, offset: 1 })
    expect(fr.map((f) => f.offset)).toEqual([...fr.map((f) => f.offset)].sort())
  })

  it('moves one item and keeps the rest in order', () => {
    expect(pure.move(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(pure.move(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c'])
    expect(pure.move(['a', 'b'], 1, 1)).toEqual(['a', 'b'])
  })

  const list: Rect[] = [
    { left: 0, top: 0, width: 300, height: 40 },
    { left: 0, top: 48, width: 300, height: 100 },
    { left: 0, top: 156, width: 300, height: 40 },
    { left: 0, top: 204, width: 300, height: 40 },
  ]

  it('a list drop lands after every centre it has passed', () => {
    expect(pure.target('list', list, 0, 150, 20)).toBe(0)
    expect(pure.target('list', list, 0, 150, 99)).toBe(1)
    expect(pure.target('list', list, 0, 150, 180)).toBe(2)
    expect(pure.target('list', list, 0, 150, 1000)).toBe(3)
    expect(pure.target('list', list, 3, 150, -50)).toBe(0)
  })

  it('a list re-stacks items of different heights, with the gap it had', () => {
    // The 40 px item at the top moves below the 100 px one: the tall one rises by
    // exactly 40 + 8, the others stay.
    const sh = pure.shifts('list', list, 0, 1)
    expect(sh[1]).toEqual([0, -48])
    expect(sh[2]).toEqual([0, 0])
    expect(sh[3]).toEqual([0, 0])
    // The tall one moved to the end: everything after it rises by its height plus a gap.
    const down = pure.shifts('list', list, 1, 3)
    expect(down[2]).toEqual([0, -108])
    expect(down[3]).toEqual([0, -108])
    expect(down[0]).toEqual([0, 0])
  })

  it('a row does the same along x', () => {
    const row: Rect[] = [0, 1, 2].map((i) => ({ left: i * 110, top: 0, width: 100, height: 40 }))
    expect(pure.target('row', row, 0, 280, 20)).toBe(2)
    expect(pure.shifts('row', row, 0, 2)).toEqual([[220, 0], [-110, 0], [-110, 0]])
  })

  it('a grid drop takes the nearest cell and the others move cell to cell', () => {
    const grid: Rect[] = []
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) grid.push({ left: c * 110, top: r * 110, width: 100, height: 100 })
    expect(pure.target('grid', grid, 0, 270, 160)).toBe(5)
    const sh = pure.shifts('grid', grid, 0, 5)
    // Every other item steps back one cell, wrapping to the previous row.
    expect(sh[1]).toEqual([-110, 0])
    expect(sh[3]).toEqual([220, -110])
    expect(sh[5]).toEqual([-110, 0])
    expect(pure.cols(grid)).toBe(3)
    expect(pure.cols([])).toBe(1)
  })

  it('keys items by id, by a named field, by value, and never twice', () => {
    expect(pure.keyed([{ id: 7 }, { id: 9 }]).map((k) => k.key)).toEqual(['7', '9'])
    expect(pure.keyed([{ slug: 'a' }, { slug: 'b' }], 'slug').map((k) => k.key)).toEqual(['a', 'b'])
    expect(pure.keyed(['x', 'y', 'x']).map((k) => k.key)).toEqual(['vx', 'vy', 'vx#1'])
    expect(pure.keyed([{ n: 1 }, { n: 2 }], (it: { n: number }) => 'n' + it.n).map((k) => k.key)).toEqual(['n1', 'n2'])
  })

  it('tells a text colour class from a text size, and reads computed colours', () => {
    expect(pure.hasInk('text-white/60 text-sm')).toBe(true)
    expect(pure.hasInk('hover:text-zinc-900')).toBe(true)
    expect(pure.hasInk('text-sm flex-1')).toBe(false)
    expect(pure.hasInk('text-center text-2xl')).toBe(false)
    expect(pure.hasInk(undefined)).toBe(false)
    expect(pure.hasBg('rounded bg-white/10')).toBe(true)
    expect(pure.hasBg('md:bg-black')).toBe(true)
    expect(pure.hasBg('rounded-xl')).toBe(false)
    expect(pure.rgb('rgb(10, 20, 30)')).toEqual([10, 20, 30, 1])
    expect(pure.rgb('rgba(10, 20, 30, 0.5)')).toEqual([10, 20, 30, 0.5])
    expect(pure.rgb('rgb(10 20 30 / 0.25)')).toEqual([10, 20, 30, 0.25])
    expect(pure.rgb('transparent')).toBeNull()
    expect(pure.rgb('oklch(0.5 0.1 200)')).toBeNull()
  })

  it('interpolates a rectangle and fills a sentence', () => {
    expect(pure.lerpRect({ left: 0, top: 0, width: 10, height: 10 }, { left: 10, top: 20, width: 30, height: 50 }, 0.5)).toEqual({ left: 5, top: 10, width: 20, height: 30 })
    expect(pure.say('{item}: position {i} of {n}.', { item: 'Ship', i: 2, n: 5 })).toBe('Ship: position 2 of 5.')
  })
})

describe('putting back what a motion wrote', () => {
  /* A style object that behaves like the browser's on the one shorthand that
     broke: "overflow" writes both longhands and reads back '' when they differ. */
  function fakeStyle(init: Record<string, string>) {
    const st: Record<string, string> = { overflowX: '', overflowY: '', ...init }
    Object.defineProperty(st, 'overflow', {
      get: () => (st.overflowX === st.overflowY ? st.overflowX : ''),
      set: (v: string) => { st.overflowX = v; st.overflowY = v },
    })
    return st
  }

  it('restores a longhand React wrote alone, exactly', () => {
    const el = { style: fakeStyle({ overflowY: 'auto' }) }
    const undo: (() => void)[] = []
    const set = pure.setter(undo)
    set(el, 'overflowX', 'visible')
    set(el, 'overflowY', 'visible')
    expect(el.style.overflowY).toBe('visible')
    for (let i = undo.length - 1; i >= 0; i--) undo[i]()
    expect(el.style.overflowY).toBe('auto')
    expect(el.style.overflowX).toBe('')
  })

  it('is why no shorthand is ever written: saving "overflow" loses overflowY', () => {
    const el = { style: fakeStyle({ overflowY: 'auto' }) }
    const undo: (() => void)[] = []
    pure.setter(undo)(el, 'overflow', 'visible')
    undo[0]()
    expect(el.style.overflowY).not.toBe('auto')
  })

  it('writes longhands only, everywhere a motion borrows a style', () => {
    const props = [...UiLayoutSource.matchAll(/\bset\((?:panel|scroller|stage|inner), '(\w+)'/g)].map((m) => m[1])
    expect(props.length).toBeGreaterThan(8)
    const SHORTHANDS = ['overflow', 'background', 'border', 'borderColor', 'borderRadius', 'margin', 'padding', 'inset', 'transition', 'font', 'outline', 'flex', 'gap']
    for (const k of props) expect(SHORTHANDS, k).not.toContain(k)
  })

  it('hides the origin with its transitions off, in the same write', () => {
    expect(pure.hide(false)).toBeNull()
    expect(pure.hide(true)).toEqual({ visibility: 'hidden', transition: 'none' })
    const card = html(pure.AnimatedExpand, { title: 'T', open: true, className: 'transition-all' }, 'Body')
    expect(card).toMatch(/data-ul-card=""[^>]*style="[^"]*visibility:hidden;transition:none/)
    const dlg = html(pure.AnimatedDialog, { trigger: 'Go', title: 'T', open: true }, 'Body')
    expect(dlg).toMatch(/data-ul-trigger=""[^>]*style="[^"]*visibility:hidden;transition:none/)
  })
})

describe('what the classes of the page may override', () => {
  it('leaves the card\'s size and the title\'s type to the page', () => {
    const out = html(pure.AnimatedExpand, { title: 'Card', titleClassName: 'text-4xl font-light', className: 'w-60 h-80 shrink-0' })
    const card = out.match(/<button[^>]*data-ul-card[^>]*>/)![0]
    expect(card).not.toMatch(/width:|padding:|margin:|border:/)
    expect(card).not.toContain('aspect-ratio')
    const title = out.match(/<span[^>]*data-ul-title[^>]*>/)![0]
    expect(title).toContain('class="text-4xl font-light"')
    expect(title).not.toContain('style=')
    expect(UiLayoutSource).toMatch(/\[data-ul-card\]\{[^}]*width:100%/)
    expect(UiLayoutSource).toMatch(/\[data-ul-title\]\{[^}]*font-size:1\.5em/)
  })

  it('gives an unsized card its 4:3', () => {
    expect(html(pure.AnimatedExpand, { title: 'Card', className: 'rounded-xl' })).toContain('aspect-ratio:4 / 3')
  })
})

describe('tabs on a narrow screen and over a filled pill', () => {
  it('scrolls the track, never the page', () => {
    expect(UiLayoutSource).toMatch(/\[data-ul-tablist\]\{[^}]*overflow-x:auto/)
    expect(UiLayoutSource).toContain('scrollbar-width:none')
  })

  it('brings a tab into view with air, and leaves a visible one alone', () => {
    expect(pure.revealX(500, 580, 0, 375, 28)).toBe(580 + 28 - 375)
    expect(pure.revealX(10, 90, 200, 375, 28)).toBe(0)
    expect(pure.revealX(100, 180, 60, 375, 28)).toBe(60)
    expect(pure.revealX(300, 360, 120, 375, 28)).toBe(120)
  })

  it('picks a legible ink for the chosen label over a fill the page gave', () => {
    expect(pure.inkFor('rgb(255, 255, 255)', 'rgb(255, 255, 255)')).toBe('#09090b')
    expect(pure.inkFor('rgb(24, 24, 27)', 'rgb(9, 9, 11)')).toBe('#ffffff')
    expect(pure.inkFor('rgb(255, 255, 255)', 'rgb(24, 24, 27)')).toBeNull()
    expect(pure.inkFor('rgba(255, 255, 255, 0.1)', 'rgb(255, 255, 255)')).toBeNull()
    expect(pure.inkFor('rgba(0, 0, 0, 0)', 'rgb(0, 0, 0)')).toBeNull()
    expect(pure.contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 0)
    expect(pure.contrast([119, 119, 119], [255, 255, 255])).toBeCloseTo(4.48, 1)
  })

  it('draws the underline inside the track, where the scroll clip cannot cut it', () => {
    const out = html(pure.AnimatedTabs, { tabs: [{ label: 'A' }, { label: 'B' }], indicator: 'underline' })
    expect(out).toMatch(/data-ul-ind="underline"[^>]*bottom:0;/)
  })
})

describe('round-2 corrections', () => {
  it('reads a legible ink off the pill class before any colour can be measured', () => {
    expect(pure.guessInk('bg-white shadow')).toBe('#09090b')
    expect(pure.guessInk('rounded-full bg-lime-400')).toBe('#09090b')
    expect(pure.guessInk('bg-yellow-500')).toBe('#09090b')
    expect(pure.guessInk('bg-zinc-900 text-sm')).toBe('#ffffff')
    expect(pure.guessInk('bg-black/80')).toBe('#ffffff')
    expect(pure.guessInk('bg-[#fafafa]')).toBe('#09090b')
    expect(pure.guessInk('bg-[#111]')).toBe('#ffffff')
    // With an ink the page gave the tabs, mid-tones depend on it: no guess.
    expect(pure.guessInk('bg-blue-500')).toBeNull()
    expect(pure.guessInk('bg-violet-600')).toBeNull()
    expect(pure.guessInk('bg-zinc-600')).toBe('#ffffff')
    expect(pure.guessInk('bg-white/10')).toBeNull()
    expect(pure.guessInk('bg-gradient-to-r from-pink-500 to-violet-500')).toBeNull()
    // A variant is not the fill at rest; the last base class wins.
    expect(pure.guessInk('bg-black dark:bg-white')).toBe('#ffffff')
    expect(pure.guessInk('bg-black bg-white')).toBe('#09090b')
    expect(pure.guessInk(undefined)).toBeNull()
  })

  it('puts that ink in the very first frame, where a capture reads it', () => {
    for (const [, set] of MODES) {
      set()
      const out = html(pure.AnimatedTabs, { tabs: [{ label: 'Day' }, { label: 'Week' }], indicatorClassName: 'bg-white shadow' })
      expect(out).toMatch(/aria-selected="true"[\s\S]*?style="color:#09090b;[^"]*clip-path:none/)
      // No class to read, or the page chose the ink: nothing is imposed.
      expect(html(pure.AnimatedTabs, { tabs: [{ label: 'Day' }], indicatorClassName: 'bg-white', activeTabClassName: 'text-black' })).not.toContain('#09090b')
      expect(html(pure.AnimatedTabs, { tabs: [{ label: 'Day' }] })).not.toContain('#09090b')
    }
  })

  it('locks the page with longhands and gives every one of them back', () => {
    const st: Record<string, string> = { overflowX: 'hidden', overflowY: '', paddingRight: '' }
    Object.defineProperty(st, 'overflow', {
      get: () => (st.overflowX === st.overflowY ? st.overflowX : ''),
      set: (v: string) => { st.overflowX = v; st.overflowY = v },
    })
    g.window = { innerWidth: 1000 }
    g.document = { body: { style: st }, documentElement: { clientWidth: 1000 } }
    pure.lock(true)
    pure.lock(true)
    expect(st.overflowY).toBe('hidden')
    pure.lock(false)
    expect(st.overflowY).toBe('hidden')
    pure.lock(false)
    expect(st.overflowX).toBe('hidden')
    expect(st.overflowY).toBe('')
    expect(UiLayoutSource).not.toMatch(/b\.style\.overflow(?!X|Y)/)
  })

  it('scrolls the column a dragged item is held against, then the page', () => {
    g.window = { innerWidth: 1280, innerHeight: 800, scrollX: 0, scrollY: 0 }
    g.document = { documentElement: { scrollHeight: 800, scrollWidth: 1280 } }
    const col = { getBoundingClientRect: () => ({ top: 100, left: 0 }), clientTop: 0, clientLeft: 0, clientHeight: 254, clientWidth: 300, scrollHeight: 456, scrollWidth: 300, scrollTop: 0, scrollLeft: 0 }
    // The ends are read once, when the drag begins: the column's 202 px, the page's 0.
    const ends = pure.scrollEnds([col], true)
    expect(ends).toEqual([202, 0])
    // Held near the column's bottom edge (354): the column scrolls down, never past its end.
    const down = pure.edgeScroll([col], true, 340, ends)
    expect(down && down.el).toBe(col)
    expect(down!.v).toBeGreaterThan(0)
    expect(down!.v).toBeLessThanOrEqual(28)
    expect(pure.edgeScroll([col], true, 110, ends)).toBeNull()
    col.scrollTop = 202
    expect(pure.edgeScroll([col], true, 345, ends)).toBeNull()
    const up = pure.edgeScroll([col], true, 110, ends)
    expect(up && up.el).toBe(col)
    expect(up!.v).toBeLessThan(0)
    // A pointer flung far past the edge does not fling the column to its end.
    col.scrollTop = 0
    expect(pure.edgeScroll([col], true, 5000, ends)!.v).toBe(28)
    // The dragged item's own overflow grows the column mid-drag: the end read at
    // the start still holds, so it never scrolls into that growth.
    col.scrollHeight = 1800
    col.scrollTop = 202
    expect(pure.edgeScroll([col], true, 345, ends)).toBeNull()
    // A page taller than the window takes over where no box can move.
    ;(g.document as { documentElement: { scrollHeight: number } }).documentElement.scrollHeight = 3000
    const page = pure.edgeScroll([], true, 790, pure.scrollEnds([], true))
    expect(page && page.el).toBeNull()
    expect(page!.v).toBeGreaterThan(0)
    expect(pure.scrolled([{ scrollLeft: 3, scrollTop: 40 }, { scrollLeft: 0, scrollTop: 2 }])).toEqual([3, 42])
  })

  it('tells a re-flowed tile that moved from one that did not', () => {
    expect(pure.same([0, 0, 100, 40], [0, 0.4, 100, 40])).toBe(true)
    expect(pure.same([0, 0, 100, 40], [0, 0, 212, 40])).toBe(false)
  })
})

/* Tailwind 3's 500 and 600 shades: the fills a model writes on a pill. */
const SHADES: Record<string, [string, string]> = {
  slate: ['64748b', '475569'], gray: ['6b7280', '4b5563'], zinc: ['71717a', '52525b'], neutral: ['737373', '525252'], stone: ['78716c', '57534e'],
  red: ['ef4444', 'dc2626'], orange: ['f97316', 'ea580c'], amber: ['f59e0b', 'd97706'], yellow: ['eab308', 'ca8a04'], lime: ['84cc16', '65a30d'],
  green: ['22c55e', '16a34a'], emerald: ['10b981', '059669'], teal: ['14b8a6', '0d9488'], cyan: ['06b6d4', '0891b2'], sky: ['0ea5e9', '0284c7'],
  blue: ['3b82f6', '2563eb'], indigo: ['6366f1', '4f46e5'], violet: ['8b5cf6', '7c3aed'], purple: ['a855f7', '9333ea'], fuchsia: ['d946ef', 'c026d3'],
  pink: ['ec4899', 'db2777'], rose: ['f43f5e', 'e11d48'],
}
const rgbOf = (hex: string) => `rgb(${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)})`

describe('the chosen label over a filled pill, before and after it is measured', () => {
  it('guesses, for an inherited ink, exactly the ink the measurement then settles on', () => {
    // A light page (dark body ink) and a dark one (white ink): the first frame
    // and the measured one must agree, or the chosen word flips colour.
    for (const [hue, pair] of Object.entries(SHADES)) {
      pair.forEach((hex, i) => {
        const cls = `bg-${hue}-${i ? 600 : 500}`
        const guess = pure.guessInk(cls, true)
        expect(guess, cls).not.toBeNull()
        for (const [label, inherited] of [['rgb(24, 24, 27)', 'dark'], ['rgb(255, 255, 255)', 'light']] as const) {
          const measured = pure.inkFor(rgbOf(hex), label, true)
          const seen = measured ? (measured === '#ffffff' ? 'light' : 'dark') : inherited
          expect(seen, `${cls} under ${inherited} ink`).toBe(guess === '#ffffff' ? 'light' : 'dark')
        }
      })
    }
  })

  it('gives indigo-600 white from the first frame, where the review read dark at 2.9:1', () => {
    expect(pure.guessInk('bg-indigo-600 shadow', true)).toBe('#ffffff')
    expect(pure.guessInk('bg-blue-600', true)).toBe('#ffffff')
    expect(pure.inkFor(rgbOf('4f46e5'), 'rgb(9, 9, 11)', true)).toBe('#ffffff')
    const out = html(pure.AnimatedTabs, { tabs: [{ label: 'Design' }, { label: 'Develop' }], indicatorClassName: 'bg-indigo-600 shadow' })
    expect(out).toMatch(/aria-selected="true"[\s\S]*?style="color:#ffffff;[^"]*clip-path:none/)
  })

  it('keeps an ink the page chose down to 3:1', () => {
    // White on a blue-500 pill (3.7:1) is a design; on a white pill it is a mistake.
    expect(pure.inkFor(rgbOf('3b82f6'), 'rgb(255, 255, 255)', false)).toBeNull()
    expect(pure.inkFor(rgbOf('3b82f6'), 'rgb(255, 255, 255)', true)).toBe('#09090b')
    expect(pure.inkFor('rgb(255, 255, 255)', 'rgb(255, 255, 255)', false)).toBe('#09090b')
  })
})

describe('a dialog trigger', () => {
  it('draws its default hairline only when the page gave it no fill', () => {
    const filled = html(pure.AnimatedDialog, { trigger: 'Book', triggerClassName: 'rounded-full bg-indigo-600 px-5 py-3 text-white' })
    expect(filled).toContain('data-ul-filled=""')
    expect(html(pure.AnimatedDialog, { trigger: 'Book' })).not.toContain('data-ul-filled')
    expect(UiLayoutSource).toMatch(/\[data-ul-trigger\]\{[^}]*border:0;/)
    // One attribute's weight, so a model's border-0 (or border) still decides.
    expect(UiLayoutSource).toContain('[data-ul-trigger]:where(:not([data-ul-filled])){border:1px solid')
  })
})

describe('items with no id', () => {
  const a = { title: 'Write brief' }, b = { title: 'Design hero' }, c = { title: 'Review copy' }

  it('keep their key through a reorder: the key belongs to the item, not to its place', () => {
    const before = new Map(pure.keyed([a, b, c]).map((k) => [k.item, k.key]))
    const after = new Map(pure.keyed([c, a, b]).map((k) => [k.item, k.key]))
    for (const it of [a, b, c]) expect(after.get(it)).toBe(before.get(it))
    expect(new Set(before.values()).size).toBe(3)
    for (const k of before.values()) expect(k).not.toMatch(/^i\d/)
  })

  it('keep it when the page re-creates the same literal objects on every render', () => {
    const k1 = pure.keyed([{ title: 'A', done: false }, { title: 'B' }]).map((k) => k.key)
    const k2 = pure.keyed([{ title: 'A', done: false }, { title: 'B' }]).map((k) => k.key)
    expect(k2).toEqual(k1)
  })

  it('tell two objects saying the same thing apart by identity, which a move keeps', () => {
    const x = { title: 'Same' }, y = { title: 'Same' }
    const one = new Map(pure.keyed([x, y]).map((k) => [k.item, k.key]))
    const two = new Map(pure.keyed([y, x]).map((k) => [k.item, k.key]))
    expect(one.get(x)).not.toBe(one.get(y))
    expect(two.get(x)).toBe(one.get(x))
    expect(two.get(y)).toBe(one.get(y))
  })

  /* The list's own memo, as AnimatedReorder and AnimatedLayoutGrid keep it.
     A key read off the words alone changed on every edit: the item remounted,
     a field lost its focus after one letter, the row replayed its entrance. */
  type Todo = { title: string; done: boolean }
  const keysOf = (xs: unknown[], memo: Record<string, unknown>) => pure.keyed(xs, undefined, memo).map((k) => k.key)

  it('keep it when one field of an item is edited in place, a box ticked or a letter typed', () => {
    const memo = {}
    const t0: Todo[] = [{ title: 'Write brief', done: false }, { title: 'Design hero', done: false }, { title: 'Ship it', done: true }]
    const k0 = keysOf(t0, memo)
    const t1 = t0.map((x, i) => (i === 1 ? { ...x, done: !x.done } : x))
    expect(keysOf(t1, memo)).toEqual(k0)
    const t2 = t1.map((x, i) => (i === 0 ? { ...x, title: x.title + 'a' } : x))
    expect(keysOf(t2, memo)).toEqual(k0)
    const t3 = t2.map((x, i) => (i === 0 ? { ...x, title: x.title + 'b' } : x))
    expect(keysOf(t3, memo)).toEqual(k0)
  })

  it('keep it through a reorder of re-created literals, then an edit of the moved item', () => {
    const memo = {}
    const k0 = keysOf([{ title: 'A' }, { title: 'B' }, { title: 'C' }], memo)
    expect(keysOf([{ title: 'C' }, { title: 'A' }, { title: 'B' }], memo)).toEqual([k0[2], k0[0], k0[1]])
    expect(keysOf([{ title: 'C!' }, { title: 'A' }, { title: 'B' }], memo)).toEqual([k0[2], k0[0], k0[1]])
  })

  it("give no gone item's key to a new one added at another place", () => {
    const memo = {}
    const a = { title: 'A' }, b = { title: 'B' }, c = { title: 'C' }, d = { title: 'D' }
    const k0 = keysOf([a, b, c], memo)
    const k1 = keysOf([a, c, d], memo)
    expect(k1.slice(0, 2)).toEqual([k0[0], k0[2]])
    expect(k0).not.toContain(k1[2])
  })

  it("give an edited item's key to no newcomer saying what the item used to say", () => {
    const memo = {}
    const k0 = keysOf([{ title: 'A' }, { title: 'B' }], memo)
    expect(keysOf([{ title: 'A, renamed' }, { title: 'B' }], memo)).toEqual(k0)
    const k2 = keysOf([{ title: 'A, renamed' }, { title: 'B' }, { title: 'A' }], memo)
    expect(k2.slice(0, 2)).toEqual(k0)
    expect(new Set(k2).size).toBe(3)
  })

  it('keep the keys of identical twins apart through an edit of one of them', () => {
    const memo = {}
    const x = { title: 'Same', done: false }, y = { title: 'Same', done: false }
    const k0 = keysOf([x, y], memo)
    expect(new Set(k0).size).toBe(2)
    expect(keysOf([x, { ...y, done: true }], memo)).toEqual(k0)
  })

  /* A filter is not an edit. Rule 3 once handed each card of the new view the
     key of whatever card last sat at its place: React kept the old nodes and
     swapped their words, and a filtered gallery played no exit and no entrance. */
  type Shot = { title: string; category: string; color: string }
  const SHOTS: Shot[] = [
    { title: 'Fern study', category: 'Nature', color: '#3f7d4e' },
    { title: 'Bridge at dusk', category: 'City', color: '#334155' },
    { title: 'Lake mist', category: 'Nature', color: '#4b8aa6' },
    { title: 'Tower lights', category: 'City', color: '#7c3aed' },
  ]
  const view = (src: Shot[], cat: string) => src.filter((s) => cat === 'All' || s.category === cat)
  const byTitle = (xs: Shot[], ks: string[]) => Object.fromEntries(xs.map((x, i) => [x.title, ks[i]]))

  for (const [name, make] of [
    ['the same references, from a constant array', () => SHOTS],
    ['objects re-created on every render', () => SHOTS.map((s) => ({ ...s }))],
  ] as const) {
    it(`give a filtered view new keys, and every card its own key back — ${name}`, () => {
      const memo = {}
      const all0 = view(make(), 'All')
      const kAll = byTitle(all0, keysOf(all0, memo))
      const nat = view(make(), 'Nature')
      const kNat = byTitle(nat, keysOf(nat, memo))
      expect(kNat).toEqual({ 'Fern study': kAll['Fern study'], 'Lake mist': kAll['Lake mist'] })
      const city = view(make(), 'City')
      const kCity = byTitle(city, keysOf(city, memo))
      // Bridge and Tower are neither Fern nor Lake: no inherited node.
      expect(Object.values(kCity)).not.toContain(kNat['Fern study'])
      expect(Object.values(kCity)).not.toContain(kNat['Lake mist'])
      expect(kCity).toEqual({ 'Bridge at dusk': kAll['Bridge at dusk'], 'Tower lights': kAll['Tower lights'] })
      const all1 = view(make(), 'All')
      const kAll1 = byTitle(all1, keysOf(all1, memo))
      expect(kAll1).toEqual(kAll)
      expect(new Set(Object.values(kAll1)).size).toBe(4)
    })
  }

  it('give a filtered view new keys even when the list starts on it', () => {
    const memo = {}
    const nat = view(SHOTS, 'Nature')
    const k0 = keysOf(nat, memo)
    const k1 = keysOf(view(SHOTS.map((s) => ({ ...s })), 'City'), memo)
    expect(k1.filter((k) => k0.includes(k))).toEqual([])
  })

  it('still read one field changed as an edit, and a few one-field items all replaced as a new view', () => {
    const memo = {}
    const k0 = keysOf([{ tag: 'Fern' }, { tag: 'Lake' }], memo)
    // One letter typed into one item of a one-field list: an edit.
    expect(keysOf([{ tag: 'Ferns' }, { tag: 'Lake' }], memo)).toEqual(k0)
    // Every item replaced at once: a new view, not two edits.
    const k2 = keysOf([{ tag: 'Bridge' }, { tag: 'Tower' }], memo)
    expect(k2.filter((k) => k0.includes(k))).toEqual([])
  })

  it('read two fields changed at once as another item, not an edit', () => {
    const memo = {}
    const k0 = keysOf([{ title: 'A', done: false, n: 1 }], memo)
    expect(keysOf([{ title: 'B', done: true, n: 1 }], memo)).not.toEqual(k0)
  })
})

describe('an edit inside a list of objects with no id', () => {
  /* The components called as functions over a React whose hooks keep their
     slots between calls: a re-render with no DOM. What they hand the flow is
     the keys React will reconcile on — a key that moves is a remounted item,
     a field that lost its focus. */
  type Todo = { title: string; done: boolean }
  type Flow = { props: { entries: { key: string }[]; onOrder?: (keys: string[]) => void } }
  function harness() {
    let slots: unknown[] = [], at = 0
    const R = {
      ...React,
      useRef: (v: unknown) => { const i = at++; if (!(i in slots)) slots[i] = { current: v }; return slots[i] },
      useReducer: (f: (x: number) => number, v: number) => { const i = at++; if (!(i in slots)) slots[i] = v; return [slots[i], () => { slots[i] = f(slots[i] as number) }] },
      useId: () => { const i = at++; if (!(i in slots)) slots[i] = ':r' + i + ':'; return slots[i] },
    }
    const mod = new Function('React', `${UiLayoutSource}
return { AnimatedReorder, AnimatedLayoutGrid }`)(R) as Record<'AnimatedReorder' | 'AnimatedLayoutGrid', (p: Record<string, unknown>) => React.ReactElement>
    const flowOf = (el: React.ReactElement): Flow => {
      const kids = (el.props as { children?: unknown }).children
      return (Array.isArray(kids) ? kids[0] : el) as Flow
    }
    return {
      call(name: 'AnimatedReorder' | 'AnimatedLayoutGrid', props: Record<string, unknown>) { at = 0; return flowOf(mod[name](props)) },
      reset() { slots = []; at = 0 },
    }
  }
  const keys = (f: Flow) => f.props.entries.map((e) => e.key)
  const show = (t: Todo) => t.title

  it("AnimatedReorder: a ticked box and a typed letter keep the item, and the visitor's order", () => {
    const h = harness()
    let tasks: Todo[] = [{ title: 'Write brief', done: false }, { title: 'Design hero', done: false }, { title: 'Ship it', done: false }]
    const f0 = h.call('AnimatedReorder', { items: tasks, children: show })
    const k0 = keys(f0)
    // The visitor drags the last task to the top; the page is not told (no onReorder).
    f0.props.onOrder!([k0[2], k0[0], k0[1]])
    expect(keys(h.call('AnimatedReorder', { items: tasks, children: show }))).toEqual([k0[2], k0[0], k0[1]])
    tasks = tasks.map((x, i) => (i === 0 ? { ...x, done: true } : x))
    expect(keys(h.call('AnimatedReorder', { items: tasks, children: show }))).toEqual([k0[2], k0[0], k0[1]])
    tasks = tasks.map((x, i) => (i === 0 ? { ...x, title: x.title + 'a' } : x))
    const f3 = h.call('AnimatedReorder', { items: tasks, children: show })
    expect(keys(f3)).toEqual([k0[2], k0[0], k0[1]])
    // And the item drawn is the edited one.
    expect(JSON.stringify(f3.props.entries)).toContain('Write briefa')
  })

  it('AnimatedReorder: a page holding the order follows its new order, and edits keep keys', () => {
    const h = harness()
    let tasks: Todo[] = [{ title: 'A', done: false }, { title: 'B', done: false }]
    const set = (xs: Todo[]) => { tasks = xs }
    const f0 = h.call('AnimatedReorder', { items: tasks, onReorder: set, children: show })
    const k0 = keys(f0)
    f0.props.onOrder!([k0[1], k0[0]])
    expect(tasks.map((t) => t.title)).toEqual(['B', 'A'])
    expect(keys(h.call('AnimatedReorder', { items: tasks, onReorder: set, children: show }))).toEqual([k0[1], k0[0]])
    tasks = [{ ...tasks[0], done: true }, tasks[1]]
    expect(keys(h.call('AnimatedReorder', { items: tasks, onReorder: set, children: show }))).toEqual([k0[1], k0[0]])
  })

  it('AnimatedLayoutGrid: liking a card keeps its key; a card added elsewhere gets a new one', () => {
    const h = harness()
    type Card = { name: string; liked: boolean }
    let cards: Card[] = [{ name: 'Fern', liked: false }, { name: 'Moss', liked: false }, { name: 'Ivy', liked: false }]
    const child = (c: Card) => c.name
    const k0 = keys(h.call('AnimatedLayoutGrid', { items: cards, children: child }))
    cards = cards.map((c) => (c.name === 'Moss' ? { ...c, liked: true } : c))
    expect(keys(h.call('AnimatedLayoutGrid', { items: cards, children: child }))).toEqual(k0)
    cards = [cards[0], cards[2], { name: 'Oak', liked: false }]
    const k2 = keys(h.call('AnimatedLayoutGrid', { items: cards, children: child }))
    expect(k2.slice(0, 2)).toEqual([k0[0], k0[2]])
    expect(k0).not.toContain(k2[2])
  })

  it('AnimatedLayoutGrid: a filter to a disjoint category gives the cards new keys, and the old ones back on return', () => {
    const h = harness()
    type Shot = { title: string; category: string }
    const ALL: Shot[] = [
      { title: 'Fern study', category: 'Nature' }, { title: 'Bridge at dusk', category: 'City' },
      { title: 'Lake mist', category: 'Nature' }, { title: 'Tower lights', category: 'City' },
    ]
    const child = (s: Shot) => s.title
    const grid = (cat: string) => keys(h.call('AnimatedLayoutGrid', { items: ALL.filter((s) => s.category === cat), children: child }))
    const kn = grid('Nature')
    const kc = grid('City')
    expect(kc.filter((k) => kn.includes(k))).toEqual([])
    expect(grid('Nature')).toEqual(kn)
  })

  it('AnimatedReorder over a filtered view: the new view brings its own keys and its own order', () => {
    const h = harness()
    type Task = { title: string; day: string }
    const TASKS: Task[] = [
      { title: 'Brief', day: 'Mon' }, { title: 'Hero', day: 'Mon' },
      { title: 'Ship', day: 'Tue' }, { title: 'Party', day: 'Tue' },
    ]
    const show2 = (t: Task) => t.title
    const call = (day: string) => h.call('AnimatedReorder', { items: TASKS.filter((t) => t.day === day), children: show2 })
    const f0 = call('Mon')
    const k0 = keys(f0)
    f0.props.onOrder!([k0[1], k0[0]])
    const f1 = call('Tue')
    expect(keys(f1).filter((k) => k0.includes(k))).toEqual([])
    // Tuesday is drawn in its own order, not in the order the visitor gave Monday.
    expect(JSON.stringify(f1.props.entries.map((e) => (e as unknown as { node: unknown }).node))).toBe(JSON.stringify(['Ship', 'Party']))
  })
})

describe('what a press inside a sortable item belongs to', () => {
  const box = (w: number, h: number) => ({ getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h }) })
  function item(child: Record<string, unknown> | null, match: string | null) {
    const el = { ...box(300, 56), contains: (n: unknown) => n === child }
    const t = { closest: (sel: string) => (match && sel.split(',').some((s) => s.startsWith(match)) ? child : null) }
    return { el, t }
  }

  it('gives it to a field and to a small control, never to the drag', () => {
    const f = item(box(120, 30), 'input')
    expect(pure.keepsPress(f.el, f.t)).toBe(true)
    const x = item(box(24, 24), 'button')
    expect(pure.keepsPress(x.el, x.t)).toBe(true)
  })

  it('gives it to the drag when the link IS the item, and when the press is on a picture', () => {
    const l = item(box(300, 56), 'a')
    expect(pure.keepsPress(l.el, l.t)).toBe(false)
    const img = item(null, null)
    expect(pure.keepsPress(img.el, img.t)).toBe(false)
  })

  it('draws no second card around a child that is already one', () => {
    expect(pure.styled(React.createElement('a', { className: 'block rounded-lg bg-white/10 px-4 py-3' }))).toBe(true)
    expect(pure.styled(React.createElement('span', { className: 'font-medium' }))).toBe(false)
    expect(pure.styled('text')).toBe(false)
    const out = html(pure.AnimatedReorder, { items: ['Alpha'], children: (t: string) => React.createElement('a', { href: '#', className: 'block rounded-lg bg-white/10 px-4 py-3' }, t) })
    expect(out).not.toContain('data-ul-plain')
    expect(html(pure.AnimatedReorder, { items: ['Alpha'] })).toContain('data-ul-plain')
  })
})

/* The motions themselves, on a stand-in DOM: what each one hands the
   compositor, and in which order a motion is ended. */
function fakeAnim(frames: Record<string, unknown>[], opts: Record<string, unknown>, done?: Promise<void>): FakeAnim {
  const a: FakeAnim = {
    frames, opts, playState: 'running', pending: false, currentTime: 0, playbackRate: 1,
    finished: done ?? new Promise<void>(() => {}),
    cancel() { a.cancelled = true }, finish() {}, reverse() {}, updatePlaybackRate(r) { a.playbackRate = r },
  }
  return a
}
interface FakeEl { style: Record<string, string>; anims: FakeAnim[]; [k: string]: unknown }
function fakeEl(rect: Rect | (() => Rect), extra: Record<string, unknown> = {}): FakeEl {
  const el: FakeEl = {
    style: {}, anims: [], isConnected: true,
    getBoundingClientRect: () => (typeof rect === 'function' ? rect() : rect),
    animate: (f: Record<string, unknown>[], o: Record<string, unknown>) => { const a = fakeAnim(f, o); el.anims.push(a); return a },
    ...extra,
  }
  return el
}
function stageFor(panelRect: Rect | (() => Rect), scrollTop = 0) {
  g.window = { innerWidth: 1000, innerHeight: 800 }
  g.getComputedStyle = (el: { cs?: Record<string, string> }) => el.cs ?? { backgroundColor: 'rgb(255, 255, 255)', borderTopLeftRadius: '28px', backdropFilter: 'none' }
  const inner = fakeEl({ left: 0, top: 0, width: 0, height: 0 })
  return {
    stage: fakeEl({ left: 0, top: 0, width: 1000, height: 800 }, { clientWidth: 1000, clientHeight: 800 }),
    panel: fakeEl(panelRect), scroller: fakeEl({ left: 0, top: 0, width: 0, height: 0 }, { scrollTop }), inner, dim: fakeEl({ left: 0, top: 0, width: 1000, height: 800 }),
  }
}
const ty = (fr: Record<string, unknown>) => parseFloat(String(fr.transform).replace(/^translateY\(/, ''))

describe('closing a view that was scrolled', () => {
  afterEach(() => { delete g.getComputedStyle })
  const P: Rect = { left: 150, top: 40, width: 700, height: 720 }
  const card: Rect = { left: 100, top: 300, width: 288, height: 320 }

  it('plays the offset back to 0 early, so the picture and the title are in the window for the close', () => {
    const s = stageFor(P, 757)
    // The picture lives inside the scrolled content: measured, it is where the
    // UNSCROLLED layout has it unless the content is held translated — by a
    // style, or by an animation, whose first frame applies the moment it exists.
    const pm = fakeEl(() => (s.inner.style.transform || s.inner.anims.length ? { left: 150, top: 40 - 757, width: 700, height: 525 } : { left: 150, top: 40, width: 700, height: 525 }))
    const run = pure.morph(s, { from: card, radius: 24, closeMs: 470, pairs: [{ el: pm, rect: card, mode: 'cover', radius: 24 }], fades: [] }, 'close')
    expect(s.inner.style.transform ?? '').toBe('')
    const back = s.inner.anims[0].frames
    expect(ty(back[0])).toBe(-757)
    for (const fr of back) if ((fr.offset as number) >= 0.45) expect(Math.abs(ty(fr)), String(fr.offset)).toBeLessThan(0.5)
    // The picture starts on its unscrolled rectangle and ends on the card.
    expect(pm.anims[0].frames[0].transform).toBe('translate(0.00px,0.00px) scale(1.0000)')
    const last = pm.anims[0].frames[pm.anims[0].frames.length - 1].transform as string
    const m = last.match(/translate\(([-\d.]+)px,([-\d.]+)px\) scale\(([\d.]+)\)/)!
    expect(150 + 350 + +m[1]).toBeCloseTo(card.left + card.width / 2, 1)
    expect(40 + 262.5 + +m[2]).toBeCloseTo(card.top + card.height / 2, 1)
    // Turned back into an opening, the reader finds the place they were at.
    ;(s.scroller as Record<string, unknown>).scrollTop = 0
    run.cleanup()
    expect((s.scroller as Record<string, unknown>).scrollTop).toBe(757)
  })

  it('leaves an unscrolled close as it was: no offset to play back', () => {
    const s = stageFor(P, 0)
    pure.morph(s, { from: card, radius: 24, closeMs: 470, pairs: [], fades: [] }, 'close')
    expect(s.inner.anims.length).toBe(0)
  })
})

describe('the end of a close', () => {
  it('takes the view off the page BEFORE undoing the motion, so its last frame is never the open view', async () => {
    const order: string[] = []
    const layer = { style: { visibility: '' } }, origin = { style: { visibility: 'hidden' } }
    const s: Record<string, unknown> = { layer, origin, onEnd: (dir: string, flush: boolean) => order.push(`end:${dir}:${flush}:layer=${layer.style.visibility}:origin=${origin.style.visibility || 'shown'}`) }
    const run = { anims: [fakeAnim([], {}, Promise.resolve())], dir: 'close', ms: 1000, cleanup: () => order.push(`cleanup:layer=${layer.style.visibility}`) }
    s.run = run
    pure.runWait(s, run)
    await new Promise((r) => setTimeout(r, 0))
    expect(order).toEqual(['end:close:true:layer=hidden:origin=shown', 'cleanup:layer=hidden'])
  })

  it('ends an opening the usual way: the motion undone, the view left up', async () => {
    const order: string[] = []
    const layer = { style: { visibility: '' } }
    const s: Record<string, unknown> = { layer, onEnd: (dir: string) => order.push('end:' + dir) }
    const run = { anims: [fakeAnim([], {}, Promise.resolve())], dir: 'open', ms: 1000, cleanup: () => order.push('cleanup') }
    s.run = run
    pure.runWait(s, run)
    await new Promise((r) => setTimeout(r, 0))
    expect(order).toEqual(['cleanup', 'end:open'])
    expect(layer.style.visibility).toBe('')
  })
})

describe('an opening re-aimed at a panel the page CSS moved', () => {
  afterEach(() => { delete g.getComputedStyle })

  it('rebuilds the motion toward the real box at the time it had reached', () => {
    let rect: Rect = { left: 300, top: 200, width: 400, height: 300 }
    const s = stageFor(() => rect) as unknown as Record<string, unknown>
    const from: Rect = { left: 40, top: 40, width: 120, height: 44 }
    s.build = () => ({ from, radius: 22, ms: 560, fades: [] })
    s.origin = fakeEl(from)
    const first = pure.morph(s, (s.build as () => Record<string, unknown>)(), 'open')
    first.anims.forEach((a) => { a.currentTime = 180 })
    let cleaned = false
    const was = first.cleanup
    first.cleanup = () => { cleaned = true; was() }
    s.run = { ...first, dir: 'open' }
    // Tailwind's runtime writes the form's CSS: the panel grows by 30 px a side.
    rect = { left: 270, top: 170, width: 460, height: 360 }
    pure.aim(s)
    expect(cleaned).toBe(true)
    const next = s.run as { P: Rect; anims: FakeAnim[] }
    expect(next.P).toEqual(rect)
    for (const a of next.anims) expect(a.currentTime).toBe(180)
    // The window's last frame is the real box.
    const stage = (s.stage as FakeEl).anims
    const lastFrames = stage[stage.length - 1].frames
    const clip = String(lastFrames[lastFrames.length - 1].clipPath)
    expect(clip).toMatch(/^inset\(170\.0px 270\.0px 270\.0px 270\.0px/)
    // Unchanged, it is left alone.
    const n = stage.length
    pure.aim(s)
    expect((s.stage as FakeEl).anims.length).toBe(n)
  })
})
