import { describe, expect, it } from 'vitest'
import { changeScreenVisual, dropVisualReference, dropVisualValues, findScreenVisuals, setDocFormat, setVisualDirection, setVisualEmphasis, setVisualItemIcon, visualPaletteOf } from './read'
import { checkVisualFigures } from './check'

const SCREEN = `export default function App() {
  return (
    <Doc format="slides">
      <Page className="flex flex-col p-12">
        <div className="flex-1 min-h-0">
          <Visual
            family="stats"
            alternatives={["bars", "donut", "nope"]}
            colors={["#0f766e"]}
            doc={{
              title: "Une année en chiffres",
              items: [
                { label: "Élèves suivis", value: 240, unit: "élèves" },
                { label: "Bénévoles", value: 38 },
                { label: "Taux de réussite", value: 92, unit: "%", detail: "au brevet" },
              ],
            }}
            className="w-full h-full"
          />
        </div>
      </Page>
    </Doc>
  )
}`

describe('reading a screen’s visuals', () => {
  it('reads the family, the alternatives it proposed and the content as data', async () => {
    const [v] = await findScreenVisuals(SCREEN)
    expect(v.family).toBe('stats')
    expect(v.variant).toBeNull()
    expect(v.alternatives).toEqual(['bars', 'donut'])
    expect(v.doc?.items.map((i) => i.value)).toEqual([240, 38, 92])
  })

  it('follows a doc held in a top-level const, and refuses one it would have to compute', async () => {
    const named = `const DATA = { items: [{ label: "A" }, { label: "B", value: -3 }] }
export default function App() { return <Visual family="bars" doc={DATA} /> }`
    expect((await findScreenVisuals(named))[0].doc?.items[1].value).toBe(-3)
    const computed = `export default function App() { const n = 3; return <Visual family="bars" doc={{ items: [{ label: "A", value: n }] }} /> }`
    expect((await findScreenVisuals(computed))[0].doc).toBeNull()
    expect(await findScreenVisuals('not ( code')).toEqual([])
  })
})

describe('switching a visual without a model', () => {
  it('rewrites the family, and keeps the family it leaves among the proposals', async () => {
    const next = await changeScreenVisual(SCREEN, 0, { family: 'bars' })
    expect(next).toBe(SCREEN.replace('family="stats"', 'family="bars"').replace('alternatives={["bars", "donut", "nope"]}', 'alternatives={["stats","donut"]}'))
    expect((await findScreenVisuals(next!))[0].alternatives).toEqual(['stats', 'donut'])
  })

  it('adds a variant the code did not write', async () => {
    const next = await changeScreenVisual(SCREEN, 0, { variant: 'outline' })
    expect(next).toContain('<Visual variant="outline"')
    expect((await findScreenVisuals(next!))[0].variant).toBe('outline')
  })

  it('switches the motion like the look, and reads it back', async () => {
    const next = await changeScreenVisual(SCREEN, 0, { motion: 'flow' })
    expect(next).toContain('<Visual motion="flow"')
    expect((await findScreenVisuals(next!))[0].motion).toBe('flow')
    const off = await changeScreenVisual(next!, 0, { motion: 'none' })
    expect((await findScreenVisuals(off!))[0].motion).toBe('none')
    expect(await changeScreenVisual(SCREEN, 0, { motion: 'spin' as never })).toBeNull()
  })

  it('refuses an unknown family, an unknown visual or a change that changes nothing', async () => {
    expect(await changeScreenVisual(SCREEN, 0, { family: 'pie' as never })).toBeNull()
    expect(await changeScreenVisual(SCREEN, 3, { family: 'bars' })).toBeNull()
    expect(await changeScreenVisual(SCREEN, 0, { family: 'stats' })).toBeNull()
  })
})

describe('taking a made-up figure out', () => {
  it('removes value and unit of the named items, and leaves code that parses', async () => {
    const next = await dropVisualValues(SCREEN, 0, [0, 2])
    expect(next).not.toBeNull()
    const [v] = await findScreenVisuals(next!)
    expect(v.doc?.items).toEqual([{ label: 'Élèves suivis' }, { label: 'Bénévoles', value: 38 }, { label: 'Taux de réussite', detail: 'au brevet' }])
  })

  it('keeps every figure the request gave, under the forms a writer uses for it', async () => {
    const text = 'Cette année : 240 élèves suivis, 38 bénévoles, 92 % de réussite au brevet.'
    const out = await checkVisualFigures(SCREEN, text)
    expect(out.dropped).toEqual([])
    expect(out.code).toBe(SCREEN)
  })

  it('drops the figures the request never gave, and says which', async () => {
    const out = await checkVisualFigures(SCREEN, 'Une année avec 240 élèves suivis et beaucoup de bénévoles.')
    expect(out.dropped.map((d) => d.label)).toEqual(['Bénévoles', 'Taux de réussite'])
    const [v] = await findScreenVisuals(out.code)
    expect(v.doc?.items.map((i) => i.value)).toEqual([240, undefined, undefined])
  })
})

