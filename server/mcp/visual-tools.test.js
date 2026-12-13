import { describe, it, expect, vi } from 'vitest'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { buildMcpServer } from './tools.js'
import { VISUAL_OFFERED_IDS, VISUAL_RETIRED } from './visual-families.js'

/** create_visual and list_visual_families, called through a real MCP client. */

function setup({ level = 'write' } = {}) {
  const runner = {
    enqueue: vi.fn(() => ({ job: { id: 'j1' }, existing: false })),
    wait: vi.fn(async () => null),
    availability: () => ({ available: true }),
    countToday: () => 0,
    isBusy: () => false,
    readShot: () => null,
  }
  const deps = {
    user: { id: 'u1', username: 'demo' },
    readProjects: () => '[]',
    linkFor: (p, s) => `https://m.example/p/${p}${s ? `?screen=${s}` : ''}`,
    runner,
    maintenance: () => false,
    dailyQuota: () => null,
    engine: () => 'mocky',
    engines: () => ({ mocky: true, client: false }),
    hasTextProvider: () => true,
    usesOwnText: () => false,
    shotLink: (h) => `https://m.example/mcp-shot/${h}.jpg`,
    viewLink: (h) => `https://m.example/mcp-view/${h}.html`,
    origin: 'https://m.example',
    pictures: { owns: () => true },
    level,
  }
  return { deps, runner }
}

async function call(deps, name, args) {
  const [a, b] = InMemoryTransport.createLinkedPair()
  const client = new Client({ name: 'test', version: '1.0.0' })
  const server = buildMcpServer(deps)
  await Promise.all([server.connect(a), client.connect(b)])
  try {
    return await client.callTool({ name, arguments: args })
  } finally {
    await client.close()
  }
}

const TEXT = 'Bilan de l’année : 240 élèves accompagnés, 38 bénévoles et 92 % de réussite au brevet.'

describe('create_visual', () => {
  it('queues a Visual screen of the text, in a new project, with no questions, no Muse and no pictures', async () => {
    const { deps, runner } = setup()
    await call(deps, 'create_visual', { text: TEXT, page_format: 'social-square', project_name: 'Bilan' })
    expect(runner.enqueue).toHaveBeenCalledTimes(1)
    const job = runner.enqueue.mock.calls[0][1]
    expect(job.screenType).toBe('visual')
    expect(job.pageFormat).toBe('social-square')
    expect(job.muse).toBe(false)
    expect(job.pictureSource).toBe('none')
    expect(job.projectId).toBeUndefined()
    expect(job.projectName).toBe('Bilan')
    expect(job.brief).toContain('240 élèves accompagnés')
  })

  it('starts on a slide, and passes the family the person asked for', async () => {
    const { deps, runner } = setup()
    await call(deps, 'create_visual', { text: TEXT, family: 'iceberg' })
    const job = runner.enqueue.mock.calls[0][1]
    expect(job.pageFormat).toBe('slides')
    // The person's choice travels as the job's family (G6), held by the runner.
    expect(job.visualFamily).toBe('iceberg')
  })

  it('refuses a retired family before anything is queued', async () => {
    const { deps, runner } = setup()
    const out = await call(deps, 'create_visual', { text: TEXT, family: 'bars' })
    expect(out.isError).toBe(true)
    expect(runner.enqueue).not.toHaveBeenCalled()
  })

  it('refuses an unknown family before anything is queued', async () => {
    const { deps, runner } = setup()
    const out = await call(deps, 'create_visual', { text: TEXT, family: 'pie' })
    expect(out.isError).toBe(true)
    expect(runner.enqueue).not.toHaveBeenCalled()
  })
})

describe('list_visual_families', () => {
  it('lists every OFFERED family with its use, on a read key too', async () => {
    const { deps } = setup({ level: 'read' })
    const out = await call(deps, 'list_visual_families', {})
    expect(out.structuredContent.families.map((f) => f.id)).toEqual(VISUAL_OFFERED_IDS)
    for (const id of VISUAL_RETIRED) expect(out.content[0].text).not.toContain(`- ${id}:`)
    expect(out.structuredContent.formats).toContain('slides')
  })

  it('is the only visual tool a read key has', async () => {
    const { deps, runner } = setup({ level: 'read' })
    const out = await call(deps, 'create_visual', { text: TEXT })
    expect(out.isError).toBe(true)
    expect(runner.enqueue).not.toHaveBeenCalled()
  })
})

/**
 * The drawing a PERSON chooses, through an assistant (2026-12-13): the tool
 * hands the assistant the question — paper or web? — and the proposals, the
 * assistant puts them to its person, and the answer comes back as parameters.
 * The same ranking the composer's window shows, the worked drawings first.
 */
