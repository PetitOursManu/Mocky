import { describe, expect, it, vi } from 'vitest'
import { createCutout, createFalCutout, createRembg, defaultCutout } from './cutout.js'
import { defaultImagesConfig, mergeImagesConfig, publicImagesConfig } from './config.js'
import { sampleSourceImage } from './providers/init.js'

const source = sampleSourceImage(8)
const cfg = (patch = {}) => mergeImagesConfig(defaultImagesConfig(), patch)
const provider = (over = {}) => ({ supportsInit: true, generate: vi.fn(async () => ({ buffer: Buffer.from('x'), contentType: 'image/jpeg', edited: true })), ...over })
const registries = (map) => (p) => (map[p] ? { pick: async () => map[p] } : null)

describe('the configuration', () => {
  it('is empty by default, on an old file too', () => {
    expect(cfg().cutout).toEqual(defaultCutout())
    expect(mergeImagesConfig({ provider: 'fal' }, {}).cutout.provider).toBe('')
  })
  it('keeps its key to itself, and an unknown provider out', () => {
    const c = cfg({ cutout: { provider: 'fal', fal: { apiKey: 'k-secret' } } })
    expect(JSON.stringify(publicImagesConfig(c))).not.toContain('k-secret')
    expect(publicImagesConfig(c).cutout.fal.hasApiKey).toBe(true)
    expect(mergeImagesConfig(c, { cutout: { provider: 'nope' } }).cutout).toMatchObject({ provider: 'fal', fal: { apiKey: 'k-secret' } })
    expect(mergeImagesConfig(c, { cutout: { provider: '' } }).cutout.provider).toBe('')
  })
})

describe('which engine answers', () => {
  it('none set up: the editing model, on a flat colour, and says it is not transparent', async () => {
    const edit = provider()
    const c = createCutout({ config: () => cfg(), registryFor: registries({ edit }) })
    expect(await c.status()).toEqual({ available: true, dedicated: false })
    expect(await c.run(source, { key: 'magenta' })).toMatchObject({ transparent: false, key: 'magenta' })
    expect(edit.generate.mock.calls[0][0].prompt).toContain('#FF00FF')
    expect(edit.generate.mock.calls[0][0].init).toBe(source)
  })
  it('then the everyday image model, if it takes a picture', async () => {
    const content = provider()
    expect(await createCutout({ config: () => cfg(), registryFor: registries({ content }) }).status()).toEqual({ available: true, dedicated: false })
    const c = createCutout({ config: () => cfg(), registryFor: registries({ content: provider({ supportsInit: false }) }) })
    expect(await c.status()).toEqual({ available: false, dedicated: false })
    await expect(c.run(source)).rejects.toMatchObject({ code: 'no-engine', statusCode: 503 })
  })
  it('refuses a picture the model painted from the words alone', async () => {
    const edit = provider({ generate: async () => ({ buffer: Buffer.from('x') }) })
    await expect(createCutout({ config: () => cfg(), registryFor: registries({ edit }) }).run(source)).rejects.toThrow(/did not work from/)
  })
  it('fal without a key of its own borrows an image profile’s, or is not set up', async () => {
    const on = (patch) => createCutout({ config: () => cfg({ cutout: { provider: 'fal' }, ...patch }), registryFor: registries({}) }).status()
    expect((await on({})).dedicated).toBe(false)
    expect((await on({ content: { provider: 'fal', fal: { apiKey: 'k' } } })).dedicated).toBe(true)
  })
})

describe('the engines', () => {
  it('rembg gets the file and hands back a PNG', async () => {
    const fetchImpl = vi.fn(async () => new Response(Buffer.from('png')))
    const out = await createRembg({ baseUrl: 'http://rembg:7000/', fetchImpl }).cutout(source)
    expect(String(fetchImpl.mock.calls[0][0])).toBe('http://rembg:7000/api/remove')
    expect(fetchImpl.mock.calls[0][1].body.get('file')).toBeTruthy()
    expect(out).toMatchObject({ contentType: 'image/png' })
  })
  it('fal is sent the picture and nothing else: it refuses a field it does not know', async () => {
    const fetchImpl = vi.fn(async (url) =>
      String(url).startsWith('https://queue.fal.run/')
        ? new Response(JSON.stringify({ image: { url: 'https://fal.media/x.png', content_type: 'image/png' } }))
        : new Response(Buffer.from('png')),
    )
    const out = await createFalCutout({ apiKey: 'k', fetchImpl }).cutout(source)
    expect(String(fetchImpl.mock.calls[0][0])).toBe('https://queue.fal.run/fal-ai/birefnet/v2')
    expect(Object.keys(JSON.parse(fetchImpl.mock.calls[0][1].body))).toEqual(['image_url'])
    expect(out.buffer.toString()).toBe('png')
  })
})
