import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  buildMusePreamble,
  parseUrls,
  absoluteUrl,
  loadMuseConfig,
  saveMuseConfig,
  defaultMuseConfig,
  setMuseVideoPin,
  runMuseDossier,
  generateSlotImages,
  museAvailable,
  clampContentImages,
  padImageryPlan,
  MUSE_CONTENT_IMAGES_MAX,
} from './muse'

function fakeStorage() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => m.set(k, String(v)),
    removeItem: (k: string) => m.delete(k),
    clear: () => m.clear(),
  }
}

beforeEach(() => {
  vi.stubGlobal('localStorage', fakeStorage())
  vi.stubGlobal('window', { location: { origin: 'http://localhost:5173' } })
})
afterEach(() => vi.unstubAllGlobals())

describe('pure helpers', () => {
  it('parseUrls keeps only http(s) URLs', () => {
    expect(parseUrls('https://a.test\nnot-a-url\n  http://b.test  ')).toEqual(['https://a.test', 'http://b.test'])
  })

  it('absoluteUrl prefixes relative paths with the app origin (M6)', () => {
    expect(absoluteUrl('/api/images/abc')).toBe('http://localhost:5173/api/images/abc')
    expect(absoluteUrl('https://x/y')).toBe('https://x/y')
  })

  it('buildMusePreamble embeds the dossier and (optionally) image slot directives', () => {
    const noImg = buildMusePreamble('# Dossier\n## Tokens')
    expect(noImg).toContain('<DESIGN_DOSSIER>')
    expect(noImg).toContain('## Tokens')
    expect(noImg).not.toMatch(/GENERATED IMAGERY/)

    const withImg = buildMusePreamble('# Dossier', [{ slot: 'hero', id: 'hero', url: 'http://localhost:5173/api/images/abc' }])
    expect(withImg).toMatch(/GENERATED IMAGERY/)
    expect(withImg).toContain('src="http://localhost:5173/api/images/abc"')
  })

  it('in "both" mode the image is BOTH embedded and shown to the model', () => {
    const out = buildMusePreamble(
      '# Dossier',
      [{ slot: 'hero', id: 'hero', url: 'http://localhost:5173/api/images/abc' }],
      'both',
    )
    expect(out).toMatch(/GENERATED IMAGERY/) // embedded…
    expect(out).toContain('src="http://localhost:5173/api/images/abc"')
    expect(out).toMatch(/You can SEE the attached image/) // …and seen
  })

  it('in "separate" mode the pictures are embedded AND a different reference is named', () => {
    const out = buildMusePreamble('# Dossier', [{ slot: 'hero', id: 'hero', url: 'http://localhost:5173/api/images/abc' }], 'separate')
    expect(out).toMatch(/GENERATED IMAGERY/)
    expect(out).toContain('src="http://localhost:5173/api/images/abc"')
    expect(out).toMatch(/NOT one of the images listed above/)
    expect(out).not.toMatch(/You can SEE the attached image/)
  })

  it('in "inspiration" mode the image is a style reference, never embedded', () => {
    const out = buildMusePreamble(
      '# Dossier',
      [{ slot: 'hero', id: 'hero', url: 'http://localhost:5173/api/images/abc' }],
      'inspiration',
    )
    expect(out).toMatch(/VISUAL REFERENCE/)
    expect(out).toMatch(/ART-DIRECTION ONLY/)
    // The URL must NOT be handed to the model — it would embed it as content.
    expect(out).not.toContain('/api/images/abc')
    expect(out).not.toMatch(/GENERATED IMAGERY/)
  })

  it('names the reference in "inspiration" mode even with nothing listed — its caller lists none', () => {
    const out = buildMusePreamble('# Dossier', [], 'inspiration')
    expect(out).toMatch(/VISUAL REFERENCE — an image is attached/)
    expect(out).toMatch(/ART-DIRECTION ONLY/)
  })

  it("puts the user's own reference above every other inspiration, and still never embeds it", () => {
    const alone = buildMusePreamble('# Dossier', [], 'inspiration', undefined, null, null, { userReference: true })
    expect(alone).toMatch(/VISUAL REFERENCE CHOSEN BY THE USER — an image is attached/)
    expect(alone).toMatch(/outranks every other inspiration/)
    expect(alone).toMatch(/do NOT copy its brand or logo/)
    // On the look the picture wins over the dossier, which may not have seen it.
    expect(alone).toMatch(/On the LOOK .* this picture outranks the DESIGN DOSSIER above/)
    expect(alone).toMatch(/closest <Ornament> shapes/)
    expect(alone).not.toMatch(/MOOD\/ART-DIRECTION ONLY/)
    const beside = buildMusePreamble(
      '# Dossier',
      [{ slot: 'hero', id: 'hero', url: 'http://localhost:5173/api/images/abc' }],
      'separate',
      undefined,
      null,
      null,
      { userReference: true },
    )
    expect(beside).toMatch(/NOT one of the images listed above/)
    expect(beside).toMatch(/CHOSEN BY THE USER/)
  })

  it("says nothing of a user reference when the picture is Muse's own plate", () => {
    const plate = buildMusePreamble('# Dossier', [], 'inspiration')
    expect(plate).not.toMatch(/outranks the DESIGN DOSSIER|<Ornament>/)
  })
})

