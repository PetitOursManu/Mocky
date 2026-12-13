/**
 * The VISUAL families — the closed catalogue `<Visual>` draws a text with.
 *
 * A visual is a text's ideas laid out as a process, a cycle, a timeline, a
 * comparison, a chart… The model never draws one: it writes the CONTENT once
 * (`VisualDoc`, below) and names a family, and a hand-written layout in
 * `snippets/Visual.ts` does the drawing. That is the rule the films were built
 * on (the model names a block, it never describes its own rendering), and the
 * one Napkin's own API betrays — a layout has an id, a request "guides without
 * guaranteeing". Two things follow from it, and they are the point:
 *
 *  - the content does not depend on the family, so moving a visual from a
 *    cycle to a timeline is writing one attribute (`lib/visuals/read.ts`), no
 *    model call, nothing lost;
 *  - the look comes from the screen's palette and the layout's own arithmetic,
 *    so a visual cannot come back as an improvised SVG that is right on one
 *    text and broken on the next.
 *
 * This file is the ONE source of the families and their bounds. The snippet
 * receives `VISUAL_BOUNDS` as JSON, the capability's card reads its sentences
 * from here, the dialog reads `accepts`, and `families.test.ts` holds the three
 * together — a bound retyped in a prompt is a bound that drifts.
 */

import { PAGE_FORMATS } from '../pageFormats'

/** The capability id of the `<Visual>` pack (capabilities/registry.ts). */
export const VISUALS_CAP = 'visuals'

/** The screen type that makes one (screenThemes.ts). */
export const VISUAL_THEME = 'visual'

/**
 * The other types that may DRAW one inside their pages: a report's process, an
 * article's comparison, a carousel page that explains steps. The kit is forced
 * there too, so the card is in the prompt; the figures check is not (see
 * `pipeline/newScreen.ts`), because those briefs ask for invented sample data.
 */
export const VISUAL_HOST_THEMES: readonly string[] = ['report', 'documentation', 'article', 'instagram', 'linkedin', 'facebook']

/** Whether a screen of this type gets the `<Visual>` kit. */
export function themeDrawsVisuals(theme: string | null | undefined): boolean {
  return theme === VISUAL_THEME || (!!theme && VISUAL_HOST_THEMES.includes(theme))
}

/*
 * The words a person uses to ASK for a diagram. A flyer asked for "a version
 * with diagrams" came back without one: the kit was forced only on the host
 * types, the pack is `forcedOnly`, so the model never heard of `<Visual>` and
 * laid boxes out by hand. "graphique" alone is a style word in French ("un
 * flyer très graphique", "la charte graphique"), so it counts only after a
 * determiner — "des graphiques", "un graphique", "en graphique".
 */
const ASKS_FOR_VISUAL = new RegExp(
  [
    '\\bsch[eé]mas?\\b', '\\bschematic', '\\bdiagram', '\\binfograph', '\\bcharts?\\b', '\\bgraphs?\\b',
    '\\b(?:un|une|des|les?|du|ce|ces|en|deux|trois|quelques|of|a)\\s+graphiques?\\b',
    '\\bfrises?\\b', '\\btimeline', '\\borganigramme', '\\borg chart', '\\bmind ?maps?\\b', '\\bcartes? mentales?\\b',
    '\\bflowchart', '\\blogigramme', '\\bcamembert', '\\bhistogramme', '\\broadmap', '\\bfeuilles? de route\\b',
  ].join('|'),
  'i',
)

/** Whether the request asks, in words, for a diagram. */
export function requestAsksForVisual(text: string | null | undefined): boolean {
  return !!text && ASKS_FOR_VISUAL.test(text)
}

/**
 * Whether a screen gets the kit: always on the visual and host types, and on
 * any OTHER document — a flyer, a poster, a menu, a social post — when the
 * request asks for a diagram. Not on an app or a site screen, which has the
 * charts pack for its dashboards and was never asked to draw paper diagrams.
 */
export function screenDrawsVisuals(theme: string | null | undefined, isDocument: boolean, text: string | null | undefined, asked = false): boolean {
  return themeDrawsVisuals(theme) || (isDocument && (asked || requestAsksForVisual(text)))
}

/**
 * The section a document whose brief does not mention diagrams gets when the
 * request asked for them — the host types carry the same sentence in their brief.
 *
 * It says what the diagrams are FOR, because the first version only said how to
 * draw one: asked for a festival flyer "with diagrams", a model wrote every fact
 * as text first, then added a strip at the foot that drew three of the flyer's
 * slogans again — a diagram of nothing, squeezed into 180 px. The facts the
 * request gives are the diagrams' content; a diagram that repeats the page, or
 * has no structure to show, is not drawn at all.
 */
/**
 * How many <Visual> a PAGE of this format may hold — decided with the user
 * (plans/visuels.md, lot 3): ONE on what is seen at a glance (a post, a story,
 * a slide, a card), up to three on a page that is READ (an A4 or larger, a
 * report, an article). A page with no format is a web page, read like a
 * document. In between, an A5 holds two.
 */
export function visualsPerPage(page: string | null | undefined): 1 | 2 | 3 {
  if (!page) return 3
  const f = PAGE_FORMATS.find((x) => x.id === page)
  if (!f || f.kind !== 'print') return 1
  const share = (f.w * f.h) / (794 * 1123)
  return share >= 0.9 ? 3 : share >= 0.45 ? 2 : 1
}

/** The sentence that bounds a page's diagrams, as the prompts say it. */
export function visualsPerPageRule(page: string | null | undefined): string {
  const n = visualsPerPage(page)
  if (n === 1) return 'At most one <Visual> per page'
  return 'Up to ' + (n === 2 ? 'two' : 'three') + " <Visual> per page — one for each body of information that has its own structure, never two of the same family side by side, each given at least a quarter of the page's height"
}

/**
 * A diagram sits straight on its page. Decided with the user on 2026-12-02 —
 * "il ne faut surtout pas avoir ce genre de chose sinon ça paraît pas naturel":
 * every diagram came back inside a card, a sheet of paper or a bordered panel,
 * which reads as a picture pasted on the page. The layout no longer paints a
 * sheet of its own (snippets/Visual.ts), and the model is told not to add one.
 */
export const VISUAL_FRAMELESS = "Never put a <Visual> in a frame: no card, panel, border, ring, shadow, rounded box or background colour of its own around it or behind it — it sits straight on the page's ground like an illustration printed on it, and its parent is a plain layout box."

/** The DIAGRAMS section for a page of this format. */
export function visualAskedSection(page: string | null | undefined): string {
  return VISUAL_ASKED_SECTION.replace('At most one <Visual> per page', visualsPerPageRule(page))
}

export const VISUAL_ASKED_SECTION = `DIAGRAMS: the request asks for its information to be SHOWN as diagrams. The facts it gives — a programme, dates and times, steps, figures, prices, a comparison — are the diagrams' content: put them in the \`doc\` of a <Visual> and do NOT also write them out as text elsewhere on the page. A diagram never repeats what the page already says (a headline, a slogan, the price block), and never stands in for content it does not have: draw one only for information that has a structure (a sequence, parts of a whole, figures to compare, a timeline); what has none stays in the page's own layout. The person asked for diagrams, so draw AT LEAST ONE, each with the <Visual> component and a family from its card — never boxes, arrows, SVG or a chart of your own, and never a diagram you invent: not even in Libre mode, whose kits are shortcuts for everything EXCEPT a diagram the request asked for. What you may draw goes INTO the <Visual> (\`motifs\` to adapt an item's object to the subject, \`decor\` for a few ornaments), never around it: numbered steps in the page's own markup with a line drawn between their numbers is exactly the hand-made diagram this forbids. ${VISUAL_FRAMELESS} Give it a real share of the page — about a third of its height or more, never a strip at the foot — because a diagram that is short of room drops its details first. Pass the page's own colours (\`colors\`, \`ink\`, and \`ground\` the page's background exactly). At most one <Visual> per page; the rest of the page keeps its own design.`

