// Frontend Muse client. Talks to the backend Inspiration Engine (Phase 3) and
// image service (Phase 2), and turns a Design Dossier into the `extraSystem`
// preamble the existing generation path already consumes (exactly where
// DESIGN.md goes — so Muse OFF changes nothing, M1).
//
// Provider credentials are read from the browser Settings and sent per request
// via the same headers the /__provider proxy uses (ADR D7) — never stored server
// side.
import { loadSettings } from './settings'
import { proxyHeaders } from './proxy'
import { extractPalette, extractReferencePalette } from './palette'
import { extractProductName } from './design'
import type { PinnedVideo, VideoDrive } from './videoLibrary'
import { scrollTravelFor } from './video/filmLength'
import { referenceDataUrl } from './linkedImage'

export interface MuseImagerySlot {
  id: string
  slot?: string
  subject?: string
  style?: string
  lighting?: string
  aspectRatio?: string
  negative?: string
  prompt?: string
  /**
   * Two to four English words a stock-photo library would find this subject
   * with — what "Images: free" searches for (src/lib/stockImages.ts). Absent on
   * a dossier written before it was asked for, or by a model that skipped it.
   */
  searchQuery?: string
}
export interface MuseDossier {
  concept: string
  references?: { sourceUrl?: string; note?: string }[]
  tokens?: {
    colors?: { label: string; hex: string; role?: string }[]
    typography?: { display?: string; body?: string; scaleFeel?: string }
    radius?: string
  }
  layoutGrammar?: string[]
  motionLanguage?: { name: string; description?: string }[]
  voice?: {
    tone?: string
    headline?: string
    subheadline?: string
    valueProps?: string[]
    ctaLabels?: string[]
    footer?: string
  }
  imageryPlan?: MuseImagerySlot[]
  forbidden?: string[]
  /**
   * Whether THIS screen gets a Motion film, decided by the dossier call itself
   * (server/muse/inspire/film.js) and settled by the server's rules: the
   * "Animé" button makes it a yes, the automatic mode a prudent maybe. Absent
   * when the composer did not ask — Motion off for the account, worker down.
   */
  film?: { wanted: boolean; kind?: string; section?: string; why?: string }
}
/**
 * What became of ONE inspiration site during a run (server/muse/fetch/fetcher.js):
 * being read, read (its words and measured colours), seen (its screenshot only),
 * or not read — and why.
 */
export interface MuseRead {
  url: string
  state: 'reading' | 'read' | 'seen' | 'failed'
  reason?: MuseReadFailure
  /** The person's own link, rather than one of Muse's galleries. */
  own?: boolean
  /** Read earlier this week; the site was not visited again. */
  cached?: boolean
}
/** Mirrors READ_FAILURES on the server; `museReads.test.ts` holds the two together. */
export const MUSE_READ_FAILURES = ['refused', 'robots', 'blocked', 'empty', 'unreachable', 'picture', 'no-reader', 'no-vision', 'not-understood', 'model-cut', 'model-slow', 'model-refused'] as const
export type MuseReadFailure = (typeof MUSE_READ_FAILURES)[number]

/** The site's name for a line of text: its host, without the www. */
export function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** A read made safe to show: an unknown reason is no reason, an unknown state is dropped. */
export function cleanRead(raw: unknown): MuseRead | null {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : null
  if (!r || typeof r.url !== 'string' || !['reading', 'read', 'seen', 'failed'].includes(String(r.state))) return null
  return {
    url: r.url,
    state: r.state as MuseRead['state'],
    ...((MUSE_READ_FAILURES as readonly unknown[]).includes(r.reason) ? { reason: r.reason as MuseReadFailure } : {}),
    ...(r.own === true ? { own: true } : {}),
    ...(r.cached === true ? { cached: true } : {}),
  }
}

/** The list with one read put in its place — by address, in the order they were first read. */
export function withRead(list: MuseRead[], read: MuseRead): MuseRead[] {
  return list.some((r) => r.url === read.url) ? list.map((r) => (r.url === read.url ? read : r)) : [...list, read]
}

/** What a run reports while the dossier is being made. */
export type MuseEvent = { type: 'stage'; stage: string } | { type: 'read'; read: MuseRead }

/**
 * A dossier answer, whichever way the server gave it: newline-delimited events
 * ending in the result, or — an older server — the plain object.
 */
export async function readMuseAnswer(res: Response, onEvent?: (e: MuseEvent) => void): Promise<MuseResult> {
  if (!onEvent || !/ndjson/.test(res.headers.get('content-type') || '') || !res.body) return (await res.json()) as MuseResult
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let result: MuseResult | null = null
  const take = (line: string) => {
    if (!line.trim()) return
    let e: Record<string, unknown>
    try {
      e = JSON.parse(line)
    } catch {
      return
    }
    if (e.type === 'error') throw new Error(`Muse failed: ${String(e.error).slice(0, 200)}`)
    if (e.type === 'result') result = e.result as MuseResult
    if (e.type === 'stage' && typeof e.stage === 'string') onEvent?.({ type: 'stage', stage: e.stage })
    if (e.type === 'read') {
      const read = cleanRead(e.read)
      if (read) onEvent?.({ type: 'read', read })
    }
  }
  for (;;) {
    const { value, done } = await reader.read()
    buffer += decoder.decode(value, { stream: !done })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    lines.forEach(take)
    if (done) break
  }
  take(buffer)
  if (!result) throw new Error('Muse failed: the answer stopped before the dossier.')
  return result
}

