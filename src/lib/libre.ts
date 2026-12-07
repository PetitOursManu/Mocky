/**
 * Libre mode (docs/adr/002-liberte-creative.md, invariants L1–L5).
 *
 * In Libre the model may write a `<style>` element, `@keyframes`, inline SVG
 * and `<canvas>` drawing instead of naming a preset. What made those forbidden
 * (U2) was never the code itself — the preview's wall (I2, `connect-src
 * 'none'`) holds for a hand-written animation exactly as for `<Animated>` — but
 * the three still paths: reduced motion, "Sans animation", and the capture
 * shell. A loop the model wrote honours none of them. So the guarantee moves
 * from the SOURCE to the FRAME: Mocky injects the still contract below into
 * every Libre frame (L2), and the model is only told it exists.
 *
 * WHY A CAPABILITY
 *
 * A Libre screen is marked by `LIBRE_CAP` in `Screen.caps`, like the Ultra kit
 * is: forced by the pipeline, never inferred from code (`forcedOnly`), then kept
 * by the screen. That is what makes every later pass see it without a new
 * parameter on seven functions — `buildCapabilitiesPrompt` prints the Libre
 * section on generate, edit, repair, polish, audit fix, fit and responsive
 * alike, the way it prints the Ultra vocabulary — and what makes Preview and
 * the capture know a frame owes the contract. A screen without it builds the
 * request, the document and the checks it always built (L1).
 *
 * LIBRARIES BY NAME (phase 2)
 *
 * The frame has no module system, and needs none for this: a Libre screen's
 * imports of `LIBRE_MODULES` (three, Motion) are rewritten at render into reads
 * of the globals their full bundles set (`bindLibreImports`), and those bundles
 * are loaded off the code's own imports (`renderCapabilities`). The SOURCE keeps
 * real imports, so the code a person exports is code a bundler understands.
 * Any other import is removed as on every screen. Phase 3 widens the list.
 */
import type { Project } from './project'
import { loadTransform } from './sourceText'
import { getLang, translate } from '../i18n'
import libraries from './libreLibraries.json'

/**
 * One library a Libre screen may import by name (phase 3, D5). The list is
 * src/lib/libreLibraries.json, read by `scripts/vendor-update.mjs` too: what is
 * built, pinned and licence-checked is exactly what the frame binds and the
 * prompt offers, from one file.
 */
export interface LibreLibrary {
  /** The npm package, pinned exactly in package.json. */
  package: string
  /** Its bundle under /vendor (an IIFE). */
  file: string
  /** What esbuild bundles. */
  entry: string
  /** The global the bundle sets: a namespace, or `{ default }` for a default export. */
  global: string
  /** The names an import may use for it. */
  modules: string[]
  /** The capability that loads it (registry). */
  cap: string
  /** A partial twin this replaces on a page (three.js, motion.js). */
  supersedes?: string[]
  /** Also the kit's library: moved by hand, never by the weekly job. */
  withKit?: boolean
  /** Built with React redirected to the shell's global. */
  react?: boolean
  /** One line for the model: what it is for and how to import it. */
  hint: string
}

export const LIBRE_LIBRARIES = libraries as LibreLibrary[]

/** The capability id a Libre screen carries in `Screen.caps`. */
export const LIBRE_CAP = 'libre'

/**
 * Whether NEW screens of this project are made in Libre: the account is on the
 * administrator's list (`AuthUser.libre`, server/libre.js) and the project did
 * not switch it off. On by default — the user's choice — so only an explicit
 * `false` turns it off, and an account without access reads nothing (L1).
 */
export function libreActive(account: { libre?: boolean } | null | undefined, _project: Pick<Project, 'libre'>): boolean {
  // Every account and every project since 2026-11-29 (server/libre.js says why):
  // a project's old `libre: false` is no longer read. The account's flag stays
  // the one door, so a server that answers no still means no.
  return account?.libre === true
}

/**
 * The instruction a Libre screen carries, printed AFTER the capability
 * catalogue on every path. It overrides two base rules by name ("Tailwind
 * only", "never hand-write an inline <svg>") because a model told two opposite
 * things obeys the louder one, and the base rules are louder by position.
 *
 * It says what Mocky guarantees rather than asking for it: the still contract
 * is the frame's job, and a model asked to honour reduced motion writes a media
 * query half the time. The last bullet is for the correction passes, which read
 * this section too — a repair or a polish must not "clean up" the page's own
 * styles into Tailwind.
 */
