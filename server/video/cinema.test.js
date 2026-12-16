import { describe, it, expect, vi } from 'vitest'
import { cinemaMath } from './cinema-kit.js'
import {
  CINEMA_MAX_SHOTS, CINEMA_MOVES, CINEMA_USES, cinemaScene, cleanFilm, cleanPalette, composeCinema, defaultFilm, directorSystem,
} from './cinema.js'
import { cleanFreeScene } from './free.js'
import { validateFreeScene } from '../../worker/video/freeScene.js'

const M = cinemaMath()
const FRAME = 16 / 9
const pics = (n) => Array.from({ length: n }, (_, i) => ({ id: `picture-${i}`, label: `label ${i}` }))

describe('the film nobody directed', () => {
  it('is a film for every page, however many pictures it has', () => {
    for (const use of CINEMA_USES)
      for (let n = 0; n <= 6; n++)
        for (let seed = 0; seed < 12; seed++) {
          const film = defaultFilm(use, n, seed)
          expect(film.shots.length).toBeLessThanOrEqual(CINEMA_MAX_SHOTS)
          for (const s of film.shots) {
            expect(CINEMA_MOVES).toContain(s.move)
            expect(s.to).toBeLessThan(n)
          }
          if (n) expect(film.shots.length).toBeGreaterThan(0)
          // A loop that does not end where it starts is a cut on every turn.
          if (use === 'background' && n) expect(film.shots.at(-1).to).toBe(film.start)
        }
  })
})

describe('a director’s answer', () => {
  it('is kept where it names pictures and moves that exist', () => {
    const film = cleanFilm('background', {
      start: 2, place: 'wall', ground: 'neon', mat: 'ink',
      shots: [{ move: 'explode', to: 1 }, { move: 'travel', to: 9 }, { move: 'travel', to: 1 }, { move: 'blinds', to: 1 }, { move: 'aperture', to: 0 }],
      focus: [{ x: 0.2, y: 1.8 }, 'nowhere', [0.4, 0.3]],
    }, 3)
    expect(film).toEqual({
      start: 2, place: 'wall', ground: 'paper', mat: 'ink',
      // blinds from 1 to 1 is a picture doing nothing; and a loop goes back where it began.
      shots: [{ move: 'travel', to: 1 }, { move: 'aperture', to: 0 }, { move: 'focus', to: 2 }],
      focus: [[0.2, 1], null, [0.4, 0.3]],
    })
  })

  it('closes the loop of a background, and is nothing without a shot', () => {
    const shots = [{ move: 'focus', to: 1 }, { move: 'focus', to: 2 }, { move: 'focus', to: 1 }]
    expect(cleanFilm('background', { start: 0, shots }, 3).shots).toEqual([shots[0], shots[1], { move: 'focus', to: 0 }])
    for (const none of [null, [], {}, { shots: [] }, { shots: [{ move: 'fly', to: 0 }] }]) expect(cleanFilm('background', none, 3)).toBeNull()
  })

  it('is asked once, with the pictures, and replaced when it is no use', async () => {
    const llm = vi.fn(async () => ({ start: 1, shots: [{ move: 'columns', to: 0 }], focus: [] }))
    const out = await composeCinema(llm, { use: 'background', brief: 'x', pictures: pics(2), look: () => 'data:image/jpeg;base64,AA' })
    expect(llm).toHaveBeenCalledTimes(1)
    expect(llm.mock.calls[0][0].images).toHaveLength(2)
    // A loop: it ends on the picture it opened on.
    expect(out).toMatchObject({ directed: true, opensOn: 'label 1', endsOn: 'label 1' })

    const blind = vi.fn(async (req) => { if (req.images) throw new Error('Provider HTTP 400: no vision'); return { start: 0, shots: [{ move: 'focus', to: 1 }], focus: [] } })
    expect((await composeCinema(blind, { use: 'background', brief: 'x', pictures: pics(2), look: () => 'data:,' })).directed).toBe(true)

    const down = vi.fn(async () => { throw new Error('503') })
    const alone = await composeCinema(down, { use: 'background', brief: 'x', pictures: pics(3) })
    expect(alone.directed).toBe(false)
    expect(alone.scene.pictures).toHaveLength(3)
    // One picture leaves nothing to direct, and no picture still makes a film.
    const quiet = vi.fn()
    await composeCinema(quiet, { use: 'background', brief: 'x', pictures: pics(1) })
    expect((await composeCinema(quiet, { use: 'background', brief: 'x', pictures: [] })).scene.html).toContain('cinemaKit')
    expect(quiet).not.toHaveBeenCalled()
  })

  /**
   * The page's opening was this film too, until Vidéo · Motion became a film a
   * model writes (2026-12-15) and the user asked that the old one not be kept,
   * not even to fall back on. So it is not a use any more: asked for, it is the
   * one use there is — never a second film beside the written one.
   */
  it('makes a video background and nothing else', async () => {
    expect(CINEMA_USES).toEqual(['background'])
    const scene = (await composeCinema(null, { use: 'opening', brief: 'x', pictures: pics(3) })).scene
    expect(scene.durationMs).toBe(8000)
    expect(scene.html).toContain('"loop":true')
    expect(directorSystem('background', 3)).not.toMatch(/opening film/)
  })

  it('is told the moves it may use, and no other', () => {
    for (const move of CINEMA_MOVES) expect(directorSystem('background', 3)).toContain(`- ${move}:`)
  })
})

