import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { VisualSource } from '../capabilities/snippets/Visual'
import { VISUAL_PLAY_BOUNDS, VISUAL_PLAY_ON_PAGE_SECTION, VISUAL_PLAY_SECTION, requestAsksForPlay, type VisualDoc, type VisualPlay } from './families'
import { normalPlay, playCount, playIssues, playPress, playReach, type PlayMachine } from './play'
import { checkVisualPlay } from './check'
import { findScreenVisuals } from './read'

/**
 * A playable diagram's machine: the strict reading a new screen is held to, the
 * tolerant one the component plays, and the two kept the same — the component's
 * is a string (snippets/Visual.ts), so it is run here from that very string.
 */

type Rect = { x: number; y: number; w: number; h: number }
type Bar = { F: number; button: number; rows: number; lines: number; statusH: number; top: number; h: number }
type Layout = { nodes: (Rect & { kind: string; tone?: number; item?: number; plain?: boolean; plate?: boolean; t?: { label?: string } })[]; H: number }

const lib = new Function(
  'React',
  `${VisualSource}\nreturn { Visual: Visual, clean: mockyVisualPlayClean, press: mockyVisualPlayPress, count: mockyVisualPlayCount, bar: mockyVisualPlayBar, anchors: mockyVisualPlayAnchors, layout: mockyVisualLayout, bounds: MOCKY_VISUAL_PLAY };`,
)(React) as {
  Visual: React.FC<Record<string, unknown>>
  clean: (raw: unknown, count: number) => PlayMachine | null
  press: (m: PlayMachine, at: number, k: number) => { at: number; says: string; refused: boolean }
  count: (family: string, doc: unknown) => number
  bar: (m: PlayMachine, W: number, H: number, floor?: { line?: number } | null) => Bar
  anchors: (lay: Layout, count: number) => (Rect | null)[]
  layout: (family: string, doc: unknown, W: number, H: number, opts?: Record<string, unknown>) => Layout
  bounds: unknown
}

/** An order: placed, paid, shipped, delivered — and it can be cancelled until it ships. */
const ORDER: VisualPlay = {
  start: 0,
  hint: 'Appuyez sur Payer pour commencer.',
  again: 'Recommencer',
  events: [
    { label: 'Payer', moves: [{ from: 0, to: 1, says: 'Le paiement est accepté.' }], refuse: 'Déjà payée : une commande ne se règle qu’une fois.' },
    { label: 'Expédier', moves: [{ from: 1, to: 2, says: 'Le colis quitte l’entrepôt.' }], refuse: 'Pas encore : rien ne part avant le paiement.' },
    { label: 'Livrer', moves: [{ from: 2, to: 3, says: 'Le colis est remis en main propre.' }], refuse: 'Pas encore : le colis n’est pas en route.' },
    { label: 'Annuler', moves: [{ from: 0, to: 4 }, { from: 1, to: 4, says: 'La commande est remboursée.' }], refuse: 'Trop tard : le colis est déjà parti.' },
  ],
}

const ITEMS = ['Commande', 'Payée', 'Expédiée', 'Livrée', 'Annulée'].map((label) => ({ label, detail: 'Une phrase courte.' }))
const DOC: VisualDoc = { title: 'La vie d’une commande', items: ITEMS, relations: [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 0, to: 4 }, { from: 1, to: 4 }], play: ORDER }

