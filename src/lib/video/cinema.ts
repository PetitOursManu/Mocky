/**
 * A page's video background (server/video/cinema.js): its pictures, in its
 * colours, shot by a real camera — the moving ground of one section. The
 * page's OPENING was made here too until 2026-12-15; it is a film a model
 * writes now (lib/video/filmBrief.ts), and this one is not kept beside it.
 *
 * The browser's part is to say what the page is made of: which pictures of the
 * library it shows, and the colours its direction STATES. The scene, its
 * direction by the model and its render are the server's and the worker's.
 */
import { parseDesignSystem } from '../designTokens'
import { awaitVideoJob, VideoExportError } from './client'
import { startFreeRender, type FreePicture, type FreeScene } from './free'
import { themeFromDesign } from './theme'

export type CinemaUse = 'background'

export interface CinemaPalette {
  paper?: string
  ink?: string
  accent?: string
  surface?: string
}

const long = (hex: string) => (/^#[0-9a-f]{3}$/i.test(hex) ? `#${hex.slice(1).replace(/./g, '$&$&')}` : hex).toLowerCase()

/**
 * The page's colours, as its direction writes them.
 *
 * `parseDesignSystem` always fills its roles — a style sheet has to render — so
 * only a colour the document really CONTAINS is taken. What it does not say is
 * left out, and the film stays on what it does say: a pricing page whose one
 * accent was called "Vermillon" was filmed in the default violet.
 */
export function cinemaPalette(markdown: string | null | undefined): CinemaPalette {
  if (!markdown?.trim()) return {}
  const { colors, roles } = parseDesignSystem(markdown)
  const said = new Set(colors.map((c) => long(c.hex)))
  const out: CinemaPalette = {}
  const take = (key: keyof CinemaPalette, hex: string) => {
    if (said.has(long(hex))) out[key] = long(hex)
  }
  take('paper', roles.bg)
  take('ink', roles.text)
  take('accent', roles.accent)
  take('surface', roles.surface)
  return out
}

export interface PageFilm {
  hash: string
  /** What its first and last frames show, in the pictures' own labels. */
  opensOn: string | null
  endsOn: string | null
}

/**
 * Compose one film and render it. Throws with the reason when it could not be
 * made: what a page does without its film is the caller's to say.
 */
export async function makePageFilm(
  use: CinemaUse,
  opts: { brief: string; direction?: string; pictures: FreePicture[]; project: string; signal: AbortSignal },
): Promise<PageFilm> {
  let res: Response
  try {
    res = await fetch('/api/video/cinema/compose', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        use,
        brief: opts.brief,
        direction: opts.direction,
        pictures: opts.pictures.slice(0, 6),
        palette: cinemaPalette(opts.direction),
        radius: themeFromDesign(opts.direction)?.radiusPx,
      }),
      signal: opts.signal,
    })
  } catch (e) {
    if ((e as { name?: string } | null)?.name === 'AbortError') throw e
    throw new VideoExportError('offline', e instanceof Error ? e.message : String(e))
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data?.scene) {
    throw new VideoExportError('http', typeof data?.error === 'string' && data.error ? data.error : `HTTP ${res.status}`, { status: res.status })
  }
  const job = await startFreeRender(data.scene as FreeScene, { project: opts.project, brief: opts.brief.slice(0, 500), signal: opts.signal })
  const done = await awaitVideoJob(job.id, opts.signal)
  if (done.status !== 'done' || !done.videoHash) throw new Error(done.error || '—')
  const label = (v: unknown) => (typeof v === 'string' && v ? v : null)
  return { hash: done.videoHash, opensOn: label(data.opensOn), endsOn: label(data.endsOn) }
}