describe('suggest_visual_families', () => {
  const ranked = { families: [{ id: 'conveyor', p: 0.6 }, { id: 'gears', p: 0.2 }], drawings: [{ id: 'figure', p: 0.7 }] }
  const withRanking = () => {
    const { deps } = setup({ level: 'read' })
    deps.rankVisualFamilies = vi.fn(async () => ranked)
    return deps
  }
  const said = (out) => out.content.map((c) => c.text).join('\n')

  it('asks "paper or web?" through the assistant when nothing says where the screen goes', async () => {
    const deps = withRanking()
    const out = await call(deps, 'suggest_visual_families', { text: 'Comment marche la pompe' })
    expect(out.structuredContent.ask).toEqual({ question: 'Papier ou web ?', options: ['paper', 'web'] })
    expect(out.structuredContent.support).toBeNull()
    expect(said(out)).toMatch(/AVANT TOUT, demande à la personne/)
    // The decision is not told a support nobody gave.
    expect(deps.rankVisualFamilies.mock.calls[0][0]).toEqual({ text: 'Comment marche la pompe', lang: 'fr' })
    // Everything is still proposed, each drawing saying where it can go.
    expect(out.structuredContent.drawings.map((d) => d.id)).toEqual(['figure', 'play', 'popup', 'place'])
    expect(out.structuredContent.drawings.find((d) => d.id === 'popup').support).toBe('web')
    expect(out.structuredContent.drawings.find((d) => d.id === 'figure')).toMatchObject({ support: 'paper and web', fits: true })
  })

  it('takes the person’s answer back, and offers paper only what is complete as a still', async () => {
    const deps = withRanking()
    const out = await call(deps, 'suggest_visual_families', { text: 'Comment marche la pompe', support: 'paper' })
    expect(out.structuredContent.ask).toBeUndefined()
    expect(out.structuredContent.support).toBe('paper')
    expect(out.structuredContent.drawings.map((d) => d.id)).toEqual(['figure', 'place'])
    expect(deps.rankVisualFamilies.mock.calls[0][0].support).toBe('print')
    expect(said(out)).not.toMatch(/AVANT TOUT/)
  })

  it('reads where the screen goes off its type, with no question', async () => {
    const deps = withRanking()
    const flyer = await call(deps, 'suggest_visual_families', { text: 'Le programme', screen_type: 'flyer' })
    expect(flyer.structuredContent).toMatchObject({ support: 'paper' })
    expect(flyer.structuredContent.ask).toBeUndefined()
    expect(flyer.structuredContent.drawings.map((d) => d.id)).not.toContain('play')
    const landing = await call(deps, 'suggest_visual_families', { text: 'Le programme', screen_type: 'landing' })
    expect(landing.structuredContent.support).toBe('web')
    expect(landing.structuredContent.drawings.map((d) => d.id)).toEqual(['figure', 'play', 'popup', 'place'])
  })

  it('proposes the worked drawings before the catalogue, and still names the catalogue’s best', async () => {
    const out = await call(withRanking(), 'suggest_visual_families', { text: 'Comment marche la pompe', support: 'web' })
    const text = said(out)
    expect(text.indexOf('Dessins travaillés')).toBeLessThan(text.indexOf('Schémas du catalogue'))
    expect(text).toMatch(/figure \(convient à cette demande\)/)
    expect(out.structuredContent.proposals[0]).toMatchObject({ id: 'conveyor', best: true })
  })

  it('still answers when nothing could be ranked', async () => {
    const { deps } = setup({ level: 'read' })
    const out = await call(deps, 'suggest_visual_families', { text: 'x', support: 'web' })
    expect(out.structuredContent.drawings).toHaveLength(4)
    expect(out.structuredContent.drawings.every((d) => d.fits === false)).toBe(true)
    expect(out.structuredContent.proposals).toEqual([])
  })
})

describe('the drawing the person chose, handed to a job', () => {
  const brief = 'Post Instagram pour la Semaine du goût, du 12 au 18 octobre, chez Elisa30'

  it('travels as the job’s one drawing, with its address for a plan', async () => {
    const { deps, runner } = setup()
    await call(deps, 'create_design', { brief, screen_type: 'landing', drawing: 'place', place: ' 12 rue des Lilas, Lyon ' })
    expect(runner.enqueue.mock.calls[0][1]).toMatchObject({ drawing: 'place', drawingPlace: '12 rue des Lilas, Lyon' })
    await call(deps, 'create_design', { brief, screen_type: 'landing', drawing: 'figure', place: 'ignored without a plan' })
    expect(runner.enqueue.mock.calls[1][1].drawing).toBe('figure')
    expect(runner.enqueue.mock.calls[1][1].drawingPlace).toBeUndefined()
  })

  it('is absent from a job nobody chose a drawing for, and a stranger is refused by the schema', async () => {
    const { deps, runner } = setup()
    await call(deps, 'create_design', { brief, screen_type: 'landing' })
    expect(runner.enqueue.mock.calls[0][1].drawing).toBeUndefined()
    const out = await call(deps, 'create_design', { brief, screen_type: 'landing', drawing: 'hologram' })
    expect(out.isError).toBe(true)
    expect(runner.enqueue).toHaveBeenCalledTimes(1)
  })
})
