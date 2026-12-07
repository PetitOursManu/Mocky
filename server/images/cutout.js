// Cutting a picture out of its background ("Détourer").
//
// Two ways, and the first is the one worth setting up. A MATTING model
// (BiRefNet, RMBG — through fal, or a rembg server of one's own) looks at the
// picture and answers which pixels are the subject: the subject's own pixels
// come back, with real transparency. An image GENERATOR can only be asked to
// paint the picture again without its background: it redraws the subject while
// it is at it, and almost none of them can paint "nothing".
//
// So with no matting model configured the instance's image model is asked for
// the one thing it CAN do — the same subject on a flat, loud colour — and the
// browser turns that colour into transparency (src/lib/cutout.ts). It works, it
// is what "leave it empty" does, and the answer says which of the two happened.
//
// Nothing is stored here: the bytes go back to the browser, which files the
// finished picture in the library like any other upload (M8).
import { readInit, toDataUri } from './providers/init.js'
import { fetchWithTimeout } from './providers/timeout.js'
import { createFal } from './providers/fal.js'

/** Who can cut a picture out. '' — the default — leaves it to the image model. */
export const CUTOUT_PROVIDER_IDS = ['fal', 'rembg']
export const DEFAULT_CUTOUT_MODEL = 'fal-ai/birefnet/v2'
export const DEFAULT_REMBG_URL = 'http://127.0.0.1:7000'
const REMBG_TIMEOUT_MS = 120_000

/** The colours a generator is asked to paint the background in. The browser picks the one the picture has none of. */
export const KEY_COLOURS = { green: '#00FF00', magenta: '#FF00FF' }

export function defaultCutout() {
  return { provider: '', fal: { apiKey: '', model: DEFAULT_CUTOUT_MODEL, timeoutSec: 120 }, rembg: { baseUrl: DEFAULT_REMBG_URL } }
}

export function keyedPrompt(key) {
  return (
    'Keep the main subject of this picture EXACTLY as it is: same shape, same colours, same details, same position, same size in the frame. ' +
    `Replace everything around it with one perfectly flat, uniform ${KEY_COLOURS[key]} background, edge to edge. ` +
    'No shadow, no reflection, no gradient, no outline, no halo, no text, nothing else.'
  )
}

/**
 * A rembg server (`rembg s`): the open-source matting models, on one's own
 * machine, with no key and nothing billed. Its address is an administrator's and
 * usually a private one, which is why — like the sd-webui provider's — it does
 * not go through the SSRF guard.
 */
export function createRembg({ baseUrl, fetchImpl = fetch } = {}) {
  const root = String(baseUrl || DEFAULT_REMBG_URL).replace(/\/+$/, '')
  return {
    async cutout(source) {
      const init = readInit({ init: source }, 'rembg')
      const form = new FormData()
      form.append('file', new Blob([init.buffer], { type: init.contentType }), 'source')
      const res = await fetchWithTimeout(fetchImpl, `${root}/api/remove`, { method: 'POST', body: form }, REMBG_TIMEOUT_MS)
      if (!res || !res.ok) throw new Error(`rembg HTTP ${res ? res.status : 'no-response'}`)
      const buffer = Buffer.from(await res.arrayBuffer())
      if (!buffer.length) throw new Error('rembg returned an empty picture')
      return { buffer, contentType: 'image/png' }
    },
  }
}

/** fal's matting endpoints take ONE field, and fal refuses a request with a field the model does not know. */
export function createFalCutout({ apiKey, model, timeoutSec, fetchImpl } = {}) {
  const fal = createFal({ apiKey, model: model || DEFAULT_CUTOUT_MODEL, timeoutMs: (Number(timeoutSec) || 120) * 1000, ...(fetchImpl ? { fetchImpl } : {}) })
  return {
    async cutout(source) {
      const init = readInit({ init: source }, 'fal')
      const out = await fal.run({ image_url: toDataUri(init) })
      return { buffer: out.buffer, contentType: out.contentType || 'image/png' }
    },
  }
}

/**
 * @param {object} d
 * @param {() => object} d.config              the images configuration
 * @param {(profile: string) => object|null} d.registryFor
 * @param {typeof fetch} [d.fetchImpl]
 */
export function createCutout(d) {
  const settings = () => ({ ...defaultCutout(), ...(d.config().cutout || {}) })

  /** The matting engine, or null. fal borrows the key of an image profile already on fal: same host, same account. */
  function dedicated() {
    const c = settings()
    if (c.provider === 'rembg') return { id: 'rembg', ...createRembg({ ...c.rembg, fetchImpl: d.fetchImpl }) }
    if (c.provider === 'fal') {
      const all = d.config()
      const apiKey = c.fal?.apiKey || ['edit', 'content', 'inspiration'].map((p) => all[p]?.fal?.apiKey).find(Boolean) || ''
      return apiKey ? { id: 'fal', ...createFalCutout({ ...c.fal, apiKey, fetchImpl: d.fetchImpl }) } : null
    }
    return null
  }

  /**
   * The image model standing in: the editing profile, else the everyday one when
   * its provider takes a picture. The one place the "edit never borrows" rule of
   * resolveImageProfile is not followed, and safely: the caller is told this is
   * the stand-in, and the result is refused unless the provider says it really
   * worked FROM the picture (`edited`).
   */
  async function standIn() {
    for (const profile of ['edit', 'content']) {
      const provider = await d.registryFor(profile)?.pick()
      if (provider?.supportsInit) return provider
    }
    return null
  }

  return {
    /** What the interface offers: nothing, a true cut-out, or the image model's stand-in. */
    async status() {
      if (dedicated()) return { available: true, dedicated: true }
      return { available: Boolean(await standIn()), dedicated: false }
    },

    /**
     * @param {{buffer: Buffer, contentType: string}} source
     * @param {{key?: 'green'|'magenta', width?: number, height?: number}} [opts]
     * @returns {Promise<{buffer: Buffer, contentType: string, transparent: boolean, key?: string}>}
     */
    async run(source, opts = {}) {
      const engine = dedicated()
      if (engine) return { ...(await engine.cutout(source)), transparent: true }
      const provider = await standIn()
      if (!provider) throw Object.assign(new Error('No model here can remove a background.'), { code: 'no-engine', statusCode: 503 })
      const key = opts.key === 'magenta' ? 'magenta' : 'green'
      const out = await provider.generate({ prompt: keyedPrompt(key), init: source, width: opts.width, height: opts.height, strength: 0.35 })
      if (!out?.buffer?.length) throw new Error('The image model returned nothing.')
      if (!out.edited) throw new Error('The image model did not work from the picture.')
      return { buffer: out.buffer, contentType: out.contentType || 'image/png', transparent: false, key }
    },
  }
}