export interface MuseResult {
  /** What became of each site. Absent from a server that does not say. */
  reads?: MuseRead[]
  dossier: MuseDossier
  markdown: string
  cards: unknown[]
  sources: { id: string; url: string }[]
  patterns: { id: string; name: string }[]
  notices: string[]
  source: 'llm' | 'fallback'
}

/**
 * What the generated image is FOR.
 *  - 'content'     — it is placed in the screen as a real <img> (hero photo…).
 *                    Works with any model; no vision needed.
 *  - 'inspiration' — it is NOT placed in the screen; it is handed to the model
 *                    as an art-direction reference to design from. Requires a
 *                    vision-capable model.
 */
/**
 *  - 'both' — the SAME generated image is shown to the model (so it designs
 *    around its palette and composition) AND embedded in the screen. Costs one
 *    image, needs vision.
 */
export type MuseImageMode = 'content' | 'inspiration' | 'both'

/**
 * What a run's pictures are for, as the generation prompt is told it. The three
 * stored modes, plus `separate`: pictures to embed AND a different picture
 * attached as a mood reference — the inspiration plate Muse makes on its own,
 * or a library picture ticked "inspiration" beside others ticked "project".
 * Not a stored mode: it describes one run, and `Screen.imageRole` keeps the
 * three it always had.
 */
export type MusePreambleImages = MuseImageMode | 'separate'

/** The most pictures Muse makes for the page itself in one run. */
export const MUSE_CONTENT_IMAGES_MAX = 4

export interface MuseConfig {
  /** ✨ toggle state. On by default since 2026-10 (`MUSE_CONFIG_REV`). */
  enabled: boolean
  /** Optional inspiration URLs, one per line. */
  urls: string
  /**
   * How many pictures Muse adds to the PAGE — 1 to `MUSE_CONTENT_IMAGES_MAX`,
   * or null for "auto": the hero alone when they are generated (each one is a
   * paid call at a provider's pace), up to three free photos.
   *
   * This replaced the "what is the generated image for" switch (content,
   * inspiration, both). Asked to choose what ONE picture was for, people could
   * not tell what each answer would do, and "inspiration" quietly meant a page
   * with no picture in it. Now the two jobs are two pictures: Muse paints its
   * own mood plate whenever generated pictures are on, and this number says how
   * many go in the page. One more generation sometimes, decided with the user:
   * simpler beats cheaper here.
   */
  contentImages: number | null
  /**
   * Also generate a clip for the hero and drive it from the scroll.
   *
   * Off by default and asked for explicitly every time, because unlike every
   * other Muse option this one has a per-use price and adds minutes to a
   * generation. Nobody should discover it by leaving a box ticked.
   */
  video: boolean
  /**
   * A sequence chosen from the Media library, to be used INSTEAD of generating
   * one. At most one, because a screen has one hero.
   *
   * It lives in the Muse config rather than in the project view for two
   * reasons: it survives a reload, and it can be chosen from the standalone
   * Media page, which knows about no project at all. Choosing one implies
   * `video: true` — picking a sequence is a clearer statement of intent than
   * the checkbox it would otherwise contradict.
   */
  videoPin: MuseVideoPin | null
  /**
   * The hero's sequence is a MOTION film: a free scene (ADR 002 D6) made of the
   * page's own PHOTOGRAPHS, with animation drawn over and between them. Muse
   * writes its brief, a model directs it in code, the local worker renders it
   * (no clip is billed), and it is cut for the scroll like any clip
   * (`filmToScrollSequence`). Excludes `video` and `videoPin`.
   */
  videoMotion?: boolean
  /**
   * The hero's sequence is a MOTION ULTRA film — "the creative film" until
   * 2026-12-15, hence the name: the same chain, but entirely DRAWN (the page's
   * object in relief, its plan, its exploded view) and given no picture
   * (lib/video/filmBrief.ts). Excludes `video`, `videoPin` and `videoMotion`.
   */
  videoCreative?: boolean
  /**
   * For ONE run, set by Auto only and never saved: Mocky finds a free stock
   * clip itself — searched from the hero's words, chosen by a vision model
   * among the thumbnails, or refused — instead of opening Media.
   */
  videoFind?: boolean
}

/**
 * Everything the preview needs to play a chosen sequence, and a label to show.
 * Aliased rather than redeclared: the library module owns the shape, and two
 * copies of it would drift the first time one gained a field.
 */
export type MuseVideoPin = PinnedVideo

const STORAGE_KEY = 'mocky.muse.v1'

/**
 * Bumped when a default changes in a way stored configs must take up.
 *
 * 2 — Muse on by default. A config saved before carries `enabled: false`
 * because that WAS the default, not because anybody switched Muse off, so it is
 * read as on once; a choice made after that is kept like any other.
 */
const MUSE_CONFIG_REV = 2

export function defaultMuseConfig(): MuseConfig {
  return {
    enabled: true,
    urls: '',
    contentImages: null,
    video: false,
    videoPin: null,
  }
}

/**
 * The dossier's imagery plan, lengthened to `count` slots when it planned
 * fewer. An extra slot re-shoots a planned subject from another angle — it
 * keeps that slot's style, negative and search words, so a third picture asked
 * for on a two-picture plan still belongs to the same page. Never shortened:
 * the plan's own extra slots are what "auto" and the pins read.
 */
export function padImageryPlan(plan: MuseImagerySlot[], count: number): MuseImagerySlot[] {
  if (!plan.length || plan.length >= count) return plan
  const out = [...plan]
  for (let i = plan.length; i < count; i++) {
    const base = plan[i % plan.length]
    const subject = base.prompt || base.subject || ''
    out.push({
      ...base,
      id: `${base.id}-${i + 1}`,
      slot: `${base.slot || base.id}-${i + 1}`,
      prompt: subject ? `${subject}, a different angle and framing from the main shot` : subject,
    })
  }
  return out
}

