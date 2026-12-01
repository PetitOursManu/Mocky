/**
 * The families of `<Visual>` — src/lib/visuals/families.ts — for the assistant
 * choosing one. A MIRROR, like screen-types.js and for its reason (the server
 * cannot import TypeScript at the 22.12 floor); `visual-families.test.js` holds
 * every value equal to the TypeScript one, so the two cannot drift.
 */
export const VISUAL_FAMILY_USES = {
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
}

export const VISUAL_FAMILY_IDS = Object.keys(VISUAL_FAMILY_USES)

/**
 * The families no longer offered (VISUAL_RETIRED in families.ts, decided with
 * the user on 2026-11-29): an assistant may not ask for one, and the list does
 * not name it. Screens drawn with one keep drawing — that is the frame's code.
 */
export const VISUAL_RETIRED = [
  'steps', 'timeline', 'snake', 'staircase', 'roadmap', 'gantt', 'user-journey',
  'tree', 'layers', 'mindmap', 'concept-map', 'card-grid', 'zigzag', 'checklist', 'kanban',
  'comparison', 'pros-cons', 'comparison-table', 'before-after', 'matrix', 'swot', 'force-field',
  'diverging', 'fishbone', 'stats', 'bars', 'columns', 'line', 'donut', 'treemap',
  'progress', 'pictogram', 'funnel', 'hero-stat', 'quote-stat', 'big-list', 'waterfall', 'slope',
  'bullet', 'gauge', 'bubbles', 'sankey', 'swimlane', 'hourglass', 'heatmap',
]

/** The families an assistant is offered, in catalogue order. */
export const VISUAL_OFFERED_IDS = VISUAL_FAMILY_IDS.filter((id) => !VISUAL_RETIRED.includes(id))

/** The sizes a visual is made at — the Visual type's own formats in screenThemes.ts. */
export const VISUAL_FORMATS = ['slides', 'social-landscape', 'social-square', 'social-portrait', 'a4-landscape', 'a4']
