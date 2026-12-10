import { afterEach, describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as Babel from '@babel/standalone'
import { UiGesturesSource, UI_GESTURES_EXPORTS, UI_GESTURES_COMPONENTS, UG_DECK_LOOKS, UG_SWIPE_TONES } from './UiGestures'
import { pack as uiGesturesPack } from '../packs/ui-gestures'

/**
 * The gestures pack, run from the very string the preview prepends. A server
 * render has no layout, no frame loop and no portal, so what it returns is the
 * first frame — the one a capture keeps — and it must be the complete resting
 * state: an open sheet open, a deck showing its cards, a closed menu closed.
 */

type FC = React.FC<Record<string, unknown>>
type Pure = Record<string, (...a: never[]) => unknown>
const names = [...UI_GESTURES_EXPORTS]
const helpers = [
  'mockyUgRubber', 'mockyUgStep', 'mockyUgMotion', 'mockyUgTracker', 'mockyUgSnapPx', 'mockyUgSnapCss', 'mockyUgPickSnap',
  'mockyUgDim', 'mockyUgRowEdges', 'mockyUgRowPick', 'mockyUgDeckRest', 'mockyUgDeckPose', 'mockyUgDeckThrow', 'mockyUgPinchSolve',
  'mockyUgPanLimit', 'mockyUgSnapTurn', 'mockyUgItemScore', 'mockyUgPaletteRows', 'mockyUgNextOpt', 'mockyUgMenuRows', 'mockyUgMenuStep',
  'mockyUgPlace', 'mockyUgPlaceSub', 'mockyUgInTriangle', 'mockyUgMegaLeft', 'mockyUgRadius', 'mockyUgSurface',
  'mockyUgSurfaceAttrs', 'mockyUgRgb', 'mockyUgContrast', 'mockyUgInkFor', 'mockyUgDeckKeys', 'mockyUgDeckHistory',
  'mockyUgFanReach', 'mockyUgFanOverhang', 'mockyUgMoor', 'mockyUgUnmoor',
]
const kit = new Function('React', `${UiGesturesSource}\nreturn { ${[...names, ...helpers].join(', ')}, tones: MOCKY_UG_TONES, looks: MOCKY_UG_DECK_LOOKS }`)(React) as Record<string, FC> & {
  tones: Record<string, string>
  looks: string[]
}
const P = kit as unknown as Pure & Record<string, (...a: unknown[]) => unknown>
const g = globalThis as Record<string, unknown>
const html = (name: string, props: Record<string, unknown>, ...children: React.ReactNode[]) =>
  renderToStaticMarkup(React.createElement(kit[name], props, ...children))

function liveWindow(extra: Record<string, unknown> = {}) {
  g.window = { matchMedia: () => ({ matches: false }), innerWidth: 1280, innerHeight: 800, ...extra }
  g.document = { hidden: false }
}
afterEach(() => {
  delete g.window
  delete g.document
})
/** Every first frame is checked twice: moving allowed, and "Sans animation". */
const bothWays = (fn: () => void) => {
  liveWindow()
  fn()
  liveWindow({ __mockyAnimations: false })
  fn()
}

describe('the pack as a string', () => {
  it('compiles with the transform the preview runs', () => {
    expect(() => Babel.transform(UiGesturesSource, { presets: [['react', { runtime: 'classic' }]] })).not.toThrow()
  })

  it('declares nothing at top level that could collide with the screen or another pack', () => {
    // One scope for every pack and the model's code: a top-level const is a
    // fatal redeclaration the first time two of them pick the same name.
    const lines = UiGesturesSource.split('\n')
    expect(lines.filter((l) => /^(const|let|class)\s/.test(l))).toEqual([])
    const declared = lines.map((l) => /^var\s+([A-Za-z_$][\w$]*)/.exec(l)?.[1]).filter(Boolean) as string[]
    expect(declared.length).toBeGreaterThan(20)
    const loose = declared.filter((n) => !names.includes(n) && !/^(mockyUg|MOCKY_UG_|MockyUg)/.test(n))
    expect(loose).toEqual([])
    for (const n of names) expect(declared, n).toContain(n)
  })

  it('uses no network, no import and no Motion', () => {
    expect(UiGesturesSource).not.toMatch(/\bimport\s|\brequire\(|fetch\(|XMLHttpRequest|https?:\/\/|window\.Motion/)
    expect(uiGesturesPack.requires).toBeUndefined()
  })

  it('holds every motion to the still contract and to the hooks trap', () => {
    for (const k of ['__mockyAnimations === false', '__mockyStill', 'document.hidden', 'prefers-reduced-motion']) expect(UiGesturesSource).toContain(k)
    // Each component decides once, at mount, through the same hook.
    for (const n of names) {
      const body = UiGesturesSource.slice(UiGesturesSource.indexOf(`var ${n} =`))
      expect(body.slice(0, 200), n).toContain('mockyUgUseStill()')
    }
  })
})

describe('the card', () => {
  it('describes exactly what the pack exports', () => {
    expect(UI_GESTURES_COMPONENTS.map((c) => c.name).sort()).toEqual([...names].sort())
    expect(uiGesturesPack.snippets?.[0].exports).toEqual(names)
    for (const c of UI_GESTURES_COMPONENTS) {
      expect(c.signature, c.name).toContain(`<${c.name}`)
      expect(c.description.length, c.name).toBeGreaterThan(200)
    }
  })

  it('states each closed list in full, the same list the source draws', () => {
    expect(kit.looks).toEqual([...UG_DECK_LOOKS])
    expect(Object.keys(kit.tones).sort()).toEqual([...UG_SWIPE_TONES].sort())
    const deck = UI_GESTURES_COMPONENTS.find((c) => c.name === 'AnimatedSwipeDeck')!.description
    for (const l of UG_DECK_LOOKS) expect(deck).toContain(`"${l}"`)
    const row = UI_GESTURES_COMPONENTS.find((c) => c.name === 'AnimatedSwipeRow')!.description
    for (const t of UG_SWIPE_TONES) expect(row).toContain(`"${t}"`)
  })

  it('stays affordable: printed into every prompt that loads it', () => {
    const size = UI_GESTURES_COMPONENTS.reduce((n, c) => n + c.signature.length + c.description.length, 0)
    expect(size).toBeLessThan(6000)
  })

  it('fires on phrases, in French and in English, and not on single common words', () => {
    const kw = uiGesturesPack.triggers.keywords
    for (const w of ['bottom sheet', 'feuille modale', 'command palette', 'palette de commandes', 'menu contextuel', 'context menu', 'mega menu', 'méga-menu', 'pinch to zoom', 'pincer pour zoomer', 'swipe to delete', 'glisser pour supprimer']) expect(kw).toContain(w)
    for (const w of ['zoom', 'swipe', 'menu', 'drawer', 'pinch', 'cards', 'sheet', 'double-tap', 'double tap']) expect(kw).not.toContain(w)
  })

  it('stays out of briefs that only brush against its phrases (matching is by substring)', async () => {
    const { selectCapabilities } = await import('../select')
    for (const brief of [
      'A shortcuts page: hold the ctrl key or the cmd key to select several files',
      'Un carrousel de photos : swipe right to see the next photo, swipe left to go back',
      'Une galerie où glisser à droite affiche la photo suivante',
    ]) expect(selectCapabilities(brief), brief).not.toContain('ui-gestures')
    for (const brief of ['A share sheet with the contacts', 'Ouvre une feuille de partage', 'Palette ⌘K pour naviguer']) expect(selectCapabilities(brief), brief).toContain('ui-gestures')
    // ui-feedback's hold-to-confirm, and a carousel: not ours.
    for (const brief of ['Un bouton : appui long pour supprimer le compte', 'Long press to delete the account', 'Une galerie : balayer pour voir les photos suivantes'])
      expect(selectCapabilities(brief), brief).not.toContain('ui-gestures')
    for (const brief of ['Une liste de mails : balayer pour archiver', "Un fichier dont le menu contextuel s'ouvre au clic droit", 'A long press menu on each photo'])
      expect(selectCapabilities(brief), brief).toContain('ui-gestures')
  })

  it('is loaded by a screen that names any of its components', async () => {
    const { capabilitiesUsedBy } = await import('../select')
    for (const n of names) expect(capabilitiesUsedBy(`<${n} items={[]} />`), n).toContain('ui-gestures')
  })
})

describe('first frames', () => {
  it('an open sheet is open, at its stop, with its content and no transform', () => {
    bothWays(() => {
      const out = html('AnimatedSheet', { open: true, snapPoints: ['40%', '90%'], title: 'Partager' }, 'Copier le lien')
      expect(out).toContain('role="dialog"')
      expect(out).toContain('Copier le lien')
      expect(out).toContain('Partager')
      expect(out).toContain('height:40vh')
      expect(out).not.toContain('translate')
      expect(out).toContain('background:#ffffff')
    })
    expect(html('AnimatedSheet', { open: false }, 'hidden text')).not.toContain('hidden text')
    expect(html('AnimatedSheet', { defaultOpen: true, className: 'bg-zinc-900 text-white' }, 'x')).not.toContain('background:#ffffff')
  })

  it('dims the first frame by the height of the stop, whatever order the stops are written in', () => {
    liveWindow()
    const dimOf = (out: string) => Number(/opacity:([\d.]+)/.exec(out)![1])
    const low = html('AnimatedSheet', { open: true, snapPoints: ['90%', '40%'], defaultSnap: 1 }, 'x')
    const high = html('AnimatedSheet', { open: true, snapPoints: ['90%', '40%'], defaultSnap: 0 }, 'x')
    expect(dimOf(low)).toBeCloseTo(0.55)
    expect(dimOf(high)).toBeCloseTo(1)
    expect(low).toContain('height:40vh')
  })

  it('a swipe row shows its content, with its actions present for screen readers but out of view', () => {
    bothWays(() => {
      const out = html('AnimatedSwipeRow', { left: [{ label: 'Archiver', tone: 'accent' }], right: [{ label: 'Supprimer', tone: 'danger' }] }, 'Léa Martin')
      expect(out).toContain('Léa Martin')
      expect(out).toContain('aria-label="Supprimer"')
      expect(out).toContain('translate3d(100%,0,0)')
      expect(out).toContain('translate3d(-100%,0,0)')
      // The content comes first, so Tab reaches the row before its actions.
      expect(out.indexOf('Léa Martin')).toBeLessThan(out.indexOf('Supprimer'))
    })
  })

  it('a deck shows its top cards at their resting places, top card first in the stack order', () => {
    bothWays(() => {
      const items = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, label: 'Card ' + id }))
      const out = html('AnimatedSwipeDeck', { items, controls: true, labels: { left: 'Non', right: 'Oui' } })
      for (const t of ['Card a', 'Card b', 'Card c']) expect(out).toContain(t)
      expect(out).not.toContain('Card e')
      expect(out).toContain('data-mocky-deck-card="top"')
      expect(out).toContain('aria-label="Non"')
      expect(out).toContain('aria-label="Oui"')
      expect(out).toContain('translate3d(0px,26px,0)')
    })
    liveWindow()
    expect(html('AnimatedSwipeDeck', { items: [], empty: 'Plus rien' })).toContain('Plus rien')
  })

  it('a zoomable picture is drawn at rest, untransformed', () => {
    bothWays(() => {
      const out = html('AnimatedPinch', { controls: true, className: 'h-96' }, React.createElement('img', { src: 'x.jpg', alt: 'Plan' }))
      expect(out).toContain('alt="Plan"')
      expect(out).not.toContain('scale(')
      expect(out).toContain('aria-label="Zoom in"')
    })
  })

  it('a palette shows its button closed, and its rows when inline or open', () => {
    const items = [
      { group: 'Navigation', label: 'Tableau de bord', shortcut: 'G D' },
      { group: 'Navigation', label: 'Paramètres' },
      { group: 'Actions', label: 'Nouveau projet', disabled: true },
    ]
    bothWays(() => {
      const closed = html('AnimatedCommandPalette', { items, placeholder: 'Rechercher…' })
      expect(closed).toContain('Rechercher…')
      expect(closed).not.toContain('Tableau de bord')
      for (const props of [{ inline: true }, { defaultOpen: true }]) {
        const out = html('AnimatedCommandPalette', { items, placeholder: 'Rechercher…', footer: ['naviguer', 'ouvrir', 'fermer'], ...props })
        for (const t of ['Tableau de bord', 'Paramètres', 'Navigation', 'Actions', 'naviguer']) expect(out).toContain(t)
        expect(out).toContain('role="listbox"')
        expect(out).toContain('aria-selected="true"')
      }
    })
  })

  it('a context menu is its area alone until asked', () => {
    bothWays(() => {
      const out = html('AnimatedContextMenu', { items: [{ label: 'Copier' }], className: 'p-8' }, 'Zone')
      expect(out).toContain('Zone')
      expect(out).not.toContain('Copier')
    })
  })

  it('a mega menu shows its bar, and an open panel when asked, styled as a panel', () => {
    bothWays(() => {
      const items = [{ label: 'Produits', content: 'Le contenu' }, { label: 'Tarifs', href: '#tarifs' }]
      const closed = html('AnimatedMegaMenu', { items })
      expect(closed).toContain('Produits')
      expect(closed).toContain('href="#tarifs"')
      expect(closed).not.toContain('Le contenu')
      const open = html('AnimatedMegaMenu', { items, defaultOpen: 0 })
      expect(open).toContain('Le contenu')
      expect(open).toContain('aria-expanded="true"')
      expect(open).toContain('background:#ffffff')
    })
  })
})

