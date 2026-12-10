import type { Screen } from './project'
import { CURTAIN_DIRECTIONS, CURTAIN_VARIANTS, mockyCtEngine } from './capabilities/snippets/Curtains'

/**
 * Working prototypes — the parent's half of `capabilities/snippets/Flow.ts`.
 *
 * Three jobs, all pure so they can be tested without a frame:
 *
 *  1. READ a screen's code for what it says about the flow — the routes it
 *     opens (`MockyFlow.go("cart")`, `<FlowLink to="cart">`) and the shared
 *     data it keeps (`useFlowState("cart", [])` and the calls that write it).
 *     With Babel, never a regular expression (I1): a route inside a comment or
 *     a string that merely mentions `MockyFlow.go` is not a link.
 *  2. RESOLVE a route to a screen of the project, for the demo.
 *  3. Decide which routes nobody answers yet — the screens Mocky creates on
 *     its own after a generation (`pipeline/flowCompanions.ts`) — and describe
 *     each one to the model that will write it.
 *
 * Plus the demo's SCENARIOS: a named starting screen and starting data,
 * recorded from a demo in progress ("signed in, two items in the cart").
 */

/** How many screens one generation may create on its own, all depths together. */
export const MAX_COMPANIONS = 3

/**
 * The most a person may ask for from "Générer le parcours…". Every screen is a
 * full generation, and the menu shows the number before anything is spent —
 * eight is a shop's whole path (catalogue, product, cart, checkout,
 * confirmation, account, sign-in, orders), not a site map.
 */
export const FLOW_COUNT_MAX = 8

/** A chosen count, inside 1…FLOW_COUNT_MAX; absent → the composer's bound. */
export function flowCountOf(count: number | undefined): number {
  if (count === undefined || !Number.isFinite(count)) return MAX_COMPANIONS
  return Math.min(FLOW_COUNT_MAX, Math.max(1, Math.round(count)))
}

/**
 * How many steps deep the flow is followed for that many screens: two (a cart,
 * its checkout) up to the composer's three, one more beyond — a fourth screen
 * otherwise often has no page left to come from, the first screen's own links
 * being all made.
 */
export function flowDepthFor(count: number): number {
  return count > MAX_COMPANIONS ? 3 : 2
}

/** How many pages the FIRST screen should open, of the `count` asked for. */
function directPagesFor(count: number): number {
  return Math.min(count, 4)
}

/** How long a route may be. */
export const ROUTE_MAX = 40

/** A route as the model writes it and the demo compares it: lowercase, kebab-case, no accents. */
export function slugRoute(raw: string): string {
  return String(raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, ROUTE_MAX)
    .replace(/-+$/g, '')
}

/** A place in the code that opens a route, with the words the visitor clicks. */
export interface FlowLinkUse {
  route: string
  /** The visible text of the element that triggers it, when there is one. */
  label?: string
}

/** A piece of shared data the code keeps. */
export interface FlowKeyUse {
  key: string
  /** The initial value, as written. */
  initial?: string
  /** A few of the calls that write it, as written — how the data is SHAPED. */
  writes: string[]
}

export interface FlowReading {
  links: FlowLinkUse[]
  keys: FlowKeyUse[]
}

const EMPTY: FlowReading = { links: [], keys: [] }

/** A string literal, or a template with no expression in it; null otherwise. */
function literal(node: any): string | null {
  if (!node) return null
  if (node.type === 'StringLiteral') return String(node.value)
  if (node.type === 'TemplateLiteral' && node.expressions?.length === 0) {
    return node.quasis?.map((q: any) => q.value?.cooked ?? '').join('') ?? null
  }
  if (node.type === 'JSXExpressionContainer') return literal(node.expression)
  return null
}

/** The visible words of a JSX element, flattened and trimmed. */
function textOf(node: any, out: string[] = []): string[] {
  if (!node) return out
  if (node.type === 'JSXText') {
    const s = String(node.value).replace(/\s+/g, ' ').trim()
    if (s) out.push(s)
  } else if (node.type === 'JSXElement' || node.type === 'JSXFragment') {
    for (const c of node.children ?? []) textOf(c, out)
  } else if (node.type === 'JSXExpressionContainer' && node.expression?.type === 'StringLiteral') {
    out.push(String(node.expression.value))
  }
  return out
}