describe('config', () => {
  it('defaults to ON', () => {
    expect(loadMuseConfig()).toEqual(defaultMuseConfig())
    expect(defaultMuseConfig().enabled).toBe(true)
  })
  it('round-trips through storage', () => {
    const cfg = {
      enabled: false,
      urls: 'https://x.test',
      contentImages: 3,
      video: true,
      videoPin: { hash: 'a'.repeat(64), frames: 60, poster: '/api/videos/x/poster.jpg', label: 'clip' },
    }
    saveMuseConfig(cfg)
    // A choice made under the current defaults is kept, "off" included.
    expect(loadMuseConfig()).toEqual(cfg)
  })

  it('reads a config saved before Muse was on by default as ON, once', () => {
    // `enabled: false` there was the old default, not a choice.
    localStorage.setItem('mocky.muse.v1', JSON.stringify({ enabled: false, urls: 'u', useFetch: false, imageMode: 'inspiration', video: false, videoPin: null }))
    const c = loadMuseConfig()
    expect(c.enabled).toBe(true)
    expect(c.urls).toBe('u')
    // The retired switches are dropped, not carried as dead keys.
    expect(c).not.toHaveProperty('useFetch')
    expect(c).not.toHaveProperty('imageMode')
    expect(c.contentImages).toBeNull()
  })

  it('bounds the picture count, and reads anything else as auto', () => {
    expect(clampContentImages(0)).toBe(1)
    expect(clampContentImages(9)).toBe(MUSE_CONTENT_IMAGES_MAX)
    expect(clampContentImages(2.4)).toBe(2)
    expect(clampContentImages('3')).toBeNull()
    expect(clampContentImages(null)).toBeNull()
  })

  it('pads the imagery plan to the count asked for, never shortens it', () => {
    const plan = [{ id: 'hero', slot: 'hero', prompt: 'a bakery at dawn', negative: 'text' }]
    const out = padImageryPlan(plan, 3)
    expect(out).toHaveLength(3)
    expect(new Set(out.map((x) => x.id)).size).toBe(3)
    expect(out[2].prompt).toMatch(/a bakery at dawn/)
    expect(out[2].negative).toBe('text')
    expect(padImageryPlan([...out, ...out], 2)).toHaveLength(6)
    expect(padImageryPlan([], 3)).toEqual([])
  })

  it('choosing a sequence turns the effect on, because that is what was meant', () => {
    // The user pointed at a specific clip. Leaving the checkbox off would
    // ignore them, silently, at generation time.
    saveMuseConfig({ ...defaultMuseConfig(), video: false })
    const pin = { hash: 'b'.repeat(64), frames: 42, poster: '/p.jpg', label: 'mon clip' }
    const next = setMuseVideoPin(pin)

    expect(next.videoPin).toEqual(pin)
    expect(next.video).toBe(true)
    expect(loadMuseConfig().videoPin).toEqual(pin) // persisted
  })

  it('clearing a sequence does not silently turn the effect off', () => {
    // Dropping the chosen clip means "generate one instead", not "forget the
    // whole feature" — the user never touched the checkbox.
    saveMuseConfig({ ...defaultMuseConfig(), video: true })
    setMuseVideoPin({ hash: 'c'.repeat(64), frames: 10, poster: '/p.jpg', label: 'x' })
    const cleared = setMuseVideoPin(null)

    expect(cleared.videoPin).toBe(null)
    expect(cleared.video).toBe(true)
  })

  it('defaults the scroll video to OFF — it has a price per use', () => {
    expect(defaultMuseConfig().video).toBe(false)
    expect(defaultMuseConfig().videoPin).toBe(null)
  })
})

