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
// prose. Here the colours, the typefaces, the scale, the spacing, the corners,
// the shadows and the motion are read off computed styles, and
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
  const list = (a, sep = ', ') => (Array.isArray(a) ? a.filter(Boolean).join(sep) : '')
  const pxList = (a) => list(Array.isArray(a) ? a.map((n) => (n ? `${n}px` : '')) : a)
  const scale = pxList(f.sizes)
  const motion = [
    list(f.transitions) && `transitions ${list(f.transitions)}`,
    list(f.keyframes) && `keyframes ${list(f.keyframes)}`,
    f.animated > 0 && `${f.animated} elements animated on load`,
    list(f.libraries) && `libraries ${list(f.libraries)}`,
  ].filter(Boolean)
  return [
    list(f.backgrounds) && `Background colours, by area: ${list(f.backgrounds)}`,
    list(f.inks) && `Text colours, by amount of text: ${list(f.inks)}`,
    list(f.buttons) && `Button colours: ${list(f.buttons)}`,
    list(f.fonts) && `Typefaces, by amount of text: ${list(f.fonts)}`,
    // `headings` says the same of the h1 and more; `heading` stays for a page without one.
    f.heading && !list(f.headings) && `Main heading: ${f.heading}`,
    list(f.headings) && `Headings: ${list(f.headings, '; ')}`,
    scale && `Type scale, largest first: ${scale}${f.body ? ` (body text ${f.body}px${f.leading ? `, line height ${f.leading}` : ''})` : ''}`,
    pxList(f.spaces) && `Spacing values used most: ${pxList(f.spaces)}`,
    pxList(f.sectionPad) && `Vertical padding of full-width sections: ${pxList(f.sectionPad)}`,
    f.width > 0 && `Content width: ${f.width}px`,
    f.radius && `Corner radius of buttons: ${f.radius}`,
    list(f.radii) && `Corner radii, most used first: ${list(f.radii)}`,
    list(f.shadows) && `Shadows, most used first: ${list(f.shadows, '; ')}`,
    f.shadows && !list(f.shadows) && 'Shadows: none',
    motion.length > 0 && `Motion: ${motion.join('; ')}`,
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
  const px = (v) => {
    const n = parseFloat(v)
    return Number.isFinite(n) ? Math.round(n) : 0
  }
  const bg = new Map()
  const ink = new Map()
  const fonts = new Map()
  const buttons = new Map()
  let radius = ''
  // Colours and faces were half of a direction; the other half is proportion
  // and behaviour — how big the type gets, how much air there is, how round and
  // how raised a surface is, how fast things move. Each is COUNTED here like
  // the colours, so the distiller reads a figure off the page instead of
  // inferring "generous spacing" from prose (the same reason the colours moved
  // here from the text).
  const sizes = new Map()
  const prose = new Map()
  const leading = new Map()
  const spaces = new Map()
  const sectionPad = new Map()
  const widths = new Map()
  const radii = new Map()
  const shadows = new Map()
  const motion = new Map()
  const running = new Map()
  let animated = 0
  let seen = 0
  const limit = innerHeight * 3
  for (const el of document.body.querySelectorAll('*')) {
    if (++seen > 3000) break
    const r = el.getBoundingClientRect()
    if (r.width < 4 || r.height < 4 || r.top > limit || r.bottom < 0) continue
    const s = getComputedStyle(el)
    if (s.visibility === 'hidden' || Number(s.opacity) === 0) continue
    const fill = hex(s.backgroundColor)
    add(bg, fill, Math.min(r.width, innerWidth) * Math.min(r.height, limit))
    let chars = 0
    for (const n of el.childNodes) if (n.nodeType === 3) chars += n.nodeValue.trim().length
    if (chars) {
      add(ink, hex(s.color), chars)
      add(fonts, family(s.fontFamily), chars)
      // The type scale is the page's OWN type: a product page draws its app
      // in the DOM, and on Stripe and Linear that mock-up's 10px labels were
      // most of the text, so "body text" read 10px. A mock-up is hidden from
      // assistive technology when it is one; a page that does not say so still
      // has its body read off paragraphs, which a mock-up rarely is made of —
      // and not off a menu's list items, which are links set small.
      if (!el.closest('[aria-hidden="true"], [inert]')) {
        const size = px(s.fontSize)
        add(sizes, size, chars)
        if (el.closest('p, dd, blockquote, figcaption') && !el.closest('nav, header, footer, [role="navigation"]')) {
          add(prose, size, chars)
          // A ratio, not pixels: 24px of leading says nothing until the size is known.
          const lh = parseFloat(s.lineHeight)
          if (size && Number.isFinite(lh)) add(leading, (lh / size).toFixed(2).replace(/0$/, ''), chars)
        }
      }
    }
    if (el.matches('button, a[class*="btn"], a[class*="button"], [role="button"]')) {
      add(buttons, fill, 1)
      if (fill && !radius) radius = s.borderRadius
    }
    for (const v of [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft, s.rowGap, s.columnGap]) {
      const n = px(v)
      if (n > 0 && n <= 240) add(spaces, n, 1)
    }
    // A band that spans the page: its vertical padding is the page's breathing.
    if (r.width >= innerWidth * 0.9) {
      const n = Math.max(px(s.paddingTop), px(s.paddingBottom))
      if (n >= 24) add(sectionPad, n, 1)
    }
    // Apple caps its page at 2560px: a ceiling for huge screens, not a measure.
    const cap = px(s.maxWidth)
    if (s.maxWidth.endsWith('px') && cap >= 480 && cap <= 1600 && r.width >= 480) add(widths, cap, r.height)
    // A corner counts only on something that SHOWS one: a fill, a border, a picture.
    const shows = fill || px(s.borderTopWidth) > 0 || el.tagName === 'IMG'
    const corner = px(s.borderTopLeftRadius)
    if (shows && corner > 0) add(radii, corner >= Math.min(r.width, r.height) / 2 ? 'pill' : `${corner}px`, 1)
    // A transparent shadow is a transition's resting state, not a shadow.
    const shadow = s.boxShadow === 'none' ? '' : s.boxShadow.split(/,(?![^(]*\))/)[0].trim()
    if (shadow && !/^rgba\([^)]*,\s*0\)/.test(shadow)) add(shadows, shadow.slice(0, 70), 1)
    const dur = s.transitionDuration.split(',')[0].trim()
    if (dur && dur !== '0s') add(motion, `${dur} ${s.transitionTimingFunction.split(/,(?![^(]*\))/)[0].trim()}`, 1)
    if (s.animationName && s.animationName !== 'none') {
      animated++
      for (const name of s.animationName.split(',')) if (name.trim() !== 'none') add(running, name.trim(), 1)
    }
  }
  // The keyframes RUNNING on the page first, then the ones it declares, from
  // the stylesheets this origin may read: a cross-origin sheet throws on
  // `cssRules`, and is skipped rather than fetched. A CSS module's hash
  // (`_6QN9Vq_slideFromRight`) is cut off: the name is the part that says something.
  const keyframes = []
  const keep = (name) => {
    const hash = /^_?([A-Za-z0-9-]{5,8})_(?=[A-Za-z])/.exec(String(name))
    // A hash has a digit or both cases (`TZTsQG`); `slide_up` keeps its `slide`.
    const cut = hash && (/\d/.test(hash[1]) || (/[a-z]/.test(hash[1]) && /[A-Z]/.test(hash[1]))) ? hash[0].length : 0
    const n = String(name).slice(cut, cut + 30)
    if (n && keyframes.length < 8 && !keyframes.includes(n)) keyframes.push(n)
  }
  for (const name of top(running, 8)) keep(name)
  const walk = (rules) => {
    for (const rule of rules) {
      if (keyframes.length >= 8) return
      if (rule.type === 7 && rule.name) keep(rule.name)
      else if (rule.cssRules) walk(rule.cssRules)
    }
  }
  for (const sheet of document.styleSheets) {
    try {
      walk(sheet.cssRules)
    } catch {}
  }
  const libraries = [
    ['gsap', 'GSAP'],
    ['ScrollTrigger', 'ScrollTrigger'],
    ['Lenis', 'Lenis'],
    ['lenis', 'Lenis'],
    ['THREE', 'three.js'],
    ['anime', 'anime.js'],
    ['lottie', 'Lottie'],
    ['bodymovin', 'Lottie'],
    ['Swiper', 'Swiper'],
    ['AOS', 'AOS'],
    ['Splide', 'Splide'],
  ]
    .filter(([k]) => {
      try {
        // An element with id="lottie" is also `window.lottie`: that is not a library.
        const v = window[k]
        return Boolean(v) && !(v instanceof Element)
      } catch {
        return false
      }
    })
    .map(([, name]) => name)
  const headings = ['h1', 'h2', 'h3']
    .map((tag) => {
      const el = document.querySelector(tag)
      if (!el) return ''
      const hs = getComputedStyle(el)
      const tracking = hs.letterSpacing === 'normal' ? '' : `, tracking ${hs.letterSpacing}`
      const caps = hs.textTransform === 'uppercase' ? ', uppercase' : ''
      return `${tag} ${family(hs.fontFamily)} ${px(hs.fontSize)}px weight ${hs.fontWeight}${tracking}${caps}`
    })
    .filter(Boolean)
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
      headings,
      // Largest first, the way a type scale is read; `body` is the size most text is set in.
      sizes: top(sizes, 7).sort((a, b) => b - a),
      body: top(prose, 1)[0] || 0,
      leading: top(leading, 1)[0] || '',
      spaces: top(spaces, 7).sort((a, b) => a - b),
      sectionPad: top(sectionPad, 2),
      width: top(widths, 1)[0] || 0,
      radii: top(radii, 4),
      shadows: top(shadows, 3),
      transitions: top(motion, 3),
      keyframes,
      animated,
      libraries: [...new Set(libraries)],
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