/** Words with the holes an expression left — "Voir le panier ( )" — closed up. */
function tidyLabel(words: string): string {
  return words.replace(/[([{]\s*[)\]}]/g, '').replace(/\s+([),.!?:;])/g, '$1').replace(/\s+/g, ' ').trim()
}

function cap(text: string, n: number): string {
  const s = text.replace(/\s+/g, ' ').trim()
  return s.length > n ? s.slice(0, n - 1) + '…' : s
}

/**
 * What a screen's code says about the flow. Never throws: code that does not
 * parse (a half-streamed answer) reads as saying nothing.
 */
export async function readFlow(code: string): Promise<FlowReading> {
  if (!code || !(code.includes('MockyFlow') || code.includes('FlowLink') || code.includes('useFlowState'))) return EMPTY
  const links: FlowLinkUse[] = []
  const keys = new Map<string, FlowKeyUse>()
  const setters = new Map<string, string>()
  /** Every call to a plain identifier, kept until the setters are all known. */
  const calls: { name: string; text: string }[] = []
  try {
    const Babel = await import('@babel/standalone')
    const transform = (Babel as any).transform ?? (Babel as any).default?.transform
    if (typeof transform !== 'function') return EMPTY

    const labelAround = (path: any): string | undefined => {
      const el = path.findParent?.((p: any) => p.isJSXElement?.())
      const words = el ? tidyLabel(textOf(el.node).join(' ')) : ''
      return words ? cap(words, 60) : undefined
    }

    const plugin = () => ({
      visitor: {
        CallExpression(path: any) {
          const { callee, arguments: args } = path.node
          // MockyFlow.go("route")
          if (
            callee?.type === 'MemberExpression' &&
            callee.object?.type === 'Identifier' &&
            callee.object.name === 'MockyFlow' &&
            (callee.property?.name === 'go' || callee.property?.value === 'go')
          ) {
            const route = literal(args?.[0])
            if (route && slugRoute(route)) links.push({ route: slugRoute(route), label: labelAround(path) })
            return
          }
          // A setter may be called above its own declaration in source order
          // (inside a handler defined earlier), so every call is kept and
          // sorted out once all the declarations have been seen.
          if (callee?.type === 'Identifier' && callee.name !== 'useFlowState' && typeof path.node.start === 'number' && calls.length < 500) {
            calls.push({ name: callee.name, text: code.slice(path.node.start, path.node.end) })
          }
          // useFlowState("key", initial)
          if (callee?.type === 'Identifier' && callee.name === 'useFlowState') {
            const key = literal(args?.[0])
            if (!key) return
            const init = args?.[1]
            const rec = keys.get(key) ?? { key, writes: [] }
            if (init && rec.initial === undefined && typeof init.start === 'number') {
              rec.initial = cap(code.slice(init.start, init.end), 200)
            }
            keys.set(key, rec)
            // const [cart, setCart] = useFlowState("cart", [])
            const decl = path.parent
            if (decl?.type === 'VariableDeclarator' && decl.id?.type === 'ArrayPattern') {
              const setter = decl.id.elements?.[1]
              if (setter?.type === 'Identifier') setters.set(setter.name, key)
            }
          }
        },
        JSXOpeningElement(path: any) {
          const name = path.node?.name
          if (name?.type !== 'JSXIdentifier' || name.name !== 'FlowLink') return
          for (const attr of path.node.attributes ?? []) {
            if (attr?.type !== 'JSXAttribute' || attr.name?.name !== 'to') continue
            const route = literal(attr.value)
            if (route && slugRoute(route)) {
              const words = tidyLabel(textOf(path.parent).join(' '))
              links.push({ route: slugRoute(route), ...(words ? { label: cap(words, 60) } : {}) })
            }
          }
        },
      },
    })
    transform(code, { plugins: [plugin], parserOpts: { plugins: ['jsx'] }, code: false, filename: 'mocky-flow.jsx' })
    for (const c of calls) {
      const rec = setters.has(c.name) ? keys.get(setters.get(c.name) as string) : undefined
      if (rec && rec.writes.length < 3) rec.writes.push(cap(c.text, 240))
    }
  } catch {
    return EMPTY
  }
  // One entry per route, first label kept.
  const seen = new Map<string, FlowLinkUse>()
  for (const l of links) {
    const prev = seen.get(l.route)
    if (!prev) seen.set(l.route, l)
    else if (!prev.label && l.label) prev.label = l.label
  }
  return { links: [...seen.values()], keys: [...keys.values()] }
}

