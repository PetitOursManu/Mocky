/**
 * The drawing a PERSON chooses for a screen — a diagram of the catalogue, or
 * one of the worked drawings: a diagram to operate, a technical figure, a
 * pop-up card, the plan of a neighbourhood.
 *
 * Until 2026-12-13 those four were reached by WORDS in the request ("un schéma
 * interactif", "un blueprint de…"), which nobody had been told, and the picker
 * (G6) only ever offered the catalogue's families, on documents only. The user,
 * after their first real page: the Schémas button must be there for every type
 * of screen; the window must offer the worked drawings FIRST and the older
 * families after; what it offers depends on where the screen goes — still
 * drawings for paper, the ones to handle for the web — and when nobody knows
 * where it goes, the window asks, with two buttons.
 *
 * So the choice is one value, made in one window, and it travels to the
 * generation as it is (`NewScreenRequest.drawing`): the pipeline no longer has
 * to guess a drawing off the request once a person has chosen one. The words
 * still work for a run that opens no window (an assistant, the composer with
 * Schémas off).
 *
 * The ids are subjects of the usage table (lib/visuals/usage.ts), so "what may
 * this screen be offered" is asked of that table and of nothing else.
 */

import { requestAsksForFigure } from '../figures'
import { placeQueryIn } from '../places'
import { requestAsksForPlay, type VisualFamily } from './families'
import { offeredOn, requestAsksForPopUp, type UsageSubject } from './usage'

/** The worked drawings, in the order the window shows them when nothing ranks them. */
export const DRAWING_KINDS = ['play', 'figure', 'popup', 'place'] as const satisfies readonly UsageSubject[]
export type DrawingKind = (typeof DRAWING_KINDS)[number]

export function isDrawingKind(v: unknown): v is DrawingKind {
  return typeof v === 'string' && (DRAWING_KINDS as readonly string[]).includes(v)
}

/** Where a screen goes: a page that leaves as a PDF or a picture, or one that is used on a screen. */
export type Support = 'print' | 'web'

export type DrawingChoice =
  | { kind: 'family'; family: VisualFamily }
  | { kind: 'play' | 'figure' | 'popup' }
  /** `place`: the address or the name of the place, as the person wrote it. */
  | { kind: 'place'; place: string }

/** What the window answers: the drawing, and where the screen goes (the person's own answer when it asked). */
export interface DrawingPick {
  choice: DrawingChoice
  support: Support
}

/**
 * Whether a drawing chosen AHEAD of the run (the composer's "Choisir") still
 * fits the screen about to be made. `support`: where that screen goes, or null
 * when nothing says — the pick's own answer then stands. A drawing chosen for
 * a web page and a type changed to Flyer since: the choice is not carried over
 * in silence, the window opens again.
 */
export function pickFits(pick: DrawingPick | null | undefined, support: Support | null): pick is DrawingPick {
  if (!pick) return false
  if (support && pick.support !== support) return false
  return pick.choice.kind === 'family' || offeredOn(pick.choice.kind, (support ?? pick.support) === 'print')
}

/** A worked drawing as the decision model ranked it; null when a text model answered. */
export interface RankedDrawing {
  id: DrawingKind
  p: number | null
}

/**
 * The worked drawings a screen of this support may be offered: every one on a
 * web page, and on paper only those that are complete as a still. `places`:
 * the instance reads maps (Admin → Images → Plans de quartier) — a plan nobody
 * can read is not offered.
 */
export function drawingsFor(support: Support, places: boolean): DrawingKind[] {
  return DRAWING_KINDS.filter((k) => offeredOn(k, support === 'print') && (k !== 'place' || places))
}

/** The worked drawings the request names in its own words, read with no model. */
export function drawingsNamedIn(text: string | null | undefined): DrawingKind[] {
  const out: DrawingKind[] = []
  if (requestAsksForFigure(text)) out.push('figure')
  if (placeQueryIn(text ?? '')) out.push('place')
  if (requestAsksForPopUp(text)) out.push('popup')
  // On its own the play word is enough here: the window is about a drawing already.
  if (requestAsksForPlay(text, true)) out.push('play')
  return out
}

/**
 * The order the window shows them in: what the request names first, then what
 * the decision model ranked, then the rest as the catalogue lists them.
 */
export function orderDrawings(offered: readonly DrawingKind[], ranked: readonly RankedDrawing[], text: string | null | undefined): DrawingKind[] {
  const named = drawingsNamedIn(text)
  const rank = (k: DrawingKind) => {
    const i = named.indexOf(k)
    if (i >= 0) return i
    const j = ranked.findIndex((r) => r.id === k)
    return j >= 0 ? 10 + j : 100 + DRAWING_KINDS.indexOf(k)
  }
  return [...offered].sort((a, b) => rank(a) - rank(b))
}

/**
 * What is selected when the window opens, so "Generate" without a click is the
 * most relevant drawing and never a worked one for its own sake: a worked
 * drawing leads only when the request names it or the decision model chose it —
 * a festival's programme is a timeline, not the technical figure of a festival.
 */
export function defaultDrawing(
  offered: readonly DrawingKind[],
  ranked: readonly RankedDrawing[],
  text: string | null | undefined,
  topFamily: VisualFamily | null,
): { kind: DrawingKind } | { kind: 'family'; family: VisualFamily } | null {
  const named = drawingsNamedIn(text).find((k) => offered.includes(k))
  if (named) return { kind: named }
  const chosen = ranked.find((r) => offered.includes(r.id))
  if (chosen) return { kind: chosen.id }
  return topFamily ? { kind: 'family', family: topFamily } : offered.length ? { kind: offered[0] } : null
}

/**
 * What the generation is told when the person chose a pop-up card — the three
 * others have a section of their own (families.ts, figures.ts, places.ts). The
 * card's API is the capability's; this says what goes ON it, which a keyword
 * never did.
 */
export const POPUP_CHOSEN_SECTION = `THE DRAWING IS CHOSEN: the person picked a POP-UP CARD. Show the subject of the request as ONE <PopUp3D> with its <PopLayer> children — a small paper theatre the visitor looks into — and draw nothing else in its place.
- Compose the CLOSED card first, as one finished picture of the subject: three to five layers, the backdrop far (a sky, a wall, a street), one or two planes between, the subject itself near the front. Each layer is an SVG you draw in the page's colours or a picture the page already has, with what is not the thing left transparent.
- \`base\` is what is printed on the card and stays flat: its paper, a title, the ground the layers stand on.
- It opens when it scrolls into view (\`open="view"\`); give it a real height (a \`h-[520px]\` or more) and room around it: it is the section's subject, not an ornament.
- The words stay the page's: a heading and a short paragraph beside the card say what it shows.`

/** On a Visual, whose brief says a diagram of the catalogue fills the page: the chosen drawing is that page's drawing. */
export function visualPageNote(component: string): string {
  return `On this page THE DRAWING is the visual: write no <Visual>, and let the <${component}> fill the page inside its margin, where the brief puts the diagram.`
}
