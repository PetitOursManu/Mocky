import { describe, expect, it } from 'vitest'
import { DRAWING_IDS, DRAWING_SUPPORT, DRAWING_USES, drawingsFor as serverDrawingsFor } from '../server/decision/diagrams.js'
import { WEB_SCREEN_TYPES, SCREEN_TYPES, supportOfType } from '../server/mcp/screen-types.js'
import { DRAWING_KINDS, drawingsFor } from '../src/lib/visuals/drawings'
import { SUBJECT_USAGE } from '../src/lib/visuals/usage'
import { SCREEN_THEMES } from '../src/lib/screenThemes'

/**
 * The worked drawings, and where a type of screen goes, are written twice:
 * once for the browser (TypeScript) and once for `node server/index.js`, which
 * cannot import it — the same deliberate duplication as merge.js and the
 * video schema. One side edited alone fails here.
 */
describe('the worked drawings, on both sides', () => {
  it('are the same ids, in the same order', () => {
    expect(DRAWING_IDS).toEqual([...DRAWING_KINDS])
    for (const id of DRAWING_IDS) expect(DRAWING_USES[id], id).toBeTruthy()
  })

  it('go to the same supports as the usage table says', () => {
    for (const id of DRAWING_KINDS) expect(DRAWING_SUPPORT[id], id).toBe(SUBJECT_USAGE[id])
    expect(serverDrawingsFor('print')).toEqual(drawingsFor('print', true))
    expect(serverDrawingsFor('web')).toEqual(drawingsFor('web', true))
  })
})

describe('where a type of screen goes, on both sides', () => {
  it('is a web page exactly when the app’s type is not a document', () => {
    const web = SCREEN_THEMES.filter((t) => !t.document).map((t) => t.id)
    expect([...WEB_SCREEN_TYPES].sort()).toEqual([...web].sort())
    for (const t of SCREEN_THEMES) expect(supportOfType(t.id), t.id).toBe(t.document ? 'print' : 'web')
    expect(Object.keys(SCREEN_TYPES).sort()).toEqual(SCREEN_THEMES.map((t) => t.id).sort())
    expect(supportOfType('hologram')).toBeNull()
    expect(supportOfType(undefined)).toBeNull()
  })
})
