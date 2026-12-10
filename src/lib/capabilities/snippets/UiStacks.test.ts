import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { parse } from '@babel/parser'
import {
  UiStacksSource,
  UI_STACKS_EXPORTS,
  UI_STACKS_COMPONENTS,
  ANIMATED_PRESENCE_LIST_EFFECTS,
  ANIMATED_TOASTER_POSITIONS,
  ANIMATED_TOAST_TONES,
  UI_STACKS_SCHEMES,
} from './UiStacks'
import { CAPABILITIES, CAPABILITY_MAP } from '../registry'
import { capabilitiesUsedBy, selectCapabilities } from '../select'

/**
 * The ui-stacks pack rendered by the real React, from the very string the
 * preview prepends. A server render runs no effect and measures nothing, so
 * what it shows is the pile drawn in flow — the first frame a capture keeps,
 * and the one that must never be empty.
 */
type C = React.FC<Record<string, unknown>>
interface Toast { id: string; title: unknown; description: unknown; tone: string; duration: number | null; v: number; action: unknown }
interface StackItem { y: number; scale: number; clip: number; faded: boolean; hidden: boolean; depth: number }
interface Pack {
  AnimatedPresenceList: C
  AnimatedNotifications: C
  AnimatedToaster: C
  animatedToast: ((m: unknown, o?: Record<string, unknown>) => string | null) & Record<string, (m: unknown, o?: Record<string, unknown>) => unknown> & { dismiss: (id?: string) => void }
  store: { list: Toast[]; subs: unknown[]; toasters: unknown[] }
  spring: (k: number, c: number) => { easing: string; ms: number }
  stack: (h: number[], expanded: boolean, o: Record<string, number>) => { items: StackItem[]; height: number }
  merge: (prev: string[], next: string[]) => string[]
  key: (item: unknown, i: number, itemKey?: unknown) => string
  assignKeys: (items: unknown[], prev: { item: unknown; key: string }[] | null, ids: WeakMap<object, string> | null, itemKey: unknown, contentOf: (it: unknown) => string | null, carry: boolean) => string[]
  contentKey: (it: unknown) => string | null
  rgb: (s: string) => { r: number; g: number; b: number; a: number } | null
  darkAt: (node: unknown) => boolean
  sideClass: (cls: unknown) => boolean
  fx: Record<string, unknown>
  focusIndex: (c: { label: string }[], want: { idx: number; label: string } | null) => number
  columnGap: (cls: unknown) => number | null
  prune: (d: Record<string, string>, sigs: Record<string, string>) => Record<string, string>
  noteSig: (it: unknown) => string
  noteKey: (it: unknown) => string | null
  positions: string[]
  tones: string[]
  schemes: string[]
}
const load = () =>
  new Function(
    'React',
    `${UiStacksSource}\nreturn { AnimatedPresenceList, AnimatedNotifications, AnimatedToaster, animatedToast, store: mockyUsToasts, spring: mockyUsSpring, stack: mockyUsStack, merge: mockyUsMerge, key: mockyUsKey, assignKeys: mockyUsAssignKeys, contentKey: mockyUsContentKey, rgb: mockyUsRgb, darkAt: mockyUsDarkAt, sideClass: mockyUsSideClass, fx: MOCKY_US_LIST_FX, focusIndex: mockyUsFocusIndex, columnGap: mockyUsColumnGap, prune: mockyUsPrune, noteSig: mockyUsNoteSig, noteKey: mockyUsNoteKey, positions: MOCKY_US_POSITIONS, tones: MOCKY_US_TONES, schemes: MOCKY_US_SCHEMES }`,
  )(React) as Pack
let pack = load()

const g = globalThis as Record<string, unknown>
const html = (Comp: C, props: Record<string, unknown> = {}, children?: unknown) =>
  renderToStaticMarkup(React.createElement(Comp, props, children as React.ReactNode))
/** A visible document: the pack decides to animate. */
function live(extra: Record<string, unknown> = {}) {
  g.window = { matchMedia: () => ({ matches: false }), ...extra }
  g.document = { hidden: false }
}
beforeEach(() => { pack = load() })
afterEach(() => {
  delete g.window
  delete g.document
})

const card = (name: string) => UI_STACKS_COMPONENTS.find((c) => c.name === name)!.description

