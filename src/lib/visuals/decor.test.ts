import { describe, expect, it } from 'vitest'
import { cleanVisualDecor, DECOR_MAX_CHARS, DECOR_MAX_ELEMENTS } from './decor'

const PALETTE = ['#e11d48', '#2563eb', '#111827', '#ffffff']

describe('a visual’s decor', () => {
  it('keeps shapes, groups and gradients, rebuilt, with nothing refused', () => {
    const raw = `<svg viewBox="0 0 100 100"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e11d48"/><stop offset="100%" stop-color="#2563eb" stop-opacity="0.4"/></linearGradient></defs>
      <g opacity="0.5" transform="rotate(-8 50 50)"><circle cx="12" cy="18" r="6" fill="url(#g1)"/><path d="M0 90 C 20 80, 40 100, 60 90 S 100 80, 100 90" fill="none" stroke="#111827" stroke-width="0.6" stroke-linecap="round"></path></g>
      <polygon points="80,5 95,20 80,35"/><rect x="2" y="2" width="10" height="4" rx="2"/></svg>`
    const out = cleanVisualDecor(raw, PALETTE)
    expect(out.dropped).toBe(0)
    expect(out.svg).toContain('<linearGradient id="g1"')
    expect(out.svg).toContain('fill="url(#g1)"')
    expect(out.svg).toContain('<path d="M0 90 C 20 80, 40 100, 60 90 S 100 80, 100 90"')
    expect(out.svg).not.toContain('</path>')
    expect(out.svg).not.toContain('<svg')
  })

  it('refuses words, pictures, scripts, styles, events, links and animations', () => {
    const hostile = [
      '<text x="10" y="10">Hello</text>',
      '<image href="https://example.com/a.png"/>',
      '<script>alert(1)</script>',
      '<style>circle{fill:red}</style>',
      '<circle cx="1" cy="1" r="1" onclick="alert(1)"/>',
      '<a href="javascript:alert(1)"><circle cx="1" cy="1" r="1"/></a>',
      '<use href="#x"/>',
      '<foreignObject><div>hi</div></foreignObject>',
      '<circle cx="1" cy="1" r="1"><animate attributeName="r" to="9" dur="1s"/></circle>',
      '<circle cx="1" cy="1" r="1" style="fill:red"/>',
      '<circle cx="1" cy="1" r="1" fill="url(https://evil/x.svg#a)"/>',
      '<path d="M0 0 L10 10" fill="url(#nowhere)"/>',
      'Some loose words',
      '<!-- a comment --><circle cx="1" cy="1" r="1"/>',
    ]
    for (const raw of hostile) {
      const out = cleanVisualDecor(raw, PALETTE)
      expect(out.dropped, raw).toBeGreaterThan(0)
      expect(out.svg, raw).not.toMatch(/text|image|script|style|onclick|href|use|foreign|animate|https|Hello|alert|words|nowhere/i)
    }
  })

  it('snaps every colour to the visual’s own palette', () => {
    const out = cleanVisualDecor('<circle cx="5" cy="5" r="5" fill="#ff0040" stroke="#3a6cf0"/>', PALETTE)
    expect(out.svg).toContain('fill="#e11d48"')
    expect(out.svg).toContain('stroke="#2563eb"')
    expect(out.dropped).toBe(0)
  })

  it('stops at its size: a decor is a few strokes, not an illustration', () => {
    const many = Array.from({ length: DECOR_MAX_ELEMENTS + 20 }, (_, i) => `<circle cx="${i % 100}" cy="5" r="1"/>`).join('')
    const out = cleanVisualDecor(many, PALETTE)
    expect(out.svg.match(/<circle/g)!.length).toBe(DECOR_MAX_ELEMENTS)
    expect(out.dropped).toBeGreaterThan(0)
    expect(cleanVisualDecor('<path d="' + 'M1 1 '.repeat(DECOR_MAX_CHARS) + '"/>', PALETTE).svg).toBe('')
  })

  it('answers nothing for nothing, and never throws', () => {
    expect(cleanVisualDecor(undefined)).toEqual({ svg: '', dropped: 0 })
    expect(cleanVisualDecor('')).toEqual({ svg: '', dropped: 0 })
    for (const raw of [42, {}, '<', '<<>>', '</g></g>', '<g><g><circle', '<circle cx="1" cy=\'2\' r=3 />']) expect(() => cleanVisualDecor(raw)).not.toThrow()
  })

  it('is self-contained, so the preview frame runs this very function', () => {
    const copy = new Function(`return (${cleanVisualDecor.toString()})`)() as typeof cleanVisualDecor
    const raw = '<g><circle cx="1" cy="1" r="1" fill="#ff0000"/><text>x</text></g>'
    expect(copy(raw, PALETTE)).toEqual(cleanVisualDecor(raw, PALETTE))
  })
})
