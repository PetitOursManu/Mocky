import { describe, expect, it } from 'vitest'
import { DRAWING_KINDS, POPUP_CHOSEN_SECTION, defaultDrawing, drawingsFor, drawingsNamedIn, isDrawingKind, orderDrawings, pickFits, visualPageNote, type DrawingPick } from './drawings'
import { SUBJECT_USAGE } from './usage'

/**
 * The drawing a person chooses (the picker, an assistant): what a screen may
 * be offered, in which order, and which one leads.
 */
describe('what a screen may be offered', () => {
  it('reads the usage table: all of them on the web, the still ones on paper', () => {
    expect(drawingsFor('web', true)).toEqual([...DRAWING_KINDS])
    expect(drawingsFor('print', true)).toEqual(DRAWING_KINDS.filter((k) => SUBJECT_USAGE[k] !== 'web'))
    expect(drawingsFor('print', true)).toEqual(['figure', 'place'])
  })

  it('offers no plan on an instance that reads no map', () => {
    expect(drawingsFor('web', false)).not.toContain('place')
    expect(drawingsFor('print', false)).toEqual(['figure'])
  })

  it('knows its own kinds, and no other', () => {
    for (const k of DRAWING_KINDS) expect(isDrawingKind(k)).toBe(true)
    for (const no of ['family', 'plate', 'motion', '', null, 3]) expect(isDrawingKind(no)).toBe(false)
  })
})

describe('the order they are shown in', () => {
  const web = drawingsFor('web', true)

  it('reads what the request names, in its own words', () => {
    expect(drawingsNamedIn('un blueprint de la pompe')).toEqual(['figure'])
    expect(drawingsNamedIn('plan de quartier : 12 rue des Lilas, Lyon')).toEqual(['place'])
    expect(drawingsNamedIn('une carte pop-up de la boutique')).toEqual(['popup'])
    expect(drawingsNamedIn('le parcours d’une commande, interactif')).toEqual(['play'])
    expect(drawingsNamedIn('Le programme du festival')).toEqual([])
    expect(drawingsNamedIn(null)).toEqual([])
  })

  it('puts what the request names first, then what the decision ranked, then the rest', () => {
    expect(orderDrawings(web, [], 'Le programme')).toEqual([...DRAWING_KINDS])
    expect(orderDrawings(web, [{ id: 'popup', p: 0.6 }], 'Le programme')[0]).toBe('popup')
    expect(orderDrawings(web, [{ id: 'popup', p: 0.6 }], 'un blueprint de la pompe').slice(0, 2)).toEqual(['figure', 'popup'])
    // Only what was offered comes back: paper is never shown a drawing to handle.
    expect(orderDrawings(drawingsFor('print', true), [{ id: 'play', p: 0.9 }], 'x')).toEqual(['figure', 'place'])
  })
})

describe('the one selected when the window opens', () => {
  const web = drawingsFor('web', true)

  it('is the catalogue’s best when nothing says a worked drawing is the right one', () => {
    expect(defaultDrawing(web, [], 'Le programme du festival', 'conveyor')).toEqual({ kind: 'family', family: 'conveyor' })
  })

  it('is a worked drawing the request names, before one the decision chose', () => {
    expect(defaultDrawing(web, [{ id: 'play', p: 0.8 }], 'Le parcours', 'conveyor')).toEqual({ kind: 'play' })
    expect(defaultDrawing(web, [{ id: 'play', p: 0.8 }], 'un blueprint de la pompe', 'conveyor')).toEqual({ kind: 'figure' })
  })

  it('is never a drawing the screen cannot carry', () => {
    const paper = drawingsFor('print', true)
    expect(defaultDrawing(paper, [{ id: 'play', p: 0.9 }], 'une carte pop-up', 'conveyor')).toEqual({ kind: 'family', family: 'conveyor' })
  })

  it('falls back on the first worked drawing when nothing was ranked, and on nothing when nothing is offered', () => {
    expect(defaultDrawing(web, [], 'x', null)).toEqual({ kind: 'play' })
    expect(defaultDrawing([], [], 'x', null)).toBeNull()
  })
})

describe('what the generation is told', () => {
  it('says what goes ON a pop-up card, which a keyword never did', () => {
    expect(POPUP_CHOSEN_SECTION).toContain('<PopUp3D>')
    expect(POPUP_CHOSEN_SECTION).toContain('CLOSED card first')
    expect(POPUP_CHOSEN_SECTION).toContain('draw nothing else in its place')
  })

  it('makes the chosen drawing the page’s own on a Visual', () => {
    expect(visualPageNote('PlaceScene')).toContain('no <Visual>')
    expect(visualPageNote('PlaceScene')).toContain('<PlaceScene>')
  })
})

/**
 * "Choisir", on the Schémas option: the drawing is chosen ahead of the run, and
 * the run takes it without asking again — while it still fits the screen.
 */
describe('a drawing chosen ahead of the run', () => {
  const play: DrawingPick = { choice: { kind: 'play' }, support: 'web' }
  const figure: DrawingPick = { choice: { kind: 'figure' }, support: 'print' }
  const family: DrawingPick = { choice: { kind: 'family', family: 'conveyor' }, support: 'web' }

  it('is taken when the screen still goes where it was chosen for', () => {
    expect(pickFits(play, 'web')).toBe(true)
    expect(pickFits(figure, 'print')).toBe(true)
    expect(pickFits(family, 'web')).toBe(true)
  })

  it('is not carried onto another support in silence: the window opens again', () => {
    // Chosen for a web page, and the type was changed to Flyer since.
    expect(pickFits(play, 'print')).toBe(false)
    expect(pickFits(family, 'print')).toBe(false)
    expect(pickFits(figure, 'web')).toBe(false)
  })

  it('stands on its own answer when nothing says where the screen goes', () => {
    expect(pickFits(play, null)).toBe(true)
    expect(pickFits(figure, null)).toBe(true)
    // Never a drawing its own support cannot carry, wherever it came from.
    expect(pickFits({ choice: { kind: 'popup' }, support: 'print' }, null)).toBe(false)
  })

  it('is nothing when nothing was chosen', () => {
    expect(pickFits(null, 'web')).toBe(false)
    expect(pickFits(undefined, null)).toBe(false)
  })
})
