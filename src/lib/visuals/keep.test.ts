import { describe, expect, it } from 'vitest'
import { findScreenVisuals, keepVisualsOnRestyle } from './read'

const BEFORE = `export default function App() {
  return (
    <main className="bg-[#ffffff] text-[#111827]">
      <h1 className="text-[#4f46e5]">Programme</h1>
      <Visual
        family="timeline"
        colors={["#4f46e5", "#22c55e"]}
        ink="#111827"
        ground="#ffffff"
        radius="12px"
        doc={{ title: "La journée", items: [{ label: "Accueil", detail: "9 h" }, { label: "Ateliers", detail: "10 h" }] }}
        className="w-full h-full"
      />
    </main>
  )
}`

const DIRECTION = `# Design System
## Color tokens
- Background: #0a0a0a
- Text: #fafafa
- Primary: #facc15
- Accent: #f97316
## Typography
- Display: Archivo Black
- Body: Inter
## Spacing & radius
- Radius: 0px`

describe('keepVisualsOnRestyle', () => {
  it('puts back what a diagram says and gives it the new look', async () => {
    // The model redrew the content and left the old palette on the diagram.
    const after = BEFORE
      .replace('bg-[#ffffff] text-[#111827]', 'bg-[#0a0a0a] text-[#fafafa]')
      .replace('text-[#4f46e5]', 'text-[#facc15]')
      .replace('family="timeline"', 'family="steps"')
      .replace('label: "Ateliers"', 'label: "Workshops"')
    const { code, restored } = await keepVisualsOnRestyle(BEFORE, after, DIRECTION)
    expect(restored).toBe(1)
    const [v] = await findScreenVisuals(code)
    expect(v.family).toBe('timeline')
    expect(v.doc?.items.map((i) => i.label)).toEqual(['Accueil', 'Ateliers'])
    expect(code).toContain('ground="#0a0a0a"')
    expect(code).toContain('ink="#fafafa"')
    // The yellow is too pale to draw a diagram on paper (isStrongVisualColor).
    expect(code).toContain('colors={["#f97316"]}')
    expect(code).toContain('radius="0px"')
    expect(code).toContain('headingFont="Archivo Black"')
  })

  it('keeps a colour the model did change', async () => {
    const after = BEFORE.replace('ground="#ffffff"', 'ground="#171717"').replace('ink="#111827"', 'ink="#fafafa"')
    const { code } = await keepVisualsOnRestyle(BEFORE, after, DIRECTION)
    expect(code).toContain('ground="#171717"')
  })

  it('refuses a restyle that removed a diagram', async () => {
    const after = `export default function App() { return <main className="bg-[#0a0a0a]"><h1>Programme</h1></main> }`
    await expect(keepVisualsOnRestyle(BEFORE, after, DIRECTION)).rejects.toMatchObject({ name: 'VisualLostError', lost: 1 })
  })

  it('follows a diagram the restyle moved, rather than writing one over another', async () => {
    const two = (a: string, b: string) => `export default function App() { return <main>${a}<p>x</p>${b}</main> }`
    const v = (family: string, label: string) => `<Visual family="${family}" doc={{ items: [{ label: "${label}" }, { label: "Deux" }] }} />`
    const { code, restored } = await keepVisualsOnRestyle(two(v('timeline', 'A'), v('pyramid', 'B')), two(v('pyramid', 'B'), v('timeline', 'A')), DIRECTION)
    expect(restored).toBe(0)
    expect((await findScreenVisuals(code)).map((x) => x.family)).toEqual(['pyramid', 'timeline'])
  })

  it('puts back the composition and the drawings made for a diagram', async () => {
    const was = BEFORE.replace('family="timeline"', `family="timeline" layout="vertical" motifs='<g id="m1"><path d="M0 0" /></g>'`)
    const { code, restored } = await keepVisualsOnRestyle(was, BEFORE, DIRECTION)
    expect(restored).toBe(1)
    const [x] = await findScreenVisuals(code)
    expect(x.layout).toBe('vertical')
    expect(x.motifs).toBe('<g id="m1"><path d="M0 0" /></g>')
  })

  it('never repaints a locked diagram, whether the lock is on it or around it', async () => {
    for (const locked of [BEFORE.replace('<Visual\n', '<Visual data-mocky-lock="abc"\n'), BEFORE.replace('<main ', '<main data-mocky-lock="abc" ')]) {
      expect((await keepVisualsOnRestyle(locked, locked, DIRECTION)).code).toBe(locked)
    }
  })

  it('writes no page or ink the direction does not state', async () => {
    const { code } = await keepVisualsOnRestyle(BEFORE, BEFORE, '# Design System\n- Accent: #f97316')
    expect(code).toContain('ground="#ffffff"')
    expect(code).toContain('ink="#111827"')
  })

  it('leaves a screen without diagrams alone', async () => {
    const plain = 'export default function App() { return <main /> }'
    expect(await keepVisualsOnRestyle(plain, plain, DIRECTION)).toEqual({ code: plain, restored: 0 })
  })
})
