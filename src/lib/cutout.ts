/**
 * "Détourer": a library picture without its background, kept as a new picture.
 *
 * The server (server/images/cutout.js) answers one of two things. With a
 * background-removal model, the picture with real transparency: it is filed as
 * it is. Without one, the instance's image model painted the subject on a flat,
 * loud colour, and that colour is turned into transparency HERE, where a canvas
 * can decode a picture and the server — no native dependency — cannot.
 *
 * The keying is measured, never assumed: a model asked for pure green paints
 * something close to it, so the colour removed is the one found along the
 * border, and a border that is not one flat colour is refused rather than
 * half-erased.
 */
import { imageUrl, uploadImage, type LibraryImage } from './imageLibrary'

export type KeyColour = 'green' | 'magenta'

export interface CutoutStatus {
  available: boolean
  /** A background-removal model; false: the image model stands in, and may redraw a detail. */
  dedicated: boolean
}

export async function cutoutStatus(signal?: AbortSignal): Promise<CutoutStatus> {
  try {
    const res = await fetch('/api/images/cutout/status', { signal })
    if (!res.ok) return { available: false, dedicated: false }
    const j = await res.json()
    return { available: j?.available === true, dedicated: j?.dedicated === true }
  } catch {
    return { available: false, dedicated: false }
  }
}

/** The background could not be told from the subject. */
export class CutoutError extends Error {
  constructor(readonly code: 'not-flat' | 'nothing-left' | 'unreadable') {
    super(code)
    this.name = 'CutoutError'
  }
}

type Pixels = { data: Uint8ClampedArray; width: number; height: number }

/** Which colour the picture has least of: a plant is not cut out on green. */
export function keyColourFor({ data }: Pixels): KeyColour {
  let green = 0
  let magenta = 0
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
    if (g > 70 && g > r * 1.15 && g > b * 1.15) green++
    if (r > 90 && b > 90 && r > g * 1.35 && b > g * 1.35) magenta++
  }
  return green > magenta ? 'magenta' : 'green'
}

/** The colour along the border, and how much it varies; null when the border is not one colour. */
export function borderColour({ data, width, height }: Pixels): { r: number; g: number; b: number } | null {
  const at: number[] = []
  const step = Math.max(1, Math.floor((width + height) / 400))
  for (let x = 0; x < width; x += step) at.push(x, (height - 1) * width + x)
  for (let y = 0; y < height; y += step) at.push(y * width, y * width + width - 1)
  const median = (c: number) => {
    const v = at.map((p) => data[p * 4 + c]).sort((a, b) => a - b)
    return v[v.length >> 1]
  }
  const key = { r: median(0), g: median(1), b: median(2) }
  // A subject cut by the frame covers part of the border: three quarters of it
  // being the same colour is a flat background with something standing in it.
  const near = at.filter((p) => distance(data, p * 4, key) < 60).length
  return near >= at.length * 0.75 ? key : null
}

/**
 * How far a pixel is from the key, colour counting more than brightness: a soft
 * shadow the model left on its "flat" green is still that green.
 */
function distance(data: Uint8ClampedArray, i: number, k: { r: number; g: number; b: number }): number {
  const y = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b
  const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
  const dy = y(r, g, b) - y(k.r, k.g, k.b)
  const cb = 0.564 * (b - y(r, g, b)) - 0.564 * (k.b - y(k.r, k.g, k.b))
  const cr = 0.713 * (r - y(r, g, b)) - 0.713 * (k.r - y(k.r, k.g, k.b))
  return Math.sqrt(cb * cb + cr * cr + 0.15 * dy * dy)
}

const GONE = 34
const KEPT = 74

/**
 * The key colour made transparent, in place. Everywhere and not only from the
 * border inwards: the hole of a mug's handle is background too. An edge pixel is
 * a mix of both, so it becomes partly transparent and loses the key's tint —
 * without which every cut-out wears a green halo.
 */
export function keyOut(px: Pixels, key: { r: number; g: number; b: number }): void {
  const { data } = px
  const greenish = key.g > key.r && key.g > key.b
  const n = data.length / 4
  let kept = 0
  let gone = 0
  for (let i = 0; i < data.length; i += 4) {
    const a = Math.min(1, Math.max(0, (distance(data, i, key) - GONE) / (KEPT - GONE)))
    if (a < 1) {
      if (greenish) data[i + 1] = Math.min(data[i + 1], Math.max(data[i], data[i + 2]))
      else {
        const limit = Math.max(data[i + 1], Math.min(data[i], data[i + 2], data[i + 1] + 20))
        data[i] = Math.min(data[i], limit)
        data[i + 2] = Math.min(data[i + 2], limit)
      }
    }
    data[i + 3] = Math.round(data[i + 3] * a)
    if (a > 0.5) kept++
    if (a === 0) gone++
  }
  // All of it or none of it: the background was not where it was thought to be.
  if (kept < n * 0.01 || gone < n * 0.02) throw new CutoutError('nothing-left')
}

async function pixelsOf(blob: Blob, max?: number): Promise<{ px: ImageData; canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(blob)
  } catch {
    throw new CutoutError('unreadable')
  }
  const k = max ? Math.min(1, max / Math.max(bitmap.width, bitmap.height)) : 1
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * k))
  canvas.height = Math.max(1, Math.round(bitmap.height * k))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new CutoutError('unreadable')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return { px: ctx.getImageData(0, 0, canvas.width, canvas.height), canvas, ctx }
}

/** Cut a library picture out and file the result. Throws the server's sentence, or a `CutoutError`. */
export async function cutoutImage(
  hash: string,
  status: CutoutStatus,
  opts: { project?: string; name?: string; signal?: AbortSignal } = {},
): Promise<LibraryImage> {
  let key: KeyColour | undefined
  if (!status.dedicated) {
    const src = await fetch(imageUrl(hash), { signal: opts.signal })
    if (!src.ok) throw new CutoutError('unreadable')
    key = keyColourFor((await pixelsOf(await src.blob(), 160)).px)
  }
  const res = await fetch('/api/images/cutout', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ hash, key }),
    signal: opts.signal,
  })
  if (!res.ok) {
    const j = await res.json().catch(() => ({}))
    throw new Error(typeof j?.error === 'string' ? j.error : `HTTP ${res.status}`)
  }
  let blob = await res.blob()
  if (res.headers.get('x-mocky-transparent') !== '1') {
    const { px, canvas, ctx } = await pixelsOf(blob)
    const found = borderColour(px)
    if (!found) throw new CutoutError('not-flat')
    keyOut(px, found)
    ctx.putImageData(px, 0, 0)
    const png = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
    if (!png) throw new CutoutError('unreadable')
    blob = png
  }
  // JPEG and friends have no transparency; what comes back transparent is a PNG or a WebP.
  const type = /^image\/(png|webp)$/.test(blob.type) ? blob.type : 'image/png'
  return uploadImage(new File([blob], opts.name || 'cutout', { type }), { project: opts.project, signal: opts.signal })
}
