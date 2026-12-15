import { describe, expect, it } from 'vitest'
import { fallbackBrief, FILM_SECONDS, readFilmBrief } from './filmBrief'

const input = { request: 'Une page pour le moulin à café Atelier, en fonte et noyer.', direction: '# Direction\n- Fond: #12100e' }

describe('readFilmBrief — Muse’s answer held to the bounds', () => {
  it('reads a clean answer', () => {
    const out = readFilmBrief('{"brief":"Le moulin en traits qui se remplissent de matière, puis ses pièces s’écartent.","seconds":12,"ratio":"1:1"}', input)
    expect(out).toEqual({ brief: expect.stringContaining('moulin'), seconds: 12, ratio: '1:1', fromMuse: true })
  })

  it('finds the object inside prose and a code fence', () => {
    const out = readFilmBrief('Voici :\n```json\n{"brief":"Un plan large sur la meule, la caméra tourne autour.","seconds":9,"ratio":"16:9"}\n```', input)
    expect(out?.seconds).toBe(9)
  })

  it('clamps the length to the window, and defaults a missing one', () => {
    expect(readFilmBrief('{"brief":"Un film assez long pour être lu.","seconds":90}', input)?.seconds).toBe(FILM_SECONDS.max)
    expect(readFilmBrief('{"brief":"Un film assez long pour être lu.","seconds":1}', input)?.seconds).toBe(FILM_SECONDS.min)
    expect(readFilmBrief('{"brief":"Un film assez long pour être lu."}', input)?.seconds).toBe(FILM_SECONDS.opening)
  })

  it('refuses an unknown ratio for the default, and the page’s format wins over the model’s', () => {
    expect(readFilmBrief('{"brief":"Un film assez long pour être lu.","ratio":"21:9"}', input)?.ratio).toBe('16:9')
    expect(readFilmBrief('{"brief":"Un film assez long pour être lu.","ratio":"16:9"}', { ...input, ratioHint: '9:16' })?.ratio).toBe('9:16')
  })

  it('is null for what is not an answer — no object, broken JSON, an empty brief', () => {
    expect(readFilmBrief('Désolé, je ne peux pas.', input)).toBeNull()
    expect(readFilmBrief('{"brief": "oops",', input)).toBeNull()
    expect(readFilmBrief('{"brief":"court"}', input)).toBeNull()
  })
})

describe('fallbackBrief — what a failed call degrades to', () => {
  it('is the request itself, framed as a film, and never empty', () => {
    const out = fallbackBrief(input)
    expect(out.brief).toContain('moulin à café Atelier')
    expect(out.seconds).toBe(FILM_SECONDS.opening)
    expect(out.ratio).toBe('16:9')
    expect(out.fromMuse).toBe(false)
    expect(fallbackBrief({ ...input, ratioHint: '9:16' }).ratio).toBe('9:16')
  })

  it('keeps an opening wordless — the page sets its own headline over it — and a section film named', () => {
    // A rendered test: the film wrote "Atelier" under the page's own headline.
    expect(fallbackBrief({ ...input, place: 'opening' }).brief).toMatch(/No words on screen/)
    expect(fallbackBrief({ ...input, place: 'opening' }).brief).toMatch(/lower left/)
    expect(fallbackBrief({ ...input, place: 'section' }).brief).not.toMatch(/No words/)
    expect(fallbackBrief({ ...input, place: 'section' }).brief).toMatch(/then its name/)
  })

  it('opens an opening on a full picture: its first frame is the hero before anyone scrolls', () => {
    // Two real pages: the films opened on an empty ground and read as no film at all.
    expect(fallbackBrief({ ...input, place: 'opening' }).brief).toMatch(/opens on a full, finished picture/)
    expect(fallbackBrief({ ...input, place: 'section' }).brief).not.toMatch(/opens on a full/)
  })
})
