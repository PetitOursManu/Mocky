import { describe, expect, it } from 'vitest'
import { translate, type TranslationKey } from '../../i18n'
import { CAPABILITIES } from '../capabilities/registry'
import { DOCUMENT_EXCLUDED_CAPS, documentPipeline } from '../documentMode'
import {
  POPUP_PHRASES,
  SUBJECT_USAGE,
  USAGES,
  USAGE_SUBJECTS,
  liveIn,
  offeredOn,
  requestAsksForPopUp,
  stillDocumentNotice,
  stillDocumentSection,
  subjectList,
  usageOf,
  webOnlyAsked,
} from './usage'

/**
 * Print, web, or both: one table, and everything a person reads about it.
 *
 * The bug this exists for is in the second block — an A4 flyer asked for a
 * pop-up card and got neither a card nor a word about it.
 */

const fr = (key: TranslationKey, vars?: Record<string, string | number>) => translate('fr', key, vars)
const en = (key: TranslationKey, vars?: Record<string, string | number>) => translate('en', key, vars)

describe('the table', () => {
  it('gives every subject one of the three usages', () => {
    for (const s of USAGE_SUBJECTS) expect(USAGES, s).toContain(SUBJECT_USAGE[s])
    expect(usageOf('plate')).toBe('print')
    expect(usageOf('play')).toBe('web')
    expect(usageOf('popup')).toBe('web')
    expect(usageOf('motion')).toBe('web')
    expect(usageOf('place')).toBe('both')
    expect(usageOf('figure')).toBe('both')
  })

  it('offers a web page everything, and a document nothing that is only a web page’s', () => {
    for (const s of USAGE_SUBJECTS) expect(offeredOn(s, false), s).toBe(true)
    expect(USAGE_SUBJECTS.filter((s) => offeredOn(s, true))).toEqual(['plate', 'place', 'figure'])
  })

  it('has a name and a sentence for each, in both languages', () => {
    for (const t of [fr, en]) {
      for (const u of USAGES) {
        expect(t(`visuals.usage.${u}`)).not.toContain('visuals.usage')
        expect(t(`visuals.usage.${u}.help`)).not.toContain('visuals.usage')
      }
      for (const s of USAGE_SUBJECTS) expect(t(`visuals.usage.subject.${s}`)).not.toContain('visuals.usage')
    }
  })
})

