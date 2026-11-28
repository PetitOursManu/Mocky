import { describe, expect, it } from 'vitest'
import { bindLibreImports, libreImportsIn, libreModuleCaps, mockyLibreGL, mockyLibreModules } from './libre'

describe('libraries by name (phase 2)', () => {
  it('reads the allowed imports, once each', () => {
    const code = "import * as THREE from 'three'\nimport { motion } from 'motion/react'\nimport gsap from 'gsap'\nimport { useScroll } from 'framer-motion'\n"
    expect(libreImportsIn(code)).toEqual(['three', 'motion/react', 'framer-motion'])
    expect(libreModuleCaps(code)).toEqual(['three-full', 'motion-full'])
  })

  it('binds every clause shape to the frame, and keeps the line count', () => {
    const code = [
      "import * as THREE from 'three'",
      "import T, { Mesh as M, Color } from 'three';",
      'import {',
      '  motion,',
      '  useScroll',
      "} from 'motion/react'",
      "import gsap from 'gsap'",
      'const x = 1',
    ].join('\n')
    const out = bindLibreImports(code)
    expect(out.split('\n')).toHaveLength(code.split('\n').length)
    expect(out).toContain('var THREE = __mockyModule("three");')
    expect(out).toContain(
      'var T = (__mockyModule("three") && __mockyModule("three").default) || __mockyModule("three"), M = __mockyModule("three").Mesh, Color = __mockyModule("three").Color;',
    )
    expect(out).toContain('var motion = __mockyModule("motion/react").motion, useScroll = __mockyModule("motion/react").useScroll;')
    // Not allowed: left for toPreviewModule to strip, as on any screen.
    expect(out).toContain("import gsap from 'gsap'")
  })

  it('names the module when its bundle did not load', () => {
    const win: any = { THREE: { Mesh: 1 } }
    mockyLibreModules(win, { three: 'THREE', motion: 'Motion' })
    expect(win.__mockyModule('three').Mesh).toBe(1)
    expect(() => win.__mockyModule('motion')).toThrow(/Module "motion" is not available/)
    expect(() => win.__mockyModule('gsap')).toThrow(/available: three, motion/)
  })
})

/** A window with canvases, a hub and timers the test runs by hand. */
function glWindow(granted = true) {
  const timers: Array<() => void> = []
  class FakeCanvas {
    style: Record<string, string> = {}
    isConnected = true
    listeners: Record<string, (e: any) => void> = {}
    ctx: any = null
    parentElement = {
      style: {} as Record<string, string>,
      clientLeft: 0,
      clientTop: 0,
      scrollLeft: 0,
      scrollTop: 0,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    }
    getBoundingClientRect() {
      return { left: 20, top: 40, width: 300, height: 200 }
    }
    addEventListener(type: string, fn: (e: any) => void) {
      this.listeners[type] = fn
    }
    toDataURL() {
      return 'data:image/png;base64,' + 'A'.repeat(64)
    }
  }
  ;(FakeCanvas.prototype as any).getContext = function (this: any, type: string, attrs: any) {
    if (this.ctx) return this.ctx
    const canvas = this
    this.ctx = {
      type,
      attrs,
      lost: false,
      getExtension: () => ({
        loseContext: () => {
          canvas.ctx.lost = true
          canvas.listeners.webglcontextlost?.({ preventDefault() {} })
        },
        restoreContext: () => {
          canvas.ctx.lost = false
        },
      }),
    }
    return this.ctx
  }
  const win: any = {
    HTMLCanvasElement: FakeCanvas,
    __mockyGL: granted,
    matchMedia: () => ({ matches: false }),
    getComputedStyle: () => ({ backgroundImage: 'none' }),
    requestAnimationFrame: (fn: () => void) => {
      timers.push(fn)
      return timers.length
    },
    setTimeout: (fn: () => void) => {
      timers.push(fn)
      return timers.length
    },
    clearTimeout: () => {},
    addEventListener: (type: string, fn: () => void) => {
      if (type === 'mocky:gl') win.__onGl = fn
    },
  }
  const run = () => {
    while (timers.length) timers.shift()!()
  }
  return { win, FakeCanvas, run }
}

describe('the WebGL arbiter (D3, L4)', () => {
  it('gives every context, keeps one live, and freezes the rest to a picture', () => {
    const w = glWindow()
    mockyLibreGL(w.win, 300, 1.25, 250)
    const a = new w.FakeCanvas() as any
    const b = new w.FakeCanvas() as any
    const ga = a.getContext('webgl2', { antialias: true })
    const gb = b.getContext('webgl')
    expect(ga).toBeTruthy()
    expect(gb).toBeTruthy()
    expect(ga.attrs).toEqual({ antialias: true, preserveDrawingBuffer: true })
    w.run()
    expect(ga.lost).toBe(false)
    expect(gb.lost).toBe(true)
    // The picture is the PARENT's, at the canvas's place: Chrome paints a lost
    // context as a white box over anything the canvas itself carries.
    expect(b.parentElement.style.backgroundImage).toContain('data:image/png')
    expect(b.parentElement.style.backgroundPosition).toBe('20px 40px')
    expect(b.parentElement.style.backgroundSize).toBe('300px 200px')
    expect(b.style.visibility).toBe('hidden')
    // A 2D context is none of its business.
    const c = new w.FakeCanvas() as any
    expect(c.getContext('2d').attrs).toBeUndefined()
  })

  it('freezes a screen the canvas took the grant from, and thaws it when given back', () => {
    const w = glWindow()
    mockyLibreGL(w.win, 300, 1.25, 250)
    const a = new w.FakeCanvas() as any
    const ga = a.getContext('webgl2')
    w.run()
    w.win.__mockyGL = false
    w.win.__onGl()
    expect(ga.lost).toBe(true)
    w.win.__mockyGL = true
    w.win.__onGl()
    expect(ga.lost).toBe(false)
    w.run()
    // Shown again, and the parent's backgrounds back as they were.
    expect(a.style.visibility).toBeUndefined()
    expect(a.parentElement.style.backgroundImage).toBeUndefined()
  })

  it('takes back a context the browser killed, once things settle', () => {
    const w = glWindow()
    mockyLibreGL(w.win, 300, 1.25, 250)
    const a = new w.FakeCanvas() as any
    const ga = a.getContext('webgl2')
    w.run()
    ga.lost = true
    a.listeners.webglcontextlost({ preventDefault() {} })
    w.run()
    expect(ga.lost).toBe(false)
  })

  it('lets a <Scene3D> renderer through: the kit rations its own', () => {
    const w = glWindow(false)
    mockyLibreGL(w.win, 300, 1.25, 250)
    w.win.__mockySceneMaking = true
    const ga = (new w.FakeCanvas() as any).getContext('webgl2', { alpha: true })
    w.win.__mockySceneMaking = false
    w.run()
    expect(ga.attrs).toEqual({ alpha: true })
    expect(ga.lost).toBe(false)
  })

  it('never freezes in the capture shell, whose serialiser reads the kept buffer', () => {
    const w = glWindow(false)
    w.win.__mockyStill = true
    mockyLibreGL(w.win, 300, 1.25, 250)
    const ga = (new w.FakeCanvas() as any).getContext('webgl2')
    w.run()
    expect(ga.lost).toBe(false)
  })
})