export const VISUAL_FAMILIES = [
  'steps',
  'cycle',
  'timeline',
  'funnel',
  'pyramid',
  'comparison',
  'pros-cons',
  'matrix',
  'hub',
  'mindmap',
  'flow',
  'stats',
  'bars',
  'donut',
  'checklist',
  'venn',
  'swot',
  'before-after',
  'tree',
  'onion',
  'snake',
  'staircase',
  'converging',
  'diverging',
  'equation',
  'decision-tree',
  'user-journey',
  'fishbone',
  'treemap',
  'layers',
  'concept-map',
  'force-field',
  'quadrant-chart',
  'comparison-table',
  'radar',
  'columns',
  'line',
  'progress',
  'pictogram',
  'card-grid',
  'gantt',
  'roadmap',
  'kanban',
  'zigzag',
  'winding-road',
  'switchback',
  'hero-stat',
  'quote-stat',
  'big-list',
  'iceberg',
  'target',
  'waterfall',
  'slope',
  'bullet',
  'gauge',
  'bubbles',
  'sankey',
  'swimlane',
  'hourglass',
  'puzzle',
  'mountain',
  'spiral',
  'heatmap',
  'ring',
  'wheel',
  'tiles',
  'chevrons',
  'diamonds',
  'trend-arrow',
  'wordcloud',
  'train',
  'ripple',
  'metamorphosis',
  'growth',
  'custom',
  'first-aid',
  'books',
  'coins',
  'recycling',
  'jars',
  'ladder',
  'tickets',
  'bus-line',
  'rocket',
  'house',
  'folders',
  'podium',
  'toy-blocks',
  'beehive',
  'gears',
  'road-signs',
  'film-strip',
  'chain',
  'pill-box',
  'heartbeat',
  'abacus',
  'diplomas',
  'banknotes',
  'piggy-bank',
  'fruit-tree',
  'planet',
  'cooking-pot',
  'plates',
  'badges',
  'signpost',
  'stage',
  'calendar',
  'map-pins',
  'suitcases',
  'laptop',
  'phones',
  'building',
  'keys',
  'clipboard',
  'envelopes',
  'medals',
  'running-track',
  'balloons',
  'crayons',
  'crates',
  'field-rows',
  'conveyor',
  'factory',
  'traffic-light',
  'cones',
  'theatre',
  'frames',
  'umbrella',
  'bridge',
  'thermometer',
  'medicine-bottles',
  'blackboard',
  'notebooks',
  'bank-cards',
  'receipt',
  'wind-turbines',
  'herbarium',
  'layer-cake',
  'mugs',
  'desks',
  'corkboard',
  'fireworks',
  'market-stalls',
  'vehicles',
  'sailboats',
  'server-rack',
  'chat-bubbles',
  'rooms',
  'doors',
  'rubber-stamps',
  'filing-cabinet',
  'balls',
  'jerseys',
  'kites',
  'stacking-rings',
  'tractor',
  'silos',
  'pegboard',
  'pipeline',
  'safety-gear',
  'padlocks',
  'instruments',
  'pedestals',
  'donation-boxes',
  'round-table',
] as const

export type VisualFamily = (typeof VISUAL_FAMILIES)[number]

/**
 * The families drawn for a SUBJECT (health, money, school, transport…): an
 * object per item rather than a shape. Named apart because the card used to say
 * "the structure, not the prettiest", and a model obeying it put a health
 * poster's four contacts in an abstract `hub` with `first-aid` as a mere
 * alternative — the plate drawn for exactly that subject, unseen.
 */
export const VISUAL_THEMED_FAMILIES = [
  'first-aid', 'books', 'coins', 'recycling', 'jars', 'ladder', 'tickets', 'bus-line', 'rocket',
  'house', 'folders', 'podium', 'toy-blocks', 'beehive', 'gears', 'road-signs', 'film-strip', 'chain',
  'pill-box', 'heartbeat', 'abacus', 'diplomas', 'banknotes', 'piggy-bank',
  'fruit-tree', 'planet', 'cooking-pot', 'plates', 'badges', 'signpost',
  'stage', 'calendar', 'map-pins', 'suitcases', 'laptop', 'phones',
  'building', 'keys', 'clipboard', 'envelopes', 'medals', 'running-track',
  'balloons', 'crayons', 'crates', 'field-rows', 'conveyor', 'factory',
  'traffic-light', 'cones', 'theatre', 'frames', 'umbrella', 'bridge',
  'thermometer', 'medicine-bottles', 'blackboard', 'notebooks', 'bank-cards', 'receipt',
  'wind-turbines', 'herbarium', 'layer-cake', 'mugs', 'desks', 'corkboard',
  'fireworks', 'market-stalls', 'vehicles', 'sailboats', 'server-rack', 'chat-bubbles',
  'rooms', 'doors', 'rubber-stamps', 'filing-cabinet', 'balls', 'jerseys',
  'kites', 'stacking-rings', 'tractor', 'silos', 'pegboard', 'pipeline',
  'safety-gear', 'padlocks', 'instruments', 'pedestals', 'donation-boxes', 'round-table',
] as const satisfies readonly VisualFamily[]

/**
 * How a visual is RENDERED. One rendering since 2026-11-30, the atlas plate
 * (warm paper, muted inks, a serif, landscapes and seas under the families
 * that are a place): the fourteen others (flat, raised, 3D, glass, neon,
 * sketch…) were removed at the user's request, who preferred one finish drawn
 * in detail to many drawn thinly. A \`look\` an older screen names is drawn as
 * the atlas; the type stays so such a screen still reads.
 */
export const VISUAL_LOOKS = ['atlas'] as const
export type VisualLook = (typeof VISUAL_LOOKS)[number]
export function isVisualLook(v: unknown): v is VisualLook {
  return typeof v === 'string' && (VISUAL_LOOKS as readonly string[]).includes(v)
}

/**
 * Whether a visual moves, on a web page only: `none` (the default, and what
 * every document, post and export draws), `reveal` (an entrance in the order of
 * the content, ending on the still frame) and `flow` (that entrance, then a
 * pulse running along the connectors). The person switches it in "Visual…".
 */
export const VISUAL_MOTIONS = ['none', 'reveal', 'flow'] as const
export type VisualMotion = (typeof VISUAL_MOTIONS)[number]
export function isVisualMotion(v: unknown): v is VisualMotion {
  return typeof v === 'string' && (VISUAL_MOTIONS as readonly string[]).includes(v)
}

/**
 * A PLAYABLE diagram (`doc.play`, lib/visuals/play.ts; plans/visuels.md,
 * 13/12/2026): the items are the states of a small machine, a few buttons are
 * its events, and a press the machine does not allow is refused in one sentence
 * that gives the reason. The WORDS are the model's; the frame that travels from
 * step to step, the buttons and the status line are drawn by the component, in
 * the same finish as the rest (G1) — no drawing and no handler is the model's.
 *
 * Three rules hold it together. It is written only when the request asks for a
 * diagram somebody can operate (`requestAsksForPlay`), because a diagram that
 * grew buttons nobody asked for is a page that changed meaning. It is checked
 * with no model before anybody presses anything (`checkVisualPlay`): a machine
 * that does not hold together is taken off whole and the diagram stays still.
 * And it is drawn only where somebody can press — a capture, an export and a
 * print get the diagram alone, which is what a still of it has to be. So it is
 * a WEB PAGE's: never written on a document, and never drawn inside one
 * (lib/visuals/usage.ts — the Visual type included, which is a page).
 *
 * The bounds are read by the check, the component (injected as JSON) and the
 * prompt: retyped in one of them, they drift (the same lesson as VISUAL_BOUNDS).
 */
export const VISUAL_PLAY_BOUNDS = { events: 4, moves: 12, labelChars: 28, lineChars: 160 } as const

/** One button: something that HAPPENS, and where it leads from each step that allows it. */
export interface VisualPlayEvent {
  label: string
  /** From which step to which, by item index; `says` is the sentence shown once it has moved. */
  moves: { from: number; to: number; says?: string }[]
  /** The sentence said when it is pressed from any other step: the reason, in the subject's terms. */
  refuse?: string
}

export interface VisualPlay {
  /** The step lit first, by item index (0 when absent). */
  start?: number
  events: VisualPlayEvent[]
  /** The first status line: what to press. */
  hint?: string
  /** The word of the button that starts over. */
  again?: string
}

/*
 * The words a person uses to ASK for a diagram somebody can operate. On any
 * screen but a Visual they count only beside a word that asks for a diagram at
 * all: "un site interactif", "une documentation interactive" name a page, not a
 * machine, and the first reading of them put buttons under an article's chart.
 */
const ASKS_FOR_PLAY = /\bjouables?\b|\bplayable\b|\binteracti(?:fs?|ves?)\b|\bcliquables?\b|\bclickable\b|\bmanipulables?\b|\bmachines? [àa] [ée]tats\b|\bstate[ -]?machines?\b|\bstatecharts?\b|\bsimulateurs?\b|\bsimulators?\b/i

/** Whether the request asks, in words, for a diagram somebody can operate. */
export function requestAsksForPlay(text: string | null | undefined, visualScreen = false): boolean {
  return !!text && ASKS_FOR_PLAY.test(text) && (visualScreen || requestAsksForVisual(text))
}

/**
 * The section a run gets when the request asked for one. It says what a button
 * IS before it says how to write one: asked for "buttons", a model writes
 * Next / Previous, which is a slideshow and not a machine — nothing can be
 * refused, so nothing is learnt by pressing.
 */
export const VISUAL_PLAY_SECTION = `PLAYABLE DIAGRAM: the request asks for a diagram the visitor can OPERATE. Give ONE <Visual> a \`play\` inside its \`doc\`: its items are then the STATES of a small machine, and \`play\` says what can happen — \`play: { start: 0, hint: "…", again: "…", events: [{ label: "…", moves: [{ from: 0, to: 1, says: "…" }], refuse: "…" }] }\`.
- \`events\` are the buttons, two to ${VISUAL_PLAY_BOUNDS.events}. Each \`label\` names something that HAPPENS — an action or an occurrence ("Order", "It rains", "Pay") — in at most three words: never a state's name, never "Next" or "Previous".
- \`moves\` say from which item to which this event leads, by item index from 0. An event may be allowed from several states, never twice from the same one. \`says\` is one short sentence about what just happened.
- \`refuse\` is the one sentence said when the button is pressed from any OTHER state. It gives the REASON in the subject's own terms ("Not yet: the order has not been paid."), never "Not allowed". Every event that is not allowed from every state needs one.
- \`start\` is the item lit first, and every state a move leaves must be reachable from it. \`hint\` is the first line, telling what to press; \`again\` is the word of the button that starts over.
- Take a family whose items are the steps of a path the frame can travel: a road, a line with its stops, a conveyor, a row of objects.
- The machine is TRUE to the text: an order of steps, a condition, a loop the text gives. Never invent a rule to have one more button.
Mocky draws the buttons, the status line and the frame round the current step: add no button, no state and no handler of your own around the <Visual>. A machine that does not hold together is removed, and the diagram stays still.`

