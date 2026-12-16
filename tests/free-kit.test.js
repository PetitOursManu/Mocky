import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import * as worker from '../worker/video/freeScene.js'
import { freePreviewDocument } from '../src/lib/video/free.ts'
import { freeSceneSystem } from '../server/video/free.js'
import { isoBounds, isoExplosion, isoOrder, isoSolids } from '../worker/video/remotion/blocks/iso.js'
import { ESPRESSO } from '../worker/video/remotion/blocks/isoFixtures.js'

/**
 * The free-scene kit (`worker/video/freeKit.js`): what a free scene finds in
 * `window.Mocky`. It exists because the first films came back "like a
 * PowerPoint 2010 presentation" — a model writing a canvas from nothing spends
 * itself on plumbing and has none of Mocky's drawings. These tests hold the
 * three promises it makes: it is THERE (film and preview), it is the SAME
 * figure as the rest of Mocky, and it is deterministic.
 */
const SOURCE = fs.readFileSync(new URL('../worker/video/freeKit.js', import.meta.url), 'utf8')
const load = () => {
  const win = {}
  new Function('window', SOURCE)(win)
  return win.Mocky
}

describe('the kit is in every free scene', () => {
  const scene = { html: '<script>window.render=function(){}</script>', durationMs: 3000, aspectRatio: '16:9' }

  it('is put in the film’s document before the model’s code', () => {
    const doc = worker.freeSceneDocument(scene)
    expect(doc).toContain('win.Mocky = M')
    expect(doc.indexOf('win.Mocky = M')).toBeLessThan(doc.indexOf(scene.html))
  })

  it('is put in the preview the same way, from the same file', () => {
    const doc = freePreviewDocument(scene)
    expect(doc).toContain(SOURCE.trim().slice(0, 200))
    expect(doc.indexOf('win.Mocky = M')).toBeLessThan(doc.indexOf(scene.html))
  })

  /**
   * The app's image excludes `worker/` (Remotion stays out of it), and the
   * preview imports the kit from there: the first push of this kit failed the
   * Docker build on exactly that import. One file is let back in, by name.
   */
  it('reaches the app’s Docker build, alone of the worker’s files', () => {
    const lines = fs.readFileSync(new URL('../.dockerignore', import.meta.url), 'utf8').split(/\r?\n/).map((l) => l.trim())
    const worker = lines.indexOf('worker')
    const kit = lines.indexOf('!worker/video/freeKit.js')
    expect(worker).toBeGreaterThanOrEqual(0)
    expect(kit).toBeGreaterThan(worker)
    expect(lines.filter((l) => l.startsWith('!worker'))).toEqual(['!worker/video/freeKit.js'])
  })

  it('can be inlined into a srcdoc: no backtick, no closing script tag', () => {
    expect(SOURCE).not.toContain('`')
    expect(SOURCE.toLowerCase()).not.toContain('</script')
  })
})

