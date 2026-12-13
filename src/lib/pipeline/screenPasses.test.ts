import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Look } from '../visualCheck'
import type { QualityFinding, QualityReport } from '../quality'
import type { Screen } from '../project'
import type { Settings } from '../settings'

const polishComponent = vi.hoisted(() => vi.fn())
const editComponent = vi.hoisted(() => vi.fn())
vi.mock('../generate', async (load) => ({ ...(await load<typeof import('../generate')>()), polishComponent, editComponent }))
vi.mock('../quality', async (load) => ({
  ...(await load<typeof import('../quality')>()),
  checkQuality: vi.fn(async (): Promise<QualityReport> => ({ findings: [], audit: { score: 20, band: 'excellent', coverage: { judged: true } } as never, notices: [], ignored: [] })),
}))

import { editScreen, polishScreenCode } from './screenPasses'

const V = `/api/videos/${'a'.repeat(64)}`
const CODE = `export default function App() { return <main><ScrollSequence base="${V}" frames={60} /><h1>Un</h1></main> }`
const BETTER = CODE.replace('Un', 'Deux')
const screen = { id: 's', name: 'S', prompt: 'p', code: CODE, caps: [], w: 1440, h: 900, x: 0, y: 0 } as unknown as Screen
const settings = { model: 'm' } as Settings

const finding: QualityFinding = { rule: 'visual-overlap', source: 'visual', name: 'project.visual-overlap', description: 'A over B.', severity: 'error', category: 'visual', disposition: 'enforce' }
const saw = (findings: QualityFinding[]): Look => ({ findings, pictures: findings.length ? ['PIC'] : [], captures: 8, mode: 'visit' })
const blind = (notSeen: Look['notSeen']): Look => ({ findings: [], pictures: [], captures: 0, mode: null, notSeen })
const run = (...looks: Look[]) => {
  const look = vi.fn(async (_req: { code: string; previous?: QualityFinding[] }) => looks.shift() ?? saw([]))
  return polishScreenCode({ settings, screen, designMd: '', look }).then((out) => ({ out, look }))
}

describe('Polish with eyes', () => {
  beforeEach(() => polishComponent.mockReset().mockResolvedValue({ code: BETTER }))

  it('corrects what it saw, with the picture in hand, and looks again', async () => {
    const { out, look } = await run(saw([finding]), saw([]))
    expect(out.outcome.stopped).toBe('clean')
    expect(out.outcome.code).toBe(BETTER)
    expect(out.outcome.fixed.map((f) => f.rule)).toEqual(['visual-overlap'])
    expect(polishComponent.mock.calls[0][5]).toEqual(['PIC'])
    expect(look.mock.calls[1][0]).toMatchObject({ code: BETTER, previous: [finding] })
    expect(out.seen).toEqual({ captures: 8, mode: 'visit' })
  })

  it('is the pass it was when the model has no eyes, says why, and does not ask twice', async () => {
    const { out, look } = await run(blind('no-vision'))
    expect(out.outcome.stopped).toBe('clean')
    expect(polishComponent).not.toHaveBeenCalled()
    expect(look).toHaveBeenCalledTimes(1)
    expect(out.seen.notSeen).toBe('no-vision')
  })

  it('does not call a defect fixed because the second look failed', async () => {
    const { out } = await run(saw([finding]), blind('no-answer'))
    expect(out.outcome.fixed).toEqual([])
    expect(out.outcome.residual.map((f) => f.rule)).toEqual(['visual-overlap'])
  })

  it('refuses a correction that deletes the video', async () => {
    polishComponent.mockResolvedValue({ code: 'export default function App() { return <main><h1>Un</h1></main> }' })
    const { out } = await run(saw([finding]))
    expect(out.outcome.code).toBe(CODE)
    expect(out.outcome.stopped).toBe('no-progress')
  })
})

/**
 * A document is a still (lib/visuals/usage.ts). An edit that asks one for what
 * only a web page carries used to do half of it in silence: the playable
 * section went to the model, the buttons showed in the preview and were gone
 * from the PDF.
 */
describe('an edit that asks a document for what a web page carries', () => {
  const VISUAL = `export default function App() { return <Visual family="flow" doc={{ items: [{ label: "A" }, { label: "B" }] }} /> }`
  const system = () => String(editComponent.mock.calls[0][3])
  beforeEach(() => editComponent.mockReset().mockResolvedValue({ code: VISUAL, componentName: 'App' }))

  it('is told what to draw instead, and the caller is told what was asked', async () => {
    const doc = { ...screen, code: VISUAL, caps: ['document', 'visuals'], page: 'a4' } as unknown as Screen
    const out = await editScreen({ settings, instruction: 'rends ce schéma jouable', screen: doc, designMd: undefined })
    expect(out.stillAsked).toEqual(['play'])
    expect(system()).toContain('A STILL DOCUMENT')
    expect(system()).not.toContain('PLAYABLE DIAGRAM')
  })

  it('names a pop-up card too, whose kit a document is not offered', async () => {
    const doc = { ...screen, code: VISUAL, caps: ['document', 'visuals'], page: 'a4' } as unknown as Screen
    const out = await editScreen({ settings, instruction: 'ajoute une carte pop-up de la scène', screen: doc, designMd: undefined })
    expect(out.stillAsked).toEqual(['popup'])
    expect(system()).toContain('pop-up card')
  })

  it('is the edit it always was on a web page', async () => {
    const web = { ...screen, code: VISUAL, caps: ['visuals'] } as unknown as Screen
    const out = await editScreen({ settings, instruction: 'rends ce schéma jouable', screen: web, designMd: undefined })
    expect(out.stillAsked).toBeUndefined()
    expect(system()).toContain('PLAYABLE DIAGRAM')
    expect(system()).not.toContain('A STILL DOCUMENT')
  })

  it('tells a web page with no diagram yet that the kit draws it, once', async () => {
    // The page that has one is told how to play it; the page that has none is also told who draws it.
    const bare = { ...screen, code: 'export default function App() { return <main><h1>Tarifs</h1></main> }', caps: [] } as unknown as Screen
    editComponent.mockResolvedValue({ code: bare.code, componentName: 'App' })
    await editScreen({ settings, instruction: 'ajoute un schéma interactif des formules', screen: bare, designMd: undefined })
    expect(system()).toContain('PLAYABLE DIAGRAM')
    expect(system()).toContain('THE DIAGRAM ON THIS PAGE')
    editComponent.mockClear()
    const web = { ...screen, code: VISUAL, caps: ['visuals'] } as unknown as Screen
    editComponent.mockResolvedValue({ code: VISUAL, componentName: 'App' })
    await editScreen({ settings, instruction: 'rends ce schéma jouable', screen: web, designMd: undefined })
    expect(system()).not.toContain('THE DIAGRAM ON THIS PAGE')
  })

  it('says nothing about a document asked for nothing of the kind', async () => {
    const doc = { ...screen, code: VISUAL, caps: ['document', 'visuals'], page: 'a4' } as unknown as Screen
    const out = await editScreen({ settings, instruction: 'mets le titre en rouge', screen: doc, designMd: undefined })
    expect(out.stillAsked).toBeUndefined()
    expect(system()).not.toContain('A STILL DOCUMENT')
  })
})