/**
 * The screen a route opens, or null. In order: a screen that declares the
 * route; a screen whose NAME is the route once slugged ("Panier" for "panier");
 * a screen whose name starts with it. Documents are never a page of a flow.
 */
export function resolveRoute(screens: Pick<Screen, 'id' | 'name' | 'route' | 'page'>[], route: string): string | null {
  const r = slugRoute(route)
  if (!r) return null
  // A screen still being written answers too: it is the page, it is coming.
  const live = screens.filter((s) => !s.page)
  const byRoute = live.find((s) => s.route && slugRoute(s.route) === r)
  if (byRoute) return byRoute.id
  const byName = live.find((s) => slugRoute(s.name) === r)
  if (byName) return byName.id
  const byPrefix = live.find((s) => slugRoute(s.name).startsWith(r + '-'))
  return byPrefix ? byPrefix.id : null
}

/** Every route the project's screens already answer to, for the model's list. */
export function knownRoutes(screens: Pick<Screen, 'route' | 'page'>[]): string[] {
  return [...new Set(screens.filter((s) => !s.page && s.route).map((s) => slugRoute(s.route as string)).filter(Boolean))]
}

/** The routes a reading opens that no screen answers, in the order they appear. */
export function missingRoutes(
  screens: Pick<Screen, 'id' | 'name' | 'route' | 'page'>[],
  reading: FlowReading,
): FlowLinkUse[] {
  return reading.links.filter((l) => !resolveRoute(screens, l.route))
}

/**
 * The route a screen answers to when it opens a flow and has none: "home" for
 * the first one to need it, then its name. The companions it creates link back
 * to it with this name.
 */
export function routeFor(screen: Pick<Screen, 'id' | 'name' | 'route'>, screens: Pick<Screen, 'id' | 'route'>[]): string {
  if (screen.route && slugRoute(screen.route)) return slugRoute(screen.route)
  const taken = new Set(screens.filter((s) => s.id !== screen.id && s.route).map((s) => slugRoute(s.route as string)))
  if (!taken.has('home')) return 'home'
  const base = slugRoute(screen.name).split('-').slice(0, 3).join('-') || 'page'
  let r = base
  for (let i = 2; taken.has(r); i++) r = `${base}-${i}`
  return r
}

/**
 * The edit that makes an EXISTING screen the start of a flow ("Générer le
 * parcours…" on a screen's menu). A screen generated with Parcours off opens
 * no route, so there is nothing for the companions to follow: this pass wires
 * the elements a visitor would click — and only that — then the companions
 * run as they do after a new screen. In English like every instruction; the
 * routes are DATA, the project's own.
 */
