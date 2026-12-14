import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import * as worker from '../worker/video/freeScene.js'
import { freePreviewDocument } from '../src/lib/video/free.ts'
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
    for (const name of ['seg', 'stagger', 'spring', 'noise', 'camera', 'mix', 'clamp']) expect(typeof M[name], name).toBe('function')
    for (const name of ['outExpo', 'inOutExpo', 'outCubic', 'inOutCubic', 'outBack', 'outElastic', 'inOutSine', 'inExpo']) expect(typeof M.ease[name], name).toBe('function')
    expect(typeof M.iso.figure).toBe('function')
    expect(typeof M.text.reveal).toBe('function')
    for (const name of ['vignette', 'grain', 'sweep', 'blur']) expect(typeof M.fx[name], name).toBe('function')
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

describe('the worked example', () => {
  /** The film that answered "make it creative", kept as the reference a scene is measured against. */
  it('is a scene the worker accepts, and it uses the kit', () => {
    const html = fs.readFileSync(new URL('../worker/video/freeExamples/espresso.html', import.meta.url), 'utf8')
    const v = worker.validateFreeScene({ scene: { kind: 'free-scene', html, durationMs: 14000, aspectRatio: '16:9' } })
    expect(v.ok, v.message).toBe(true)
    expect(html).toContain('iso.figure')
    expect(html).toContain('window.render')
  })
})