describe('what it offers', () => {
  const M = load()

  it('has the curves, the camera, the figure, the words and the effects the prompt names', () => {
    for (const name of ['seg', 'stagger', 'spring', 'noise', 'camera', 'shot', 'mix', 'clamp']) expect(typeof M[name], name).toBe('function')
    for (const name of ['outExpo', 'inOutExpo', 'outCubic', 'inOutCubic', 'outBack', 'outElastic', 'inOutSine', 'inExpo']) expect(typeof M.ease[name], name).toBe('function')
    expect(typeof M.iso.figure).toBe('function')
    expect(typeof M.text.reveal).toBe('function')
    for (const name of ['vignette', 'grain', 'sweep', 'blur']) expect(typeof M.fx[name], name).toBe('function')
  })

  it('has every Mocky.… and fig.… the prompt teaches', () => {
    const prompt = freeSceneSystem('16:9', 12000, 0)
    const named = new Set(prompt.match(/Mocky(\.[a-zA-Z]+)+(?=\()/g))
    expect(named.size).toBeGreaterThan(8)
    for (const path of named) {
      const v = path.split('.').slice(1).reduce((o, k) => (o == null ? o : o[k]), M)
      expect(typeof v, path).toBe('function')
    }
    const fig = M.iso.figure(ESPRESSO)
    for (const name of new Set([...prompt.matchAll(/fig\.([a-zA-Z]+)\(/g)].map((m) => m[1]))) expect(typeof fig[name], 'fig.' + name).toBe('function')
  })

  it('lands its curves where they say: 0 at the start, 1 at the end', () => {
    for (const [name, f] of Object.entries(M.ease)) {
      expect(f(0), name).toBeCloseTo(0, 6)
      expect(f(1), name).toBeCloseTo(1, 6)
    }
    expect(M.spring(0)).toBe(0)
    expect(M.spring(1)).toBe(1)
    // A spring overshoots on its way: that is the weight.
    expect(Math.max(...Array.from({ length: 50 }, (_, i) => M.spring(i / 50, 0.4)))).toBeGreaterThan(1)
  })

  /** One document, one film: the same input draws the same frame. */
  it('reads no die and no clock', () => {
    const code = SOURCE.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
    expect(code).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now/)
    expect(M.noise(3.7, 2)).toBe(load().noise(3.7, 2))
  })
})

describe('the figure is Mocky’s own', () => {
  const M = load()

  /** The same solids, the same order, the same exploded view as the film blocks and the page. */
  it('reads, orders and explodes the espresso machine exactly as the isoFigure block does', () => {
    const mine = M.iso._solids(ESPRESSO.solids)
    const theirs = isoSolids(ESPRESSO)
    expect(mine.length).toBe(theirs.length)
    const a = mine.map((s) => M.iso._bounds(s))
    const b = theirs.map((s) => isoBounds(s))
    expect(a).toEqual(b)
    expect(M.iso._order(a)).toEqual(isoOrder(b))
    // The kit's exploded view keeps the block's ranking and directions; its step
    // is the block's ISO_STEP_SHARE.
    const ka = M.iso._explosion(mine, ESPRESSO.parts)
    const kb = isoExplosion(theirs, ESPRESSO.parts)
    expect(Object.keys(ka).sort()).toEqual(Object.keys(kb).sort())
    for (const id of Object.keys(kb)) expect(ka[id].map((v) => Math.round(v * 1000))).toEqual(kb[id].map((v) => Math.round(v * 1000)))
  })

  it('aims a camera at a part, and moves the aim with the part', () => {
    const fig = M.iso.figure(ESPRESSO)
    const shut = fig.point('lever', { at: [960, 540], size: 900, spread: 0 })
    const open = fig.point('lever', { at: [960, 540], size: 900, spread: 1 })
    expect(open[1]).toBeLessThan(shut[1]) // the lever leaves upwards
  })
})

/**
 * The café film (2026-12-15): every push-in aimed at fig.point — a part's TOP —
 * so the grinder sank and its base left the frame while the upper half stayed
 * empty. fig.box, Mocky.shot and the camera's 'keep' are the answer; these
 * tests hold what they promise, through the transform the camera really sets.
 */
describe('a camera that keeps its subject', () => {
  const M = load()
  const W = 1920
  const H = 1080
  const AT = [960, 560]
  const SIZE = 860
  const fig = M.iso.figure(ESPRESSO)
  const aim = (cam) => {
    let m = null
    const ctx = { setTransform: (a, b, c, d, e, f) => { m = [a, b, c, d, e, f] } }
    const used = M.camera(ctx, W, H, cam)
    return { used, at: (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]] }
  }

  it('knows the rect each part covers, and the whole figure covers them all', () => {
    const whole = fig.box(null, { at: AT, size: SIZE, spread: 0 })
    for (const p of ESPRESSO.parts) {
      const r = fig.box(p.id, { at: AT, size: SIZE, spread: 0 })
      expect(r.x0).toBeGreaterThanOrEqual(whole.x0)
      expect(r.y0).toBeGreaterThanOrEqual(whole.y0)
      expect(r.x1).toBeLessThanOrEqual(whole.x1)
      expect(r.y1).toBeLessThanOrEqual(whole.y1)
    }
    // fig.point, the TOP of a part, is at the top of that part's rect.
    const lever = fig.box('lever', { at: AT, size: SIZE, spread: 0 })
    const top = fig.point('lever', { at: AT, size: SIZE, spread: 0 })
    expect(top[1]).toBeLessThan((lever.y0 + lever.y1) / 2)
    expect(fig.box('nothing-of-that-name', { at: AT, size: SIZE })).toBe(null)
  })

  it('slides so the whole object stays in the frame, when it fits at that zoom', () => {
    const box = fig.box(null, { at: AT, size: SIZE, spread: 0 })
    const top = fig.point('lever', { at: AT, size: SIZE, spread: 0 })
    const zoom = 0.9 * H / (box.y1 - box.y0) // it fits, barely
    const free = aim({ x: top[0], y: top[1], zoom })
    expect(free.at(box.x1, box.y1)[1]).toBeGreaterThan(H) // aimed at a top: the base is cut
    const kept = aim({ x: top[0], y: top[1], zoom, keep: box, margin: 20 })
    for (const [x, y] of [[box.x0, box.y0], [box.x1, box.y1]]) {
      const [sx, sy] = kept.at(x, y)
      expect(sx).toBeGreaterThanOrEqual(20 - 1e-6)
      expect(sx).toBeLessThanOrEqual(W - 20 + 1e-6)
      expect(sy).toBeGreaterThanOrEqual(20 - 1e-6)
      expect(sy).toBeLessThanOrEqual(H - 20 + 1e-6)
    }
    expect(kept.used.zoom).toBe(zoom) // it slides; it never zooms
  })

  it('keeps the frame ON the object in a close-up, and crosses between the two without a jump', () => {
    const box = fig.box(null, { at: AT, size: SIZE, spread: 0 })
    const top = fig.point('lever', { at: AT, size: SIZE, spread: 0 })
    const close = aim({ x: top[0], y: top[1] - 400, zoom: 4, keep: box, margin: 0 })
    expect(close.at(0, box.y0)[1]).toBeLessThanOrEqual(1e-6) // no void above the object
    let last = null
    for (let z = 0.6; z <= 4; z += 0.01) {
      const y = aim({ x: top[0], y: top[1], zoom: z, keep: box }).used.y
      if (last !== null) expect(Math.abs(y - last)).toBeLessThan(8)
      last = y
    }
  })

  it('frames a rect: filled to the share asked, its middle where asked', () => {
    const part = fig.box('filter', { at: AT, size: SIZE, spread: 0 })
    const s = M.shot(part, W, H, { fill: 0.9 })
    const v = aim(s)
    const [x0, y0] = v.at(part.x0, part.y0)
    const [x1, y1] = v.at(part.x1, part.y1)
    expect(Math.max((x1 - x0) / W, (y1 - y0) / H)).toBeCloseTo(0.9, 6)
    expect((x0 + x1) / 2).toBeCloseTo(W / 2, 6)
    const aside = aim(M.shot(part, W, H, { place: [0.62, 0.5] }))
    expect((aside.at(part.x0, 0)[0] + aside.at(part.x1, 0)[0]) / 2).toBeCloseTo(W * 0.62, 6)
    expect(M.shot(null, W, H)).toEqual({ x: W / 2, y: H / 2, zoom: 1 })
  })
})