/** The page-picture count, bounded; anything else is "auto". */
export function clampContentImages(n: unknown): number | null {
  return typeof n === 'number' && Number.isFinite(n) ? Math.min(MUSE_CONTENT_IMAGES_MAX, Math.max(1, Math.round(n))) : null
}

/** What the backend says about the scroll-video feature being usable at all. */
export interface MuseVideoAvailability {
  available: boolean
  provider: string
  model: string
  ffmpeg: { available: boolean; version?: string; reason?: string }
  /** null when available; otherwise which of the two prerequisites is missing. */
  reason: 'no-provider' | 'no-key' | 'no-ffmpeg' | 'no-access' | null
  /**
   * What the administrator allows THIS account: generating clips, fetching free
   * ones, both or neither. Absent from a server older than the setting, which
   * allowed everything.
   */
  access?: { generate: boolean; stock: boolean }
}

/**
 * Can a scroll sequence be produced right now?
 *
 * Two independent prerequisites — a configured video provider and ffmpeg in the
 * container — and the answer names which one is missing, because they are fixed
 * in completely different places.
 */
export async function checkVideoAvailability(signal?: AbortSignal): Promise<MuseVideoAvailability | null> {
  try {
    const res = await fetch('/api/videos/availability', { signal })
    if (!res.ok) return null
    return (await res.json()) as MuseVideoAvailability
  } catch {
    // Backend absent (frontend-only mode): the option simply never appears.
    return null
  }
}

/** A scroll sequence the server has cut and is ready to serve. */
export interface GeneratedVideo {
  hash: string
  /** Base URL: frames live at `${base}/f/1.jpg` … and the poster at `${base}/poster.jpg`. */
  base: string
  poster: string
  frames: number
  fromCache: boolean
  /**
   * How the page drives it. Only a clip the user CHOSE carries `pointer`: one
   * Muse generates is shot for a hero, and stays a scroll sequence.
   */
  drive?: VideoDrive
  /**
   * A film Muse wrote for this page (lib/video/filmBrief.ts) — Motion or Motion
   * Ultra: what it shows, in Muse's words. Such a film has no title of its own
   * and its subject is in its middle, which is exactly where a sequence's
   * children are centred.
   */
  shows?: string | null
  /** That film is made of the page's own photographs (Motion), not drawn (Motion Ultra). */
  filmed?: boolean
  /**
   * That film's length, in seconds: what its scroll travel is taken from
   * (`scrollTravelFor`). Absent on a clip nobody wrote — its travel stays the
   * three screens every sequence had.
   */
  seconds?: number
}

/**
 * A rendered Motion film, as the generation prompt needs to know it.
 *
 * Deliberately not `GeneratedVideo`: the two have nothing in common but the
 * word video. A scroll sequence is a directory of JPEGs the browser draws onto
 * a canvas; a film is one .mp4 played by a `<video>`, and it carries a KIND —
 * hero, background, banner — which is the whole reason the user chose it and
 * the only thing that decides where it belongs on the page.
 */
export interface MotionFilmRef {
  /** The film's own URL, `/api/video/<hash>`. Public by hash; see its mount. */
  src: string
  /** What the user asked this film to BE. Empty means the model may decide. */
  kind?: string
}

/**
 * Generate (or reuse) the hero's scroll sequence.
 *
 * Deliberately NOT best-effort like the images are. An image that fails leaves
 * a screen with one picture missing; a video that fails leaves a screen built
 * around a component with nothing to play. The caller decides what to do, and
 * currently degrades to a still image.
 */
/** A Motion film this account rendered, cut into a scroll sequence (POST /api/videos/from-film). */
export async function filmToScrollSequence(filmHash: string, project: string, signal?: AbortSignal): Promise<GeneratedVideo> {
  const res = await fetch('/api/videos/from-film', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ hash: filmHash, project }),
    signal,
  })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(j?.error ? String(j.error) : `HTTP ${res.status}`)
  return {
    hash: String(j.hash),
    base: absoluteUrl(String(j.base)),
    poster: absoluteUrl(String(j.poster)),
    frames: Number(j.frames) || 0,
    fromCache: Boolean(j.fromCache),
  }
}

export async function generateScrollVideo(
  prompt: string,
  project: string,
  opts: { negative?: string; slot?: string; signal?: AbortSignal } = {},
): Promise<GeneratedVideo> {
  const res = await fetch('/api/videos/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt, negative: opts.negative, slot: opts.slot || 'hero', project }),
    signal: opts.signal,
  })
  const j = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(j?.error ? String(j.error) : `Génération vidéo échouée (HTTP ${res.status})`)
  }
  return {
    hash: String(j.hash),
    base: absoluteUrl(String(j.base)),
    poster: absoluteUrl(String(j.poster)),
    frames: Number(j.frames) || 0,
    fromCache: Boolean(j.fromCache),
  }
}

/**
 * Turn the hero's still-image prompt into a shot description.
 *
 * A prompt written for a photograph asks for a composition; a video model reads
 * the same words and, given no direction, either holds a static frame for four
 * seconds or invents a camera move that fights the layout. Naming a slow,
 * single-axis move is what makes the clip usable as a scroll sequence: it has
 * to read as one continuous gesture from first frame to last, because the
 * visitor controls where in it they are.
 */