/**
 * What a WEB PAGE is told beside it, when the request asked one for a playable
 * diagram. A Visual's brief already says "never draw the diagram yourself", and
 * a document's says the facts ARE the diagram; a landing page was told nothing,
 * and one came back with a mountain drawn by hand in a white line, a second
 * mountain in a custom component beside it, and a slider under each
 * (2026-12-13). So: one diagram, by `<Visual>`, in the section's colours, and
 * its buttons are the only controls for what the request says the visitor does.
 */
/** The same for a diagram of the catalogue a person chose for a web page and that is not operated: who draws it, once, in which colours. */
export const VISUAL_ON_PAGE_SECTION = `THE DIAGRAM ON THIS PAGE is drawn by ONE <Visual>, and by nothing else: no SVG, chart, illustration or boxes of your own for it, no component of your own and no custom component that draws the same thing, and no second drawing of it beside the first.
- It is drawn in the section's own colours: \`ground\` is the section's background, \`ink\` its text colour, \`colors\` the page's accents. Never a white card on a dark section.
- Give it a box of its own with a real height (a \`h-[520px]\` or more, the full width of its column): it is the section's subject, not an ornament beside a list.
- It may enter in the order of its content: \`motion="reveal"\`.`

export const VISUAL_PLAY_ON_PAGE_SECTION = `THE DIAGRAM ON THIS PAGE is drawn by ONE <Visual>, and by nothing else: no SVG, chart, illustration or boxes of your own for it, no component of your own and no custom component that draws the same thing, and no second drawing of it beside the first.
- Whatever the request says the visitor DOES with it — choose, compare, move on, a slider, a hover — is its \`play\`: the diagram's buttons are its only controls. Write no slider, input, tab or hover panel of your own for the same job; say what each state means in that item's \`detail\`.
- It is drawn in the section's own colours: \`ground\` is the section's background, \`ink\` its text colour, \`colors\` the page's accents. Never a white card on a dark section.
- Give it a box of its own with a real height (a \`h-[520px]\` or more, the full width of its column): it is the section's subject, not an ornament beside a list.`

/**
 * Créatif (lib/creative.ts) asked for bolder design, and a diagram drawn in a
 * row of boxes is the office-software chart the person was avoiding: the model
 * is asked for an expressive family, a decor and room.
 */
export const VISUAL_CREATIVE_SECTION = `CREATIVE DIAGRAMS — this project is in Creative mode, so a diagram must not look like an office-software chart:
- When the items can be drawn (people, places, objects), a family whose objects ARE them. Otherwise, among the families the content allows, pick the most expressive one: a winding road or a switchback for a plan, a mountain for a climb, an iceberg, a target or an onion for levels, a Venn or a ring for parts that combine.
- \`variant\` "solid" for strong colour fields.
- Give it a \`decor\` that belongs to the page (see the card): a burst behind the highlighted item, hand-drawn marks, a texture, in the palette — sparingly, never under the words.
- Give it room and scale: it is a centrepiece of the page, not an illustration in a corner.
- The palette, the typefaces and the figures stay exactly as given: bold in form, never in facts.`

/**
 * The rules of the diagrams already on a screen, for a pass that rewrites it
 * (screenPasses.ts `editScreen`). A new screen got VISUAL_ASKED_SECTION and the
 * kit's card; an edit got the card alone, and "change the whole look" read
 * against a card that only says how to DRAW a diagram came back with the
 * diagrams redrawn by hand, rewritten or left in the old colours. Only on a
 * screen that has one, so every other edit's prompt is what it was.
 */
export const VISUAL_EDIT_SECTION = `DIAGRAMS ALREADY ON THIS SCREEN: every <Visual> is a diagram the person kept. It stays a <Visual> — never redrawn as boxes, arrows, SVG or a chart of your own, never turned into text, never removed, and no other one added unless the request asks for it. Its \`family\`, its \`layout\`, its drawings (\`motifs\`, \`scene\`) and its \`doc\` (every item, label, detail and value) change only when the request is explicitly about that diagram. Its look changes only through its own props: \`colors\`, \`ink\`, \`ground\`, \`variant\`, \`radius\`, \`headingFont\`.`

/** The same, when the edit restyles the screen under a new direction (lib/redirection.ts). */
export const VISUAL_RESTYLE_SECTION = `In this restyle, give every <Visual> the new direction through those props: \`colors\` one to four hexes of the NEW palette, \`ink\` and \`ground\` the text and background colours of the section it now sits on, \`variant\` if the new direction calls for it. Its \`family\` and \`doc\` stay exactly as they are.`


/**
 * A family's COMPOSITIONS: other arrangements of the same content, picked by
 * name (`layout`), the first being the drawing the family always had — so a
 * visual that names none is drawn as before. Switching is one attribute, no
 * model (G2). Decided with the user, plans/visuels.md, lot 5; the other
 * families get theirs as they come.
 */
export const VISUAL_LAYOUTS: Partial<Record<VisualFamily, readonly string[]>> = {
  steps: ['cards', 'circles', 'staggered', 'column'],
  timeline: ['auto', 'vertical'],
  stats: ['grid', 'hero', 'plain'],
  bars: ['bars', 'lollipop'],
  cycle: ['boxes', 'circles'],
  'card-grid': ['grid', 'bento'],
  checklist: ['list', 'columns'],
  mountain: ['summit', 'range'],
  pyramid: ['bands', 'side'],
  'winding-road': ['wave', 's-curve'],
  switchback: ['horizontal', 'vertical'],
  ring: ['segments', 'arrows'],
  'trend-arrow': ['rising', 'falling'],
  custom: ['stages', 'around', 'branches', 'callouts', 'grid'],
}

/** The compositions a family offers, its usual one first; empty when it has no choice. */
export function visualLayoutsFor(family: string | null | undefined): readonly string[] {
  return (family && VISUAL_LAYOUTS[family as VisualFamily]) || []
}

export function isVisualLayout(family: string | null | undefined, v: unknown): v is string {
  return typeof v === 'string' && visualLayoutsFor(family).includes(v)
}

/** How the boxes are painted. Three, so a family is not one look. */
export const VISUAL_VARIANTS = ['soft', 'solid', 'outline'] as const
export type VisualVariant = (typeof VISUAL_VARIANTS)[number]

export function isVisualFamily(v: unknown): v is VisualFamily {
  return typeof v === 'string' && (VISUAL_FAMILIES as readonly string[]).includes(v)
}
export function isVisualVariant(v: unknown): v is VisualVariant {
  return typeof v === 'string' && (VISUAL_VARIANTS as readonly string[]).includes(v)
}

/** One idea of the text. */
export interface VisualItem {
  label: string
  detail?: string
  /** A Phosphor icon name (lib/visuals/icons.ts); the old `Icon` names still resolve. */
  icon?: string
  /** A figure TAKEN FROM THE TEXT — `numbers.ts` removes one it cannot find there. */
  value?: number
  unit?: string
  children?: (string | { label: string; detail?: string })[]
  /**
   * The item the visual is ABOUT. One per document. Where the family gives it a
   * place (a hub's centre, a tree's root, a Venn's overlap) it takes that place;
   * elsewhere its box grows and is filled, and on a chart the others turn grey.
   */
  emphasis?: boolean
  /** A short annotation from the text, laid beside the item with a hairline. */
  note?: string
  /** A position, not a figure: a quadrant chart's x and y, a journey's feeling (y, −2 to 2). */
  x?: number
  y?: number
  /** A Gantt bar's span, in the unit of `axes.x` (week 1 to week 4). */
  start?: number
  end?: number
  /** What `value` is a part of, for a pictogram ("7 out of 10"); a bullet chart's target. */
  total?: number
  /** The EARLIER figure of a slope chart (`value` is the later one), checked like `value`. */
  from?: number
}

/** The content, the same for every family. */
export interface VisualDoc {
  title?: string
  subtitle?: string
  items: VisualItem[]
  /** Arrows between items, by their index in `items` (a flowchart's paths). */
  relations?: { from: number; to: number; label?: string; value?: number }[]
  /** A matrix's two axes. */
  axes?: { x?: string; y?: string }
  /** "Source: …" under a chart. */
  source?: string
  /**
   * A reference line across a bar, column or line chart — a target, an average.
   * Its value is a figure, checked against the text like an item's (G3).
   */
  reference?: { value: number; label?: string }
  /** A comparison table's rows; each option's children are its cells, in this order. */
  criteria?: string[]
  /** A quadrant chart's four zones, top-left, top-right, bottom-left, bottom-right. */
  quadrants?: string[]
  /** The machine of a playable diagram (VISUAL_PLAY_BOUNDS above); absent, the diagram is still. */
  play?: VisualPlay
}

/**
 * What each family needs to be drawn honestly. `min`/`max` bound the items;
 * the flags are what a family cannot draw without. A family that refuses a
 * document is not offered for it, and the dialog says which bound it is.
 */
