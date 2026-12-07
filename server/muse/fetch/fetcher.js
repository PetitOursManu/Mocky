// InspirationFetcher — turns a list of URLs into pages to distill, honoring the
// M7 limits: dedupe, cap at 6/run, robots.txt, honest User-Agent, 7-day
// text-only cache. A page is read by Mocky's own Chromium (site-reader.js) when
// there is one, and by the `inspiration-fetch` MCP role (fetcher-mcp by
// default) otherwise. Every failure degrades per-URL (M3): a bad or disallowed
// URL is skipped, the rest proceed.
//
// And every URL ANSWERS for itself. A run used to say one thing about its
// sources — a notice, the last of which was drawn at the bottom of a panel — so
// "did Muse read the site I gave it?" had no answer, and for months it had not
// read any. `onRead` is told what becomes of each address as it happens:
// `reading`, then `read` (its text), `seen` (its screenshot only) or `failed`
// with a reason from READ_FAILURES.
import { assertSafeTargetResolved } from '../../provider-proxy.js'
import { robotsAllows } from './robots.js'
import { factsText, unusableText } from './site-reader.js'
import { cardKey } from './cache.js'

export const USER_AGENT = 'Mocky-Muse/0.1 (+https://github.com/PetitOursManu/Mocky)'
export const MAX_URLS_PER_RUN = 6
const FETCH_TIMEOUT_MS = 15000
/** Tool names fetcher-mcp (and friends) commonly expose, in preference order. */
const FETCH_TOOL_CANDIDATES = ['fetch_url', 'fetch', 'read_url', 'fetch_urls', 'read_urls']

/** Flatten an MCP tool result's content array into plain text. */
export function extractText(result) {
  if (!result) return ''
  const content = Array.isArray(result.content) ? result.content : []
  const parts = []
  for (const item of content) {
    if (item && item.type === 'text' && typeof item.text === 'string') parts.push(item.text)
    else if (typeof item === 'string') parts.push(item)
  }
  // Some servers return a top-level string or { text }.
  if (!parts.length && typeof result.text === 'string') parts.push(result.text)
  return parts.join('\n\n').trim()
}

function normalizeUrl(raw) {
  try {
    const u = new URL(String(raw).trim())
    u.hash = ''
    return u.toString()
  } catch {
    return null
  }
}

/**
 * An address whose path names a picture file. The fetcher reads PAGES through a
 * headless browser and keeps their text; a picture has none, so it came back
 * "empty content" and the dossier went on as if no link had been given. The
 * generation reads such a link as the dossier's visual reference before Muse
 * runs (POST /api/muse/linked-image); this is for whatever still reaches here —
 * an address the browser could not read, another caller — so the notice names
 * the reason instead of an empty page.
 */
export function looksLikePictureUrl(url) {
  try {
    return /\.(jpe?g|png|webp|gif|avif|bmp|svg)$/i.test(new URL(url).pathname)
  } catch {
    return false
  }
}

/** Why a page was not read. A closed list: the interface has a sentence for each. */
export const READ_FAILURES = ['refused', 'robots', 'blocked', 'empty', 'unreachable', 'picture', 'no-reader', 'no-vision', 'not-understood', 'model-cut', 'model-slow', 'model-refused']

/** The user agent a page sees from the browser: a browser's shape, and our name in it. */
export const BROWSER_USER_AGENT = `Mozilla/5.0 (compatible; ${USER_AGENT.replace(' (', '; ').replace(/\)$/, '')})`

/**
 * What an MCP fetcher handed back, as a page or as a reason. A tool that FAILED
 * answers with text too (`isError`, or fetcher-mcp's `<error>…`), and that text
 * used to be distilled into an "inspiration" and cached for a week.
 */
export function readMcpResult(result) {
  if (!result) return { reason: 'no-reader', text: '' }
  const text = extractText(result)
  if (result.isError || /<error>[\s\S]*<\/error>/i.test(text.slice(0, 2000))) return { reason: 'unreachable', text: '' }
  const why = text.trim() ? unusableText(text) : 'empty'
  // A short page is still a page when nothing better can be had.
  return why === 'blocked' || !text ? { reason: why, text: '' } : { reason: null, text }
}

export class InspirationFetcher {
  /**
   * @param {import('../mcp/router.js').McpToolRouter} router
   * @param {import('./cache.js').MuseCache} cache
   * @param {object} [opts]
   * @param {string} [opts.userAgent]
   * @param {number} [opts.maxUrls]
   * @param {(url:string,ua:string,o?:object)=>Promise<boolean>} [opts.robots]
   * @param {{visit:Function}|null} [opts.reader]  Mocky's own browser; may be set later (`fetcher.reader = …`).
   */
  constructor(router, cache, opts = {}) {
    this.router = router
    this.cache = cache
    this.userAgent = opts.userAgent || USER_AGENT
    this.maxUrls = opts.maxUrls ?? MAX_URLS_PER_RUN
    this.robots = opts.robots || robotsAllows
    this.timeoutMs = opts.timeoutMs ?? FETCH_TIMEOUT_MS
    this.reader = opts.reader || null
  }

