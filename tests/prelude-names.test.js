import { describe, it, expect } from 'vitest'
import { parse } from '@babel/parser'
import { CAPABILITIES } from '../src/lib/capabilities/registry'
import { topLevelNames } from '../src/lib/capabilities/declared'
import { buildPrelude } from '../src/lib/capabilities/prelude'
import * as vm from 'node:vm'

/**
 * Every snippet pack's top-level names, read by a real parser.
 *
 * The packs of a screen are printed one after the other into ONE scope (the
 * prelude), so two packs declaring the same top-level name is never caught by
 * anything at run time: a duplicate `var` (or `function`) does not throw, the
 * pack printed last silently replaces the other's helper, and the first pack
 * then calls a function with another signature — on the screens that happen to
 * load both, and only there. The existing check in prelude.test.ts compares the
 * hand-written `exports` lists; this one compares what the sources DECLARE,
 * internal helpers included, which is where two authors writing in parallel
 * both reach for `clamp` or `spring`.
 *
 * It also holds `topLevelNames` (src/lib/capabilities/declared.ts) to the
 * parser on every pack: `buildPrelude` scopes a pack whose name a screen takes
 * and hands back the names that function reads, so a pack it cannot read
 * exactly would lose a helper another pack needs.
 */

/**
 * Names two packs may both declare, on purpose. Each entry says why — e.g. two
 * packs that can never be in one prelude. Empty: nothing in the registry needs
 * it today.
 * @type {Record<string, string>}
 */
const SHARED_ON_PURPOSE = {}

const packs = CAPABILITIES.filter((c) => c.kind === 'snippet-pack' && c.snippets?.length)

/** Top-level names of one source, by @babel/parser, in declaration order. */
function declaredBy(source) {
  const ast = parse(source, { sourceType: 'script', plugins: ['jsx'] })
  const names = []
  for (const node of ast.program.body) {
    if (node.type === 'VariableDeclaration') {
      for (const d of node.declarations) names.push(d.id.type === 'Identifier' ? d.id.name : `<${d.id.type}>`)
    } else if ((node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') && node.id) {
      names.push(node.id.name)
    }
  }
  return names
}

const read = packs.map((cap) => ({
  id: cap.id,
  snippets: cap.snippets.map((s) => ({ source: s.source, names: declaredBy(s.source) })),
}))

describe('snippet packs: top-level names', () => {
  it('there is something to check', () => {
    expect(read.length).toBeGreaterThan(10)
  })

  it('no two packs declare the same top-level name', () => {
    const owner = new Map()
    const clashes = []
    for (const pack of read) {
      for (const name of new Set(pack.snippets.flatMap((s) => s.names))) {
        const first = owner.get(name)
        if (first && first !== pack.id && !SHARED_ON_PURPOSE[name]) clashes.push(`${name}: ${first} and ${pack.id}`)
        if (!first) owner.set(name, pack.id)
      }
    }
    expect(clashes, 'declared by two packs — one silently replaces the other').toEqual([])
  })

  it('no pack declares a name twice, across its own snippets either', () => {
    // A pack extended by a second source (animate = Animate.ts + AnimateFx.ts)
    // is one prelude block: a helper redeclared there overrides the first the same way.
    const twice = []
    for (const pack of read) {
      const seen = new Set()
      for (const name of pack.snippets.flatMap((s) => s.names)) {
        if (seen.has(name)) twice.push(`${pack.id}: ${name}`)
        seen.add(name)
      }
    }
    expect(twice).toEqual([])
  })

  for (const pack of read) {
    it(`${pack.id}: topLevelNames reads exactly what the parser reads`, () => {
      for (const s of pack.snippets) {
        expect(s.names.filter((n) => n.startsWith('<')), 'a destructuring declaration at the top level').toEqual([])
        expect([...topLevelNames(s.source)].sort()).toEqual([...new Set(s.names)].sort())
      }
    })
  }
})

/*
 * The capture shell runs the prelude and the screen as TWO scripts on one
 * global (lib/capture.ts), where a pack's `var` and the screen's `const` clash
 * just as they do in Preview's single program. prelude.test.ts covers Preview;
 * this is the other half, in node:vm because a script's global lexical scope is
 * what is being tested.
 */
describe('the capture shell: a pack name the screen declares', () => {
  const pack = (id, source, exports) => ({ id, kind: 'snippet-pack', triggers: { keywords: [], intents: [] }, snippets: [{ source, exports }] })
  const packA = pack('fake-a', "var Tabs = function () { return 'pack-tabs' };\nfunction Expand() { return 'expand:' + Tabs() }\nvar helperA = { n: 1 };", ['Tabs', 'Expand'])
  const packB = pack('fake-b', 'var ReadsA = function () { return helperA.n };', ['ReadsA'])
  const screen = "const Tabs = () => 'screen-tabs'\nfunction Screen() { return Tabs() + '|' + Expand() + '|' + ReadsA() }"

  it('was a redeclaration without the screen code', () => {
    const ctx = vm.createContext({})
    vm.runInContext(buildPrelude([packA, packB]), ctx)
    expect(() => vm.runInContext(screen, ctx)).toThrow(/already been declared/)
  })

  it('runs with it, the screen\'s name winning and the pack\'s other names kept', () => {
    const ctx = vm.createContext({})
    vm.runInContext(buildPrelude([packA, packB], screen), ctx)
    vm.runInContext(screen, ctx)
    expect(vm.runInContext('Screen()', ctx)).toBe('screen-tabs|expand:pack-tabs|1')
  })
})
