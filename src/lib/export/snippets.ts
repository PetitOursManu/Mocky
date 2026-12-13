/**
 * Ship the vendored snippet-packs as real project files under
 * src/components/ui/. Each pack's hand-written source assumes some implicit
 * globals (React, hooks, cn); here we prepend exactly the imports it needs so
 * the files stand alone as ESM modules, and re-export the pack's declared
 * names. License headers are preserved where applicable.
 *
 * ── WHY .jsx AND A .d.ts BESIDE IT ───────────────────────────────────────────
 *
 * These sources are JavaScript. They were written for a browser with no module
 * system and no compiler: `var Icon = {}` then `Icon.Home = …`, a variadic `cn`
 * that reads `arguments`, `window.THREE`. Shipped as `.tsx` they were type-
 * checked, and the exported project's own `npm run build` — which is
 * `tsc && vite build` — failed on every one of them: fifty errors in files
 * nobody had asked TypeScript to read. A real export was installed and built to
 * find that out, which is the only way this kind of thing is ever found.
 *
 * So the pack ships as the JavaScript it is, and a hand-written `.d.ts` beside
 * it says what the screens may expect: every export is a component taking any
 * props, `Icon` is a namespace of them, `cn` takes anything and returns a
 * string. TypeScript then resolves the module through the declaration, checks
 * the SCREENS (which are the files worth checking) and leaves the vendored
 * JavaScript alone.
 */
import { IconsSource, ICONS_EXPORTS } from '../capabilities/snippets/Icons'
import { ChartsSource, CHARTS_EXPORTS } from '../capabilities/snippets/Charts'
import { MotionSource, MOTION_EXPORTS } from '../capabilities/snippets/Motion'
import { AnimateSource, ANIMATE_EXPORTS } from '../capabilities/snippets/Animate'
import { Scene3DSource, SCENE3D_EXPORTS } from '../capabilities/snippets/Scene3D'
import { ScrollVideoSource, SCROLLVIDEO_EXPORTS } from '../capabilities/snippets/ScrollVideo'
import { MotionFilmSource, MOTIONFILM_EXPORTS } from '../capabilities/snippets/MotionFilm'
import { UltraSource, ULTRA_EXPORTS } from '../capabilities/snippets/Ultra'
import { DocumentSource, DOCUMENT_EXPORTS } from '../capabilities/snippets/Document'
import { ShapeFrameSource, SHAPEFRAME_EXPORTS } from '../capabilities/snippets/ShapeFrame'
import { FlowSource, FLOW_EXPORTS } from '../capabilities/snippets/Flow'
import { OrnamentSource, ORNAMENT_EXPORTS } from '../capabilities/snippets/Ornament'
import { HandwritingSource, HANDWRITING_EXPORTS, HANDWRITING_FONTS } from '../capabilities/snippets/Handwriting'
import { VisualSource, VISUAL_EXPORTS } from '../capabilities/snippets/Visual'
import { PlaceSource, PLACE_EXPORTS } from '../capabilities/snippets/Place'
import { FigureSource, FIGURE_EXPORTS } from '../capabilities/snippets/Figure'
import { InteractSource, INTERACT_EXPORTS } from '../capabilities/snippets/Interact'
import { Interact3DSource, INTERACT3D_EXPORTS } from '../capabilities/snippets/Interact3D'
import { cnSource } from '../capabilities/snippets/cn'
import { MOTION_EXAMPLE_PACKS } from '../capabilities/packs'

const MOCKY_HEADER = '/* Vendored by Mocky export — inline, dependency-free. */'
const MAGICUI_HEADER =
  '/* cn() — MIT-licensed, vendored from the MagicUI project (https://magicui.design). */'

/** src/lib/utils.js — the cn() class-name helper, as the JavaScript it is. */
export function utilsJs(): string {
  return `${MAGICUI_HEADER}\n${cnSource}\n\nexport { cn }\n`
}

