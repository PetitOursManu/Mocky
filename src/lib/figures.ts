/**
 * Technical figures: a real object drawn in isometric relief, in a framed card
 * (`<IsoFigure>`, capabilities/snippets/Figure.ts; user doc `docs/figures.md`;
 * roadmap `plans/figures-techniques.md`).
 *
 * The idea is the one of the "anatomy" skill (MIT, © 2026 Ryan), which the
 * user asked for by name on 2026-12-13: explain a thing by showing the object
 * itself, built of many small solids, that the reader can move. None of its
 * code is here. Its kit is written for an agent that draws, looks at the
 * result in a browser and corrects it over several turns; a Mocky generation
 * is ONE call that never sees what it drew. So the division of labour is the
 * one Mocky's diagrams already have (G1): the model NAMES solids out of a
 * closed vocabulary and says where they stand, and the component does every
 * part a model gets wrong by hand — the projection, which face is lit, what
 * hides what, the fit in the box, the card around it.
 *
 * Three decisions, taken with the user that day:
 *
 *  - it FOLLOWS THE PAGE. The reference is always grey on near-black; here the
 *    tones are mixed from the page's own ground and ink, so a dark page gets the
 *    dark figure and a flyer gets ink lines on paper instead of a black
 *    rectangle that costs a cartridge;
 *  - it is asked for IN WORDS, on a web page or a document, and a request that
 *    was not honoured is said (`visuals.figureMissing`) — the pop-up card's
 *    lesson, learnt the same day;
 *  - it is at home in print AND on the web (lib/visuals/usage.ts): complete as
 *    a still, and a screen adds the control that moves a part.
 *
 * Text is never set on a tilted face — the reason isometric drawings were
 * turned down for the diagrams on 2026-11-28. Every word here is flat: the
 * card's lines, the numbers that name the parts, their legend.
 *
 * This file is the one source of the vocabulary: the component gets `FIGURE`
 * as JSON, the capability's card and the run's section read the same lists,
 * and `figures.test.ts` holds them together.
 */

/** The capability id of the pack (capabilities/registry.ts). */
export const FIGURE_CAP = 'figure'

/** Not `Figure`: that is what a model calls its own captioned picture, and the pack's `var` would meet the screen's `const`. */
export const FIGURE_COMPONENT = 'IsoFigure'

/** What an object is built from. Closed: a kind outside it is not drawn. */
export const FIGURE_KINDS = ['box', 'cyl', 'ball', 'rod'] as const
export type FigureKind = (typeof FIGURE_KINDS)[number]

/** The materials: three greys taken from the page, and the direction's one accent. */
export const FIGURE_TONES = ['body', 'light', 'dark', 'accent'] as const
export type FigureTone = (typeof FIGURE_TONES)[number]

/** Which way a box's top runs down. */
export const FIGURE_SLOPES = ['+x', '-x', '+y', '-y'] as const

/** The faces a visitor sees, and what may be drawn on one. */
export const FIGURE_FACES = ['top', 'left', 'right'] as const
export const FIGURE_DETAILS = ['panel', 'grille', 'dots', 'slot', 'screws'] as const

/** How a part is moved. */
export const FIGURE_CONTROLS = ['slide', 'press', 'turn'] as const
export type FigureControl = (typeof FIGURE_CONTROLS)[number]

/**
 * The bounds, read by the component (as JSON), the card and the section.
 * `floor` is not a refusal: a figure of five boxes is drawn. It is the number
 * the prompt asks for, because five boxes are a pictogram and the whole point
 * of the figure is that it looks like the thing.
 */
export const FIGURE_BOUNDS = {
  /** Coordinates and sizes stay within ± this many units. */
  grid: 40,
  /** Solids drawn; the rest are dropped, last first. */
  solids: 160,
  /** Solids a figure is ASKED to have at least. */
  floor: 30,
  /** Parts named in the legend. */
  parts: 8,
  /** Things drawn on one box. */
  details: 4,
  /** Points a rod bends through. */
  via: 6,
} as const

/** What the component is handed: one object, so the pack has one constant to keep in step. */
export const FIGURE = {
  ...FIGURE_BOUNDS,
  kinds: FIGURE_KINDS,
  tones: FIGURE_TONES,
  slopes: FIGURE_SLOPES,
  faces: FIGURE_FACES,
  detailKinds: FIGURE_DETAILS,
  controls: FIGURE_CONTROLS,
} as const

/*
 * The words a person uses to ASK for one. Phrases, not words: "figure" alone is
 * a number ("les chiffres", "figures show"), "technique" an adjective in half
 * the briefs, and "isométrique" alone has named a style of illustration since
 * long before this. "Blueprint" counts on its own — it is the user's own word
 * for this drawing, and nothing else in Mocky answers to it — except as a
 * "service blueprint", which is a diagram of a service and has a name of its
 * own. "Anatomy of…" is left out on purpose: half the briefs that say it mean
 * "what a good pitch is made of".
 */
/* Not `\b`: to a JavaScript regex "é" is not a letter, so `\b` neither opens
   "écorché" nor closes "éclaté" — the first version of this missed both. */