/**
 * What the kit gained from the second film made by hand (2026-12-15): the
 * opening of a page about a project tool, drawn — a desk under a wall of sticky
 * notes. The first version of it was grey, because the four tones are mixtures
 * of the ground and the ink; its camera was mixed field by field; and the
 * figure wrote over the alpha it was given.
 */
describe('what a film in colour needs', () => {
  const M = load()
  /* A canvas that records what was painted, and with which alpha. */
  const recorder = () => {
    const painted = []
    const ctx = {
      globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1, filter: 'none',
      save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, setLineDash() {},
      createLinearGradient: () => ({ addColorStop() {} }),
      fill() { painted.push({ fill: this.fillStyle, alpha: this.globalAlpha }) },
      stroke() { painted.push({ stroke: this.strokeStyle, alpha: this.globalAlpha }) },
    }
    return { ctx, painted }
  }
  const look = { at: [500, 500], size: 600, ground: '#f6f2ea', ink: '#16140f', accent: '#ff5a3c' }

  it('paints a solid in a colour of its own, shaded like the rest', () => {
    const fig = M.iso.figure({ solids: [{ k: 'box', x: 0, y: 0, z: 0, w: 10, d: 10, h: 10, tone: '#C99A5B' }] })
    const { ctx, painted } = recorder()
    fig.draw(ctx, look)
    const fills = painted.map((p) => p.fill).filter((f) => typeof f === 'string' && f.startsWith('#'))
    // The face turned to the viewer is the colour itself; the others are it, lit and shaded.
    expect(fills).toContain('#c99a5b')
    expect(new Set(fills).size).toBeGreaterThan(2)
    for (const f of fills) expect(f).toMatch(/^#[0-9a-f]{6}$/)
  })

  it('draws anything that is not a colour as the body, never as a broken paint', () => {
    for (const tone of ['red', 'url(#x)', '#12', 'rgb(1,2,3)', '#ggg']) {
      const { ctx, painted } = recorder()
      M.iso.figure({ solids: [{ k: 'box', x: 0, y: 0, z: 0, w: 10, d: 10, h: 10, tone }] }).draw(ctx, look)
      const body = recorder()
      M.iso.figure({ solids: [{ k: 'box', x: 0, y: 0, z: 0, w: 10, d: 10, h: 10 }] }).draw(body.ctx, look)
      // The paints as text: a gradient is a new object on every draw.
      const said = (list) => list.map((p) => [String(p.fill ?? p.stroke), p.alpha])
      expect(said(painted), tone).toEqual(said(body.painted))
    }
  })

  // Written over, the alpha made a motion streak five opaque copies of the object.
  it('keeps the alpha it is given, and multiplies its own through it', () => {
    const fig = M.iso.figure({ solids: [{ k: 'box', x: 0, y: 0, z: 0, w: 10, d: 10, h: 10 }, { k: 'cyl', x: 20, y: 0, z: 0, w: 6, h: 8 }] })
    const full = recorder()
    fig.draw(full.ctx, look)
    const faint = recorder()
    faint.ctx.globalAlpha = 0.25
    fig.draw(faint.ctx, look)
    expect(faint.painted).toHaveLength(full.painted.length)
    faint.painted.forEach((p, i) => expect(p.alpha).toBeCloseTo(full.painted[i].alpha * 0.25, 10))
  })

  /**
   * The first Motion Ultra film a model wrote read fig.point as { x, y }: every
   * coordinate after it was NaN, a canvas ignores NaN in silence, and the film
   * lost its plan and the names of its parts with no error anywhere.
   */
  it('gives and takes a point either way: [x, y] or { x, y }', () => {
    const fig = M.iso.figure({ solids: [{ k: 'box', x: 0, y: 0, z: 0, w: 10, d: 10, h: 10, part: 'a' }], parts: [{ id: 'a', away: '+z' }] })
    const p = fig.point('a', { at: [500, 400], size: 300 })
    expect([p.x, p.y]).toEqual([p[0], p[1]])
    expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true)
    // Still the two numbers it always was, for a caller that spreads or serialises it.
    expect(JSON.parse(JSON.stringify(p))).toEqual([p[0], p[1]])
    expect(fig.point('a', { at: { x: 500, y: 400 }, size: 300 })).toEqual(p)
    expect(fig.box('a', { at: { x: 500, y: 400 }, size: 300 })).toEqual(fig.box('a', { at: [500, 400], size: 300 }))
    const rect = { x0: 0, y0: 0, x1: 100, y1: 100 }
    expect(M.shot(rect, 1920, 1080, { place: { x: 0.6, y: 0.5 } })).toEqual(M.shot(rect, 1920, 1080, { place: [0.6, 0.5] }))
    // Something that is no point at all is the default place, never NaN.
    expect(M.shot(rect, 1920, 1080, { place: 'left' })).toEqual(M.shot(rect, 1920, 1080))
  })

  // A plan nobody can see: on a night ground the edges of a drained object were its quiet edge colour.
  it('draws a line drawing in the full ink, and a solid object in its quiet edges', () => {
    const fig = M.iso.figure({ solids: [{ k: 'box', x: 0, y: 0, z: 0, w: 10, d: 10, h: 10 }] })
    const night = { at: [500, 500], size: 600, ground: '#1d2433', ink: '#f6f2ea', accent: '#ffd84a' }
    const strokes = (fill) => {
      const { ctx, painted } = recorder()
      fig.draw(ctx, { ...night, fill, finish: 0 })
      return painted.map((p) => p.stroke).filter(Boolean)
    }
    expect(strokes(0)).toContain('#f6f2ea')
    expect(strokes(1)).not.toContain('#f6f2ea')
    // A colour the scene chose for its lines is the scene's.
    const { ctx, painted } = recorder()
    fig.draw(ctx, { ...night, fill: 0, finish: 0, line: '#ffd84a' })
    expect(painted.map((p) => p.stroke).filter(Boolean)).toContain('#ffd84a')
  })

  it('moves a camera from one shot to the next, the zoom by ratio', () => {
    const a = { x: 0, y: 100, zoom: 1 }
    const b = { x: 400, y: 300, zoom: 16 }
    expect(M.between(a, b, 0)).toMatchObject(a)
    expect(M.between(a, b, 1)).toMatchObject(b)
    // Halfway through a push from 1 to 16 the frame is four times closer, not eight and a half.
    expect(M.between(a, b, 0.5)).toMatchObject({ x: 200, y: 200, zoom: 4 })
    // Outside the window it holds the ends, and a shot with no zoom is at 1.
    expect(M.between(a, b, 3)).toMatchObject(b)
    expect(M.between({ x: 1, y: 2 }, { x: 1, y: 2 }, 0.5)).toMatchObject({ x: 1, y: 2, zoom: 1 })
  })
})