describe('what a document is asked for and cannot carry', () => {
  it('reads a pop-up card off the request with the words that offer it to a web page', () => {
    expect(requestAsksForPopUp('Flyer A4 pour un festival, avec une carte pop-up de la scène')).toBe(true)
    expect(requestAsksForPopUp('a pop-up card of the shop')).toBe(true)
    expect(requestAsksForPopUp('un théâtre de papier de la rue')).toBe(true)
    // "pop-up" alone is a cookie banner, and a pop-up shop is a shop.
    expect(requestAsksForPopUp('une boutique pop-up à Lyon')).toBe(false)
    expect(requestAsksForPopUp('a newsletter pop-up')).toBe(false)
    expect(requestAsksForPopUp('')).toBe(false)
    // One list: the registry offers the interaction kit on exactly these.
    const interact = CAPABILITIES.find((c) => c.id === 'interact')!
    for (const p of POPUP_PHRASES) expect(interact.triggers.keywords, p).toContain(p)
  })

  it('is the very kit a document does not get: that is why the request must be answered', () => {
    expect(DOCUMENT_EXCLUDED_CAPS).toContain('interact')
    expect(documentPipeline('a4').caps(['interact', 'icons'])).not.toContain('interact')
  })

  it('lists what was asked, the play word counting alone only on a diagram', () => {
    expect(webOnlyAsked('Flyer A4 pour un festival, avec une carte pop-up de la scène')).toEqual(['popup'])
    expect(webOnlyAsked('un schéma jouable du parcours de commande')).toEqual(['play'])
    expect(webOnlyAsked('le parcours d’une commande, jouable')).toEqual([])
    expect(webOnlyAsked('le parcours d’une commande, jouable', true)).toEqual(['play'])
    expect(webOnlyAsked('un diagramme interactif et une carte pop-up du magasin')).toEqual(['play', 'popup'])
    expect(webOnlyAsked('Flyer A4 pour un festival de jazz')).toEqual([])
    expect(webOnlyAsked(null)).toEqual([])
  })

  it('never reads a movement off a request: a lively party is not an animated diagram', () => {
    expect(webOnlyAsked('une frise pour une soirée animée')).toEqual([])
  })

  it('tells the model what to draw instead, and nothing when nothing was asked', () => {
    expect(stillDocumentSection([])).toBe('')
    const play = stillDocumentSection(['play'])
    expect(play).toContain('A STILL DOCUMENT')
    expect(play).toContain('no `play`')
    expect(play).not.toContain('pop-up')
    const both = stillDocumentSection(['play', 'popup'])
    expect(both).toContain('pop-up card')
    expect(both).toContain('no 3D transform')
    // A plan is at home on paper: nothing to say about it.
    expect(stillDocumentSection(['place'])).toBe('')
  })

  it('tells the person, naming what was asked and where to ask for it', () => {
    expect(subjectList(fr, ['play'])).toBe('Schéma jouable')
    expect(subjectList(fr, ['play', 'popup'])).toBe('Schéma jouable et carte pop-up')
    expect(subjectList(en, ['play', 'popup', 'motion'])).toBe('Playable diagram, pop-up card and animated diagram')
    const said = stillDocumentNotice(fr, ['popup'])
    expect(said.startsWith('Carte pop-up')).toBe(true)
    expect(said).toContain('page web')
    expect(stillDocumentNotice(en, ['popup'])).toContain('web page')
  })
})

describe('what a file shows still', () => {
  const page = (inner: string) => `export default function App() {\n  return (\n    <Doc format="a4"><Page>\n      ${inner}\n    </Page></Doc>\n  )\n}`

  it('finds nothing on a document of plates and text', async () => {
    expect(await liveIn(page('<h1>Festival</h1>'))).toEqual([])
    expect(await liveIn(page('<Visual family="flow" doc={{ items: [{ label: "A" }, { label: "B" }] }} />'))).toEqual([])
    expect(await liveIn(page('<Visual family="flow" motion="none" doc={{ items: [{ label: "A" }, { label: "B" }] }} />'))).toEqual([])
  })

  it('finds a movement and a machine by reading the visuals, not the words around them', async () => {
    expect(await liveIn(page('<Visual family="flow" motion="reveal" doc={{ items: [{ label: "A" }, { label: "B" }] }} />'))).toEqual(['motion'])
    expect(
      await liveIn(page('<Visual family="flow" doc={{ items: [{ label: "A" }, { label: "B" }], play: { events: [{ label: "Go", moves: [{ from: 0, to: 1 }] }] } }} />')),
    ).toEqual(['play'])
    // The word in a sentence is not a machine.
    expect(await liveIn(page('<p>play: press the button, motion="reveal"</p>'))).toEqual([])
  })

  it('finds a pop-up card and a neighbourhood plan by their components', async () => {
    expect(await liveIn(page('<PopUp3D open="view"><PopLayer at={0.2}>x</PopLayer></PopUp3D>'))).toEqual(['popup'])
    expect(await liveIn(page(`<PlaceScene place="${'a'.repeat(64)}" />`))).toEqual(['place'])
    // A component of the screen's own whose name only begins the same is not one.
    expect(await liveIn(page('<PopUp3DLegend />'))).toEqual([])
  })

  it('finds a technical figure only when it has a part to move: at rest it is a still already', async () => {
    expect(await liveIn(page('<IsoFigure solids={[]} parts={[]} />'))).toEqual([])
    expect(await liveIn(page('<IsoFigure solids={[]} control={{ kind: "slide", part: "a", move: [0, 0, -1] }} />'))).toEqual(['figure'])
  })
})