const W0 = '(?<![a-zà-ÿ])'
const W1 = '(?![a-zà-ÿ])'
const FIGURE_WORDS = [
  `(?<!service )${W0}blueprints?${W1}`,
  `${W0}figures? (?:techniques?|isom[eé]triques?|[eé]clat[eé]e?s?)${W1}`,
  `${W0}(?:technical|isometric|exploded|cutaway) (?:figure|drawing|illustration|view|diagram)s?${W1}`,
  `${W0}(?:dessins?|sch[eé]mas?|illustrations?|vues?|planches?) (?:techniques?|isom[eé]triques?|[eé]clat[eé]e?s?|en coupe)${W1}`,
  `${W0}[eé]corch[eé]s?${W1}`,
].join('|')
const ASKS_FOR_FIGURE = new RegExp(FIGURE_WORDS, 'i')

/** Whether the request asks, in words, for a technical figure. No model. */
export function requestAsksForFigure(text: string | null | undefined): boolean {
  return !!text && ASKS_FOR_FIGURE.test(text)
}

/**
 * The request with the figure's own words taken out — what the DIAGRAM readers
 * are shown once a figure was asked for. "An exploded diagram of the pump"
 * asks for one drawing; read by both, it brought the figure's section and the
 * catalogue's ("the facts ARE the diagram"), which tell a model two things.
 */
export function withoutFigureWords(text: string): string {
  return text.replace(new RegExp(FIGURE_WORDS, 'gi'), ' ')
}

/** Whether a screen's code draws one. A component in a screen is its opening tag. */
export function drawsFigure(code: string): boolean {
  return new RegExp(`<${FIGURE_COMPONENT}[\\s/>]`).test(code)
}

/** Whether a figure in this code has something to move — what a file shows at rest. */
export function figureMoves(code: string): boolean {
  return drawsFigure(code) && /\bcontrol\s*=\s*\{/.test(code)
}

/**
 * The section a run gets when the request asked for one. The capability's card
 * says HOW each solid is written; this says what makes the result an object
 * and not a pile — the part a model has no eyes to check.
 *
 * `document`: the page is a still (lib/visuals/usage.ts). The figure is drawn
 * all the same — it is at home on paper — but without a control, which paper
 * has nobody to move, and with a legend, which is then all the explaining
 * there is. `visualPage`: the screen is a Visual, whose brief says a diagram of
 * the catalogue fills the page; the figure is that page's drawing instead.
 */
export function figureSection({ document, visualPage = false }: { document: boolean; visualPage?: boolean }): string {
  const lines = [
    `A TECHNICAL FIGURE: the request asks for the drawing of a real object. Draw it with ONE <${FIGURE_COMPONENT}> and nothing else — no SVG, no boxes, no picture of your own: you place solids, the component projects, lights, orders and frames them.`,
    `- Build the OBJECT ITSELF, recognisable at a glance by its silhouette: first the three or four big masses at their true proportions (measure the real thing in your head: a desk is 75 units high for 140 wide, not a cube), then what makes it THAT object. At least ${FIGURE_BOUNDS.floor} solids, most of them small; a figure of six boxes is a pictogram.`,
    '- The detail comes from how the thing is BUILT, not from decoration: feet under it, a rail the moving part runs on and the stops at its ends, a bracket where one mass meets another, a collar where a shaft enters, a hinge, a handle, a knob with its index, a cable and where it plugs in, screws at the corners of every plate (`details` with `screws`), a grille over what must breathe. No face larger than a hand is left bare.',
    '- Stand it on a thin base plate a little larger than the object (the lowest solid, at z = 0), and build upwards: every other solid RESTS on one below it or is fixed to the side of one — its z is exactly the top of what carries it, its side exactly the face it touches. Nothing floats, nothing sinks into its neighbour.',
    '- x runs to the lower right, y to the lower left, z up. The visitor sees the TOP of a solid, its +y face (on the left) and its +x face (on the right): put what matters — the screen, the dial, the controls — on one of those three, never on the back.',
    '- Keep one unit a fixed real length for the whole figure (say 1 unit = 1 cm or 5 cm), work on whole and half units, and line things up: centred on their carrier, or flush with an edge, with equal gaps between repeated parts.',
    '- Give `tone` meaning: `body` for the casing, `dark` for what is recessed or rubber (feet, a screen, a grille), `light` for metal and caps, and `accent` for the ONE thing the figure is about — never more than a few solids.',
    document
      ? '- This page is printed: give NO `control` and no `hint`. Name its `parts` (three to six) instead, each with a label and one short sentence — on paper the legend is the explanation.'
      : '- Give it ONE `control` that moves the part the figure is about (the plunger that goes down, the drawer that slides out, the dial that turns), with a `readout` in the real unit of the thing, and a `hint` that says what to do in a few words. Name its `parts` (three to six), the moving one included.',
    `- Its \`ground\` is the page's background colour, its \`ink\` the page's text colour, its \`accent\` the direction's accent: the figure is drawn in the page's own tones. Give it a real height (a \`h-[…]\` of 480 px or more, or a \`flex-1 min-h-0\` box) and room: it is the subject, not an ornament.`,
    visualPage
      ? `- On this page the FIGURE is the visual: write no <Visual>, and let the <${FIGURE_COMPONENT}> fill the page inside its margin, where the brief puts the diagram.`
      : '- The words around it stay the page\'s: a heading and a short paragraph beside or under the figure say what it shows.',
    '- State nothing about the object that the request does not say or that is not common knowledge about it: no invented figure, model number or measurement.',
  ]
  return lines.join('\n')
}