export interface FamilyBounds {
  min: number
  max: number
  /** Every item carries a `value` (a chart, a row of key figures). */
  values?: true
  /** Every item carries `children` (the columns of a comparison). */
  children?: true
  /** Exactly `min` items (`pros-cons` is two, `matrix` four). */
  exact?: true
  /** The document gives `relations` (a decision tree, a concept map). */
  relations?: true
  /** Every item carries `x` and `y` (a quadrant chart). */
  positions?: true
  /** Every item carries `y`, a feeling from −2 to 2 (a customer journey). */
  scores?: true
  /** Every item carries `start` and `end` (a Gantt chart). */
  spans?: true
  /** At least one item carries a `value` (a quotation against a figure). */
  someValue?: true
  /** Every item carries `from`, its earlier figure (a slope chart). */
  froms?: true
  /** Every item carries `total`, its target (a bullet chart). */
  totals?: true
  /** Every relation carries the flow as its `value` (a Sankey). */
  flows?: true
  /** Two lanes or more in `criteria`, and every item's `y` one of them (a swimlane). */
  lanes?: true
}

export const VISUAL_BOUNDS: Record<VisualFamily, FamilyBounds> = {
  steps: { min: 2, max: 8 },
  cycle: { min: 3, max: 8 },
  timeline: { min: 2, max: 10 },
  funnel: { min: 3, max: 6 },
  pyramid: { min: 3, max: 6 },
  comparison: { min: 2, max: 3, children: true },
  'pros-cons': { min: 2, max: 2, children: true, exact: true },
  matrix: { min: 4, max: 4, exact: true },
  hub: { min: 3, max: 8 },
  mindmap: { min: 2, max: 6 },
  flow: { min: 2, max: 8 },
  stats: { min: 2, max: 6, values: true },
  bars: { min: 2, max: 10, values: true },
  donut: { min: 2, max: 6, values: true },
  checklist: { min: 2, max: 10 },
  venn: { min: 2, max: 4 },
  swot: { min: 4, max: 4, children: true, exact: true },
  'before-after': { min: 2, max: 2, exact: true },
  tree: { min: 2, max: 6 },
  onion: { min: 3, max: 5 },
  snake: { min: 5, max: 12 },
  staircase: { min: 3, max: 6 },
  converging: { min: 3, max: 6 },
  diverging: { min: 3, max: 6 },
  equation: { min: 3, max: 5 },
  'decision-tree': { min: 3, max: 12, relations: true },
  'user-journey': { min: 3, max: 8, scores: true },
  fishbone: { min: 3, max: 7 },
  treemap: { min: 2, max: 12, values: true },
  layers: { min: 3, max: 6 },
  'concept-map': { min: 4, max: 10, relations: true },
  'force-field': { min: 2, max: 2, children: true, exact: true },
  'quadrant-chart': { min: 3, max: 12, positions: true },
  'comparison-table': { min: 2, max: 4, children: true },
  radar: { min: 3, max: 8, values: true },
  columns: { min: 2, max: 12, values: true },
  line: { min: 3, max: 20, values: true },
  progress: { min: 2, max: 6, values: true },
  pictogram: { min: 1, max: 3, values: true },
  'card-grid': { min: 3, max: 9 },
  gantt: { min: 2, max: 10, spans: true },
  roadmap: { min: 3, max: 8 },
  kanban: { min: 2, max: 5, children: true },
  zigzag: { min: 3, max: 8 },
  'winding-road': { min: 3, max: 6 },
  switchback: { min: 3, max: 5 },
  'hero-stat': { min: 1, max: 3, values: true },
  'quote-stat': { min: 2, max: 2, exact: true, someValue: true },
  'big-list': { min: 3, max: 6 },
  iceberg: { min: 2, max: 6 },
  target: { min: 2, max: 5 },
  waterfall: { min: 3, max: 10, values: true },
  slope: { min: 2, max: 8, values: true, froms: true },
  bullet: { min: 1, max: 6, values: true, totals: true },
  gauge: { min: 1, max: 3, values: true },
  bubbles: { min: 2, max: 8, values: true },
  sankey: { min: 3, max: 10, relations: true, flows: true },
  swimlane: { min: 3, max: 10, lanes: true },
  hourglass: { min: 3, max: 7 },
  puzzle: { min: 3, max: 6 },
  mountain: { min: 3, max: 6 },
  spiral: { min: 3, max: 8 },
  heatmap: { min: 2, max: 8, children: true },
  ring: { min: 3, max: 8 },
  wheel: { min: 3, max: 8 },
  tiles: { min: 2, max: 6 },
  chevrons: { min: 3, max: 7 },
  diamonds: { min: 3, max: 8 },
  'trend-arrow': { min: 3, max: 6 },
  wordcloud: { min: 5, max: 30 },
  train: { min: 3, max: 6 },
  ripple: { min: 3, max: 7 },
  metamorphosis: { min: 3, max: 6 },
  growth: { min: 2, max: 6 },
  custom: { min: 2, max: 6 },
  'first-aid': { min: 3, max: 6 },
  books: { min: 3, max: 6 },
  coins: { min: 3, max: 6 },
  recycling: { min: 2, max: 5 },
  jars: { min: 3, max: 8 },
  ladder: { min: 3, max: 6 },
  tickets: { min: 3, max: 5 },
  'bus-line': { min: 3, max: 7 },
  rocket: { min: 3, max: 5 },
  house: { min: 3, max: 5 },
  folders: { min: 3, max: 5 },
  podium: { min: 2, max: 5 },
  'toy-blocks': { min: 3, max: 6 },
  beehive: { min: 3, max: 7 },
  gears: { min: 3, max: 6 },
  'road-signs': { min: 3, max: 5 },
  'film-strip': { min: 3, max: 5 },
  chain: { min: 3, max: 6 },
  'traffic-light': { min: 3, max: 3, exact: true },
  'cones': { min: 2, max: 6 },
  'theatre': { min: 2, max: 5 },
  'frames': { min: 2, max: 6 },
  'umbrella': { min: 2, max: 5 },
  'bridge': { min: 2, max: 6 },
  'thermometer': { min: 2, max: 6 },
  'medicine-bottles': { min: 2, max: 6 },
  'blackboard': { min: 2, max: 5 },
  'notebooks': { min: 2, max: 6 },
  'bank-cards': { min: 2, max: 5 },
  'receipt': { min: 2, max: 7 },
  'wind-turbines': { min: 2, max: 6 },
  'herbarium': { min: 2, max: 6 },
  'layer-cake': { min: 2, max: 5 },
  'mugs': { min: 2, max: 6 },
  'desks': { min: 2, max: 5 },
  'corkboard': { min: 2, max: 6 },
  'fireworks': { min: 2, max: 6 },
  'market-stalls': { min: 2, max: 5 },
  'vehicles': { min: 2, max: 6 },
  'sailboats': { min: 2, max: 6 },
  'server-rack': { min: 2, max: 6 },
  'chat-bubbles': { min: 2, max: 6 },
  'rooms': { min: 2, max: 6 },
  'doors': { min: 2, max: 6 },
  'rubber-stamps': { min: 2, max: 6 },
  'filing-cabinet': { min: 2, max: 6 },
  'balls': { min: 2, max: 6 },
  'jerseys': { min: 2, max: 6 },
  'kites': { min: 2, max: 6 },
  'stacking-rings': { min: 2, max: 6 },
  'tractor': { min: 2, max: 4 },
  'silos': { min: 2, max: 6 },
  'pegboard': { min: 2, max: 6 },
  'pipeline': { min: 3, max: 6 },
  'safety-gear': { min: 2, max: 6 },
  'padlocks': { min: 2, max: 6 },
  'instruments': { min: 2, max: 6 },
  'pedestals': { min: 2, max: 6 },
  'donation-boxes': { min: 2, max: 6 },
  'round-table': { min: 3, max: 8 },
  'balloons': { min: 2, max: 6 },
  'crayons': { min: 2, max: 7 },
  'crates': { min: 2, max: 6 },
  'field-rows': { min: 2, max: 6 },
  'conveyor': { min: 3, max: 6 },
  'factory': { min: 2, max: 5 },
  'building': { min: 2, max: 6 },
  'keys': { min: 2, max: 6 },
  'clipboard': { min: 2, max: 7 },
  'envelopes': { min: 2, max: 6 },
  'medals': { min: 2, max: 5 },
  'running-track': { min: 2, max: 6 },
  'stage': { min: 2, max: 6 },
  'calendar': { min: 2, max: 6 },
  'map-pins': { min: 2, max: 6 },
  'suitcases': { min: 2, max: 6 },
  'laptop': { min: 2, max: 8 },
  'phones': { min: 2, max: 5 },
  'fruit-tree': { min: 2, max: 8 },
  'planet': { min: 2, max: 8 },
  'cooking-pot': { min: 2, max: 6 },
  'plates': { min: 2, max: 5 },
  'badges': { min: 2, max: 6 },
  'signpost': { min: 2, max: 6 },
  'pill-box': { min: 3, max: 7 },
  'heartbeat': { min: 3, max: 6 },
  'abacus': { min: 2, max: 6 },
  'diplomas': { min: 2, max: 5 },
  'banknotes': { min: 2, max: 6 },
  'piggy-bank': { min: 2, max: 5 },
}

/** The most items any family draws; the schema refuses more. */
export const VISUAL_MAX_ITEMS = Math.max(...Object.values(VISUAL_BOUNDS).map((b) => b.max))
/** Label and detail lengths the prompt asks for (the layout shrinks type before it gives up). */
export const VISUAL_LABEL_WORDS = 5
export const VISUAL_DETAIL_WORDS = 20

/**
 * When each family is the RIGHT one, in English for the model's card. Three
 * clauses: what the text says, what the family shows, and the common misuse.
 */