describe('the pack as a whole', () => {
  it('has a card for every export and an export for every card', () => {
    expect(UI_STACKS_COMPONENTS.map((c) => c.name).sort()).toEqual([...UI_STACKS_EXPORTS].sort())
  })

  it('declares no top-level const, let or class, and every top-level name is an export or private', () => {
    // Parsed, not grepped: every pack shares one scope with the model's code,
    // and a top-level const that collides with the screen's own is a
    // SyntaxError that blanks the whole frame.
    const ast = parse(UiStacksSource, { sourceType: 'script' })
    const names: string[] = []
    for (const node of ast.program.body) {
      if (node.type === 'VariableDeclaration') {
        expect(node.kind, 'top-level declaration kind').toBe('var')
        for (const d of node.declarations) if (d.id.type === 'Identifier') names.push(d.id.name)
      } else if (node.type === 'FunctionDeclaration') names.push(node.id!.name)
      else expect(node.type, 'top-level statement').toBe('ExpressionStatement')
    }
    const exported = new Set<string>(UI_STACKS_EXPORTS)
    for (const n of names) expect(exported.has(n) || n.startsWith('mockyUs') || n.startsWith('MOCKY_US_'), n).toBe(true)
    for (const e of exported) expect(names, e).toContain(e)
  })

  it('has no export that another pack also exports', () => {
    for (const cap of CAPABILITIES) {
      if (cap.id === 'ui-stacks') continue
      const theirs = (cap.snippets ?? []).flatMap((s) => s.exports)
      for (const n of UI_STACKS_EXPORTS) expect(theirs, `${n} also in ${cap.id}`).not.toContain(n)
    }
  })

  it('needs no motion library, no network and no colour the capture cannot parse', () => {
    expect(CAPABILITY_MAP['ui-stacks'].requires ?? []).toEqual([])
    expect(UiStacksSource).not.toMatch(/window\.Motion|https?:\/\/|fetch\(|XMLHttpRequest|import /)
    // html2canvas throws on color(srgb …), which is what color-mix computes to.
    expect(UiStacksSource).not.toMatch(/color-mix|oklch|oklab/)
    // A negative spread is drawn by html2canvas as a hard box inside the card.
    expect(UiStacksSource).not.toMatch(/boxShadow: '[^']*px -\d/)
    expect(UiStacksSource).not.toContain('`')
  })

  it('keeps the card short, since it is paid on every screen that loads it', () => {
    const total = UI_STACKS_COMPONENTS.reduce((n, c) => n + c.name.length + c.signature.length + c.description.length, 0)
    expect(total).toBeLessThan(6500)
  })

  it('is found from every public name, written as a tag or called', () => {
    expect(capabilitiesUsedBy('<AnimatedPresenceList items={xs}>{(x) => <div />}</AnimatedPresenceList>')).toContain('ui-stacks')
    expect(capabilitiesUsedBy('<AnimatedNotifications items={xs} />')).toContain('ui-stacks')
    expect(capabilitiesUsedBy('<AnimatedToaster />')).toContain('ui-stacks')
    expect(capabilitiesUsedBy('onClick={() => animatedToast("Saved")}')).toContain('ui-stacks')
    expect(capabilitiesUsedBy('onClick={() => animatedToast.success("Saved")}')).toContain('ui-stacks')
  })

  it('is not loaded by a list component a screen names for itself', () => {
    // "AnimatedList" is what a model calls its own list: loaded by that name,
    // the pack's var would meet the screen's const — a fatal redeclaration.
    const own = 'const AnimatedList = ({ items }) => <ul>{items.map((i) => <li key={i}>{i}</li>)}</ul>; <AnimatedList items={xs} />'
    expect(capabilitiesUsedBy(own)).not.toContain('ui-stacks')
  })

  it('is selected by a brief that asks for the behaviour, and not by a word that is everywhere', () => {
    expect(selectCapabilities('Une todo list où les tâches glissent quand on les supprime')).toContain('ui-stacks')
    expect(selectCapabilities('A settings page with toast notifications on save')).toContain('ui-stacks')
    expect(selectCapabilities('Écran de verrouillage iPhone avec une pile de notifications')).toContain('ui-stacks')
    expect(selectCapabilities('Brunch menu: avocado toast, pancakes, coffee')).not.toContain('ui-stacks')
    expect(selectCapabilities("Carte du brunch : Toasts à l'avocat, French toast stack, jus pressés")).not.toContain('ui-stacks')
    expect(selectCapabilities('Kitchen appliance shop: kettles, a toaster oven, blenders')).not.toContain('ui-stacks')
    expect(selectCapabilities('Application réveil : faire sonner le réveil à 7 h')).not.toContain('ui-stacks')
    expect(selectCapabilities('Security dashboard with a live feed from each camera')).not.toContain('ui-stacks')
    expect(selectCapabilities('Wedding site with the toast messages from the best man')).not.toContain('ui-stacks')
    expect(selectCapabilities('Un formulaire qui affiche un toast de confirmation')).toContain('ui-stacks')
    expect(selectCapabilities('Admin dashboard with a notification bell and a cart')).not.toContain('ui-stacks')
    expect(selectCapabilities('Onboarding page with a checklist of three steps')).not.toContain('ui-stacks')
  })
})

describe('the closed vocabularies', () => {
  it('draws exactly the values it tells the model about', () => {
    expect(Object.keys(pack.fx).sort()).toEqual([...ANIMATED_PRESENCE_LIST_EFFECTS].sort())
    expect(pack.positions).toEqual([...ANIMATED_TOASTER_POSITIONS])
    expect(pack.tones).toEqual([...ANIMATED_TOAST_TONES])
    expect(pack.schemes).toEqual([...UI_STACKS_SCHEMES])
    for (const v of ANIMATED_PRESENCE_LIST_EFFECTS) expect(card('AnimatedPresenceList'), v).toContain(`"${v}"`)
    for (const v of ANIMATED_TOASTER_POSITIONS) expect(card('AnimatedToaster'), v).toContain(`"${v}"`)
    for (const v of ANIMATED_TOAST_TONES) expect(card('animatedToast'), v).toContain(`"${v}"`)
    for (const v of UI_STACKS_SCHEMES) expect(card('AnimatedNotifications'), v).toContain(`"${v}"`)
  })
})