describe('a machine that holds together', () => {
  it('has no issue, and is played as written', () => {
    expect(playIssues(ORDER, 5)).toEqual([])
    const m = normalPlay(ORDER, 5)!
    expect(m.events.map((e) => e.label)).toEqual(['Payer', 'Expédier', 'Livrer', 'Annuler'])
    expect(playReach(m)).toEqual([0, 1, 2, 3, 4])
  })

  it('moves on an allowed press and refuses the others with their reason', () => {
    const m = normalPlay(ORDER, 5)!
    expect(playPress(m, 0, 0)).toEqual({ at: 1, says: 'Le paiement est accepté.', refused: false })
    expect(playPress(m, 0, 1)).toEqual({ at: 0, says: 'Pas encore : rien ne part avant le paiement.', refused: true })
    // Shipped: it can no longer be cancelled, and the machine says why.
    expect(playPress(m, 2, 3)).toEqual({ at: 2, says: 'Trop tard : le colis est déjà parti.', refused: true })
    // A press that names no event changes nothing.
    expect(playPress(m, 1, 9)).toEqual({ at: 1, says: '', refused: false })
  })

  it('needs no refusal on an event every state allows', () => {
    const everywhere: VisualPlay = { events: [{ label: 'Tourner', moves: [{ from: 0, to: 1 }, { from: 1, to: 2 }, { from: 2, to: 0 }] }] }
    expect(playIssues(everywhere, 3)).toEqual([])
  })
})

describe('a machine that does not', () => {
  const issues = (play: unknown, count = 5) => playIssues(play, count)
  it('names what is wrong, from a closed list', () => {
    expect(issues(null)).toEqual(['shape'])
    expect(issues({ events: 'none' })).toEqual(['shape'])
    expect(issues({ events: [] })).toEqual(['events'])
    expect(issues({ events: Array.from({ length: VISUAL_PLAY_BOUNDS.events + 1 }, (_, i) => ({ label: `E${i}`, moves: [{ from: 0, to: 1 }] })) })).toContain('events')
    expect(issues({ events: [{ label: ' ', moves: [{ from: 0, to: 1 }, { from: 1, to: 0 }] }] })).toEqual(['label'])
    expect(issues({ events: [{ label: 'Payer', moves: [] }] })).toEqual(['shape'])
  })

  it('refuses an index the family does not draw', () => {
    expect(issues({ events: [{ label: 'Payer', moves: [{ from: 0, to: 5 }] }] })).toEqual(['index'])
    expect(issues({ events: [{ label: 'Payer', moves: [{ from: 0.5, to: 1 }] }] })).toEqual(['index'])
    expect(issues({ start: 7, events: [{ label: 'Payer', moves: [{ from: 0, to: 1 }, { from: 1, to: 0 }] }] })).toEqual(['start'])
  })

  it('refuses an event that leads to two places from one state', () => {
    expect(issues({ events: [{ label: 'Payer', moves: [{ from: 0, to: 1 }, { from: 0, to: 2 }] }] })).toEqual(['twice'])
  })

  it('refuses a start nothing can leave, and a move from a state nothing reaches', () => {
    expect(issues({ start: 3, events: [{ label: 'Payer', moves: [{ from: 0, to: 1 }], refuse: 'Non.' }] })).toEqual(['stuck'])
    // 2 → 3 can never be pressed: nothing leads to 2.
    expect(issues({ events: [{ label: 'Payer', moves: [{ from: 0, to: 1 }], refuse: 'Non.' }, { label: 'Livrer', moves: [{ from: 2, to: 3 }], refuse: 'Non.' }] })).toEqual(['dead'])
  })

  it('refuses a button that can be refused and does not say why', () => {
    expect(issues({ events: [{ label: 'Payer', moves: [{ from: 0, to: 1 }] }] })).toEqual(['refuse'])
  })
})