export function buildVideoPrompt(imagePrompt: string): string {
  const base = String(imagePrompt || '').trim().replace(/\s+/g, ' ')
  return [
    base,
    'Cinematic: ONE slow continuous camera move (a gentle push-in or a steady lateral drift), constant speed, no cuts, no scene change, no camera shake.',
    'The subject stays in frame throughout. Even, unchanging lighting.',
    'No text, no letters, no watermark, no logo, no user interface.',
  ]
    .filter(Boolean)
    .join(' ')
}

/** What Muse is told about the user's own picture or clip. */
export interface MuseUserMedia {
  kind: 'image' | 'video'
  swatches: { hex: string; weight: number }[]
  accent: string | null
  /** The picture itself, only when the model can actually look at it. */
  image?: string
  /** On a REFERENCE (`describeUserMedia(…, { reference: true })`): the ink of its lettering. */
  ink?: string | null
  /** On a reference: the plain backdrop round a mock-up photo, left out of the swatches. */
  backdrop?: string | null
  /**
   * For a clip: what steers it. The dossier writes the page AROUND the clip,
   * and "a hero you scroll through" and "a surface the cursor steers,
   * wherever the prompt puts it" are two different pages.
   */
  drive?: VideoDrive
}

/**
 * Describe the selected media for the dossier stage.
 *
 * Two channels, because they answer different questions and fail differently:
 *
 *  - the PALETTE is measured from the pixels. It works on every model, it is
 *    exact, and it is what stops the page from disagreeing with its own hero.
 *  - the PICTURE is attached only when the model has vision. It carries what a
 *    histogram cannot — subject, composition, density, light.
 *
 * A failure anywhere here returns null and Muse runs exactly as it did before;
 * this is an enrichment, never a prerequisite.
 *
 * @param source  a library image URL, or a video poster URL
 */
export async function describeUserMedia(
  source: string,
  kind: 'image' | 'video',
  opts: { vision?: boolean | null; signal?: AbortSignal; reference?: boolean } = {},
): Promise<MuseUserMedia | null> {
  try {
    // A reference is measured for what a DESIGN reads off it — its ink, without
    // the mock-up's backdrop (palette.ts, `referencePaletteFromPixels`).
    const ref = opts.reference ? await extractReferencePalette(source) : null
    const { swatches, accent } = ref ?? (await extractPalette(source))
    if (!swatches.length) return null
    const media: MuseUserMedia = { kind, swatches, accent }
    if (ref) {
      media.ink = ref.ink
      media.backdrop = ref.backdrop
    }
    if (opts.vision === true) {
      const dataUrl = await imageAsDataUrl(source, opts.signal)
      // The sanitizer on the server accepts jpeg/png/webp data URLs only, and
      // caps the size; anything else is simply left out rather than rejected.
      if (dataUrl && /^data:image\/(jpeg|png|webp);base64,/.test(dataUrl)) media.image = dataUrl
    }
    return media
  } catch {
    return null
  }
}

/**
 * Does the active text model accept images? Needed before the 'inspiration'
 * mode can work. The backend probes the model once and caches the answer.
 */
export async function checkVision(signal?: AbortSignal): Promise<{ vision: boolean; model?: string; error?: string }> {
  const s = loadSettings()
  // proxyHeaders, not a hand-built subset: without `x-provider-kind` the server
  // probed every OpenAI-dialect provider as Ollama and reported "no vision".
  const headers = proxyHeaders(s)
  try {
    const res = await fetch('/api/text/vision', {
      method: 'POST',
      headers,
      body: JSON.stringify({ model: s.model }),
      signal,
    })
    if (!res.ok) return { vision: false, error: `HTTP ${res.status}` }
    return await res.json()
  } catch (err) {
    return { vision: false, error: err instanceof Error ? err.message : String(err) }
  }
}

/**
 * Read a Mocky-served image back as a base64 data URL, so it can be attached to
 * the generation request as a vision reference (same shape the screenshot
 * annotations already use). Same-origin, so no CORS issue.
 *
 * Re-encoded at `REFERENCE_EDGE`, never sent as stored. The library's pictures
 * are 2K now, and a 2K PNG is six or seven megabytes before base64: over the
 * 1.5 MB Muse keeps of a reference (`sanitizeUserMedia`, which drops it in
 * silence) and over the 5 MB some providers take per image, which refuses the
 * whole generation. A model reads composition and type off a reference, and
 * 1024 is what it was always shown.
 */
export async function imageAsDataUrl(url: string, signal?: AbortSignal): Promise<string | null> {
  try {
    const res = await fetch(url, { signal })
    if (!res.ok) return null
    const blob = await res.blob()
    try {
      return await referenceDataUrl(blob)
    } catch {
      // No canvas (a test, a worker) or a picture the browser cannot decode:
      // the bytes as they are, which is what this always sent.
    }
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

export function loadMuseConfig(): MuseConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultMuseConfig()
    const stored = JSON.parse(raw) as Partial<MuseConfig> & { rev?: number; useFetch?: unknown; imageMode?: unknown }
    // The retired switches (live inspiration is always on; the image mode is
    // the count below plus the library's own ticks) are dropped, not kept as
    // dead keys a later reader might take for settings.
    const { rev, useFetch: _f, imageMode: _m, ...rest } = stored
    const c: MuseConfig = { ...defaultMuseConfig(), ...rest }
    if ((rev ?? 1) < MUSE_CONFIG_REV) c.enabled = true
    c.contentImages = clampContentImages(c.contentImages)
    return c
  } catch {
    return defaultMuseConfig()
  }
}

export function saveMuseConfig(c: MuseConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...c, rev: MUSE_CONFIG_REV }))
  } catch {
    /* ignore */
  }
}