describe('the page’s colours', () => {
  // A page with no violet in it got a violet film.
  it('are the page’s or neutral, never somebody else’s', () => {
    expect(cleanPalette({ paper: '#F5F1E6', ink: '#20241B' })).toMatchObject({ paper: '#f5f1e6', ink: '#20241b', accent: '#20241b' })
    expect(cleanPalette({ accent: 'red;}</script>' }).accent).toBe(cleanPalette({}).ink)
  })
})

describe('the scene', () => {
  it('is one both ends accept, and cannot close its own script', () => {
    for (const use of CINEMA_USES)
      for (const n of [0, 1, 3, 6]) {
        const scene = cinemaScene(use, defaultFilm(use, n, 3), { pictures: pics(n), palette: { accent: '#b83c24' } })
        expect(cleanFreeScene(scene).ok).toBe(true)
        const { pictures: _p, ...sent } = scene
        expect(validateFreeScene({ scene: sent }).ok).toBe(true)
        expect(scene.html.match(/<\/script/g)).toHaveLength(1)
        expect(scene.html).not.toContain('6366f1')
      }
  })
})

describe('the camera', () => {
  const ratios = [1.5, 0.75, 1.78]
  const film = { start: 0, place: 'table', focus: [[0.5, 0.5], [0.9, 0.1], [0.2, 0.8]], shots: [{ move: 'travel', to: 1 }, { move: 'travel', to: 2 }] }

  it('never shows past the edge of a picture that fills the frame', () => {
    for (const ratio of [0.5, 0.75, 1, 1.5, 1.78, 3])
      for (const f of [[0, 0], [0.5, 0.5], [1, 1]])
        for (const p of [0, 0.3, 0.7, 1]) {
          const w = M.windowOf(ratio, f, FRAME, M.breath(p, 2))
          expect(Math.abs(w.x) + w.w / 2).toBeLessThanOrEqual(w.size.w / 2 + 1e-9)
          expect(Math.abs(w.y) + w.h / 2).toBeLessThanOrEqual(w.size.h / 2 + 1e-9)
        }
  })

  // The grammar of the whole thing: any move can follow any other with no cut.
  it.each(['table', 'wall'])('starts and ends a shot square on a picture (%s)', (place) => {
    const places = M.layout(ratios, place)
    for (const u of [0, 1]) {
      const cam = M.travel({ ...film, place }, places, ratios, FRAME, { from: 0, to: 1, u }, 1)
      const at = places[u]
      expect(cam.tilt).toBeCloseTo(0)
      expect(cam.yaw).toBeCloseTo(0)
      expect(cam.roll).toBeCloseTo(at.rot)
      expect(cam.dist).toBeCloseTo(M.windowOf(ratios[u], film.focus[u], FRAME, 1).dist)
    }
  })

  it.each(['table', 'wall'])('moves without a jump (%s)', (place) => {
    const places = M.layout(ratios, place)
    let prev = null
    for (let i = 0; i <= 400; i++) {
      const cam = M.travel({ ...film, place }, places, ratios, FRAME, { from: 0, to: 1, u: i / 400 }, 1)
      if (prev) for (const k of ['x', 'y', 'dist', 'tilt', 'yaw', 'roll']) expect(Math.abs(cam[k] - prev[k]), `${k} at ${i}`).toBeLessThan(0.4)
      prev = cam
    }
  })

  it('hands each shot over on the picture the last one ended on', () => {
    expect(M.shotAt(film, 0)).toMatchObject({ index: 0, u: 0, from: 0, to: 1 })
    expect(M.shotAt(film, 0.5)).toMatchObject({ index: 1, u: 0, from: 1, to: 2 })
    expect(M.shotAt(film, 1)).toMatchObject({ index: 1, u: 1, from: 1, to: 2 })
  })
})
