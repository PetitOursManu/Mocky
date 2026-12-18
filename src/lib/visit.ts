/**
 * A screen SEEN, for Polish: the pictures a model is handed to look at it.
 *
 * Two ways, best first:
 *
 *  - a VISIT (`POST /api/capture/visit`, server/mcp/visit.js): the server's own
 *    Chromium opens the page live and scrolls it from top to bottom. The only
 *    one that sees a video which waits for the scroll, a section that appears as
 *    it arrives, a page pinned under the wheel;
 *  - a STILL (the Download menu's own picture), when the instance has no
 *    Chromium: the whole page at rest. The judge is told what it cannot show.
 *
 * The pictures are put two or three to a SHEET, each under a printed number:
 * twelve stops are six images (several providers refuse more than a handful),
 * and "capture 4" names the same thing for the judge, for the model that
 * corrects and in the finding between them. They are never stored (M2).
 */
import type { Screen } from './project'

/** A film in view that the camera could not play, in hundredths of the capture. */
export interface Unplayed {
  left: number
  top: number
  right: number
  bottom: number
}

export interface VisitShot {
  /** Its printed number, from 1. */
  n: number
  /** How far down the page it was taken, in px. */
  y: number
  /** 0..1 through a stretch where the page holds still and the scroll drives something; null elsewhere. */
  pinned: number | null
  unplayed: Unplayed[]
  /** Which sheet shows it (index in `sheets`). */
  sheet: number
}

export interface Visit {
  mode: 'visit' | 'still'
  height: number
  viewport: { width: number; height: number }
  shots: VisitShot[]
  /** JPEG data URLs. */
  sheets: string[]
}

type RawShot = { src: string; y: number; pinned: number | null; unplayed: Unplayed[] }

let unavailable = false

/** For tests: forget that the server said no. */
export function resetVisit(): void {
  unavailable = false
}

/**
 * Look at `code` as this screen shows it. Null when it could not be seen at
 * all. Rejects only on the person's own cancel.
 */
export async function visitScreen(screen: Screen, code: string, frame: { w: number; h: number }, signal?: AbortSignal): Promise<Visit | null> {
  const live = await liveVisit(screen, code, frame, signal)
  if (live) return live
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
  return stillVisit({ ...screen, code }, frame, signal)
}

async function liveVisit(screen: Screen, code: string, frame: { w: number; h: number }, signal?: AbortSignal): Promise<Visit | null> {
  if (unavailable) return null
  try {
    const res = await fetch('/api/capture/visit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        code,
        caps: screen.caps ?? [],
        w: Math.round(frame.w),
        h: Math.round(frame.h),
        page: Boolean(screen.page),
        animations: screen.animations !== false,
      }),
      signal,
    })
    // No runner on this instance: it will not grow one within a session.
    if (res.status === 503 || res.status === 404) unavailable = true
    if (!res.ok) return null
    const out = (await res.json()) as {
      height: number
      viewport: { width: number; height: number }
      shots: { jpeg: string; y: number; pinned: number | null; unplayed?: Unplayed[] }[]
    }
    if (!Array.isArray(out.shots) || !out.shots.length) return null
    return await composeVisit(
      'visit',
      out.height,
      out.viewport,
      out.shots.map((s) => ({ src: `data:image/jpeg;base64,${s.jpeg}`, y: s.y, pinned: s.pinned, unplayed: s.unplayed ?? [] })),
    )
  } catch (err) {
    if (signal?.aborted) throw err
    return null
  }
}

/** At most this many windows on a still page: past that its end is left out. */
const MAX_STILL_SHOTS = 10

