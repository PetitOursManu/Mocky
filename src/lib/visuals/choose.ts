/**
 * The diagram a PERSON chooses (G6, decided with the user on 2026-12-02).
 *
 * The model used to pick a family on its own and, when none fitted, draw a
 * diagram from scratch (`custom`). It picked badly often enough that the choice
 * moved to the person: the request is read by the decision model, which RANKS
 * the catalogue (server/decision/diagrams.js); the composer shows the first few
 * drawn (`DiagramPicker.tsx`), the person picks one — the first when they pick
 * none — and the generation is told which family it draws. What the model may
 * still do is ADAPT that diagram to the subject (an item's object redrawn,
 * ornaments), never replace its principle; `enforceChosenFamily` (check.ts)
 * holds the family whatever the model wrote.
 *
 * The catalogue therefore grows by hand, one family at a time, which is the
 * point: every diagram a person can be shown is one somebody drew and checked.
 */
import { proxyHeaders } from '../proxy'
import type { Settings } from '../settings'
import { FAMILY_USE, isOfferedFamily, type VisualFamily } from './families'
import { isDrawingKind, type RankedDrawing, type Support } from './drawings'

/** How many families the picker draws. Mirrors DIAGRAM_PROPOSALS in server/decision/diagrams.js. */
export const DIAGRAM_PROPOSALS = 6

export interface RankedFamily {
  id: VisualFamily
  /** The decision model's probability; null when a text model ranked it. */
  p: number | null
}

/** A server answer made safe to read: unknown families dropped, order kept. */
export function readRanking(raw: unknown): RankedFamily[] {
  const list = raw && typeof raw === 'object' && Array.isArray((raw as { families?: unknown }).families) ? (raw as { families: unknown[] }).families : []
  const out: RankedFamily[] = []
  for (const f of list) {
    const id = f && typeof f === 'object' ? (f as { id?: unknown }).id : null
    if (!isOfferedFamily(id) || out.some((x) => x.id === id)) continue
    const p = (f as { p?: unknown }).p
    out.push({ id, p: typeof p === 'number' && Number.isFinite(p) ? p : null })
  }
  return out
}

/** The worked drawings of a server answer (lib/visuals/drawings.ts), made safe to read the same way. */
export function readDrawings(raw: unknown): RankedDrawing[] {
  const list = raw && typeof raw === 'object' && Array.isArray((raw as { drawings?: unknown }).drawings) ? (raw as { drawings: unknown[] }).drawings : []
  const out: RankedDrawing[] = []
  for (const d of list) {
    const id = d && typeof d === 'object' ? (d as { id?: unknown }).id : null
    if (!isDrawingKind(id) || out.some((x) => x.id === id)) continue
    const p = (d as { p?: unknown }).p
    out.push({ id, p: typeof p === 'number' && Number.isFinite(p) ? p : null })
  }
  return out
}

/** What the window is filled with: the catalogue's families and the worked drawings, each ranked for the request. */
export interface DiagramRanking {
  families: RankedFamily[]
  drawings: RankedDrawing[]
}

/**
 * Ask for both, in one call. Never throws but on an abort: a ranking that
 * failed is an empty one, and the picker shows the catalogue. `support`: where
 * the screen goes, when it is known — the decision is then not offered a
 * drawing that screen cannot carry.
 */
export async function rankDiagramChoices(
  req: { text: string; lang: 'fr' | 'en'; screenType: string | null; support?: Support | null },
  settings: Settings,
  signal?: AbortSignal,
): Promise<DiagramRanking> {
  try {
    const { support, ...rest } = req
    const res = await fetch('/api/muse/visual-families', {
      method: 'POST',
      headers: proxyHeaders(settings),
      body: JSON.stringify({ ...rest, ...(support ? { support } : {}), model: settings.model }),
      signal,
    })
    if (!res.ok) return { families: [], drawings: [] }
    const raw = await res.json().catch(() => null)
    return { families: readRanking(raw), drawings: readDrawings(raw) }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw err
    return { families: [], drawings: [] }
  }
}

/** The families alone, for the callers that choose among the catalogue only ("Illustrate a text"). */
export async function rankVisualFamilies(
  req: { text: string; lang: 'fr' | 'en'; screenType: string | null },
  settings: Settings,
  signal?: AbortSignal,
): Promise<RankedFamily[]> {
  return (await rankDiagramChoices(req, settings, signal)).families
}

/**
 * What the generation is told once the person has chosen. The family's own
 * sentence says what it draws; the rest says what may change and what may not.
 */
export function chosenFamilySection(family: VisualFamily): string {
  return `THE DIAGRAM IS CHOSEN: the person picked the family \`${family}\` (${FAMILY_USE[family]}). Draw the page's diagram with <Visual family="${family}"> and its content in \`doc\`, its item count within the family's bounds — never another family, never \`custom\`, never a diagram of your own in boxes, SVG or CSS. The family's PRINCIPLE is fixed: its arrangement, its scene and the way it puts each item forward (the conveyor's line and gantry, the bridge's piers, the garden's beds). You may ADAPT it to the subject, and only that: \`motifs\` may redraw the OBJECT an item is drawn as — the crate's produce, the piece on the line, a car of the train — in the subject's own terms, and \`decor\` may add a few ornaments under it. Set no \`scene\`: the family's own plate stays. If the request has several bodies of information, this family draws the main one.`
}