  /**
   * Read ONE address, cache aside. Never throws.
   * @returns {Promise<{reason:string|null, text:string, image:string|null, via:'browser'|'mcp'|null, title?:string}>}
   *   `reason: null` is a page with text; a reason WITH an image is a page whose
   *   words said nothing and whose screenshot may.
   */
  async readOne(url, { onNotice = () => {}, signal } = {}) {
    const no = (reason) => ({ reason, text: '', image: null, via: null })
    if (looksLikePictureUrl(url)) return no('picture')
    try {
      // SSRF guard — never let a pasted URL reach an internal address.
      //
      // The RESOLVED guard, not the synchronous one. The literal-only half
      // sees `http://127.0.0.1.nip.io/` as an ordinary hostname, and every
      // wildcard-DNS service on the internet hands out that trick for free —
      // enough to read a NAS, a router admin page, or a cloud metadata
      // endpoint through the dossier this route returns to the caller.
      await assertSafeTargetResolved(url)
    } catch (err) {
      onNotice(`Muse: fetch failed for ${url}: ${err instanceof Error ? err.message : String(err)}`)
      return no('refused')
    }
    // Asked before ANY reader, the screenshot included: a picture of a page its
    // owner asked robots not to read is still reading it (M7).
    if (!(await this.robots(url, this.userAgent, { timeoutMs: this.timeoutMs }))) return no('robots')

    if (this.reader) {
      try {
        const page = await this.reader.visit(url, { shot: true, signal })
        const image = page.jpeg?.length ? `data:image/jpeg;base64,${page.jpeg.toString('base64')}` : null
        const facts = factsText(page.facts)
        const text = page.reason ? '' : facts ? `--- MEASURED ON THE PAGE ---\n${facts}\n\n--- TEXT OF THE PAGE ---\n${page.text}` : page.text
        return { reason: page.reason, text, image, via: 'browser', title: page.title }
      } catch {
        // No browser to read with: the MCP fetcher may still be there.
      }
    }
    const result = await this.router.call(
      'inspiration-fetch',
      FETCH_TOOL_CANDIDATES,
      (toolName) => (toolName === 'fetch_urls' || toolName === 'read_urls' ? { urls: [url] } : { url }),
      { onNotice },
    )
    const { reason, text } = readMcpResult(result)
    return { reason, text, image: null, via: result ? 'mcp' : null }
  }

  /**
   * Fetch a set of URLs.
   * @param {string[]} urls
   * @param {{onNotice?:(msg:string)=>void, onRead?:(read:object)=>void, signal?:AbortSignal}} [opts]
   * @returns {Promise<Array<{url:string, markdown:string, fromCache:boolean, image?:string}>>}
   *   `image` is the page's screenshot, for THIS run's memory only (M2).
   */
  async fetch(urls, opts = {}) {
    const notice = opts.onNotice || (() => {})
    const tell = opts.onRead || (() => {})
    const seen = new Set()
    const targets = []
    for (const raw of urls || []) {
      const url = normalizeUrl(raw)
      if (!url || seen.has(url)) continue
      seen.add(url)
      targets.push(url)
      if (targets.length >= this.maxUrls) break
    }

    const out = []
    for (const url of targets) {
      if (opts.signal?.aborted) break
      try {
        // A page known by its LOOK alone left no text behind, only the card
        // written from its screenshot (distill.js): that is a visit saved too.
        const cached = this.cache.get(url) ?? (this.cache.get(cardKey(url)) != null ? '' : null)
        if (cached != null) {
          tell({ url, state: cached ? 'read' : 'seen', cached: true })
          out.push({ url, markdown: cached, fromCache: true })
          continue
        }
        tell({ url, state: 'reading' })
        const page = await this.readOne(url, { onNotice: notice, signal: opts.signal })
        if (page.reason && !page.image) {
          tell({ url, state: 'failed', reason: page.reason })
          notice(NOTICES[page.reason]?.(url) ?? `Muse: no inspiration fetched for ${url}`)
          continue
        }
        // Text only, ever: the picture is not kept (M2).
        if (page.text) this.cache.set(url, page.text)
        tell({ url, state: page.text ? 'read' : 'seen' })
        out.push({ url, markdown: page.text, fromCache: false, ...(page.image ? { image: page.image } : {}) })
      } catch (err) {
        tell({ url, state: 'failed', reason: 'unreachable' })
        notice(`Muse: fetch failed for ${url}: ${err instanceof Error ? err.message : String(err)}`)
      }
    }
    return out
  }

  /**
   * Can Mocky read this site? The administrator's question, asked of one
   * address, past the cache, with no model call.
   */
  async probe(url, { signal } = {}) {
    const target = normalizeUrl(url)
    if (!target) return { url, state: 'failed', reason: 'refused', chars: 0, screenshot: false, via: null, ms: 0 }
    const t = Date.now()
    const page = await this.readOne(target, { signal }).catch(() => ({ reason: 'unreachable', text: '', image: null, via: null }))
    return {
      url: target,
      state: !page.reason ? 'read' : page.image ? 'seen' : 'failed',
      ...(page.reason ? { reason: page.reason } : {}),
      chars: page.text.length,
      screenshot: Boolean(page.image),
      via: page.via,
      ms: Date.now() - t,
    }
  }
}

/** The same reasons, in the English of the server's notices. */
const NOTICES = {
  picture: (url) => `Muse: ${url} is a picture, not a page — it could not be read as a visual reference, and the page reader skips it`,
  robots: (url) => `Muse: robots.txt disallows ${url} — skipped`,
  blocked: (url) => `Muse: ${url} refuses automated visits`,
  empty: (url) => `Muse: empty content for ${url}`,
  unreachable: (url) => `Muse: ${url} could not be reached`,
}