export const FAMILY_USE: Record<VisualFamily, string> = {
  steps: 'a linear process done in order (how to, onboarding, method) — not for things that merely sit side by side',
  cycle: 'a process that loops back to its start (a feedback loop, a yearly rhythm) — only if the last step really leads to the first',
  timeline: 'dated events or phases (a history, a roadmap): put the date or period in the label — not for an undated process',
  funnel: 'a stage-by-stage narrowing (a sales funnel, a selection), widest first; values, if the text gives them, must shrink — not for levels of importance (that is a pyramid)',
  pyramid: 'a hierarchy built from a base (needs, priorities, levels), the TOP item first — when the levels are nested around a core, use onion',
  comparison: 'two or three options compared point by point: each item is an option, its children are its points — with many points on the same criteria, a comparison-table reads better',
  'pros-cons': 'exactly two columns, advantages then drawbacks: the first item is the pros, the second the cons, the points are children',
  matrix: 'a 2×2 grid (priorities, positioning): exactly four items in reading order (top-left, top-right, bottom-left, bottom-right) and the two axes in `axes` — to place many things on two axes, use quadrant-chart',
  hub: 'one central idea and the parts around it (pillars, components, stakeholders), drawn as a constellation: mark the centre `emphasis`, or it is the title — when the parts are equal slices of one whole, use wheel',
  mindmap: 'a topic split into branches with sub-points: the title is the centre, each item a branch, its children the sub-points — when the links between notions have names, use concept-map',
  flow: 'a flowchart with branches or merges: give `relations` between item indexes, with a short label for a decision path ("Oui", "Non") — for a journey with no branches, use winding-road',
  stats: 'a few key figures, each item a number with its unit and what it measures — only figures the text states — when ONE figure is the point, use hero-stat; to compare the figures with each other, use bars',
  bars: 'quantities to compare (a ranking, a breakdown): every item a value in the same unit — not for a trend over time (line or columns) nor for shares of a whole (donut)',
  donut: 'shares of a whole (a budget, a mix): every item a part, in the same unit — with many parts of very different sizes, use treemap',
  checklist: 'things to do or to have (a to-do, criteria, a packing list): each item one check — not for a sequence whose order matters',
  venn: 'two or three sets and what they share: each set an item, and the overlap as ONE more item marked `emphasis` — not for options compared point by point',
  swot: 'strengths, weaknesses, opportunities, threats, in that order: exactly four items, their points as children',
  'before-after': 'a change from one state to another: exactly two items, before then after, with their points as children — when the change is in figures, use slope',
  tree: 'a hierarchy that branches (an org chart, a breakdown): the root marked `emphasis` (or it is the title), each branch an item, its leaves the children — when the branches are amounts of a whole, use treemap',
  onion: 'nested layers from a core outwards (an ecosystem, circles of influence): the FIRST item is the core, the last the outer ring — when the centre is a goal to aim at, use target',
  snake: 'a long process (six to twelve steps) laid in rows that turn back, like a board game — for five steps or fewer, use steps',
  staircase: 'a progression that climbs (maturity levels, a career, growing stakes), lowest step first — when the last stage is a summit reached, mountain says it more strongly',
  converging: 'several causes, inputs or contributions that lead to ONE result, drawn as streams meeting: the result is the item marked `emphasis` (or the last) — when the parts simply add up, use equation',
  diverging: 'ONE source that leads to several outcomes or uses: the source is the item marked `emphasis` (or the first) — when the quantities matter, use sankey',
  equation: 'a few ingredients that add up to a result (A + B + C = D): the result is the last item — when the pieces fit together with no result of their own, use puzzle',
  'decision-tree': 'questions answered yes or no that lead to outcomes: the first item is the first question, `relations` go from a question to its answers with the answer ("Oui", "Non") as label',
  'user-journey': 'a customer or user journey: each stage an item, with `y` how it feels from −2 (bad) to 2 (good) — judged from the text, not a figure',
  fishbone: 'the causes of one problem (an Ishikawa diagram): the problem is the item marked `emphasis` (or the title), each other item a category of causes with the causes as children',
  treemap: 'a whole split into parts of very different sizes (a budget, market shares): every item a value in the same unit — with three or four parts, a donut reads faster',
  layers: 'a stack of layers, the top one first (an architecture, a tech stack, levels of a system): an item per layer, its parts as children — when the layers are nested around a core, use onion',
  'concept-map': 'notions linked by named relations (a course, an ecosystem): `relations` between item indexes, each with a short verb as label',
  'force-field': 'forces for and against a change: exactly two items, the driving forces then the restraining ones, each force a child',
  'quadrant-chart': 'things placed on two axes (impact/effort, price/quality, power/interest): each item with `x` and `y` from 0 to 10, the two axes in `axes`, the four zones in `quadrants` (top-left, top-right, bottom-left, bottom-right)',
  'comparison-table': 'options compared on several criteria in a grid: each item an option, `criteria` the rows, each option\'s children its cells in that order ("Oui", "Non" or a short value)',
  radar: 'a profile scored on several axes (skills, a product on five criteria): every item an axis with a value in the same unit — to place things on two axes, use quadrant-chart',
  columns: 'quantities over a few periods or categories, as vertical columns: every item a value in the same unit — not for a long series (that is a line)',
  line: 'a trend over time (months, years): every item a period with a value in the same unit, in order — with only two moments per series, use slope',
  progress: 'rates or completion (goals reached, scores): every item a value, a percentage when the unit is "%" — against a target that is not 100 %, use bullet; one rate set large, use gauge',
  pictogram: 'one striking proportion ("7 people out of 10"): an item per proportion, `value` the part and `total` the whole when it is not a percentage',
  'card-grid': 'a set of equal points (benefits, features, services), each an item with an icon — not for a sequence',
  gantt: 'a schedule of tasks with durations: each task with `start` and `end` in one unit (week numbers, months), the unit in `axes.x`',
  roadmap: 'milestones along a road (a product roadmap, a plan for the year): the date or period in the label — for dated events with no road to travel, use timeline',
  kanban: 'work by status (to do, doing, done): each item a column, its cards as children',
  zigzag: 'a short list of key points read in turn, alternating left and right of a line — when the order is a process, use steps',
  'winding-road': 'a journey of milestones drawn as a winding road with pins (a product roadmap, the stages of a project, a career path): the date or period in the label, three to six stops',
  switchback: 'a journey with big ups and downs drawn as a mountain road in wide bends, from the top of the frame to the bottom (a project with its hard and easy stretches, a climb towards a goal): three to five stops, the date or period in the label',
  'hero-stat': 'ONE figure that is the point of the text, set huge with what it measures and a sentence on why it matters (a record, a result, a share): the first item or the one marked `emphasis` is the figure, up to two more as small supporting figures — only figures the text states',
  'quote-stat': 'a quotation set against one figure (a testimony and its result, a promise and its proof): exactly two items, the quote as the `detail` of one (its `label` the person or the source) and the figure as the `value` of the other',
  'big-list': 'a few key points set as a typographic list with large numerals (the reasons to come, the rules, the essentials) — for points read in turn whose order is a reading order, not a process',
  iceberg: 'what shows and what lies beneath (the visible part of a problem and its hidden causes, a price and its hidden costs): the FIRST item is what shows above the water, the others are hidden beneath it',
  target: 'a goal and what surrounds it, from the bullseye outwards (an aim and its means, a core audience and its circles): the FIRST item is the bullseye, the others the rings around it, outermost last — not for nested layers of a system (that is an onion)',
  waterfall: 'how one total becomes another (a budget from planned to spent, revenue down to profit): the FIRST item is the starting total and the LAST the end total, both drawn from zero; the items between are what adds (a positive value) or takes away (a negative value) — every figure from the text',
  slope: 'figures that changed between two moments, compared side by side (each team, product or region before and after): each item a series with `from` its earlier figure and `value` its later one, the two moments named in `axes` (`x` the earlier, `y` the later) — for a trend over many periods, use line',
  bullet: 'results against their targets (sales against the goal, progress against a plan): each item a measure, `value` what was reached and `total` the target, in the same unit',
  gauge: 'one to three rates on a dial (a satisfaction score, a share of a goal reached): each item a value, a percentage when the unit is "%", else `total` is the maximum — for several rates side by side, use progress',
  bubbles: 'quantities of the same kind compared by area when there is no order between them (market shares, audiences, budgets of several projects): every item a value in the same unit — not for a few close values (that is bars)',
  sankey: 'how quantities flow from sources to destinations (a budget split into uses, visitors from channels to outcomes): an item per node, `relations` from a node to the next carrying the flow as `value` — every flow from the text',
  swimlane: 'who does what, in which order (a process shared between people or teams): `criteria` the lanes — the people or teams — and each item a step, in order, with `y` the index of its lane from 0',
  hourglass: 'what widens, narrows to one point, then widens again (many inputs, one decision, many effects): items from top to bottom, the narrowest the one marked `emphasis` (else the middle one)',
  puzzle: 'the pieces that only together make a whole (the parts of an offer, the conditions of a success): an item per piece, three to six — not for a sequence',
  mountain: 'a climb towards a goal, stage by stage (a project to its launch, a training to a level): items from the foot to the summit, the LAST is the summit',
  spiral: 'a progression that comes back to the same ground at a higher level (iterations, learning loops, seasons that grow): items from the centre outwards, in order — not for a plain cycle',
  heatmap: 'a grid of levels (risks by likelihood and impact, attendance by day and hour, scores by team and criterion): each item a row, `criteria` the column names, its `children` the cells in that order — a number or a short word per cell; the larger the number, the stronger the colour',
  ring: 'stages or parts arranged around a whole, read clockwise from the top (the pillars of an offer, the seasons of a year, the services of a team): an item per segment, each with an icon, three to eight — when the last stage leads back to the first, the "arrows" composition says so',
  wheel: 'a whole split into equal parts that are NAMED, not measured (the areas of a programme, the values of a team, the rooms of a venue): an item per slice, the title in the centre — not for amounts, which a wheel would show as equal',
  tiles: 'two to six ideas of equal weight set as large coloured tiles (the risks to watch, the pillars of a plan, the four corners of a strategy): an item per tile with an icon and a short detail — when the order matters, use chevrons',
  chevrons: 'ordered or dated stages read left to right as a strip of arrows (a programme, the years of a project, a method in phases): an item per stage, the date or period in the label, its words above and below the strip in turn — for a journey with turns, use winding-road',
  diamonds: 'a few stages or key points read left to right, each a lit diamond with its icon, set above and below a line in turn (a method, the strengths of an offer, the stops of a tour): three to eight — for dated stages on a strip, use chevrons',
  'trend-arrow': 'the stages of a progression with its ups and downs, along one big zigzag arrow that rises (the "falling" composition makes it fall): an item per bend, three to six — for a climb to one summit, use mountain',
  wordcloud: 'the words a text or a survey keeps coming back to (what the public says, the themes of a debate): an item per word or short phrase, `value` its count when the text gives one, else the most important first; five to thirty — not for the parts of a whole',
  train: 'several factors, causes or forces that pull ONE outcome along together (what slows a project, what drives growth): a car per item behind an engine, the first item the engine — the one that pulls hardest — not for a sequence in time (that is chevrons)',
  ripple: 'one subject at the centre and what feeds it or spreads from it (the sources of an energy mix, the effects of a decision): the centre is the item marked `emphasis`, or the title; the others stand on either side, led to the water — not for nested layers (that is an onion)',
  metamorphosis: 'a transformation through stages, from a beginning to an accomplished state (a learner becoming an expert, a product maturing): the first item is the beginning, the last the accomplished state — not for the steps of a procedure (that is flow)',
  growth: 'something that grows stage by stage (a brand, a community, a skill), the smallest first: a pot per item and the plant bigger in each — give every item an icon, drawn on its pot',
  custom: 'a diagram you DRAW for its subject, whenever the items are people, places or objects and no family above draws THOSE things: your own drawing of each item (`motifs`, required here) and of the subject they turn on (`m0`), arranged by `layout` — in a row, around the subject, as branches from it, or as captions on it',
  'first-aid': 'what to have or to do to take care of someone (a first-aid kit, health reflexes, the steps of care): an object of the kit per item, the words under it — health and care subjects',
  books: 'knowledge that builds up, the base first (a curriculum, the levels of a training, what one learns in order): a book per item, the first at the bottom of the pile — education and learning',
  coins: 'money or a quantity that grows (savings, a budget by step, revenue over the years): a stack of coins per item, taller each time — or by its `value` when every item has one',
  recycling: 'things to sort into kinds (waste sorting, categories of documents, where each thing goes): a bin per item with its icon on it — ecology and environment',
  jars: 'ingredients, supplies or resources set side by side (a recipe\'s ingredients, what a pantry or a stock holds): a jar per item, its words on the jar\'s label — food and cooking',
  ladder: 'a career or a progression in grades climbed one at a time (from intern to manager, skill levels): a rung per item from the bottom — employment and HR',
  tickets: 'the parts of an event or an offer to choose from (passes, the days of a festival, the formulas of a ticket office): a ticket per item, its words on the ticket — events and shows',
  'bus-line': 'a route with stops (a journey, the stages of a trip, a service\'s stops along a line): a stop per item along a bus line — transport and mobility',
  rocket: 'a launch or a project built in stages, the foundation first (a product launch, a startup\'s stages, a digital project): a stage of the rocket per item, the first the booster, the last the nose — digital and technology',
  house: 'something built from its foundations up (a home project, the base of an organisation, layers of a strategy): the first item the foundations, the last the roof — housing and building',
  folders: 'the documents or files a procedure needs (papers to provide, the folders of an administrative file): a folder per item, its words on the folder — paperwork and administration',
  podium: 'a ranking where the first matters most (the winners, the top priorities, a ranking of results): the first item on the highest step with a cup, the next on either side — sport and competitions',
  'toy-blocks': 'stages of growing up or of learning the basics, small to large (a child\'s development, the first skills, building blocks of a project): a toy block per item, larger each time — childhood and family',
  beehive: 'members or tasks of one community working together (the roles of a team, the actions of a cooperative, the cells of a network): a cell of the comb per item — agriculture, nature and cooperation',
  gears: 'mechanisms that drive each other (a production chain, departments that depend on each other, causes and effects in a machine): a gear per item, each turning the next — industry and workshops',
  'road-signs': 'rules, warnings or instructions to respect (safety rules, what is forbidden or required, prevention advice): a road sign per item with its icon — safety and prevention',
  'film-strip': 'scenes or moments of a story in order (the programme of a cultural event, the chapters of a story, the highlights of a year): a frame of film per item — culture and leisure',
  chain: 'links that hold together and depend on each other (partners of a network, the links of solidarity, a supply chain): a link per item, each through the next — social and solidarity',
  'pill-box': 'what to take or to do at set times (a treatment, the doses of the week, daily care): a compartment of a pill organiser per item, its lid open — health and care subjects',
  'heartbeat': 'the moments or signs that follow one another in a body or a care (the stages of a recovery, the signs to watch, a day at the hospital): a patient monitor, a beat of the trace per item — health and care subjects',
  'abacus': 'what is learnt or counted, row by row (the subjects of a programme, the results of a class, the skills of a level): an abacus, a rod per item, its beads counted from its value when every item has one — education and school subjects',
  'diplomas': 'qualifications or levels obtained one after the other (degrees, certificates, the levels of a training): a diploma per item, unrolled between its rods with its seal, each a little taller than the last — education and training subjects',
  'banknotes': 'sums of money to compare or that grow (a budget by item, prices, savings, what something costs): a pile of banknote bundles per item, as high as its figure when every item has one — money and finance subjects',
  'piggy-bank': 'what goes into a sum saved or collected (the sources of a budget, ways to save, the contributions to a fund): a piggy bank, each item a coin on its way into the slot — money and saving subjects',
  'fruit-tree': 'what one thing bears or gives (the benefits of an action, what a forest gives, the fruits of a project): a tree in the middle, each item a fruit of its crown with its caption beside — nature and ecology subjects',
  'planet': 'places or actions spread over the world (the sites of a network, global causes, the climate actions of a plan): the Earth with a pin per item, its caption beside it — ecology and world subjects',
  'cooking-pot': 'what goes into one result (the ingredients of a recipe, the parts of a mix, what makes a good meal): each item an ingredient in its bowl, an arrow from each into the pot — cooking and food subjects',
  'plates': 'the courses or dishes of a meal in order (a menu, a tasting, the meals of a day): a place set per item — a mat in its colour, napkin, cutlery — the plate holding a real dish in turn (a soup, a main course, a tart, a salad, pasta, fish) — cooking and food subjects',
  'badges': 'the people or roles of a team (who does what, the jobs of a service, the contacts to know): a name badge on its lanyard per item — work and team subjects',
  'signpost': 'the ways one can go from one place (career paths, the options after a training, where to turn): a signpost with a board per item pointing left or right, the words on the board — work and orientation subjects',
  'stage': 'the acts, guests or highlights of an event (a line-up, the speakers of a conference, the moments of a show): a stage under its lighting rig, a spotlight per item, its words under the boards — events and show subjects',
  'calendar': 'dates or deadlines in order (the dates of an event, the deadlines of a registration, the meetings of a season): a calendar page per item, its day marked — events and planning subjects',
  'map-pins': 'places to go through or to find (a route, the sites of a visit, the meeting points, where things are): a street map as a phone shows one, a marker per item and the route drawn along the streets between them — transport and travel subjects',
  'suitcases': 'what to take or to plan for a trip (luggage, documents to bring, the stages of a journey, the travellers): a suitcase per item, each its own size, with its stickers — transport and travel subjects',
  'laptop': 'the parts of a digital tool or service (the features of an app, the tabs of a website, what to do online): a laptop in the middle, a window on its screen per item and its caption beside it — digital and computing subjects',
  'phones': 'the screens or steps of an app (sign up, choose, pay, a journey on a phone): a smartphone per item, its screen in the item colour with its icon — digital and mobile subjects',
  'building': 'what sits one level above another (the floors of a building, the services of a residence, levels from the ground up): an apartment building, a storey per item from the ground floor up, its words beside it — housing subjects',
  'keys': 'what opens or gives access (the steps to get a home, the rights of a tenant, the keys of a project, who has access to what): a key on the ring per item, its icon on the key\'s head — housing and access subjects',
  'clipboard': 'the steps or papers of a procedure to tick off (documents to provide, what to check, the stages of a file): a clipboard with a box ticked per item, its words beside it — administration and paperwork subjects',
  'envelopes': 'letters, mails or documents to send or receive (the letters of a procedure, who to write to, the documents you will get): an envelope per item with its stamp and its seal — administration and mail subjects',
  'medals': 'what is won or rewarded (the prizes of a competition, achievements, the awards of a season): a medal on its ribbon per item, the first in gold — sport and award subjects',
  'running-track': 'results or efforts compared side by side (a race, the progress of teams, who is ahead): a running track, a lane per item, its runner placed by its figure when every item has one — sport and competition subjects',
  'balloons': 'what makes a celebration or a children\'s activity (the activities of a party, the workshops of a day, the wishes of a class): a party under bunting and confetti, a balloon per item on its ribbon, tied to a present — childhood and celebration subjects',
  'crayons': 'what a child learns or grows into, or amounts a child can read (the stages of an age, the colours of an activity, a growing count): a wax crayon per item standing on its end, as tall as its figure or its rank — childhood and school subjects',
  'crates': 'products or produce side by side (what a farm grows, the stalls of a market, the products of a cooperative): a wooden crate of produce per item, its label in front — farming and food subjects',
  'field-rows': 'crops, plots or seasons laid side by side on land (what grows where, a crop rotation, the plots of a garden): a kitchen garden behind its fence, a raised bed per item growing its own crop in turn (lettuces, tomatoes, squash, strawberries, carrots, leeks), its words beside it — farming and garden subjects',
  'conveyor': 'the stages of a production line in order (how a product is made, a process in a workshop, the steps of a chain): a production line under its gantry, a tool per item over the piece it works on, the piece going from a rough plank to a packed box — industry and production subjects',
  'factory': 'the sites, workshops or trades of an industry (the workshops of a company, the plants of a group, the jobs of a site): a factory hall with its sawtooth roof and its chimney per item — industry and work subjects',
  'traffic-light': 'exactly three levels of alert or of go-ahead, stop first (what is forbidden, what needs care, what is allowed; a risk scale; red, amber, green): a traffic light, a lamp per item, its words beside it — safety and rules subjects',
  'cones': 'safety rules or precautions side by side (the rules of a worksite, what to respect on a site, the hazards to avoid): a traffic cone with its reflective bands per item on the road — safety and works subjects',
  'theatre': 'the acts or parts of a performance or a story told in order (the acts of a play, the parts of a show, the chapters of a tale): a theatre stage between its red curtains, an act per item on the stage — culture and performance subjects',
  'frames': 'works, memories or highlights shown side by side (the works of an exhibition, the memories of a year, the projects of a class): a picture frame per item hung on the wall, each its own size — culture and exhibition subjects',
  'umbrella': 'what is protected or covered by one shelter (the people an insurance covers, what a mutual aid protects, the rights a scheme guarantees): an umbrella sheltering an item per panel from the rain — solidarity and protection subjects',
  'bridge': 'what supports or links people across a gap (the partners who make a project hold, the supports of a scheme, what bridges two worlds): a stone bridge in its landscape, a pier per item with its medallion and its lamp, holding the arches — solidarity and partnership subjects',
  'thermometer': 'levels of a measure from low to high (the stages of a fever, the levels of a risk, the grades of a pain scale): a thermometer, a graduation per item from the bulb up, its words beside it — health and care subjects',
  'medicine-bottles': 'remedies, treatments or products side by side (what is in a medicine cabinet, the treatments of a care, the products of a pharmacy): a pharmacy bottle per item — a dropper, a pill bottle, a syrup, a spray — its label with its icon — health and care subjects',
  'blackboard': 'the lessons or steps of a class in order (the parts of a course, the steps of a method taught, the sessions of a training): a school blackboard, a chalk column per item numbered and sketched, its words under the board — education and teaching subjects',
  'notebooks': 'the subjects, modules or skills of a programme side by side (the subjects of a school year, the modules of a training, what a pupil needs): a spiral school notebook per item in its colour, its label with its icon — education and school subjects',
  'bank-cards': 'ways to pay or accounts side by side (the means of payment accepted, the offers of a bank, the accounts of a budget): a bank card per item in its colour, its chip, its contactless sign and its icon — money and banking subjects',
  'receipt': 'what a sum is made of, line by line (the expenses of a budget, what a price includes, the costs of a project): a shop receipt with a line per item and its amount, the total at the bottom, its words beside each line — money and budget subjects',
  'wind-turbines': 'clean energies, actions or results compared side by side (the sources of a renewable mix, what each action saves, the production of each site): a wind turbine per item on the hills, as tall as its figure when every item has one — ecology and energy subjects',
  'herbarium': 'species, plants or natural things to recognise side by side (the trees of a forest, the plants of a garden, what grows in a region): an herbarium sheet per item, its pressed leaf taped on — oak, maple, ginkgo, fern, birch, lavender — its label with its icon — nature and ecology subjects',
  'layer-cake': 'what is built up layer by layer from a base (the layers of a recipe, the levels of an offer, what a result rests on): a layer cake on its stand, a tier per item from the bottom up, a cherry on top, its words beside it — cooking and celebration subjects',
  'mugs': 'the moments or drinks of a day or a break (the breaks of a day, the drinks of a menu, the rituals of a team): a steaming cup per item — an espresso, a mug, a teacup, a latte glass, a hot chocolate — on its saucer — cooking and daily-life subjects',
  'desks': 'the roles, posts or services of a team side by side (who works where, the posts of an office, the services of a company): a desk per item with its screen, its lamp and its chair, the item\'s icon on the screen — work and team subjects',
  'corkboard': 'offers, announcements or notes put up side by side (the job offers of a forum, the notices of a workplace, the ideas of a workshop): a cork board, a paper note pinned per item with its pin in the item colour, the words on the note — work and notice subjects',
  'fireworks': 'the highlights or moments of an event in order (the high points of a festival, the moments of an evening, the successes of a year): a firework over the town, a burst per item in its colour, its trail rising from the roofs, its words under the town — events and celebration subjects',
  'market-stalls': 'the stands, exhibitors or activities of a fair side by side (the stalls of a market, the exhibitors of a show, the workshops of an open day): a market stall per item under its striped awning in the item colour, its sign with its icon — events and market subjects',
  'vehicles': 'ways to travel side by side (the means of transport to come, the mobility offer of a town, how people commute): a vehicle per item chosen from its icon — a bicycle, a car, a bus, a tram, a scooter, a plane, a boat, a walker — on the road — transport and mobility subjects',
  'sailboats': 'the stages of a voyage or a crossing in order (the stops of a cruise, the legs of a race, the stages of a long project): a sailboat per item on the sea, its sail in the item colour with its icon, its words under the waves — transport and travel subjects',
  'server-rack': 'the layers of a technical system from the bottom up (the layers of an architecture, the levels of a stack, where data is kept): a server rack, a unit per item from the bottom up with its lights and its drives, its words beside it — digital and computing subjects',
  'chat-bubbles': 'an exchange or the questions and answers of a dialogue in order (a frequently asked question, a conversation with a service, how a request is answered): a chat on a phone screen, a speech bubble per item, left and right in turn, its avatar with its icon — digital and communication subjects',
  'rooms': 'the rooms, spaces or services of a place (the rooms of a home, the spaces of a community centre, what a residence offers): a house cut open, a furnished room per item — living room, kitchen, bedroom, bathroom, office, playroom — its caption beside it — housing subjects',
  'doors': 'homes, places or ways in side by side (the kinds of housing on offer, the entrances of a building, the services one can knock at): a front door per item in its colour, its frame, its knocker, its step and its doormat, its icon above — housing subjects',
  'rubber-stamps': 'the approvals or checks a file goes through in order (the signatures of a procedure, the validations of a request, the stamps of an application): a rubber stamp per item standing beside its print, the print in the item colour around its icon — administration and procedure subjects',
  'filing-cabinet': 'the categories a set of papers is sorted into, top to bottom (where to file what, the sections of an archive, the kinds of documents to keep): a filing cabinet, a drawer per item with its label holder, the top one open on its folders, its words beside it — administration and filing subjects',
  'balls': 'sports, activities or teams side by side (the sports of a club, the activities of a sports day, the sections of an association): a ball per item chosen from its icon — football, basketball, tennis, volleyball, rugby, baseball — on the grass — sport subjects',
  'jerseys': 'the players, roles or members of a team side by side (the positions of a team, the roles of volunteers, the members of a squad): a jersey per item on its hanger along the rail, in the item colour with its stripes, its icon on the chest — sport and team subjects',
  'kites': 'wishes, activities or ideas of children side by side (the activities of a holiday club, the wishes of a class, what a child likes): a kite per item in the sky, its sail in the item colour with its icon, its bow tail, its string down to its words — childhood and leisure subjects',
  'stacking-rings': 'the stages a child grows through, from the base up (the steps of a development, the levels of an activity, what is learnt first): a stacking-ring toy, a ring per item from the widest at the bottom, its words beside it — childhood and development subjects',
  'tractor': 'the stages of a farm\'s work or of a harvest in order (from the field to the shop, the work of a season, the steps of a short supply chain): a tractor pulling a trailer per item — hay bales, crates, grain, pumpkins — its words under each — farming subjects',
  'silos': 'quantities harvested or stored, compared side by side (the harvest of each crop, the stocks of a cooperative, the yields of a year): a grain silo per item, its corrugated walls and its ladder, as tall as its figure when every item has one — farming subjects',
  'pegboard': 'trades, skills or tasks side by side (the trades of a workshop, the skills of a technician, the jobs of a maintenance team): a pegboard, a tool per item hanging in its painted outline — a wrench, a hammer, a screwdriver, pliers, a saw, a tape measure — its words under the board — industry and craft subjects',
  'pipeline': 'the stages a flow goes through in order (how water is treated, the steps of a process, what a product passes through): a pipeline with a valve wheel per item in the item colour and its gauge, the flow running to the tank, its words under each valve — industry and process subjects',
  'safety-gear': 'the protective equipment or rules to wear (the gear of a worksite, what to wear in a workshop, the protections required): a piece of gear per item chosen from its icon — a hard hat, goggles, ear defenders, gloves, a high-visibility vest, safety boots — its words under it — safety and work subjects',
  'padlocks': 'protections or good practices side by side (how to protect an account, the safeguards of a system, what keeps data private): a padlock per item, its body in the item colour with its icon, keyed, with a dial or with code wheels — security and privacy subjects',
  'instruments': 'the sections, classes or activities of a music school or a band (the instruments taught, the sections of an orchestra, the workshops of a festival): an instrument per item chosen from its icon — a guitar, a violin, a trumpet, a drum, a keyboard, a saxophone — its words under it — culture and music subjects',
  'pedestals': 'works, objects or highlights shown as in a museum (the pieces of a collection, the highlights of a visit, what a place keeps): a white plinth per item under its spotlight, a work on it in the item colour — a vase, a bust, a sculpture — its words under it — culture and heritage subjects',
  'donation-boxes': 'what is collected or given side by side (the collections of a food bank, what to donate, the goods of a charity drive): an open cardboard box per item filled with what it collects — clothes, tins, books, toys, bread, hygiene products — a heart sticker in the item colour with its icon — solidarity and charity subjects',
  'round-table': 'the partners or people gathered around one cause, all on an equal footing (the members of a collective, the partners of a project, the voices of a consultation): a round table seen from above, a chair per item in the item colour with its icon, its caption beside it — solidarity and cooperation subjects',
}

