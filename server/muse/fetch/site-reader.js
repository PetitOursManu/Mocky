// The site reader: one visit to one page, in Mocky's OWN Chromium, that comes
// back with what the page says, what it measures and what it looks like.
//
// Why not the `fetcher-mcp` server Muse was built on. It asks for whatever
// Playwright is newest the day it is installed, the Docker image installs the
// Chromium of Playwright 1.49.1, and the two stopped matching: every page ended
// in "Executable doesn't exist", Muse wrote its dossier from the request alone,
// and the only trace was one line at the bottom of a panel. Mocky already runs
// a Chromium it knows how to find (server/mcp/runner.js), so it reads the pages
// with that one; the MCP role stays as the fallback (fetcher.js).
//
// And it reads better. Muse wants a page's ART DIRECTION, and a page's text
// says almost nothing about that: the distiller was inferring hex codes from
// prose. Here the colours and the typefaces are read off computed styles, and
// the picture is there for a model that can see.
//
// M2 holds: the picture lives in the memory of one run, goes to the distiller's
// model and nowhere else — no disk, no cache, no browser. M7 holds: robots.txt
// is asked before this module is called, and the user agent says who we are.
import { startGuardProxy } from './guard-proxy.js'

export const SITE_VIEWPORT = { width: 1280, height: 900 }
/** How much of the page a screenshot shows: a hero and the section under it. */
const SHOT_HEIGHT = 1800
const GOTO_TIMEOUT_MS = 15_000
const DOM_MS = 10_000
/** After the DOM: how long a page may keep loading before it is read as it is. */
const SETTLE_MS = 4_000
const MAX_TEXT = 12_000
/** Under this many characters, a page's text told us nothing. */
export const THIN_TEXT = 280

/**
 * Pages that are not the page: a bot check, a refusal, a "turn JavaScript on".
 * Read on a SHORT text only — an article about CAPTCHAs is an article.
 */
const WALL =
  /just a moment|checking your browser|verify(ing)? (that )?you are (a )?human|are you a robot|attention required|access denied|request blocked|unusual traffic|enable javascript|activ(er|ez) javascript|please turn javascript on|captcha|cf-chl|ddos protection|403 forbidden|vérifi(er|ez|ons) que vous êtes (un )?humain/i

/** What a read text is worth: null when it can be used, else why not. */
export function unusableText(text) {
  const s = String(text || '').trim()
  if (!s) return 'empty'
  if (s.length < 1500 && WALL.test(s)) return 'blocked'
  if (s.length < THIN_TEXT) return 'empty'
  return null
}

/** The measured half, as lines the distiller reads beside the text. */
export function factsText(f) {
  if (!f) return ''
  const list = (a) => (Array.isArray(a) ? a.filter(Boolean).join(', ') : '')
  return [
    list(f.backgrounds) && `Background colours, by area: ${list(f.backgrounds)}`,
    list(f.inks) && `Text colours, by amount of text: ${list(f.inks)}`,
    list(f.buttons) && `Button colours: ${list(f.buttons)}`,
    list(f.fonts) && `Typefaces, by amount of text: ${list(f.fonts)}`,
    f.heading && `Main heading: ${f.heading}`,
    f.radius && `Corner radius of buttons: ${f.radius}`,
  ]
    .filter(Boolean)
    .join('\n')
}

/**
 * Runs IN THE PAGE. Self-contained, and it only counts: what is on the first
 * three screens, by the area it covers or the text it sets.
 */
