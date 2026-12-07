import { afterEach, describe, expect, it, vi } from 'vitest'
import { findingsFromProblems, isVisualRule, judgeTurn, judgeVisit, picturesFor, readProblems, videosLost, VISUAL_RULES } from './visualCheck'
import { sheetLayout, shotLabel, type Visit } from './visit'
import { enforceableFindings } from './quality'
import { translate, type TranslationKey } from '../i18n'
import type { Settings } from './settings'

const visit = (over: Partial<Visit> = {}): Visit => ({
  mode: 'visit',
  height: 5000,
  viewport: { width: 1440, height: 900 },
  shots: [0, 1, 2, 3, 4].map((i) => ({ n: i + 1, y: i * 810, pinned: null, unplayed: [], sheet: Math.floor(i / 2) })),
  sheets: ['data:image/jpeg;base64,AAA', 'data:image/jpeg;base64,BBB', 'data:image/jpeg;base64,CCC'],
  ...over,
})

const answer = (problems: unknown[]) => JSON.stringify({ problems })

describe('what the judge answers', () => {
  it('reads an answer, fenced or not', () => {
    const p = readProblems('```json\n' + answer([{ rule: 'visual-cut', captures: [2], where: 'Le titre', problem: 'Cut.', fix: 'Wrap.', severity: 'broken' }]) + '\n```', 5)
    expect(p).toEqual([{ rule: 'visual-cut', captures: [2], where: 'Le titre', problem: 'Cut.', fix: 'Wrap.', broken: true }])
  })

  it('tells "nothing wrong" from "no answer"', () => {
    expect(readProblems(answer([]), 5)).toEqual([])
    for (const bad of ['', 'The page looks fine.', '{"problems":', '{"verdict":"ok"}']) expect(readProblems(bad, 5), bad).toBeNull()
  })

  it('cannot invent a rule, a capture or a severity', () => {
    const p = readProblems(answer([
      { rule: 'ugly', problem: 'I dislike it.', severity: 'broken' },
      { rule: 'visual-blank', captures: [0, 4, 99, 'x'], problem: 'Empty.', severity: 'catastrophic' },
      { rule: 'visual-blank', severity: 'broken' },
    ]), 5)
    expect(p).toEqual([{ rule: 'visual-blank', captures: [4], where: '', problem: 'Empty.', fix: '', broken: false }])
  })
})

describe('the findings', () => {
  it('counts rules, not places, and corrects only what is broken (Q3)', () => {
    const f = findingsFromProblems(readProblems(answer([
      { rule: 'visual-overlap', captures: [1], problem: 'A over B.', severity: 'broken' },
      { rule: 'visual-overlap', captures: [3], problem: 'C over D.', severity: 'minor' },
      { rule: 'visual-layout', captures: [4], problem: 'A little off.', severity: 'minor' },
    ]), 5)!)
    expect(f.map((x) => x.rule)).toEqual(['visual-overlap', 'visual-layout'])
    expect(enforceableFindings(f).map((x) => x.rule)).toEqual(['visual-overlap'])
    expect(f[0].description).toContain('A over B.')
    // The nit is not handed to the correction under the broken one's name.
    expect(f[0].description).not.toContain('C over D.')
  })

  it('hands the correction the sheets that show what is broken, and no other', () => {
    const problems = readProblems(answer([
      { rule: 'visual-cut', captures: [5], problem: 'x', severity: 'broken' },
      { rule: 'visual-blank', captures: [1, 2], problem: 'x', severity: 'broken' },
      { rule: 'visual-layout', captures: [3], problem: 'x', severity: 'minor' },
    ]), 5)!
    expect(picturesFor(visit(), problems)).toEqual(['data:image/jpeg;base64,AAA', 'data:image/jpeg;base64,CCC'])
  })

  it('has a name a person can read, in both languages', () => {
    for (const rule of Object.keys(VISUAL_RULES)) {
      expect(isVisualRule(rule)).toBe(true)
      for (const lang of ['fr', 'en'] as const) expect(translate(lang, `project.${rule}` as TranslationKey)).not.toContain('project.')
    }
  })
})

describe('what the judge is told', () => {
  it('says a still render cannot show a video or a scroll effect', () => {
    expect(judgeTurn(visit({ mode: 'still' }), {})).toMatch(/STILL render[\s\S]*Never report/)
    expect(judgeTurn(visit(), {})).toContain('scrolling the live page')
  })

  it('marks a video the camera could not play as not to be judged', () => {
    const v = visit()
    v.shots[1].unplayed = [{ left: 0, top: 20, right: 100, bottom: 80 }]
    expect(judgeTurn(v, {})).toContain('Capture 2: the area from 0% to 100% across and 20% to 80% down is a video this camera could not play')
  })

  it('is reminded, after a correction, of what it had reported', () => {
    const previous = findingsFromProblems(readProblems(answer([{ rule: 'visual-cut', problem: 'The title is cut.', severity: 'broken' }]), 5)!)
    expect(judgeTurn(visit(), { previous })).toMatch(/just corrected[\s\S]*The title is cut/)
    expect(judgeTurn(visit(), {})).not.toContain('just corrected')
  })

  it('prints on each capture where the page is pinned', () => {
    expect(shotLabel({ n: 2, y: 750, pinned: 1 / 3 }, 8)).toBe('CAPTURE 2 / 8 - 750 px down - page pinned, 33% through')
    expect(shotLabel({ n: 1, y: 0, pinned: null }, 8)).toBe('CAPTURE 1 / 8 - 0 px down')
  })

  it('keeps twelve captures within six pictures', () => {
    for (const [width, height] of [[1440, 900], [390, 844], [794, 1123], [1080, 1080]]) {
      expect(Math.ceil(12 / sheetLayout({ width, height }).per)).toBeLessThanOrEqual(6)
    }
  })
})

describe('asking the model', () => {
  afterEach(() => vi.unstubAllGlobals())
  const s = { model: 'm', baseUrl: '', apiKey: '', provider: 'ollama' } as unknown as Settings

  it('sends the sheets as pictures, and degrades on anything but an answer (Q1)', async () => {
    const bodies: { messages: { images?: string[] }[] }[] = []
    let reply: () => Response = () => new Response(JSON.stringify({ message: { content: answer([]) } }))
    vi.stubGlobal('fetch', vi.fn(async (_u: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)))
      return reply()
    }))
    expect(await judgeVisit(s, visit(), {})).toEqual([])
    expect(bodies[0].messages[1].images).toEqual(['AAA', 'BBB', 'CCC'])
    reply = () => new Response('no', { status: 400 })
    expect(await judgeVisit(s, visit(), {})).toBeNull()
    reply = () => {
      throw new Error('down')
    }
    expect(await judgeVisit(s, visit(), {})).toBeNull()
  })
})

it('a correction that deletes a video is recognised', () => {
  const a = 'a'.repeat(64)
  const before = `<ScrollSequence base="/api/videos/${a}" /><MotionFilm src="/api/video/${a}" />`
  expect(videosLost(before, before.replace('<ScrollSequence', '<ScrollSequence className="x"'))).toEqual([])
  expect(videosLost(before, `<MotionFilm src="/api/video/${a}" />`)).toEqual([`/api/videos/${a}`])
})