export const LIBRE_SECTION = [
  'LIBRE MODE — this screen may go beyond the kit:',
  '- You may write ONE <style> element inside the component (JSX: <style>{`…`}</style>) with your own CSS: @keyframes, custom properties, gradients, masks, clip-paths, filters, blend modes, scroll-driven or view-timeline animations. This overrides "style everything with Tailwind utility classes only": use Tailwind for layout and spacing, your own CSS for what Tailwind cannot say.',
  '- You may draw: inline <svg> for illustration, patterns, shapes and decor (icons still come from Icon: "never hand-write an inline <svg>" is about icons only), and <canvas> drawn in useEffect with requestAnimationFrame. Keep path data short and meaningful; a scene is a few shapes composed with care, not hundreds of points.',
  '- If you draw a person, an animal or a mascot: never trace the body as outlines. A limb is ONE thick stroke with round caps through three joints (shoulder, elbow, hand; hip, knee, ankle), painted back to front, far limbs darker; a person is about six heads tall, a mascot two to three; the face is two eyes, two brows and a mouth; both feet share a ground line.',
  '- The kits above (<Animated>, <Scene3D>, <ShapeFrame>, the Ultra classes) are SHORTCUTS, not the only way. Use one when it fits; write your own when the idea needs it. A DIAGRAM is the exception: steps, a process, a cycle, a timeline, a hierarchy, parts of a whole, figures to compare are always a <Visual> (the family `custom` with your own drawings in its `motifs` when no family draws the items themselves — that is where your SVG goes for a diagram) — SVG outside a <Visual> is for illustration and decor, never for a diagram of the content.',
  '- Still states are Mocky\'s job: when animations are off, under reduced motion and in captures, the page gets html[data-mocky-still], every CSS animation and transition is run to its END, and requestAnimationFrame stops after a few frames. So make the END of every animation the readable, finished state, and never hide content until an animation reveals it unless its final keyframe shows it. Your canvas loop may read window.__mockyStill to draw one finished frame.',
  '- You may import EXACTLY these libraries by name, and no other (this overrides "do not write any import statements"). Reach for one only when the idea needs it — each is a download for the page:',
  ...LIBRE_LIBRARIES.map((lib) => `  • ${lib.hint}`),
  '  Any other import is removed and leaves its names undefined.',
  '- WebGL: at most ONE canvas with a WebGL context per screen, procedural only (no texture, model or HDRI file can be loaded). Mocky rations contexts: a canvas off screen or beyond the budget is frozen to a still picture of itself and restored later, so render continuously in a requestAnimationFrame loop (or renderer.setAnimationLoop) rather than once, and never rely on the context surviving. Size the renderer from its container, and dispose it in the effect cleanup.',
  '- Still forbidden: network access, external URLs, and anything that hides or blocks the content.',
  '- The direction stays in charge: its palette, typefaces and tone. Your own CSS is a way to express it, never a reason to leave it.',
  '- When correcting or editing this screen, its <style> block, its keyframes, its SVG and its canvas are part of its design: keep them, and change them only where the request asks.',
].join('\n')

/**
 * The still contract (L2), as one self-contained script for the frame's head.
 *
 * It runs BEFORE the prelude and the screen, so the screen's first
 * `requestAnimationFrame` is already the wrapped one. Three inputs decide it, the
 * same three every kit reads: the capture shell's `__mockyStill`, the
 * "Sans animation" switch's `__mockyAnimations === false`, and the reader's
 * `prefers-reduced-motion`. When one is set:
 *
 * - `<html data-mocky-still>` and a stylesheet that RUNS animations and
 *   transitions to their end (never `animation: none`, which leaves a fade-in
 *   at opacity 0 — Preview's `stillCss` says why);
 * - `requestAnimationFrame` keeps working for `STILL_FRAMES` callbacks and then
 *   stops scheduling: a canvas gets enough frames to draw itself once, and a
 *   loop does not run behind a still picture for ever;
 * - every `<video>` and `<audio>` is paused as it appears (Mocky's own films
 *   are allowed by the frame's `media-src`).
 *
 * Reduced motion is read live: a reader who turns it on mid-page gets the
 * stylesheet and the paused media, but not the rAF budget — a loop already
 * running keeps its frames, because stopping it there would freeze a canvas
 * mid-gesture rather than at rest.
 *
 * Self-contained and backtick-free on purpose: it is inlined into a srcDoc
 * template by `Preview.tsx` and `capture.ts`, and run from its own text by the
 * tests.
 */