/**
 * src/lib/utils.d.ts — what a screen may assume about `cn`.
 *
 * Variadic, because the source reads `arguments`: shipped without this, every
 * `className={cn('p-6', open && 'ring')}` in every screen was "Expected 0
 * arguments, but got 2".
 */
export function utilsDts(): string {
  return `${MOCKY_HEADER}\nexport declare function cn(...inputs: any[]): string\n`
}

/**
 * One pack, as a standalone module.
 *
 * Every snippet source is written against the implicit globals Mocky's preview
 * provides — `React` as a namespace, and `cn` for the packs that call it. A
 * pack that ships as a file therefore needs exactly those imports, and the list
 * has to be here rather than guessed per pack: four packs were missing
 * altogether (`animate`, `scene3d`, `scrollvideo`, `motionfilm`) while
 * `rewrite.ts` kept emitting `import { Animated } from '@/components/ui/animate'`
 * from the registry, so an exported project with a single animated block could
 * not resolve its own import. The test that closes the class is in
 * `project.test.ts`: every pack in the registry has a file, and every name it
 * exports is exported here.
 */
function packJsx(source: string, exports: readonly string[], head = ''): string {
  return `${MOCKY_HEADER}\nimport React from 'react'\n${head}\n${source}\n\nexport { ${exports.join(', ')} }\n`
}

/**
 * The declarations beside a pack: every export is a component that takes any
 * props, except the icon namespace, which is a record of them.
 *
 * Deliberately loose. These components are documented by the capability card a
 * model reads, not by a type — and a wrong-but-precise signature here would
 * turn a screen that renders into a build that fails.
 */
function packDts(exports: readonly string[]): string {
  const lines = exports.map((name) =>
    name === 'Icon'
      ? `export declare const Icon: Record<string, React.FC<any>>`
      : /^[a-z]/.test(name) || /^Mocky[A-Z]/.test(name)
        ? // A hook, a function or a namespace object (`useGlideTrack`,
          // `sheetCropSvg`, `MockyMorph`): typed as a component, a screen's
          // `const t = useGlideTrack(…); t.bind` is an error in the export's build.
          `export declare const ${name}: any`
        : `export declare const ${name}: React.FC<any>`,
  )
  return `${MOCKY_HEADER}\nimport type React from 'react'\n\n${lines.join('\n')}\n`
}

/** src/components/ui/icons.jsx — the Icon namespace (inline SVG, no library). */
export function iconsJsx(): string {
  return packJsx(IconsSource, ICONS_EXPORTS)
}

/** src/components/ui/charts.jsx — inline-SVG charts (no chart library). */
export function chartsJsx(): string {
  return packJsx(ChartsSource, CHARTS_EXPORTS)
}

/** src/components/ui/motion.jsx — CSS-only animation components (retired pack, still shipped for old screens). */
export function motionJsx(): string {
  return `${MOCKY_HEADER}\nimport React, { useState, useEffect, useRef } from 'react'\nimport { cn } from '@/lib/utils'\n\n${MotionSource}\n\nexport { ${MOTION_EXPORTS.join(', ')} }\n`
}

/** src/components/ui/animate.jsx — `<Animated preset>`, `Ticker`, `CountUp`, `AnimatedText`. */
export function animateJsx(): string {
  /*
   * No Motion dependency, and that is the component's own design: it uses
   * `window.Motion` when the preview has loaded it and falls back to CSS
   * keyframes when nothing is there. An exported project has nothing there, so
   * every preset runs on the CSS path — the same path a screenshot and a
   * reduced-motion visitor already get.
   */
  return packJsx(AnimateSource, ANIMATE_EXPORTS)
}

/**
 * src/components/ui/scene3d.jsx — `<Scene3D preset>`.
 *
 * `withThree` follows the SCREENS: three.js is 600 KB, and a project whose
 * screens never name a scene should not carry it. The component reads
 * `window.THREE` (inside Mocky the library arrives as one vendored script, with
 * no module system), so the export puts the library where it looks rather than
 * rewriting a component nobody asked to change. Without it the effect returns
 * on its first line and the element draws its own gradient — the documented
 * fallback for a browser with no WebGL, not a hole.
 */
