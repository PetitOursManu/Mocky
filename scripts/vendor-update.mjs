#!/usr/bin/env node
/**
 * The libraries a LIBRE screen may import by name, built into public/vendor/
 * and pinned (ADR 002, D5; invariant L3).
 *
 *   npm run vendor:update            rebuild every bundle from the installed versions
 *   npm run vendor:update -- --bump  first move the Libre-only libraries to their
 *                                    latest version, exactly pinned (the weekly job)
 *
 * WHAT IT GUARANTEES
 *
 * - LOCAL: every library is a file under /vendor, served by Mocky; nothing is
 *   fetched from a CDN at render time (I3, unchanged).
 * - PINNED: each file's SHA-256 is written into public/vendor/VENDOR.md, whose
 *   `npm run check:vendor` fails on any mismatch. The version written beside it
 *   is the one installed, and package.json pins it exactly.
 * - LICENSED: every package esbuild actually put INTO a bundle is read from
 *   its own package.json, and a licence outside `COMPATIBLE` stops the script
 *   before anything is written. Mocky is AGPL-3.0-or-later (docs/license.md);
 *   this list is what may be linked into it without asking anybody. A package
 *   that is not on it — GSAP's "Standard License" is the one that was named —
 *   is refused here, by the script, not by a reviewer remembering to look.
 *
 * WHAT `--bump` LEAVES ALONE
 *
 * three and Motion (`withKit`) are also the libraries the kit draws with, in
 * partial bundles of the SAME version (`three.js`, `motion.js`, built by their
 * own scripts and checked by eye: Motion shipped an upgrade that silently
 * stopped animating). Bumping the full twin alone would split one library into
 * two versions on one page, so those two move by hand, both bundles at once.
 *
 * The manifest is src/lib/libreLibraries.json: the same file the browser reads
 * to know what a Libre screen may import, so the two cannot drift.
 */
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const LIBRARIES = JSON.parse(fs.readFileSync(path.join(root, 'src', 'lib', 'libreLibraries.json'), 'utf8'))
const VENDOR_DIR = path.join(root, 'public', 'vendor')
const MANIFEST = path.join(VENDOR_DIR, 'VENDOR.md')

/**
 * Permissive licences, as SPDX ids (docs/license.md). All are compatible with
 * the GPL v3; copyleft ones are left off ON PURPOSE even where they would be
 * compatible, because a bundle here may end up in a person's exported project,
 * which NOTICE promises them is theirs to license as they like.
 */
export const COMPATIBLE = new Set([
  'MIT',
  'ISC',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Apache-2.0',
  'Unlicense',
  '0BSD',
  'CC0-1.0',
  'Zlib',
  'BlueOak-1.0.0',
])

/** Every SPDX id an expression names; "(MIT OR GPL-3.0)" is fine when ONE option is. */
export function licenceAccepted(expr) {
  if (!expr || typeof expr !== 'string') return false
  const clean = expr.replace(/[()]/g, ' ').trim()
  if (/\sOR\s/i.test(clean)) return clean.split(/\s+OR\s+/i).some((id) => licenceAccepted(id))
  if (/\sAND\s/i.test(clean)) return clean.split(/\s+AND\s+/i).every((id) => licenceAccepted(id))
  return COMPATIBLE.has(clean)
}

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

/** The package that owns a bundled file, read from the nearest node_modules segment. */
function packageOf(input) {
  const parts = input.split(/[\\/]/)
  const at = parts.lastIndexOf('node_modules')
  if (at < 0) return null
  const name = parts[at + 1]?.startsWith('@') ? `${parts[at + 1]}/${parts[at + 2]}` : parts[at + 1]
  return name ? { name, dir: path.join(root, ...parts.slice(0, at + 1), ...name.split('/')) } : null
}

function installedVersion(name) {
  return JSON.parse(fs.readFileSync(path.join(root, 'node_modules', ...name.split('/'), 'package.json'), 'utf8')).version
}

function bump() {
  const names = LIBRARIES.filter((l) => !l.withKit).map((l) => `${l.package}@latest`)
  console.log(`vendor:update — bumping ${names.join(', ')}`)
  execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install', '--save-dev', '--save-exact', ...names], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
}

/** Replace a file's row in VENDOR.md, or add it at the end of the table. */
function writeRow(md, file, pkg, version, sha) {
  const row = `| \`${file}\` | ${pkg} | ${version} | \`${sha}\` | built |`
  const lines = md.split(/\r?\n/)
  const at = lines.findIndex((l) => l.startsWith(`| \`${file}\` |`))
  if (at >= 0) lines[at] = row
  else {
    let last = -1
    lines.forEach((l, i) => {
      if (/^\|\s*`[^`]+`\s*\|/.test(l)) last = i
    })
    if (last < 0) throw new Error('vendor:update — no table found in VENDOR.md')
    lines.splice(last + 1, 0, row)
  }
  return lines.join('\n')
}

async function main() {
  if (process.argv.includes('--bump')) bump()
  const built = []
  for (const lib of LIBRARIES) {
    const out = path.join(VENDOR_DIR, lib.file)
    const tmp = out + '.tmp'
    const result = await build({
      stdin: { contents: lib.entry, resolveDir: root, loader: 'js' },
      bundle: true,
      format: 'iife',
      globalName: lib.global,
      platform: 'browser',
      target: ['es2019'],
      minify: true,
      legalComments: 'inline',
      define: { 'process.env.NODE_ENV': '"production"' },
      plugins: lib.react ? [useGlobalReact] : [],
      metafile: true,
      outfile: tmp,
      logLevel: 'warning',
    })
    // The licence of everything that went IN, before anything is kept.
    const seen = new Map()
    for (const input of Object.keys(result.metafile.inputs)) {
      const p = packageOf(input)
      if (!p || seen.has(p.name)) continue
      const meta = JSON.parse(fs.readFileSync(path.join(p.dir, 'package.json'), 'utf8'))
      seen.set(p.name, meta.license ?? meta.licenses?.map?.((l) => l.type).join(' OR ') ?? null)
    }
    const refused = [...seen].filter(([, licence]) => !licenceAccepted(licence))
    if (refused.length) {
      fs.rmSync(tmp, { force: true })
      for (const [name, licence] of refused) console.error(`REFUSED  ${name} (${licence ?? 'no licence'}) inside ${lib.file}`)
      console.error('\nvendor:update — a licence is not GPLv3-compatible; nothing was written. See docs/license.md.')
      process.exit(1)
    }
    built.push({ lib, out, tmp, packages: seen })
  }
  let md = fs.readFileSync(MANIFEST, 'utf8')
  const crlf = md.includes('\r\n')
  for (const { lib, out, tmp, packages } of built) {
    fs.renameSync(tmp, out)
    const bytes = fs.readFileSync(out)
    const sha = crypto.createHash('sha256').update(bytes).digest('hex')
    const version = installedVersion(lib.package)
    md = writeRow(md, lib.file, lib.package, version, sha)
    console.log(`${lib.file.padEnd(16)} ${(bytes.length / 1024).toFixed(1).padStart(7)} kB  ${lib.package}@${version}  ${[...packages.values()].filter((v, i, a) => a.indexOf(v) === i).join(', ')}`)
  }
  fs.writeFileSync(MANIFEST, crlf ? md.replace(/\n/g, '\r\n') : md)
  console.log('\nvendor:update — VENDOR.md rewritten; run npm run check:vendor.')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