export const STILL_FRAMES = 12

export const LIBRE_STILL_CSS =
  'html[data-mocky-still] *,html[data-mocky-still] *::before,html[data-mocky-still] *::after{' +
  'animation-duration:0.01ms !important;animation-delay:0ms !important;animation-iteration-count:1 !important;' +
  'animation-fill-mode:forwards !important;animation-play-state:running !important;' +
  'transition-duration:0.01ms !important;transition-delay:0ms !important;scroll-behavior:auto !important}' +
  '@media (prefers-reduced-motion: reduce){*,*::before,*::after{' +
  'animation-duration:0.01ms !important;animation-delay:0ms !important;animation-iteration-count:1 !important;' +
  'animation-fill-mode:forwards !important;transition-duration:0.01ms !important;transition-delay:0ms !important;' +
  'scroll-behavior:auto !important}}'

export function mockyLibreStill(win: any, frames: number, css: string) {
  var doc = win.document
  var reduce = false
  try { reduce = !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch (e) {}
  var still = win.__mockyStill === true || win.__mockyAnimations === false || reduce
  try {
    var style = doc.createElement('style')
    style.setAttribute('data-mocky-libre', '')
    style.textContent = css
    ;(doc.head || doc.documentElement).appendChild(style)
  } catch (e) {}
  var pause = function (root: any) {
    try {
      var media = (root || doc).querySelectorAll ? (root || doc).querySelectorAll('video,audio') : []
      for (var i = 0; i < media.length; i++) {
        try { media[i].autoplay = false; media[i].removeAttribute('autoplay'); media[i].pause() } catch (e) {}
      }
    } catch (e) {}
  }
  var settle = function () {
    try { doc.documentElement.setAttribute('data-mocky-still', '') } catch (e) {}
    pause(doc)
    try {
      if (win.MutationObserver && !win.__mockyLibrePauser) {
        win.__mockyLibrePauser = new win.MutationObserver(function () { pause(doc) })
        win.__mockyLibrePauser.observe(doc.documentElement, { childList: true, subtree: true })
      }
    } catch (e) {}
  }
  if (still) {
    settle()
    var raf = win.requestAnimationFrame
    if (typeof raf === 'function') {
      var left = frames
      win.requestAnimationFrame = function (cb: any) {
        if (left <= 0) return 0
        left--
        return raf.call(win, cb)
      }
    }
  } else {
    try {
      var mq = win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)')
      var onChange = function (ev: any) { if (ev && ev.matches) settle() }
      if (mq && mq.addEventListener) mq.addEventListener('change', onChange)
      else if (mq && mq.addListener) mq.addListener(onChange)
    } catch (e) {}
  }
  return still
}

/**
 * The `<script>` a Libre frame carries, before the prelude. Built from the
 * function's own source, so the frame and the tests run the same text.
 */
export function libreStillCall(): string {
  return '(' + mockyLibreStill.toString() + ')(window,' + STILL_FRAMES + ',' + JSON.stringify(LIBRE_STILL_CSS) + ');'
}


/** Whether a screen was made in Libre — the only thing Preview and the capture ask. */
export function isLibre(caps: readonly string[] | undefined | null): boolean {
  return !!caps && caps.includes(LIBRE_CAP)
}

// ---------------------------------------------------------------------------
// What the parser reads off a Libre screen (I1).
// ---------------------------------------------------------------------------

export interface LibreReading {
  /** `<style>` elements in the JSX. */
  styles: number
  /** `@keyframes` names declared in them. */
  keyframes: string[]
  /** The page asks a canvas for WebGL. */
  webgl: boolean
  /** It uses what html2canvas cannot paint: filters, backdrop filters, blend modes. */
  effects: string[]
}

