import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { InteractSource } from './Interact'
import { Interact3DSource } from './Interact3D'

/**
 * The depth half of the interaction kit, from the strings the preview
 * prepends. A rendered corridor was checked in a browser; what geometry and
 * timing can prove is proved here.
 */

type V3 = [number, number, number]
const kit = new Function(
  'React',
  `${InteractSource}\n${Interact3DSource}
return { Box3D, MaskRise, SheetCrop, MockySpace, mockyBezier, mockyBoxShade, mockyView, MOCKY_EASE };`,
)(React) as {
  Box3D: React.FC<Record<string, unknown>>
  MaskRise: React.FC<Record<string, unknown>>
  SheetCrop: React.FC<Record<string, unknown>>
  MockySpace: { facing: (a: V3, b: V3) => number; look: (a: V3, b: V3) => number; ring: (a: number, r: number, y?: number) => V3 }
  mockyBezier: (a: number, b: number, c: number, d: number) => (t: number) => number
  mockyBoxShade: (rx: number, ry: number, rz: number, face: string, light?: V3) => { lambert: number; normal: V3 }
  mockyView: (cam: Record<string, number>, p: V3) => { ahead: number; dist: number }
  MOCKY_EASE: Record<string, (t: number) => number>
}

describe('easing', () => {
  it('solves a cubic-bezier the way a browser does', () => {
    const linear = kit.mockyBezier(0, 0, 1, 1)
    expect(linear(0.3)).toBeCloseTo(0.3, 5)
    const ease = kit.mockyBezier(0.25, 0.1, 0.25, 1) // CSS `ease`
    expect(ease(0.5)).toBeCloseTo(0.8024, 3)
    expect(ease(0)).toBe(0)
    expect(ease(1)).toBe(1)
  })

  it('names the curves a brief uses', () => {
    expect(kit.MOCKY_EASE.quartOut(0.5)).toBeCloseTo(1 - 0.5 ** 4, 9)
    expect(kit.MOCKY_EASE.sineInOut(0.5)).toBeCloseTo(0.5, 9)
  })
})

describe('Box3D', () => {
  it('turns the right face towards the viewer at rotateY −90, and lights it', () => {
    const cover = kit.mockyBoxShade(0, -90, 0, 'right')
    expect(cover.normal[2]).toBeCloseTo(1, 9)
    expect(cover.lambert).toBeGreaterThan(0.8)
    // …while the spine turns away and goes dark.
    expect(kit.mockyBoxShade(0, -90, 0, 'front').lambert).toBeLessThan(0.4)
  })

  it('draws only the faces it is given, each hidden from behind', () => {
    const out = renderToStaticMarkup(
      React.createElement(kit.Box3D, { w: 36, h: 210, d: 110, front: 'spine', right: 'cover', 'data-film': 'noon', onClick: () => {} }),
    )
    expect(out.match(/data-face=/g)?.length).toBe(2)
    expect(out).toContain('data-face="right"')
    expect(out).toContain('rotateY(90deg) translateZ(18px)')
    expect(out).toContain('backface-visibility:hidden')
    expect(out).toContain('data-film="noon"')
    expect(out).toContain('transform-style:preserve-3d')
  })
})

describe('a clickable volume', () => {
  it('is a keyboard button, unless the page decided otherwise', () => {
    const on = renderToStaticMarkup(React.createElement(kit.Box3D, { w: 10, h: 10, d: 2, front: 'x', onClick: () => {}, 'aria-label': 'Open Noon in Ashes' }))
    expect(on).toContain('tabindex="0"')
    expect(on).toContain('role="button"')
    expect(on).toContain('aria-label="Open Noon in Ashes"')
    expect(renderToStaticMarkup(React.createElement(kit.Box3D, { w: 10, h: 10, d: 2, front: 'x' }))).not.toContain('tabindex')
    expect(renderToStaticMarkup(React.createElement(kit.Box3D, { w: 10, h: 10, d: 2, front: 'x', onClick: () => {}, tabIndex: -1 }))).toContain('tabindex="-1"')
  })
})