/**
 * The families a model is no longer OFFERED. Decided with the user on
 * 2026-11-29, family by family on a page of the whole gallery: "too simple,
 * not beautiful enough" — the rows of boxes, the spreadsheet charts. Fourteen
 * stay. A retired family is out of the card, of the MCP list and of the
 * "Visual…" switcher, and nothing else: its layout stays in `snippets/Visual.ts`,
 * because a screen drawn with one before this must still draw (a version, a
 * template, a review link all carry its code). The words that named one in a
 * prompt went with it, or a model told "a timeline for dates" writes one anyway.
 */
export const VISUAL_RETIRED: readonly VisualFamily[] = [
  'steps', 'timeline', 'snake', 'staircase', 'roadmap', 'gantt', 'user-journey',
  'tree', 'layers', 'mindmap', 'concept-map', 'card-grid', 'zigzag', 'checklist', 'kanban',
  'comparison', 'pros-cons', 'comparison-table', 'before-after', 'matrix', 'swot', 'force-field',
  'diverging', 'fishbone', 'stats', 'bars', 'columns', 'line', 'donut', 'treemap',
  'progress', 'pictogram', 'funnel', 'hero-stat', 'quote-stat', 'big-list', 'waterfall', 'slope',
  'bullet', 'gauge', 'bubbles', 'sankey', 'swimlane', 'hourglass', 'heatmap',
  // 2026-12-02: the model no longer draws a diagram from scratch (G6). The
  // person chooses a family; a new one is drawn by hand and added here.
  'custom',
  // 2026-12-13: "plus de schéma simple" — the user, on a flowchart and a cycle
  // drawn for the playable diagram: labelled boxes joined by arrows are what
  // the 29/11 sort was about, and nine of the fourteen it kept were still that,
  // a plate behind them or not. What stays offered DRAWS its subject (an
  // object per item, a road, a berg, a peak) or is a figure of its own (a Venn,
  // rings, a radar). Each comes back the day it is drawn as richly as those.
  'cycle', 'flow', 'hub', 'converging', 'equation', 'decision-tree', 'tiles', 'pyramid', 'puzzle',
  // The same day, on the page of the twenty that were left: the four plainest
  // — words alone, two axes and dots, a list of boxes beside a spiral, a pie.
  'wordcloud', 'quadrant-chart', 'spiral', 'wheel',
]