/** CSS the capture cannot draw, named for the notice. Read from STRINGS only. */
const UNPAINTED: Array<[string, RegExp]> = [
  ['mix-blend-mode', /mix-blend-mode\s*:|\bmix-blend-(?!normal\b)[a-z-]+/],
  ['backdrop-filter', /backdrop-filter\s*:|\bbackdrop-(?:blur|brightness|contrast|grayscale|hue-rotate|invert|saturate|sepia)\b/],
  ['filter', /(?:^|[;{\s])filter\s*:\s*(?!none)|\bfilter-?\[|\b(?:blur|drop-shadow|hue-rotate|saturate|sepia|invert|grayscale)(?:-[a-z0-9]+)?(?=[\s"'`]|$)/],
  ['mask', /(?:^|[;{\s])-?(?:webkit-)?mask(?:-image)?\s*:/],
]

/**
 * Read the source once with the parser: the `<style>` elements and their
 * keyframes, a WebGL context asked for by name, and the effects the capture
 * cannot paint. `null` when the source does not parse — the caller then says
 * nothing, because a guess about broken code is not a finding (Q1).
 */
export async function readLibre(source: string): Promise<LibreReading | null> {
  if (!source || !source.trim()) return { styles: 0, keyframes: [], webgl: false, effects: [] }
  const transform = await loadTransform().catch(() => null)
  if (!transform) return null
  let styles = 0
  let webgl = false
  const keyframes = new Set<string>()
  const strings: string[] = []
  const textOf = (node: any): string => {
    if (!node) return ''
    if (node.type === 'StringLiteral') return node.value
    if (node.type === 'TemplateLiteral') return (node.quasis ?? []).map((q: any) => q.value?.cooked ?? q.value?.raw ?? '').join(' ')
    if (node.type === 'JSXExpressionContainer') return textOf(node.expression)
    if (node.type === 'JSXText') return node.value
    return ''
  }
  try {
    const plugin = () => ({
      visitor: {
        JSXElement(path: any) {
          const name = path.node?.openingElement?.name
          if (name?.type !== 'JSXIdentifier' || name.name !== 'style') return
          styles++
          const css = (path.node.children ?? []).map(textOf).join(' ')
          for (const m of css.matchAll(/@(?:-webkit-)?keyframes\s+([A-Za-z_][\w-]*)/g)) keyframes.add(m[1])
        },
        CallExpression(path: any) {
          const callee = path.node?.callee
          const prop = callee?.type === 'MemberExpression' || callee?.type === 'OptionalMemberExpression' ? callee.property : null
          if (prop?.type !== 'Identifier' || prop.name !== 'getContext') return
          const arg = path.node.arguments?.[0]
          if (arg?.type === 'StringLiteral' && /^(?:experimental-)?webgl2?$/.test(arg.value)) webgl = true
        },
        StringLiteral(path: any) {
          strings.push(path.node.value)
        },
        TemplateElement(path: any) {
          strings.push(path.node.value?.cooked ?? path.node.value?.raw ?? '')
        },
        JSXText(path: any) {
          // Only inside <style>: a sentence of copy saying "filter" is not CSS.
          const parent = path.parent?.openingElement?.name
          if (parent?.type === 'JSXIdentifier' && parent.name === 'style') strings.push(path.node.value)
        },
      },
    })
    transform(source, { plugins: [plugin], parserOpts: { plugins: ['jsx'] }, code: false, filename: 'mocky-component.jsx' })
  } catch {
    return null
  }
  const text = strings.join('\n')
  const effects = UNPAINTED.filter(([, re]) => re.test(text)).map(([name]) => name)
  return { styles, keyframes: [...keyframes], webgl, effects }
}

/**
 * Whether a Libre screen's thumbnail and exports are approximate (D4): it asks
 * for WebGL, or uses an effect html2canvas cannot paint. Said in the product
 * rather than discovered in a thumbnail — the user accepted the trade on the
 * condition that it is visible.
 */
export function libreApproximate(reading: LibreReading | null): boolean {
  return !!reading && (reading.webgl || reading.effects.length > 0)
}

export interface LibreLoss {
  /** `<style>` elements the pass removed. */
  styles: number
  /** Keyframes declared before and gone after. */
  keyframes: string[]
}

/**
 * What a pass took away from a Libre screen (D7): `<style>` elements and
 * keyframes that were there before and are not after. A pass that rewrote a
 * block but kept it loses nothing; a pass that turned the page's own CSS into
 * Tailwind approximations loses it all, which is the case this exists for.
 * `null` when nothing was lost, or when either side does not parse.
 */
export async function libreLoss(before: string, after: string): Promise<LibreLoss | null> {
  const [a, b] = await Promise.all([readLibre(before), readLibre(after)])
  if (!a || !b) return null
  const styles = Math.max(0, a.styles - b.styles)
  const kept = new Set(b.keyframes)
  const keyframes = a.keyframes.filter((k) => !kept.has(k))
  return styles || keyframes.length ? { styles, keyframes } : null
}

/** The loss in a few words, for the notice. */
export function describeLibreLoss(loss: LibreLoss): string {
  const parts: string[] = []
  if (loss.styles) parts.push(`<style> ×${loss.styles}`)
  if (loss.keyframes.length) parts.push(`@keyframes ${loss.keyframes.slice(0, 3).join(', ')}`)
  return parts.join(' · ')
}

/**
 * Thrown by a correction pass whose answer removed what a Libre screen is made
 * of. Refused rather than repaired, like a pass that removed a locked element:
 * putting a stylesheet back into a rewrite the model built without it would
 * restyle elements the model has since renamed.
 */
export class LibreLossError extends Error {
  readonly loss: LibreLoss
  constructor(loss: LibreLoss, message: string) {
    super(message)
    this.name = 'LibreLossError'
    this.loss = loss
  }
}

/**
 * The guard a correction pass runs on its answer (D7): on a Libre screen, an
 * answer that lost a `<style>` element or a keyframe is refused, and the screen
 * keeps its code. Only the four passes that are told to change nothing else —
 * Polish, Audit fix, Fit, Responsive. An edit may be ASKED to remove an
 * animation, and a repair may have to cut a stylesheet that does not compile:
 * those two report the loss instead (the caller reads `libreLoss`).
 * A screen that is not Libre is never read here (L1).
 */
export async function keepLibre(before: string, after: string, caps: readonly { id: string }[] | undefined): Promise<void> {
  if (!caps || !isLibre(caps.map((c) => c.id))) return
  const loss = await libreLoss(before, after)
  if (loss) throw new LibreLossError(loss, translate(getLang(), 'libre.passRefused', { what: describeLibreLoss(loss) }))
}

// ---------------------------------------------------------------------------
// Libraries by name (phase 2, D5): three and Motion.
// ---------------------------------------------------------------------------

/**
 * What a Libre screen may import, and where each lives in the frame: the global
 * its vendored bundle sets, and the capability that loads that bundle. Closed —
 * a module not named here is removed like any import on any screen, and the
 * repair loop sees the name it left undefined. `framer-motion` is Motion's old
 * name, and the one a model remembers half the time.
 */
export const LIBRE_MODULES: Readonly<Record<string, { global: string; cap: string }>> = Object.fromEntries(
  LIBRE_LIBRARIES.flatMap((lib) => lib.modules.map((name) => [name, { global: lib.global, cap: lib.cap }])),
)

/*
 * The same shape `toPreviewModule` strips imports by. It is a regex over
 * import STATEMENTS, which sit at the top of a module and end at their own
 * semicolon or line — the one place generated source is cut this way already,
 * kept to that place: everything inside a statement is parsed below.
 */
const IMPORT_RE = /^[ \t]*import\b([^;]*?)from\s*['"]([^'"]+)['"]\s*;?[ \t]*$/gm

/** The allowed modules this code imports, in order, once each. */
export function libreImportsIn(code: string): string[] {
  const out: string[] = []
  for (const m of (code || '').matchAll(IMPORT_RE)) {
    const name = m[2]
    if (Object.prototype.hasOwnProperty.call(LIBRE_MODULES, name) && !out.includes(name)) out.push(name)
  }
  return out
}

/** The capabilities whose bundles these imports need. */
export function libreModuleCaps(code: string): string[] {
  return [...new Set(libreImportsIn(code).map((name) => LIBRE_MODULES[name].cap))]
}

const IDENT = /^[A-Za-z_$][\w$]*$/

/**
 * One import clause as bindings: `T`, `* as T`, `{ a, b as c }`, or a default
 * followed by one of the other two. Null when it is none of them — the caller
 * then leaves the statement for `toPreviewModule` to strip, as before.
 */
function clauseBindings(clause: string, ref: string): string[] | null {
  let rest = clause.trim()
  const out: string[] = []
  const def = /^([A-Za-z_$][\w$]*)\s*(?:,\s*|$)/.exec(rest)
  if (def && !rest.startsWith('{') && !rest.startsWith('*')) {
    out.push(`${def[1]} = (${ref} && ${ref}.default) || ${ref}`)
    rest = rest.slice(def[0].length).trim()
  }
  if (!rest) return out.length ? out : null
  const ns = /^\*\s*as\s+([A-Za-z_$][\w$]*)$/.exec(rest)
  if (ns) {
    out.push(`${ns[1]} = ${ref}`)
    return out
  }
  const named = /^\{([^}]*)\}$/.exec(rest)
  if (!named) return null
  for (const part of named[1].split(',')) {
    const p = part.trim()
    if (!p) continue
    const m = /^([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?$/.exec(p)
    if (!m) return null
    const local = m[2] ?? m[1]
    if (!IDENT.test(local)) return null
    out.push(`${local} = ${ref}.${m[1]}`)
  }
  return out
}

/**
 * The allowed imports rewritten as reads of the frame's globals, ON THEIR OWN
 * LINES so every later line keeps its number (an error's line is what the
 * repair loop is shown). `__mockyModule` is defined by the Libre runtime and
 * throws a sentence that names the module when its bundle did not load. Every
 * other import is left exactly where it was, for `toPreviewModule` to remove.
 */
export function bindLibreImports(code: string): string {
  return (code || '').replace(IMPORT_RE, (whole, clause: string, name: string) => {
    if (!Object.prototype.hasOwnProperty.call(LIBRE_MODULES, name)) return whole
    const ref = `__mockyModule(${JSON.stringify(name)})`
    const bindings = clauseBindings(clause, ref)
    if (!bindings) return whole
    const newlines = (whole.match(/\n/g) || []).length
    return `var ${bindings.join(', ')};` + '\n'.repeat(newlines)
  })
}

/**
 * The frame's half of the imports: `__mockyModule(name)` hands back the global
 * a bundle set, or throws a sentence a person and a repair can both act on.
 * Self-contained, inlined after the still contract.
 */
export function mockyLibreModules(win: any, table: Record<string, string>) {
  win.__mockyModule = function (name: string) {
    var g = Object.prototype.hasOwnProperty.call(table, name) ? table[name] : ''
    var m = g ? win[g] : null
    if (!m) throw new Error('Module "' + name + '" is not available in the preview (available: ' + Object.keys(table).join(', ') + ').')
    return m
  }
}

// ---------------------------------------------------------------------------
// The WebGL arbiter (phase 2, D3, L4).
// ---------------------------------------------------------------------------

/**
 * Every WebGL context a Libre page's OWN code asks for goes through here.
 *
 * WHY
 *
 * A browser keeps about sixteen live WebGL contexts per renderer process and
 * kills the OLDEST past that, in silence. `<Scene3D>` was safe because it asks
 * the canvas for a grant (`__mockyGL`, Canvas.tsx's GL_BUDGET) and the page's
 * hub for its one live slot (`__mockySceneHub`, snippets/Scene3D.ts). A scene a
 * model wrote with three asks nobody — so `getContext` itself is wrapped, and
 * code that ignores the arbiter cannot hold a context it was not given.
 *
 * WHAT IT DOES
 *
 * - A context is always GIVEN, with `preserveDrawingBuffer` forced on: refusing
 *   one makes three throw, which is a blank screen and a repair; and a kept
 *   buffer is what lets the arbiter (and the capture's `toDataURL`) take a
 *   picture of the canvas at any moment.
 * - Each canvas joins the page's hub — the SAME object `<Scene3D>` joins, with
 *   the same four rules (its ranking is copied below; the two must agree), so a
 *   page with a kit scene and a free one still has ONE live scene.
 * - A canvas that does not hold the slot, or whose screen lost the canvas's
 *   grant, or that is on a still path (Sans animation, reduced motion), draws
 *   for FREEZE_MS and is then FROZEN: its picture becomes its CSS background
 *   and its context is lost on purpose (`WEBGL_lose_context`). Regaining the
 *   slot restores it; three rebuilds its state on restore, and a canvas that
 *   does not still shows its picture underneath.
 * - The capture shell (`__mockyStill`) never freezes: it renders one frame in
 *   one task, and the kept buffer is what its serialiser copies.
 * - `<Scene3D>`'s own renderer is built under `__mockySceneMaking` and passes
 *   straight through: it is already rationed.
 *
 * Self-contained and backtick-free: inlined into the frame by `.toString()`.
 */
export const FREEZE_MS = 250

export function mockyLibreGL(win: any, settleMs: number, sticky: number, freezeMs: number) {
  var Canvas = win.HTMLCanvasElement
  var proto = Canvas && Canvas.prototype
  if (!proto || proto.__mockyLibreGL) return
  proto.__mockyLibreGL = true
  var original = proto.getContext
  var seats: any[] = []
  function hub() {
    if (!win.__mockySceneHub) win.__mockySceneHub = { seq: 0, scenes: [], holder: 0, timer: 0 }
    return win.__mockySceneHub
  }
  /* snippets/Scene3D.ts's mockySceneRank, rule for rule. */
  function rank(scenes: any[], holder: number) {
    var best: any = null, current: any = null
    for (var i = 0; i < scenes.length; i++) {
      var s = scenes[i]
      if (s.id === holder) current = s
      if (s.seen > 0 && (!best || s.seen > best.seen)) best = s
    }
    if (!best) return current ? current.id : (scenes.length ? scenes[0].id : 0)
    if (current && current !== best) {
      if (current.seen < 0) return current.id
      if (current.seen > 0 && best.seen < current.seen * sticky) return current.id
    }
    return best.id
  }
  /* A canvas that was on the page and is not any more has left: a re-render
     builds a new one, and the old seat must not keep the slot from it. Only
     this arbiter's seats carry a canvas — <Scene3D> leaves on its own. */
  function prune(h: any) {
    var kept: any[] = []
    for (var i = 0; i < h.scenes.length; i++) {
      var s = h.scenes[i]
      if (s.canvas && s.wasIn && !s.canvas.isConnected) {
        if (h.holder === s.id) h.holder = 0
        continue
      }
      kept.push(s)
    }
    h.scenes = kept
  }
  function settle() {
    var h = hub()
    prune(h)
    var next = rank(h.scenes, h.holder)
    if (!next || next === h.holder) { refresh(); return }
    var prev: any = null, won: any = null
    for (var i = 0; i < h.scenes.length; i++) {
      if (h.scenes[i].id === h.holder) prev = h.scenes[i]
      if (h.scenes[i].id === next) won = h.scenes[i]
    }
    h.holder = next
    if (prev) prev.onSlot(false)
    if (won) won.onSlot(true)
  }
  function later() {
    var h = hub()
    if (h.timer) win.clearTimeout(h.timer)
    h.timer = win.setTimeout(function () { h.timer = 0; settle() }, settleMs)
  }
  function quiet() {
    var reduce = false
    try { reduce = !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch (e) {}
    return win.__mockyAnimations === false || reduce
  }
  function live(seat: any) {
    return hub().holder === seat.id && win.__mockyGL !== false && !quiet()
  }
  /*
   * The still is painted by the canvas's PARENT, not the canvas. A lost WebGL
   * context is drawn by Chrome as a white box with a sad face, OVER anything
   * the canvas itself carries — its background, `content: url()` — and that box
   * is exactly what a frozen scene showed in the runner's first native capture.
   * So the canvas is hidden (its box kept, so nothing moves) and the parent
   * gets the picture as an extra background layer at the canvas's exact place,
   * prepended to whatever backgrounds it already has; thawing takes both back.
   * The parent may be React's, which is harmless: React writes only the style
   * properties a component names, and these are put back as they were.
   */
  function freeze(seat: any) {
    if (seat.lost || !seat.ext) return
    var canvas = seat.canvas
    var parent = canvas.parentElement
    try {
      var url = canvas.toDataURL()
      if (parent && url && url.length > 32) {
        var pr = parent.getBoundingClientRect(), cr = canvas.getBoundingClientRect()
        var x = cr.left - pr.left - (parent.clientLeft || 0) + (parent.scrollLeft || 0)
        var y = cr.top - pr.top - (parent.clientTop || 0) + (parent.scrollTop || 0)
        var ps = parent.style
        seat.was = { image: ps.backgroundImage, size: ps.backgroundSize, position: ps.backgroundPosition, repeat: ps.backgroundRepeat, visibility: canvas.style.visibility }
        var cs = win.getComputedStyle(parent)
        var layers = cs.backgroundImage && cs.backgroundImage !== 'none' ? cs.backgroundImage.split(/,(?![^(]*\))/).length : 0
        var keep = function (value: string, fallback: string) {
          var list = value && layers ? value.split(/,(?![^(]*\))/).slice(0, layers) : []
          while (list.length < layers) list.push(fallback)
          return list.length ? ', ' + list.join(', ') : ''
        }
        ps.backgroundImage = 'url("' + url + '")' + (layers ? ', ' + cs.backgroundImage : '')
        ps.backgroundSize = cr.width + 'px ' + cr.height + 'px' + keep(cs.backgroundSize, 'auto')
        ps.backgroundPosition = x + 'px ' + y + 'px' + keep(cs.backgroundPosition, '0% 0%')
        ps.backgroundRepeat = 'no-repeat' + keep(cs.backgroundRepeat, 'repeat')
        canvas.style.visibility = 'hidden'
      }
    } catch (e) {}
    /* Marked BEFORE the call: the lost event it fires must read as ours. */
    seat.lost = true
    try { seat.ext.loseContext() } catch (e) { seat.lost = false }
  }
  function unpaint(seat: any) {
    var was = seat.was
    var parent = seat.canvas.parentElement
    if (!was) return
    seat.was = null
    try {
      if (parent) {
        parent.style.backgroundImage = was.image
        parent.style.backgroundSize = was.size
        parent.style.backgroundPosition = was.position
        parent.style.backgroundRepeat = was.repeat
      }
      seat.canvas.style.visibility = was.visibility
    } catch (e) {}
  }
  function thaw(seat: any) {
    if (!seat.lost) return
    try {
      seat.ext.restoreContext()
      seat.lost = false
      /* Shown again only once the page has drawn into it, so a restore never
         flashes an empty canvas over the picture. */
      win.requestAnimationFrame(function () { win.requestAnimationFrame(function () { unpaint(seat) }) })
    } catch (e) {}
  }
  function apply(seat: any) {
    if (win.__mockyStill === true) return
    if (live(seat)) thaw(seat)
    else if (seat.ready) freeze(seat)
  }
  function refresh() {
    for (var i = 0; i < seats.length; i++) apply(seats[i])
  }
  var observer: any = null
  try {
    observer = new win.IntersectionObserver(function (entries: any[]) {
      for (var i = 0; i < entries.length; i++) {
        for (var j = 0; j < seats.length; j++) {
          if (seats[j].canvas !== entries[i].target) continue
          var r = entries[i].intersectionRect
          seats[j].seen = r ? Math.max(0, r.width * r.height) : 0
          if (seats[j].canvas.isConnected) seats[j].wasIn = true
        }
      }
      later()
    }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] })
  } catch (e) {}
  try { win.addEventListener('mocky:gl', refresh) } catch (e) {}
  proto.getContext = function (this: any, type: any, attrs: any) {
    var name = String(type)
    var isGL = name === 'webgl' || name === 'webgl2' || name === 'experimental-webgl'
    if (!isGL || win.__mockySceneMaking) return original.apply(this, arguments as any)
    for (var i = 0; i < seats.length; i++) if (seats[i].canvas === this) return original.call(this, type, attrs)
    var asked: any = {}
    if (attrs) for (var k in attrs) asked[k] = attrs[k]
    asked.preserveDrawingBuffer = true
    var ctx = original.call(this, type, asked)
    if (!ctx) return ctx
    var h = hub()
    prune(h)
    var canvas = this
    var seat: any = { id: ++h.seq, seen: -1, canvas: canvas, ext: null, lost: false, ready: false, wasIn: false }
    try { seat.ext = ctx.getExtension('WEBGL_lose_context') } catch (e) {}
    seat.onSlot = function () { apply(seat) }
    if (!h.holder) h.holder = seat.id
    h.scenes.push(seat)
    seats.push(seat)
    /* Without preventDefault a lost context can never be restored (WebGL).
       And a loss that is NOT ours is the browser killing its oldest context —
       which happens while a project with many Libre screens is loading, before
       the frozen ones have given theirs back. The holder asks for it again
       once the load has settled; everyone else stays lost until their turn. */
    try {
      canvas.addEventListener('webglcontextlost', function (e: any) {
        e.preventDefault()
        if (seat.lost) return
        seat.lost = true
        win.setTimeout(function () { apply(seat) }, settleMs)
      }, false)
    } catch (e) {}
    try { if (observer) observer.observe(canvas) } catch (e) {}
    /* A canvas without the slot still draws itself once, then stands still. */
    win.setTimeout(function () { seat.ready = true; apply(seat) }, freezeMs)
    return ctx
  }
}

/** The scene hub's own numbers (snippets/Scene3D.ts), so the two arbiters agree. */
const SCENE_SETTLE_MS = 300
const SCENE_STICKY = 1.25

/**
 * Everything a Libre frame runs before its prelude, in order: the still
 * contract (which wraps requestAnimationFrame first), the module table, and the
 * WebGL arbiter. Inlined by Preview and the capture shell, from the functions'
 * own text.
 */
export function libreRuntimeCall(): string {
  const table: Record<string, string> = {}
  for (const [name, m] of Object.entries(LIBRE_MODULES)) table[name] = m.global
  return [
    libreStillCall(),
    '(' + mockyLibreModules.toString() + ')(window,' + JSON.stringify(table) + ');',
    '(' + mockyLibreGL.toString() + ')(window,' + SCENE_SETTLE_MS + ',' + SCENE_STICKY + ',' + FREEZE_MS + ');',
  ].join('\n')
}