export function flowFromScreenInstruction(routes: string[], count?: number): string {
  const n = flowCountOf(count)
  const direct = directPagesFor(n)
  const lines = [
    'Make this screen the starting point of a clickable prototype.',
    'Keep its design, layout, words and pictures exactly as they are. Change only what makes it WORK:',
    '- Wire the elements a visitor would click to go somewhere — navigation links, call-to-action buttons, product or article cards, sign-in and sign-up buttons — to the page they lead to, with MockyFlow.go("route") in an onClick or <FlowLink to="route">, following the PROTOTYPE FLOWS rules.',
    direct === 1
      ? '- Lead to ONE page, the one a visitor would most likely open next from this screen: Mocky creates the screen the route names.'
      : `- Lead to ${direct === n ? `${n}` : `between 2 and ${direct}`} pages a visitor would really open next from this screen, no more: Mocky creates the screens the routes name${n > direct ? `, then the pages THOSE lead to, ${n} new screens in all` : ''}.`,
    '- A form validates, stores what was entered and opens its confirmation; a list with filters or tabs really filters; a cart counts — with useFlowState where another page must see the data.',
  ]
  if (routes.length) lines.push(`Routes that already exist in this prototype: ${routes.map((r) => `"${r}"`).join(', ')}. Use them where they fit.`)
  return lines.join('\n')
}

/**
 * What the model writing a companion screen is told about its place in the
 * flow — in English, like every other instruction section, and as DATA: the
 * labels and the snippets are the origin screen's own words and code.
 */
export function companionSection(input: {
  route: string
  originName: string
  originRoute: string
  label?: string
  reading: FlowReading
  routes: string[]
}): string {
  const lines = [
    'PROTOTYPE FLOW — THE PLACE OF THIS SCREEN:',
    `This screen is the page with route "${input.route}" of a clickable prototype. Other screens open it with MockyFlow.go("${input.route}").`,
    `It is reached from the screen "${input.originName}" (route "${input.originRoute}")${input.label ? `, by the element labelled "${input.label}"` : ''}. Link back to it with MockyFlow.go("${input.originRoute}") where a visitor would expect to go back.`,
  ]
  if (input.reading.keys.length) {
    lines.push('That screen keeps this SHARED data. Read what this page needs with useFlowState, with EXACTLY these keys and shapes, and handle the empty case:')
    for (const k of input.reading.keys) {
      lines.push(`- "${k.key}"${k.initial ? `, initially ${k.initial}` : ''}${k.writes.length ? `; written as: ${k.writes.join(' | ')}` : ''}`)
    }
  }
  const others = input.routes.filter((r) => r !== input.route)
  if (others.length) lines.push(`Routes that already exist in this prototype: ${others.map((r) => `"${r}"`).join(', ')}. Prefer them; a new route makes Mocky create another screen.`)
  lines.push('Keep the product name, the header and the navigation of the reference screen: it is the same site.')
  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// The curtain a link asks for

/**
 * A curtain the demo plays over a change of screen, as a frame asked for it
 * (`<FlowLink transition>`, `MockyFlow.go(route, { transition })`). The frame
 * runs model-written code, so everything in it is checked here before the demo
 * draws with it: a name out of the closed list, a colour that cannot be read as
 * anything but a colour, an origin as two bounded fractions of the frame.
 */
export interface FlowTransition {
  variant: string
  direction?: string
  color?: string
  /** Where an iris opens from, as fractions of the frame's width and height. */
  origin?: [number, number]
}

/**
 * The longest curtain the demo plays between two screens, in seconds, cover and
 * reveal. Shorter than a curtain inside a screen because the demo also WAITS
 * under it: the change is made once the curtain is closed, and the next screen
 * is built and rendered behind it (Preview's half-second debounce, then the
 * frame's own render — about 0.7 s measured) before it opens. A one-second
 * curtain on top of that made every link feel like a page load.
 */
export const FLOW_CURTAIN_SECONDS = 0.8

/**
 * A colour as a frame wrote it, made opaque, or null. Only the shapes
 * `getComputedStyle` answers with, and nothing that could carry a parenthesis
 * of its own: as a background, `url(…)` would be a request from Mocky's page.
 */
export function flowCurtainColor(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > 80) return null
  const s = raw.trim().toLowerCase()
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/)
  if (hex) {
    const h = hex[1]
    // A curtain the old screen shows through is not a curtain: alpha dropped.
    return '#' + (h.length === 4 ? h.slice(0, 3) : h.length === 8 ? h.slice(0, 6) : h)
  }
  const rgb = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/)
  if (rgb) {
    const alpha = rgb[4] === undefined ? 1 : rgb[4].endsWith('%') ? parseFloat(rgb[4]) / 100 : parseFloat(rgb[4])
    if (!(alpha > 0)) return null
    const c = [rgb[1], rgb[2], rgb[3]].map((n) => Math.max(0, Math.min(255, Math.round(parseFloat(n)))))
    return `rgb(${c[0]}, ${c[1]}, ${c[2]})`
  }
  // The wide-gamut forms a modern stylesheet computes to; no letters but the
  // units and keywords they use, and no parenthesis inside.
  const wide = s.match(/^(oklch|oklab|lab|lch|hsl|hsla)\(([-\d.%\s,/]|deg|none)+\)$/)
  if (wide && !/\/\s*0(\.0*)?\s*\)$/.test(s)) return s.replace(/\s*\/\s*[\d.]+%?\s*\)$/, ')')
  return null
}