describe('the pure helpers', () => {
  it('samples a spring that starts at 0, ends at 1, and overshoots only when underdamped', () => {
    const values = (e: string) => e.slice(7, -1).split(', ').map(Number)
    const soft = pack.spring(380, 34)
    const v = values(soft.easing)
    expect(v[0]).toBe(0)
    expect(v[v.length - 1]).toBe(1)
    expect(soft.ms).toBeGreaterThan(250)
    expect(soft.ms).toBeLessThan(1200)
    expect(Math.max(...values(pack.spring(520, 19).easing))).toBeGreaterThan(1.05)
    // Critically damped (c = 2√k): never past the target.
    expect(Math.max(...values(pack.spring(400, 40).easing))).toBeLessThanOrEqual(1.001)
    // Memoised: one string per spring, not one per render.
    expect(pack.spring(380, 34)).toBe(soft)
  })

  it('lays a collapsed pile out with every card behind bottom-aligned one peek further out', () => {
    const o = { peeks: 2, peek: 10, step: 0.05, max: Infinity, gap: 10 }
    const { items, height } = pack.stack([80, 60, 100, 50], false, o)
    expect(items[0]).toMatchObject({ y: 0, scale: 1, clip: 0, faded: false, hidden: false })
    // Far edge = y + h: 80 + 10, 80 + 20.
    expect(items[1].y + 60).toBe(90)
    expect(items[2].y + 100).toBe(100)
    // A card taller than the front one is clipped to it, or it shows above it.
    expect(items[2].clip).toBe(20)
    expect(items[1].clip).toBe(0)
    expect(items[2].scale).toBeCloseTo(0.9)
    expect(items.map((i) => i.faded)).toEqual([false, true, true, true])
    expect(items[3].hidden).toBe(true)
    expect(height).toBe(100)
  })

  it('lays an expanded pile out as a column, and hides what is past the limit', () => {
    const { items, height } = pack.stack([80, 60, 100, 50], true, { peeks: 2, peek: 10, step: 0.05, max: 3, gap: 12 })
    expect(items.map((i) => i.y)).toEqual([0, 92, 164, 276])
    expect(items.map((i) => i.hidden)).toEqual([false, false, false, true])
    expect(items.every((i) => i.scale === 1 && i.clip === 0 && !i.faded)).toBe(true)
    expect(height).toBe(80 + 12 + 60 + 12 + 100)
  })

  it('has no height when empty and one card tall with one card', () => {
    const o = { peeks: 2, peek: 10, step: 0.05, max: Infinity, gap: 10 }
    expect(pack.stack([], false, o).height).toBe(0)
    expect(pack.stack([64], false, o).height).toBe(64)
    expect(pack.stack([64], true, o).height).toBe(64)
  })

  it('keeps a removed key where it was, not at the end', () => {
    expect(pack.merge(['a', 'b', 'c', 'd'], ['a', 'c', 'd'])).toEqual(['a', 'b', 'c', 'd'])
    expect(pack.merge(['a', 'b', 'c'], ['a', 'b'])).toEqual(['a', 'b', 'c'])
    expect(pack.merge(['a', 'b', 'c'], ['n', 'a', 'c'])).toEqual(['n', 'a', 'b', 'c'])
    expect(pack.merge(['a', 'b', 'c'], ['c', 'b', 'a'])).toEqual(['c', 'b', 'a'])
    expect(pack.merge(['a', 'b'], [])).toEqual(['a', 'b'])
  })

  it('keys an item by what identifies it, and by its index only as a last resort', () => {
    expect(pack.key({ id: 7 }, 0)).toBe('7')
    expect(pack.key({ sku: 'x1', id: 9 }, 0, 'sku')).toBe('x1')
    expect(pack.key({ n: 3 }, 0, (it: { n: number }) => 'n' + it.n)).toBe('n3')
    expect(pack.key('milk', 0)).toBe('s:milk')
    expect(pack.key(null, 4)).toBe('i:4')
  })

  it('keys an object with no id by its name, so the exit plays on the row that left', () => {
    // A model's cart is { name, price }: index keys played the removal on the
    // LAST row and drew the next row's words twice while it collapsed.
    const cart = [{ name: 'Linen shirt', price: 59 }, { name: 'Wool scarf', price: 35 }, { name: 'Canvas tote', price: 24 }]
    const before = cart.map((it, i) => pack.key(it, i))
    const after = cart.filter((it) => it.name !== 'Wool scarf').map((it, i) => pack.key(it, i))
    expect(after).toEqual([before[0], before[2]])
    // Edited in place (ticked, a quantity changed), it is the same row.
    expect(pack.key({ text: 'Buy milk', done: true }, 0)).toBe(pack.key({ text: 'Buy milk', done: false }, 3))
    expect(pack.key({ title: 'no id' }, 4)).toBe('c:title:no id')
    // Nothing that names it: all its plain values, still never the index.
    expect(pack.key({ qty: 2, done: false, tags: ['x'] }, 1)).toBe('j:qty=2&done=false')
    expect(pack.key({ nested: { a: 1 } }, 6)).toBe('i:6')
  })

  // The list's own loop, render after render: the previous render's keys and
  // the same WeakMap, exactly as AnimatedPresenceList hands them over.
  const session = () => {
    const ids = new WeakMap<object, string>()
    let prev: { item: unknown; key: string }[] | null = null
    return (items: unknown[]) => {
      const keys = pack.assignKeys(items, prev, ids, undefined, pack.contentKey, true)
      prev = items.map((item, j) => ({ item, key: keys[j] }))
      return keys
    }
  }

  it('keeps a row’s key while its naming field is TYPED into', () => {
    // Keyed by its text, a to-do whose own input was edited left and came
    // back on every keystroke, and the focus hand-off spread one word typed
    // across the list, a letter per row.
    const next = session()
    let tasks = [{ text: 'Buy milk', done: false }, { text: 'Call mom', done: true }, { text: 'Fix the bike', done: false }]
    const first = next(tasks)
    for (const v of ['Buy milks', 'Buy milksx', 'Call mom', '']) {
      tasks = tasks.map((x, j) => (j === 0 ? { ...x, text: v } : x))
      expect(next(tasks)).toEqual(first)
    }
    // The page rebuilding every object each render, with an edit among them.
    const fresh = tasks.map((x, j) => ({ ...x, text: j === 2 ? 'Fix the car' : x.text }))
    expect(next(fresh)).toEqual(first)
    // Then typed into ANOTHER row, still rebuilt: the rows edited before are
    // found by what they said last time, so only the typed one is unmatched.
    let rebuilt = fresh
    for (const v of ['Call mo', 'Call m', 'Call']) {
      rebuilt = rebuilt.map((x, j) => ({ ...x, text: j === 1 ? v : x.text }))
      expect(next(rebuilt)).toEqual(first)
    }
  })

  it('still plays the exit on the row that left, and the entrance on the row that came', () => {
    const next = session()
    const cart = [{ name: 'Linen shirt' }, { name: 'Wool scarf' }, { name: 'Canvas tote' }]
    const k = next(cart)
    expect(next(cart.filter((_, j) => j !== 1))).toEqual([k[0], k[2]])
    // A rebuilt array (fresh objects) finds its rows by their words.
    expect(next([{ name: 'Linen shirt' }, { name: 'Canvas tote' }])).toEqual([k[0], k[2]])
    // A new row in the middle is new; its neighbours keep theirs.
    const now = next([{ name: 'Linen shirt' }, { name: 'Socks' }, { name: 'Canvas tote' }])
    expect(now[0]).toBe(k[0])
    expect(now[2]).toBe(k[2])
    expect(k).not.toContain(now[1])
    // A length change never carries a key: a removal plus a replacement is
    // read as what it is.
    const after = next([{ name: 'Hat' }, { name: 'Canvas tote' }])
    expect(after[1]).toBe(k[2])
    expect([...k, now[1]]).not.toContain(after[0])
  })

  it('keeps a STRING row’s key while it is typed into, and still plays its exit', () => {
    // Keyed by its own value, a poll option re-keyed on every keystroke and
    // "abc" typed into the first one landed a letter per row.
    const next = session()
    let options = ['Pizza', 'Sushi', 'Tacos']
    const first = next(options)
    expect(first).toEqual(['s:Pizza', 's:Sushi', 's:Tacos'])
    for (const v of ['Pizzaa', 'Pizzaab', 'Pizzaabc', '']) {
      options = options.map((x, j) => (j === 0 ? v : x))
      expect(next(options)).toEqual(first)
      // A render that changes nothing keeps them too: a value is its identity.
      expect(next(options.slice())).toEqual(first)
    }
    // Removing one still removes THAT one, the others keep theirs.
    expect(next([options[0], options[2]])).toEqual([first[0], first[2]])
    // A new value is a new row.
    const added = next([options[0], 'Ramen', options[2]])
    expect(added[0]).toBe(first[0])
    expect(added[2]).toBe(first[2])
    expect(first).not.toContain(added[1])
    // Duplicates stay apart, each where it was.
    const dup = session()
    const d = dup(['x', 'x', 'y'])
    expect(new Set(d).size).toBe(3)
    expect(dup(['x', 'x', 'y'])).toEqual(d)
    expect(dup(['x', 'y'])).toEqual([d[0], d[2]])
  })

  it('keeps a STRING row’s key when its old value is still another row’s', () => {
    // "Add option" pressed twice pushes '' twice; typed into the first blank,
    // the row was re-keyed because '' was still in the list (the other blank),
    // and "No" landed as "N" in one row and "o" in the next.
    const blanks = session()
    const b0 = blanks(['Yes', '', ''])
    expect(b0).toEqual(['s:Yes', 's:', 's:~'])
    for (const v of ['N', 'No']) expect(blanks(['Yes', v, ''])).toEqual(b0)
    // The second blank, typed into while the first is still blank.
    const b2 = session()
    const k2 = b2(['Yes', '', ''])
    for (const v of ['M', 'Ma']) expect(b2(['Yes', '', v])).toEqual(k2)
    // A row typed INTO another row's value, then past it.
    const next = session()
    const first = next(['Pizza', 'Sushi', 'Tacos'])
    for (const v of ['Tacos', 'Tacosx']) expect(next([v, 'Sushi', 'Tacos'])).toEqual(first)
    // A value that MOVED still takes its key along, and the row edited stays put.
    const m = session()
    const mk = m(['a', 'b', 'c'])
    expect(m(['b', 'a', 'cx'])).toEqual([mk[1], mk[0], mk[2]])
  })

  it('swaps a whole id-less list for another as exits and entrances, not as words changing in place', () => {
    // A tab from Fruit to Vegetables over { name, price }: carried index by
    // index, the words swapped under the old keys and nothing animated.
    const next = session()
    const fruit = next([{ name: 'Apple', price: 1 }, { name: 'Banana', price: 3 }, { name: 'Cherry', price: 2 }])
    const veg = next([{ name: 'Carrot', price: 1 }, { name: 'Leek', price: 3 }, { name: 'Potato', price: 2 }])
    for (const k of veg) expect(fruit).not.toContain(k)
    expect(veg).toEqual(['c:name:Carrot', 'c:name:Leek', 'c:name:Potato'])
    // The same for strings.
    const s = session()
    const a = s(['red', 'green', 'blue'])
    const b = s(['one', 'two', 'three'])
    for (const k of b) expect(a).not.toContain(k)
    // One row edited in a rebuilt list of four is still an edit.
    const e = session()
    const k4 = e([{ name: 'a' }, { name: 'b' }, { name: 'c' }, { name: 'd' }])
    expect(e([{ name: 'a' }, { name: 'bx' }, { name: 'c' }, { name: 'd' }])).toEqual(k4)
  })

  it('never lets a row edited into its neighbour’s words take that neighbour’s key', () => {
    const next = session()
    let rows = [{ text: 'a' }, { text: 'b' }]
    const k = next(rows)
    rows = [{ ...rows[0], text: 'b' }, rows[1]]
    const after = next(rows)
    expect(after[1]).toBe(k[1])
    expect(after[0]).not.toBe(k[1])
    expect(new Set(after).size).toBe(2)
  })

  it('tells a row or a grid from a column by its classes, before any style exists', () => {
    expect(pack.sideClass('mt-4 flex flex-wrap gap-2')).toBe(true)
    expect(pack.sideClass('inline-flex gap-1')).toBe(true)
    expect(pack.sideClass('grid grid-cols-3 gap-4')).toBe(true)
    expect(pack.sideClass('flex flex-col gap-2')).toBe(false)
    expect(pack.sideClass('grid gap-2')).toBe(false)
    expect(pack.sideClass('grid grid-cols-1 gap-2')).toBe(false)
    expect(pack.sideClass('mt-5 space-y-2')).toBe(false)
    // A responsive class is the measurement's to settle, not the guess's.
    expect(pack.sideClass('md:flex')).toBe(false)
    expect(pack.sideClass(undefined)).toBe(false)
  })

  it('hands focus to the same control of the neighbour: same name, then same rank, then the first', () => {
    const row = [{ label: 'Mark as done' }, { label: 'Edit' }, { label: 'Delete' }]
    // Delete pressed three times deletes three rows, it does not toggle three checkboxes.
    expect(pack.focusIndex(row, { idx: 1, label: 'Delete' })).toBe(2)
    // The checkbox's name changes with its state: its rank still finds it.
    expect(pack.focusIndex(row, { idx: 0, label: 'Mark as not done' })).toBe(0)
    // A shorter neighbour: the nearest rank it has.
    expect(pack.focusIndex([{ label: 'Open' }], { idx: 2, label: 'Delete' })).toBe(0)
    expect(pack.focusIndex(row, null)).toBe(0)
    expect(pack.focusIndex([], { idx: 0, label: 'x' })).toBe(-1)
  })

  it('reads a column’s own spacing off its classes, base classes only', () => {
    expect(pack.columnGap('flex flex-col gap-3')).toBe(12)
    expect(pack.columnGap('mt-5 space-y-2')).toBe(8)
    expect(pack.columnGap('grid gap-y-1.5')).toBe(6)
    expect(pack.columnGap('flex flex-col gap-px')).toBe(1)
    expect(pack.columnGap('flex flex-col gap-[18px]')).toBe(18)
    expect(pack.columnGap('space-y-[1.5rem]')).toBe(24)
    expect(pack.columnGap('md:gap-6 p-4')).toBeNull()
    expect(pack.columnGap('gap-x-4')).toBeNull()
    expect(pack.columnGap(undefined)).toBeNull()
    // A divide-y column is spaced by its dividers and the rows' own padding.
    expect(pack.columnGap('mt-3 divide-y divide-slate-200 border-y')).toBe(0)
    expect(pack.columnGap('divide-y-2')).toBe(0)
    expect(pack.columnGap('divide-y gap-2')).toBe(8)
    expect(pack.columnGap('divide-slate-200')).toBeNull()
  })

  it('forgets a dismissed card once its key is gone, and never because its clock moved', () => {
    const d = { '3': 'Note 3|Body' }
    // Still there, same words: still hidden — and the same object back, so no re-render.
    expect(pack.prune(d, { '3': 'Note 3|Body' })).toBe(d)
    // The page dropped it: forgotten, so a new note re-using id 3 shows.
    expect(pack.prune(d, { '1': 'x' })).toEqual({})
    // A content key that now says other words is another notification.
    expect(pack.prune(d, { '3': 'Fresh 3|New one' })).toEqual({})
    // An id the page gave is authoritative: its signature is constant.
    const byId = { a: '#id' }
    expect(pack.prune(byId, { a: '#id', b: '#id' })).toBe(byId)
    // A lock screen re-rendering "2 min" as "3 min" is the same notification.
    const n = { title: 'Léa', body: 'On se voit ?', time: '2 min', icon: '💬' }
    expect(pack.noteSig({ ...n, time: '3 min' })).toBe(pack.noteSig(n))
    expect(pack.noteKey({ ...n, time: '3 min' })).toBe(pack.noteKey(n))
  })

  it('keys a notification with no id by what it says, never by its index', () => {
    const a = { title: 'Léa', body: 'On se voit ?', time: '2 min' }
    expect(pack.noteKey(a)).toBe('c:' + pack.noteSig(a))
    expect(pack.noteKey({ ...a })).toBe(pack.noteKey(a))
    expect(pack.noteKey({ id: 4, title: 'x' })).toBeNull()
    expect(pack.noteSig({ title: React.createElement('b', null, 'Bold') })).toContain('Bold')
  })

  it('reads both ways a browser writes a colour', () => {
    expect(pack.rgb('rgb(10, 20, 30)')).toEqual({ r: 10, g: 20, b: 30, a: 1 })
    expect(pack.rgb('rgba(0, 0, 0, 0)')).toEqual({ r: 0, g: 0, b: 0, a: 0 })
    expect(pack.rgb('rgb(1 2 3 / 0.5)')).toEqual({ r: 1, g: 2, b: 3, a: 0.5 })
    expect(pack.rgb('color(srgb 1 0 0)')).toBeNull()
  })
})