describe('making a visual in another size', () => {
  it('rewrites the page format of the document and nothing else', async () => {
    const next = await setDocFormat(SCREEN, 'social-square')
    expect(next).toBe(SCREEN.replace('<Doc format="slides">', '<Doc format="social-square">'))
    expect(await setDocFormat(SCREEN, 'slides')).toBeNull()
    expect(await setDocFormat('export default () => <div />', 'a4')).toBeNull()
    expect(await setDocFormat(SCREEN, 'x" onClick="')).toBeNull()
  })
})

describe('the direction, written on the visuals', () => {
  it('writes the corners and the display face on a visual that does not say them', async () => {
    const next = await setVisualDirection(SCREEN, { radius: '0px', headingFont: 'Archivo Black' })
    expect(next).toContain('<Visual radius="0px" headingFont="Archivo Black"')
    // The rest of the screen is untouched.
    expect(next!.replace(' radius="0px" headingFont="Archivo Black"', '')).toBe(SCREEN)
  })

  it('leaves alone what the visual already says, and writes nothing twice', async () => {
    const once = await setVisualDirection(SCREEN, { radius: '0px', headingFont: 'Archivo Black' })
    expect(await setVisualDirection(once!, { radius: '14px', headingFont: 'Inter' })).toBeNull()
  })

  it('writes only a length and a face name, never what a document could smuggle', async () => {
    expect(await setVisualDirection(SCREEN, { radius: '0px" onClick={alert(1)}', headingFont: 'x" style={{}}' })).toBeNull()
    expect(await setVisualDirection(SCREEN, {})).toBeNull()
  })
})


describe('the direction’s colours, written on a visual that cannot be seen', () => {
  // A real poster: the model passed the page's ivory, sand, white and clay pink,
  // never its brick red, and the diagram came back grey.
  const TOKENS = [
    { hex: '#FAF7F2', role: 'bg' }, { hex: '#1A1A19', role: 'text' }, { hex: '#A52D24', role: 'other' },
    { hex: '#52524F', role: 'muted' }, { hex: '#FFFFFF', role: 'surface' }, { hex: '#E5DCCF', role: 'other' }, { hex: '#F1DAD3', role: 'other' },
  ]
  const PALE = SCREEN.replace('colors={["#0f766e"]}', 'colors={["#f1dad3", "#e5dccf", "#ffffff", "#faf7f2"]}')

  it('reads the strong colours, accents first, and a grey with body beside a lone one', () => {
    expect(visualPaletteOf(TOKENS)).toEqual(['#a52d24', '#52524f'])
    expect(visualPaletteOf([{ hex: '#e11d48', role: 'other' }, { hex: '#2563eb', role: 'accent' }])).toEqual(['#2563eb', '#e11d48'])
    expect(visualPaletteOf([{ hex: '#faf7f2', role: 'bg' }, { hex: '#52524f', role: 'muted' }])).toEqual([])
  })

  it('replaces colours of which none can be seen, and only those', async () => {
    const next = await setVisualDirection(PALE, { palette: visualPaletteOf(TOKENS) })
    expect(next).toBe(SCREEN.replace('colors={["#0f766e"]}', 'colors={["#a52d24","#52524f"]}'))
    expect(await setVisualDirection(next!, { palette: ['#2563eb'] })).toBeNull()
    expect(await setVisualDirection(SCREEN, { palette: ['#a52d24'] })).toBeNull()
  })

  it('writes them on a visual that names none, and leaves computed colours alone', async () => {
    const none = SCREEN.replace(/\s*colors=\{\["#0f766e"\]\}/, '')
    expect(await setVisualDirection(none, { palette: ['#a52d24'] })).toContain('<Visual colors={["#a52d24"]}')
    const computed = SCREEN.replace('colors={["#0f766e"]}', 'colors={PALETTE}')
    expect(await setVisualDirection(computed, { palette: ['#a52d24'] })).toBeNull()
    expect(await setVisualDirection(PALE, { palette: ['#a52d24" onClick="x'] })).toBeNull()
  })
})

