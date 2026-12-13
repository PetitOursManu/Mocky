import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import DiagramPicker from './DiagramPicker'
import UsageBadge from './UsageBadge'
import { drawingSample } from './drawingSamples'
import { DRAWING_KINDS } from '../lib/visuals/drawings'
import { USAGES } from '../lib/visuals/usage'
import type { DiagramRanking } from '../lib/visuals/choose'
import { partsEn, partsFr } from '../i18n/parts'

/**
 * The window a person chooses a drawing in (lib/visuals/drawings.ts, G6/G7):
 * where the screen goes, the worked drawings that support can carry, then the
 * catalogue. What it SHOWS is looked at in the kit lab (scripts/kit-lab/picker);
 * what it offers, and to whom, is held here.
 */
describe('the diagram picker', () => {
  const none: DiagramRanking = { families: [], drawings: [] }
  const open = (over: Partial<Parameters<typeof DiagramPicker>[0]> = {}) =>
    renderToStaticMarkup(<DiagramPicker ranking={none} support="print" text="Le programme du festival" onPick={() => {}} onCancel={() => {}} {...over} />)
  const offered = (html: string) => [...html.matchAll(/data-picker-drawing="([a-z]+)"/g)].map((m) => m[1])

  it('states where the screen goes when its type says it, and asks nothing', () => {
    const paper = open()
    expect(paper).toContain('role="dialog"')
    expect(paper).toContain('data-picker-support="print"')
    expect(paper).toContain(partsFr['visuals.picker.usage'])
    expect(paper).not.toContain('data-picker-ask')
    const web = open({ support: 'web' })
    expect(web).toContain('data-picker-support="web"')
    expect(web).toContain(partsFr['visuals.picker.usageWeb'])
  })

  it('offers paper only the drawings that are complete as a still, and the web all of them', () => {
    expect(offered(open({ places: true }))).toEqual(['figure', 'place'])
    expect(offered(open({ support: 'web', places: true })).slice().sort()).toEqual([...DRAWING_KINDS].sort())
    // A plan nobody can read is not offered: the instance does not read maps.
    expect(offered(open({ support: 'web' }))).not.toContain('place')
    expect(offered(open())).toEqual(['figure'])
  })

  it('asks, with two buttons, when nothing says where the screen goes — and proposes nothing before the answer', () => {
    const html = open({ support: null, places: true })
    expect(html).toContain('data-picker-ask')
    expect(html).toContain(`>${partsFr['visuals.picker.ask.print']}<`)
    expect(html).toContain(`>${partsFr['visuals.picker.ask.web']}<`)
    expect(html).toContain(partsFr['visuals.picker.askHint'])
    expect(offered(html)).toEqual([])
    expect(html).not.toContain('data-picker-family')
    // Nothing can be generated on a guess.
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Papier ou web \?<\/button>/)
  })

  it('shows the worked drawings before the catalogue', () => {
    const html = open({ support: 'web', ranking: { families: [{ id: 'conveyor', p: 0.6 }], drawings: [] } })
    expect(html.indexOf('picker-worked')).toBeGreaterThan(0)
    expect(html.indexOf('picker-worked')).toBeLessThan(html.indexOf('picker-catalogue'))
    expect(html).toContain('data-picker-family="conveyor"')
  })

  it('selects the most RELEVANT drawing, a worked one only when the request or the decision says so', () => {
    const pressed = (html: string) => /<button[^>]*data-picker-(?:drawing|family)="([a-z-]+)"[^>]*aria-pressed="true"/.exec(html)?.[1]
    const families = [{ id: 'conveyor' as const, p: 0.6 }]
    // A programme is a diagram: the catalogue's best, though the worked drawings are shown first.
    expect(pressed(open({ support: 'web', ranking: { families, drawings: [] } }))).toBe('conveyor')
    // The decision chose one.
    expect(pressed(open({ support: 'web', ranking: { families, drawings: [{ id: 'play', p: 0.7 }] } }))).toBe('play')
    // The request names one, whatever the decision said.
    expect(pressed(open({ support: 'web', text: 'un blueprint de la pompe', ranking: { families, drawings: [{ id: 'play', p: 0.7 }] } }))).toBe('figure')
    // On paper a drawing to handle is not a candidate, even chosen by the decision.
    expect(pressed(open({ support: 'print', ranking: { families, drawings: [{ id: 'play', p: 0.9 }] } }))).toBe('conveyor')
  })

  it('answers a request that asks paper for a web drawing, before anything is generated', () => {
    const html = open({ text: 'un flyer avec une carte pop-up de la scène' })
    expect(html).toContain('Carte pop-up')
    expect(html).toContain('page web pour le manipuler')
    expect(open()).not.toContain('page web pour le manipuler')
  })

  it('asks for the address when a neighbourhood plan is selected, prefilled from the request', () => {
    const html = open({ support: 'web', places: true, text: 'plan de quartier : 12 rue des Lilas, Lyon' })
    expect(html).toContain(partsFr['visuals.picker.place'])
    expect(html).toContain('value="12 rue des Lilas, Lyon"')
    expect(open({ support: 'web', places: true })).not.toContain(partsFr['visuals.picker.place'])
  })

  it('has a name and a sentence for each worked drawing, in both languages', () => {
    for (const dict of [partsFr, partsEn]) {
      for (const kind of DRAWING_KINDS) {
        expect(dict[`visuals.usage.subject.${kind}`], kind).toBeTruthy()
        expect(dict[`visuals.picker.drawing.${kind}`], kind).toBeTruthy()
      }
    }
  })
})

describe('what the picker draws for a worked drawing', () => {
  it('is a screen of the component it shows, with the kit it needs', () => {
    const colors = ['#2647A7', '#F04624', '#28945B']
    expect(drawingSample('play', 'fr', colors)).toMatchObject({ caps: ['visuals'] })
    expect(drawingSample('play', 'fr', colors)!.code).toMatch(/<Visual family="[a-z-]+" doc=\{.*"play":/)
    expect(drawingSample('figure', 'en', colors)).toMatchObject({ caps: ['figure'] })
    expect(drawingSample('figure', 'en', colors)!.code).toContain('<IsoFigure ')
    expect(drawingSample('popup', 'fr', colors)).toMatchObject({ caps: ['interact'] })
    expect(drawingSample('popup', 'fr', colors)!.code).toContain('<PopUp3D ')
    // A plan is read off a map nobody has read yet: it is shown by its sign.
    expect(drawingSample('place', 'fr', colors)).toBeNull()
  })
})

describe('the usage label', () => {
  it('always writes its word, and explains itself, in both languages', () => {
    for (const usage of USAGES) {
      const html = renderToStaticMarkup(<UsageBadge usage={usage} />)
      expect(html, usage).toContain(`data-usage="${usage}"`)
      expect(html, usage).toContain(`>${partsFr[`visuals.usage.${usage}`]}<`)
      expect(html, usage).toContain(`title="${partsFr[`visuals.usage.${usage}.help`]}"`)
      expect(partsEn[`visuals.usage.${usage}`], usage).toBeTruthy()
    }
  })
})
