import { describe, it, expect } from 'vitest'
import * as Babel from '@babel/standalone'
import type { Capability } from './types'
import { CAPABILITIES, CAPABILITY_MAP } from './registry'
import { resolveCapabilities } from './select'
import { buildPrelude, injectedNames } from './prelude'

/**
 * For every snippet-pack in the registry, assert:
 * 1. exports.length === components.length (metadata matches exports)
 * 2. every name in exports appears in the pack SOURCE string
 * 3. buildPrelude([pack]) contains every name in exports
 * This makes the desync impossible to reintroduce.
 */
describe('snippet-pack atomicity', () => {
  const snippetPacks = CAPABILITIES.filter((c) => c.kind === 'snippet-pack')

  it('there are at least 2 snippet-packs (charts + motion)', () => {
    expect(snippetPacks.length).toBeGreaterThanOrEqual(2)
  })

  for (const pack of snippetPacks) {
    describe(pack.id, () => {
      const resolved = resolveCapabilities([pack.id])
      const myPack = resolved.find((c) => c.id === pack.id)

      it('has snippets and components defined', () => {
        expect(myPack).toBeDefined()
        expect(myPack!.snippets).toBeDefined()
        expect(myPack!.snippets!.length).toBeGreaterThan(0)
        expect(myPack!.components).toBeDefined()
      })

      it('every name in exports is defined in the source as function or var', () => {
        for (const snippet of myPack!.snippets!) {
          for (const name of snippet.exports) {
            expect(
              snippet.source,
              `"${name}" is in exports but not defined in source`,
            ).toMatch(new RegExp(`(function|var)\\s+${name.replace('.', '\\.')}\\b`))
          }
        }
      })

      it('every component name is in some snippet exports', () => {
        const allExports = new Set(myPack!.snippets!.flatMap((s) => s.exports))
        for (const comp of myPack!.components!) {
          expect(
            allExports.has(comp.name),
            `component "${comp.name}" has metadata but no snippet exports it`,
          ).toBe(true)
        }
      })

      it('every export name has component metadata', () => {
        const compNames = new Set(myPack!.components!.map((c) => c.name))
        for (const snippet of myPack!.snippets!) {
          for (const name of snippet.exports) {
            expect(
              compNames.has(name),
              `"${name}" is exported but has no component metadata`,
            ).toBe(true)
          }
        }
      })

      it('buildPrelude contains every exported name', () => {
        const prelude = buildPrelude(resolved)
        const injected = injectedNames(resolved)
        for (const snippet of myPack!.snippets!) {
          for (const name of snippet.exports) {
            expect(
              prelude.includes(name),
              `"${name}" not found in buildPrelude output`,
            ).toBe(true)
            expect(
              injected.has(name),
              `"${name}" not in injectedNames set`,
            ).toBe(true)
          }
        }
      })
    })
  }
})

describe('baseline (icons)', () => {
  it('buildPrelude with baseline caps contains var Icon =', () => {
    const iconsCap = resolveCapabilities(['icons'])
    const prelude = buildPrelude(iconsCap)
    expect(prelude).toContain('var Icon =')
    expect(prelude).toContain('Icon.Home')
    expect(prelude).toContain('Icon.Search')
    expect(prelude).toContain('Icon.ChevronLeft')
    expect(prelude).toContain('Icon.MoreHorizontal')
  })

  it('icons is a baseline capability (always selected)', () => {
    expect(CAPABILITY_MAP['icons']?.baseline).toBe(true)
  })
})

