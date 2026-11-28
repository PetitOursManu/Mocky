import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { buildGenerationMessages } from '../src/lib/generate'
import { capabilitiesUsedBy, resolveCapabilities } from '../src/lib/capabilities/select'
import { LIBRE_CAP, LIBRE_SECTION } from '../src/lib/libre'

/**
 * Invariant L1 (docs/adr/002-liberte-creative.md): an account off the
 * administrator's list, or a project with Libre switched off, sends the request
 * it sent before Libre existed, gets the frame it got, and is checked the way
 * it was checked.
 *
 * Libre reaches a screen through ONE door — `LIBRE_CAP` in its capabilities —
 * so the test pins that door: who may open it in the pipeline and the
 * composer, and that nothing downstream reacts to anything else. Then the pure
 * pieces by behaviour.
 */
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const pipeline = read('../src/lib/pipeline/newScreen.ts')
const composer = read('../src/components/ProjectView.tsx')
const preview = read('../src/components/Preview.tsx')
const capture = read('../src/lib/capture.ts')

const indexesOf = (src, needle) => {
  const out = []
  for (let i = src.indexOf(needle); i >= 0; i = src.indexOf(needle, i + 1)) out.push(i)
  return out
}

const ULTRA_NO_STYLE = 'Do not write your own @keyframes or <style> blocks'

describe('Libre off leaves everything as it was (L1)', () => {
  it('adds the capability in the pipeline only when the request asks for it', () => {
    const adds = indexesOf(pipeline, 'LIBRE_CAP]')
    expect(adds).toHaveLength(1)
    expect(pipeline.slice(adds[0] - 80, adds[0])).toContain('if (req.libre && !capIds.includes(LIBRE_CAP))')
  })

  it('asks for it from the composer only when Libre is on, and absent otherwise', () => {
    const asks = indexesOf(composer, 'libre: true')
    expect(asks.length).toBeGreaterThan(0)
    for (const at of asks) expect(composer.slice(at - 20, at)).toContain('...(libreOn ? {')
    expect(composer).toContain('const libreOn = libreActive({ libre: libreAccess }, project)')
  })

  it('touches the frame only for a screen that carries the capability', () => {
    expect(indexesOf(preview, 'libreRuntimeCall()')).toHaveLength(1)
    expect(preview).toContain("const libreStill = isLibre(caps.map((c) => c.id)) ? libreRuntimeCall() : ''")
    expect(indexesOf(capture, 'libreRuntimeCall()')).toHaveLength(1)
    expect(capture).toContain('${isLibre(caps.map((c) => c.id)) ? `')
  })

  it('builds the same prompt without the capability, Ultra sentence included', () => {
    const caps = resolveCapabilities(['icons', 'animate', 'ultra'])
    const { system } = buildGenerationMessages('Une page', undefined, undefined, caps)
    expect(system).not.toContain('LIBRE MODE')
    expect(system).toContain(ULTRA_NO_STYLE)
  })

  it('prints the Libre section last, and drops the sentence it overrides', () => {
    const caps = resolveCapabilities(['icons', 'animate', 'ultra', LIBRE_CAP])
    const { system } = buildGenerationMessages('Une page', undefined, undefined, caps)
    expect(system).toContain(LIBRE_SECTION)
    expect(system).not.toContain(ULTRA_NO_STYLE)
    // After the capability catalogue and its rules, before the type list.
    expect(system.indexOf('LIBRE MODE')).toBeGreaterThan(system.indexOf('CAPABILITIES'))
  })

  it('is never inferred from code: a stray <style> does not make a screen Libre', () => {
    const code = 'function App(){return <div><style>{`@keyframes a{}`}</style><Animated preset="fade-up">x</Animated></div>}'
    expect(capabilitiesUsedBy(code)).not.toContain(LIBRE_CAP)
  })
})