/** The curtain a frame's `flow-go` message asks for, checked, or null for none. */
export function readFlowTransition(message: unknown): FlowTransition | null {
  if (!message || typeof message !== 'object') return null
  const m = message as Record<string, unknown>
  const variant = m.transition
  if (typeof variant !== 'string' || !(CURTAIN_VARIANTS as readonly string[]).includes(variant)) return null
  const out: FlowTransition = { variant }
  if (typeof m.direction === 'string' && (CURTAIN_DIRECTIONS as readonly string[]).includes(m.direction)) out.direction = m.direction
  const color = flowCurtainColor(m.color)
  if (color) out.color = color
  const o = m.origin
  if (Array.isArray(o) && o.length === 2 && o.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= -1 && n <= 2)) {
    out.origin = [o[0] as number, o[1] as number]
  }
  return out
}

const OPPOSITE: Record<string, string> = { right: 'left', left: 'right', up: 'down', down: 'up' }

/** The same curtain played the other way, for "Back" over a screen a curtain opened. */
export function backTransition(tr: FlowTransition): FlowTransition {
  const dir = mockyCtEngine().dirOf(tr.variant, tr.direction)
  return { ...tr, direction: OPPOSITE[dir] ?? dir }
}

/**
 * Which of the three places draws a screen's curtain in the demo — the
 * device's opening, the phone's chrome, the bare screen — or null for a
 * document, which has none. A curtain only plays between two screens that
 * share one: otherwise its host is unmounted under it, half closed.
 */
export function flowCurtainPlace(s: { page?: unknown; device?: string } | undefined, framed: boolean): string | null {
  if (!s || s.page) return null
  if (framed) return 'framed'
  return s.device === 'iphone' ? 'chrome' : 'bare'
}

/** A beat after the next frame's "ok" before the curtain opens: Preview takes its skeleton away and the screen paints first. */
export const FLOW_CURTAIN_BEAT_MS = 120
/** The longest the curtain stays closed waiting for that "ok", whatever happened to the frame. */
export const FLOW_CURTAIN_WAIT_MS = 3000

/** What the gate needs of a playing curtain (the engine's controller has more). */
export interface FlowCurtainHandle {
  reveal: (delayMs?: number) => void
  cancel: () => void
}

export interface FlowCurtainTimers {
  set: (fn: () => void, ms: number) => unknown
  clear: (id: unknown) => void
}

/** idle → closing (the change is not made) → covered (made, waiting for the frame) → opening → idle. */
export type FlowCurtainPhase = 'idle' | 'closing' | 'covered' | 'opening'

export interface FlowCurtainGate {
  phase: () => FlowCurtainPhase
  /**
   * Plays a curtain towards `target`. `start` draws it with the two callbacks
   * the engine calls; `swap` makes the change once it is CLOSED; the curtain
   * opens on `frameSaid()`, or at once when `sameDocument` (no new frame will
   * speak). Any curtain already playing is dropped first.
   */
  begin: (
    target: string,
    start: (onCovered: () => void, onDone: () => void) => FlowCurtainHandle,
    swap: () => void,
    sameDocument: boolean,
  ) => void
  /** The frame said "ok" (or "error"): the next screen is drawn. */
  frameSaid: () => void
  /** Whether a `flow-go` to `target` is to be acted on now. */
  takesGo: (target: string) => boolean
  /**
   * What "Back" is to do now: `undone` (a closing curtain was dropped before
   * its change — nothing else to do), `ignored` (the change is made and the
   * next document is not drawn yet), or `free` (go back as usual).
   */
  back: () => 'undone' | 'ignored' | 'free'
  /** True once, right after the curtain made its change: the slide must not play under it. */
  takeSwap: () => boolean
  /** Cancels whatever plays and forgets the change it was going to make. */
  drop: () => void
}