describe('the worked examples', () => {
  /** The film that answered "make it creative", kept as the reference a scene is measured against. */
  it('is a scene the worker accepts, and it uses the kit', () => {
    const html = fs.readFileSync(new URL('../worker/video/freeExamples/espresso.html', import.meta.url), 'utf8')
    const v = worker.validateFreeScene({ scene: { kind: 'free-scene', html, durationMs: 14000, aspectRatio: '16:9' } })
    expect(v.ok, v.message).toBe(true)
    expect(html).toContain('iso.figure')
    expect(html).toContain('window.render')
  })

  /**
   * The Motion Ultra film made by hand before the prompt was written — the
   * opening of a page, which the espresso film is not: it opens full, carries no
   * title, and is the list of shots `freeSceneSystem` asks a Motion Ultra film for.
   */
  it('has an opening made the Motion Ultra way: drawn, in colour, no photograph', () => {
    const html = fs.readFileSync(new URL('../worker/video/freeExamples/atelier.html', import.meta.url), 'utf8')
    const v = worker.validateFreeScene({ scene: { kind: 'free-scene', html, durationMs: 12000, aspectRatio: '16:9' } })
    expect(v.ok, v.message).toBe(true)
    expect(html).toContain('iso.figure')
    expect(html).not.toContain('MOCKY_PICTURES')
    for (const used of ['K.between', 'K.shot', 'fig.box', 'spread:']) expect(html, used).toContain(used)
    // Colours of its own, which the four tones cannot give.
    expect(html).toMatch(/tone: (OAK|YELLOW|CORAL|GREEN)/)
  })
})
