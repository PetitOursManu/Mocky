/**
 * Where a drawing is at home: on paper, on a screen, or on both.
 *
 * The 13th of December 2026 gave Mocky three drawings in one day — a diagram
 * somebody operates, a card that stands up off its page, a neighbourhood in
 * relief — and nothing in the application said that two of them only exist
 * where there is a hand to press them. The person found out the hard way: an
 * A4 flyer was asked for a pop-up card, the document pipeline took the
 * interaction kit out of what the model is offered (`DOCUMENT_EXCLUDED_CAPS`,
 * rightly: paper has nothing to drag), the flyer came back without a card, and
 * not a word was said. "Il ne l'a juste pas fait."
 *
 * So the rule is written once, here, and everything a person meets reads it —
 * the diagram picker, the "Visual…" dialog, the run's notice, the pre-export
 * check, the documentation:
 *
 *   A DOCUMENT IS A STILL. Whatever has a page format leaves as a PDF or a
 *   picture, so nothing on it moves, is pressed or stands up. What is LOOKED AT
 *   goes everywhere; what is HANDLED is a web page's.
 *
 * Three usages, in the person's own words (decided with them that day):
 *
 *  - `print` — composed for a page, the same picture wherever it is shown;
 *  - `web`   — its point is the hand or the movement: on a document it is not
 *              written at all, and the request that asked for it is told so;
 *  - `both`  — complete as a still, and the screen adds something to it.
 *
 * A subject, not a component: the playable diagram is a `play` inside a
 * `<Visual>`'s content and the movement is one of its attributes, so a table
 * keyed on component names could not tell a plate from the machine laid on it.
 */

import type { TranslationKey } from '../../i18n'
import { figureMoves } from '../figures'
import { PLACE_COMPONENT } from '../places'
import { requestAsksForPlay } from './families'

export const USAGES = ['print', 'web', 'both'] as const
export type Usage = (typeof USAGES)[number]

/**
 * What the table is about. `plate` is a `<Visual>` as every family draws it;
 * `motion` its entrance and its pulse (VISUAL_MOTIONS); `play` the machine of a
 * playable diagram; `popup` a `<PopUp3D>`; `place` a `<PlaceScene>`; `figure` a
 * technical figure, `<IsoFigure>` (lib/figures.ts).
 */
export const USAGE_SUBJECTS = ['plate', 'motion', 'play', 'popup', 'place', 'figure'] as const
export type UsageSubject = (typeof USAGE_SUBJECTS)[number]

/**
 * The table. A neighbourhood plan is `both` and a pop-up card is not, though
 * each has a still: the plan's still is the whole plan — the turning and the
 * night are a bonus — while a pop-up card lying closed is an illustration
 * somebody could have asked for by that name. A technical figure is `both` for
 * the plan's reason: at rest it is the whole object with its parts named, and
 * the control that moves one of them is what a screen adds.
 */
export const SUBJECT_USAGE: Record<UsageSubject, Usage> = {
  plate: 'print',
  motion: 'web',
  play: 'web',
  popup: 'web',
  place: 'both',
  figure: 'both',
}

export function usageOf(subject: UsageSubject): Usage {
  return SUBJECT_USAGE[subject]
}

/** Whether a screen may be OFFERED this drawing: everything on a web page, nothing web-only on a document. */
export function offeredOn(subject: UsageSubject, document: boolean): boolean {
  return !document || SUBJECT_USAGE[subject] !== 'web'
}

/**
 * The phrases that ask for a pop-up card — the interaction kit's own triggers
 * for it (capabilities/registry.ts spreads this list), so the words that offer
 * the card to a web page are the words that are answered on a document.
 * Phrases only: "pop-up" alone is a cookie banner.
 */
export const POPUP_PHRASES: readonly string[] = [
  'pop-up card', 'popup card', 'pop-up book', 'popup book', 'carte pop-up', 'carte popup', 'livre pop-up', 'livre popup', 'livre animé',
  'paper theatre', 'paper theater', 'théâtre de papier', 'theatre de papier', 'diorama',
]

