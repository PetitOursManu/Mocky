import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import FreeScenePanel from './FreeScenePanel'
import { screenPictures } from '../lib/projectPictures'

/**
 * One panel, drawn for two films (2026-12-15). Motion Ultra is entirely drawn
 * and is offered no picture; Motion is made of the pictures the person chose,
 * then of the ones the target screen shows. What the person reads under the
 * blurb is the only place that difference is said before a film is paid for in
 * minutes, so it is held here.
 */
const HERO = 'a'.repeat(64)
const CAFE = 'b'.repeat(64)
const code = `<img src="https://x.test/api/images/${HERO}" /><img src="/api/images/${CAFE}" /><img src="/api/images/${HERO}" />`
const screens = [{ id: 's1', name: 'Tarifs', prompt: 'Une page de tarifs', pictures: screenPictures(code) }]
const panel = (over: Partial<Parameters<typeof FreeScenePanel>[0]>) => renderToStaticMarkup(<FreeScenePanel look="ultra" projectId="p1" screens={screens} onAdd={() => {}} {...over} />)

describe('the pictures a screen shows', () => {
  it('are read off its code, once each, in the order it names them', () => {
    expect(screenPictures(code)).toEqual([HERO, CAFE])
    expect(screenPictures('')).toEqual([])
    expect(screenPictures(null)).toEqual([])
  })
})

describe('one panel, two films', () => {
  it('says a Motion Ultra film is drawn, and offers it no picture', () => {
    const html = panel({ look: 'ultra', pictures: [{ id: 'chosen01', label: '' }] })
    expect(html).toContain('entièrement dessiné, sans photo')
    expect(html).not.toMatch(/images sont données au film/)
    expect(html).not.toContain('aucune image de la médiathèque')
  })

  it('gives a Motion film the chosen pictures, then the screen’s own', () => {
    const html = panel({ look: 'motion', pictures: [{ id: 'chosen01', label: '' }] })
    expect(html).toContain('Un film fait des images de l’écran')
    expect(html).toContain('3 images sont données au film')
    // The same picture chosen by hand and shown by the screen is one picture.
    expect(panel({ look: 'motion', pictures: [{ id: HERO, label: '' }] })).toContain('2 images sont données au film')
  })

  it('offers six at most, the scene’s own limit', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ id: `chosen0${i}`, label: '' }))
    expect(panel({ look: 'motion', pictures: many })).toContain('6 images sont données au film')
  })

  it('says so when a Motion film has no picture to be made of', () => {
    const html = panel({ look: 'motion', screens: [{ id: 's1', name: 'Tarifs', pictures: [] }] })
    expect(html).toContain('Cet écran ne montre aucune image de la médiathèque')
    expect(html).toContain('Motion Ultra')
  })
})
