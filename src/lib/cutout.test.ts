import { describe, expect, it } from 'vitest'
import { borderColour, CutoutError, keyColourFor, keyOut } from './cutout'

type RGB = [number, number, number]
const GREEN: RGB = [8, 244, 14]
const RED: RGB = [200, 40, 40]

/** A picture: `bg` everywhere, `fg` in the middle square, `mid` on the square's edge. */
function picture(bg: RGB, fg: RGB, mid?: RGB, size = 40) {
  const data = new Uint8ClampedArray(size * size * 4)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const inside = x >= 12 && x < 28 && y >= 12 && y < 28
      const edge = inside && (x === 12 || x === 27 || y === 12 || y === 27)
      const c = edge && mid ? mid : inside ? fg : bg
      data.set([...c, 255], (y * size + x) * 4)
    }
  return { data, width: size, height: size }
}
const alpha = (p: ReturnType<typeof picture>, x: number, y: number) => p.data[(y * p.width + x) * 4 + 3]

describe('keyColourFor', () => {
  it('cuts a plant out on magenta, and anything else on green', () => {
    expect(keyColourFor(picture([240, 240, 240], [40, 140, 50]))).toBe('magenta')
    expect(keyColourFor(picture([240, 240, 240], RED))).toBe('green')
  })
})

describe('borderColour', () => {
  it('finds the colour the model really painted', () => {
    expect(borderColour(picture(GREEN, RED))).toEqual({ r: 8, g: 244, b: 14 })
  })
  it('refuses a border that is not one colour', () => {
    const p = picture(GREEN, RED)
    for (let i = 0; i < p.data.length; i += 4) p.data.set([(i * 37) % 255, (i * 91) % 255, (i * 53) % 255], i)
    expect(borderColour(p)).toBeNull()
  })
  it('lets a subject stand on the bottom edge', () => {
    const p = picture(GREEN, RED)
    for (let x = 14; x < 26; x++) p.data.set([...RED, 255], (39 * 40 + x) * 4)
    expect(borderColour(p)).toEqual({ r: 8, g: 244, b: 14 })
  })
})

describe('keyOut', () => {
  it('removes the colour and keeps the subject whole', () => {
    const p = picture(GREEN, RED)
    keyOut(p, borderColour(p)!)
    expect(alpha(p, 0, 0)).toBe(0)
    expect(alpha(p, 20, 20)).toBe(255)
    expect([...p.data.slice((20 * 40 + 20) * 4, (20 * 40 + 20) * 4 + 3)]).toEqual(RED)
  })
  it('removes a shadow left on the flat colour, and leaves no green halo', () => {
    const p = picture(GREEN, RED, [110, 150, 30])
    p.data.set([6, 205, 12, 255], 0)
    keyOut(p, borderColour({ ...p })!)
    expect(alpha(p, 0, 0)).toBe(0)
    const i = (12 * 40 + 20) * 4
    expect(p.data[i + 1]).toBeLessThanOrEqual(Math.max(p.data[i], p.data[i + 2], 150))
  })
  it('refuses to hand back an empty picture, or the same one', () => {
    expect(() => keyOut(picture(GREEN, GREEN), { r: 8, g: 244, b: 14 })).toThrow(CutoutError)
    expect(() => keyOut(picture(RED, RED), { r: 8, g: 244, b: 14 })).toThrow(CutoutError)
  })
  it('works on magenta too', () => {
    const p = picture([250, 6, 248], [40, 140, 50])
    keyOut(p, borderColour(p)!)
    expect(alpha(p, 0, 0)).toBe(0)
    expect(alpha(p, 20, 20)).toBe(255)
  })
})