describe('no export collisions across snippet-packs', () => {
  const REACT_GLOBALS = [
    'useState', 'useEffect', 'useRef', 'useMemo', 'useCallback', 'useReducer',
    'useContext', 'useLayoutEffect', 'useImperativeHandle', 'useId',
    'useTransition', 'createContext', 'memo', 'forwardRef', 'Fragment',
    'React', 'ReactDOM', 'Babel', 'cn',
  ]

  it('no two snippet-packs export the same name', () => {
    const seen = new Map<string, string>() // name -> pack id
    for (const cap of CAPABILITIES) {
      if (cap.kind !== 'snippet-pack' || !cap.snippets) continue
      for (const snippet of cap.snippets) {
        for (const name of snippet.exports) {
          expect(
            seen.has(name),
            `"${name}" is exported by both "${seen.get(name)}" and "${cap.id}"`
          ).toBe(false)
          seen.set(name, cap.id)
        }
      }
    }
  })

  it('no pack export collides with a React hook global or reserved name', () => {
    for (const cap of CAPABILITIES) {
      if (cap.kind !== 'snippet-pack' || !cap.snippets) continue
      for (const snippet of cap.snippets) {
        for (const name of snippet.exports) {
          expect(
            REACT_GLOBALS.includes(name),
            `"${name}" (from "${cap.id}") collides with a React global or reserved name`
          ).toBe(false)
        }
      }
    }
  })
})
/*
 * A pack name the SCREEN declares for itself (`const AnimatedTabs = …`). The
 * prelude and the screen share one scope — one program in Preview, two scripts
 * on one global in the capture shell — so the pack's `var` and the screen's
 * `const` were a fatal redeclaration, even when the screen genuinely needed the
 * pack for another of its names. The screen's declaration wins; the rest of the
 * pack, and what other packs read off it, stays reachable.
 */
describe('buildPrelude — a name the screen declares', () => {
  const packA: Capability = {
    id: 'fake-a',
    kind: 'snippet-pack',
    triggers: { keywords: [], intents: [] },
    snippets: [{
      source: "var Tabs = function () { return 'pack-tabs' };\nfunction Expand() { return 'expand:' + Tabs() }\nvar helperA = { n: 1 };",
      exports: ['Tabs', 'Expand'],
    }],
  } as Capability
  const packB: Capability = {
    id: 'fake-b',
    kind: 'snippet-pack',
    triggers: { keywords: [], intents: [] },
    // Reads packA's UNEXPORTED helper, as `visuals` reads `document`'s
    // MockyDocContext: scoping packA must not hide it.
    snippets: [{ source: 'var ReadsA = function () { return helperA.n };', exports: ['ReadsA'] }],
  } as Capability
  const screen = "const Tabs = () => 'screen-tabs'\nfunction Screen() { return Tabs() + '|' + Expand() + '|' + ReadsA() }"
  const compile = (src: string) => Babel.transform(src, { presets: [['react', { runtime: 'classic' }]] }).code as string

  it('was a fatal redeclaration without the screen code', () => {
    expect(() => compile(buildPrelude([packA, packB]) + '\n' + screen)).toThrow(/already been declared/)
  })

  it('compiles and runs in one program (Preview), the screen\'s name winning', () => {
    const out = compile(buildPrelude([packA, packB], screen) + '\n' + screen)
    expect(new Function(`${out}\nreturn Screen()`)()).toBe('screen-tabs|expand:pack-tabs|1')
  })

  // The capture shell's two scripts on one global: tests/prelude-names.test.js
  // (node:vm, which this tsconfig has no types for).

  it('leaves every prelude without a collision byte-identical', () => {
    const caps = resolveCapabilities(['icons', 'ui-layout', 'animate'])
    const plain = 'function Screen() { return <AnimatedTabs tabs={[]} /> }'
    expect(buildPrelude(caps, plain)).toBe(buildPrelude(caps))
    expect(buildPrelude([packA, packB], 'function Screen() {}')).toBe(buildPrelude([packA, packB]))
  })

  it('a real pack: a screen owning one ui-layout name and using another compiles', () => {
    const caps = resolveCapabilities(['icons', 'ui-layout'])
    const code = [
      'const AnimatedTabs = ({ tabs }) => <div>{tabs.length}</div>',
      'function Screen() { return <div><AnimatedTabs tabs={[]} /><AnimatedExpand title="x">y</AnimatedExpand></div> }',
    ].join('\n')
    expect(() => compile(buildPrelude(caps) + '\n' + code)).toThrow(/already been declared/)
    const out = compile(buildPrelude(caps, code) + '\n' + code)
    expect(out).toContain('__mockyPack_ui_layout')
  })
})
