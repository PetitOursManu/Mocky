// The diagrams a request could be drawn as, ranked, for the PERSON to choose
// (docs/visuals.md, "Choosing the diagram"; invariant G6).
//
// Decided with the user on 2026-12-02: the model no longer picks a diagram
// family on its own nor draws one from scratch. The person types the request,
// the decision model reads it and ranks the catalogue, the composer shows the
// first few as pictures, and the person picks one — the first, the most
// relevant, when they pick none. The generation is then told which family it
// draws, and `pipeline/newScreen.ts` puts it back if the model wrote another.
//
// One `choice` over the families, because that is what Jev answers with a
// probability per option: the probabilities ARE the ranking. A text model
// standing in has no such thing, so it is asked three choices in one call —
// the best, then the best of the others twice — which is the most a single
// answer can carry without asking it to rank sixty options in prose.
//
// Invariant Q5 holds: the request is the decision's STATE, never in a
// question's instructions.
import { VISUAL_FAMILY_USES, VISUAL_OFFERED_IDS } from '../mcp/visual-families.js'
import { langOf } from './grid.js'

/** How many families the composer shows; the first is the default. */
export const DIAGRAM_PROPOSALS = 6

/** The question ids: not family names, so they cannot collide with one. */
const FIRST = 'diagram'
const SECOND = 'diagram_second'
const THIRD = 'diagram_third'

const INSTRUCTIONS =
  'The request will be drawn as ONE diagram (an infographic) whose layout is fixed by its family: which family draws THIS content best? ' +
  'Read what the content DOES — a journey, levels, parts of a whole, a ranking, things to sort — and what it is ABOUT. ' +
  'A family drawn for a subject (its description ends with the subjects it is for) fits only when its objects ARE the items or the subject of the request; otherwise prefer a family whose shape says the structure.'

const clip = (s, n) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : '')

/** What travels from the browser or an assistant, bounded. */
export function diagramInputFrom(body) {
  const b = body && typeof body === 'object' ? body : {}
  return { lang: langOf(b.lang), text: clip(b.text, 4000), screenType: clip(b.screenType, 60) || null }
}

function options() {
  return Object.fromEntries(VISUAL_OFFERED_IDS.map((id) => [id, VISUAL_FAMILY_USES[id]]))
}

/** The questions, by engine: one choice for Jev (its probabilities rank everything), three for a text model. */
export function diagramQuestions(engine) {
  const first = { id: FIRST, type: 'choice', instructions: INSTRUCTIONS, options: options() }
  if (engine === 'jev') return [first]
  // The same keys, described once: a text model reads the first question's list.
  const same = Object.fromEntries(VISUAL_OFFERED_IDS.map((id) => [id, 'as described in the first question']))
  return [
    first,
    { id: SECOND, type: 'choice', instructions: 'Same content, same families: the SECOND best family, different from the best one.', options: same },
    { id: THIRD, type: 'choice', instructions: 'Same content, same families: the THIRD best family, different from the two best ones.', options: same },
  ]
}

/**
 * The ranked families, most relevant first. Never throws on an engine that
 * answered nothing: an empty list is the composer showing the whole catalogue.
 *
 * @param {{text:string, lang:'fr'|'en', screenType:string|null}} input
 * @param {{decider:{decide:Function, engines:()=>string[], available:string|null}, signal?:AbortSignal}} deps
 * @returns {Promise<{families:{id:string,p:number|null}[], engines:string[]}>}
 */
export async function rankDiagrams(input, { decider, signal }) {
  if (!input.text || !decider?.available) return { families: [], engines: [] }
  const answers = await decider.decide({
    state: { request: input.text, screenType: input.screenType || 'not chosen' },
    questions: diagramQuestions(decider.available),
    signal,
  })
  const first = answers[FIRST]
  const out = []
  const add = (id, p) => {
    if (VISUAL_OFFERED_IDS.includes(id) && !out.some((f) => f.id === id)) out.push({ id, p: typeof p === 'number' ? p : null })
  }
  if (first?.type === 'choice') {
    add(first.value, first.probabilities?.[first.value] ?? null)
    if (first.probabilities) {
      Object.entries(first.probabilities)
        .sort((a, b) => b[1] - a[1])
        .forEach(([id, p]) => out.length < DIAGRAM_PROPOSALS && p > 0.001 && add(id, p))
    }
  }
  for (const q of [SECOND, THIRD]) if (answers[q]?.type === 'choice') add(answers[q].value, null)
  return { families: out.slice(0, DIAGRAM_PROPOSALS), engines: decider.engines() }
}