export function scene3dJsx(withThree: boolean): string {
  const head = withThree
    ? `import * as THREE from 'three'\n\n/* The component reads window.THREE — one vendored script is how it arrives in Mocky's preview. */\nif (typeof window !== 'undefined') window.THREE = THREE\n`
    : `\n/* No screen in this project asked for a 3D scene, so three.js is not a\n   dependency and <Scene3D> draws its calm gradient. To turn it on:\n   npm i three, then import the namespace here and assign window.THREE. */\n`
  return packJsx(Scene3DSource, SCENE3D_EXPORTS, head)
}

/**
 * src/components/ui/handwriting.jsx — `<Handwriting text font>`.
 *
 * Same arrangement as `scene3dJsx`: the component reads `window.MockyTegaki`
 * (in Mocky, one vendored script and a font file per font), so the export puts
 * an equivalent there — `textToSvg` from the `tegaki` package and a `loadFont`
 * that imports each font lazily, so a project pays for the fonts its screens
 * write in. Without the package (no screen writes by hand) `MockyTegaki` is
 * absent and the component sets its words in a cursive face, unanimated.
 */
export function handwritingJsx(withTegaki: boolean): string {
  const loaders = HANDWRITING_FONTS.map((f) => `  ${JSON.stringify(f)}: () => import('tegaki/fonts/${f}'),`).join('\n')
  const head = withTegaki
    ? `import { textToSvg } from 'tegaki/core'

/* The component reads window.MockyTegaki — in Mocky, a vendored script. Tegaki is MIT (https://github.com/gkurt/tegaki); its fonts are SIL OFL 1.1 (Hershey Script: the Hershey fonts' terms). */
const FONTS = {
${loaders}
}
if (typeof window !== 'undefined') {
  window.MockyTegaki = {
    textToSvg,
    loadFont: (id) => (FONTS[id] ? FONTS[id]().then((m) => m.default) : Promise.reject(new Error('Unknown handwriting font: ' + id))),
  }
}
`
    : `
/* No screen in this project writes by hand, so tegaki is not a dependency and
   <Handwriting> sets its words in a cursive face. To turn it on: npm i tegaki,
   then put textToSvg and a loadFont on window.MockyTegaki here. */
`
  return packJsx(HandwritingSource, HANDWRITING_EXPORTS, head)
}

/** src/components/ui/scrollvideo.jsx — `<ScrollSequence>`, a scroll-driven image sequence. */
export function scrollVideoJsx(): string {
  return packJsx(ScrollVideoSource, SCROLLVIDEO_EXPORTS)
}

/**
 * src/components/ui/motionfilm.jsx — `<MotionFilm src>`.
 *
 * The src is a Mocky route (`/api/video/<hash>`), so an exported site served
 * from anywhere else shows the poster and no film — the same limitation every
 * generated `<img src="/api/images/…">` has. It is stated in the export's
 * README and it is not this file's to fix.
 */
export function motionFilmJsx(): string {
  return packJsx(MotionFilmSource, MOTIONFILM_EXPORTS)
}

/**
 * src/components/ui/ultra.jsx — the Motion Ultra kit: the `u-*` stylesheet and
 * `<Backdrop>`.
 *
 * The stylesheet is injected when this module is evaluated, so a screen that
 * uses the classes and no component still imports it for its side effect — see
 * `rewriteScreenToEsm`. Outside Mocky there is no capture shell and no "no
 * animation" switch, so of the three hold-still paths only reduced motion is
 * live, which is the one a visitor can ask for.
 */
export function ultraJsx(): string {
  return packJsx(UltraSource, ULTRA_EXPORTS)
}

/**
 * src/components/ui/document.jsx — the page kit, `<Doc>`, `<Page>`, `<Field>`.
 *
 * Shipped although DOCUMENT screens are left out of the project (a fixed
 * 794 × 1123 px sheet is not a route of an app, and a document has its own
 * download): `rewrite.ts` maps every pack's names to a module, and an import
 * of a module that does not exist fails the build. Outside Mocky the kit
 * reports its pages to nobody — it posts only when the preview's bridge is
 * there — and the pages still render at their size.
 */