describe('runMuseDossier', () => {
  it('sends provider creds as headers (D7) and the prompt/model in the body', async () => {
    localStorage.setItem('mocky.settings.v1', JSON.stringify({ baseUrl: 'https://ollama.com', apiKey: 'k', model: 'gpt-oss:120b' }))
    let seen: any
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: any) => {
      seen = { url, init, body: JSON.parse(init.body) }
      return { ok: true, status: 200, json: async () => ({ source: 'llm', dossier: {}, markdown: '', cards: [], sources: [], patterns: [], notices: [] }) }
    }))
    const res = await runMuseDossier('bakery in Lyon', { urls: ['https://x.test'], useFetch: true, projectName: 'B' })
    expect(seen.url).toBe('/api/muse/dossier')
    expect(seen.init.headers['x-provider-base']).toBe('https://ollama.com')
    expect(seen.init.headers['authorization']).toBe('Bearer k')
    expect(seen.body).toMatchObject({ prompt: 'bakery in Lyon', model: 'gpt-oss:120b', useFetch: true, urls: ['https://x.test'] })
    expect(res.source).toBe('llm')
  })

  it('throws on an HTTP error', async () => {
    localStorage.setItem('mocky.settings.v1', JSON.stringify({ baseUrl: 'https://ollama.com', apiKey: '', model: 'm' }))
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500, text: async () => 'boom' })))
    await expect(runMuseDossier('x')).rejects.toThrow(/HTTP 500/)
  })
})

describe('generateSlotImages', () => {
  it('generates up to `max` images and returns absolute URLs', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ hash: 'abc', url: '/api/images/abc' }) })))
    const slots = [
      { id: 'hero', slot: 'hero', prompt: 'p1' },
      { id: 'product-1', slot: 'product', prompt: 'p2' },
    ]
    const imgs = await generateSlotImages(slots, 'proj', { max: 1 })
    expect(imgs).toEqual([{ slot: 'hero', id: 'hero', url: 'http://localhost:5173/api/images/abc' }])
  })

  it('skips slots the provider declined and never throws', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ skipped: true }) })))
    expect(await generateSlotImages([{ id: 'hero', slot: 'hero', prompt: 'p' }], 'proj', { max: 1 })).toEqual([])
  })
})

describe('museAvailable', () => {
  it('is true when the backend responds', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true })))
    expect(await museAvailable()).toBe(true)
  })
  it('is false when the backend is absent (frontend-only mode)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    expect(await museAvailable()).toBe(false)
  })
})

describe('buildMusePreamble — palette fidelity', () => {
  const dossier = {
    concept: 'Instrument-grade clarity.',
    tokens: {
      colors: [
        { label: 'ink', hex: '#111111', role: 'text' },
        { label: 'signal', hex: '#CCFF00', role: 'accent' },
        { label: 'bad', hex: 'not-a-hex' },
      ],
      radius: 'rounded-none',
    },
  }

  it('restates every colour as a class the model can paste', () => {
    // The dossier already lists the hexes, in prose, inside a long markdown
    // block — and the screens still came out indigo-and-slate. Nothing told the
    // model HOW to apply a hex with Tailwind, while the base rules named
    // concrete families, which is a far more actionable instruction.
    const out = buildMusePreamble('# Dossier', [], 'content', dossier)
    expect(out).toContain('bg-[#111111]')
    expect(out).toContain('text-[#CCFF00]')
    expect(out).toContain('border-[#CCFF00]')
    expect(out).toMatch(/NON-NEGOTIABLE/)
  })

  it('drops values that are not real hex colours', () => {
    const out = buildMusePreamble('# Dossier', [], 'content', dossier)
    expect(out).not.toContain('not-a-hex')
  })

  it('carries the radius through, including when it means square', () => {
    const out = buildMusePreamble('# Dossier', [], 'content', dossier)
    expect(out).toContain('rounded-none')
    expect(out).toMatch(/square corners/i)
  })

  it('says nothing about a palette when the dossier has none', () => {
    const out = buildMusePreamble('# Dossier', [], 'content', { concept: '' })
    expect(out).not.toMatch(/NON-NEGOTIABLE/)
  })

  it('still works without a dossier at all — the old call shape', () => {
    expect(() => buildMusePreamble('# Dossier')).not.toThrow()
  })
})

