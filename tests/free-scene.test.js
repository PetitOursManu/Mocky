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
    expect(server.FREE_SCENE_MAX_PICTURES).toBe(worker.FREE_SCENE_MAX_PICTURES)
  })

  it("names pictures by library id on Mocky's side, and sends the worker none of the ids", () => {
    const ok = server.cleanFreeScene({ html: 'x', durationMs: 4000, pictures: ['abc123def', 'xyz789uvw'] })
    expect(ok.ok && ok.scene.pictures).toEqual(['abc123def', 'xyz789uvw'])
    // The worker's validator refuses a key it does not know: the ids stay here.
    expect(worker.validateFreeScene({ scene: server.sceneForWorker(ok.scene) }).ok).toBe(true)
    expect(worker.validateFreeScene({ scene: ok.scene }).ok).toBe(false)
    for (const pictures of [['https://example.com/a.jpg'], Array.from({ length: 7 }, (_, i) => `picture${i}`), 'abc123def']) {
      expect(server.cleanFreeScene({ html: 'x', durationMs: 4000, pictures }).ok).toBe(false)
    }
  })

  it('lets the pictures into the scene as data: images, and nothing else', () => {
    const png = Buffer.from('fake').toString('base64')
    expect(worker.validateFreeImages({}).ok).toBe(true)
    expect(worker.validateFreeImages({ images: [{ mime: 'image/png', base64: png }] }).ok).toBe(true)
    for (const images of [[{ mime: 'text/html', base64: png }], [{ mime: 'image/png', base64: 'not base64!' }], Array.from({ length: 7 }, () => ({ mime: 'image/png', base64: png }))]) {
      expect(worker.validateFreeImages({ images }).ok).toBe(false)
    }
    const doc = worker.freeSceneDocument({ html: '<p>scene</p>', durationMs: 4000, aspectRatio: '16:9' }, [{ mime: 'image/png', base64: png }])
    expect(doc).toContain(`src="data:image/png;base64,${png}"`)
    // Before the model's code, so its first line can read them.
    expect(doc.indexOf('window.MOCKY_PICTURES')).toBeLessThan(doc.indexOf('<p>scene</p>'))
    expect(doc).toContain("img-src data: blob:")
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
    expect(asked.at(-1).system).not.toContain('MOCKY_PICTURES')
    const req = asked.at(-1)
    expect(req.system).toContain('1080×1920')
    expect(req.system).not.toContain('Un logo qui se dessine')
    expect(req.user).toContain('Un logo qui se dessine')
    expect(req.user).toContain('#112233')
  })

  it("offers the page's pictures, by id in the scene and by words in the user turn", async () => {
    const html = '<script>window.render = function (t) {}</script>'
    const out = await server.composeFreeScene(llm({ html }), {
      brief: 'Ouverture',
      pictures: [{ id: 'hero1234', label: 'A rider at noon' }, { id: 'https://x.y/z', label: 'refused' }],
    })
    expect(out.scene.pictures).toEqual(['hero1234'])
    const req = asked.at(-1)
    expect(req.system).toContain('MOCKY_PICTURES')
    expect(req.user).toContain('0 — A rider at noon')
    expect(req.user).not.toContain('refused')
  })

  it('tells the model an OPENING is seen at its first frame, and only when it is one', async () => {
    // Two creative films made for real pages opened on an empty ground: the
    // films were there, and both pages read as having none.
    const html = '<script>window.render = function (t) {}</script>'
    await server.composeFreeScene(llm({ html }), { brief: 'Ouverture', opening: true })
    const open = asked.at(-1).system
    expect(open).toContain('THIS FILM OPENS A PAGE')
    expect(open).toMatch(/render\(0\) is already a FULL, FINISHED picture/)
    await server.composeFreeScene(llm({ html }), { brief: 'Ouverture' })
    expect(asked.at(-1).system).not.toContain('OPENS A PAGE')
    // Only a real true opens it: the route passes the body's value through.
    await server.composeFreeScene(llm({ html }), { brief: 'Ouverture', opening: 'yes' })
    expect(asked.at(-1).system).not.toContain('OPENS A PAGE')
    expect(server.freeSceneSystem('16:9', 8000, 0)).toBe(server.freeSceneSystem('16:9', 8000, 0, { opening: false }))
    // The third such film ended on a bare grey ground: the last still stays as the page scrolls on.
    expect(open).toMatch(/Its LAST frame is seen too/)
  })

  /**
   * Motion and Motion Ultra (2026-12-15). Asked for "creative films", three
   * real pages got two photographs with rectangles laid over them: the pictures
   * were offered and the prompt said to build with them. The user kept that
   * film under the name Motion and asked that Motion Ultra be DRAWN — so a
   * Motion Ultra film is never offered a picture, whatever the caller sends.
   */
  it('gives a Motion Ultra film no picture, on the server, whatever it was sent', async () => {
    const html = '<script>window.render = function (t) {}</script>'
    const pictures = [{ id: 'hero1234', label: 'A team at a desk' }]
    // Twelve seconds: the length the five shots were written for (a short film has three, below).
    const out = await server.composeFreeScene(llm({ html }), { brief: 'Ouverture', pictures, look: 'ultra', opening: true, durationMs: 12000 })
    const req = asked.at(-1)
    expect(out.scene.pictures).toBeUndefined()
    expect(req.system).not.toContain('MOCKY_PICTURES')
    expect(req.user).not.toContain('A team at a desk')
    expect(req.system).toContain('THIS IS A MOTION ULTRA FILM: entirely DRAWN')
    expect(req.system).toMatch(/People are never drawn/)
    for (const shot of ['WHOLE', 'PLAN', 'EXPLODED VIEW', 'DIVE', 'WHIP']) expect(req.system).toContain(shot)
    // It opens on the drawn object — there is no photograph to open on.
    expect(req.system).toMatch(/render\(0\) is already a FULL, FINISHED picture[^\n]*the object drawn whole with fill: 1, in its colours/)
    expect(req.system).not.toMatch(/one of the page's pictures filling the frame/)
    // Untitled, but an exploded view may name its parts.
    expect(req.system).toMatch(/The names of an exploded view's parts are the only words/)
    // The same call from the function itself, with a picture count somebody passed.
    expect(server.freeSceneSystem('16:9', 12000, 4, { look: 'ultra' })).not.toContain('MOCKY_PICTURES')
  })

  /**
   * A short film is not a long one played fast (2026-12-16). The opening of a
   * page is short on purpose, and Motion Ultra's five shots were written for
   * twelve seconds: under nine, the plan and the exploded view are one shot and
   * the dive is left out.
   */
  it('asks a short film for fewer shots, and a Motion Ultra one for three', () => {
    const short = server.freeSceneSystem('16:9', 7000, 0, { opening: true, look: 'ultra' })
    const long = server.freeSceneSystem('16:9', 12000, 0, { opening: true, look: 'ultra' })
    expect(short).toMatch(/At this length the film has THREE shots/)
    expect(short).toMatch(/No dive and no separate plan/)
    expect(short).not.toMatch(/a DIVE into one part until it is larger than the frame/)
    expect(short).toMatch(/Think in SHOTS, two or three of them at this length/)
    expect(long).toMatch(/a DIVE into one part until it is larger than the frame/)
    expect(long).toMatch(/Think in SHOTS, four to six of them/)
    expect(long).not.toMatch(/THREE shots/)
    // Both still open on the whole object, name the parts and end at rest.
    for (const system of [short, long]) for (const kept of ['WHOLE', 'EXPLODED VIEW', 'NAMED', 'at rest']) expect(system).toContain(kept)
    // The bound is one number, on both sides of it.
    expect(server.freeSceneSystem('16:9', server.FREE_SCENE_SHORT_MS, 0)).toMatch(/four to six of them/)
    expect(server.freeSceneSystem('16:9', server.FREE_SCENE_SHORT_MS - 1, 0)).toMatch(/two or three of them/)
  })

  /**
   * Three things a Motion Ultra film may draw (2026-12-16): an object, a town or
   * a landscape — the last two as a MODEL on its block of land, which the model
   * directs and never draws — and a diagram that is a way across that place,
   * the only kind Mocky still offers.
   */
  it('offers a Motion Ultra film an object, a town or a landscape, and a diagram that is drawn', () => {
    const long = server.freeSceneSystem('16:9', 12000, 0, { opening: true, look: 'ultra' })
    const short = server.freeSceneSystem('16:9', 7000, 0, { opening: true, look: 'ultra' })
    for (const system of [long, short]) {
      expect(system).toMatch(/Its subject is ONE of three, as the brief says — and when the brief names none, an object/)
      for (const drawn of ['Mocky.iso.figure', 'Mocky.diorama', 'dio.draw', 'dio.route', 'dio.label']) expect(system, drawn).toContain(drawn)
      for (const place of ['"bay"', '"city"', '"island"', '"falls"', '"mountain"', '"canyon"']) expect(system, place).toContain(place)
      expect(system).toMatch(/A DIAGRAM here is a WAY across the place/)
      expect(system).toMatch(/Never boxes joined by arrows/)
      // A place is built by the kit and directed by the model, which draws none of it.
      expect(system).toMatch(/A town or a landscape is NEVER drawn by you: no house, tree, hill, sky or wave of your own/)
      // Its camera turns, or the block is a still picture of a model.
      expect(system).toMatch(/its camera TURNS round it through the whole film/)
    }
    expect(long).toMatch(/A TOWN or a LANDSCAPE shows, each as a shot of its own: the block WHOLE and alive/)
    for (const move of ['its MAP', 'STANDING UP', 'APART in layers', 'the DIAGRAM', 'evening falling']) expect(long, move).toContain(move)
    // Short, each has its three shots in the one line, and the long lists are left out.
    expect(short).toMatch(/A TOWN or a LANDSCAPE: the block WHOLE and alive, the camera already turning round it; then ONE transformation/)
    expect(short).not.toMatch(/A TOWN or a LANDSCAPE shows/)
    // The kit is described to every scene; the list of shots only to a Motion Ultra one.
    const plain = server.freeSceneSystem('16:9', 12000, 0)
    expect(plain).toContain('Mocky.diorama')
    expect(plain).not.toMatch(/Its subject is ONE of three/)
  })

  it('gives a Motion film the page’s photographs, and none of Motion Ultra’s rules', async () => {
    const html = '<script>window.render = function (t) {}</script>'
    const pictures = [{ id: 'hero1234', label: 'A team at a desk' }]
    const out = await server.composeFreeScene(llm({ html }), { brief: 'Ouverture', pictures, look: 'motion', opening: true })
    const req = asked.at(-1)
    expect(out.scene.pictures).toEqual(['hero1234'])
    expect(req.system).toContain('MOCKY_PICTURES')
    expect(req.user).toContain('0 — A team at a desk')
    expect(req.system).not.toContain('MOTION ULTRA FILM')
    expect(req.system).toMatch(/one of the page's pictures filling the frame/)
    // A look nobody defined is no look: the scene is what it was before the two had names.
    await server.composeFreeScene(llm({ html }), { brief: 'Ouverture', pictures, look: 'cinema' })
    expect(asked.at(-1).system).toBe(server.freeSceneSystem('16:9', 6000, 1))
    expect(server.FREE_SCENE_LOOKS).toEqual(['motion', 'ultra'])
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
        imageLibrary: { fileExists: (id) => id === 'onDisk123', pendingAmong: () => [] },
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

  it('needs films, and since 2026-11-29 nothing more — the Libre list no longer gates it', async () => {
    libre = false
    expect((await post('/api/video/free/render', { scene })).status).toBe(202)
    enqueued = []
    enabled = false
    expect((await post('/api/video/free/compose', { brief: 'x' })).status).toBe(403)
    expect((await post('/api/video/free/render', { scene })).status).toBe(403)
    expect(enqueued).toEqual([])
  })

  it('queues a bounded scene, and nothing else', async () => {
    expect((await post('/api/video/free/render', { scene: { ...scene, durationMs: 90_000 } })).status).toBe(400)
    const res = await post('/api/video/free/render', { scene, projectId: 'p1', brief: 'Une scène' })
    expect(res.status).toBe(202)
    expect(enqueued).toEqual([{ userId: 'u1', free: { kind: 'free-scene', ...scene, aspectRatio: '16:9', outputFormat: 'mp4' }, projectId: 'p1', brief: 'Une scène' }])
  })

  it('refuses a picture that is not on disk before queuing anything', async () => {
    expect((await post('/api/video/free/render', { scene: { ...scene, pictures: ['missing99'] } })).status).toBe(404)
    expect(enqueued).toEqual([])
    expect((await post('/api/video/free/render', { scene: { ...scene, pictures: ['onDisk123'] } })).status).toBe(202)
    expect(enqueued[0].free.pictures).toEqual(['onDisk123'])
  })
})