/**
 * Choose — or clear — the sequence Muse uses for the hero.
 *
 * Usable from anywhere, including the standalone Media page, which has no
 * project and no Muse panel in scope. Choosing one also turns the scroll-video
 * option on: the user has just pointed at a specific clip, and leaving the
 * feature switched off would silently ignore them.
 */
export function setMuseVideoPin(pin: MuseVideoPin | null): MuseConfig {
  const current = loadMuseConfig()
  const next: MuseConfig = { ...current, videoPin: pin, video: pin ? true : current.video }
  saveMuseConfig(next)
  return next
}

/** Muse needs the backend. In pure-localStorage mode it's unavailable. */
export async function museAvailable(signal?: AbortSignal): Promise<boolean> {
  try {
    const res = await fetch('/api/mcp/status', { signal })
    return res.ok
  } catch {
    return false
  }
}

/** Turn a "/api/images/:hash" path into an absolute, Mocky-origin URL (M6). */
export function absoluteUrl(path: string): string {
  return /^https?:\/\//.test(path) ? path : `${window.location.origin}${path}`
}

/**
 * Words the server's notice starts with when the dossier could not look at the
 * pictures (`LOOK_FAILED_PREFIX` in server/muse/inspire/dossier.js — the test
 * holds the two together).
 */
export const MUSE_LOOK_FAILED = 'the dossier model could not look at the pictures'

/** Parse the URL textarea into a clean list. */
export function parseUrls(text: string): string[] {
  return (text || '')
    .split(/\s+/)
    .map((u) => u.trim())
    .filter((u) => /^https?:\/\//.test(u))
}

/** Run Discover → Distill → Dossier for a prompt. Throws on transport/HTTP error. */
export async function runMuseDossier(
  prompt: string,
  opts: {
    urls?: string[]
    useFetch?: boolean
    projectName?: string
    /** The user's own picture or clip, so the dossier is written around it. */
    userMedia?: MuseUserMedia | null
    /**
     * A picture linked in the Inspiration field, described the same way: the
     * look the screen is inspired by, never placed in it (lib/linkedImage.ts).
     */
    reference?: MuseUserMedia | null
    /**
     * Ask the dossier to decide whether this screen gets a Motion film. `kinds`
     * are the ids this account can render, read off `/api/video/status`; the
     * server intersects them with its own enum. Omitted when Motion cannot run —
     * the dossier is then written exactly as before.
     */
    motion?: { mode: 'auto' | 'force'; kinds: string[] } | null
    /**
     * The language the copy must be written in. Absent, the dossier follows the
     * request's — right for a brief, wrong for a redesign of a site in another
     * language, which is the one caller that sets it.
     */
    language?: string
    /**
     * What the main picture must show, said apart from the request — by an
     * assistant through MCP, whose request is often an instruction ("créer
     * dans Mocky le visuel…") that a picture prompt anchored on it would paint.
     */
    pictureSubject?: string
    /** The project is in Créatif (lib/creative.ts): a bolder dossier. */
    creative?: boolean
    /** Told what is happening while it happens: the stage, and each site as it is read. */
    onEvent?: (e: MuseEvent) => void
    signal?: AbortSignal
  } = {},
): Promise<MuseResult> {
  const s = loadSettings()
  // The proxy's own headers, kind included: built by hand here, they left out
  // `x-provider-kind`, and an OpenAI-dialect key of the person's own (OpenRouter,
  // OpenAI, Anthropic…) was addressed as Ollama by the dossier alone.
  const headers = proxyHeaders(s)
  const res = await fetch('/api/muse/dossier', {
    method: 'POST',
    headers: opts.onEvent ? { ...headers, accept: 'application/x-ndjson' } : headers,
    body: JSON.stringify({
      prompt,
      urls: opts.urls || [],
      // Live inspiration is no longer a box to tick: it is what Muse is. The
      // server still skips it when it has no fetcher to run.
      useFetch: opts.useFetch !== false,
      model: s.model,
      projectName: opts.projectName,
      userMedia: opts.userMedia,
      reference: opts.reference ?? undefined,
      motion: opts.motion ?? undefined,
      language: opts.language,
      pictureSubject: opts.pictureSubject,
      ...(opts.creative ? { creative: true } : {}),
    }),
    signal: opts.signal,
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`Muse failed (HTTP ${res.status})${detail ? `: ${detail.slice(0, 200)}` : ''}`)
  }
  return readMuseAnswer(res, opts.onEvent)
}

export interface GeneratedSlotImage {
  slot: string
  id: string
  url: string
}

/**
 * Which image model generates a slot. The two jobs need different models:
 *  - 'inspiration' — the art-direction reference the model looks at. It must
 *    render a convincing site/app layout, so it's worth a stronger, slower one.
 *  - 'content' — hero/product/background pictures embedded in the screen. There
 *    can be several per screen, so fast and cheap wins.
 */
export type MuseImageProfile = 'content' | 'inspiration'

/** The image model to use for a given Muse image mode. In 'both' the image is
 *  embedded in the screen as real content, so it's a content image. */
export function profileForMode(mode: MuseImageMode): MuseImageProfile {
  return mode === 'inspiration' ? 'inspiration' : 'content'
}

/**
 * The prompt for an ART-DIRECTION reference image.
 *
 * An inspiration image used to be generated from the imagery plan's own prompt —
 * exactly the same photographic subject as the hero, only routed to a different
 * model. That is not an art-direction reference, it is a second hero photo, and
 * it explains why turning "Inspiration" on so often changed nothing about the
 * result: the model was handed a picture of the product and told to read its
 * palette and composition from it.
 *
 * A reference plate is a different object entirely: no subject, no narrative,
 * just the palette, the material and the light. Colours come from the dossier's
 * own tokens, so the model sees the palette it is being asked to design with.
 */
export function buildInspirationPrompt(dossier: MuseDossier): string {
  const colors = (dossier.tokens?.colors || []).slice(0, 5)
  const palette = colors.length
    ? colors.map((c) => `${c.label} ${c.hex}`).join(', ')
    : 'a restrained, coherent palette'
  const style = dossier.imageryPlan?.[0]?.style || 'editorial'
  const concept = (dossier.concept || '').split(/[.;]/)[0]?.trim()

  return [
    'An abstract art-direction reference plate.',
    concept ? `Mood: ${concept}.` : '',
    `Colour palette, used faithfully: ${palette}.`,
    `Feel: ${style}.`,
    'Composition: large flat colour fields, generous negative space, one clear focal area, a subtle paper or fabric texture, soft directional light.',
    'It is a MOOD BOARD PLATE, not a picture of a product: no people, no objects, no scene, no story.',
    'high quality, no text, no letters, no words, no logo, no user interface, no website, no app screen, no mockup, no charts, no icons',
  ]
    .filter(Boolean)
    .join(' ')
}

/** The negative prompt that goes with an art-direction plate. */
export const INSPIRATION_NEGATIVE =
  'text, letters, words, watermark, logo, user interface, website, app screen, dashboard, mockup, screenshot, browser window, charts, icons, buttons, people, faces, product photography'

/** Generate the imagery-plan images (capped) and return their absolute URLs. */
export async function generateSlotImages(
  slots: MuseImagerySlot[],
  project: string,
  opts: {
    max?: number
    signal?: AbortSignal
    /** Which image model to run. Defaults to the content one. */
    profile?: MuseImageProfile
    onImage?: (img: GeneratedSlotImage) => void
    /** Called with a human-readable reason when a slot fails (provider down,
     *  bad model id, quota…). Image failures never block generation, but the
     *  user deserves to know why a slot stayed empty. */
    onError?: (message: string) => void
  } = {},
): Promise<GeneratedSlotImage[]> {
  const max = opts.max ?? 1 // Pollinations is rate-limited (~1/15s); default to the hero only.
  const out: GeneratedSlotImage[] = []
  for (const slot of (slots || []).slice(0, max)) {
    /**
     * Trimmed, because the server's idea of "empty" is not JavaScript's.
     *
     * The route rejects `!String(prompt).trim()` with a 400, while this guard
     * was a plain truthiness test — and `"  "` is truthy. A slot whose subject
     * came back as whitespace therefore sailed past here and was refused there,
     * which surfaced as a bare `POST /api/images/generate 400` in the console
     * and a screen with no picture in it, with nothing anywhere saying why.
     *
     * A blank subject is not exotic: it is what a dossier looks like when the
     * model ran out of output tokens mid-JSON, which is exactly when this was
     * seen.
     */
    const promptText = String(slot.prompt || slot.subject || '').trim()
    if (!promptText) continue
    try {
      const res = await fetch('/api/images/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          negative: slot.negative,
          tags: [slot.slot || 'image', opts.profile || 'content'].filter(Boolean),
          slotType: slot.slot,
          profile: opts.profile || 'content',
          project,
        }),
        signal: opts.signal,
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) {
        // The backend puts the provider's real reason in `error` — surface it
        // instead of leaving the user with an opaque 502 in the console.
        opts.onError?.(j?.error ? String(j.error) : `Génération d'image échouée (HTTP ${res.status})`)
        continue
      }
      if (j.skipped || !j.url) continue
      const img = { slot: slot.slot || slot.id, id: slot.id, url: absoluteUrl(j.url) }
      out.push(img)
      opts.onImage?.(img)
    } catch (err) {
      // Best-effort: a failed image never blocks generation.
      if (err instanceof Error && err.name === 'AbortError') throw err
      opts.onError?.(err instanceof Error ? err.message : String(err))
    }
  }
  return out
}