describe('the arithmetic', () => {
  it('rubber-bands without ever reaching the limit, symmetrically', () => {
    const r = P.mockyUgRubber as (o: number, d: number) => number
    expect(r(0, 100)).toBe(0)
    expect(r(50, 100)).toBeGreaterThan(0)
    expect(r(50, 100)).toBeLessThan(50)
    expect(r(1e6, 100)).toBeLessThan(100)
    expect(r(-50, 100)).toBeCloseTo(-r(50, 100))
  })

  it('settles a spring at its target, even stepped by a throttled tab', () => {
    const step = P.mockyUgStep as (s: Record<string, number>, dt: number) => Record<string, number>
    for (const dt of [1 / 60, 0.064]) {
      const s = { x: 0, v: 0, to: 300, k: 380, c: 38 }
      for (let i = 0; i < 200; i++) step(s, dt)
      expect(s.x).toBeCloseTo(300, 1)
    }
  })

  it('lands at once, callback included, when nothing may move', () => {
    const motion = P.mockyUgMotion as (apply: (v: Record<string, { x: number }>) => void, still: boolean) => { to: (k: string, x: number, o: unknown, cb: () => void) => void; get: (k: string) => number }
    let painted = -1, called = false
    const m = motion((v) => { painted = v.y.x }, true)
    m.to('y', 420, {}, () => { called = true })
    expect(m.get('y')).toBe(420)
    expect(painted).toBe(420)
    expect(called).toBe(true)
  })

  it('reads a flick from the last 100 ms, and none from a pause before release', () => {
    const tr = (P.mockyUgTracker as () => { add: (t: number, x: number, y: number) => void; v: (now: number) => number[] })()
    for (let t = 0; t <= 200; t += 16) tr.add(t, t * 2, 0)
    expect(tr.v(200)[0]).toBeCloseTo(2000, -2)
    expect(tr.v(400)[0]).toBe(0)
  })

  it('turns snap points into visible heights', () => {
    const px = P.mockyUgSnapPx as (s: unknown, vh: number, c: number) => number
    expect(px('40%', 800, 0)).toBe(320)
    expect(px(0.5, 800, 0)).toBe(400)
    expect(px(300, 800, 0)).toBe(300)
    expect(px('auto', 800, 260)).toBe(260)
    expect(px('auto', 800, 5000)).toBeCloseTo(736)
    expect(P.mockyUgSnapCss('40%')).toBe('40vh')
    expect(P.mockyUgSnapCss(320)).toBe('320px')
  })

  it('picks the stop a release carries to, never against the flick', () => {
    const pick = P.mockyUgPickSnap as (ys: number[], y: number, v: number) => number
    const ys = [400, 0, 800] // lowest stop, highest, closed (y grows downwards)
    expect(pick(ys, 380, 0)).toBe(0)
    expect(pick(ys, 120, 0)).toBe(1)
    expect(pick(ys, 50, 1600)).toBe(0) // a quick flick down from the top
    expect(pick(ys, 420, 2600)).toBe(2) // a hard flick down from the lowest stop closes
    expect(pick(ys, 360, -900)).toBe(1)
  })

  it('dims most on the way to the first stop', () => {
    const dim = P.mockyUgDim as (v: number, hs: number[]) => number
    expect(dim(0, [300, 700])).toBe(0)
    expect(dim(300, [300, 700])).toBeCloseTo(0.55)
    expect(dim(700, [300, 700])).toBeCloseTo(1)
    expect(dim(200, [400])).toBeCloseTo(0.5)
  })

  it('shares a reveal between actions, and lets the primary take it all on a full swipe', () => {
    const edges = P.mockyUgRowEdges as (r: number, n: number, c: number) => number[]
    expect(edges(160, 2, 0)).toEqual([80, 160])
    expect(edges(300, 2, 1)).toEqual([300, 300])
    const pick = P.mockyUgRowPick as (x: number, v: number, l: number, r: number) => number
    expect(pick(-100, 0, 80, 160)).toBe(-1)
    expect(pick(-60, 0, 80, 160)).toBe(0)
    expect(pick(-40, -800, 80, 160)).toBe(-1)
    expect(pick(-140, 900, 80, 160)).toBe(0)
    expect(pick(60, 0, 0, 160)).toBe(0)
  })

  it('raises the cards behind continuously, and throws on distance or speed', () => {
    const pose = P.mockyUgDeckPose as (l: string, d: number, s: number, n: number) => Record<string, number>
    for (const look of UG_DECK_LOOKS) {
      const a = pose(look, 1, 0.3, 3), b = pose(look, 0.999, 0.3, 3)
      expect(Math.abs(a.y - b.y), look).toBeLessThan(0.2)
      expect(pose(look, 0, 0.3, 3).o).toBe(1)
      expect(pose(look, 3, 0.3, 3).o).toBe(0)
    }
    const th = P.mockyUgDeckThrow as (dx: number, vx: number, w: number) => number
    expect(th(140, 0, 320)).toBe(1)
    expect(th(-30, -900, 320)).toBe(-1)
    expect(th(30, -900, 320)).toBe(0)
    expect(th(40, 100, 320)).toBe(0)
  })

  it("hides a fan's waiting card behind the deepest visible one, and narrows a fan with no room", () => {
    const rest = P.mockyUgDeckRest as (l: string, n: number, s: number, d: number, f?: number) => Record<string, number>
    // The waiting card (n = depth) and a looping deck's card on its way back
    // (n = depth + 1) take the deepest visible pose, transparent: posed one
    // step further out they were the widest box of the deck.
    for (const n of [3, 4]) expect(rest('fan', n, 0.3, 3)).toEqual({ ...rest('fan', 2, 0.3, 3), o: 0 })
    expect(rest('fan', 1, 0.3, 1)).toEqual({ ...rest('fan', 0, 0.3, 1), o: 0 })
    // A pile's waiting card still slides up from one band lower.
    expect(rest('pile', 3, 0.3, 3).y).toBeGreaterThan(rest('pile', 2, 0.3, 3).y)
    const over = P.mockyUgFanOverhang as (w: number, h: number, d: number, f: number) => number
    const reach = P.mockyUgFanReach as (w: number, h: number, d: number, room: number) => number
    // A deck with room keeps today's look.
    expect(reach(340, 420, 3, 80)).toBe(1)
    // A w-full deck on a 390 px phone with px-6 has 24 px each side.
    const f = reach(342, 420, 3, 24)
    expect(f).toBeGreaterThan(0.3)
    expect(f).toBeLessThan(1)
    expect(over(342, 420, 3, f)).toBeLessThanOrEqual(24)
    expect(over(342, 420, 3, Math.min(1, f + 0.02))).toBeGreaterThan(24)
    // No room at all: a straight stack, never a negative reach.
    expect(reach(342, 420, 3, -5)).toBe(0)
    // Reach scales the side offsets and tilts, not the depth.
    const half = rest('fan', 2, 0.3, 3, 0.5), full = rest('fan', 2, 0.3, 3)
    expect(half.x).toBeCloseTo(full.x / 2)
    expect(half.r).toBeCloseTo(full.r / 2)
    expect(half.y).toBe(full.y)
  })

  it('takes a card out of the flow for its flight and puts it back where it was', () => {
    const style: Record<string, string> = { position: 'absolute', left: '0px', top: '0px', right: '0px', bottom: '0px' }
    let fixed = false
    const el = {
      style, offsetWidth: 300, offsetHeight: 400,
      // A transformed ancestor shifts "fixed" by (12, 30): the correction must undo it.
      getBoundingClientRect: () => fixed
        ? { left: 12 + parseFloat(style.left), top: 30 + parseFloat(style.top) }
        : { left: 45, top: 120 },
    } as unknown as Record<string, unknown>
    Object.defineProperty(style, 'position', { get: () => (fixed ? 'fixed' : 'absolute'), set: (v: string) => { fixed = v === 'fixed' } })
    ;(P.mockyUgUnmoor as (e: unknown) => void)(el)
    expect(style.position).toBe('fixed')
    expect([style.left, style.top, style.width, style.height]).toEqual(['33px', '90px', '300px', '400px'])
    ;(P.mockyUgUnmoor as (e: unknown) => void)(el) // a second throw mid-flight does not re-measure
    expect(style.left).toBe('33px')
    ;(P.mockyUgMoor as (e: unknown) => void)(el)
    expect([style.position, style.left, style.top, style.right, style.bottom, style.width, style.height]).toEqual(['absolute', '0px', '0px', '0px', '0px', '', ''])
  })

  it('keeps the point under the fingers under the fingers', () => {
    const solve = P.mockyUgPinchSolve as (t0: number[], m0: number[], m1: number[], k: number, dr: number) => number[]
    // Content transform: S(p) = t + R(r)·s·p. The content point under m0 at
    // the start must be under m1 at the end.
    const t0 = [20, -10], s0 = 1.5, r0 = 0.3, m0 = [50, 40], m1 = [80, 10], k = 1.8, dr = 0.4
    const rot = (p: number[], a: number) => [Math.cos(a) * p[0] - Math.sin(a) * p[1], Math.sin(a) * p[0] + Math.cos(a) * p[1]]
    const p = rot([(m0[0] - t0[0]) / s0, (m0[1] - t0[1]) / s0], -r0)
    const t = solve(t0, m0, m1, k, dr)
    const q = rot([p[0] * s0 * k, p[1] * s0 * k], r0 + dr)
    expect(t[0] + q[0]).toBeCloseTo(m1[0])
    expect(t[1] + q[1]).toBeCloseTo(m1[1])
    const lim = P.mockyUgPanLimit as (w: number, h: number, s: number, r: number) => number[]
    expect(lim(400, 300, 1, 0)).toEqual([0, 0])
    expect(lim(400, 300, 2, 0)).toEqual([200, 150])
    expect((P.mockyUgSnapTurn as (r: number) => number)(Math.PI / 2 + 0.05)).toBeCloseTo(Math.PI / 2)
  })

  it('finds commands by label, keyword and loose spelling, accents ignored', () => {
    const score = P.mockyUgItemScore as (q: string, it: Record<string, unknown>) => number
    const it = { label: 'Paramètres du compte', keywords: ['réglages'], group: 'Compte' }
    expect(score('param', it)).toBeGreaterThan(score('compte', it))
    expect(score('parametres', it)).toBeGreaterThan(0)
    expect(score('reglages', it)).toBeGreaterThan(0)
    expect(score('prmtr', it)).toBeGreaterThan(0)
    expect(score('zzz', it)).toBe(0)
    expect(score('param zzz', it)).toBe(0)
    const rows = P.mockyUgPaletteRows as (items: unknown[], q: string) => { rows: { t: string; y: number }[]; opts: number[]; height: number }
    const lay = rows([{ label: 'A', group: 'G1' }, { label: 'B', group: 'G2' }, { label: 'C', group: 'G1' }], '')
    expect(lay.rows.map((r) => r.t)).toEqual(['g', 'i', 'i', 'g', 'i'])
    expect(lay.opts).toHaveLength(3)
    expect(lay.rows[1].y).toBe(36)
    expect(lay.height).toBe(6 + 30 + 40 + 40 + 6 + 30 + 40 + 6)
  })

  it('moves through a menu skipping separators, headings and disabled rows', () => {
    const lay = (P.mockyUgMenuRows as (i: unknown[]) => { rows: { t: string }[]; height: number })([
      { heading: 'Fichier' }, { label: 'A' }, { separator: true }, { label: 'B', disabled: true }, { label: 'C' },
    ])
    expect(lay.height).toBe(28 + 32 + 9 + 32 + 32 + 10)
    const step = P.mockyUgMenuStep as (rows: unknown[], from: number, s: number) => number
    expect(step(lay.rows, -1, 1)).toBe(1)
    expect(step(lay.rows, 1, 1)).toBe(4)
    expect(step(lay.rows, 4, 1)).toBe(1)
    expect(step(lay.rows, lay.rows.length, -1)).toBe(4)
  })

  it('opens a menu on the side of the pointer that has room, always inside the window', () => {
    const place = P.mockyUgPlace as (x: number, y: number, w: number, h: number, vw: number, vh: number) => { left: number; top: number; origin: string }
    expect(place(100, 100, 200, 300, 1280, 800)).toEqual({ left: 100, top: 100, origin: 'top left' })
    expect(place(1200, 700, 200, 300, 1280, 800)).toEqual({ left: 1000, top: 400, origin: 'bottom right' })
    const tall = place(50, 50, 200, 900, 1280, 800)
    expect(tall.top).toBe(8)
    const sub = P.mockyUgPlaceSub as (row: Record<string, number>, w: number, h: number, vw: number, vh: number) => { left: number; origin: string }
    expect(sub({ left: 100, right: 300, top: 200, bottom: 232 }, 180, 200, 1280, 800).left).toBe(298)
    expect(sub({ left: 1000, right: 1200, top: 200, bottom: 232 }, 180, 200, 1280, 800).origin).toBe('top right')
  })

  it('knows when the pointer is on its way to an open submenu', () => {
    const tri = P.mockyUgInTriangle as (p: number[], a: number[], b: number[], c: number[]) => boolean
    expect(tri([150, 110], [100, 100], [300, 50], [300, 250])).toBe(true)
    expect(tri([150, 200], [100, 100], [300, 50], [300, 120])).toBe(false)
  })

  it('centres a mega panel under its trigger, inside the window', () => {
    const left = P.mockyUgMegaLeft as (c: number, w: number, vw: number) => number
    expect(left(640, 400, 1280)).toBe(440)
    expect(left(100, 400, 1280)).toBe(8)
    expect(left(1250, 400, 1280)).toBe(872)
    expect(P.mockyUgRadius(14, 0.5, 1)).toBe('28.00px / 14.00px')
  })

  it('drops every panel shadow in the capture shell, where html2canvas draws one as a band inside the panel', () => {
    liveWindow()
    expect(html('AnimatedSwipeDeck', { items: [{ id: 1 }, { id: 2 }], renderCard: () => 'x' })).toContain('box-shadow:0 0 0 1px')
    expect(html('AnimatedCommandPalette', { inline: true, items: [{ label: 'A' }] })).toContain('box-shadow:0 0 0 1px')
    liveWindow({ __mockyStill: true })
    expect(html('AnimatedSwipeDeck', { items: [{ id: 1 }, { id: 2 }], renderCard: () => 'x' })).not.toMatch(/box-shadow:(?!none)/)
    expect(html('AnimatedCommandPalette', { inline: true, items: [{ label: 'A' }] })).not.toMatch(/box-shadow:(?!none)/)
    expect(html('AnimatedSheet', { open: true }, 'x')).not.toMatch(/box-shadow:(?!none)/)
  })

  it('gives a panel its own ground unless the className brings one, and never forces dark ink on a ground it did not choose', () => {
    const surface = P.mockyUgSurface as (c: string, st?: Record<string, string>) => Record<string, string>
    const attrs = P.mockyUgSurfaceAttrs as (c: string, st?: Record<string, string>) => Record<string, string> | null
    expect(surface('')).toEqual({ background: '#ffffff', color: '#18181b' })
    expect(attrs('')).toBeNull()
    expect(surface('bg-zinc-900 text-white')).toEqual({})
    expect(attrs('bg-zinc-900 text-white')).toEqual({ 'data-ug-surface': '' })
    // A ground with no ink of its own: inherited, then measured (data-ug-ink).
    expect(surface('bg-zinc-900')).toEqual({})
    expect(attrs('bg-zinc-900')).toEqual({ 'data-ug-surface': '', 'data-ug-ink': '' })
    // A ground only under a variant: the class wins where it applies, and
    // the zero-specificity rule paints white elsewhere — never inline white.
    expect(surface('dark:bg-zinc-900 text-sm')).toEqual({})
    expect(attrs('dark:bg-zinc-900 text-sm')).toEqual({ 'data-ug-surface': '', 'data-ug-ink': '' })
    expect(UiGesturesSource).toContain(':where([data-ug-surface]){background-color:#fff}')
    // A ground given in style counts as a ground.
    expect(surface('', { background: '#111' })).toEqual({})
    expect(attrs('', { background: '#111', color: '#eee' })).toEqual({ 'data-ug-surface': '' })
  })

  it('measures ink against its ground and corrects only what does not read', () => {
    const rgb = P.mockyUgRgb as (s: string) => number[] | null
    const ink = P.mockyUgInkFor as (i: number[] | null, g: number[] | null) => string | null
    expect(rgb('rgb(24, 24, 27)')).toEqual([24, 24, 27, 1])
    expect(rgb('rgba(0, 0, 0, 0.5)')).toEqual([0, 0, 0, 0.5])
    expect(rgb('oklch(0.2 0.01 280)')).toBeNull()
    expect((P.mockyUgContrast as (a: number[], b: number[]) => number)([0, 0, 0], [255, 255, 255])).toBeCloseTo(21)
    const zinc900 = [24, 24, 27, 1], white = [255, 255, 255, 1]
    expect(ink([24, 24, 27, 1], zinc900)).toBe('#fafafa') // dark on dark
    expect(ink([250, 250, 250, 1], white)).toBe('#18181b') // light on white
    expect(ink([250, 250, 250, 1], zinc900)).toBeNull() // already reads
    expect(ink([24, 24, 27, 1], [0, 0, 0, 0])).toBeNull() // no ground yet (Tailwind's CSS still to come)
    expect(ink(null, zinc900)).toBeNull()
  })

  it('keys deck cards by id, else by content, so removing a thrown item skips nothing', () => {
    const keys = P.mockyUgDeckKeys as (items: unknown[]) => string[]
    const a = keys([{ name: 'A' }, { name: 'B' }, { name: 'C' }])
    const b = keys([{ name: 'B' }, { name: 'C' }]) // the parent removed A, rebuilt as new literals
    expect(b).toEqual(a.slice(1))
    expect(keys([{ id: 7 }, { key: 'x' }])).toEqual(['k7', 'kx'])
    const dup = keys(['a', 'a', 'b'])
    expect(new Set(dup).size).toBe(3)
    expect(keys([React.createElement('div', null, 'x')])[0]).toMatch(/^[ci]/)
  })

  it('keeps a deck card\'s key when the parent MARKS it instead of removing it', () => {
    // setPeople(ps => ps.map(x => x.name === p.name ? { ...x, verdict: dir } : x)):
    // keyed on the whole content, A got a new key and came back on top for ever.
    const keys = P.mockyUgDeckKeys as (items: unknown[]) => string[]
    const before = keys([{ name: 'A' }, { name: 'B' }])
    const after = keys([{ name: 'A', verdict: 'right' }, { name: 'B' }])
    expect(after).toEqual(before)
    expect(keys([{ title: 'T', n: 1 }])).toEqual(keys([{ title: 'T', n: 2 }]))
    expect(keys([{ src: '/a.jpg' }])[0]).toBe('nsrc:/a.jpg')
    // Nothing that names it: still the content, and the history's slot (len + index) is the guard.
    expect(keys([{ score: 1 }])).not.toEqual(keys([{ score: 2 }]))
    const hist = P.mockyUgDeckHistory as (h: unknown[], k: unknown[], prev: Record<string, 1> | null) => { hist: { key: string }[]; remapped: boolean }
    const ks = (list: string[]) => list.map((key, index) => ({ key, index }))
    const prev = { c1: 1 as const, kB: 1 as const }
    // Rewritten in place, nothing naming it: the slot holds a NEW key, the same card.
    const marked = hist([{ key: 'c1', index: 0, len: 2 }], ks(['c2', 'kB']), prev)
    expect(marked.remapped).toBe(true)
    expect(marked.hist[0].key).toBe('c2')
  })

  it("does not take the card that shifted into a thrown card's slot for it (endless deck)", () => {
    // onSwipe = ps.filter(x => x.id !== p.id).concat(next): the length holds, and
    // round 3 read P2 — merely shifted down — as P1 renamed: P2, P4, P6 never showed.
    const hist = P.mockyUgDeckHistory as (h: unknown[], k: unknown[], prev: Record<string, 1> | null) => { hist: { key: string }[]; remapped: boolean }
    const ks = (list: string[]) => list.map((key, index) => ({ key, index }))
    const prev = { kp1: 1 as const, kp2: 1 as const, kp3: 1 as const }
    const out = hist([{ key: 'kp1', index: 0, len: 3 }], ks(['kp2', 'kp3', 'kp4']), prev)
    expect(out.remapped).toBe(false)
    expect(out.hist).toEqual([])
    // A removal (shorter list) is plain history loss, as before.
    expect(hist([{ key: 'kp1', index: 0, len: 3 }], ks(['kp2', 'kp3']), prev).hist).toEqual([])
    // A key still present is kept untouched.
    const kept = [{ key: 'kp2', index: 1, len: 3 }]
    expect(hist(kept, ks(['kp1', 'kp2', 'kp3']), prev).hist).toEqual(kept)
  })

  it('reads no fixed English role description out on a page in another language', () => {
    expect(UiGesturesSource).not.toContain("'aria-roledescription':")
  })

})
