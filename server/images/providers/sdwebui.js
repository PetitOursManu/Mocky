import { fetchWithTimeout, PROBE_TIMEOUT_MS, PROVIDER_TIMEOUT_MS } from './timeout.js'
import { readInit, clampStrength } from './init.js'
import { nativeSize } from './size.js'

// Local Stable-Diffusion provider using the Automatic1111 / Forge / SD.Next
// HTTP API (`POST {baseUrl}/sdapi/v1/txt2img`). For power users with their own
// GPU — no key, no cloud, no rate limit.
//
// NOTE (deliberate): the base URL here is set by an ADMIN and is expected to be
// a local address (e.g. http://127.0.0.1:7860). It therefore bypasses the SSRF
// guard used for untrusted URLs — that is the whole point of a "local endpoint"
// provider, and an admin already controls this server.

/**
 * How far the second pass may move away from the first. `Latent` is the one
 * upscaler every A1111 / Forge / SD.Next install has, and below about 0.5 it
 * leaves its own blur in the picture.
 */
const HIRES_DENOISE = 0.55

export function createSdWebUi(opts = {}) {
  const fetchImpl = opts.fetchImpl || fetch
  const baseUrl = String(opts.baseUrl || 'http://127.0.0.1:7860').replace(/\/+$/, '')
  const steps = Number(opts.steps) > 0 ? Number(opts.steps) : 20

  return {
    id: 'sd-webui',
    requiresKey: false,
    /**
     * Same server, same absence of a key, same response shape: only the path and
     * two fields change. It is also the only one of the four whose strength
     * parameter has a single documented direction — `denoising_strength`, high
     * means far from the source — so it is the one the contract's own direction
     * was copied from.
     */
    supportsInit: true,

    async healthy() {
      try {
        const res = await fetchWithTimeout(fetchImpl, `${baseUrl}/sdapi/v1/options`, { method: 'GET' }, PROBE_TIMEOUT_MS)
        return Boolean(res && res.ok)
      } catch {
        return false
      }
    },

    async generate(req) {
      const init = readInit(req, 'sd-webui')
      const strength = clampStrength(req.strength)
      const body = {
        prompt: req.prompt,
        negative_prompt: req.negative || '',
        width: Number(req.width) || 1024,
        height: Number(req.height) || 1024,
        steps,
        batch_size: 1,
      }
      if (req.seed != null) body.seed = Number(req.seed)
      if (init) {
        // A1111 tolerates the data-URL prefix, but sends raw base64 back — the
        // same asymmetry `generate` already strips on the way out.
        body.init_images = [init.buffer.toString('base64')]
        if (strength != null) body.denoising_strength = strength
      }
      // A request past the model's own size (size.js) is drawn at that size,
      // then enlarged to the exact size asked by the server's "hires fix" second
      // pass, which adds detail instead of a second subject (and crops off the
      // few percent of shape the 64 grid cost the first pass). txt2img only: on
      // img2img the source picture holds the composition.
      const hires = init ? null : nativeSize(body.width, body.height)
      if (hires) {
        Object.assign(body, {
          width: hires.width,
          height: hires.height,
          enable_hr: true,
          hr_resize_x: Number(req.width),
          hr_resize_y: Number(req.height),
          hr_upscaler: 'Latent',
          denoising_strength: HIRES_DENOISE,
        })
      }

      // Two passes take longer than one, on a GPU the admin chose: the deadline
      // doubles rather than abandoning a picture that is nearly done.
      const res = await fetchWithTimeout(
        fetchImpl,
        `${baseUrl}/sdapi/v1/${init ? 'img2img' : 'txt2img'}`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        },
        hires ? PROVIDER_TIMEOUT_MS * 2 : PROVIDER_TIMEOUT_MS,
      )
      if (!res || !res.ok) {
        throw new Error(`sd-webui HTTP ${res ? res.status : 'no-response'}`)
      }
      const data = await res.json()
      const b64 = data?.images?.[0]
      if (!b64) throw new Error('sd-webui returned no image')
      // A1111 sometimes prefixes a data URL.
      const clean = String(b64).replace(/^data:image\/[a-z]+;base64,/, '')
      return {
        buffer: Buffer.from(clean, 'base64'),
        contentType: 'image/png',
        provider: 'sd-webui',
        ...(init ? { edited: true, strengthApplied: strength != null } : {}),
      }
    },
  }
}
