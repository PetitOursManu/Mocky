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
const DRAWING = 'drawing'

/**
 * The WORKED drawings a person may choose besides a family of the catalogue
 * (src/lib/visuals/drawings.ts, which this mirrors by hand as every list read
 * by `node server/index.js` is; tests/drawings-mirror.test.js runs both).
 *
 * Added on 2026-12-13, at the user's request after their first real page: the
 * window was offering the catalogue's families only, and the four drawings
 * made that week — a diagram to operate, a technical figure, a pop-up card, a
 * neighbourhood plan — could be reached only by words nobody had been told.
 * They are ranked by the same call, as ONE more choice whose "none" means "a
 * plain diagram says this better": a festival's programme is a timeline, and
 * a worked drawing proposed for its own sake would be the wrong first card.
 */
export const DRAWING_USES = {
  play: 'the diagram, OPERATED by the visitor: buttons move it from state to state, and a move that is not allowed says why — for a process with rules, a life cycle, a sequence of steps',
  figure: 'a technical figure: the real OBJECT the request is about, drawn in isometric relief with its parts named — for a machine, a device, a product, a mechanism, a piece of furniture',
  popup: 'a pop-up card: the subject as a small paper theatre whose layers stand up off the page — for a place, a shop, a product or a scene to look into',
  place: 'the plan of a real neighbourhood in relief, read off the map — only when the request gives an address or names a real place',
}
export const DRAWING_IDS = Object.keys(DRAWING_USES)

/** Where each is at home (lib/visuals/usage.ts): `web` is not offered to a document. */
export const DRAWING_SUPPORT = { play: 'web', figure: 'both', popup: 'web', place: 'both' }

/** The worked drawings a support may be offered: all of them on the web, the still ones on paper. */
export function drawingsFor(support) {
  return DRAWING_IDS.filter((id) => support !== 'print' || DRAWING_SUPPORT[id] !== 'web')
}

const DRAWING_INSTRUCTIONS =
  'Besides a diagram of the catalogue, the request could be drawn as one of these richer drawings. Which one fits THIS request best? ' +
  'Answer "none" whenever the content is information to lay out — a programme, steps, figures, a comparison — that a plain diagram says better: most requests are.'

const INSTRUCTIONS =
  'The request will be drawn as ONE diagram (an infographic) whose layout is fixed by its family: which family draws THIS content best? ' +
  'Read what the content DOES — a journey, levels, parts of a whole, a ranking, things to sort — and what it is ABOUT. ' +
  'A family drawn for a subject (its description ends with the subjects it is for) fits only when its objects ARE the items or the subject of the request; otherwise prefer a family whose shape says the structure.'

const clip = (s, n) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : '')

/** What travels from the browser or an assistant, bounded. */
export function diagramInputFrom(body) {
  const b = body && typeof body === 'object' ? body : {}
  const out = { lang: langOf(b.lang), text: clip(b.text, 4000), screenType: clip(b.screenType, 60) || null }
  // Where the screen goes, when the caller knows: absent, the request is the one it always was.
  if (b.support === 'print' || b.support === 'web') out.support = b.support
  return out
}

function options() {
  return Object.fromEntries(VISUAL_OFFERED_IDS.map((id) => [id, VISUAL_FAMILY_USES[id]]))
}

/**
 * The questions, by engine: one choice for Jev (its probabilities rank
 * everything), three for a text model — and, for both, the one choice over
 * the worked drawings a screen of this support may be offered.
 */
export function diagramQuestions(engine, support) {
  const first = { id: FIRST, type: 'choice', instructions: INSTRUCTIONS, options: options() }
  const worked = {
    id: DRAWING,
    type: 'choice',
    instructions: DRAWING_INSTRUCTIONS,
    options: { ...Object.fromEntries(drawingsFor(support).map((id) => [id, DRAWING_USES[id]])), none: 'none of them: a diagram of the catalogue is the right drawing' },
  }
  if (engine === 'jev') return [first, worked]
  // The same keys, described once: a text model reads the first question's list.
  const same = Object.fromEntries(VISUAL_OFFERED_IDS.map((id) => [id, 'as described in the first question']))
  return [
    first,
    { id: SECOND, type: 'choice', instructions: 'Same content, same families: the SECOND best family, different from the best one.', options: same },
    { id: THIRD, type: 'choice', instructions: 'Same content, same families: the THIRD best family, different from the two best ones.', options: same },
    worked,
  ]
}

/** A worked drawing is proposed only when the decision gives it a real share: under this, it is noise beside "none". */
export const DRAWING_FLOOR = 0.12

/**
 * The ranked families, most relevant first. Never throws on an engine that
 * answered nothing: an empty list is the composer showing the whole catalogue.
 *
 * `drawings`: the worked drawings worth proposing for this request, most
 * relevant first — empty when the decision said "none", which is most of the
 * time and is an answer, not a failure.
 *
 * @param {{text:string, lang:'fr'|'en', screenType:string|null, support?:'print'|'web'}} input
 * @param {{decider:{decide:Function, engines:()=>string[], available:string|null}, signal?:AbortSignal}} deps
 * @returns {Promise<{families:{id:string,p:number|null}[], drawings:{id:string,p:number|null}[], engines:string[]}>}
 */
export async function rankDiagrams(input, { decider, signal }) {
  if (!input.text || !decider?.available) return { families: [], drawings: [], engines: [] }
  const answers = await decider.decide({
    state: { request: input.text, screenType: input.screenType || 'not chosen', ...(input.support ? { goesTo: input.support === 'print' ? 'paper or a picture: nothing on it can be handled' : 'a web page: the visitor can handle it' } : {}) },
    questions: diagramQuestions(decider.available, input.support),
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
  return { families: out.slice(0, DIAGRAM_PROPOSALS), drawings: rankedDrawings(answers[DRAWING], input.support), engines: decider.engines() }
}

/** The worked drawings an answer proposes, read tolerantly: a stranger, "none" and a drawing this support cannot carry are not proposals. */
export function rankedDrawings(answer, support) {
  if (answer?.type !== 'choice') return []
  const allowed = drawingsFor(support)
  const out = []
  const add = (id, p) => {
    if (allowed.includes(id) && !out.some((d) => d.id === id)) out.push({ id, p: typeof p === 'number' ? p : null })
  }
  if (answer.probabilities) {
    // With probabilities, "none" winning means none is proposed, whatever came second.
    if (answer.value === 'none') return []
    Object.entries(answer.probabilities)
      .sort((a, b) => b[1] - a[1])
      .forEach(([id, p]) => p >= DRAWING_FLOOR && add(id, p))
    return out
  }
  add(answer.value, null)
  return out
}