describe('Space3D arithmetic', () => {
  it('faces an object towards a point and turns a camera to look at it', () => {
    const at: V3 = [18, 2, 0]
    // A print on the outer wall at angle 0 faces the centre: −x.
    expect(kit.MockySpace.facing(at, [0, 2, 0])).toBeCloseTo(-Math.PI / 2, 9)
    // A camera at the centre looking at it turns right (negative yaw).
    expect(kit.MockySpace.look([0, 2, 0], at)).toBeCloseTo(-Math.PI / 2, 9)
    const p = kit.MockySpace.ring(Math.PI / 2, 12.2, 1.95)
    expect(p[0]).toBeCloseTo(0, 9)
    expect(p[2]).toBeCloseTo(12.2, 9)
  })

  it('knows what is ahead of the camera and what is behind it', () => {
    const cam = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }
    expect(kit.mockyView(cam, [0, 0, -5]).ahead).toBeCloseTo(5, 9)
    expect(kit.mockyView(cam, [0, 0, 5]).ahead).toBeCloseTo(-5, 9)
    // Turned a quarter left, −x is ahead.
    expect(kit.mockyView({ ...cam, yaw: Math.PI / 2 }, [-3, 0, 0]).ahead).toBeCloseTo(3, 9)
  })
})

describe('MaskRise', () => {
  it('holds each line under its own mask until it plays', () => {
    const out = renderToStaticMarkup(React.createElement(kit.MaskRise, { play: false }, 'a', 'b'))
    expect(out.match(/overflow:hidden/g)?.length).toBe(2)
    expect(out.match(/translateY\(110%\)/g)?.length).toBe(2)
  })
})

describe('SheetCrop as a mask', () => {
  it('cuts its children with the crop instead of drawing it, and mirrors without mirroring words', () => {
    const out = renderToStaticMarkup(
      React.createElement(kit.SheetCrop, { sheet: { src: 'https://x/s.png', w: 2688, h: 1520 }, box: [98, 145, 403, 849], mask: true, flip: true }, 'NUTRITION'),
    )
    expect(out).toContain('mask-image:url(')
    expect(out).not.toContain('background-image')
    expect(out.match(/scaleX\(-1\)/g)?.length).toBe(2)
  })
})

const pop = new Function(
  'React',
  `${InteractSource}\n${Interact3DSource}
return { PopUp3D, PopLayer, mockyPopPose, mockyPopBox };`,
)(React) as {
  PopUp3D: React.FC<Record<string, unknown>>
  PopLayer: React.FC<Record<string, unknown>>
  mockyPopPose: (p: number, tilt: number, at: number) => { card: number; layer: number; rise: number }
  mockyPopBox: (props: Record<string, unknown>) => { at: number; h: number; x: number; w: number }
}