describe('icons, written without a model', () => {
  const WITH_ICONS = SCREEN.replace('{ label: "Bénévoles", value: 38 }', '{ label: "Bénévoles", value: 38, icon: "Users" }')

  it('writes an icon style on a visual that draws icons and says none', async () => {
    const next = await setVisualDirection(WITH_ICONS, { icons: true })
    expect(next).toContain('<Visual iconStyle="duotone"')
    expect(await setVisualDirection(next!, { icons: true })).toBeNull()
    // The direction decides which.
    const bold = await setVisualDirection(WITH_ICONS, { icons: true, radius: '0px', headingFont: 'Archivo Black' })
    expect(bold).toContain('iconStyle="fill"')
  })

  it('writes none on a visual that draws no icon', async () => {
    expect(await setVisualDirection(SCREEN, { icons: true })).toBeNull()
  })

  it('switches the style from the dialog, and refuses a style it does not know', async () => {
    const next = await changeScreenVisual(WITH_ICONS, 0, { iconStyle: 'thin' })
    expect(next).toContain('<Visual iconStyle="thin"')
    expect((await findScreenVisuals(next!))[0].iconStyle).toBe('thin')
    expect(await changeScreenVisual(WITH_ICONS, 0, { iconStyle: 'light' as any })).toBeNull()
  })

  it('sets one item’s icon, replacing or adding it, and nothing else', async () => {
    const replaced = await setVisualItemIcon(WITH_ICONS, 0, 1, 'HandHeart')
    expect(replaced).toBe(WITH_ICONS.replace('icon: "Users"', 'icon: "hand-heart"'))
    const added = await setVisualItemIcon(WITH_ICONS, 0, 0, 'student')
    expect(added).toBe(WITH_ICONS.replace('unit: "élèves" }', 'unit: "élèves", icon: "student" }'))
    expect(await setVisualItemIcon(WITH_ICONS, 0, 0, 'no-such-icon')).toBeNull()
    expect(await setVisualItemIcon(WITH_ICONS, 0, 9, 'student')).toBeNull()
  })
})

describe('the star and the reference, written without a model', () => {
  it('marks one item, and takes the mark off every other', async () => {
    const one = await setVisualEmphasis(SCREEN, 0, 2)
    expect(one).toBe(SCREEN.replace('detail: "au brevet" }', 'detail: "au brevet", emphasis: true }'))
    const moved = await setVisualEmphasis(one!, 0, 0)
    expect((await findScreenVisuals(moved!))[0].doc!.items.map((it) => !!it.emphasis)).toEqual([true, false, false])
    const none = await setVisualEmphasis(moved!, 0, null)
    expect(none).toBe(SCREEN)
    expect(await setVisualEmphasis(SCREEN, 0, null)).toBeNull()
    expect(await setVisualEmphasis(SCREEN, 0, 7)).toBeNull()
  })

  it('takes out a reference line whose figure the text never gave, and keeps a stated one', async () => {
    const withRef = SCREEN.replace('title: "Une année en chiffres",', 'title: "Une année en chiffres", reference: { value: 300, label: "Objectif" },')
    const without = await dropVisualReference(withRef, 0)
    expect(without).not.toContain('reference')
    expect((await findScreenVisuals(without!))[0].doc).toEqual((await findScreenVisuals(SCREEN))[0].doc)
    const kept = await checkVisualFigures(withRef, 'Nous suivons 240 élèves avec 38 bénévoles, 92 % de réussite, objectif 300 élèves.')
    expect(kept.code).toBe(withRef)
    const dropped = await checkVisualFigures(withRef, 'Nous suivons 240 élèves avec 38 bénévoles, 92 % de réussite.')
    expect(dropped.code).not.toContain('reference')
    expect(dropped.dropped).toEqual([{ label: 'Objectif', value: 300 }])
  })
})

