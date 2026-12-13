import { describe, expect, it } from 'vitest'
import { CAPABILITIES } from './capabilities/registry'
import { capabilitiesFor } from './capabilities/select'
import { documentPipeline } from './documentMode'
import { requestAsksForPlay, requestAsksForVisual } from './visuals/families'
import {
  FIGURE,
  FIGURE_BOUNDS,
  FIGURE_CAP,
  FIGURE_COMPONENT,
  FIGURE_CONTROLS,
  FIGURE_DETAILS,
  FIGURE_KINDS,
  FIGURE_TONES,
  drawsFigure,
  figureMoves,
  figureSection,
  requestAsksForFigure,
  withoutFigureWords,
} from './figures'
import { FigureSource } from './capabilities/snippets/Figure'

/**
 * A technical figure: when a request asks for one, what a run is told, and the
 * one vocabulary the component, the card and the section all read.
 */

describe('asking for one', () => {
  it('is read off the request by its phrases, in both languages', () => {
    for (const yes of [
      'Une page produit avec un blueprint de la machine à café',
      'un flyer A4 avec une figure technique de l’étau',
      'une vue éclatée du moteur',
      'un dessin isométrique de la borne d’arcade',
      'une illustration en coupe de la pompe',
      'l’écorché d’une montre',
      'un dessin éclaté du moteur',
      'Écorché d’un appareil photo',
      'a landing page with a technical drawing of the valve',
      'an exploded diagram of the pump',
      'an isometric illustration of the server rack',
      'Blueprints of the two prototypes',
    ]) expect(requestAsksForFigure(yes), yes).toBe(true)
  })

  it('is not read into a number, a style word or a figure of speech', () => {
    for (const no of [
      'les chiffres clés et la figure du fondateur',
      'un flyer très technique pour un salon',
      'the figures show a 12 % rise',
      'a service blueprint of the onboarding',
      'anatomy of a great pitch',
      'une fiche technique du produit',
      'un schéma du parcours de commande',
      '',
    ]) expect(requestAsksForFigure(no), no).toBe(false)
    expect(requestAsksForFigure(null)).toBe(false)
  })

  it('takes its own words out of what the diagram readers see: one phrase asks for one drawing', () => {
    const text = 'an interactive exploded diagram of the pump'
    expect(requestAsksForVisual(text)).toBe(true)
    expect(requestAsksForPlay(text)).toBe(true)
    const rest = withoutFigureWords(text)
    expect(requestAsksForVisual(rest)).toBe(false)
    expect(requestAsksForPlay(rest)).toBe(false)
    // A second drawing asked for beside it is still read.
    expect(requestAsksForVisual(withoutFigureWords('une vue éclatée du moteur et un schéma du parcours'))).toBe(true)
  })

  it('tells a screen that draws one, and one that has something to move', () => {
    const still = `<${FIGURE_COMPONENT} solids={[]} />`
    const live = `<${FIGURE_COMPONENT} solids={[]} control={{ kind: "slide", part: "a" }} />`
    expect(drawsFigure(still)).toBe(true)
    expect(drawsFigure(`<${FIGURE_COMPONENT}Legend />`)).toBe(false)
    expect(drawsFigure('<Figure />')).toBe(false)
    expect(figureMoves(still)).toBe(false)
    expect(figureMoves(live)).toBe(true)
    expect(figureMoves('<Slider control={{}} />')).toBe(false)
  })
})

describe('what a run is told', () => {
  it('asks for an object built of many small solids, and states the floor it holds', () => {
    const web = figureSection({ document: false })
    expect(web).toContain('A TECHNICAL FIGURE')
    expect(web).toContain(`<${FIGURE_COMPONENT}>`)
    expect(web).toContain(`At least ${FIGURE_BOUNDS.floor} solids`)
    expect(web).toContain('ONE `control`')
    expect(web).not.toContain('This page is printed')
  })

  it('asks a document for a legend and no control: paper has nobody to move a part', () => {
    const paper = figureSection({ document: true })
    expect(paper).toContain('NO `control`')
    expect(paper).not.toContain('ONE `control`')
    expect(paper).toContain('legend')
  })

  it('makes the figure the page’s drawing on a Visual, whose brief asks for a diagram', () => {
    expect(figureSection({ document: true, visualPage: true })).toContain('no <Visual>')
    expect(figureSection({ document: true })).not.toContain('no <Visual>')
  })
})

describe('one vocabulary', () => {
  const cap = CAPABILITIES.find((c) => c.id === FIGURE_CAP)!
  const card = cap.components![0]

  it('is the one the component is handed', () => {
    expect(FigureSource).toContain(`var MOCKY_ISO = ${JSON.stringify(FIGURE)};`)
    expect(FIGURE.kinds).toBe(FIGURE_KINDS)
  })

  it('is the one the card teaches: every kind, tone, detail, control and bound', () => {
    expect(card.name).toBe(FIGURE_COMPONENT)
    for (const k of FIGURE_KINDS) expect(card.description, k).toContain(`k: "${k}"`)
    for (const t of FIGURE_TONES) expect(card.description, t).toContain(`"${t}"`)
    for (const d of FIGURE_DETAILS) expect(card.description, d).toContain(`"${d}"`)
    for (const c of FIGURE_CONTROLS) expect(card.description, c).toContain(`"${c}"`)
    expect(card.description).toContain(`up to ${FIGURE_BOUNDS.solids}`)
    expect(card.description).toContain(`up to ${FIGURE_BOUNDS.parts}`)
    expect(card.description).toContain(`±${FIGURE_BOUNDS.grid}`)
    // The example in the signature is one the component draws.
    expect(card.signature).toContain(`<${FIGURE_COMPONENT} `)
  })

  it('is never offered by a keyword, and is found again in a screen that uses it', () => {
    expect(cap.triggers.keywords).toEqual([])
    expect(capabilitiesFor([], `export default function App() { return <${FIGURE_COMPONENT} solids={[]} /> }`)).toContain(FIGURE_CAP)
    expect(capabilitiesFor([], 'export default function App() { return <main /> }')).not.toContain(FIGURE_CAP)
  })

  it('stays on a document: a figure is at home on paper', () => {
    expect(documentPipeline('a4').caps([FIGURE_CAP])).toContain(FIGURE_CAP)
  })
})