describe('a pop-up card', () => {
  const h = React.createElement
  const card = (props: Record<string, unknown>) =>
    renderToStaticMarkup(
      h(pop.PopUp3D, { 'aria-label': 'La boulangerie', base: h('div', null, 'papier'), ...props },
        h(pop.PopLayer, { at: 0.5, shadow: 0 }, 'ciel'),
        h(pop.PopLayer, { at: 0.1, x: 40, w: 40 }, 'boutique')),
    )

  it('opens by one angle: the card back, every layer forward by the same', () => {
    expect(pop.mockyPopPose(0, 58, 0.3)).toEqual({ card: 0, layer: -0, rise: 0 })
    expect(pop.mockyPopPose(1, 58, 0.3)).toEqual({ card: 58, layer: -58, rise: 1 })
    // Open, a layer faces the visitor exactly as it did lying down: the two angles cancel.
    for (const at of [0, 0.2, 0.5, 0.8]) expect(pop.mockyPopPose(1, 40, at).card + pop.mockyPopPose(1, 40, at).layer).toBe(0)
  })

  it('stands the backdrop first and the subject last, and never goes back down', () => {
    const back = pop.mockyPopPose(0.4, 58, 0.8), front = pop.mockyPopPose(0.4, 58, 0)
    expect(back.rise).toBeGreaterThan(front.rise)
    let last = { b: 0, f: 0 }
    for (let p = 0; p <= 1.0001; p += 0.05) {
      const b = pop.mockyPopPose(p, 58, 0.8).rise, f = pop.mockyPopPose(p, 58, 0).rise
      expect(b).toBeGreaterThanOrEqual(last.b)
      expect(f).toBeGreaterThanOrEqual(last.f)
      expect(b).toBeGreaterThanOrEqual(f)
      last = { b, f }
    }
    // Out of range, a progress is the nearest end — a tween that overshoots tears nothing.
    expect(pop.mockyPopPose(1.4, 58, 0.2).rise).toBe(1)
    expect(pop.mockyPopPose(-1, 58, 0.2).card).toBe(0)
  })

  it('keeps a layer on its card: never taller than what is left above its foot', () => {
    expect(pop.mockyPopBox({ at: 0.7, h: 0.9 })).toMatchObject({ at: 0.7, w: 100, x: 0 })
    expect(pop.mockyPopBox({ at: 0.7, h: 0.9 }).h).toBeCloseTo(0.3, 9)
    expect(pop.mockyPopBox({ at: 3 }).at).toBe(0.8)
    expect(pop.mockyPopBox({ at: 0.25 }).h).toBe(0.75)
    expect(pop.mockyPopBox({ x: 70, w: 60 })).toMatchObject({ x: 70, w: 30 })
    expect(pop.mockyPopBox({})).toEqual({ at: 0, h: 1, x: 0, w: 100 })
  })

  it('draws the closed card as it lies, and the open one in depth with its shadows', () => {
    const closed = card({ open: false })
    expect(closed).toContain('data-mocky-popup="closed"')
    expect(closed).toContain('rotateX(0.00deg)')
    expect(closed.includes('rotateX(-58')).toBe(false)
    const open = card({ open: true })
    expect(open).toContain('data-mocky-popup="open"')
    expect(open).toContain('rotateY(0.00deg) rotateX(58.00deg)')
    expect(open.match(/rotateX\(-58\.00deg\)/g)).toHaveLength(2)
    // The backdrop asked for no shadow; the shop throws one, fully there once it stands.
    expect(open.match(/data-mocky-pop-shadow/g)).toHaveLength(1)
    expect(open).toContain('opacity:1.000')
    // What is printed on the card is clipped by a box of its own, never by the card.
    expect(open).toMatch(/data-mocky-popup-base=""[^>]*overflow:hidden/)
    expect(/data-mocky-popup-card=""[^>]*overflow:hidden/.test(open)).toBe(false)
  })

  it('waits for the page before it opens on its own, and is a button when a click opens it', () => {
    expect(card({})).toContain('data-mocky-popup="closed"')
    const click = card({ open: 'click' })
    expect(click).toMatch(/role="button"/)
    expect(click).toMatch(/tabindex="0"/)
    expect(click).toMatch(/aria-pressed="false"/)
    expect(click).toContain('aria-label="La boulangerie"')
    // "view" is nothing to press: no role it cannot honour.
    expect(card({}).includes('role="button"')).toBe(false)
    expect(card({ open: 'hover' })).toMatch(/tabindex="0"/)
  })

  it('is the flat card in a capture, with no transform for html2canvas to get wrong', () => {
    const g = globalThis as { window?: unknown }
    const before = g.window
    g.window = { __mockyStill: true }
    try {
      const still = card({ open: true })
      expect(still).toContain('data-mocky-popup="closed"')
      expect(still.includes('rotateX')).toBe(false)
      expect(still.includes('perspective')).toBe(false)
      expect(still.includes('preserve-3d')).toBe(false)
      expect(still.includes('data-mocky-pop-shadow')).toBe(false)
      expect(still).toContain('boutique')
    } finally {
      if (before === undefined) delete g.window
      else g.window = before
    }
  })

  it('draws a layer on its own as a plain box', () => {
    const alone = renderToStaticMarkup(h(pop.PopLayer, { at: 0.2 }, 'seul'))
    expect(alone).toContain('bottom:20.00%')
    expect(alone.includes('rotateX')).toBe(false)
  })
})