const browserTimers: FlowCurtainTimers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
}

/**
 * The bookkeeping of a curtain between two demo screens, out of DemoPlayer so
 * its races can be tested as behaviour rather than read off the component's
 * text. Every rule here is one a lab run caught:
 *
 * - `drop()` is what EVERY other way of changing the screen calls first —
 *   Back, Restart, a scenario, the arrows. Restart left the screen where it
 *   was, so nothing else noticed the curtain still closing, and its pending
 *   change landed on top: the visitor restarted and ended on the link's target.
 * - A second `flow-go` to the route a curtain is already closing towards is
 *   ignored (Enter pressed again on the link still focused in the old frame):
 *   restarting the curtain flashed the old screen back and reopened the iris
 *   from a dot.
 * - Once the change is made and until the curtain opens, the frame on show is
 *   still the OLD document (Preview rebuilds it half a second later): a link
 *   pressed in it by keyboard leads from a screen nobody can see, so no `go`
 *   is taken then.
 * - "Back" while the curtain closes undoes the change it has not made yet;
 *   "Back" once it is made and until the curtain opens is IGNORED. Dropping
 *   there showed Preview's loading skeleton at once, and the reversed curtain
 *   that followed took the "ok" of the document Preview was still building
 *   for the screen just left — it opened on the skeleton, the screen named
 *   Home, and Home painted half a second later. The frame window is the same
 *   across a rebuild, so that "ok" cannot be told apart from the right one:
 *   the only sound answer is not to start a curtain while a document is
 *   pending. The wait is a fraction of a second, three at the very most.
 */
export function createFlowCurtainGate(timers: FlowCurtainTimers = browserTimers): FlowCurtainGate {
  let phase: FlowCurtainPhase = 'idle'
  let target: string | null = null
  let handle: FlowCurtainHandle | null = null
  let run = 0
  let wait: unknown = null
  let swapped = false

  const stopWaiting = () => {
    if (wait !== null) timers.clear(wait)
    wait = null
  }
  const open = (my: number) => {
    if (my !== run || phase !== 'covered') return
    stopWaiting()
    phase = 'opening'
    handle?.reveal(FLOW_CURTAIN_BEAT_MS)
  }
  const drop = () => {
    run++
    stopWaiting()
    const h = handle
    handle = null
    phase = 'idle'
    target = null
    swapped = false
    h?.cancel()
  }

  return {
    phase: () => phase,
    begin(to, start, swap, sameDocument) {
      drop()
      const my = run
      phase = 'closing'
      target = to
      const h = start(
        () => {
          if (my !== run || phase !== 'closing') return
          phase = 'covered'
          wait = timers.set(() => {
            wait = null
            open(my)
          }, FLOW_CURTAIN_WAIT_MS)
          swapped = true
          swap()
          if (sameDocument) open(my)
        },
        () => {
          if (my !== run) return
          stopWaiting()
          phase = 'idle'
          target = null
          handle = null
        },
      )
      // The engine calls back asynchronously; one that did not would have
      // asked for the reveal (or been dropped) before its handle existed.
      const now = phase as FlowCurtainPhase
      if (my !== run) h.cancel()
      else if (now !== 'idle') {
        handle = h
        if (now === 'opening') h.reveal(FLOW_CURTAIN_BEAT_MS)
      }
    },
    frameSaid() {
      if (phase === 'covered') open(run)
    },
    takesGo(to) {
      if (phase === 'covered') return false
      return !(phase === 'closing' && to === target)
    },
    back() {
      if (phase === 'closing') {
        drop()
        return 'undone'
      }
      return phase === 'covered' ? 'ignored' : 'free'
    },
    takeSwap() {
      const was = swapped
      swapped = false
      return was
    },
    drop,
  }
}

