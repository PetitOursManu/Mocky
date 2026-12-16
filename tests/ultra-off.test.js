import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { selectCapabilities } from '../src/lib/capabilities/select'
import { CAPABILITY_MAP } from '../src/lib/capabilities/registry'

/**
 * Invariant U1: with Motion Ultra off, the generation path is the one it was
 * before Motion Ultra existed.
 *
 * The path lives in lib/pipeline/newScreen.ts, which ProjectView's `generate`
 * calls for every new screen: a dozen network stages that no test can run on
 * their own. So this reads the source,
 * like the other cross-cutting tests here, and pins the few places Motion Ultra
 * touches that path to the guards that switch them off — then checks the pure
 * pieces by behaviour. A new call added outside the guard fails here.
 *
 * `runUltra` is `ultraActive && pipe.motionUltra` and `pipe.planner` is true:
 * `pipe` is `documentPipeline(runPage)`, and every one of its switches is on
 * for a screen that is not a DOCUMENT (`documentMode.test.ts` holds that). So
 * the guards below are the old conditions, with a document switched off too.
 */
const view = readFileSync(new URL('../src/lib/pipeline/newScreen.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
// The composer itself: none of Motion Ultra's generation may have stayed behind there.
const composer = readFileSync(new URL('../src/components/ProjectView.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const generate = readFileSync(new URL('../src/lib/generate.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n')

const indexesOf = (src, needle) => {
  const out = []
  for (let i = src.indexOf(needle); i >= 0; i = src.indexOf(needle, i + 1)) out.push(i)
  return out
}

describe('Motion Ultra off leaves the generation path unchanged (U1)', () => {
  it('runs the storyboard and the series only inside the Motion Ultra block', () => {
    const start = view.indexOf('if (runUltra && project.ultra && !siteNew) {')
    const end = view.indexOf('if (settings.usePlanner && pipe.planner && !musePreamble && !ultraRecord && !siteNew)')
    expect(start).toBeGreaterThan(0)
    expect(end).toBeGreaterThan(start)
    for (const call of ['runStoryboard(', 'generateUltraImages(', 'buildUltraPreamble(']) {
      expect(indexesOf(composer, call), call).toEqual([])
      const at = indexesOf(view, call)
      expect(at.length, call).toBeGreaterThan(0)
      for (const i of at) expect(i > start && i < end, call).toBe(true)
    }
  })

  it('makes and plugs a video background only when Motion Ultra planned one', () => {
    const plugs = indexesOf(view, 'plugFilmIntoSlot(')
    expect(plugs.length).toBeGreaterThan(0)
    for (const at of plugs) expect(view.lastIndexOf('if (ultraFilmSection && ultraRecord) {', at)).toBeGreaterThan(0)
    // The camera film (cinema) is composed in ONE place: Motion Ultra's
    // planned slot, a background. It made Muse's opening too until 2026-12-15;
    // the user asked that it not be kept beside the written film, so nothing
    // here may ask it for an opening again.
    const cinema = indexesOf(view, 'makePageFilm(')
    expect(cinema).toHaveLength(1)
    expect(indexesOf(view, "makePageFilm('opening'")).toEqual([])
    const [background] = indexesOf(view, "makePageFilm('background'")
    expect(view.lastIndexOf('if (ultraFilmSection && ultraRecord) {', background)).toBeGreaterThan(0)
    // Muse's two opening films are WRITTEN by a model, in one place, behind one
    // guard: Vidéo · Motion (the page's pictures) and Vidéo · Motion Ultra
    // (drawn) — never on a run that asked for neither.
    const written = indexesOf(view, 'makeWrittenFilm(')
    expect(written).toHaveLength(1)
    expect(view.lastIndexOf('if ((motionFilm || creativeFilm) && museRan && pipe.scrollVideo) {', written[0])).toBeGreaterThan(0)
    // `motionFilm` is the person's Vidéo · Motion, and nothing else sets it.
    expect(indexesOf(view, 'motionFilm = true')).toHaveLength(1)
    expect(view.lastIndexOf('} else if (museConfig.videoMotion && pipe.scrollVideo', view.indexOf('motionFilm = true'))).toBeGreaterThan(0)
    // `creativeFilm` is the person's Vidéo · Motion Ultra, and nothing else sets it.
    expect(indexesOf(view, 'creativeFilm = true')).toHaveLength(1)
    expect(view.lastIndexOf('} else if (museConfig.videoCreative && pipe.scrollVideo', view.indexOf('creativeFilm = true'))).toBeGreaterThan(0)
    // Motion is made of the page's pictures, so after the stage that makes them.
    expect(written[0]).toBeGreaterThan(view.indexOf('await generateUltraImages('))
    // And Motion Ultra is given none of them: the look decides, in the one call.
    const call = view.slice(written[0], view.indexOf('museVideo = await filmToScrollSequence(made.hash', written[0]))
    expect(call).toContain("look: creativeFilm ? 'ultra' : 'motion'")
    expect(call).toContain('pictures: creativeFilm ? [] : [...ofMuse, ...ultraPictures]')
    // Off, ultraFilmSection stays null and no film is made.
    expect(view).toContain('let ultraFilmSection: string | null = null')
  })

  it('adds the kit only when a storyboard exists, and leaves the planner to run otherwise', () => {
    expect(indexesOf(view, "capIds = [...capIds, 'ultra']")).toHaveLength(1)
    expect(view).toContain("if (ultraRecord && !capIds.includes('ultra')) capIds = [...capIds, 'ultra']")
    // `!ultraRecord` is true whenever Motion Ultra did not run, and `!siteNew`
    // whenever no site screenshot was attached: the old condition.
    expect(view).toContain('if (settings.usePlanner && pipe.planner && !musePreamble && !ultraRecord && !siteNew)')
  })

  // Offered only in the plan section, the project's pictures lost to Muse's
  // dossier, which is authoritative and describes the pictures IT planned: with
  // "Aucune" they now fill its slots like a pin, never with a pin or a series.
  it('puts the project pictures in Muse\'s slots when no new picture may be made', () => {
    expect(view).toContain('pins.length === 0 && req.picturesOff && !pipe.document && !runUltra')
    expect(view).toContain('let imgs: GeneratedSlotImage[] = [...pins, ...reused]')
    // And does not offer them a second time below.
    expect(view).toContain('const owned = projectPictures(hooks.currentScreens()).filter((hash) => !placed.has(hash))')
  })

  it('offers earlier pictures only to a project whose screens show some', () => {
    // projectPictures() is empty for a project with no Motion Ultra series and
    // no library picture in any screen's code, so the section is never built
    // and the path is the old one.
    expect(view).toContain('const owned = projectPictures(hooks.currentScreens())')
    expect(view).toContain('if (owned.length) {')
  })

  it("keeps Muse's own picture as it was, and makes no film on its own", () => {
    // Muse's page pictures, and since 2026-10 its own mood plate, stand aside
    // for Motion Ultra's series and nothing else. (The count the person chose,
    // and the pins it already covers, are Muse's business, not Ultra's.)
    expect(view).toContain('if (remaining.length && !runUltra && picturesAllowed)')
    expect(view).toMatch(/const plateWanted =\s*!runUltra &&/)
    // True for every screen that is not a document, unless the composer said
    // "Aucune" — see site-reference.test.js.
    expect(view).toContain('const picturesAllowed = pipe.document ? runDocPicture !== null : !req.picturesOff')
    expect(view).toContain('const runUltra = ultraActive && pipe.motionUltra')
    // The automatic film is gone for everyone: a film is only ever asked for.
    for (const src of [view, composer]) {
      expect(src).not.toContain('decideFilm(')
      expect(src).not.toContain('placeFilmInScreen(')
      expect(src).not.toContain('dossierMotionRequest(')
    }
  })

  it('never offers the kit on a guess, and never documents it unless it is in scope', () => {
    expect(CAPABILITY_MAP.ultra.triggers).toEqual({ keywords: [], intents: [] })
    const ids = selectCapabilities('A landing page with a glass hero, an aurora, parallax and display type')
    expect(ids).not.toContain('ultra')
    expect(generate).toContain("if (caps.some((c) => c.id === 'ultra')) {")
  })
})
