import { describe, expect, it } from 'vitest'
import { defaultFilmSeconds, fallbackBrief, filmBriefSystem, filmBriefUser, FILM_SECONDS, readFilmBrief, scrollTravelFor } from './filmBrief'

const input = { request: 'Une page pour le moulin à café Atelier, en fonte et noyer.', direction: '# Direction\n- Fond: #12100e' }
const pictures = [
  { id: 'picture0', label: 'Une équipe autour d’un bureau' },
  { id: 'picture1', label: '' },
]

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

  it('keeps an opening untitled — the page sets its own headline over it — and a section film named', () => {
    // A rendered test: the film wrote "Atelier" under the page's own headline.
    expect(fallbackBrief({ ...input, place: 'opening' }).brief).toMatch(/No title on screen/)
    expect(fallbackBrief({ ...input, place: 'opening' }).brief).toMatch(/lower left/)
    expect(fallbackBrief({ ...input, place: 'section' }).brief).not.toMatch(/No title/)
    expect(fallbackBrief({ ...input, place: 'section' }).brief).toMatch(/Its name comes last/)
  })

  it('opens an opening full: its first frame is the hero before anyone scrolls', () => {
    // Two real pages: the films opened on an empty ground and read as no film at all.
    expect(fallbackBrief({ ...input, place: 'opening' }).brief).toMatch(/opens on that object whole, finished, in matter and colour — never an empty ground/)
    expect(fallbackBrief({ ...input, place: 'section' }).brief).not.toMatch(/never an empty ground/)
    expect(fallbackBrief({ ...input, look: 'motion', pictures, place: 'opening' }).brief).toMatch(/opens on one filling the frame — never an empty ground/)
  })
})

/**
 * Motion and Motion Ultra (2026-12-15). Three films asked for as "creative
 * films" on real pages came back as two photographs with rectangles over them:
 * the one brief there was described the request's footage, and the film-maker
 * was handed the page's pictures. The user kept that film — as Motion — and
 * asked that the other be drawn. These hold the two apart.
 */
describe('two films, told apart by what they are made of', () => {
  it('Motion Ultra is drawn: no photograph, no person, an object and its exploded view', () => {
    const system = filmBriefSystem('ultra')
    expect(system).toMatch(/MOTION ULTRA film: entirely DRAWN/)
    expect(system).toMatch(/No photograph, no footage, no people/)
    // A request that describes footage is staged with objects, not refused and not obeyed.
    expect(system).toMatch(/keep its SUBJECT and stage it with OBJECTS: never ask for a person, a hand or a face/)
    for (const word of ['PLAN', 'EXPLODED VIEW', 'DIVE', 'NAMED']) expect(system).toContain(word)
    expect(system).not.toMatch(/PHOTOGRAPHS/)
  })

  /**
   * An object, a town or a landscape (2026-12-16): the film kit learnt to draw
   * the last two — as a model on its block of land, six places in all — and
   * Muse is the one who knows which the page is about. And the steps a page
   * tells are the stops of a way across that place: boxes joined by arrows left
   * Mocky's catalogue on 2026-12-13 and must not come back through a film.
   */
  it('lets Muse choose what a Motion Ultra film draws: an object, a town or a landscape', () => {
    const system = filmBriefSystem('ultra')
    expect(system).toMatch(/ONE of three drawings, chosen by what the page is about, and NAMED in the brief/)
    for (const drawing of ['an OBJECT', 'a TOWN, as a MODEL on its block of land', 'a LANDSCAPE, as a MODEL on its block of land']) expect(system).toContain(drawing)
    // The six places Muse may choose are the six the kit builds.
    for (const place of ['a HARBOUR TOWN', 'a TOWN ON ITS RIVER', 'an ISLAND', 'a WATERFALL', 'a MOUNTAIN', 'a CANYON']) expect(system, place).toContain(place)
    for (const season of ['summer', 'autumn', 'winter', 'spring']) expect(system, season).toContain(season)
    expect(system).toMatch(/they are the STOPS of a WAY traced across the town or the landscape/)
    // …and a way goes by the streets: a brief that called it a line got one, through the houses.
    expect(system).toMatch(/BY THE STREETS AND THE PATHS and over the bridges, never across the houses/)
    expect(system).toMatch(/Never boxes joined by arrows, never a chart of rectangles/)
    // A town and a landscape open and end whole too.
    expect(system).toMatch(/OPENS on the object, the town or the landscape whole/)
    // None of it is Motion's: that film is made of photographs.
    expect(filmBriefSystem('motion')).not.toMatch(/MODEL on its block of land/)
  })

  it('Motion is made of the page’s photographs, named by number', () => {
    const system = filmBriefSystem('motion')
    expect(system).toMatch(/MOTION film: it is made of THE PAGE'S OWN PHOTOGRAPHS/)
    expect(system).toMatch(/Never a picture that is not in the list/)
    expect(system).toMatch(/never a plain cross-fade/)
    expect(system).not.toMatch(/EXPLODED VIEW/)
  })

  it('both open full and stay untitled on a page’s opening', () => {
    for (const look of ['motion', 'ultra'] as const) {
      expect(filmBriefSystem(look)).toMatch(/Never an empty ground/)
      expect(filmBriefSystem(look)).toMatch(/keep the lower left calm/)
    }
  })

  it('Muse is told the photographs of a Motion film, and none for a Motion Ultra one', () => {
    const motion = filmBriefUser({ ...input, look: 'motion', pictures })
    expect(motion).toContain("THE PAGE'S PHOTOGRAPHS (data):\n0 — Une équipe autour d’un bureau\n1 — a picture of the page")
    // Told there are none, so the brief draws instead of naming a picture nobody has.
    expect(filmBriefUser({ ...input, look: 'motion' })).toContain("THE PAGE'S PHOTOGRAPHS (data):\nnone")
    const ultra = filmBriefUser({ ...input, look: 'ultra', pictures })
    expect(ultra).not.toMatch(/PHOTOGRAPHS/)
    expect(ultra).not.toContain('Une équipe autour')
    // Absent, the look is Motion Ultra: it needs nothing but the request.
    expect(filmBriefUser({ ...input, pictures })).not.toMatch(/PHOTOGRAPHS/)
  })

  it('offers a Motion film six photographs at most', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ id: `picture${i}`, label: `photo ${i}` }))
    const user = filmBriefUser({ ...input, look: 'motion', pictures: many })
    expect(user).toContain('5 — photo 5')
    expect(user).not.toContain('6 — photo 6')
  })
})

