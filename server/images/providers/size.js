// The size a diffusion model can draw in ONE pass.
//
// Mocky asks for 2K pictures (`DEFAULT_IMAGE_SIZE` in ../library.js). Hosted
// models built for it (Seedream, nano-banana…) take that as it is. A Stable
// Diffusion checkpoint does not: SDXL was trained at about a megapixel, and
// asked for 2048×1152 in one pass it draws two subjects side by side — the
// failure `src/lib/video/resolution.ts` already names for a film still. So the
// providers that run SD checkpoints draw at this size first: sd-webui then
// enlarges it with its own second pass, Cloudflare's SD models stay there.

/** The area SDXL was trained at. */
const NATIVE_AREA = 1024 * 1024

/**
 * The request's own shape at about a megapixel, sides on the 64-pixel grid the
 * models work in — or null when the request is already small enough to draw in
 * one pass (a quarter of slack, so 1344×768, an SDXL bucket, is left alone).
 */
export function nativeSize(width, height) {
  const w = Number(width) || 0
  const h = Number(height) || 0
  if (w <= 0 || h <= 0 || w * h <= NATIVE_AREA * 1.25) return null
  const ratio = w / h
  const snap = (n) => Math.max(64, Math.round(n / 64) * 64)
  return { width: snap(Math.sqrt(NATIVE_AREA * ratio)), height: snap(Math.sqrt(NATIVE_AREA / ratio)) }
}
