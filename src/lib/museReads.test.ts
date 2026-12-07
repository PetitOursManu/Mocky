import { describe, expect, it } from 'vitest'
import { cleanRead, readMuseAnswer, withRead, type MuseEvent } from './muse'
import { museReadsNotice } from './pipeline/newScreen'

const stream = (lines: string[], type = 'application/x-ndjson') =>
  new Response(
    new ReadableStream({
      start(c) {
        // Cut mid-line on purpose: a chunk boundary is wherever the network puts it.
        const all = new TextEncoder().encode(lines.join('\n') + '\n')
        c.enqueue(all.slice(0, 11))
        c.enqueue(all.slice(11))
        c.close()
      },
    }),
    { headers: { 'content-type': type } },
  )

describe('readMuseAnswer', () => {
  it('reports each site as it is read, then answers the dossier', async () => {
    const events: MuseEvent[] = []
    const out = await readMuseAnswer(
      stream([
        JSON.stringify({ type: 'stage', stage: 'discovering' }),
        JSON.stringify({ type: 'read', read: { url: 'https://a.test/', state: 'reading' } }),
        JSON.stringify({ type: 'result', result: { markdown: '# d' } }),
      ]),
      (e) => events.push(e),
    )
    expect(out.markdown).toBe('# d')
    expect(events.map((e) => e.type)).toEqual(['stage', 'read'])
  })
  it('throws what the server said, and when the answer stops short', async () => {
    await expect(readMuseAnswer(stream([JSON.stringify({ type: 'error', error: 'no model' })]), () => {})).rejects.toThrow(/no model/)
    await expect(readMuseAnswer(stream([JSON.stringify({ type: 'stage', stage: 'x' })]), () => {})).rejects.toThrow(/stopped/)
  })
  it('still reads a server that answers the plain object', async () => {
    expect((await readMuseAnswer(stream(['{"markdown":"# old"}'], 'application/json'), () => {})).markdown).toBe('# old')
  })
})

it('a read keeps its place, and an unknown one is dropped', () => {
  const a = cleanRead({ url: 'https://a.test/', state: 'reading' })!
  const b = cleanRead({ url: 'https://b.test/', state: 'failed', reason: 'made-up' })!
  expect(b.reason).toBeUndefined()
  expect(cleanRead({ url: 'x', state: 'melted' })).toBeNull()
  expect(withRead([a, b], { ...a, state: 'read' }).map((r) => r.state)).toEqual(['read', 'failed'])
})

it('the notice names what was read and why the rest was not', () => {
  const t = ((k: string, v?: Record<string, string>) => `${k}${v ? `[${Object.values(v).join('|')}]` : ''}`) as never
  const line = museReadsNotice(
    [
      { url: 'https://www.a.test/1', state: 'failed', reason: 'empty' },
      { url: 'https://www.a.test/', state: 'read' },
      { url: 'https://a.test/2', state: 'failed', reason: 'blocked' },
      { url: 'https://b.test/', state: 'failed', reason: 'robots' },
    ],
    t,
  )
  expect(line).toBe('project.museReadOk[a.test] project.museReadFailed[b.test (muse.readFailure.robots)]')
  expect(museReadsNotice([], t)).toBe('')
})
