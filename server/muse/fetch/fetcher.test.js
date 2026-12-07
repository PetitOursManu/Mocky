import { describe, it, expect, vi } from 'vitest'
import { InspirationFetcher, extractText, readMcpResult, MAX_URLS_PER_RUN, READ_FAILURES } from './fetcher.js'
import { cardKey } from './cache.js'
import { MUSE_READ_FAILURES } from '../../../src/lib/muse.ts'

/** In-memory cache stub. */
function memCache(seed = {}) {
  const map = { ...seed }
  return {
    map,
    get: (k) => (k in map ? map[k] : null),
    set: (k, v) => { map[k] = v },
  }
}

/** Router stub whose call() returns canned Markdown and records invocations. */
function memRouter(text = '# fetched') {
  const calls = []
  return {
    calls,
    call: async (role, tools, args, opts) => {
      const toolName = tools[0]
      const finalArgs = typeof args === 'function' ? args(toolName) : args
      calls.push({ role, toolName, args: finalArgs })
      return { content: [{ type: 'text', text }] }
    },
  }
}

const allowAll = async () => true

describe('extractText', () => {
  it('flattens text content parts', () => {
    expect(extractText({ content: [{ type: 'text', text: 'a' }, { type: 'text', text: 'b' }] })).toBe('a\n\nb')
  })
  it('handles a top-level text field and empty results', () => {
    expect(extractText({ text: 'x' })).toBe('x')
    expect(extractText(null)).toBe('')
    expect(extractText({ content: [] })).toBe('')
  })
})

describe('InspirationFetcher.fetch', () => {
  it('fetches, extracts, and caches new URLs', async () => {
    const cache = memCache()
    const router = memRouter('# hello world')
    const f = new InspirationFetcher(router, cache, { robots: allowAll })
    const out = await f.fetch(['https://example.com/a'])
    expect(out).toEqual([{ url: 'https://example.com/a', markdown: '# hello world', fromCache: false }])
    expect(cache.get('https://example.com/a')).toBe('# hello world')
  })

  it('returns cached text without calling the router', async () => {
    const cache = memCache({ 'https://example.com/a': '# cached' })
    const router = memRouter()
    const f = new InspirationFetcher(router, cache, { robots: allowAll })
    const out = await f.fetch(['https://example.com/a'])
    expect(out[0]).toEqual({ url: 'https://example.com/a', markdown: '# cached', fromCache: true })
    expect(router.calls).toHaveLength(0)
  })

  it('dedupes and caps at MAX_URLS_PER_RUN', async () => {
    const cache = memCache()
    const router = memRouter()
    const f = new InspirationFetcher(router, cache, { robots: allowAll })
    const many = Array.from({ length: 10 }, (_, i) => `https://example.com/p${i}`)
    const dupes = ['https://example.com/p0', 'https://example.com/p0', ...many]
    const out = await f.fetch(dupes)
    expect(out.length).toBe(MAX_URLS_PER_RUN)
  })

  it('skips URLs disallowed by robots.txt with a notice', async () => {
    const onNotice = vi.fn()
    const f = new InspirationFetcher(memRouter(), memCache(), { robots: async () => false })
    const out = await f.fetch(['https://example.com/a'], { onNotice })
    expect(out).toEqual([])
    expect(onNotice).toHaveBeenCalledWith(expect.stringMatching(/robots\.txt disallows/i))
  })

  it('skips (SSRF) private/internal targets with a notice', async () => {
    const onNotice = vi.fn()
    const f = new InspirationFetcher(memRouter(), memCache(), { robots: allowAll })
    const out = await f.fetch(['http://localhost:8787/secret', 'http://169.254.169.254/latest'], { onNotice })
    expect(out).toEqual([])
    expect(onNotice).toHaveBeenCalled()
  })

  it('skips a URL when the router degrades to null', async () => {
    const onNotice = vi.fn()
    const router = { call: async () => null }
    const f = new InspirationFetcher(router, memCache(), { robots: allowAll })
    const out = await f.fetch(['https://example.com/a'], { onNotice })
    expect(out).toEqual([])
    expect(onNotice).toHaveBeenCalledWith(expect.stringMatching(/no inspiration/i))
  })

  it('passes the right arg shape per tool (fetch_url vs fetch_urls)', async () => {
    const router = memRouter()
    const f = new InspirationFetcher(router, memCache(), { robots: allowAll })
    await f.fetch(['https://example.com/a'])
    // memRouter picks tools[0] which is 'fetch_url' (first candidate)
    expect(router.calls[0]).toMatchObject({ role: 'inspiration-fetch', toolName: 'fetch_url', args: { url: 'https://example.com/a' } })
  })
})