describe('the tolerant reading', () => {
  it('keeps what holds and drops the rest', () => {
    const m = normalPlay(
      { start: 9, events: [{ label: '  Payer  ', moves: [{ from: 0, to: 1 }, { from: 0, to: 2 }, { from: 8, to: 1 }] }, { label: '', moves: [{ from: 0, to: 1 }] }, { label: 'Vide', moves: [{ from: 8, to: 9 }] }, 'x'] },
      3,
    )
    expect(m).toEqual({ start: 0, hint: '', again: '', events: [{ label: 'Payer', moves: [{ from: 0, to: 1, says: '' }], refuse: '' }] })
  })

  it('is null when nothing can be pressed', () => {
    expect(normalPlay({ events: [{ label: 'Payer', moves: [{ from: 1, to: 2 }] }] }, 3)).toBeNull()
    expect(normalPlay({ events: [{ label: 'Payer', moves: [{ from: 0, to: 1 }] }] }, 0)).toBeNull()
    expect(normalPlay(undefined, 3)).toBeNull()
  })

  it('is the component’s own, on one corpus', () => {
    const corpus: [unknown, number][] = [
      [ORDER, 5],
      [ORDER, 3], // a family that draws fewer items: the moves past it go
      [{ start: 2, events: [{ label: 'A', moves: [{ from: 2, to: 0, says: 'x'.repeat(400) }], refuse: 7 }] }, 4],
      [{ events: [{ label: 'L'.repeat(60), moves: [{ from: 1, to: 0 }, { from: 0, to: 1 }] }] }, 2],
      [{ events: Array.from({ length: 7 }, (_, i) => ({ label: `E${i}`, moves: [{ from: i % 3, to: (i + 1) % 3 }] })) }, 3],
      [{ events: [{ label: 'A', moves: Array.from({ length: 20 }, (_, i) => ({ from: i, to: 0 })) }] }, 20],
      [{ events: [] }, 3],
      [null, 3],
      [{ start: '0', events: [{ label: 'A', moves: [{ from: '0', to: 1 }, { from: 0, to: 1 }] }] }, 2],
    ]
    for (const [raw, count] of corpus) expect(lib.clean(raw, count)).toEqual(normalPlay(raw, count))
    const m = normalPlay(ORDER, 5)!
    for (let at = 0; at < 5; at++) for (let k = 0; k < 5; k++) expect(lib.press(m, at, k)).toEqual(playPress(m, at, k))
    expect(lib.bounds).toEqual(VISUAL_PLAY_BOUNDS)
  })

  it('counts the items the family draws, as the component does', () => {
    const many: VisualDoc = { items: Array.from({ length: 14 }, (_, i) => ({ label: i === 3 ? ' ' : `Étape ${i}` })) }
    for (const family of ['flow', 'cycle', 'steps', 'venn', 'nope']) expect(playCount(family, many)).toBe(lib.count(family, many))
    expect(playCount('cycle', many)).toBe(8)
  })
})

describe('the band under the drawing', () => {
  const m = normalPlay(ORDER, 5)!
  it('reserves the longest sentence, so a press never moves the buttons', () => {
    const wide = lib.bar(m, 1180, 620)
    expect(wide.lines).toBe(1)
    expect(wide.rows).toBe(1)
    const narrow = lib.bar(m, 220, 560)
    expect(narrow.lines).toBeGreaterThan(1)
    expect(narrow.rows).toBeGreaterThan(1)
    expect(narrow.h).toBe(narrow.top + narrow.statusH + Math.round(narrow.F * 0.6) + narrow.rows * narrow.button + (narrow.rows - 1) * Math.round(narrow.F * 0.6))
  })

  it('never sets its type under the page’s own floor', () => {
    expect(lib.bar(m, 600, 400).F).toBeGreaterThanOrEqual(11)
    expect(lib.bar(m, 600, 400, { line: 28 }).F).toBe(28)
  })
})

