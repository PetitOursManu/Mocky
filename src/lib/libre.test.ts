import { describe, expect, it } from 'vitest'
import {
  describeLibreLoss,
  keepLibre,
  LIBRE_CAP,
  LIBRE_STILL_CSS,
  libreActive,
  libreApproximate,
  libreLoss,
  libreStillCall,
  mockyLibreStill,
  readLibre,
  STILL_FRAMES,
} from './libre'

const PAGE = `function App() {
  const ref = useRef(null)
  useEffect(() => {
    const gl = ref.current.getContext('webgl2')
  }, [])
  return (
    <main className="mix-blend-multiply">
      <style>{\`
        @keyframes rise { from { opacity: 0 } to { opacity: 1 } }
        @keyframes drift { to { transform: translateX(4px) } }
        .hero { backdrop-filter: blur(12px); }
      \`}</style>
      <h1>Un filtre à café</h1>
      <canvas ref={ref} />
    </main>
  )
}
export default App`

describe('who makes a Libre screen (L1)', () => {
  it('needs the access the server gives, and no longer reads a project switch', () => {
    expect(libreActive({ libre: true }, {})).toBe(true)
    expect(libreActive({ libre: true }, { libre: false })).toBe(true)
    expect(libreActive({ libre: false }, {})).toBe(false)
    expect(libreActive({}, {})).toBe(false)
    expect(libreActive(null, {})).toBe(false)
  })
})

describe('reading a Libre screen with the parser (I1)', () => {
  it('finds the style element, its keyframes, WebGL and the effects the capture cannot paint', async () => {
    const r = await readLibre(PAGE)
    expect(r).not.toBeNull()
    expect(r!.styles).toBe(1)
    expect(r!.keyframes.sort()).toEqual(['drift', 'rise'])
    expect(r!.webgl).toBe(true)
    expect(r!.effects).toEqual(expect.arrayContaining(['mix-blend-mode', 'backdrop-filter']))
    expect(libreApproximate(r)).toBe(true)
  })

  it('does not read a sentence of copy as CSS', async () => {
    const r = await readLibre('function App() { return <p>Ce filtre: magique</p> }\nexport default App')
    expect(r).toEqual({ styles: 0, keyframes: [], webgl: false, effects: [] })
    expect(libreApproximate(r)).toBe(false)
  })

  it('says nothing about code that does not parse', async () => {
    expect(await readLibre('function App( { return <div>')).toBeNull()
    expect(libreApproximate(null)).toBe(false)
  })
})

describe('what a pass may take away (D7)', () => {
  const without = PAGE.replace(/<style>[\s\S]*?<\/style>/, '')
  const rewritten = PAGE.replace('translateX(4px)', 'translateX(8px)')

  it('reports a removed style element and its keyframes', async () => {
    const loss = await libreLoss(PAGE, without)
    expect(loss).toEqual({ styles: 1, keyframes: ['rise', 'drift'] })
    expect(describeLibreLoss(loss!)).toContain('@keyframes rise, drift')
  })

  it('lets a pass rewrite a block it kept', async () => {
    expect(await libreLoss(PAGE, rewritten)).toBeNull()
  })

  it('refuses a correction on a Libre screen, and only there', async () => {
    await expect(keepLibre(PAGE, without, [{ id: LIBRE_CAP }])).rejects.toMatchObject({ name: 'LibreLossError' })
    await expect(keepLibre(PAGE, without, [{ id: 'icons' }])).resolves.toBeUndefined()
    await expect(keepLibre(PAGE, without, undefined)).resolves.toBeUndefined()
    await expect(keepLibre(PAGE, rewritten, [{ id: LIBRE_CAP }])).resolves.toBeUndefined()
  })
})

/** A window with just what the contract touches. */
function fakeWindow(flags: { still?: boolean; animations?: boolean; reduce?: boolean } = {}) {
  const attrs = new Map<string, string>()
  const appended: Array<{ textContent: string; attrs: Map<string, string> }> = []
  let scheduled = 0
  const win: any = {
    __mockyStill: flags.still,
    __mockyAnimations: flags.animations,
    matchMedia: () => ({ matches: !!flags.reduce, addEventListener() {} }),
    requestAnimationFrame: () => ++scheduled,
    document: {
      head: { appendChild: (el: any) => appended.push(el) },
      documentElement: { setAttribute: (k: string, v: string) => attrs.set(k, v) },
      createElement: () => {
        const a = new Map<string, string>()
        return { textContent: '', attrs: a, setAttribute: (k: string, v: string) => a.set(k, v) }
      },
      querySelectorAll: () => [],
    },
  }
  return { win, attrs, appended, scheduled: () => scheduled }
}

describe('the still contract (L2)', () => {
  for (const [path, flags] of [
    ['the capture shell', { still: true }],
    ['"Sans animation"', { animations: false }],
    ['reduced motion', { reduce: true }],
  ] as const) {
    it(`holds the page at rest on ${path}`, () => {
      const w = fakeWindow(flags)
      expect(mockyLibreStill(w.win, STILL_FRAMES, LIBRE_STILL_CSS)).toBe(true)
      expect(w.attrs.has('data-mocky-still')).toBe(true)
      expect(w.appended[0].textContent).toBe(LIBRE_STILL_CSS)
      // A canvas gets its few frames to draw itself once, then the loop stops.
      for (let i = 0; i < STILL_FRAMES + 20; i++) w.win.requestAnimationFrame(() => {})
      expect(w.scheduled()).toBe(STILL_FRAMES)
    })
  }

  it('leaves a moving page moving', () => {
    const w = fakeWindow({ animations: true })
    expect(mockyLibreStill(w.win, STILL_FRAMES, LIBRE_STILL_CSS)).toBe(false)
    expect(w.attrs.has('data-mocky-still')).toBe(false)
    for (let i = 0; i < STILL_FRAMES + 20; i++) w.win.requestAnimationFrame(() => {})
    expect(w.scheduled()).toBe(STILL_FRAMES + 20)
    // The stylesheet is there anyway: its reduced-motion half is live.
    expect(w.appended).toHaveLength(1)
  })

  it('runs animations to their END, never removes them', () => {
    // `animation: none` would leave a fade-in at opacity 0 (Preview's stillCss).
    expect(LIBRE_STILL_CSS).not.toMatch(/animation\s*:\s*none/)
    expect(LIBRE_STILL_CSS).toContain('animation-fill-mode:forwards')
    expect(LIBRE_STILL_CSS).toContain('prefers-reduced-motion')
  })

  it('is self-contained: the frame runs it from its own text', () => {
    const call = libreStillCall()
    expect(call).not.toContain('`')
    const w = fakeWindow({ still: true })
    // eslint-disable-next-line no-new-func
    new Function('window', call)(w.win)
    expect(w.attrs.has('data-mocky-still')).toBe(true)
  })
})