// ---------------------------------------------------------------------------
// Scenarios

/** A way to start the demo: a screen, and the shared data as it should be. */
export interface DemoScenario {
  id: string
  name: string
  startScreenId: string
  state: Record<string, unknown>
  createdAt: number
}

export const SCENARIO_NAME_MAX = 60
export const SCENARIOS_MAX = 20
/** The data a scenario starts with, serialised. A cart, a user — never a database. */
export const SCENARIO_STATE_MAX_BYTES = 64 * 1024

/**
 * What a demo hands from one screen to the next. Larger than a scenario's — it
 * is never stored — but bounded: it is written into every srcDoc the demo
 * builds, and a frame that filled it in a loop must not make each page heavier.
 */
export const FLOW_STATE_MAX_BYTES = 512 * 1024

/** A state that survives JSON and fits `maxBytes` (a scenario's, by default), or null. */
export function cleanFlowState(raw: unknown, maxBytes = SCENARIO_STATE_MAX_BYTES): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  try {
    const text = JSON.stringify(raw)
    if (new TextEncoder().encode(text).length > maxBytes) return null
    const back = JSON.parse(text)
    return back && typeof back === 'object' && !Array.isArray(back) ? back : null
  } catch {
    return null
  }
}

/** Stored scenarios, validated, or undefined when none survive. */
export function normalizeScenarios(raw: unknown): DemoScenario[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: DemoScenario[] = []
  for (const s of raw) {
    if (!s || typeof s !== 'object') continue
    const r = s as Partial<DemoScenario>
    const name = typeof r.name === 'string' ? r.name.replace(/\s+/g, ' ').trim().slice(0, SCENARIO_NAME_MAX) : ''
    const state = cleanFlowState(r.state ?? {})
    if (!name || typeof r.id !== 'string' || typeof r.startScreenId !== 'string' || !state) continue
    out.push({ id: r.id, name, startScreenId: r.startScreenId, state, createdAt: typeof r.createdAt === 'number' ? r.createdAt : 0 })
    if (out.length >= SCENARIOS_MAX) break
  }
  return out.length ? out : undefined
}

/**
 * What the flow state should be embedded as, inside a `<script>` of the
 * srcDoc. The values were written by generated code, so they are escaped like
 * any untrusted text going into a script: a `</script>` in a product name must
 * stay a string.
 */
export function flowStateScript(state: Record<string, unknown> | undefined): string {
  const clean = cleanFlowState(state ?? {}, FLOW_STATE_MAX_BYTES) ?? {}
  return JSON.stringify(clean)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

// ---------------------------------------------------------------------------
// The composer's switch, and the names of the pages it creates

const FLOWS_KEY = 'mocky.flows'

/**
 * Whether new screens are pages of a working prototype. ON unless switched
 * off: decided with the user — the pages a flow needs are made automatically.
 * Browser-wide, like the Muse switch.
 */
export function loadFlowsOn(): boolean {
  try {
    return localStorage.getItem(FLOWS_KEY) !== '0'
  } catch {
    return true
  }
}

export function saveFlowsOn(on: boolean): void {
  try {
    localStorage.setItem(FLOWS_KEY, on ? '1' : '0')
  } catch {
    /* private mode: the switch lasts as long as the page */
  }
}

/**
 * The name a page created for a route is given: the person's word for the
 * usual pages ("Panier" for `cart`), the route itself, capitalised, otherwise.
 * The model writes routes in English; the canvas speaks the person's language.
 */
export function flowScreenName(route: string, t: (key: string) => string): string {
  const r = slugRoute(route)
  const key = `flows.route.${r}`
  const known = t(key)
  if (known && known !== key) return known
  const words = r.replace(/-/g, ' ').trim()
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : route
}