/** Whether the request asks, in words, for a pop-up card. Read as the registry reads a trigger. */
export function requestAsksForPopUp(text: string | null | undefined): boolean {
  if (!text) return false
  const lower = text.toLowerCase()
  return POPUP_PHRASES.some((p) => lower.includes(p))
}

/**
 * What a request asks for that a DOCUMENT cannot carry, read with no model.
 * `visualScreen`: the screen is a diagram already (the Visual type, or an edit
 * of a screen that has one), so the play word alone is enough — the same
 * reading as `requestAsksForPlay`.
 *
 * The movement is not read off a request: "une frise pour une soirée animée"
 * asks for a timeline and describes a party. It is switched in "Visual…",
 * where a document's switch is simply not there.
 */
export function webOnlyAsked(text: string | null | undefined, visualScreen = false): UsageSubject[] {
  const out: UsageSubject[] = []
  if (requestAsksForPlay(text, visualScreen)) out.push('play')
  if (requestAsksForPopUp(text)) out.push('popup')
  return out
}

/**
 * What the MODEL is told when a document's request asked for one: without it
 * the words "a pop-up card of the shop" reach a prompt whose kit has no card,
 * and what comes back is a hand-written 3D transform the document rules
 * forbid, or a caption that says "click to open" on a sheet of paper. Empty
 * when nothing was asked, so every other run is byte-identical.
 */
export function stillDocumentSection(asked: readonly UsageSubject[]): string {
  const lines: string[] = []
  if (asked.includes('play')) {
    lines.push('- It asks for a diagram somebody can operate. Paper has nobody to press it: draw the diagram ALONE with <Visual>, complete as a still — no `play` in its `doc`, no button, and no "click", "press" or "try" in its words.')
  }
  if (asked.includes('popup')) {
    lines.push('- It asks for a pop-up card. Nothing stands up on paper: compose the same scene as ONE flat, finished picture — its planes drawn one over the other, the backdrop first and the subject last — with no 3D transform, no hover state and no invitation to open it.')
  }
  if (!lines.length) return ''
  return `A STILL DOCUMENT: this page leaves as a PDF or a picture, so nothing on it moves, is pressed or stands up — and the request asks for something that does.\n${lines.join('\n')}`
}

type Translate = (key: TranslationKey, vars?: Record<string, string | number>) => string

/** "Schéma jouable et carte pop-up", in the caller's language. */
export function subjectList(t: Translate, subjects: readonly UsageSubject[]): string {
  // Each name is written as a line's first word; inside the list only the first one is.
  const names = subjects.map((s, i) => {
    const name = t(`visuals.usage.subject.${s}`)
    return i === 0 ? name : name.charAt(0).toLowerCase() + name.slice(1)
  })
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} ${t('visuals.usage.and')} ${names[names.length - 1]}`
}

/** The sentence a person reads when a document's request asked for what only a web page carries. */
export function stillDocumentNotice(t: Translate, asked: readonly UsageSubject[]): string {
  return t('visuals.usage.stillDocument', { what: subjectList(t, asked) })
}

/**
 * What a screen's code carries that a FILE shows still — for the pre-export
 * check, which says it before the PDF does. The neighbourhood plan is in the
 * list although it is at home on paper: what the file loses (the turning, the
 * night) is worth one line of information, never a warning.
 *
 * The visuals are read by the parser (I1); a card and a plan are components,
 * and a component in a screen is its opening tag. The parser's reader is
 * imported when a screen has a visual to read: the capability registry reads
 * this file for the card's phrases, and has no use for Babel.
 */
export async function liveIn(code: string): Promise<UsageSubject[]> {
  const out: UsageSubject[] = []
  if (code.includes('<Visual')) {
    const { findScreenVisuals } = await import('./read')
    const visuals = await findScreenVisuals(code)
    if (visuals.some((v) => v.motion === 'reveal' || v.motion === 'flow')) out.push('motion')
    if (visuals.some((v) => v.doc?.play !== undefined)) out.push('play')
  }
  if (/<PopUp3D[\s/>]/.test(code)) out.push('popup')
  if (new RegExp(`<${PLACE_COMPONENT}[\\s/>]`).test(code)) out.push('place')
  // A figure with nothing to move is a still already, like a plate.
  if (figureMoves(code)) out.push('figure')
  return out
}