/** The families the model, an assistant and the switcher are offered, in catalogue order. */
export const VISUAL_OFFERED: readonly VisualFamily[] = VISUAL_FAMILIES.filter((f) => !VISUAL_RETIRED.includes(f))

export function isOfferedFamily(v: unknown): v is VisualFamily {
  return typeof v === 'string' && (VISUAL_OFFERED as readonly string[]).includes(v)
}

/**
 * The OFFERED families grouped by what the TEXT DOES — the model's card lists
 * them so, and asks for the intent first. Asked to pick among sixty names in one
 * list, a model took the general ones it knew (steps, stats, bars) whatever the
 * text; asked "what does this text do" first, it reads the specific ones first.
 * Every offered family is in exactly one group (families.test.ts holds it).
 * Decided in plans/visuels.md, lot 10; regrouped when the catalogue shrank.
 */
export const VISUAL_INTENTS: readonly (readonly [string, readonly VisualFamily[]])[] = [
  ['a process, a journey or a progression', ['mountain', 'trend-arrow', 'chevrons', 'diamonds', 'switchback', 'winding-road', 'metamorphosis', 'growth', 'coins', 'bus-line', 'toy-blocks', 'film-strip', 'heartbeat', 'plates', 'calendar', 'map-pins', 'phones', 'clipboard', 'conveyor', 'theatre', 'blackboard', 'mugs', 'fireworks', 'sailboats', 'chat-bubbles', 'rubber-stamps', 'tractor', 'pipeline']],
  ['levels, layers or a hierarchy', ['iceberg', 'target', 'onion', 'books', 'ladder', 'rocket', 'house', 'podium', 'abacus', 'diplomas', 'banknotes', 'building', 'medals', 'running-track', 'crayons', 'field-rows', 'traffic-light', 'thermometer', 'wind-turbines', 'layer-cake', 'server-rack', 'filing-cabinet', 'stacking-rings', 'silos']],
  ['parts that combine, surround a whole or overlap', ['ring', 'venn', 'train', 'ripple', 'first-aid', 'recycling', 'jars', 'tickets', 'folders', 'beehive', 'gears', 'road-signs', 'chain', 'pill-box', 'piggy-bank', 'fruit-tree', 'planet', 'cooking-pot', 'badges', 'signpost', 'stage', 'suitcases', 'laptop', 'keys', 'envelopes', 'balloons', 'crates', 'factory', 'cones', 'frames', 'umbrella', 'bridge', 'medicine-bottles', 'notebooks', 'bank-cards', 'receipt', 'herbarium', 'desks', 'corkboard', 'market-stalls', 'vehicles', 'rooms', 'doors', 'balls', 'jerseys', 'kites', 'pegboard', 'safety-gear', 'padlocks', 'instruments', 'pedestals', 'donation-boxes', 'round-table']],
  ['things scored on several axes', ['radar']],
]

