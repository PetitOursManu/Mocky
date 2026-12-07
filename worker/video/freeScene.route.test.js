// The worker's `/render-free` contract (ADR 002 D6, L5), from Mocky's suite —
// for `server.test.js`'s reason: no engine is imported to test the wire.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createApp } from './server.js'

let server, base
const calls = { free: [], timeline: 0 }

beforeAll(async () => {
  const app = createApp({
    renderVideo: async () => {
      calls.timeline++
      return { buffer: Buffer.from('timeline'), contentType: 'video/mp4' }
    },
    renderFreeScene: async (opts) => {
      calls.free.push(opts.scene)
      return { buffer: Buffer.from('free-film'), contentType: 'video/mp4' }
    },
    checkVideo: async () => ({ checked: true, seconds: 4, issues: [] }),
    timeoutMs: 2000,
    log: { error: () => {}, warn: () => {}, log: () => {} },
  })
  await new Promise((r) => {
    server = app.listen(0, '127.0.0.1', r)
  })
  base = `http://127.0.0.1:${server.address().port}`
})
afterAll(() => new Promise((r) => server.close(r)))

const post = (body) => fetch(`${base}/render-free`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

describe('POST /render-free', () => {
  it('renders a bounded scene with its own renderer, never the compositions', async () => {
    const res = await post({ scene: { kind: 'free-scene', html: '<script>window.render=function(){}</script>', durationMs: 4000 } })
    expect(res.status).toBe(200)
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe('free-film')
    expect(res.headers.get('x-mocky-worker-composition')).toBe('free-scene')
    expect(res.headers.get('x-mocky-worker-engine')).toBe('hyperframes')
    expect(calls.free[0]).toEqual({ html: '<script>window.render=function(){}</script>', durationMs: 4000, aspectRatio: '16:9', outputFormat: 'mp4' })
    expect(calls.timeline).toBe(0)
  })

  it('refuses anything else before the slot is taken, and never renders it', async () => {
    const before = calls.free.length
    for (const scene of [null, { kind: 'free-scene', html: 'x', durationMs: 60_000 }, { kind: 'free-scene', html: 'x', durationMs: 4000, theme: {} }, { kind: 'composed', html: 'x', durationMs: 4000 }]) {
      const res = await post({ scene })
      expect(res.status).toBe(400)
    }
    expect(calls.free.length).toBe(before)
    // The slot is still free.
    expect((await post({ scene: { kind: 'free-scene', html: 'x', durationMs: 4000 } })).status).toBe(200)
  })

  it('does not accept a free scene on /render', async () => {
    const res = await fetch(`${base}/render`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ timeline: { template: 'free-scene', html: 'x' }, images: [] }),
    })
    expect(res.status).toBe(400)
    expect(calls.timeline).toBe(0)
  })
})
