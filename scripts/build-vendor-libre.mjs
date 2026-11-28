#!/usr/bin/env node
/**
 * Builds public/vendor/three-full.js and public/vendor/motion-full.js — the two
 * libraries a LIBRE screen may import by name (src/lib/libre.ts, ADR 002 D5).
 *
 * WHY NOT THE BUNDLES ALREADY HERE
 *
 * `three.js` and `motion.js` are deliberately partial: they hold what the
 * closed catalogues (`<Scene3D>`, `<Animated>`) draw with, because the model
 * never wrote three or Motion code. In Libre it does, and it writes from
 * memory: `CylinderGeometry`, `ShaderMaterial`, `useScroll`, `animate`. A
 * partial bundle turns every such name into `undefined` and the screen into a
 * repair. So a Libre screen gets the whole core of each — three's main entry
 * (no addons: no loaders, which the preview's `connect-src 'none'` would refuse
 * anyway, and no controls), and all of `motion/react`.
 *
 * Same globals as the partial ones (`THREE`, `Motion`): each is a SUPERSET of
 * its partial twin at the same exact version, so a Libre page that also has a
 * `<Scene3D>` or an `<Animated>` loads the full one INSTEAD (`supersedes` in the
 * registry) and the kit draws with it unchanged. One copy of three per page,
 * never two.
 *
 * React is the shell's global, never a second copy — the reason is in
 * build-vendor-motion.mjs: two React dispatchers in one frame and every hook
 * throws.
 *
 * Usage:  node scripts/build-vendor-libre.mjs   (or: npm run vendor:libre)
 * Then:   update the SHA-256 rows in public/vendor/VENDOR.md.
 */
import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const versionOf = (name) => pkg.dependencies?.[name] ?? pkg.devDependencies?.[name]

const useGlobalReact = {
  name: 'use-global-react',
  setup(b) {
    b.onResolve({ filter: /^(react|react-dom)$/ }, (args) => ({ path: args.path, namespace: 'global-react' }))
    b.onLoad({ filter: /.*/, namespace: 'global-react' }, (args) => ({
      contents: args.path === 'react' ? 'module.exports = window.React' : 'module.exports = window.ReactDOM',
      loader: 'js',
    }))
  },
}

const BUNDLES = [
  {
    file: 'three-full.js',
    pkg: 'three',
    entry: `export * from 'three'`,
    globalName: 'THREE',
    plugins: [],
  },
  {
    file: 'motion-full.js',
    pkg: 'motion',
    entry: `export * from 'motion/react'`,
    globalName: 'Motion',
    plugins: [useGlobalReact],
  },
]

for (const b of BUNDLES) {
  const out = path.join(root, 'public', 'vendor', b.file)
  await build({
    stdin: { contents: b.entry, resolveDir: root, loader: 'js' },
    bundle: true,
    format: 'iife',
    globalName: b.globalName,
    platform: 'browser',
    target: ['es2019'],
    minify: true,
    // Both are MIT: the notice stays at the top of the file that ships.
    legalComments: 'inline',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: b.plugins,
    outfile: out,
  })
  const bytes = fs.readFileSync(out)
  const sha = crypto.createHash('sha256').update(bytes).digest('hex')
  console.log(`public/vendor/${b.file}  ${(bytes.length / 1024).toFixed(1)} kB  ${b.pkg}@${versionOf(b.pkg)}`)
  console.log(`sha256 ${sha}`)
}
