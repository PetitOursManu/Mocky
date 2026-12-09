import { describe, expect, it, vi } from 'vitest'
import { createSiteReader, factsText, unusableText } from './site-reader.js'

const LONG = 'A studio that makes ceramics by hand. '.repeat(20)

/** A browser whose one page answers what the test says. */
function fakeBrowser({ status = 200, text = LONG, styled = true, gotoFails = false } = {}) {
  const page = {
    on() {},
    async goto() {
      if (gotoFails) throw new Error('timeout')
      return { status: () => status }
    },
    async waitForLoadState() {},
    async evaluate(fn) {
      return String(fn).includes('scrollHeight') && !String(fn).includes('measurePage') && String(fn).length < 80
        ? 4000
        : { title: '', description: '', text, styled, facts: { backgrounds: ['#ffffff'], fonts: ['Inter'] } }
    },
    screenshot: vi.fn(async () => Buffer.from('jpeg')),
  }
  const context = { addInitScript: async () => {}, newPage: async () => page, on() {}, close: vi.fn(async () => {}) }
  const newContext = vi.fn(async () => context)
  return { browser: { newContext }, context, page, newContext }
}
const readerOf = (b) => createSiteReader({ browser: async () => b.browser, userAgent: 'ua', proxy: async () => ({ url: 'http://127.0.0.1:1' }) })

describe('unusableText', () => {
  it('knows a bot check from a page', () => {
    expect(unusableText('Just a moment... Checking your browser')).toBe('blocked')
    expect(unusableText('')).toBe('empty')
    expect(unusableText('Loading')).toBe('empty')
    expect(unusableText(LONG)).toBe(null)
  })
  it('lets an article about CAPTCHAs be an article', () => {
    expect(unusableText(`captcha ${LONG.repeat(3)}`)).toBe(null)
  })
})

describe('visit', () => {
  it('goes out through the guard, loopback included, and closes what it opened', async () => {
    const b = fakeBrowser()
    const out = await readerOf(b).visit('https://x.test/', { shot: true })
    expect(b.newContext.mock.calls[0][0].proxy).toEqual({ server: 'http://127.0.0.1:1', bypass: '<-loopback>' })
    expect(out).toMatchObject({ reason: null, facts: { fonts: ['Inter'] } })
    expect(out.jpeg.toString()).toBe('jpeg')
    expect(b.context.close).toHaveBeenCalled()
  })
  it('answers why a page was not read, and never throws for a page', async () => {
    expect((await readerOf(fakeBrowser({ status: 403 })).visit('https://x.test/')).reason).toBe('blocked')
    expect((await readerOf(fakeBrowser({ status: 404 })).visit('https://x.test/')).reason).toBe('unreachable')
    expect((await readerOf(fakeBrowser({ gotoFails: true })).visit('https://x.test/')).reason).toBe('unreachable')
    expect((await readerOf(fakeBrowser({ text: 'Verify you are human' })).visit('https://x.test/')).reason).toBe('blocked')
  })
  it('takes the picture of a page whose words say nothing', async () => {
    const out = await readerOf(fakeBrowser({ text: 'Hi' })).visit('https://x.test/')
    expect(out.reason).toBe('empty')
    expect(out.jpeg).toBeTruthy()
  })
  /** designmd.co keeps its stylesheets from robots: blue links on white are not its look. */
  it('reports neither colours nor picture of a page served without its styles', async () => {
    const out = await readerOf(fakeBrowser({ styled: false })).visit('https://x.test/', { shot: true })
    expect(out).toMatchObject({ reason: null, facts: null, jpeg: null })
  })
  it('throws when there is no browser, which is not the page\'s fault', async () => {
    const r = createSiteReader({ browser: async () => { throw new Error('no chromium') }, userAgent: 'ua', proxy: async () => ({ url: 'x' }) })
    await expect(r.visit('https://x.test/')).rejects.toMatchObject({ code: 'no-browser' })
  })
})

describe('factsText', () => {
  it('says only what was measured', () => {
    expect(factsText(null)).toBe('')
    expect(factsText({ backgrounds: ['#fff'], inks: [], fonts: [] })).toBe('Background colours, by area: #fff')
  })
  /** Proportion and behaviour are half a direction: they reach the distiller as figures. */
  it('writes the scale, the spacing, the surfaces and the motion as figures', () => {
    const text = factsText({
      heading: 'Inter, 64px, weight 700',
      headings: ['h1 Inter 64px weight 700, tracking -1.28px', 'h2 Inter 40px weight 600'],
      sizes: [64, 40, 18, 16, 14],
      body: 16,
      leading: '1.5',
      spaces: [8, 16, 24, 32],
      sectionPad: [96],
      width: 1200,
      radii: ['8px', 'pill'],
      shadows: [],
      transitions: ['0.2s ease-out'],
      keyframes: ['fade-up'],
      animated: 3,
      libraries: ['GSAP'],
    })
    expect(text).toContain('Headings: h1 Inter 64px weight 700, tracking -1.28px; h2 Inter 40px weight 600')
    expect(text).not.toContain('Main heading')
    expect(text).toContain('Type scale, largest first: 64px, 40px, 18px, 16px, 14px (body text 16px, line height 1.5)')
    expect(text).toContain('Spacing values used most: 8px, 16px, 24px, 32px')
    expect(text).toContain('Vertical padding of full-width sections: 96px')
    expect(text).toContain('Content width: 1200px')
    expect(text).toContain('Corner radii, most used first: 8px, pill')
    // A flat page says so: no shadow is a choice a direction makes.
    expect(text).toContain('Shadows: none')
    expect(text).toContain('Motion: transitions 0.2s ease-out; keyframes fade-up; 3 elements animated on load; libraries GSAP')
  })
  it('keeps the main heading for a page measured before the headings were', () => {
    expect(factsText({ heading: 'Inter, 64px, weight 700' })).toBe('Main heading: Inter, 64px, weight 700')
  })
})