describe('the frame', () => {
  it('finds a place for every state of the families a path is drawn with', () => {
    for (const family of ['flow', 'cycle', 'decision-tree', 'chevrons', 'winding-road', 'switchback', 'bus-line', 'pipeline', 'conveyor', 'steps', 'timeline', 'train', 'ladder']) {
      const count = lib.count(family, DOC)
      const lay = lib.layout(family, DOC, 1180, 560)
      const anchors = lib.anchors(lay, count)
      expect(anchors.length, family).toBe(count)
      anchors.forEach((a, i) => {
        expect(a, `${family} item ${i}`).not.toBeNull()
        expect(a!.w, `${family} item ${i}`).toBeGreaterThan(0)
        expect(a!.h, `${family} item ${i}`).toBeGreaterThan(0)
      })
      // Two states never share one frame: pressing would show nothing move.
      const keys = new Set(anchors.map((a) => `${Math.round(a!.x)}:${Math.round(a!.y)}:${Math.round(a!.w)}:${Math.round(a!.h)}`))
      expect(keys.size, family).toBe(count)
      // The frame is round the state's own WORDS wherever a painted box holds
      // them; words set straight on the ground give way to the state's shape.
      anchors.forEach((a, i) => {
        const words = lay.nodes.find((nd) => (nd.item ?? nd.tone) === i && nd.t?.label === DOC.items[i].label && ['card', 'band', 'centre'].includes(nd.kind))
        if (!words || words.plain || words.plate) return
        expect(a!.x <= words.x + 0.5 && a!.y <= words.y + 0.5 && a!.x + a!.w >= words.x + words.w - 0.5 && a!.y + a!.h >= words.y + words.h - 0.5, `${family} item ${i}`).toBe(true)
      })
    }
  })

  it('never frames a title set in the centre in place of the first state', () => {
    // A cycle writes its title in a centre whose index is 0: the frame is round "Commande".
    const lay = lib.layout('cycle', DOC, 900, 560)
    const first = lib.anchors(lay, 5)[0]!
    const centre = lay.nodes.find((nd) => nd.kind === 'centre')!
    expect(centre.t?.label).toBe(DOC.title)
    expect(first.x === centre.x && first.y === centre.y).toBe(false)
  })
})

describe('<Visual> with a machine', () => {
  const html = (props: Record<string, unknown>) => renderToStaticMarkup(React.createElement(lib.Visual, { family: 'flow', width: 1180, height: 620, colors: ['#0f766e', '#f59e0b'], ink: '#111827', ground: '#ffffff', ...props }))

  it('draws the frame, the hint and one button per event', () => {
    const out = html({ doc: DOC })
    expect(out).toContain('data-mocky-visual-play="0"')
    expect(out).toContain('data-mocky-visual-play-frame')
    expect(out).toContain('Appuyez sur Payer pour commencer.')
    expect(out.match(/data-mocky-visual-event=/g)).toHaveLength(4)
    // Only what can happen from the start is open: paying and cancelling.
    expect(out.match(/data-open="true"/g)).toHaveLength(2)
    expect(out).toContain('role="status"')
    expect(out).toMatch(/<button[^>]*type="button"/)
  })

  it('draws the diagram in the box less the band, and the diagram alone without a machine', () => {
    const plain = html({ doc: { ...DOC, play: undefined } })
    expect(plain.includes('data-mocky-visual-play')).toBe(false)
    expect(plain.includes('<button')).toBe(false)
    const m = normalPlay(ORDER, 5)!
    const bar = lib.bar(m, 1180, 620)
    expect(html({ doc: DOC }).includes(`top:${620 - bar.h + bar.top}px`)).toBe(true)
  })

  it('draws the diagram alone inside a <Doc>: a document is a still (lib/visuals/usage.ts)', () => {
    // The page kit declares MockyDocContext before the visuals pack; here it is declared the same way.
    const inDoc = new Function('React', `var MockyDocContext = React.createContext(null);\n${VisualSource}\nreturn { Visual: Visual, Ctx: MockyDocContext };`)(React) as {
      Visual: React.FC<Record<string, unknown>>
      Ctx: React.Context<unknown>
    }
    const props = { family: 'flow', width: 1180, height: 620, colors: ['#0f766e', '#f59e0b'], ink: '#111827', ground: '#ffffff', doc: DOC }
    const onPaper = renderToStaticMarkup(React.createElement(inDoc.Ctx.Provider, { value: { id: 'a4' } }, React.createElement(inDoc.Visual, props)))
    expect(onPaper.includes('<button')).toBe(false)
    expect(onPaper.includes('data-mocky-visual-play')).toBe(false)
    expect(onPaper).toContain('Commande')
    // The same pack with no document around it still plays.
    expect(renderToStaticMarkup(React.createElement(inDoc.Visual, props))).toContain('data-mocky-visual-play="0"')
  })

  it('stays still when the machine cannot be played or the box is too short for it', () => {
    expect(html({ doc: { ...DOC, play: { events: [{ label: 'Payer', moves: [{ from: 9, to: 1 }] }] } } }).includes('<button')).toBe(false)
    expect(html({ doc: DOC, width: 520, height: 120 }).includes('<button')).toBe(false)
  })
})

