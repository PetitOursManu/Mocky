/**
 * Free film scenes, in the browser (ADR 002 D6, invariant L5).
 *
 * The model writes a scene as HTML with its own `render(t)`; the server hands it
 * back as DATA and the worker renders it in its sandbox. Here it is only ever
 * shown in a PREVIEW frame with the preview's wall: `sandbox="allow-scripts"`
 * and no same-origin (an opaque origin, I2), and a policy that lets nothing out
 * (`connect-src 'none'`, no address but `data:`). The preview plays the scene in
 * real time with a looping clock; the film is drawn frame by frame by the worker,
 * which is the one that has to be exact.
 */
import { VideoExportError, type VideoJob } from './client'
/*
 * The kit a free scene finds in `window.Mocky` — the worker's own file, as
 * text, so the preview draws exactly what the film will (worker/video/freeKit.js
 * says what is in it and why). Imported, never copied: a second copy is the one
 * that drifts.
 */
import FREE_KIT_SOURCE from '../../../worker/video/freeKit.js?raw'

export interface FreeScene {
  kind: 'free-scene'
  html: string
  durationMs: number
  aspectRatio: '16:9' | '9:16' | '1:1' | '4:5'
  outputFormat: 'mp4' | 'webm'
  /** Library ids of the page's pictures it draws, as `window.MOCKY_PICTURES[i]` (worker/video/freeScene.js). */
  pictures?: string[]
}

/** A picture offered to a scene: a library id and a few words saying what it shows. */
export interface FreePicture {
  id: string
  label?: string
}

export const FREE_SCENE_RATIOS = ['16:9', '9:16', '1:1', '4:5'] as const
export const FREE_SCENE_SIZES: Record<FreeScene['aspectRatio'], [number, number]> = {
  '16:9': [1920, 1080],
  '9:16': [1080, 1920],
  '1:1': [1080, 1080],
  '4:5': [1080, 1350],
}

async function post(path: string, body: unknown, signal?: AbortSignal): Promise<{ res: Response; data: any }> {
  let res: Response
  try {
    res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body), signal })
  } catch (e) {
    if ((e as { name?: string } | null)?.name === 'AbortError') throw e
    throw new VideoExportError('offline', e instanceof Error ? e.message : String(e))
  }
  return { res, data: await res.json().catch(() => ({})) }
}

const said = (data: any, fallback: string) => (typeof data?.error === 'string' && data.error ? data.error : fallback)

/**
 * The two films a model writes (server/video/free.js, `FREE_SCENE_LOOKS`):
 * `motion` is made of the page's photographs, `ultra` — Motion Ultra — is drawn.
 */
export type FilmLook = 'motion' | 'ultra'

/** One scene written by the model, or null with the reason. */
export async function composeFreeScene(
  brief: string,
  opts: {
    direction?: string
    durationMs: number
    aspectRatio: FreeScene['aspectRatio']
    pictures?: FreePicture[]
    /** Scrubbed at the top of a page: its first frame is the hero, so it opens full. */
    opening?: boolean
    /** Motion (the page's photographs, animated) or Motion Ultra (entirely drawn, never a photograph). */
    look?: FilmLook
    signal?: AbortSignal
  },
): Promise<{ scene: FreeScene | null; notices: string[] }> {
  const { res, data } = await post(
    '/api/video/free/compose',
    {
      brief,
      direction: opts.direction,
      durationMs: opts.durationMs,
      aspectRatio: opts.aspectRatio,
      pictures: opts.pictures,
      ...(opts.opening ? { opening: true } : {}),
      ...(opts.look ? { look: opts.look } : {}),
    },
    opts.signal,
  )
  if (!res.ok) throw new VideoExportError('http', said(data, `HTTP ${res.status}`), { status: res.status })
  return { scene: data?.scene ?? null, notices: Array.isArray(data?.notices) ? data.notices.filter((n: unknown) => typeof n === 'string') : [] }
}

/** Queue the scene's render; follow it with `awaitVideoJob`. */
export async function startFreeRender(scene: FreeScene, opts: { project?: string; brief?: string; signal?: AbortSignal } = {}): Promise<VideoJob> {
  const { res, data } = await post('/api/video/free/render', { scene, projectId: opts.project, brief: opts.brief }, opts.signal)
  if (!res.ok) throw new VideoExportError('http', said(data, `HTTP ${res.status}`), { status: res.status })
  return data as VideoJob
}

/** The preview's policy: the scene's own, nothing out. */
export const FREE_PREVIEW_CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'"

/**
 * The scene as a live page for the preview frame: its code, then a clock that
 * calls `render(t)` on every animation frame with a time looping over the
 * scene's duration. Rendered at its real size; the frame scales it down.
 */
export function freePreviewDocument(scene: Pick<FreeScene, 'html' | 'durationMs' | 'aspectRatio'>): string {
  const [w, h] = FREE_SCENE_SIZES[scene.aspectRatio] ?? FREE_SCENE_SIZES['16:9']
  const loop = Math.max(1, scene.durationMs)
  return `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${FREE_PREVIEW_CSP}">
<style>html,body{margin:0;padding:0;width:${w}px;height:${h}px;overflow:hidden;background:#000}</style>
</head><body>
<script>window.MOCKY_PICTURES=[];</script>
<script>${FREE_KIT_SOURCE}</script>
${scene.html}
<script>(function(){var start=performance.now();function frame(now){var t=((now-start)%${loop})/1000;try{if(typeof window.render==='function')window.render(t)}catch(e){}requestAnimationFrame(frame)}requestAnimationFrame(frame)})()</script>
</body></html>`
}