export function documentJsx(): string {
  return packJsx(DocumentSource, DOCUMENT_EXPORTS)
}

/**
 * src/components/ui/frames.jsx — `<ShapeFrame shape>`, a picture cut into one
 * of the catalogue's shapes. Plain React and an inline CSS mask: nothing to
 * install, and it draws the same outside Mocky as inside.
 */
export function framesJsx(): string {
  return packJsx(ShapeFrameSource, SHAPEFRAME_EXPORTS)
}

/**
 * src/components/ui/ornaments.jsx — `<Ornament shape>`, a decorative shape out
 * of the catalogue. Inline SVG and plain React, like the frames: it draws the
 * same outside Mocky, and a traced stroke draws itself at once there unless the
 * visitor's browser lets it move.
 */
export function ornamentsJsx(): string {
  return packJsx(OrnamentSource, ORNAMENT_EXPORTS)
}

/**
 * src/components/ui/visuals.jsx — `<Visual family doc>`, a text as a diagram.
 * Plain React and the same layout arithmetic as in Mocky; its old icons are
 * the exported icon pack's, imported here because in Mocky they are a global.
 *
 * Its Phosphor icons (lib/visuals/icons.ts) are the ones the project's screens
 * NAME, in the styles they draw them in, written into the file: in Mocky the
 * frame loads a style from `/icons/`, which an exported project does not have.
 * Phosphor is MIT; the notice travels with the data.
 */
export function visualsJsx(icons: Record<string, Record<string, string>> = {}): string {
  const header = Object.keys(icons).length
    ? `import { Icon } from './icons'

/* Phosphor Icons (MIT, https://phosphoricons.com) — the icons these screens use. */
const PHOSPHOR = ${JSON.stringify(icons)}
if (typeof window !== 'undefined') {
  window.MockyPhosphor = window.MockyPhosphor || {}
  for (const style of Object.keys(PHOSPHOR)) window.MockyPhosphor[style] = Object.assign({}, window.MockyPhosphor[style], PHOSPHOR[style])
}`
    : "import { Icon } from './icons'"
  return packJsx(VisualSource, VISUAL_EXPORTS, header)
}

/**
 * src/components/ui/place.jsx — `<PlaceScene place="<hash>">`, a real
 * neighbourhood in relief.
 *
 * In Mocky the frame is handed a scene as a script from `/api/places/`, which
 * an exported project does not have: the scenes its screens NAME are written
 * into the file, and the component's loader finds them already there. The data
 * is OpenStreetMap's (ODbL); the notice travels with it, and the credit the
 * licence asks for is drawn by the component on every plan.
 */
export function placeJsx(scenes: Record<string, unknown> = {}): string {
  const header = Object.keys(scenes).length
    ? `/* Map data © OpenStreetMap contributors, under the Open Database Licence (https://www.openstreetmap.org/copyright) — the neighbourhoods these screens draw. */
const PLACES = ${JSON.stringify(scenes)}
if (typeof window !== 'undefined') window.MockyPlaces = Object.assign(window.MockyPlaces || {}, PLACES)`
    : ''
  return packJsx(PlaceSource, PLACE_EXPORTS, header)
}

/**
 * src/components/ui/figure.jsx — `<IsoFigure>`, the technical figure
 * (lib/figures.ts). SVG paths and React, no library and no data to carry: the
 * solids are in the screen's own code, so the file is the pack as it is.
 */
export function figureJsx(): string {
  return packJsx(FigureSource, FIGURE_EXPORTS)
}

/**
 * src/components/ui/flow.jsx — `useFlowState`, `MockyFlow`, `<FlowLink>`.
 *
 * In an exported project every screen is a component of ONE page, so the
 * module's own store is already shared between them and nothing has to post
 * it anywhere; `MockyFlow.go` raises a `mocky:flow-go` event that the exported
 * App listens for to switch screens.
 */