export type RefusalReason = 'tooFew' | 'tooMany' | 'exact' | 'values' | 'children' | 'relations' | 'positions' | 'scores' | 'spans' | 'froms' | 'totals' | 'flows' | 'lanes'

/** Why a family cannot draw this document, or null when it can. */
export function familyRefusal(family: VisualFamily, doc: VisualDoc | null): { reason: RefusalReason; n: number } | null {
  const b = VISUAL_BOUNDS[family]
  const items = doc?.items ?? []
  const n = items.length
  if (b.exact && n !== b.min) return { reason: 'exact', n: b.min }
  if (n < b.min) return { reason: 'tooFew', n: b.min }
  if (n > b.max) return { reason: 'tooMany', n: b.max }
  if (b.values && !items.every((it) => typeof it.value === 'number' && Number.isFinite(it.value))) return { reason: 'values', n: 0 }
  if (b.someValue && !items.some((it) => typeof it.value === 'number' && Number.isFinite(it.value))) return { reason: 'values', n: 0 }
  if (b.children && !items.every((it) => Array.isArray(it.children) && it.children.length > 0)) return { reason: 'children', n: 0 }
  const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v)
  if (b.relations && !(Array.isArray(doc?.relations) && doc!.relations.length > 0)) return { reason: 'relations', n: 0 }
  if (b.positions && !items.every((it) => isNum(it.x) && isNum(it.y))) return { reason: 'positions', n: 0 }
  if (b.scores && !items.every((it) => isNum(it.y))) return { reason: 'scores', n: 0 }
  if (b.spans && !items.every((it) => isNum(it.start) && isNum(it.end))) return { reason: 'spans', n: 0 }
  if (b.froms && !items.every((it) => isNum(it.from))) return { reason: 'froms', n: 0 }
  if (b.totals && !items.every((it) => isNum(it.total) && (it.total as number) > 0)) return { reason: 'totals', n: 0 }
  if (b.flows && !(doc?.relations ?? []).every((r) => isNum(r?.value) && (r.value as number) > 0)) return { reason: 'flows', n: 0 }
  if (b.lanes) {
    const lanes = (doc?.criteria ?? []).length
    if (lanes < 2 || !items.every((it) => isNum(it.y) && Number.isInteger(it.y) && (it.y as number) >= 0 && (it.y as number) < lanes)) return { reason: 'lanes', n: 0 }
  }
  return null
}

export function accepts(family: VisualFamily, doc: VisualDoc | null): boolean {
  return familyRefusal(family, doc) === null
}
