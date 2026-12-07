/**
 * The picture of a LIBRE screen taken by a real browser on the server (ADR 002,
 * D4; `POST /api/capture/native`, the MCP runner's Chromium).
 *
 * html2canvas redraws a page from its DOM and cannot paint what a Libre screen
 * may use: WebGL, CSS filters, backdrop filters, blend modes, text clipped to a
 * gradient. A real browser can. Measured end to end before it became the
 * default (plans/liberte-creative.md, phase 4): about 6 s for the first capture
 * (Chromium starts), about 4 s for the next ones, nothing for a screen
 * photographed before and unchanged — affordable for thumbnails, which are
 * taken in the background one at a time, and not for anything a click waits on.
 *
 * It DEGRADES, always: no runner on this instance (no HTTPS origin, no Chromium,
 * no build), an account off the Libre list, a busy or failed capture — the
 * caller falls back to html2canvas, which is what every screen had before. An
 * instance that answered "no runner" once is not asked again in this session.
 */
import { isLibre } from './libre'

let unavailable = false

/** For tests: forget that the server said no. */
export function resetNativeCapture(): void {
  unavailable = false
}

/**
 * The top of the screen as the server's browser renders it, cut to `region`
 * (fractions of the frame, as `captureRegion` takes them), as a JPEG data URL —
 * or null, and the caller uses html2canvas.
 */
export async function nativeCapture(
  screen: { code: string; caps?: string[] },
  w: number,
  h: number,
  region: { x: number; y: number; w: number; h: number },
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  if (unavailable || !isLibre(screen.caps) || typeof document === 'undefined') return null
  let res: Response
  try {
    res = await fetchImpl('/api/capture/native', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ code: screen.code, caps: screen.caps, w, h }),
    })
  } catch {
    return null
  }
  // No runner here, or not on the list: neither changes within a session.
  if (res.status === 503 || res.status === 403 || res.status === 404) {
    unavailable = true
    return null
  }
  if (!res.ok) return null
  try {
    const blob = await res.blob()
    return await cropToRegion(blob, w, h, region)
  } catch {
    return null
  }
}

/** The region of the frame, out of the server's picture of the top of the page. */
async function cropToRegion(blob: Blob, w: number, h: number, region: { x: number; y: number; w: number; h: number }): Promise<string> {
  const url = URL.createObjectURL(blob)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = () => reject(new Error('native capture decode failed'))
      i.src = url
    })
    // The picture is the page at width `w`; its height may be shorter than the
    // frame (a short page) or cut at 2,000 px (a long one).
    const scale = img.naturalWidth / w
    const sx = region.x * w * scale
    const sy = region.y * h * scale
    const sw = Math.min(img.naturalWidth - sx, region.w * w * scale)
    const sh = Math.min(img.naturalHeight - sy, region.h * h * scale)
    if (sw < 2 || sh < 2) throw new Error('native capture too small')
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(sw)
    canvas.height = Math.round(sh)
    canvas.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.9)
  } finally {
    URL.revokeObjectURL(url)
  }
}