describe('compositions, written without a model', () => {
  it('sets a composition the family knows, and refuses one it does not', async () => {
    const hero = await changeScreenVisual(SCREEN, 0, { layout: 'hero' })
    expect(hero).toContain('<Visual layout="hero"')
    expect((await findScreenVisuals(hero!))[0].layout).toBe('hero')
    expect(await changeScreenVisual(SCREEN, 0, { layout: 'bento' })).toBeNull()
  })

  it('takes a composition off when the new family does not know it, and keeps one it does', async () => {
    const hero = await changeScreenVisual(SCREEN, 0, { layout: 'hero' })
    const bars = await changeScreenVisual(hero!, 0, { family: 'bars' })
    expect(bars).not.toContain('layout=')
    const both = await changeScreenVisual(hero!, 0, { family: 'bars', layout: 'lollipop' })
    expect(both).toContain('layout="lollipop"')
    expect((await findScreenVisuals(both!))[0].family).toBe('bars')
  })
})

describe('the decor, checked without a model', () => {
  const withDecor = (decor: string) => SCREEN.replace('<Visual\n', `<Visual decor="${decor}"\n`).replace('<Visual\r\n', `<Visual decor="${decor}"\r\n`)

  it('keeps a decor made only of what is allowed', async () => {
    const code = withDecor("<circle cx='90' cy='10' r='8' fill='#0f766e'/>")
    expect((await findScreenVisuals(code))[0].decor).toContain('circle')
    const { checkVisualDecor } = await import('./check')
    expect(await checkVisualDecor(code)).toEqual({ code, removed: 0 })
  })

  it('takes off whole a decor that carries anything refused, and the tag reads as before', async () => {
    const code = withDecor("<circle cx='90' cy='10' r='8'/><text>Promo</text>")
    const { checkVisualDecor } = await import('./check')
    const out = await checkVisualDecor(code)
    expect(out.removed).toBe(1)
    expect(out.code).toBe(SCREEN)
  })

  it('holds the model’s own drawings (motifs, scene) to the same rule', async () => {
    const withArt = (name: string, svg: string) => SCREEN.replace('<Visual\n', `<Visual ${name}="${svg}"\n`).replace('<Visual\r\n', `<Visual ${name}="${svg}"\r\n`)
    const { checkVisualDecor } = await import('./check')
    const kept = withArt('motifs', "<g id='m1'><circle cx='50' cy='50' r='20' fill='#0f766e'/></g>")
    expect((await findScreenVisuals(kept))[0].motifs).toContain('m1')
    expect(await checkVisualDecor(kept)).toEqual({ code: kept, removed: 0 })
    const refused = withArt('scene', "<rect width='100' height='100'/><image href='x.png'/>")
    const out = await checkVisualDecor(refused)
    expect(out.removed).toBe(1)
    expect(out.code).toBe(SCREEN)
  })
})

describe('the figures of the data families', () => {
  const SLOPE = `export default () => <Visual family="slope" doc={{ items: [{ label: "Nord", from: 120, value: 180 }, { label: "Sud", from: 90, value: 75 }] }} />`
  const SANKEY = `export default () => <Visual family="sankey" doc={{ items: [{ label: "A" }, { label: "B" }, { label: "C" }], relations: [{ from: 0, to: 1, value: 40 }, { from: 0, to: 2, value: 60 }] }} />`

  it('checks a slope’s earlier figure like its later one, and takes both out together', async () => {
    const kept = await checkVisualFigures(SLOPE, 'Nord passe de 120 à 180, Sud de 90 à 75.')
    expect(kept.code).toBe(SLOPE)
    const out = await checkVisualFigures(SLOPE, 'Nord passe de 120 à 180, Sud de 90 à 70.')
    expect(out.code).toContain('{ label: "Sud" }')
    expect(out.code).toContain('from: 120, value: 180')
  })

  it('reads a fall the text gives as a size: "a fall of 80" is the -80 of a waterfall', async () => {
    const WF = `export default () => <Visual family="waterfall" doc={{ items: [{ label: "Début", value: 200 }, { label: "Baisse", value: -80 }, { label: "Fin", value: 120 }] }} />`
    expect((await checkVisualFigures(WF, 'De 200, une baisse de 80, à 120.')).code).toBe(WF)
  })

  it('takes out a flow the text never gave, and keeps the link', async () => {
    const kept = await checkVisualFigures(SANKEY, 'A envoie 40 vers B et 60 vers C.')
    expect(kept.code).toBe(SANKEY)
    const out = await checkVisualFigures(SANKEY, 'A envoie 40 vers B.')
    expect(out.code).toContain('{ from: 0, to: 2 }')
    expect(out.code).toContain('{ from: 0, to: 1, value: 40 }')
    expect(out.dropped.map((d) => d.value)).toEqual([60])
  })
})
