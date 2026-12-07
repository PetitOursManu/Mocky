import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { COMPATIBLE, licenceAccepted } from '../scripts/vendor-update.mjs'
import { LIBRE_LIBRARIES, LIBRE_MODULES, LIBRE_SECTION, bindLibreImports } from '../src/lib/libre'
import { CAPABILITY_MAP } from '../src/lib/capabilities/registry'

/**
 * Invariant L3 (ADR 002, D5): every library a Libre screen may import is local,
 * pinned and licence-checked — and the four places that name it (the manifest,
 * the registry, VENDOR.md, package.json) agree.
 */
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
const vendor = read('../public/vendor/VENDOR.md')
const pkg = JSON.parse(read('../package.json'))

describe('the Libre libraries are local, pinned and licensed (L3)', () => {
  for (const lib of LIBRE_LIBRARIES) {
    it(`${lib.package}: a pinned file under /vendor, a capability, an exact version`, () => {
      expect(existsSync(new URL(`../public/vendor/${lib.file}`, import.meta.url))).toBe(true)
      const row = vendor.split(/\r?\n/).find((l) => l.startsWith(`| \`${lib.file}\` |`))
      expect(row, `${lib.file} is not in VENDOR.md`).toMatch(/`[a-f0-9]{64}`/)
      const version = pkg.dependencies?.[lib.package] ?? pkg.devDependencies?.[lib.package]
      expect(version, `${lib.package} is not pinned exactly`).toMatch(/^\d+\.\d+\.\d+$/)
      expect(row).toContain(`| ${lib.package} | ${version} |`)
      const cap = CAPABILITY_MAP[lib.cap]
      expect(cap?.cdn?.url).toBe(`/vendor/${lib.file}`)
      expect(cap?.cdn?.global).toBe(lib.global)
      // Every Libre bundle is needed to render at all, the capture included.
      expect(cap?.drawsContent).toBe(true)
      for (const name of lib.modules) expect(LIBRE_MODULES[name]).toEqual({ global: lib.global, cap: lib.cap })
      // The model is told how to import it.
      expect(LIBRE_SECTION).toContain(lib.hint)
    })
  }

  it('binds a default-only library to its default export', () => {
    expect(bindLibreImports("import lottie from 'lottie-web'")).toBe(
      'var lottie = (__mockyModule("lottie-web") && __mockyModule("lottie-web").default) || __mockyModule("lottie-web");',
    )
  })

  it('accepts permissive licences only, and an OR when one side is', () => {
    for (const ok of ['MIT', 'ISC', 'BSD-3-Clause', 'Apache-2.0', 'Unlicense', '(MIT OR GPL-3.0)', 'MIT AND Zlib']) expect(licenceAccepted(ok), ok).toBe(true)
    for (const no of [null, '', 'GPL-3.0', 'AGPL-3.0', 'SSPL-1.0', 'BUSL-1.1', 'SEE LICENSE IN LICENSE.md', 'MIT AND GPL-2.0-only', 'MPL-2.0']) {
      expect(licenceAccepted(no), String(no)).toBe(false)
    }
    expect(COMPATIBLE.has('MIT')).toBe(true)
  })

  it('never lets the weekly job move a library the kit shares', () => {
    const kit = LIBRE_LIBRARIES.filter((l) => l.withKit).map((l) => l.package)
    expect(kit.sort()).toEqual(['motion', 'three'])
    const workflow = read('../.github/workflows/vendor-update.yml')
    expect(workflow).toContain('npm run vendor:update -- --bump')
    // Opens a pull request, never merges one.
    expect(workflow).toContain('gh pr create')
    expect(workflow).not.toMatch(/gh pr merge|--auto|auto-merge/)
  })
})