/**
 * The place decides the length (the user, 2026-12-16: "si c'est un film en héro
 * alors il doit être plus court"). Asked for "6 to 20 seconds" with no word
 * about where the film went, every film came back at twelve — and a hero's
 * film is scroll the visitor spends before the page begins.
 */
describe('a film is as long as its place allows', () => {
  it('is short by default at the opening of a page, longer in a section', () => {
    expect(defaultFilmSeconds('opening')).toBe(FILM_SECONDS.opening)
    expect(defaultFilmSeconds(undefined)).toBe(FILM_SECONDS.opening)
    expect(defaultFilmSeconds('section')).toBe(FILM_SECONDS.section)
    expect(FILM_SECONDS.opening).toBeLessThan(FILM_SECONDS.section)
    // What a failed call and an answer with no length fall back on.
    expect(fallbackBrief({ ...input, place: 'section' }).seconds).toBe(FILM_SECONDS.section)
    expect(readFilmBrief('{"brief":"Un film assez long pour être lu."}', { ...input, place: 'section' })?.seconds).toBe(FILM_SECONDS.section)
    expect(readFilmBrief('{"brief":"Un film assez long pour être lu."}', { ...input, place: 'opening' })?.seconds).toBe(FILM_SECONDS.opening)
  })

  it('lets Muse go under six seconds, and no lower than the floor', () => {
    expect(readFilmBrief('{"brief":"Un film assez long pour être lu.","seconds":5}', input)?.seconds).toBe(5)
    expect(readFilmBrief('{"brief":"Un film assez long pour être lu.","seconds":2}', input)?.seconds).toBe(FILM_SECONDS.min)
  })

  it('tells Muse that the place decides the length, for both films', () => {
    for (const look of ['motion', 'ultra'] as const) {
      const system = filmBriefSystem(look)
      expect(system).toMatch(/WHERE THE FILM GOES decides it/)
      expect(system).toMatch(/The OPENING of a page \(its hero\) is short, 5 to 8/)
      expect(system).toMatch(/A film in a SECTION is watched where it stands, 8 to 14/)
      // Fewer seconds are fewer shots, never the same film played fast.
      expect(system).toMatch(/SHORT film \(under nine seconds\)|short film \(under nine seconds\)/)
    }
    // A short Motion Ultra film keeps the exploded view and leaves the dive out.
    expect(filmBriefSystem('ultra')).toMatch(/A SHORT film \(under nine seconds\) has three/)
  })

  it('gives a film the scroll its length is worth, between a screen and a half and three', () => {
    expect(scrollTravelFor(5)).toBe(150)
    expect(scrollTravelFor(7)).toBe(210)
    expect(scrollTravelFor(8)).toBe(240)
    expect(scrollTravelFor(10)).toBe(300)
    expect(scrollTravelFor(20)).toBe(300)
    expect(scrollTravelFor(4)).toBe(150)
    // A length nobody knows is the three screens every sequence had.
    for (const none of [undefined, null, 0, -3, Number.NaN]) expect(scrollTravelFor(none as number)).toBe(300)
  })
})
