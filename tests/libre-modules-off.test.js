import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { renderCapabilities, resolveCapabilities } from '../src/lib/capabilities/select'
import { finishGeneratedCode, toPreviewModule } from '../src/lib/generate'
import { LIBRE_CAP } from '../src/lib/libre'

/**
 * L1 for phase 2: three and Motion by name, and the bundles that serve them,
 * exist only on a Libre screen. Every other screen loads, binds and strips
 * exactly what it did.
 */
const code = "import * as THREE from 'three'\nfunction App(){ return <div /> }\nexport default App"

describe('libraries by name stay Libre-only (L1)', () => {
  it('loads no bundle and binds no import for a screen that is not Libre', () => {
    const caps = resolveCapabilities(['icons', 'scene3d'])
    expect(renderCapabilities(caps, code)).toBe(caps)
    expect(toPreviewModule(code)).not.toContain('__mockyModule')
    expect(toPreviewModule(code)).not.toContain('import')
  })

  it('loads the full bundle in place of its partial twin on a Libre screen', () => {
    const ids = renderCapabilities(resolveCapabilities(['scene3d', LIBRE_CAP]), code).map((c) => c.id)
    expect(ids).toContain('three-full')
    expect(ids).not.toContain('three-lib')
    expect(toPreviewModule(code, { libre: true })).toContain('var THREE = __mockyModule("three");')
  })

  it('keeps the allowed imports in a Libre answer, and only there', async () => {
    const answer = [
      '<<<MOCKY>>>',
      "import * as THREE from 'three'",
      "import { Canvas } from '@react-three/fiber'",
      'function App(){ return <motion.div /> }',
      'export default App',
      '<<<END>>>',
    ].join('\n')
    const plain = await finishGeneratedCode(answer, resolveCapabilities(['icons']))
    expect(plain.code).not.toContain("from 'three'")
    const libre = await finishGeneratedCode(answer, resolveCapabilities(['icons', LIBRE_CAP]))
    expect(libre.code).toContain("from 'three'")
    // No bundle provides it: removed as on any screen.
    expect(libre.code).not.toContain('@react-three/fiber')
  })

  it('binds and loads only through the Libre flag in the preview and the capture', () => {
    const preview = readFileSync(new URL('../src/components/Preview.tsx', import.meta.url), 'utf8')
    const capture = readFileSync(new URL('../src/lib/capture.ts', import.meta.url), 'utf8')
    for (const src of [preview, capture]) {
      for (const m of src.matchAll(/toPreviewModule\(code(?:, ([^)]*))?\)/g)) expect(m[1]).toBe('libre ? { libre } : undefined')
      for (const m of src.matchAll(/renderCapabilities\(/g)) expect(src.slice(m.index - 40, m.index)).toMatch(/libre/)
    }
  })
})