describe('the post-generation check', () => {
  const screen = (play: string) => `export default function App() {
  return <Visual family="flow" doc={{ title: "Commande", items: [{ label: "Reçue" }, { label: "Payée" }, { label: "Livrée" }], ${play} }} />
}`

  it('leaves a sound machine alone', async () => {
    const code = screen('play: { events: [{ label: "Payer", moves: [{ from: 0, to: 1 }], refuse: "Déjà payée." }, { label: "Livrer", moves: [{ from: 1, to: 2 }], refuse: "Pas avant le paiement." }] }')
    expect(await checkVisualPlay(code)).toEqual({ code, removed: [] })
  })

  it('takes an unsound one off whole and keeps the diagram', async () => {
    const code = screen('play: { events: [{ label: "Payer", moves: [{ from: 0, to: 7 }], refuse: "Non." }] }')
    const out = await checkVisualPlay(code)
    expect(out.removed).toEqual(['index'])
    expect(out.code).not.toContain('play')
    const [v] = await findScreenVisuals(out.code)
    expect(v.doc?.items.map((i) => i.label)).toEqual(['Reçue', 'Payée', 'Livrée'])
  })

  it('reads the count off the family: a machine for more states than it draws goes', async () => {
    const items = Array.from({ length: 10 }, (_, i) => `{ label: "Étape ${i}" }`).join(', ')
    const moves = Array.from({ length: 9 }, (_, i) => `{ from: ${i}, to: ${i + 1} }`).join(', ')
    const code = `export default function App() {\n  return <Visual family="cycle" doc={{ items: [${items}], play: { events: [{ label: "Avancer", moves: [${moves}], refuse: "Fini." }] } }} />\n}`
    expect((await checkVisualPlay(code)).removed).toEqual(['index'])
  })

  it('never guesses at a machine it cannot read as data', async () => {
    const code = `const machine = makeMachine()\nexport default function App() {\n  return <Visual family="flow" doc={{ items: [{ label: "A" }, { label: "B" }], play: machine }} />\n}`
    expect(await checkVisualPlay(code)).toEqual({ code, removed: [] })
  })
})

describe('asking for one', () => {
  it('is read off the request, beside a word that asks for a diagram', () => {
    expect(requestAsksForPlay('un schéma jouable du parcours de commande')).toBe(true)
    expect(requestAsksForPlay('an interactive flowchart of the refund process')).toBe(true)
    expect(requestAsksForPlay('un site interactif pour une boulangerie')).toBe(false)
    expect(requestAsksForPlay('une documentation interactive')).toBe(false)
    expect(requestAsksForPlay('un schéma du parcours de commande')).toBe(false)
    expect(requestAsksForPlay('')).toBe(false)
  })

  it('needs only the play word on a Visual screen, which is a diagram already', () => {
    expect(requestAsksForPlay('le parcours d’une commande, jouable', true)).toBe(true)
    expect(requestAsksForPlay('le parcours d’une commande', true)).toBe(false)
  })

  it('states the bound the check holds', () => {
    expect(VISUAL_PLAY_SECTION).toContain(`two to ${VISUAL_PLAY_BOUNDS.events}`)
  })

  it('tells a web page its diagram is drawn once, by the kit, in the section’s colours', () => {
    // A landing page was told how to write a machine and nothing about who draws the diagram:
    // it drew one by hand, a second in a component of its own, and a slider under each.
    expect(VISUAL_PLAY_ON_PAGE_SECTION).toContain('ONE <Visual>')
    expect(VISUAL_PLAY_ON_PAGE_SECTION).toContain('no second drawing')
    expect(VISUAL_PLAY_ON_PAGE_SECTION).toContain('no custom component')
    expect(VISUAL_PLAY_ON_PAGE_SECTION).toContain('no slider')
    expect(VISUAL_PLAY_ON_PAGE_SECTION).toContain('`ground`')
  })
})
