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

/**
 * A place as a model on its block (2026-12-16). A Motion Ultra film had one
 * thing to draw — an object — and the user asked for the towns and the
 * landscapes. The first answer was a town on a grid and a landscape of ridges
 * one behind another, and it was refused the same day: what they meant was the
 * miniature of a place, a block of land a camera turns round. So the model
 * names a PLACE and directs a view; every house, tree and wave is drawn here,
 * and its detail does not depend on who wrote the scene.
 */
describe('a town or a landscape is a model on its block', () => {
  const M = load()
  const W = 1920, H = 1080
  /* A canvas that accepts anything and remembers what was painted and written. */
  const canvas = () => {
    const log = { fills: [], strokes: [], texts: [], calls: [] }
    const state = { globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', filter: 'none' }
    const gradient = () => ({ addColorStop() {} })
    const ctx = new Proxy(state, {
      get(target, key) {
        if (key in target) return target[key]
        if (key === 'createLinearGradient' || key === 'createRadialGradient') return gradient
        if (key === 'measureText') return (text) => ({ width: String(text).length * 10 })
        return (...args) => {
          log.calls.push(key)
          if (key === 'fill' || key === 'fillRect') log.fills.push(String(target.fillStyle))
          if (key === 'stroke') log.strokes.push(String(target.strokeStyle))
          if (key === 'fillText') log.texts.push(String(args[0]))
        }
      },
      set(target, key, value) { target[key] = value; return true },
    })
    return { ctx, log }
  }
  const painted = (dio, view) => { const c = canvas(); dio.draw(c.ctx, W, H, view); return c.log }
  const PAPER = 'rgb(243,238,228)', LIT = 'rgba(255,214,130'

  it('builds each of its places from one word, the same on every frame', () => {
    expect(M.diorama.places).toEqual(['falls', 'bay', 'mountain', 'island', 'city', 'canyon'])
    for (const place of M.diorama.places) {
      const one = M.diorama({ place, seed: 4 }), two = M.diorama({ place, seed: 4 })
      expect(one.place, place).toBe(place)
      expect(one.places, place).toEqual(two.places)
      const a = painted(one, { yaw: 30, t: 1.2 }), b = painted(two, { yaw: 30, t: 1.2 })
      expect(a.calls.length, place).toBeGreaterThan(8000)
      expect(a.fills, place).toEqual(b.fills)
    }
    // A place nobody drew is the first one, never an empty block.
    expect(M.diorama({ place: 'moon' }).place).toBe('falls')
    expect(M.diorama().places.length).toBeGreaterThan(2)
  })

  it('is alive: the same view a second later is another picture', () => {
    const dio = M.diorama({ place: 'falls' })
    expect(painted(dio, { yaw: 30, t: 0 }).fills).not.toEqual(painted(dio, { yaw: 30, t: 1 }).fills)
  })

  it('turns: a place on the left is on the right from the other side', () => {
    const dio = M.diorama({ place: 'bay' })
    const left = dio.point(W, H, { yaw: 0, pitch: 90, rise: 0 }, [0.2, 0.5]), right = dio.point(W, H, { yaw: 180, pitch: 90, rise: 0 }, [0.2, 0.5])
    expect(left.x).toBeLessThan(W / 2)
    expect(right.x).toBeGreaterThan(W / 2)
    expect(left.x + right.x).toBeCloseTo(W, 3)
    // A point reads both ways, like every point of the kit.
    expect(left[0]).toBe(left.x)
    expect(left[1]).toBe(left.y)
  })

  it('lies down into its map: seen from above with no relief, a place is where the plan puts it', () => {
    const dio = M.diorama({ place: 'mountain' })
    const map = { yaw: 0, pitch: 90, rise: 0 }
    const a = dio.point(W, H, map, [0.25, 0.5]), b = dio.point(W, H, map, [0.75, 0.5]), c = dio.point(W, H, map, [0.5, 0.25])
    expect(a.y).toBeCloseTo(b.y, 3)
    expect(b.x - a.x).toBeCloseTo(2 * (dio.point(W, H, map, [0.5, 0.5]).y - c.y), 3)
    // Standing up, the summit goes up the frame and the plan does not.
    const flat = dio.point(W, H, { yaw: 30, pitch: 40, rise: 0 }, 'peak'), tall = dio.point(W, H, { yaw: 30, pitch: 40, rise: 1 }, 'peak')
    expect(tall.y).toBeLessThan(flat.y - 20)
  })

  it('drains to paper and comes back: fill 0 is the plan, drawn in lines', () => {
    const dio = M.diorama({ place: 'falls' })
    const plan = painted(dio, { yaw: 0, pitch: 90, rise: 0, fill: 0, grow: 0 }), full = painted(dio, { yaw: 0, pitch: 90 })
    expect(plan.fills.filter((f) => f === PAPER).length).toBeGreaterThan(5000)
    expect(full.fills.filter((f) => f === PAPER).length).toBe(0)
    // The contour lines are the plan's, and they trace themselves.
    const lines = (view) => painted(dio, view).calls.filter((c) => c === 'lineTo').length
    expect(lines({ pitch: 90, rise: 0, fill: 0, grow: 0, draw: 1 })).toBeGreaterThan(lines({ pitch: 90, rise: 0, fill: 0, grow: 0, draw: 0.2 }))
  })

  it('grows its woods and its houses: nothing stands at 0, everything at 1', () => {
    const dio = M.diorama({ place: 'bay' })
    const arcs = (view) => painted(dio, view).calls.filter((c) => c === 'arc' || c === 'ellipse').length
    expect(arcs({ grow: 0 })).toBeLessThan(arcs({ grow: 1 }) / 4)
    expect(arcs({ grow: 0.5 })).toBeGreaterThan(arcs({ grow: 0 }))
    expect(arcs({ grow: 0.5 })).toBeLessThan(arcs({ grow: 1 }))
  })

  it('lights its windows when the evening comes, and only then', () => {
    const dio = M.diorama({ place: 'city' })
    const lit = (view) => painted(dio, view).fills.filter((f) => f.startsWith(LIT)).length
    // From close enough for a window to be worth drawing.
    expect(lit({ zoom: 2, night: 0 })).toBe(0)
    expect(lit({ zoom: 2, night: 1 })).toBeGreaterThan(100)
  })

  it('comes apart in layers, each higher than the one under it', () => {
    const dio = M.diorama({ place: 'bay' })
    expect(dio.lifts).toHaveLength(4)
    for (let n = 1; n < 4; n++) expect(dio.lifts[n]).toBeGreaterThan(dio.lifts[n - 1])
    const view = { yaw: 30, lift: 1 }
    const ground = dio.point(W, H, view, [0.5, 0.5]), trees = dio.point(W, H, view, [0.5, 0.5], dio.lifts[3])
    expect(trees.y).toBeLessThan(ground.y - 100)
    // Apart, it is painted layer by layer — the trees last, over everything: the order changes, and nothing is added.
    const apart = painted(dio, view).fills, whole = painted(dio, { yaw: 30 }).fills
    expect(apart).toHaveLength(whole.length)
    expect(apart).not.toEqual(whole)
  })

  it('traces a way across it, stop after stop, with something riding it', () => {
    const dio = M.diorama({ place: 'bay' })
    // A colour nothing else on the block has, so what is counted is the way.
    const way = dio.route([[0.68, 0.76], [0.6, 0.62], 'piazza', 'church'], { color: '#12AB34' })
    expect(way.stops[0]).toBe(0)
    expect(way.stops[3]).toBe(1)
    for (let i = 1; i < way.stops.length; i++) expect(way.stops[i]).toBeGreaterThan(way.stops[i - 1])
    const start = way.at(0), end = way.at(1)
    expect([start.u, start.v].map((n) => +n.toFixed(2))).toEqual([0.68, 0.76])
    // A stop that is a building is reached at its door, not inside its walls.
    expect(Math.hypot(end.u - dio.places.find((p) => p.id === 'church').u, end.v - dio.places.find((p) => p.id === 'church').v)).toBeLessThan(0.1)
    const accent = (view) => { const l = painted(dio, view); return l.fills.filter((f) => f === 'rgb(18,171,52)').length + l.strokes.filter((f) => f === 'rgb(18,171,52)').length }
    // It is drawn only when the view lists it, and as far as it has got.
    expect(accent({ yaw: 40 })).toBe(0)
    expect(accent({ yaw: 40, routes: [{ route: way, progress: 0.4 }] })).toBeGreaterThan(5)
    expect(accent({ yaw: 40, routes: [{ route: way, progress: 1 }] })).toBeGreaterThan(accent({ yaw: 40, routes: [{ route: way, progress: 0.4 }] }))
    // With no places, the place's own way — one that winds — and n stops spread along it.
    for (const place of M.diorama.places) {
      const own = M.diorama({ place }).route(null)
      expect(own.length, place).toBeGreaterThan(30)
      expect(own.even(4)).toEqual([0, 1 / 3, 2 / 3, 1])
      const from = own.at(0), to = own.at(1)
      // Never one straight bar from end to end — a harbour's crossing is the straightest of the six.
      expect(Math.hypot(from.x - to.x, from.y - to.y), place).toBeLessThan(own.length * 0.99)
    }
    // A way is a street whatever width it is asked for, and a colour that is not one is the accent.
    expect(dio.route(null, { width: 40 }).rb.width).toBeLessThanOrEqual(3.4)
    expect(dio.route(null, { width: 0.01 }).rb.width).toBeGreaterThanOrEqual(1.6)
    expect(dio.route(null, { color: 'red' }).rb.color).toBeNull()
    // A rider is one more thing painted, wherever the way has got to.
    const calls = (routes) => painted(dio, { yaw: 40, routes }).calls.length
    expect(calls([{ route: way, progress: 0.9, rider: true }])).toBeGreaterThan(calls([{ route: way, progress: 0.9 }]))
    expect(calls([{ route: way, progress: 0.1, rider: true }])).toBeGreaterThan(calls([{ route: way, progress: 0.1 }]))
  })

  it('leads a way by the streets and the paths, through no building', () => {
    // The verdict on the first ways (2026-12-16): straight from stop to stop, and every house on them made room — a band razed through the town.
    const inside = (b, x, y) => { const cr = Math.cos(b.rot), sr = Math.sin(b.rot), lx = (x - b.x) * cr + (y - b.y) * sr, ly = -(x - b.x) * sr + (y - b.y) * cr; return Math.abs(lx) < b.w / 2 && Math.abs(ly) < b.d / 2 }
    const along = (way, each) => { for (let k = 0; k <= 400; k++) each(way.at(k / 400), k) }
    for (const [place, stops] of [['city', ['works', 'tower', 'hall', 'market', 'park', 'towers']], ['bay', ['piazza', 'church', 'hill', 'fort', 'light']], ['island', ['port', 'beach', 'mill', 'hill', 'light']]]) {
      const dio = M.diorama({ place }), houses = dio._objs.filter((o) => o.t === 'b' && !o.on)
      for (const way of [dio.route(stops), dio.route(null)]) along(way, (p, k) => { for (const b of houses) expect(inside(b, p.x, p.y), place + ' at ' + k).toBe(false) })
      // No house made room for either: a way along a street took the houses of both its sides.
      expect(houses.filter((b) => b.off), place).toHaveLength(0)
    }
    // To the other bank it takes a bridge, rides its deck, and something riding it stays a bus.
    const city = M.diorama({ place: 'city' }), over = city.route(['tower', 'hall'])
    let wet = 0
    along(over, (p) => { if (city._wet(p.x, p.y)) { wet++; expect(p.deck).toBe(true); expect(p.z).toBeGreaterThan(city._height(p.x, p.y) + 1) } })
    expect(wet).toBeGreaterThan(3)
    // A way by the streets is longer than the line between its ends.
    const from = over.at(0), to = over.at(1)
    expect(over.length).toBeGreaterThan(Math.hypot(from.x - to.x, from.y - to.y) * 1.15)
    // The street it runs on is painted cell by cell, some of it after the way: it paints the way back, inside its own outline.
    expect(painted(city, { yaw: 40, routes: [{ route: over, progress: 1 }] }).calls).toContain('clip')
    expect(painted(city, { yaw: 40 }).calls).not.toContain('clip')
    // Asked for twice it is the same way, a place nobody built is no stop, and with no stop left it is the place's own.
    expect(city.route(['tower', 'hall'])).toBe(over)
    expect(city.route(['tower', 'nulle-part', 'hall'])).toBe(over)
    expect(city.route(['nulle-part'])).toBe(city.route(null))
    // A point given in the middle of a block of houses is reached at the street beside it.
    const yard = city._objs.find((o) => o.t === 'b' && o.as === 'block'), court = city.route(['hall', [yard.x / 100, yard.y / 100]])
    expect(inside(yard, court.at(1).x, court.at(1).y)).toBe(false)
    expect(city._objs.filter((o) => o.t === 'b' && o.off)).toHaveLength(0)
    // Off the roads a slope costs, on land and on water alike: no way up a mountain by its torrent, or up a gorge by its falls.
    const mountain = M.diorama({ place: 'mountain' })
    along(mountain.route(['woods', 'peak']), (p, k) => expect(mountain._wet(p.x, p.y), 'mountain at ' + k).toBe(false))
    // Two places are a way now, and never one straight bar.
    const two = M.diorama({ place: 'falls' }).route(['village', 'lake'])
    expect(two.length).toBeGreaterThan(Math.hypot(two.at(0).x - two.at(1).x, two.at(0).y - two.at(1).y) * 1.05)
  })

  it('names a place with a flat label, and writes nothing before its time', () => {
    const dio = M.diorama({ place: 'falls' })
    const view = { yaw: 40, zoom: 2, at: 'pool' }
    const said = canvas()
    dio.label(said.ctx, W, H, view, 'falls', 'Cascade', { number: 1, progress: 1 })
    expect(said.log.texts).toEqual(['1', 'Cascade'])
    const silent = canvas()
    dio.label(silent.ctx, W, H, view, 'falls', 'Cascade', { progress: 0 })
    expect(silent.log.calls).toHaveLength(0)
    // Words stay flat whatever the camera does: the label resets the transform before it writes.
    expect(said.log.calls.indexOf('setTransform')).toBeLessThan(said.log.calls.indexOf('fillText'))
  })

  it('takes the places a page names, and keeps them on the block', () => {
    const dio = M.diorama({ place: 'city', landmarks: [
      { id: 'atelier', kind: 'hall', at: [0.7, 0.75] },
      { id: 'depot', kind: 'warehouse', at: [0.3, 0.2] },
      { id: 'loin', kind: 'tower', at: [4, -2] },
      { kind: 'cabin', at: [0.2, 0.8] },
      { id: 'rien' },
    ] })
    const ids = dio.places.map((p) => p.id)
    for (const id of ['atelier', 'depot', 'loin', 'place4']) expect(ids, id).toContain(id)
    expect(ids).not.toContain('rien')
    const far = dio.places.find((p) => p.id === 'loin')
    for (const n of [far.u, far.v]) { expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(1) }
    // Eight at most, whatever a model lists.
    const many = M.diorama({ place: 'bay', landmarks: Array.from({ length: 20 }, (_, i) => ({ id: 'p' + i, kind: 'spot', at: [0.1 + i * 0.03, 0.2] })) })
    expect(many.places.filter((p) => /^p\d+$/.test(p.id))).toHaveLength(8)
    expect(M.diorama.landmarks).toEqual(['church', 'hall', 'tower', 'lighthouse', 'mill', 'fort', 'market', 'cabin', 'spot'])
    // A mill is a round tower with sails, a fort has battlements, a market its stalls: each kind is its own building.
    const kinds = M.diorama({ place: 'falls', landmarks: [{ id: 'm', kind: 'mill', at: [0.3, 0.3] }, { id: 'f', kind: 'fort', at: [0.72, 0.78] }, { id: 'k', kind: 'market', at: [0.7, 0.3] }] })
    expect(kinds._objs.some((o) => o.t === 'c' && o.sails !== undefined)).toBe(true)
    expect(kinds._objs.some((o) => o.t === 'b' && o.crenel)).toBe(true)
    expect(kinds._objs.filter((o) => o.t === 'p' && o.k === 'stall').length).toBeGreaterThan(2)
    // What made room for a landmark took what stood on it along: no storey is left in the air.
    for (const o of dio._objs.concat(kinds._objs)) if (o.on) expect(dio._objs.includes(o.on) || kinds._objs.includes(o.on)).toBe(true)
  })

  it('builds a town in quarters, no two houses alike', () => {
    // The verdict on the first towns (2026-12-16): one house and one list of beiges, three hundred times.
    for (const [place, colours, cuts] of [['bay', 10, 3], ['city', 14, 5], ['island', 6, 2]]) {
      const dio = M.diorama({ place }), houses = dio._objs.filter((o) => o.t === 'b')
      expect(new Set(houses.map((b) => b.wall.join())).size, place + ' walls').toBeGreaterThanOrEqual(colours)
      expect(new Set(houses.map((b) => b.roofc.join())).size, place + ' roofs').toBeGreaterThanOrEqual(4)
      expect(new Set(houses.map((b) => b.roof)).size, place + ' roof shapes').toBeGreaterThanOrEqual(4)
      expect(new Set(houses.map((b) => b.as).filter(Boolean)).size, place + ' cuts').toBeGreaterThanOrEqual(cuts)
      // Heights too: a street of one height is a wall.
      const hs = houses.map((b) => b.h)
      expect(Math.max(...hs) / Math.min(...hs), place + ' heights').toBeGreaterThan(2)
      // A house is never painted as the one built just before it.
      const row = houses.filter((b) => b.as && !b.on)
      const same = row.filter((b, i) => i && b.wall === row[i - 1].wall).length
      expect(same / row.length, place + ' neighbours').toBeLessThan(0.03)
      // Round things and small things: a lighthouse or a mill, parasols on dry ground.
      expect(dio._objs.some((o) => o.t === 'c'), place + ' round').toBe(true)
      const props = dio._objs.filter((o) => o.t === 'p')
      expect(props.length, place + ' props').toBeGreaterThan(6)
      for (const p of props) expect(dio._wet(p.x, p.y), place).toBe(false)
    }
    // A storey set back on another stands on its walls, and is drawn with it.
    const city = M.diorama({ place: 'city' }), upper = city._objs.filter((o) => o.on)
    expect(upper.length).toBeGreaterThan(0)
    for (const u of upper) { expect(u.z1).toBeCloseTo(u.on.z1 + u.on.h + (u.up || 0), 6); expect([u.x0, u.x1, u.y0, u.y1]).toEqual([u.on.x0, u.on.x1, u.on.y0, u.on.y1]) }
    // The lighthouse is round, and its lamp turns at night.
    const bay = M.diorama({ place: 'bay' })
    expect(bay._objs.some((o) => o.t === 'c' && o.lantern)).toBe(true)
    expect(painted(bay, { yaw: 30, night: 1, t: 0 }).fills).not.toEqual(painted(bay, { yaw: 30, night: 1, t: 1.5 }).fills)
  })

  it('keeps a wall in the light from every side: the left of the frame is its sun', () => {
    // Lit by a sun fixed over the land, both walls a camera could see were in shade for half of the turn, and a town was brown from there.
    const dio = M.diorama({ place: 'canyon', landmarks: [{ id: 'c', kind: 'cabin', at: [0.86, 0.5] }] })
    const wall = dio._objs.find((o) => o.as === 'cabin' && o.keep).wall
    // How strongly a fill paints that wall's colour, when it is that colour at all: read off the green, checked on the two others.
    const strength = (fill) => {
      const m = /^rgb\((\d+),(\d+),(\d+)\)$/.exec(fill)
      if (!m) return 0
      const k = +m[2] / wall[1]
      return [1, 3].every((i) => Math.abs(+m[i] - Math.min(255, wall[i - 1] * k)) < 3) ? k : 0
    }
    for (const yaw of [30, 120, 210, 300]) expect(Math.max(...painted(dio, { yaw, zoom: 2.4, at: 'c' }).fills.map(strength)), 'yaw ' + yaw).toBeGreaterThan(0.95)
  })

  it('goes from one view to the next the short way round', () => {
    const dio = M.diorama({ place: 'bay' })
    const mid = dio.between({ yaw: 350, zoom: 1, at: 'church' }, { yaw: 10, zoom: 2, at: [0.5, 0.5] }, 0.5)
    expect(((mid.yaw % 360) + 360) % 360).toBeCloseTo(0, 5)
    expect(mid.zoom).toBeCloseTo(1.5, 5)
    const church = dio.places.find((p) => p.id === 'church')
    expect(mid.at[0]).toBeCloseTo((church.u + 0.5) / 2, 5)
    expect(dio.between({ yaw: 0 }, { yaw: 90 }, 0)).toMatchObject({ yaw: 0 })
    expect(dio.between({ yaw: 0 }, { yaw: 90 }, 1)).toMatchObject({ yaw: 90 })
  })

  it('is taught by the prompt under the names it really has', () => {
    const prompt = freeSceneSystem('16:9', 12000, 0, { look: 'ultra' })
    const dio = M.diorama({ place: 'bay' }), way = dio.route(['harbour', 'church'])
    for (const name of new Set([...prompt.matchAll(/\b(?:dio|town)\.([a-zA-Z]+)\(/g)].map((m) => m[1]))) expect(typeof dio[name], 'dio.' + name).toBe('function')
    for (const name of new Set([...prompt.matchAll(/\b(?:route|way)\.([a-zA-Z]+)\(/g)].map((m) => m[1]))) expect(typeof way[name], 'route.' + name).toBe('function')
    expect(prompt).toContain('dio.lifts')
    expect(prompt).toContain('route.stops')
    // A way is named stops and a road found between them — said as a rule, and in the manual of the call; and followed from high in a town, where the houses hide a street.
    expect(prompt).toContain('A way goes BY THE STREETS AND THE PATHS, never through the buildings')
    expect(prompt).toContain('it FINDS ITS ROAD')
    expect(prompt).toContain('pitch 58 to 70')
    expect(prompt).not.toContain('five or more, never two')
    // Every place the prompt offers is one the kit builds, with the places it is said to have — both ways.
    for (const place of M.diorama.places) {
      const said = prompt.match(new RegExp('"' + place + '" \\(([^)]*)\\)'))
      expect(said, place).not.toBeNull()
      const listed = said[1].split(/are |: /).pop().split(', ')
      expect(listed.sort(), place).toEqual(M.diorama({ place }).places.map((p) => p.id).sort())
    }
    const offered = (re) => prompt.match(re)[1].split('|').map((k) => k.replace(/"/g, ''))
    expect(offered(/kind: ("church"[^,}]*)/)).toEqual(M.diorama.landmarks)
    // The old town and the old landscape are gone from the lesson as from the kit.
    expect(prompt).not.toMatch(/iso\.town|Mocky\.land|Mocky\.marker|Mocky\.traveller/)
    expect(M.iso.town).toBeUndefined()
    expect(M.land).toBeUndefined()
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

  /**
   * The films made by hand before a diorama was taught to anybody — a
   * landscape that lies down into its map and stands up again, a town that
   * comes apart, is crossed by a way and sees the evening fall — and the one
   * made when a way learnt to go by the streets: named stops, followed from
   * high. Each is the list of shots `freeSceneSystem` asks for, and all were
   * rendered by the worker's own engine and looked at.
   */
  it.each([
    ['cascade.html', ['K.diorama', "place: 'falls'", 'dio.draw', 'dio.label', 'rise:', 'fill:', 'grow:', 'draw:']],
    ['port.html', ['K.diorama', "place: 'bay'", 'dio.route', 'dio.label', 'lift:', 'night:', 'routes:']],
    ['tournee.html', ['K.diorama', "place: 'city'", 'dio.route(STOPS.map', 'way.stops[i]', 'dio.label', 'pitch: 64', 'v.routes = ']],
  ])('has %s: a model on its block, directed, with not one house drawn by the scene', (file, used) => {
    const html = fs.readFileSync(new URL('../worker/video/freeExamples/' + file, import.meta.url), 'utf8')
    const v = worker.validateFreeScene({ scene: { kind: 'free-scene', html, durationMs: 12000, aspectRatio: '16:9' } })
    expect(v.ok, v.message).toBe(true)
    expect(html).toContain('window.render')
    expect(html).not.toContain('MOCKY_PICTURES')
    for (const name of used) expect(html, name).toContain(name)
  })
})
