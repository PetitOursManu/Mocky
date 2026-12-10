import { describe, it, expect } from 'vitest'
import { selectCapabilities, resolveCapabilities, capabilitiesUsedBy } from './select'
import { topLevelNames } from './declared'

describe('selectCapabilities', () => {
  it('returns only baseline (icons) for a prompt with no matching keywords', () => {
    expect(selectCapabilities('A simple login screen')).toEqual(['icons'])
  })

  it('selects motion when prompt mentions animation', () => {
    const result = selectCapabilities('A page with smooth animation and transitions')
    expect(result).toContain('animate')
  })

  it('selects charts when prompt mentions chart', () => {
    const result = selectCapabilities('An analytics dashboard with a bar chart')
    expect(result).toContain('charts')
  })

  it('does not add a CDN script for an icons prompt (icons come from the baseline pack)', () => {
    // Icons are served by the baseline inline-SVG `icons` pack, so an icons
    // prompt must not pull in any extra (e.g. CDN) capability.
    expect(selectCapabilities('A settings page with icons')).toEqual(['icons'])
  })

  it('selects daisyui when prompt mentions daisy', () => {
    const result = selectCapabilities('A page using daisyui components')
    expect(result).toContain('daisyui')
  })

  it('selects motion when prompt mentions marquee', () => {
    const result = selectCapabilities('A landing page with a marquee')
    expect(result).toContain('animate')
  })

  it('does not select magicui (removed, merged into motion)', () => {
    const result = selectCapabilities('A page with a marquee component')
    expect(result).not.toContain('magicui')
  })

  it('selects multiple capabilities from a rich prompt', () => {
    const result = selectCapabilities('An animated dashboard with charts and icons')
    expect(result).toContain('animate')
    expect(result).toContain('charts')
    expect(result).toContain('icons')
  })

  it('reads keywords from design markdown', () => {
    const result = selectCapabilities('A simple page', '# Design System\n- Uses animation and motion effects')
    expect(result).toContain('animate')
  })

  it('is case-insensitive', () => {
    expect(selectCapabilities('A CHART with ANIMATION')).toContain('charts')
    expect(selectCapabilities('A CHART with ANIMATION')).toContain('animate')
  })
})

describe('resolveCapabilities', () => {
  it('returns empty array for empty input', () => {
    expect(resolveCapabilities([])).toEqual([])
  })

  it('returns capabilities in order', () => {
    const caps = resolveCapabilities(['charts', 'motion'])
    expect(caps).toHaveLength(2)
    expect(caps.map((c) => c.id)).toContain('charts')
    expect(caps.map((c) => c.id)).toContain('motion')
  })

  it('still resolves the retired motion pack, so old screens keep rendering', () => {
    // `Screen.caps` is persisted. A screen generated before <Animated> existed
    // asks for 'motion' at load time; if that stopped resolving, its FadeIn and
    // BentoGrid would be undefined and the screen would throw on render.
    const caps = resolveCapabilities(['motion'])
    expect(caps.map((c) => c.id)).toEqual(['motion'])
    expect(caps[0].snippets?.length).toBeGreaterThan(0)
  })

  it('never offers the retired pack to a new generation', () => {
    for (const prompt of ['an animated landing page', 'a hero with a marquee', 'bento grid with meteors']) {
      expect(selectCapabilities(prompt), prompt).not.toContain('motion')
    }
  })

  it('pulls Motion in whenever the animation vocabulary is selected', () => {
    // <Animated> without the library is a plain <div>; the dependency is what
    // makes the presets mean anything.
    const ids = selectCapabilities('an animated landing page')
    expect(ids).toContain('animate')
    expect(ids).toContain('motion-lib')
  })
})
/*
 * A screen's OWN component named like a pack's: `const AnimatedTabs = …` then
 * `<AnimatedTabs>` loaded ui-layout, whose `var AnimatedTabs` met the screen's
 * `const` in one scope — a fatal redeclaration and a blank frame.
 */
describe('capabilitiesUsedBy — names the screen declares', () => {
  const ownTabs = [
    'const AnimatedTabs = ({ tabs }) => <div>{tabs.length}</div>',
    'export default function Screen() { return <AnimatedTabs tabs={[]} /> }',
  ].join('\n')

  it('does not load a pack for a name the screen declares itself', () => {
    expect(capabilitiesUsedBy(ownTabs)).not.toContain('ui-layout')
  })

  it('reads every top-level declaration form', () => {
    for (const decl of [
      'function AnimatedTabs() { return null }',
      'export function AnimatedTabs() { return null }',
      'async function AnimatedTabs() { return null }',
      'let AnimatedTabs = () => null',
      'var AnimatedTabs = () => null',
      'class AnimatedTabs extends React.Component { render() { return null } }',
    ]) {
      const code = `${decl}\nfunction Screen() { return <AnimatedTabs /> }`
      expect(capabilitiesUsedBy(code), decl).not.toContain('ui-layout')
    }
  })

  it('still loads the pack when the screen uses ANOTHER of its names', () => {
    const code = ownTabs.replace('<AnimatedTabs tabs={[]} />', '<><AnimatedTabs tabs={[]} /><AnimatedExpand /></>')
    expect(capabilitiesUsedBy(code)).toContain('ui-layout')
  })

  it('still loads the pack for a name used without being declared', () => {
    expect(capabilitiesUsedBy('function Screen() { return <AnimatedTabs tabs={[]} /> }')).toContain('ui-layout')
  })

  it('an indented (local) declaration is not the screen taking the name', () => {
    // Shadowing inside a function collides with nothing; reading it as
    // top-level would only drop a pack the rest of the screen may use.
    const code = 'function Screen() {\n  const AnimatedTabs = () => null\n  return <AnimatedTabs />\n}'
    expect(capabilitiesUsedBy(code)).toContain('ui-layout')
  })
})

describe('topLevelNames', () => {
  it('reads column-zero declarations and nothing indented', () => {
    const code = [
      'const A = 1',
      'export default function B() {',
      '  const C = 2',
      '  function D() {}',
      '}',
      'class E {}',
      'function* F() {}',
      '// const G = 3',
      "const s = 'var H = 4'",
    ].join('\n')
    expect(topLevelNames(code).sort()).toEqual(['A', 'B', 'E', 'F', 's'])
  })

  it('reads every declarator of one statement, and no comma inside a value', () => {
    // The packs keep their state this way: `var mockyUlLocks = 0, mockyUlLockWas = null`.
    expect(topLevelNames("var a = 0, b = ''")).toEqual(['a', 'b'])
    expect(topLevelNames("var s = 'x, y = 1', t = f(1, 2), u = { v: 1, w: 2 }")).toEqual(['s', 't', 'u'])
    expect(topLevelNames('var re = /\\(([^)]+)/, after = 1')).toEqual(['re', 'after'])
    expect(topLevelNames('var a = 1,\n  b = 2\nfunction c() { var d, e }')).toEqual(['a', 'b', 'c'])
    expect(topLevelNames('const css = `a, b { x: 1 }`, next = 2')).toEqual(['css', 'next'])
  })

  it('handles CRLF sources', () => {
    expect(topLevelNames('const A = 1\r\nfunction B() {}\r\n')).toEqual(['A', 'B'])
    expect(topLevelNames('var a, b\r\nfunction c() {}\r\n')).toEqual(['a', 'b', 'c'])
  })
})
