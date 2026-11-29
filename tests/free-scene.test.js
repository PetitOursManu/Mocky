import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import express from 'express'
import * as server from '../server/video/free.js'
import * as worker from '../worker/video/freeScene.js'
import { createVideoRouter } from '../server/video/routes.js'

/**
 * Free film scenes on Mocky's side (ADR 002 D6, L5): the bounds both ends
 * apply, the model call, and who may ask. The sandbox itself is tested in a
 * real browser (`free-scene-isolation-e2e.test.js`) and under the real engine
 * (`worker/video/freeScene.render.test.js`).
 */
describe('the two ends bound a free scene alike', () => {
  it('holds the hand-copied constants together', () => {
    expect(server.FREE_SCENE_KIND).toBe(worker.FREE_SCENE_KIND)
    expect(server.FREE_SCENE_MAX_HTML).toBe(worker.FREE_SCENE_MAX_HTML)
    expect(server.FREE_SCENE_MIN_MS).toBe(worker.FREE_SCENE_MIN_MS)
    expect(server.FREE_SCENE_MAX_MS).toBe(worker.FREE_SCENE_MAX_MS)
    expect(server.FREE_SCENE_RATIOS).toEqual(Object.keys(worker.FREE_SCENE_RATIOS))
  })

  it('accepts on one side exactly what the other accepts', () => {
    const cases = [
      { html: 'x', durationMs: 4000 },
      { html: 'x', durationMs: 1000 },
      { html: '', durationMs: 4000 },
      { html: 'x'.repeat(60_001), durationMs: 4000 },
      { html: 'x', durationMs: 4000, aspectRatio: '3:2' },
      { html: 'x', durationMs: 4000, aspectRatio: '9:16', outputFormat: 'webm' },
      { html: 'x', durationMs: 4000.5 },
    ]
    for (const c of cases) {
      const a = server.cleanFreeScene(c)
      const b = a.ok ? worker.validateFreeScene({ scene: a.scene }) : worker.validateFreeScene({ scene: { kind: 'free-scene', ...c } })
      expect(b.ok, JSON.stringify(c)).toBe(a.ok)
    }
  })
})

describe('composeFreeScene', () => {
  const asked = []
  const llm = (answer) => async (req) => {
    asked.push(req)
    if (answer instanceof Error) throw answer
    return answer
  }

  it('returns the scene as data, with the brief and direction in the user turn only', async () => {
    const html = '<canvas id="c"></canvas><script>window.render = function (t) {}</script>'
    const out = await server.composeFreeScene(llm({ html }), { brief: 'Un logo qui se dessine', direction: 'Palette: #112233', durationMs: 5000, aspectRatio: '9:16' })
    expect(out.scene).toEqual({ kind: 'free-scene', html, durationMs: 5000, aspectRatio: '9:16', outputFormat: 'mp4' })
    const req = asked.at(-1)
    expect(req.system).toContain('1080×1920')
    expect(req.system).not.toContain('Un logo qui se dessine')
    expect(req.user).toContain('Un logo qui se dessine')
    expect(req.user).toContain('#112233')
  })

  it('degrades to a notice, never a throw', async () => {
    expect((await server.composeFreeScene(null, { brief: 'x' })).scene).toBeNull()
    expect((await server.composeFreeScene(llm(new Error('503')), { brief: 'x' })).notice).toContain('503')
    expect((await server.composeFreeScene(llm({ html: '<p>still</p>' }), { brief: 'x' })).notice).toContain('render(t)')
    expect((await server.composeFreeScene(llm({ nope: 1 }), { brief: 'x' })).scene).toBeNull()
  })
})

describe('who may ask for a free scene', () => {
  let srv, base, enabled, libre, enqueued
  beforeAll(async () => {
    const app = express()
    app.use(express.json())
    app.use((req, _res, next) => {
      req.user = { id: 'u1' }
      next()
    })
    app.use(
      '/api/video',
      createVideoRouter({
        config: { enabledFor: () => enabled, publicView: () => ({}) },
        queue: {
          enqueue: (job) => {
            enqueued.push(job)
            return { id: 'job-1', ...job, status: 'queued' }
          },
        },
        worker: { health: async () => ({ available: true }) },
        imageLibrary: {},
        store: null,
        budget: { wouldExceed: () => false, usage: () => ({}) },
        resolveTarget: () => null,
        libreFor: () => libre,
      }),
    )
    await new Promise((r) => {
      srv = app.listen(0, '127.0.0.1', r)
    })
    base = `http://127.0.0.1:${srv.address().port}`
  })
  afterAll(() => new Promise((r) => srv.close(r)))
  beforeEach(() => {
    enabled = true
    libre = true
    enqueued = []
  })
  const post = (p, body) => fetch(`${base}${p}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const scene = { html: '<script>window.render=function(){}</script>', durationMs: 4000 }

  it('needs films AND the Libre list', async () => {
    libre = false
    expect((await post('/api/video/free/render', { scene })).status).toBe(403)
    expect((await post('/api/video/free/compose', { brief: 'x' })).status).toBe(403)
    libre = true
    enabled = false
    expect((await post('/api/video/free/render', { scene })).status).toBe(403)
    expect(enqueued).toEqual([])
  })

  it('queues a bounded scene, and nothing else', async () => {
    expect((await post('/api/video/free/render', { scene: { ...scene, durationMs: 90_000 } })).status).toBe(400)
    const res = await post('/api/video/free/render', { scene, projectId: 'p1', brief: 'Une scène' })
    expect(res.status).toBe(202)
    expect(enqueued).toEqual([{ userId: 'u1', free: { kind: 'free-scene', ...scene, aspectRatio: '16:9', outputFormat: 'mp4' }, projectId: 'p1', brief: 'Une scène' }])
  })
})