describe('what becomes of each site', () => {
  const visit = (page) => ({ visit: vi.fn(async () => ({ reason: null, status: 200, title: '', text: 'the words', facts: null, jpeg: null, ...page })) })
  const run = async (page, cache = memCache()) => {
    const reads = []
    const f = new InspirationFetcher({ call: async () => null }, cache, { robots: allowAll, reader: visit(page) })
    const out = await f.fetch(['https://example.com/a'], { onRead: (r) => reads.push(r) })
    return { out, reads, cache, f }
  }

  it('reads with the browser, says so, and keeps the text without the picture (M2)', async () => {
    const { out, reads, cache } = await run({ jpeg: Buffer.from('x') })
    expect(reads.map((r) => r.state)).toEqual(['reading', 'read'])
    expect(out[0].image).toMatch(/^data:image\/jpeg;base64,/)
    expect(Object.values(cache.map)).toEqual(['the words'])
  })
  it('has seen a page that has no words but a picture', async () => {
    const { out, reads, cache } = await run({ reason: 'empty', text: '', jpeg: Buffer.from('x') })
    expect(reads.at(-1)).toMatchObject({ state: 'seen' })
    expect(out[0]).toMatchObject({ markdown: '' })
    expect(cache.map).toEqual({})
  })
  it('says why a page was not read', async () => {
    const { out, reads } = await run({ reason: 'blocked', text: '' })
    expect(out).toEqual([])
    expect(reads.at(-1)).toMatchObject({ state: 'failed', reason: 'blocked' })
  })
  it('never visits, screenshot included, what robots.txt disallows (M7)', async () => {
    const reader = visit({ jpeg: Buffer.from('x') })
    const reads = []
    const f = new InspirationFetcher(memRouter(), memCache(), { robots: async () => false, reader })
    await f.fetch(['https://example.com/a'], { onRead: (r) => reads.push(r) })
    expect(reader.visit).not.toHaveBeenCalled()
    expect(reads.at(-1)).toMatchObject({ state: 'failed', reason: 'robots' })
  })
  it('falls back on the MCP fetcher when there is no browser', async () => {
    const f = new InspirationFetcher(memRouter('# a page'), memCache(), {
      robots: allowAll,
      reader: { visit: async () => { throw Object.assign(new Error('x'), { code: 'no-browser' }) } },
    })
    expect((await f.fetch(['https://example.com/a']))[0].markdown).toBe('# a page')
  })
  it('does not visit again a page known by its look', async () => {
    const { out, reads } = await run({}, memCache({ [cardKey('https://example.com/a')]: '{}' }))
    expect(out).toEqual([{ url: 'https://example.com/a', markdown: '', fromCache: true }])
    expect(reads).toEqual([{ url: 'https://example.com/a', state: 'seen', cached: true }])
  })
  it('answers the administrator about one address, past the cache', async () => {
    const f = new InspirationFetcher(memRouter(), memCache({ 'https://example.com/a': 'old' }), { robots: allowAll, reader: visit({ reason: 'blocked', text: '' }) })
    expect(await f.probe('https://example.com/a')).toMatchObject({ state: 'failed', reason: 'blocked', screenshot: false })
  })
  it('the interface has the same reasons', () => {
    expect([...MUSE_READ_FAILURES]).toEqual(READ_FAILURES)
  })
})

describe('readMcpResult', () => {
  /** A tool's error arrived as text, was distilled into a "style" and cached for a week. */
  it('does not take an error for a page', () => {
    expect(readMcpResult({ isError: true, content: [{ type: 'text', text: 'boom' }] }).reason).toBe('unreachable')
    expect(readMcpResult({ content: [{ type: 'text', text: 'Title: Error\n<error>Failed to retrieve</error>' }] }).reason).toBe('unreachable')
    expect(readMcpResult(null).reason).toBe('no-reader')
    expect(readMcpResult({ content: [{ type: 'text', text: '# page' }] })).toEqual({ reason: null, text: '# page' })
  })
})