async function stillVisit(screen: Screen, frame: { w: number; h: number }, signal?: AbortSignal): Promise<Visit | null> {
  try {
    const { sendPictures } = await import('./sendFormats')
    const blobs = await sendPictures(screen, signal ?? new AbortController().signal)
    const viewport = { width: frame.w, height: screen.page ? frame.h : frame.w >= 1000 ? 900 : frame.w >= 600 ? 1024 : 844 }
    const raw: RawShot[] = []
    let height = 0
    for (const blob of blobs) {
      const bitmap = await createImageBitmap(blob)
      try {
        const scale = bitmap.width / frame.w
        const tall = bitmap.height / scale
        for (let y = 0; y < tall - 1 && raw.length < MAX_STILL_SHOTS; y += viewport.height) {
          const h = Math.min(viewport.height, tall - y)
          const canvas = document.createElement('canvas')
          canvas.width = Math.min(SHOT_MAX_WIDTH, bitmap.width)
          canvas.height = Math.max(1, Math.round((h * canvas.width) / frame.w))
          canvas.getContext('2d')!.drawImage(bitmap, 0, y * scale, bitmap.width, h * scale, 0, 0, canvas.width, canvas.height)
          raw.push({ src: canvas.toDataURL('image/jpeg', 0.8), y: Math.round(height + y), pinned: null, unplayed: [] })
        }
        height += tall
      } finally {
        bitmap.close()
      }
    }
    return raw.length ? await composeVisit('still', Math.round(height), viewport, raw) : null
  } catch (err) {
    if (signal?.aborted) throw err
    return null
  }
}

/** How many captures share one sheet, and whether they stand side by side. */
export function sheetLayout(viewport: { width: number; height: number }): { per: number; row: boolean } {
  if (viewport.width >= viewport.height) return { per: 2, row: false }
  return { per: viewport.width <= 600 ? 3 : 2, row: true }
}

/** The line printed above a capture. */
export function shotLabel(s: { n: number; y: number; pinned: number | null }, total: number): string {
  return `CAPTURE ${s.n} / ${total} - ${s.y} px down${s.pinned !== null ? ` - page pinned, ${Math.round(s.pinned * 100)}% through` : ''}`
}

async function composeVisit(mode: Visit['mode'], height: number, viewport: Visit['viewport'], raw: RawShot[]): Promise<Visit> {
  const { per, row } = sheetLayout(viewport)
  const shots: VisitShot[] = raw.map((r, i) => ({ n: i + 1, y: r.y, pinned: r.pinned, unplayed: r.unplayed, sheet: Math.floor(i / per) }))
  const sheets: string[] = []
  for (let i = 0; i < raw.length; i += per) {
    sheets.push(await drawSheet(raw.slice(i, i + per), shots.slice(i, i + per), raw.length, row))
  }
  return { mode, height, viewport, shots, sheets }
}

const BAR = 26
const GAP = 10

function decode(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('capture decode failed'))
    img.src = src
  })
}

/**
 * The widest a capture is drawn on a sheet: legible to a vision model, a
 * fraction of the bytes of a desktop capture. Made small HERE, where nothing is
 * laid out — the runner photographs at one device pixel per CSS pixel
 * (server/mcp/visit.js says why a smaller scale there moved the page).
 */
export const SHOT_MAX_WIDTH = 1040

/** A capture's size on the sheet: its own, or `SHOT_MAX_WIDTH` wide and as tall as that makes it. Pure. */
export function shotSize(width: number, height: number): { w: number; h: number } {
  const k = width > SHOT_MAX_WIDTH ? SHOT_MAX_WIDTH / width : 1
  return { w: Math.max(1, Math.round(width * k)), h: Math.max(1, Math.round(height * k)) }
}

async function drawSheet(raw: RawShot[], shots: VisitShot[], total: number, row: boolean): Promise<string> {
  const pictures = await Promise.all(raw.map((r) => decode(r.src)))
  const sizes = pictures.map((p) => shotSize(p.naturalWidth, p.naturalHeight))
  const w = sizes.map((s) => s.w)
  const h = sizes.map((s) => s.h + BAR)
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0) + GAP * (list.length - 1)
  const canvas = document.createElement('canvas')
  canvas.width = row ? sum(w) : Math.max(...w)
  canvas.height = row ? Math.max(...h) : sum(h)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no 2D context')
  // A ground no page has, so the sheet's own margins are never read as the page's.
  ctx.fillStyle = '#ff00ff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  let at = 0
  pictures.forEach((p, i) => {
    const x = row ? at : 0
    const y = row ? 0 : at
    const { w: pw, h: ph } = sizes[i]
    ctx.fillStyle = '#000000'
    ctx.fillRect(x, y, pw, BAR)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 15px sans-serif'
    ctx.textBaseline = 'middle'
    ctx.fillText(shotLabel(shots[i], total), x + 8, y + BAR / 2, pw - 16)
    ctx.drawImage(p, x, y + BAR, pw, ph)
    at += (row ? pw : ph + BAR) + GAP
  })
  return canvas.toDataURL('image/jpeg', 0.82)
}