export function flowJsx(): string {
  return packJsx(FlowSource, FLOW_EXPORTS)
}

/**
 * src/components/ui/interact.jsx — sheets and crops, the glide track, the mask
 * swap, the ink and colour reveals, the pointer ring and the morphs. Plain React,
 * the Web Animations API and inline SVG: it moves the same outside Mocky.
 */
export function interactJsx(): string {
  return packJsx(`${InteractSource}\n\n${Interact3DSource}`, [...INTERACT_EXPORTS, ...INTERACT3D_EXPORTS])
}

/**
 * The packs drawn from motion.dev's examples (`capabilities/packs/`): tabs,
 * toasts, sheets, carousels, cursors, curtains… Each is plain React on the Web
 * Animations API with no `requires` and no `cn`, so the pack's own source is the
 * whole module. Read off the registry's list rather than named one by one: a
 * tenth pack added there is a tenth file here, with nobody to remember it.
 */
function motionExampleFiles(pack: (id: string, content: string, exports: readonly string[]) => UiFile[]): UiFile[] {
  return MOTION_EXAMPLE_PACKS.flatMap((cap) => {
    const sources = (cap.snippets ?? []).map((s) => s.source).join('\n\n')
    const exports = (cap.snippets ?? []).flatMap((s) => s.exports)
    return pack(cap.id, packJsx(sources, exports), exports)
  })
}

export interface UiFile {
  /** path relative to project root */
  path: string
  content: string
}

/**
 * The set of src/components/ui/* and src/lib/utils.* files. `cn` (utils) is
 * always included; the packs are always shipped so `@/components/ui/*` imports
 * always resolve regardless of which screens use them.
 *
 * ALWAYS, and the word is load-bearing: `rewrite.ts` builds its import map from
 * the registry, so a pack with no file here is an import of a module that does
 * not exist. `project.test.ts` derives the expected list from `CAPABILITIES`
 * instead of trusting this one.
 */
export function uiFiles(opts: { three?: boolean; tegaki?: boolean; icons?: Record<string, Record<string, string>>; places?: Record<string, unknown> } = {}): UiFile[] {
  const pack = (id: string, content: string, exports: readonly string[]): UiFile[] => [
    { path: `src/components/ui/${id}.jsx`, content },
    { path: `src/components/ui/${id}.d.ts`, content: packDts(exports) },
  ]
  return [
    { path: 'src/lib/utils.js', content: utilsJs() },
    { path: 'src/lib/utils.d.ts', content: utilsDts() },
    ...pack('icons', iconsJsx(), ICONS_EXPORTS),
    ...pack('charts', chartsJsx(), CHARTS_EXPORTS),
    ...pack('motion', motionJsx(), MOTION_EXPORTS),
    ...pack('animate', animateJsx(), ANIMATE_EXPORTS),
    ...pack('scene3d', scene3dJsx(opts.three === true), SCENE3D_EXPORTS),
    ...pack('scrollvideo', scrollVideoJsx(), SCROLLVIDEO_EXPORTS),
    ...pack('motionfilm', motionFilmJsx(), MOTIONFILM_EXPORTS),
    ...pack('ultra', ultraJsx(), ULTRA_EXPORTS),
    ...pack('document', documentJsx(), DOCUMENT_EXPORTS),
    ...pack('frames', framesJsx(), SHAPEFRAME_EXPORTS),
    ...pack('ornaments', ornamentsJsx(), ORNAMENT_EXPORTS),
    ...pack('handwriting', handwritingJsx(opts.tegaki === true), HANDWRITING_EXPORTS),
    ...pack('visuals', visualsJsx(opts.icons), VISUAL_EXPORTS),
    ...pack('place', placeJsx(opts.places), PLACE_EXPORTS),
    ...pack('figure', figureJsx(), FIGURE_EXPORTS),
    ...pack('flow', flowJsx(), FLOW_EXPORTS),
    ...pack('interact', interactJsx(), [...INTERACT_EXPORTS, ...INTERACT3D_EXPORTS]),
    ...motionExampleFiles(pack),
  ]
}
