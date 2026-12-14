import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

/**
 * The composer's run (`generate`, in ProjectView) is a memoized function, and
 * this repository has no lint rule for a hook's dependency list. A state the
 * run reads and the list does not name is a run that uses YESTERDAY's value:
 * on 2026-12-14 a drawing chosen with "Choisir" was asked for a second time at
 * "Générer", because the function still held the state from before the pick —
 * and the Schémas switch itself had been missing from the list all along,
 * hidden by the fact that typing a request re-makes the function at every key.
 *
 * So the file is READ: what the run's options are made of, and the choice made
 * ahead of it, must be in the list.
 */
const src = fs.readFileSync(path.join(import.meta.dirname, '../src/components/ProjectView.tsx'), 'utf8')

function generateDeps() {
  const start = src.indexOf('  const generate = useCallback(async () => {')
  expect(start, 'the run is still a memoized `generate`').toBeGreaterThan(0)
  const at = src.indexOf('\n  }, [', start)
  return src
    .slice(src.indexOf('[', at) + 1, src.indexOf('])', at))
    .split(',')
    .map((d) => d.trim())
    .filter(Boolean)
}

/** Every `const [x, setX] = useState` of the component. */
const states = [...src.matchAll(/const \[([A-Za-z0-9_]+), set[A-Za-z0-9_]+\] = useState/g)].map((m) => m[1])

describe('the composer’s run sees the composer as it is now', () => {
  const deps = generateDeps()

  it('names every switch its options are made of', () => {
    // `manualRun` is what turns the composer's switches into one run's options.
    const at = src.indexOf('const manualRun = ')
    expect(at).toBeGreaterThan(0)
    const body = src.slice(at, src.indexOf('\n  })', at))
    const read = states.filter((s) => new RegExp(`(?<![.\\w])${s}(?![\\w:])`).test(body))
    expect(read).toContain('diagramsOn')
    for (const s of read) expect(deps, `${s} is read by manualRun`).toContain(s)
  })

  it('names the drawing chosen ahead of it', () => {
    const start = src.indexOf('  const generate = useCallback(async () => {')
    const body = src.slice(start, src.indexOf('\n  }, [', start))
    expect(body).toContain('pickFits(preDrawing')
    expect(deps).toContain('preDrawing')
  })

  it('lists no name twice', () => {
    expect(new Set(deps).size).toBe(deps.length)
  })
})
