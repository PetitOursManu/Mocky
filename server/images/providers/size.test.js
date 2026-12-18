import { describe, it, expect, vi } from 'vitest'
import { nativeSize } from './size.js'
import { createSdWebUi } from './sdwebui.js'
import { createCloudflareImages } from './cloudflare.js'
import { snapSize } from './openai.js'

const jsonRes = (data) => ({ ok: true, status: 200, json: async () => data })

/**
 * The pictures went 2K (`DEFAULT_IMAGE_SIZE`). What each provider does with a
 * size its model cannot draw in one pass is what these hold: a Stable Diffusion
 * checkpoint asked for 2048 in one go draws its subject twice.
 */
describe('nativeSize', () => {
  it('brings a 2K request back to about a megapixel, in its own shape, on the 64 grid', () => {
    expect(nativeSize(2048, 2048)).toEqual({ width: 1024, height: 1024 })
    // SDXL's own landscape and portrait buckets.
    expect(nativeSize(2048, 1152)).toEqual({ width: 1344, height: 768 })
    expect(nativeSize(1152, 2048)).toEqual({ width: 768, height: 1344 })
    for (const [w, h] of [[2048, 1280], [1536, 2048]]) {
      const n = nativeSize(w, h)
      expect(n.width % 64).toBe(0)
      expect(n.height % 64).toBe(0)
      // Within 5%: the 64 grid costs a little of the shape, and sd-webui's
      // second pass crops that little back off to the exact size asked.
      expect(Math.abs(n.width / n.height - w / h) / (w / h)).toBeLessThan(0.05)
    }
  })

  it('leaves a request the model can already draw alone', () => {
    expect(nativeSize(1024, 1024)).toBeNull()
    expect(nativeSize(1344, 768)).toBeNull()
    expect(nativeSize(undefined, undefined)).toBeNull()
  })
})

describe('sd-webui at 2K', () => {
  const capture = () => {
    const seen = {}
    const fetchImpl = vi.fn(async (url, init) => {
      seen.url = url
      seen.body = JSON.parse(init.body)
      return jsonRes({ images: [Buffer.from('SD').toString('base64')] })
    })
    return { seen, fetchImpl }
  }

  it('draws at its own size, then enlarges to the exact size asked in a second pass', async () => {
    const { seen, fetchImpl } = capture()
    await createSdWebUi({ fetchImpl }).generate({ prompt: 'p', width: 2048, height: 1152 })
    expect(seen.body).toMatchObject({
      width: 1344,
      height: 768,
      enable_hr: true,
      hr_resize_x: 2048,
      hr_resize_y: 1152,
      hr_upscaler: 'Latent',
    })
    expect(seen.body.denoising_strength).toBeGreaterThanOrEqual(0.5)
  })

  it('sends a native size exactly as before, with no second pass', async () => {
    const { seen, fetchImpl } = capture()
    await createSdWebUi({ fetchImpl }).generate({ prompt: 'p', width: 1024, height: 1024 })
    expect(seen.body).toMatchObject({ width: 1024, height: 1024 })
    expect(seen.body.enable_hr).toBeUndefined()
    expect(seen.body.denoising_strength).toBeUndefined()
  })

  it('never adds a second pass to an img2img, whose source holds the composition', async () => {
    const { seen, fetchImpl } = capture()
    const init = { buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]), contentType: 'image/png' }
    await createSdWebUi({ fetchImpl }).generate({ prompt: 'p', width: 2048, height: 2048, init, strength: 0.4 })
    expect(seen.url).toMatch(/img2img$/)
    expect(seen.body.enable_hr).toBeUndefined()
    expect(seen.body.denoising_strength).toBe(0.4)
  })
})

describe('cloudflare at 2K', () => {
  it('asks an SD model for its own size rather than two subjects side by side', async () => {
    let body
    const fetchImpl = vi.fn(async (url, init) => {
      body = JSON.parse(init.body)
      return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array([7]).buffer, headers: { get: () => 'image/png' } }
    })
    await createCloudflareImages({
      fetchImpl,
      accountId: 'a',
      apiToken: 't',
      model: '@cf/stabilityai/stable-diffusion-xl-base-1.0',
    }).generate({ prompt: 'p', width: 2048, height: 1152 })
    expect(body).toMatchObject({ width: 1344, height: 768 })
  })
})

describe('openai at 2K', () => {
  it('answers a 2K request at its own largest size in the same shape', () => {
    expect(snapSize(2048, 2048)).toBe('1024x1024')
    expect(snapSize(2048, 1152)).toBe('1536x1024')
    expect(snapSize(1536, 2048)).toBe('1024x1536')
  })
})