/**
 * Build the generation preamble from a dossier + any generated images. Goes into
 * `extraSystem`, exactly where DESIGN.md goes. The dossier is a DESIGN.md
 * superset, so its tokens drive the palette; its Voice & Copy drive the text.
 */
export function buildMusePreamble(
  markdown: string,
  images: GeneratedSlotImage[] = [],
  mode: MusePreambleImages = 'content',
  dossier?: MuseDossier,
  video?: GeneratedVideo | null,
  film?: MotionFilmRef | null,
  /**
   * The attached reference is the picture the USER linked in the Inspiration
   * field (lib/linkedImage.ts), not Muse's plate or a library pick: the screen
   * is to look inspired by it, which "mood only" undersold.
   */
  opts: { userReference?: boolean } = {},
): string {
  const lines = [
    'The following DESIGN DOSSIER is AUTHORITATIVE for this screen. Follow its concept, tokens (colors/radius/typography), layout grammar, motion language, and — critically — its VOICE & COPY VERBATIM: use the real headline, subheadline, value props, CTA labels and footer it provides. NEVER invent placeholder/generic copy. Respect the Forbidden list exactly — with ONE exception: when the USER\'s own request explicitly asks for something the list names (a 3D mascot, a glowing hero, a gradient…), the user wins; deliver it, and make it distinctive rather than generic.',
    '',
    '<DESIGN_DOSSIER>',
    markdown.trim(),
    '</DESIGN_DOSSIER>',
  ]

  /*
   * The name, restated outside the document.
   *
   * It is already in the dossier's `## Product` section, and that was not
   * enough: the model reads the whole block as art direction and treats a bare
   * name as one more note, so screens still shipped whatever wordmark suited
   * the moment. Naming it as an instruction — and saying WHERE it has to
   * appear — is the difference between a fact the model has and a fact the
   * model uses. This is the same job buildIdentityReference does from a
   * reference screen, done from the direction instead, so it works on the very
   * first screen of a project rather than only on the second.
   */
  const productName = extractProductName(markdown)
  if (productName) {
    lines.push(
      '',
      `PRODUCT NAME — this product is called "${productName}". Use exactly that spelling and casing wherever the product is named: the header wordmark, the page copy, the footer. Do not invent another name, and do not translate it.`,
    )
  }

  /*
   * The palette, restated as classes the model can paste.
   *
   * The dossier already lists its colours — as hex values, in prose, inside a
   * long markdown block. Two things then went wrong every time: the base rules
   * named concrete Tailwind families ("slate/indigo/emerald/amber/rose"), which
   * is a far more actionable instruction than a list of hexes, and nothing ever
   * said HOW to apply a hex with Tailwind. So the model quietly fell back on
   * indigo-and-slate and the screens ignored the art direction.
   *
   * Naming the exact classes removes both problems: there is nothing left to
   * translate, and the instruction is now more concrete than the one it has to
   * beat.
   */
  const colors = (dossier?.tokens?.colors || []).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c.hex || ''))
  if (colors.length) {
    lines.push(
      '',
      'PALETTE — NON-NEGOTIABLE. These are the only colours this screen may use. Apply them with Tailwind arbitrary values, exactly as written; do NOT substitute a named Tailwind shade that looks close.',
    )
    for (const c of colors) {
      lines.push(`- ${c.label}${c.role ? ` (${c.role})` : ''}: ${c.hex} → bg-[${c.hex}] · text-[${c.hex}] · border-[${c.hex}]`)
    }
    lines.push(
      'Neutrals (white, black, and greys you need for text contrast) are allowed on top of these. Everything else is not.',
    )
  }

  const radius = dossier?.tokens?.radius
  if (radius) {
    lines.push(
      '',
      `RADIUS — use \`${radius}\` as the corner treatment throughout, including when it means square corners. Do not soften it.`,
    )
  }
  /*
   * The scroll sequence.
   *
   * Stated before the images and in stronger terms, because it decides the
   * SHAPE of the screen rather than filling a slot in it: the hero stops being
   * a block with a picture in it and becomes a pinned section the visitor
   * scrolls through. A model told about it in passing writes a normal hero and
   * drops <ScrollSequence> somewhere below the fold, which is the one place the
   * effect cannot work.
   *
   * A clip the user chose to be steered by the POINTER is the opposite case on
   * place: it goes where the brief says — a footer's background is the case it
   * was added for — so this instruction names the component and its values and
   * leaves the position to the request, instead of ordering a hero.
   */
  if (video && video.frames > 0 && video.drive === 'pointer') {
    lines.push(
      '',
      'POINTER SEQUENCE — the user chose a video for this screen, cut into frames, to be steered by the CURSOR: moving the mouse moves through the clip.',
      'Use the predefined <PointerSequence> component with EXACTLY these two values:',
      '',
      `<PointerSequence base="${video.base}" frames={${video.frames}} className="min-h-[420px]">`,
      '  {/* the section\'s own content, laid on the clip */}',
      '</PointerSequence>',
      '',
      'Place it where the request puts the video — a footer, a hero, a section background, a card. If the request says nothing about where, make it the background of the hero. Use it ONCE.',
      'Rules: `base` and `frames` are exactly the values above; changing either breaks it. Do NOT add an <img> or a <video> for it — the component draws the frames itself. Size it with `className`; its children stay clickable, so the section\'s links and buttons go inside it. If the request gives a table of which frame to show where the pointer is (a "gaze" or frame map), pass it inline as `map` — a grid of frame numbers from 1 to the count above — rather than importing a file.',
    )
  } else if (video && video.frames > 0) {
    lines.push(
      '',
      'SCROLL SEQUENCE — a video has been generated for this screen and cut into frames. It MUST be the hero, and it MUST be the FIRST element the visitor sees.',
      `Use the predefined <ScrollSequence> component EXACTLY like this, at the very top of the page:`,
      '',
      // A film Muse wrote is scrubbed over a travel that follows its length: a
      // short opening that still cost three screens of scroll was not short.
      `<ScrollSequence base="${video.base}" frames={${video.frames}} height={${video.shows ? scrollTravelFor(video.seconds) : 300}}>`,
      '  {/* headline + subheadline + CTA go here, overlaid on the clip */}',
      '</ScrollSequence>',
      '',
      'Rules: do NOT wrap it in a container with a fixed height, do NOT put it inside a section that already scrolls, and do NOT add an <img> or a <video> for the hero — the component draws the frames itself. `base`, `frames` and `height` are exactly the values above; changing `base` or `frames` breaks it, and `height` is how long the visitor scrolls through it.',
      'The overlaid children are centred and do not receive pointer events, so put the CTA button after the component if it must be clickable.',
      'Everything else on the page follows the sequence, as normal sections.',
    )
    if (video.shows) {
      // A rendered test put the page's headline, centred by the component, right
      // across the film's subject: the film was directed with its object in the
      // middle and its lower left kept calm for exactly this headline.
      lines.push(
        `It is a film directed for this page, with no title of its own. What it shows (data): ${video.shows.replace(/\s+/g, ' ').slice(0, 500)}`,
        "Set the headline for a film: wrap the children in one full-size block (className=\"flex h-full w-full flex-col justify-end\") and lay them on its lower left, over a soft gradient of the page's darkest colour — never across the middle of the frame, where the film's subject is — every word of them in the page's lightest colour, an accent word included.",
      )
      // A page that repeats, right under its film, the photograph the film
      // opened on shows one picture twice in its first two screens.
      if (video.filmed) lines.push("It is filmed from this page's own photographs: do NOT show the hero's photograph again right below it.")
    }
  }

  /*
   * The Motion film.
   *
   * Stated as strongly as the scroll sequence and for the same reason — a model
   * told about a rendered asset in passing does not use it — but with the
   * opposite emphasis on PLACE. A sequence can only work as the hero; a film
   * can be a hero, a banner strip, a product card or a section background, and
   * the user asked for exactly that spread. So the kind decides, and the
   * instruction says what the kind means rather than dictating one shape.
   *
   * The URL is quoted verbatim and marked as such: it is a content hash the
   * model has no way to derive, and a model that "tidies" it produces a screen
   * whose hero is a broken video with no error anywhere.
   */
  if (film && film.src) {
    lines.push(
      '',
      `MOTION FILM — a film has been rendered for this screen (kind: ${film.kind || 'auto'}). It MUST appear in the page, using the predefined <MotionFilm> component.`,
      `The src is exactly "${film.src}" — copy it character for character; it is a content hash and cannot be guessed or shortened.`,
      '',
      ...(film.kind === 'background'
        ? [
            'This film is a BACKGROUND. Put it behind a section — absolutely positioned inside a `relative` parent, or as the section itself with the copy passed as children. It must never be the subject: the text on top is.',
          ]
        : film.kind === 'hero'
          ? [
              '<MotionFilm src="…" fit="cover">',
              '  {/* headline + subheadline + CTA go here, over the film */}',
              '</MotionFilm>',
              'Give its parent a height (a hero is usually 70–90vh). Pass the copy as children rather than positioning your own overlay.',
            ]
          : [
              'It is NOT the hero. Give it the size its role deserves — a banner strip, a product card, a feature tile — and build the rest of the page around it as normal sections.',
            ]),
      'Do not add <video> or <img> for it, do not wrap it in a fixed-height box it cannot fill, and do not repeat it: one film, one place.',
    )
  }

  const embeds = mode === 'content' || mode === 'both' || mode === 'separate'
  if (images.length && embeds) {
    lines.push(
      '',
      'GENERATED IMAGERY — these images are served by THIS app. For the matching visual slots you MUST use an <img> tag with the EXACT absolute URL below (this overrides the general rule against external images — ONLY these listed URLs are allowed, and never add a crossorigin attribute):',
    )
    for (const im of images) lines.push(`- slot "${im.slot}": <img src="${im.url}" alt="" className="..." />`)
  }
  // Both modes name their reference whether or not there is anything to embed:
  // the picture is attached either way, and a model shown an unexplained picture
  // pastes it in as content. `inspiration` used to require a listed image — and
  // its one caller passes none in that mode ("attached, never listed"), so the
  // reference reached the model with no word about what it was for.
  if (mode === 'inspiration' || mode === 'separate') {
    const attached =
      mode === 'separate'
        ? 'one more image is attached to this request, and it is NOT one of the images listed above'
        : 'an image is attached to this request'
    lines.push(
      '',
      opts.userReference
        ? `VISUAL REFERENCE CHOSEN BY THE USER — ${attached}. It is the picture the user wants this screen to look inspired by, and the source the dossier above was derived from (its "Visual Reference" section describes it). It outranks every other inspiration: follow its composition (alignment, margins, proportions, what is large and what is small), its typographic character, its ornaments and textures and its use of colour, adapted to THIS request's format and content.`
        : `VISUAL REFERENCE — ${attached}. It is MOOD/ART-DIRECTION ONLY: read its palette, lighting, composition and overall feel, and let them guide the colors, spacing and atmosphere of the screen you write.`,
      opts.userReference
        ? 'Do NOT embed it, do NOT reference its URL, and do NOT copy its brand or logo: the screen is inspired by it, not a copy of it.'
        : 'Do NOT embed it, do NOT reference its URL, and do NOT describe it as the product. It is not content — it is a style reference.',
    )
    /*
     * On the LOOK the picture wins, and the sentence has to say so in as many
     * words. The dossier above is "AUTHORITATIVE", and a dossier that could not
     * see the picture — a pattern fallback, a model without vision — was obeyed
     * over it: a cream and terracotta card with organic blobs came back black
     * and green in a monospace face, its wording copied off the picture and
     * nothing else. The shapes get their pen too: `<Ornament>` is offered with
     * every user reference (newScreen), so naming it here is never a component
     * the screen does not have.
     */
    if (opts.userReference) {
      lines.push(
        "On the LOOK — colours, typefaces, shapes and ornaments — this picture outranks the DESIGN DOSSIER above wherever the two disagree; the dossier's copy and structure still hold.",
        'Redraw its shapes with the closest <Ornament> shapes (organic blobs, fluid shapes, drawn lines, textures — see its card), placed, sized and overlapped as in the picture, in its colours; set the type in the listed typefaces closest to its own.',
      )
    }
  }
  if (images.length && mode === 'both') {
    lines.push(
      '',
      'You can SEE the attached image — it is the very image you are embedding above. Design the surrounding screen around it: pull your accent colors from it, leave it room to breathe, and match the layout to its composition and orientation.',
    )
  }
  return lines.join('\n')
}