/* c8 ignore start */
function measurePage() {
  const add = (m, k, n) => k && m.set(k, (m.get(k) || 0) + n)
  const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map((e) => e[0])
  const hex = (c) => {
    const m = /^rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)(?:[,/ ]+([\d.]+))?\)$/.exec(c || '')
    if (!m || (m[4] !== undefined && Number(m[4]) < 0.6)) return null
    return '#' + [m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, '0')).join('')
  }
  const family = (f) => String(f || '').split(',')[0].replace(/["']/g, '').trim().slice(0, 40)
  const bg = new Map()
  const ink = new Map()
  const fonts = new Map()
  const buttons = new Map()
  let radius = ''
  let seen = 0
  const limit = innerHeight * 3
  for (const el of document.body.querySelectorAll('*')) {
    if (++seen > 3000) break
    const r = el.getBoundingClientRect()
    if (r.width < 4 || r.height < 4 || r.top > limit || r.bottom < 0) continue
    const s = getComputedStyle(el)
    if (s.visibility === 'hidden' || Number(s.opacity) === 0) continue
    add(bg, hex(s.backgroundColor), Math.min(r.width, innerWidth) * Math.min(r.height, limit))
    let chars = 0
    for (const n of el.childNodes) if (n.nodeType === 3) chars += n.nodeValue.trim().length
    if (chars) {
      add(ink, hex(s.color), chars)
      add(fonts, family(s.fontFamily), chars)
    }
    if (el.matches('button, a[class*="btn"], a[class*="button"], [role="button"]')) {
      const b = hex(s.backgroundColor)
      add(buttons, b, 1)
      if (b && !radius) radius = s.borderRadius
    }
  }
  const inkOf = (sel) => {
    const el = document.body.querySelector(sel)
    return el ? getComputedStyle(el).color : ''
  }
  const root = hex(getComputedStyle(document.body).backgroundColor) || hex(getComputedStyle(document.documentElement).backgroundColor)
  add(bg, root, innerWidth * limit)
  const h = document.querySelector('h1') || document.querySelector('h2')
  const hs = h && getComputedStyle(h)
  const meta = document.querySelector('meta[name="description"]')
  return {
    title: document.title || '',
    description: (meta && meta.getAttribute('content')) || '',
    text: document.body.innerText || '',
    // A site that keeps its stylesheets from robots hands over blue links on
    // white: its words are still its words, its "look" would be a lie.
    styled: !(inkOf('a[href]') === 'rgb(0, 0, 238)' && /^"?times/i.test(getComputedStyle(document.body).fontFamily)),
    facts: {
      backgrounds: top(bg, 5),
      inks: top(ink, 4),
      buttons: top(buttons, 3),
      fonts: top(fonts, 4),
      heading: hs ? `${family(hs.fontFamily)}, ${hs.fontSize}, weight ${hs.fontWeight}` : '',
      radius,
    },
  }
}
/* c8 ignore stop */

/**
 * @param {object} d
 * @param {() => Promise<any>} d.browser   the running Chromium (the runner's)
 * @param {() => void} [d.done]            called after each visit (the runner's idle timer)
 * @param {string} d.userAgent
 * @param {() => Promise<{url:string}>} [d.proxy]   injectable for tests
 */
export function createSiteReader(d) {
  let proxy = null
  const proxyUrl = async () => {
    proxy ||= (d.proxy || startGuardProxy)().catch((err) => {
      proxy = null
      throw err
    })
    return (await proxy).url
  }

  return {
    /**
     * Visit one address. Throws only when there is no browser to visit with
     * (`code: 'no-browser'`); a page that refuses, times out or says nothing is
     * an ANSWER — `{ reason }` — because Muse reports it.
     *
     * @param {string} url
     * @param {{ shot?: boolean, signal?: AbortSignal }} [opts]
     * @returns {Promise<{reason:null|'blocked'|'empty'|'unreachable', status:number|null, title:string, text:string, facts:object|null, jpeg:Buffer|null}>}
     */
    async visit(url, opts = {}) {
      let context
      try {
        const browser = await d.browser()
        context = await browser.newContext({
          viewport: SITE_VIEWPORT,
          userAgent: d.userAgent,
          acceptDownloads: false,
          serviceWorkers: 'block',
          // `<-loopback>`: Chromium sends loopback addresses around a proxy
          // unless told otherwise, which is the one place this must not go.
          proxy: { server: await proxyUrl(), bypass: '<-loopback>' },
        })
      } catch (err) {
        await context?.close().catch(() => {})
        throw Object.assign(new Error(err instanceof Error ? err.message.split('\n')[0] : String(err)), { code: 'no-browser' })
      }
      const close = () => context.close().catch(() => {})
      opts.signal?.addEventListener('abort', close, { once: true })
      const none = { title: '', text: '', facts: null, jpeg: null }
      try {
        // WebRTC is the one way out of a page that no HTTP proxy carries.
        await context.addInitScript(() => {
          delete globalThis.RTCPeerConnection
          delete globalThis.webkitRTCPeerConnection
        })
        const page = await context.newPage()
        page.on('dialog', (x) => x.dismiss().catch(() => {}))
        context.on('page', (p) => p !== page && p.close().catch(() => {}))
        let res
        try {
          res = await page.goto(url, { waitUntil: 'commit', timeout: GOTO_TIMEOUT_MS })
        } catch {
          return { ...none, reason: 'unreachable', status: null }
        }
        // A page that answered is read even if it never finishes loading: one
        // tracker that hangs would otherwise cost the whole page.
        await page.waitForLoadState('domcontentloaded', { timeout: DOM_MS }).catch(() => {})
        await page.waitForLoadState('networkidle', { timeout: SETTLE_MS }).catch(() => {})
        const status = res?.status() ?? null
        const m = await page.evaluate(measurePage).catch(() => null)
        const text = [m?.title, m?.description, m?.text].filter(Boolean).join('\n\n').slice(0, MAX_TEXT)
        const why = unusableText(text)
        // 401, 403, 429, 503 are how a site says no to a robot, whatever the page under it says.
        if (status && [401, 403, 429, 503].includes(status)) return { ...none, reason: 'blocked', status }
        if (status && status >= 400) return { ...none, reason: 'unreachable', status }
        if (why === 'blocked') return { ...none, reason: 'blocked', status }
        let jpeg = null
        if ((opts.shot || why) && m?.styled !== false) {
          jpeg = await page
            .screenshot({
              type: 'jpeg',
              quality: 70,
              animations: 'disabled',
              timeout: 15_000,
              fullPage: true,
              clip: { x: 0, y: 0, width: SITE_VIEWPORT.width, height: Math.min(SHOT_HEIGHT, Math.max(SITE_VIEWPORT.height, await page.evaluate(() => document.documentElement.scrollHeight))) },
            })
            .catch(() => null)
        }
        return { reason: why, status, title: m?.title || '', text, facts: (m?.styled && m.facts) || null, jpeg }
      } catch {
        return { ...none, reason: 'unreachable', status: null }
      } finally {
        opts.signal?.removeEventListener('abort', close)
        await close()
        d.done?.()
      }
    },
  }
}