describe('generateSlotImages guards', () => {
  it('skips a slot whose subject is only whitespace instead of asking the server', async () => {
    // The route rejects a whitespace prompt with a 400, and `"  "` is truthy in
    // JavaScript — so the two guards disagreed and the mismatch showed up as a
    // bare 400 in the console with no picture and no explanation. A blank
    // subject is what a dossier looks like when the model ran out of tokens
    // mid-JSON.
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const { generateSlotImages } = await import('./muse')
    const out = await generateSlotImages(
      [{ id: 'hero', slot: 'hero', subject: '   ', prompt: '' } as never],
      'proj',
    )
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(out).toEqual([])
  })

  describe('a chosen clip', () => {
    const clip = {
      hash: 'a'.repeat(64),
      base: 'http://localhost:5173/api/videos/' + 'a'.repeat(64),
      poster: 'http://localhost:5173/api/videos/' + 'a'.repeat(64) + '/poster.jpg',
      frames: 48,
      fromCache: true,
    }

    it('is a scroll hero by default, as every clip was before the choice existed', () => {
      const out = buildMusePreamble('# Dossier', [], 'content', undefined, clip)
      expect(out).toMatch(/SCROLL SEQUENCE/)
      expect(out).toMatch(/MUST be the hero/)
      expect(out).toContain(`<ScrollSequence base="${clip.base}" frames={48}`)
      expect(out).not.toMatch(/PointerSequence/)
    })

    it('a film Muse wrote keeps the headline off its subject, and says what it shows', () => {
      const out = buildMusePreamble('# Dossier', [], 'content', undefined, { ...clip, shows: 'Un moulin en fonte qui se démonte.' })
      expect(out).toMatch(/no title of its own/)
      expect(out).toContain('Un moulin en fonte qui se démonte.')
      expect(out).toContain('flex h-full w-full flex-col justify-end')
      expect(out).toMatch(/never across the middle of the frame/)
      expect(out).toMatch(/lightest colour, an accent word included/)
      expect(buildMusePreamble('# Dossier', [], 'content', undefined, clip)).not.toMatch(/no title of its own/)
      // A drawn film (Motion Ultra) repeats no photograph; one made of the page's own (Motion) could.
      expect(out).not.toMatch(/photograph again/)
      const filmed = buildMusePreamble('# Dossier', [], 'content', undefined, { ...clip, shows: 'La photo de l’atelier, puis celle du comptoir.', filmed: true })
      expect(filmed).toMatch(/do NOT show the hero's photograph again right below it/)
    })

    // A hero's film is short, and the scroll through it is short with it: left
    // at three screens, a seven-second film cost the visitor what twelve did.
    it('scrubs a film Muse wrote over a scroll its length is worth', () => {
      const film = { ...clip, shows: 'Un moulin en fonte qui se démonte.' }
      expect(buildMusePreamble('# Dossier', [], 'content', undefined, { ...film, seconds: 7 })).toContain('frames={48} height={210}>')
      expect(buildMusePreamble('# Dossier', [], 'content', undefined, { ...film, seconds: 12 })).toContain('frames={48} height={300}>')
      // A film whose length nobody recorded, and a clip nobody wrote, keep the three screens.
      expect(buildMusePreamble('# Dossier', [], 'content', undefined, film)).toContain('frames={48} height={300}>')
      expect(buildMusePreamble('# Dossier', [], 'content', undefined, { ...clip, seconds: 5 })).toContain('frames={48} height={300}>')
    })

    it('steered by the pointer, goes where the request puts it — not forced to the top', () => {
      const out = buildMusePreamble('# Dossier', [], 'content', undefined, { ...clip, drive: 'pointer' })
      expect(out).toMatch(/POINTER SEQUENCE/)
      expect(out).toContain(`<PointerSequence base="${clip.base}" frames={48}`)
      expect(out).toMatch(/footer/)
      expect(out).not.toMatch(/MUST be the hero/)
      expect(out).not.toMatch(/<ScrollSequence/)
      // A frame table in the brief becomes a prop, never a file the sandbox
      // cannot import.
      expect(out).toMatch(/inline as `map`/)
    })
  })
})