const todos = [
  { id: 1, text: 'Review the proposal' },
  { id: 2, text: 'Book the venue' },
  { id: 3, text: 'Send the invoices' },
]
const row = (t: { text: string }) => React.createElement('div', { className: 'row' }, t.text)

describe('AnimatedPresenceList, first frame', () => {
  for (const [label, win] of [['animating', {}], ['Sans animation', { __mockyAnimations: false }], ['a capture', { __mockyStill: true }]] as const) {
    it(`draws every row, readable, ${label}`, () => {
      live(win)
      const out = html(pack.AnimatedPresenceList, { items: todos, className: 'mt-4', 'aria-label': 'Tasks' }, row)
      for (const t of todos) expect(out).toContain(t.text)
      expect(out).toMatch(/^<ul class="mt-4" aria-label="Tasks" style="row-gap:0">/)
      expect(out.match(/<li /g)).toHaveLength(3)
      expect(out).not.toMatch(/opacity:0|[;"]height:0/)
    })
  }

  it('draws with no window at all, as a server render does', () => {
    const out = html(pack.AnimatedPresenceList, { items: todos, gap: 12 }, row)
    expect(out).toContain('Send the invoices')
    // The gap is above every row but the first.
    expect(out.match(/padding-top:12px/g)).toHaveLength(2)
    expect(out).toContain('padding-top:0')
  })

  it('leaves the spacing of a row of chips to its own gap class', () => {
    // A model that writes flex flex-wrap gap-2 and forgets gap={0} must not
    // get every chip but the first pushed down by the vertical gap.
    const out = html(pack.AnimatedPresenceList, { items: todos, as: 'div', className: 'flex flex-wrap gap-2' }, row)
    expect(out).not.toMatch(/padding-top:[1-9]/)
    for (const t of todos) expect(out).toContain(t.text)
  })

  it('takes a column’s class gap as its rows’ spacing, and zeroes it on the container', () => {
    // flex-col gap-3 used to give 8 (prop) + 12 (class) = 20 px, and the 12
    // belonged to no row: it snapped shut when a removed row unmounted.
    const out = html(pack.AnimatedPresenceList, { items: todos, className: 'flex flex-col gap-3', style: { color: 'red' } }, row)
    expect(out).toMatch(/^<ul class="flex flex-col gap-3" style="color:red;row-gap:0">/)
    expect(out.match(/padding-top:12px/g)).toHaveLength(2)
    expect(out.match(/margin-top:0;min-height:0;flex-shrink:0/g)).toHaveLength(3)
    // space-y-*: the same, its margins zeroed on every row.
    expect(html(pack.AnimatedPresenceList, { items: todos, className: 'space-y-4' }, row).match(/padding-top:16px/g)).toHaveLength(2)
    // An explicit gap prop still wins.
    expect(html(pack.AnimatedPresenceList, { items: todos, className: 'flex flex-col gap-3', gap: 4 }, row).match(/padding-top:4px/g)).toHaveLength(2)
  })

  it('turns a returned <li> into a <div>, keeping its classes, so no list item sits in a list item', () => {
    live()
    const out = html(pack.AnimatedPresenceList, { items: todos }, (t: { text: string }) => React.createElement('li', { className: 'card' }, t.text))
    expect(out).not.toMatch(/<li[^>]*>(?:(?!<\/li>).)*<li/)
    expect(out).toContain('<div class="card">Review the proposal</div>')
  })

  it('draws divs when asked for a div, and plain strings without a render function', () => {
    const out = html(pack.AnimatedPresenceList, { items: ['milk', 'eggs'], as: 'div' })
    expect(out).toMatch(/^<div style="row-gap:0"><div data-mocky-key="s:milk"/)
    expect(out).toContain('eggs')
  })

  it('shows the empty state when there is nothing', () => {
    live()
    expect(html(pack.AnimatedPresenceList, { items: [], empty: React.createElement('p', null, 'All done') }, row)).toContain('All done')
  })

  it('keeps two items with the same id apart', () => {
    const out = html(pack.AnimatedPresenceList, { items: [{ id: 1, text: 'a' }, { id: 1, text: 'b' }] }, row)
    expect(out).toContain('data-mocky-key="1"')
    expect(out).toContain('data-mocky-key="1~"')
  })

  it('takes AnimatePresence-style keyed elements as its rows, and prefers them to items', () => {
    // The shape an "exit animation" brief invites drew an EMPTY list.
    const kids = [React.createElement('div', { key: 'a', className: 'r' }, 'Row a'), React.createElement('div', { key: 'b', className: 'r' }, 'Row b')]
    for (const anim of [true, false]) {
      if (anim) live(); else live({ __mockyAnimations: false })
      const out = html(pack.AnimatedPresenceList, {}, kids)
      expect(out).toContain('<div class="r">Row a</div>')
      expect(out).toContain('<div class="r">Row b</div>')
      expect(out).toMatch(/data-mocky-key="k:[^"]*a"/)
    }
    const both = html(pack.AnimatedPresenceList, { items: [{ id: 1, text: 'x' }] }, kids)
    expect(both).toContain('Row a')
    expect(both).toContain('Row b')
  })

  it('pads nothing inside a divide-y list’s dividers by default', () => {
    const out = html(pack.AnimatedPresenceList, { items: [{ id: 1 }, { id: 2 }], className: 'divide-y divide-slate-200' }, row)
    expect(out).not.toMatch(/padding-top:[1-9]/)
  })
})

describe('reading the page’s scheme', () => {
  // A fake tree: each node's computed style, and the transitions running on it.
  type Fake = { nodeType: 1; parentElement: Fake | null; cs: Record<string, string>; anims?: unknown[] }
  const el = (cs: Record<string, string>, parent: Fake | null, anims?: unknown[]): Fake =>
    ({ nodeType: 1, parentElement: parent, cs: { backgroundColor: 'rgba(0, 0, 0, 0)', backgroundImage: 'none', ...cs }, anims })
  const transition = (prop: string, key: string, from: string, to: string) => ({
    transitionProperty: prop,
    effect: { getKeyframes: () => [{ offset: 0, [key]: from }, { offset: 1, [key]: to }] },
  })
  const withDom = (fn: () => void) => {
    g.window = { getComputedStyle: (n: Fake) => n.cs }
    try { fn() } finally { delete g.window }
  }
  const gettable = (n: Fake) => Object.assign(n, { getAnimations: () => n.anims ?? [] })

  it('reads where a transition is GOING, not where it is', () => {
    // "Sans animation" gives every property a 0.01 ms transition: when the
    // Tailwind runtime styles a text-white page, it still computes black for
    // two frames, and the pile was painted light on a black page meanwhile.
    withDom(() => {
      const main = gettable(el({ color: 'rgb(0, 0, 0)', backgroundImage: 'radial-gradient(red, blue)' }, null, [transition('color', 'color', 'rgb(0, 0, 0)', 'rgb(255, 255, 255)')]))
      const pile = gettable(el({ color: 'rgb(0, 0, 0)' }, main))
      expect(pack.darkAt(pile)).toBe(true)
      const page = gettable(el({ color: 'rgb(0, 0, 0)' }, null, [transition('background-color', 'backgroundColor', 'rgba(0, 0, 0, 0)', 'rgb(10, 10, 12)')]))
      expect(pack.darkAt(gettable(el({ color: 'rgb(0, 0, 0)' }, page)))).toBe(true)
      // A transition on another property says nothing about the colour.
      const other = gettable(el({ color: 'rgb(0, 0, 0)' }, null, [transition('opacity', 'opacity', '0', '1')]))
      expect(pack.darkAt(gettable(el({ color: 'rgb(0, 0, 0)' }, other)))).toBe(false)
    })
  })

  it('still reads a settled page, and a browser with no getAnimations', () => {
    withDom(() => {
      const dark = el({ color: 'rgb(255, 255, 255)', backgroundColor: 'rgb(10, 10, 12)' }, null)
      expect(pack.darkAt(el({ color: 'rgb(255, 255, 255)' }, dark))).toBe(true)
      const light = el({ color: 'rgb(20, 20, 20)', backgroundColor: 'rgb(255, 255, 255)' }, null)
      expect(pack.darkAt(el({ color: 'rgb(20, 20, 20)' }, light))).toBe(false)
      // A child that sets its OWN colour is not read through its parent's transition.
      const fading = gettable(el({ color: 'rgb(0, 0, 0)', backgroundImage: 'url(x.jpg)' }, null, [transition('color', 'color', 'rgb(0, 0, 0)', 'rgb(255, 255, 255)')]))
      expect(pack.darkAt(gettable(el({ color: 'rgb(30, 30, 30)' }, fading)))).toBe(false)
    })
  })
})

const notes = [
  { id: 'n1', icon: '💬', color: '#22c55e', title: 'Léa', body: 'On se voit à 19 h ?', time: '2 min' },
  { id: 'n2', icon: 'M', title: 'Mail', body: 'Invoice #2207', time: '1 h' },
  { id: 'n3', icon: '/api/images/x.png', title: 'Photos', body: 'A new memory', time: '3 h' },
]

describe('AnimatedNotifications, first frame', () => {
  it('draws the front card in flow with its words visible, and the others behind it, hidden', () => {
    live()
    const out = html(pack.AnimatedNotifications, { items: notes, title: 'Notifications', className: 'w-96' })
    expect(out).toMatch(/^<section class="w-96" aria-label="Notifications"/)
    expect(out).toContain('Show all (3)')
    expect(out).toContain('aria-expanded="false"')
    const cards = out.split('<li ').slice(1)
    expect(cards).toHaveLength(3)
    // Front: in flow, interactive, words shown.
    expect(cards[0]).toContain('position:relative')
    expect(cards[0]).toContain('data-mocky-stack="front"')
    expect(cards[0]).toMatch(/<div style="opacity:1/)
    expect(cards[0]).toContain('On se voit à 19 h ?')
    // Behind: peeking, words hidden and out of the tab order.
    expect(cards[1]).toContain('translateY(10px) scale(0.95)')
    expect(cards[2]).toContain('translateY(20px) scale(0.9)')
    expect(cards[1]).toContain('inert=""')
    expect(cards[1]).toMatch(/<div[^>]*style="opacity:0/)
    // The list leaves room for the peeks.
    expect(out).toContain('padding-bottom:20px')
  })

  it('gives the card a real button that says it spreads the pile, and none once spread with nothing to open', () => {
    // A focusable <li> with a key handler told a screen reader nothing.
    const out = html(pack.AnimatedNotifications, { items: notes })
    const cards = out.split('<li ').slice(1)
    expect(cards[0]).toMatch(/<button type="button" class="mocky-us-hit mocky-us-btn" data-mocky-hit="" aria-label="Léa, On se voit à 19 h \?, 2 min" aria-expanded="false"/)
    expect(cards[0]).not.toContain('tabindex="0" aria-label="Léa')
    expect(cards[1]).not.toContain('data-mocky-hit')
    expect(html(pack.AnimatedNotifications, { items: notes, defaultExpanded: true })).not.toContain('data-mocky-hit')
    // With something to open, every spread card is a button — with no aria-expanded.
    const open = html(pack.AnimatedNotifications, { items: notes, defaultExpanded: true, onOpen: () => {} })
    expect(open.match(/data-mocky-hit=""/g)).toHaveLength(3)
    expect(open).not.toMatch(/data-mocky-hit="" aria-label="[^"]*" aria-expanded/)
  })

  it('draws every card readable when opened, and in the page language', () => {
    const out = html(pack.AnimatedNotifications, { items: notes, defaultExpanded: true, labels: { collapse: 'Réduire', dismiss: 'Ignorer' } })
    expect(out).toContain('Réduire')
    expect(out).toContain('aria-label="Ignorer"')
    expect(out).not.toContain('inert')
    for (const n of notes) expect(out).toContain(n.body)
    expect(out.match(/data-mocky-stack="front"/g)).toHaveLength(3)
  })

  it('draws an emoji tile, a letter tile and a picture', () => {
    const out = html(pack.AnimatedNotifications, { items: notes })
    expect(out).toContain('background:#22c55e')
    expect(out).toContain('src="/api/images/x.png"')
    expect(out).toContain('>M</span>')
  })

  it('carries an in-flow width floor that never overflows a narrower box', () => {
    // Every measured card is in one grid cell, but a card's title is clipped
    // with an ellipsis, so its narrowest is an icon and three letters: in a
    // shrink-to-fit parent the pile took exactly that.
    const out = html(pack.AnimatedNotifications, { items: notes })
    expect(out).toMatch(/<div aria-hidden="true" data-mocky-us-sizer="" style="width:288px;max-width:100%;height:0;overflow:hidden;visibility:hidden/)
    expect(html(pack.AnimatedNotifications, { items: [] })).toContain('data-mocky-us-sizer')
  })

  it('lays a measured pile out in one grid cell, never as absolute cards that give it no width', () => {
    const body = UiStacksSource.slice(UiStacksSource.indexOf('var mockyUsStackView'), UiStacksSource.indexOf('/* ===== AnimatedPresenceList'))
    expect(body).toMatch(/if \(measured\) \{\s*style\.position = 'relative';[^}]*style\.gridArea = '1 \/ 1'/)
    expect(body).toContain("lstyle.display = 'grid'")
    expect(body).toContain("lstyle.gridTemplateRows = '100%'")
  })

  it('needs no toggle for one card, and draws nothing broken for none', () => {
    expect(html(pack.AnimatedNotifications, { items: [notes[0]] })).not.toContain('Show all')
    expect(html(pack.AnimatedNotifications, { items: [], empty: React.createElement('p', null, 'No notifications') })).toContain('No notifications')
  })

  it('draws no blurred shadow in a capture frame, where html2canvas paints it over the card', () => {
    live({ __mockyStill: true })
    const out = html(pack.AnimatedNotifications, { items: notes })
    expect(out).toContain('box-shadow:none')
    expect(out).toContain('On se voit à 19 h ?')
  })

  it('reads the same with animations off', () => {
    live({ __mockyAnimations: false })
    const out = html(pack.AnimatedNotifications, { items: notes, scheme: 'dark' })
    expect(out).toContain('On se voit à 19 h ?')
    // The palette is variables on the root, so the page can repaint it.
    expect(out).toContain('--mocky-us-card:#2a2a2f')
    expect(out).toContain('background:var(--mocky-us-card)')
  })
})

describe('animatedToast', () => {
  it('queues toasts before any toaster exists, newest first, and never throws', () => {
    const a = pack.animatedToast('Copied')
    const b = pack.animatedToast({ title: 'Saved', description: 'All good', type: 'success' })
    expect(a).toBeTruthy()
    expect(pack.store.list.map((t) => t.id)).toEqual([b, a])
    expect(pack.store.list[0].tone).toBe('success')
    expect(pack.store.list[1].tone).toBe('neutral')
    expect(() => pack.animatedToast(undefined)).not.toThrow()
    expect(() => pack.animatedToast.dismiss('nope')).not.toThrow()
  })

  it('updates a toast in place when called again with its id', () => {
    const id = pack.animatedToast.loading('Saving…')
    expect(pack.store.list[0]).toMatchObject({ tone: 'loading', duration: Infinity, v: 0 })
    pack.animatedToast({ id, tone: 'success', title: 'Saved' })
    expect(pack.store.list).toHaveLength(1)
    expect(pack.store.list[0]).toMatchObject({ id, tone: 'success', title: 'Saved', duration: null, v: 1 })
  })

  it('has a shortcut per tone, refuses a tone it does not draw, and dismisses', () => {
    for (const tone of ['success', 'error', 'warning', 'info', 'loading']) {
      pack.animatedToast[tone]('x')
      expect(pack.store.list[0].tone).toBe(tone)
    }
    pack.animatedToast('y', { tone: 'celebration' })
    expect(pack.store.list[0].tone).toBe('neutral')
    const id = pack.store.list[0].id
    pack.animatedToast.dismiss(id)
    expect(pack.store.list.find((t) => t.id === id)).toBeUndefined()
    pack.animatedToast.dismiss()
    expect(pack.store.list).toHaveLength(0)
  })

  it('calls a toast’s onDismiss when it goes, and keeps an action only with a label', () => {
    let gone = ''
    const id = pack.animatedToast({ title: 'x', onDismiss: (i: string) => { gone = i }, action: { onClick: () => {} } })!
    expect(pack.store.list[0].action).toBeNull()
    pack.animatedToast.dismiss(id)
    expect(gone).toBe(id)
  })
})

describe('AnimatedToaster, first frame', () => {
  it('draws the queued toasts in a polite live region, front one readable', () => {
    pack.animatedToast('First')
    pack.animatedToast({ title: 'Payment failed', description: 'Card declined', tone: 'error', action: { label: 'Retry', onClick: () => {} } })
    live()
    const out = html(pack.AnimatedToaster, { position: 'top-center', labels: { region: 'Alertes', dismiss: 'Fermer' } })
    expect(out).toMatch(/^<section aria-label="Alertes"/)
    expect(out).toContain('position:fixed')
    expect(out).toContain('left:50%')
    expect(out).toContain('top:24px')
    expect(out).toContain('aria-live="polite"')
    expect(out).toContain('Payment failed')
    expect(out).toContain('Retry')
    expect(out).toContain('aria-label="Fermer"')
    // The error tone's colour on its icon, never on the words.
    expect(out).toContain('color:var(--mocky-us-error)')
    expect(out).toContain('--mocky-us-error:#dc2626')
  })

  it('keeps a toast past max out of sight, out of the tab order and away from readers, even spread', () => {
    for (let i = 1; i <= 5; i++) pack.animatedToast('Toast ' + i)
    const out = html(pack.AnimatedToaster, { expand: true, max: 3 })
    const cards = out.split('<li ').slice(1)
    expect(cards).toHaveLength(5)
    for (const c of cards.slice(0, 3)) { expect(c).not.toContain('aria-hidden="true" data-mocky-stack'); expect(c).toContain('tabindex="0"') }
    for (const c of cards.slice(3)) {
      expect(c).toContain('display:none')
      expect(c).toContain('aria-hidden="true"')
      expect(c).toContain('inert=""')
      expect(c).not.toContain('tabindex="0"')
    }
  })

  it('falls back to the default corner and draws an empty region with nothing queued', () => {
    const out = html(pack.AnimatedToaster, { position: 'middle' })
    expect(out).toContain('bottom:24px')
    expect(out).toContain('right:24px')
    expect(out).toContain('<ol')
    expect(out).not.toContain('<li')
  })

  it('draws in place on a server render even where a portal exists, and portals once mounted', () => {
    // A server render cannot portal, and it is the first frame a capture keeps.
    const portals: unknown[] = []
    live()
    ;(g.document as Record<string, unknown>).body = {}
    g.ReactDOM = { createPortal: (n: unknown) => { portals.push(n); return n } }
    try {
      pack.animatedToast('Saved')
      const out = html(pack.AnimatedToaster, {})
      expect(out).toMatch(/^<section aria-label="Notifications"/)
      expect(out).toContain('Saved')
      expect(portals).toHaveLength(0)
    } finally { delete g.ReactDOM }
    const body = UiStacksSource.slice(UiStacksSource.indexOf('var AnimatedToaster = function'))
    expect(body).toMatch(/var portal = host\[0\] && [^;]*ReactDOM\.createPortal/)
    expect(body).toContain('ReactDOM.createPortal(out, document.body)')
  })

  it('calls every hook before it decides to draw nothing', () => {
    // A second toaster steps aside by returning null; if that return came
    // before a hook, the next render would call fewer hooks than the last.
    const body = UiStacksSource.slice(UiStacksSource.indexOf('var AnimatedToaster = function'))
    const guard = body.indexOf('if (!mine) return null')
    const lastHook = Math.max(body.lastIndexOf('React.use', guard), body.lastIndexOf('mockyUsLayout(', guard))
    expect(guard).toBeGreaterThan(0)
    expect(lastHook).toBeLessThan(guard)
  })
})
