/**
 * The machine of a playable diagram (`doc.play`), read with no model.
 *
 * Two readings of the same literal, on purpose. `normalPlay` is the TOLERANT
 * one and the component's own (`mockyVisualPlayClean` in snippets/Visual.ts is
 * its twin, written by hand because a snippet is a string — `play.test.ts` runs
 * one corpus through both and requires the same answer): it keeps what holds
 * and drops the rest, because a screen edited by hand or exported last year must
 * still draw. `playIssues` is the STRICT one, for a machine a model has just
 * written: anything it names takes the whole `play` off (check.ts), since a
 * machine half kept is one nobody wrote — the rule a decor already answers to.
 *
 * What "holds together" means is small and exact: every index names a drawn
 * item, an event leads nowhere twice from one state, the start can move, no
 * move leaves a state nothing reaches (a dead move is a button that can never
 * do what its label says), and every event that can be refused says why.
 */
import { VISUAL_BOUNDS, VISUAL_PLAY_BOUNDS, isVisualFamily, type VisualDoc } from './families'

export interface PlayMove {
  from: number
  to: number
  says: string
}

export interface PlayEvent {
  label: string
  /** Sorted by `from`, at most one per state. */
  moves: PlayMove[]
  refuse: string
}

export interface PlayMachine {
  start: number
  hint: string
  again: string
  events: PlayEvent[]
}

export type PlayIssue = 'shape' | 'events' | 'label' | 'index' | 'twice' | 'start' | 'stuck' | 'dead' | 'refuse'

const B = VISUAL_PLAY_BOUNDS

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const indexIn = (v: unknown, count: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < count

/**
 * How many items the family DRAWS: the layout keeps the first `max` and drops an
 * item with no label, so an index past either names nothing on the page.
 */
export function playCount(family: string | null | undefined, doc: VisualDoc | null | undefined): number {
  const items = Array.isArray(doc?.items) ? doc!.items : []
  const drawn = items.filter((it) => it && typeof it === 'object' && (typeof it.label === 'number' || (typeof it.label === 'string' && it.label.trim()))).length
  const max = isVisualFamily(family) ? VISUAL_BOUNDS[family].max : VISUAL_BOUNDS.steps.max
  return Math.min(drawn, max)
}

/** The machine as the component plays it, or null when nothing in it can be pressed. */
export function normalPlay(raw: unknown, count: number): PlayMachine | null {
  const r = raw as { events?: unknown; start?: unknown; hint?: unknown; again?: unknown } | null
  if (!r || typeof r !== 'object' || !Array.isArray(r.events)) return null
  const events: PlayEvent[] = []
  for (const ev of r.events as { label?: unknown; moves?: unknown; refuse?: unknown }[]) {
    if (events.length >= B.events) break
    if (!ev || typeof ev !== 'object') continue
    const label = text(ev.label, B.labelChars)
    if (!label || !Array.isArray(ev.moves)) continue
    const moves: PlayMove[] = []
    const seen = new Set<number>()
    for (const mv of ev.moves as { from?: unknown; to?: unknown; says?: unknown }[]) {
      if (moves.length >= B.moves) break
      if (!mv || !indexIn(mv.from, count) || !indexIn(mv.to, count) || seen.has(mv.from)) continue
      seen.add(mv.from)
      moves.push({ from: mv.from, to: mv.to, says: text(mv.says, B.lineChars) })
    }
    if (!moves.length) continue
    moves.sort((a, b) => a.from - b.from)
    events.push({ label, moves, refuse: text(ev.refuse, B.lineChars) })
  }
  const start = indexIn(r.start, count) ? r.start : 0
  if (!(count > 0) || !events.some((ev) => ev.moves.some((mv) => mv.from === start))) return null
  return { start, hint: text(r.hint, B.lineChars), again: text(r.again, B.labelChars), events }
}

/** One press: where the machine is afterwards and what it says. Never throws. */
export function playPress(machine: PlayMachine, at: number, event: number): { at: number; says: string; refused: boolean } {
  const ev = machine.events[event]
  if (!ev) return { at, says: '', refused: false }
  const mv = ev.moves.find((m) => m.from === at)
  return mv ? { at: mv.to, says: mv.says, refused: false } : { at, says: ev.refuse, refused: true }
}

/** Every state a visitor can stand on, the start included, in index order. */
export function playReach(machine: PlayMachine): number[] {
  const seen = new Set<number>([machine.start])
  const queue = [machine.start]
  while (queue.length) {
    const at = queue.shift() as number
    for (const ev of machine.events) {
      const mv = ev.moves.find((m) => m.from === at)
      if (mv && !seen.has(mv.to)) {
        seen.add(mv.to)
        queue.push(mv.to)
      }
    }
  }
  return [...seen].sort((a, b) => a - b)
}

/**
 * Why a machine a model wrote does not hold together; empty when it does.
 * The reasons are a closed list (the notice names the first), in the order a
 * reader would fix them: the shape, then each event, then the whole.
 */
export function playIssues(raw: unknown, count: number): PlayIssue[] {
  const r = raw as { events?: unknown; start?: unknown } | null
  if (!r || typeof r !== 'object' || Array.isArray(r) || !Array.isArray(r.events)) return ['shape']
  const out = new Set<PlayIssue>()
  if (r.events.length < 1 || r.events.length > B.events) out.add('events')
  for (const ev of r.events as { label?: unknown; moves?: unknown }[]) {
    if (!ev || typeof ev !== 'object' || !Array.isArray(ev.moves) || !ev.moves.length || ev.moves.length > B.moves) {
      out.add('shape')
      continue
    }
    if (!text(ev.label, B.labelChars)) out.add('label')
    const seen = new Set<number>()
    for (const mv of ev.moves as { from?: unknown; to?: unknown }[]) {
      if (!mv || !indexIn(mv.from, count) || !indexIn(mv.to, count)) {
        out.add('index')
        continue
      }
      if (seen.has(mv.from)) out.add('twice')
      seen.add(mv.from)
    }
  }
  if (r.start !== undefined && !indexIn(r.start, count)) out.add('start')
  // The whole is only worth reading once its parts are: a reach computed over
  // moves that were dropped would name states the written machine never had.
  if (out.size) return [...out]
  const machine = normalPlay(raw, count)
  if (!machine) return ['stuck']
  const reach = new Set(playReach(machine))
  for (const ev of machine.events) {
    if (ev.moves.some((mv) => !reach.has(mv.from))) out.add('dead')
    const from = new Set(ev.moves.map((mv) => mv.from))
    if (!ev.refuse && [...reach].some((at) => !from.has(at))) out.add('refuse')
  }
  return [...out]
}
