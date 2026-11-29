#!/usr/bin/env node
/**
 * Builds `schemas-mocky.html`, the gallery of every `<Visual>` family, from the
 * REAL snippet — `npm run gallery:visuals`.
 *
 * The first gallery was a copy of the snippet pasted by hand: it stopped
 * matching the code the day after, and it had no `<meta charset>`, so served
 * by Vite every accent came out broken. It is now generated, which is what
 * lets a before/after comparison mean something (`plans/visuels.md`, lot 0).
 *
 * The page, the gallery's own script and the "Plein Son" samples live in
 * `scripts/visual-gallery/`; the snippet sources are bundled out of `src/` with
 * esbuild (already in the tree through Vite), because a `.ts` file cannot be
 * imported by Node at the 22.12 floor.
 *
 * The output is a local tool, not shipped: it is git-ignored, and React comes
 * from a CDN like it did in the hand-made version — nothing here reaches a
 * preview frame.
 *
 *   node scripts/visual-gallery.mjs [--out schemas-mocky.html]
 */
import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import { ICON_STYLE_WEIGHTS, readIcon, styleScript } from './vendor-icons.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const here = join(root, 'scripts', 'visual-gallery')
const outArg = process.argv.indexOf('--out')
const out = resolve(root, outArg > 0 ? process.argv[outArg + 1] : 'schemas-mocky.html')

// One bundle that exports the strings the frame receives, so this script and a
// preview read the same source.
const entry = `
export { VisualSource } from './src/lib/capabilities/snippets/Visual'
export { ChartsSource } from './src/lib/capabilities/snippets/Charts'
export { IconsSource } from './src/lib/capabilities/snippets/Icons'
export { iconKeysIn } from './src/lib/visuals/icons'
`
const bundled = await build({
  stdin: { contents: entry, resolveDir: root, loader: 'ts', sourcefile: 'gallery-entry.ts' },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
  loader: { '.json': 'json' },
  logLevel: 'error',
})
const tmp = join(tmpdir(), `mocky-gallery-${process.pid}.mjs`)
await writeFile(tmp, bundled.outputFiles[0].text)
const { VisualSource, ChartsSource, IconsSource, iconKeysIn } = await import(pathToFileURL(tmp).href)

const [page, app, samplesText, starsText, decorText] = await Promise.all([
  readFile(join(here, 'page.html'), 'utf8'),
  readFile(join(here, 'app.js'), 'utf8'),
  readFile(join(here, 'samples.json'), 'utf8'),
  readFile(join(here, 'stars.json'), 'utf8'),
  readFile(join(here, 'decor.json'), 'utf8'),
])
const samples = JSON.parse(samplesText)

// The icons the samples name, in every style — the gallery switches style
// live. Inlined, so the page works opened from the disk with no /icons/.
const names = new Set(iconKeysIn(JSON.stringify(samples)))
names.add('users') // a pictogram with no icon draws people
const iconScripts = []
for (const [style, weight] of Object.entries(ICON_STYLE_WEIGHTS)) {
  const icons = {}
  for (const n of names) {
    const inner = await readIcon(n, weight)
    if (inner) icons[n] = inner
  }
  iconScripts.push(styleScript(style, icons))
}
const script = [
  IconsSource,
  ...iconScripts,
  VisualSource,
  // The Charts pack (BarChart, LineChart…) beside the visuals: the gallery is
  // "every chart Mocky can draw", and a screen may use either.
  ChartsSource,
  `var SAMPLES = ${JSON.stringify(samples)};`,
  `var STARS = ${JSON.stringify(JSON.parse(starsText))};`,
  `var DECORS = ${JSON.stringify(JSON.parse(decorText))};`,
  app,
].join('\n\n')

const marker = '/*@@SCRIPT@@*/'
if (!page.includes(marker)) throw new Error(`page.html has lost its ${marker} marker`)
// A function replacement: the sources contain `$&` and friends.
await writeFile(out, page.replace(marker, () => script.replace(/<\/script/gi, '<\\/script')))
console.log(`gallery → ${out}`)
