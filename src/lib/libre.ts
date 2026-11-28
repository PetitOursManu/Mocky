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
 * WHAT PHASE 1 DOES NOT DO
 *
 * There is no module system in the frame yet, so an `import` is still a hard
 * render failure and `stripForbiddenMotion` keeps removing the two it knows
 * (I1). The import map and the bare names come with the WebGL arbiter (phase 2)
 * and the vendored set (phase 3): opening imports before there is anything to
 * import would turn a removed line into a blank screen.
 */
import type { Project } from './project'
import { loadTransform } from './sourceText'
import { getLang, translate } from '../i18n'

/** The capability id a Libre screen carries in `Screen.caps`. */
export const LIBRE_CAP = 'libre'

/**
 * Whether NEW screens of this project are made in Libre: the account is on the
 * administrator's list (`AuthUser.libre`, server/libre.js) and the project did
 * not switch it off. On by default — the user's choice — so only an explicit
 * `false` turns it off, and an account without access reads nothing (L1).
 */
export function libreActive(account: { libre?: boolean } | null | undefined, project: Pick<Project, 'libre'>): boolean {
  return account?.libre === true && project.libre !== false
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
  '- The kits above (<Animated>, <Scene3D>, <Visual>, <ShapeFrame>, the Ultra classes) are SHORTCUTS, not the only way. Use one when it fits; write your own when the idea needs it.',
  '- Still states are Mocky\'s job: when animations are off, under reduced motion and in captures, the page gets html[data-mocky-still], every CSS animation and transition is run to its END, and requestAnimationFrame stops after a few frames. So make the END of every animation the readable, finished state, and never hide content until an animation reveals it unless its final keyframe shows it. Your canvas loop may read window.__mockyStill to draw one finished frame.',
  '- Still forbidden: import statements (there is no module system), network access, external URLs, and anything that hides or blocks the content.',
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
 * - every `<video>` and `<audio>` is paused as it appears (a frame's CSP has no
 *   `media-src` today, so there is none to pause — this is for the day one is
 *   allowed, so the contract does not have to be remembered then).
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

export function libreStillScript(): string {
  return '<script data-mocky-libre>' + libreStillCall() + '</script>'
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
