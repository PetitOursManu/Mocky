/**
 * A PowerPoint deck or a Word document, as HTML pages.
 *
 * A person attaches a .pptx or a .docx to REPRODUCE or REDESIGN it, the way
 * they attach a screenshot of a site (lib/siteReference.ts). Everything
 * downstream of that button reads pictures — so the file becomes pictures of
 * its pages, and nothing after this module knows it was a file. Turning it into
 * pictures takes two steps, and this is the first: the file's own XML made
 * into self-contained HTML, one document per slide (or one flowing page for a
 * .docx). The second — laying that HTML out in a frame that runs nothing and
 * photographing it — needs a browser and lives with the caller.
 *
 * The split is the reason this file exists apart: it is the half a test can
 * check. It takes a `ZipArchive` and returns strings, with no DOM (the suite
 * runs in Node), so "the title is where the layout puts it" and "the accent is
 * the theme's" are assertions and not a reading of a screenshot.
 *
 * What it promises about the HTML, because the frame it goes into shares
 * Mocky's origin (lib/siteSource.ts says why that frame may run and fetch
 * nothing):
 * - no script, no event attribute, no `<link>`, no `<style>` element — inline
 *   styles only, every one of them BUILT here from numbers, colours parsed to
 *   hex and font names cut to a charset. Nothing from the file is ever pasted
 *   into a style;
 * - every text is escaped;
 * - the only addresses are `data:image/…` URLs made from the archive's own
 *   bytes. A picture the file LINKS to instead of embedding is not fetched.
 *
 * It is an approximation and says so (the header of each half lists what is
 * honoured). What must be right is what a reproduction cannot guess back:
 * the structure, the words, the colours and the pictures. A shape it cannot
 * draw is skipped, never an exception: one broken shape must not cost the
 * document (Q1).
 *
 * The file's own words also come back as `text`. A model that READS a slide
 * off its picture transcribes it; the XML has the exact string.
 */
import { STILL_CSP, bytesToDataUrl, mimeOf } from './siteSource'
import { attr, child, children, descendants, firstDescendant, numAttr, parseXml, path, type XmlNode } from './officeXml'
import type { ZipArchive } from './zipRead'

export type OfficeKind = 'pptx' | 'docx'

export interface OfficePage {
  /** A complete HTML document (<!doctype html>…), no script, no external address: pictures as data: URLs, inline styles only. */
  html: string
  /** CSS px the page is laid out at (96 dpi). */
  width: number
  /** CSS px; 0 = a flowing page whose height is whatever its content takes (a .docx). */
  height: number
}

export interface OfficeReading {
  kind: OfficeKind
  /** Pages the file holds: slides of a deck; 1 for a .docx (it flows). */
  pages: number
  /** The pages converted, in order, at most opts.maxPages (default 8). */
  rendered: OfficePage[]
  /** The file's own words in reading order (slides separated by a blank line), at most ~20 000 chars. */
  text: string
  /** One page's size in CSS px at 96 dpi: the slide size, or the paper size of a .docx. */
  pageWidth: number
  pageHeight: number
  /**
   * What the pages could NOT draw as the file does: a chart, a SmartArt
   * diagram or an embedded sheet (a grey block in its place), a shape of a
   * geometry this does not know (drawn as a rectangle), a picture a browser
   * cannot show (a metafile). Counted on the pages converted only. The caller
   * says so, and offers the faithful way: the same file exported as a PDF,
   * which pdf.js draws as its author saw it.
   */
  missed: number
}

export class OfficeDocError extends Error {
  constructor(public readonly reason: 'not-office' | 'unreadable') {
    super(`office: ${reason}`)
  }
}

/** Slides converted when the caller names no budget: what one request carries (SITE_PARTS_MAX). */
export const OFFICE_MAX_PAGES = 8

/** The words kept. A model's context is not the place for a 300-page thesis. */
export const OFFICE_TEXT_MAX = 20_000

/**
 * Past this a picture is drawn as a grey box. Each one is inlined as base64 in
 * EVERY page that shows it, and a deck of twenty 12 MB photographs would be a
 * string the tab cannot hold.
 */
export const OFFICE_PICTURE_MAX_BYTES = 4 * 1024 * 1024

/** Shapes drawn per slide. A slide past this is a vector illustration pasted shape by shape. */
export const PPTX_MAX_SHAPES = 400

/** Paragraphs converted in a .docx; the page that results is cut into a handful of parts anyway. */
export const DOCX_MAX_PARAGRAPHS = 3000

/** Slides whose words are read once the pictures stop: enough to fill OFFICE_TEXT_MAX many times. */
const PPTX_TEXT_SLIDES = 200

const EMU_PER_PX = 9525
const PT_TO_PX = 96 / 72

// ---------------------------------------------------------------------------
// Shared: strings, the package, colours
// ---------------------------------------------------------------------------

const isNode = (n: XmlNode | undefined | null): n is XmlNode => !!n

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Text for HTML content and for a double-quoted attribute alike. */
function esc(s: string): string {
  return s
    // Control characters XML should not hold and a browser would draw as boxes.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** A length for a style: two decimals, and never `NaNpx`. */
const px = (n: number) => `${Number.isFinite(n) ? Math.round(n * 100) / 100 : 0}px`

const num = (n: number, digits = 3) => {
  const f = 10 ** digits
  return String(Number.isFinite(n) ? Math.round(n * f) / f : 0)
}

const SERIF = /times|georgia|garamond|cambria|palatino|baskerville|bodoni|didot|caslon|minion|playfair|merriweather|century|constantia|rockwell|antiqua|bookman|goudy|perpetua|sitka|lora|serif|roman|mincho|song|ming/i
const MONO = /mono|courier|consolas|menlo|lucida console|source code|fira code|cascadia|terminal|typewriter/i

/**
 * A declared typeface as a CSS stack. The face itself is not available — the
 * file names fonts, it does not carry them — so the declared name comes first
 * (it IS installed on the machine the document was written on, often this one)
 * and a generic of its class follows. The name is cut to letters, digits and a
 * little punctuation: it is the one string of the file that reaches a style.
 */
export function fontStack(name: string | undefined | null): string {
  const clean = (name ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60)
  const generic = MONO.test(clean)
    ? "'Courier New',monospace"
    : SERIF.test(clean) && !/sans/i.test(clean)
      ? "Georgia,'Times New Roman',serif"
      : 'Arial,Helvetica,sans-serif'
  return clean ? `'${clean}',${generic}` : generic
}

interface Rel {
  type: string
  /** The part it points at, as a path of the archive — null for an address outside it. */
  target: string | null
}

/** Where `target`, written in the part `from`, points inside the package. */
function resolvePartPath(from: string, target: string): string | null {
  let raw = target.trim().replace(/[?#].*$/, '')
  if (!raw) return null
  try {
    raw = decodeURIComponent(raw)
  } catch {
    // A stray "%" is a literal character in a part name.
  }
  const base = raw.startsWith('/') ? '' : from.slice(0, from.lastIndexOf('/') + 1)
  const out: string[] = []
  for (const seg of (base + raw).split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') {
      if (!out.length) return null
      out.pop()
      continue
    }
    out.push(seg)
  }
  return out.length ? out.join('/') : null
}

function decodeText(bytes: Uint8Array): string {
  // The standard allows UTF-16 parts; nobody writes them, and a part read as
  // UTF-8 when it is not would be a tree of nothing.
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes)
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes)
  return new TextDecoder('utf-8').decode(bytes)
}

/**
 * The archive, read once per part. `ZipArchive.read` counts every byte it
 * inflates against one budget, EVERY time: a master parsed once per slide would
 * spend it eight times over, so every read goes through a cache here. A part
 * that cannot be read — missing, a method the reader refuses, the budget spent
 * — is a part that is not there.
 */
class OfficePackage {
  private readonly real: Map<string, string>
  private readonly xmlCache = new Map<string, Promise<XmlNode | null>>()
  private readonly relsCache = new Map<string, Promise<Map<string, Rel>>>()
  private readonly pictureCache = new Map<string, Promise<string | null>>()

  constructor(private readonly zip: ZipArchive) {
    // Part names are case-insensitive by the standard, and some writers hold to that.
    this.real = new Map(zip.paths.map((p) => [p.toLowerCase(), p]))
  }

  has(partPath: string): boolean {
    return this.real.has(partPath.toLowerCase())
  }

  paths(): string[] {
    return [...this.real.values()]
  }

  private async bytes(partPath: string): Promise<Uint8Array | null> {
    const real = this.real.get(partPath.toLowerCase())
    if (!real) return null
    try {
      return await this.zip.read(real)
    } catch {
      return null
    }
  }

  xml(partPath: string): Promise<XmlNode | null> {
    const key = partPath.toLowerCase()
    let hit = this.xmlCache.get(key)
    if (!hit) {
      hit = this.bytes(partPath).then((b) => (b ? parseXml(decodeText(b)) : null))
      this.xmlCache.set(key, hit)
    }
    return hit
  }

  /** The relationships of one part, by id. A part with none answers an empty map. */
  rels(partPath: string): Promise<Map<string, Rel>> {
    const key = partPath.toLowerCase()
    let hit = this.relsCache.get(key)
    if (!hit) {
      const cut = partPath.lastIndexOf('/')
      const relsPath = `${partPath.slice(0, cut + 1)}_rels/${partPath.slice(cut + 1)}.rels`
      hit = this.xml(relsPath).then((root) => {
        const out = new Map<string, Rel>()
        for (const r of children(root, 'Relationship')) {
          const id = attr(r, 'Id')
          if (!id) continue
          const external = (attr(r, 'TargetMode') ?? '').toLowerCase() === 'external'
          out.set(id, { type: attr(r, 'Type') ?? '', target: external ? null : resolvePartPath(partPath, attr(r, 'Target') ?? '') })
        }
        return out
      })
      this.relsCache.set(key, hit)
    }
    return hit
  }

  /**
   * A picture of the archive as a `data:image/…` URL, or null when a browser
   * could not draw it: a metafile (EMF, WMF) or a TIFF, a file over the size
   * bound, or one that is not there. The caller draws a grey box of the same
   * size — where a picture was is part of the layout even when the picture is
   * not.
   */
  picture(partPath: string | null | undefined): Promise<string | null> {
    if (!partPath) return Promise.resolve(null)
    const key = partPath.toLowerCase()
    let hit = this.pictureCache.get(key)
    if (!hit) {
      const mime = mimeOf(partPath)
      hit =
        !mime.startsWith('image/') || mime === 'image/x-icon'
          ? Promise.resolve(null)
          : this.bytes(partPath).then((b) => (b && b.length > 0 && b.length <= OFFICE_PICTURE_MAX_BYTES ? bytesToDataUrl(b, mime) : null))
      this.pictureCache.set(key, hit)
    }
    return hit
  }
}

function relOfType(rels: Map<string, Rel>, suffix: string): string | null {
  for (const r of rels.values()) if (r.type.endsWith(suffix) && r.target) return r.target
  return null
}

/** 'pptx' | 'docx' by what the archive holds ([Content_Types].xml / ppt/presentation.xml / word/document.xml), or null. */
export function officeKindOf(zip: ZipArchive): OfficeKind | null {
  const has = new Set(zip.paths.map((p) => p.toLowerCase()))
  // The main part decides. `[Content_Types].xml` is in every Office file and
  // in nothing else, but a file re-zipped by hand sometimes loses it and still
  // opens everywhere — so its absence is not a refusal.
  if (has.has('ppt/presentation.xml')) return 'pptx'
  if (has.has('word/document.xml')) return 'docx'
  return null
}

// ---- colours ----------------------------------------------------------------

interface Rgba {
  r: number
  g: number
  b: number
  a: number
}

const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 }
const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 }

/** The grey a picture nobody can draw is replaced with: neutral on a light page and on a dark one. */
const GREY_BOX = '#d9d9d9'

function hexToRgba(hex: string | undefined | null): Rgba | null {
  if (!hex || !/^[0-9a-fA-F]{6}$/.test(hex)) return null
  return { r: parseInt(hex.slice(0, 2), 16), g: parseInt(hex.slice(2, 4), 16), b: parseInt(hex.slice(4, 6), 16), a: 1 }
}

function cssColor(c: Rgba): string {
  const h = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')
  if (c.a >= 0.999) return `#${h(c.r)}${h(c.g)}${h(c.b)}`
  return `rgba(${clamp(Math.round(c.r), 0, 255)},${clamp(Math.round(c.g), 0, 255)},${clamp(Math.round(c.b), 0, 255)},${num(clamp(c.a, 0, 1))})`
}

function rgbToHsl(c: Rgba): [number, number, number] {
  const r = c.r / 255
  const g = c.g / 255
  const b = c.b / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h / 6, s, l]
}

function hslToRgb(h: number, s: number, l: number, a: number): Rgba {
  if (s === 0) return { r: l * 255, g: l * 255, b: l * 255, a }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const hue = (t: number) => {
    let x = t
    if (x < 0) x += 1
    if (x > 1) x -= 1
    if (x < 1 / 6) return p + (q - p) * 6 * x
    if (x < 1 / 2) return q
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6
    return p
  }
  return { r: hue(h + 1 / 3) * 255, g: hue(h) * 255, b: hue(h - 1 / 3) * 255, a }
}

/** `c` at `share`, the rest white: what Office calls a tint. */
const tint = (c: Rgba, share: number): Rgba => ({ r: c.r * share + 255 * (1 - share), g: c.g * share + 255 * (1 - share), b: c.b * share + 255 * (1 - share), a: c.a })

interface Theme {
  colors: Record<string, Rgba>
  major: string
  minor: string
}

/** Office's own theme, for a file whose theme part is missing: a deck with no theme still has a blue. */
const OFFICE_THEME: Record<string, string> = {
  dk1: '000000',
  lt1: 'FFFFFF',
  dk2: '44546A',
  lt2: 'E7E6E6',
  accent1: '4472C4',
  accent2: 'ED7D31',
  accent3: 'A5A5A5',
  accent4: 'FFC000',
  accent5: '5B9BD5',
  accent6: '70AD47',
  hlink: '0563C1',
  folHlink: '954F72',
}

function defaultTheme(): Theme {
  const colors: Record<string, Rgba> = {}
  for (const [k, v] of Object.entries(OFFICE_THEME)) colors[k] = hexToRgba(v) as Rgba
  return { colors, major: '', minor: '' }
}

function parseTheme(root: XmlNode | null): Theme {
  const theme = defaultTheme()
  const elements = child(root, 'a:themeElements')
  for (const slot of child(elements, 'a:clrScheme')?.children ?? []) {
    const first = slot.children[0]
    const c = first?.name === 'a:srgbClr' ? hexToRgba(attr(first, 'val')) : first?.name === 'a:sysClr' ? hexToRgba(attr(first, 'lastClr')) : null
    if (c) theme.colors[slot.name.replace(/^a:/, '')] = c
  }
  const fonts = child(elements, 'a:fontScheme')
  theme.major = attr(path(fonts, 'a:majorFont', 'a:latin'), 'typeface') ?? ''
  theme.minor = attr(path(fonts, 'a:minorFont', 'a:latin'), 'typeface') ?? ''
  return theme
}

/** How a slide's role names (`bg1`, `tx2`) reach the theme's slots, when the master says nothing else. */
const DEFAULT_CLR_MAP: Record<string, string> = { bg1: 'lt1', tx1: 'dk1', bg2: 'lt2', tx2: 'dk2' }

interface ColorCtx {
  theme: Theme
  clrMap: Record<string, string>
}

/** The few preset names a file written by hand uses. An unknown one is no colour. */
const PRESET_COLORS: Record<string, string> = {
  black: '000000',
  white: 'FFFFFF',
  red: 'FF0000',
  green: '008000',
  blue: '0000FF',
  yellow: 'FFFF00',
  cyan: '00FFFF',
  magenta: 'FF00FF',
  gray: '808080',
  grey: '808080',
  ltGray: 'D3D3D3',
  dkGray: 'A9A9A9',
  orange: 'FFA500',
  purple: '800080',
  navy: '000080',
  teal: '008080',
  maroon: '800000',
  olive: '808000',
  silver: 'C0C0C0',
  lime: '00FF00',
}

/**
 * The colour a container holds (`a:solidFill`, `a:gs`, `a:fontRef`…), with its
 * modifiers applied in the order written. The arithmetic is approximate where
 * Office's is exotic (it works in a linear space for some of them); a tint
 * that is two shades off is still the theme's blue made pale.
 */
function colorOf(container: XmlNode | undefined | null, cc: ColorCtx): Rgba | null {
  if (!container) return null
  for (const el of container.children) {
    let base: Rgba | null
    switch (el.name) {
      case 'a:srgbClr':
        base = hexToRgba(attr(el, 'val'))
        break
      case 'a:sysClr':
        base = hexToRgba(attr(el, 'lastClr')) ?? (attr(el, 'val') === 'window' ? WHITE : BLACK)
        break
      case 'a:schemeClr': {
        const name = attr(el, 'val') ?? ''
        base = cc.theme.colors[cc.clrMap[name] ?? DEFAULT_CLR_MAP[name] ?? name] ?? null
        break
      }
      case 'a:prstClr':
        base = hexToRgba(PRESET_COLORS[attr(el, 'val') ?? ''])
        break
      case 'a:scrgbClr':
        base = { r: ((numAttr(el, 'r') ?? 0) / 100000) * 255, g: ((numAttr(el, 'g') ?? 0) / 100000) * 255, b: ((numAttr(el, 'b') ?? 0) / 100000) * 255, a: 1 }
        break
      case 'a:hslClr':
        base = hslToRgb(((numAttr(el, 'hue') ?? 0) / 21600000) % 1, (numAttr(el, 'sat') ?? 0) / 100000, (numAttr(el, 'lum') ?? 0) / 100000, 1)
        break
      default:
        continue
    }
    if (!base) return null
    let c: Rgba = { ...base }
    for (const mod of el.children) {
      const v = (numAttr(mod, 'val') ?? 100000) / 100000
      if (mod.name === 'a:alpha') c.a = clamp(v, 0, 1)
      else if (mod.name === 'a:tint') c = tint(c, clamp(v, 0, 1))
      else if (mod.name === 'a:shade') c = { r: c.r * v, g: c.g * v, b: c.b * v, a: c.a }
      else if (mod.name === 'a:lumMod' || mod.name === 'a:lumOff') {
        const [h, s, l] = rgbToHsl(c)
        c = hslToRgb(h, s, clamp(mod.name === 'a:lumMod' ? l * v : l + v, 0, 1), c.a)
      }
    }
    return c
  }
  return null
}

/** One page as a complete document. `body` is trusted: every caller built it from escaped text and its own styles. */
function htmlPage(body: string, background: string): string {
  return (
    '<!doctype html><html><head><meta charset="utf-8">' +
    `<meta http-equiv="Content-Security-Policy" content="${esc(STILL_CSP)}">` +
    `</head><body style="margin:0;padding:0;background:${background}">${body}</body></html>`
  )
}

function capText(s: string): string {
  const clean = s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  return clean.length > OFFICE_TEXT_MAX ? clean.slice(0, OFFICE_TEXT_MAX) : clean
}

const truthy = (v: string | undefined) => v === '1' || v === 'true' || v === 'on'

function roman(n: number): string {
  if (n <= 0 || n >= 4000) return String(n)
  const table: [number, string][] = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]
  let left = n
  let out = ''
  for (const [v, s] of table) {
    while (left >= v) {
      out += s
      left -= v
    }
  }
  return out
}

/** 1 → a, 26 → z, 27 → aa: how both formats letter a list. */
function alpha(n: number): string {
  if (n <= 0) return String(n)
  const letter = String.fromCharCode(97 + ((n - 1) % 26))
  return letter.repeat(Math.floor((n - 1) / 26) + 1)
}

/**
 * A bullet a browser can draw. Office bullets are often a letter of Wingdings
 * or Symbol — "§" is a small square there, "ü" a tick — or a private-use code
 * point those fonts map; without the font they are a "§" in front of every
 * line, or nothing.
 */
function bulletGlyph(char: string | undefined, font: string | undefined): string {
  const c = (char ?? '').trim()
  if (!c) return '•'
  const symbolFont = /wingdings|symbol|webdings/i.test(font ?? '')
  const code = c.codePointAt(0) ?? 0
  const low = code >= 0xf000 && code <= 0xf0ff ? code - 0xf000 : symbolFont ? code : -1
  if (low >= 0) {
    if (low === 0xa7 || low === 0x6e) return '▪'
    if (low === 0xd8) return '➢'
    if (low === 0xfc) return '✓'
    if (low === 0x71) return '❑'
    if (low === 0x76) return '❖'
    return '•'
  }
  return c.slice(0, 3)
}

// ---------------------------------------------------------------------------
// PPTX
//
// Honoured: the slide size and order; the background of the slide, its layout
// or its master; the master's and the layout's own shapes under the slide's;
// shapes, pictures, groups, tables and connectors at their place; placeholders
// that take their box and their type from the layout and the master; theme
// colours with their modifiers; solid, gradient and picture fills; outlines;
// rectangles, rounded rectangles and ellipses; text with its levels, bullets,
// sizes, weights and colours.
// ---------------------------------------------------------------------------

interface Part {
  path: string
  root: XmlNode
  rels: Map<string, Rel>
}

/** EMU of a shape tree → px of the slide: `px = o + emu * s`. A group changes it for what it holds. */
interface Xform {
  ox: number
  oy: number
  sx: number
  sy: number
}

const BASE_XFORM: Xform = { ox: 0, oy: 0, sx: 1 / EMU_PER_PX, sy: 1 / EMU_PER_PX }

interface Box {
  x: number
  y: number
  w: number
  h: number
  /** Degrees, clockwise. */
  rot: number
  flipH: boolean
  flipV: boolean
}

interface Deck {
  width: number
  height: number
  defaultTextStyle: XmlNode | undefined
  /** What the slides drawn so far could not draw faithfully (`OfficeReading.missed`). */
  missed: number
}

interface SlideCtx extends ColorCtx {
  pkg: OfficePackage
  deck: Deck
  master: Part | null
  layout: Part | null
  /** 0-based, for a slide-number field. */
  index: number
  /** Shapes drawn so far on this slide, the inherited ones included. */
  shapes: number
}

function boxOf(xfrm: XmlNode | undefined, xf: Xform): Box | null {
  const off = child(xfrm, 'a:off')
  const ext = child(xfrm, 'a:ext')
  if (!xfrm || !off || !ext) return null
  const x = numAttr(off, 'x') ?? 0
  const y = numAttr(off, 'y') ?? 0
  const cx = numAttr(ext, 'cx') ?? 0
  const cy = numAttr(ext, 'cy') ?? 0
  return {
    x: xf.ox + x * xf.sx,
    y: xf.oy + y * xf.sy,
    w: Math.abs(cx * xf.sx),
    h: Math.abs(cy * xf.sy),
    rot: (numAttr(xfrm, 'rot') ?? 0) / 60000,
    flipH: truthy(attr(xfrm, 'flipH')),
    flipV: truthy(attr(xfrm, 'flipV')),
  }
}

/** The mapping for what a group holds: its children are written in the group's own coordinate space. */
function groupXform(grpSp: XmlNode, xf: Xform): Xform {
  const xfrm = path(grpSp, 'p:grpSpPr', 'a:xfrm')
  const off = child(xfrm, 'a:off')
  const ext = child(xfrm, 'a:ext')
  const chOff = child(xfrm, 'a:chOff')
  const chExt = child(xfrm, 'a:chExt')
  if (!off || !ext) return xf
  const ox = numAttr(off, 'x') ?? 0
  const oy = numAttr(off, 'y') ?? 0
  const cw = numAttr(chExt, 'cx') ?? 0
  const ch = numAttr(chExt, 'cy') ?? 0
  const rx = cw > 0 ? (numAttr(ext, 'cx') ?? cw) / cw : 1
  const ry = ch > 0 ? (numAttr(ext, 'cy') ?? ch) / ch : 1
  const cox = chOff ? (numAttr(chOff, 'x') ?? 0) : ox
  const coy = chOff ? (numAttr(chOff, 'y') ?? 0) : oy
  return { ox: xf.ox + (ox - cox * rx) * xf.sx, oy: xf.oy + (oy - coy * ry) * xf.sy, sx: xf.sx * rx, sy: xf.sy * ry }
}

function boxStyle(b: Box): string[] {
  const out = ['position:absolute', `left:${px(b.x)}`, `top:${px(b.y)}`, `width:${px(b.w)}`, `height:${px(b.h)}`, 'box-sizing:border-box']
  if (b.rot) out.push(`transform:rotate(${num(b.rot, 2)}deg)`)
  return out
}

// ---- fills and outlines -----------------------------------------------------

/** A value for `background`, or `none` for a shape stated to have no fill. Undefined: the element says nothing. */
type Fill = { css: string } | 'none'

function gradientCss(grad: XmlNode, cc: ColorCtx): string | null {
  const stops = children(child(grad, 'a:gsLst'), 'a:gs')
    .map((gs) => ({ pos: clamp((numAttr(gs, 'pos') ?? 0) / 1000, 0, 100), color: colorOf(gs, cc) }))
    .filter((s): s is { pos: number; color: Rgba } => !!s.color)
    .sort((a, b) => a.pos - b.pos)
  if (!stops.length) return null
  if (stops.length === 1) return cssColor(stops[0].color)
  const list = stops.map((s) => `${cssColor(s.color)} ${num(s.pos, 1)}%`).join(',')
  if (child(grad, 'a:path')) return `radial-gradient(circle,${list})`
  // Office measures the angle clockwise from "left to right"; CSS from "bottom to top".
  const angle = ((numAttr(child(grad, 'a:lin'), 'ang') ?? 5400000) / 60000 + 90) % 360
  return `linear-gradient(${num(angle, 1)}deg,${list})`
}

async function readFill(container: XmlNode | undefined, part: Part | null, s: SlideCtx, stretch = false): Promise<Fill | undefined> {
  if (!container) return undefined
  for (const el of container.children) {
    if (el.name === 'a:noFill') return 'none'
    if (el.name === 'a:solidFill') {
      const c = colorOf(el, s)
      return c ? { css: cssColor(c) } : undefined
    }
    if (el.name === 'a:gradFill') {
      const css = gradientCss(el, s)
      return css ? { css } : undefined
    }
    if (el.name === 'a:pattFill') {
      // A hatch drawn as its foreground: the colour is the information.
      const c = colorOf(child(el, 'a:fgClr'), s) ?? colorOf(child(el, 'a:bgClr'), s)
      return c ? { css: cssColor(c) } : undefined
    }
    if (el.name === 'a:blipFill') {
      const id = attr(child(el, 'a:blip'), 'r:embed')
      const url = await s.pkg.picture(id && part ? part.rels.get(id)?.target : null)
      // Single quotes: the declaration sits in a double-quoted attribute, and base64 holds neither.
      return { css: url ? `url('${url}') center / ${stretch ? '100% 100%' : 'cover'} no-repeat` : GREY_BOX }
    }
    if (el.name === 'a:grpFill') return undefined
  }
  return undefined
}

interface Stroke {
  width: number
  color: string
  style: 'solid' | 'dashed' | 'dotted'
}

/** An outline, `none` when the file says there is none, undefined when it says nothing. */
function readStroke(ln: XmlNode | undefined, s: SlideCtx, scale: number, fallback?: Rgba | null): Stroke | 'none' | undefined {
  if (!ln) return undefined
  if (child(ln, 'a:noFill')) return 'none'
  const solid = child(ln, 'a:solidFill')
  const grad = child(ln, 'a:gradFill')
  const c = (solid ? colorOf(solid, s) : grad ? colorOf(children(child(grad, 'a:gsLst'), 'a:gs')[0], s) : null) ?? fallback ?? null
  if (!c) return undefined
  const dash = attr(child(ln, 'a:prstDash'), 'val') ?? 'solid'
  return {
    // Under a pixel a line is not drawn at all by the rasteriser; Office draws its hairline.
    width: Math.max(1, (numAttr(ln, 'w') ?? 9525) * scale),
    color: cssColor(c),
    style: /dot/i.test(dash) ? 'dotted' : /dash/i.test(dash) ? 'dashed' : 'solid',
  }
}

/** The outline a shape's style reference asks for, when its own properties name none. */
function styleStroke(sp: XmlNode, s: SlideCtx): Stroke | undefined {
  const ref = path(sp, 'p:style', 'a:lnRef')
  const idx = numAttr(ref, 'idx') ?? 0
  const c = idx > 0 ? colorOf(ref, s) : null
  // The index names a line of the theme's format scheme: 1, 2 and 3 are a hairline, a line and a heavy one.
  return c ? { width: Math.max(1, idx * 0.75 * PT_TO_PX * 0.75), color: cssColor(c), style: 'solid' } : undefined
}

// ---- placeholders -----------------------------------------------------------

interface Placeholder {
  type: string | undefined
  idx: string | undefined
}

function placeholderOf(shape: XmlNode): Placeholder | null {
  const ph = firstDescendant(child(shape, 'p:nvSpPr') ?? child(shape, 'p:nvPicPr') ?? child(shape, 'p:nvGraphicFramePr'), 'p:ph')
  return ph ? { type: attr(ph, 'type'), idx: attr(ph, 'idx') } : null
}

/** What a placeholder is FOR, which is how a master's is matched and which of its three text styles applies. */
function placeholderRole(type: string | undefined): 'title' | 'body' | 'dt' | 'ftr' | 'sldNum' | 'hdr' {
  if (type === 'title' || type === 'ctrTitle') return 'title'
  if (type === 'dt' || type === 'ftr' || type === 'sldNum' || type === 'hdr') return type
  return 'body'
}

function placeholdersIn(part: Part | null): { node: XmlNode; ph: Placeholder }[] {
  const tree = path(part?.root, 'p:cSld', 'p:spTree')
  const out: { node: XmlNode; ph: Placeholder }[] = []
  for (const name of ['p:sp', 'p:pic']) {
    for (const node of descendants(tree, name)) {
      const ph = placeholderOf(node)
      if (ph) out.push({ node, ph })
    }
  }
  return out
}

/** The layout's placeholder a slide's one fills: by index first (that is the link Office writes), then by type. */
function matchLayout(part: Part | null, ph: Placeholder): XmlNode | undefined {
  const all = placeholdersIn(part)
  if (ph.idx !== undefined) {
    const same = all.filter((p) => p.ph.idx === ph.idx)
    const hit = same.find((p) => !ph.type || !p.ph.type || p.ph.type === ph.type) ?? same[0]
    if (hit) return hit.node
  }
  const role = placeholderRole(ph.type)
  return (all.find((p) => p.ph.type === ph.type && ph.type !== undefined) ?? all.find((p) => placeholderRole(p.ph.type) === role && (role !== 'body' || ph.idx === undefined)))?.node
}

/** The master's: by role alone. A master has one title and one body, whatever the layouts made of them. */
function matchMaster(part: Part | null, type: string | undefined): XmlNode | undefined {
  const role = placeholderRole(type)
  return placeholdersIn(part).find((p) => placeholderRole(p.ph.type) === role)?.node
}

// ---- text -------------------------------------------------------------------

interface TextCtx {
  s: SlideCtx
  /** List styles nearest first: the shape's own, its layout placeholder's, its master placeholder's. */
  near: (XmlNode | undefined)[]
  /** Then the master's style for this kind of text, then the presentation's default. */
  far: (XmlNode | undefined)[]
  kind: 'title' | 'body' | 'other'
  /** A body placeholder bullets its lines unless something says otherwise. */
  bulletsByDefault: boolean
  /** A colour and a weight that rank between the two chains: a shape's style reference, a table's header row. */
  midColor?: string
  midBold?: boolean
  /** `normAutofit`: the text was shrunk to fit, and the file records by how much. */
  fontScale: number
  lineScale: number
  nowrap: boolean
}

/** Sizes in points when no style in the whole chain names one: PowerPoint's own blank deck. */
const FALLBACK_PT: Record<TextCtx['kind'], number[]> = {
  title: [40],
  body: [24, 20, 18, 16, 16, 16, 16, 16, 16],
  other: [18],
}

const boolAttr = (node: XmlNode | undefined, name: string): boolean | undefined => {
  const v = attr(node, name)
  return v === undefined ? undefined : truthy(v)
}

function firstDefined<T>(nodes: readonly (XmlNode | undefined)[], read: (n: XmlNode) => T | undefined | null): T | undefined {
  for (const n of nodes) {
    if (!n) continue
    const v = read(n)
    if (v !== undefined && v !== null) return v
  }
  return undefined
}

function themeFont(typeface: string | undefined, theme: Theme): string | undefined {
  if (!typeface) return undefined
  if (typeface.startsWith('+mj')) return theme.major || undefined
  if (typeface.startsWith('+mn')) return theme.minor || undefined
  return typeface
}

/** A paragraph's own words, for `text`: runs and fields, a line break as a space. */
function paragraphPlain(p: XmlNode): string {
  let out = ''
  for (const el of p.children) {
    if (el.name === 'a:r' || el.name === 'a:fld') out += child(el, 'a:t')?.text ?? ''
    else if (el.name === 'a:br') out += ' '
  }
  return out.replace(/_x000[dD]_/g, '').replace(/[\u000b\n\r]+/g, ' ').replace(/\s+/g, ' ').trim()
}

function renderParagraphs(txBody: XmlNode, t: TextCtx): { html: string; hasText: boolean } {
  const { s } = t
  /** Running numbers of an auto-numbered list, by level. */
  const counters: number[] = []
  let html = ''
  let hasText = false

  for (const p of children(txBody, 'a:p')) {
    const pPr = child(p, 'a:pPr')
    const lvl = clamp(Math.floor(numAttr(pPr, 'lvl') ?? 0), 0, 8)
    const key = `a:lvl${lvl + 1}pPr`
    const near = t.near.map((l) => child(l, key))
    const far = t.far.map((l) => child(l, key))
    const pChain = [pPr, ...near, ...far]
    const nearRun = near.map((n) => child(n, 'a:defRPr'))
    const farRun = far.map((n) => child(n, 'a:defRPr'))

    const fallbackPt = FALLBACK_PT[t.kind][Math.min(lvl, FALLBACK_PT[t.kind].length - 1)]
    const sizeOf = (rPr: XmlNode | undefined) => {
      const sz = firstDefined([rPr, ...nearRun, ...farRun], (n) => numAttr(n, 'sz'))
      return clamp(((sz ?? fallbackPt * 100) / 100) * PT_TO_PX * t.fontScale, 1, 800)
    }
    const colorOfRun = (rPr: XmlNode | undefined): string => {
      const own = firstDefined([rPr, ...nearRun], (n) => colorOf(child(n, 'a:solidFill'), s))
      if (own) return cssColor(own)
      if (t.midColor) return t.midColor
      const inherited = firstDefined(farRun, (n) => colorOf(child(n, 'a:solidFill'), s))
      return cssColor(inherited ?? s.theme.colors[s.clrMap.tx1 ?? 'dk1'] ?? BLACK)
    }
    const runStyle = (rPr: XmlNode | undefined): string => {
      const all = [rPr, ...nearRun, ...farRun]
      const bold = firstDefined([rPr, ...nearRun], (n) => boolAttr(n, 'b')) ?? t.midBold ?? firstDefined(farRun, (n) => boolAttr(n, 'b')) ?? false
      const italic = firstDefined(all, (n) => boolAttr(n, 'i')) ?? false
      const underline = firstDefined(all, (n) => attr(n, 'u'))
      const strike = firstDefined(all, (n) => attr(n, 'strike'))
      const face = themeFont(firstDefined(all, (n) => attr(child(n, 'a:latin'), 'typeface')), s.theme) ?? (t.kind === 'title' ? s.theme.major : s.theme.minor)
      const cap = firstDefined(all, (n) => attr(n, 'cap'))
      const baseline = firstDefined(all, (n) => numAttr(n, 'baseline')) ?? 0
      const highlight = colorOf(child(rPr, 'a:highlight'), s)
      const lines = [underline && underline !== 'none' ? 'underline' : '', strike && strike !== 'noStrike' ? 'line-through' : ''].filter(Boolean)
      const out = [
        `font-size:${px(sizeOf(rPr) * (baseline ? 0.66 : 1))}`,
        `font-weight:${bold ? 700 : 400}`,
        `font-style:${italic ? 'italic' : 'normal'}`,
        `text-decoration:${lines.length ? lines.join(' ') : 'none'}`,
        `color:${colorOfRun(rPr)}`,
        `font-family:${fontStack(face)}`,
      ]
      if (cap === 'all') out.push('text-transform:uppercase')
      else if (cap === 'small') out.push('font-variant:small-caps')
      if (baseline) out.push(`vertical-align:${baseline > 0 ? 'super' : 'sub'}`)
      if (highlight) out.push(`background:${cssColor(highlight)}`)
      return out.join(';')
    }

    // The runs first: whether the paragraph says anything decides its bullet.
    let inner = ''
    let said = false
    let firstRunPr: XmlNode | undefined
    for (const el of p.children) {
      if (el.name === 'a:br') {
        inner += '<br>'
        continue
      }
      if (el.name !== 'a:r' && el.name !== 'a:fld') continue
      const rPr = child(el, 'a:rPr')
      let text = child(el, 'a:t')?.text ?? ''
      if (el.name === 'a:fld' && /slidenum/i.test(attr(el, 'type') ?? '')) text = String(s.index + 1)
      // PowerPoint writes a soft return inside a run as a vertical tab, and an escaped CR for a pasted one.
      text = text.replace(/_x000[dD]_/g, '')
      if (!text) continue
      if (!firstRunPr) firstRunPr = rPr
      if (text.trim()) said = true
      inner += `<span style="${runStyle(rPr)}">${esc(text).replace(/\u000b/g, '<br>')}</span>`
    }

    const basePr = firstRunPr ?? child(p, 'a:endParaRPr')
    const basePx = sizeOf(basePr)

    // Bullets: the first element of the chain that takes a position on them.
    type Bullet = { kind: 'none' } | { kind: 'char'; node: XmlNode; owner: XmlNode } | { kind: 'auto'; node: XmlNode; owner: XmlNode }
    const stated = firstDefined<Bullet>(pChain, (n) => {
      if (child(n, 'a:buNone')) return { kind: 'none' }
      const ch = child(n, 'a:buChar')
      if (ch) return { kind: 'char', node: ch, owner: n }
      const auto = child(n, 'a:buAutoNum')
      if (auto) return { kind: 'auto', node: auto, owner: n }
      return undefined
    })
    let label = ''
    if (said) {
      if (stated?.kind === 'char') label = bulletGlyph(attr(stated.node, 'char'), attr(child(stated.owner, 'a:buFont'), 'typeface'))
      else if (stated?.kind === 'auto') {
        const start = Math.floor(numAttr(stated.node, 'startAt') ?? 1)
        counters[lvl] = counters[lvl] === undefined ? start : counters[lvl] + 1
        counters.length = lvl + 1
        const type = attr(stated.node, 'type') ?? 'arabicPeriod'
        const n = counters[lvl]
        const digits = /^alphaLc/.test(type) ? alpha(n) : /^alphaUc/.test(type) ? alpha(n).toUpperCase() : /^romanLc/.test(type) ? roman(n) : /^romanUc/.test(type) ? roman(n).toUpperCase() : String(n)
        label = /ParenBoth$/.test(type) ? `(${digits})` : /ParenR$/.test(type) ? `${digits})` : /Plain$/.test(type) ? digits : `${digits}.`
      } else if (!stated && t.bulletsByDefault) label = '•'
    }
    // A paragraph that is not numbered ends the run of numbers at its level and under it.
    if (stated?.kind !== 'auto') counters.length = Math.min(counters.length, lvl)

    const marL = firstDefined(pChain, (n) => numAttr(n, 'marL'))
    const indent = firstDefined(pChain, (n) => numAttr(n, 'indent'))
    const left = (marL ?? (label ? 342900 * (lvl + 1) : 457200 * lvl)) / EMU_PER_PX
    const hang = (indent ?? (label ? -342900 : 0)) / EMU_PER_PX

    const algn = firstDefined(pChain, (n) => attr(n, 'algn'))
    const spacing = (name: string): number => {
      const node = firstDefined(pChain, (n) => child(n, name))
      const pts = numAttr(child(node, 'a:spcPts'), 'val')
      if (pts !== undefined) return (pts / 100) * PT_TO_PX
      const pct = numAttr(child(node, 'a:spcPct'), 'val')
      return pct !== undefined ? (pct / 100000) * basePx * 1.2 : 0
    }
    const lnSpc = firstDefined(pChain, (n) => child(n, 'a:lnSpc'))
    const linePts = numAttr(child(lnSpc, 'a:spcPts'), 'val')
    const linePct = numAttr(child(lnSpc, 'a:spcPct'), 'val')
    const lineHeight = linePts !== undefined ? px((linePts / 100) * PT_TO_PX) : num(clamp(((linePct ?? 100000) / 100000) * 1.2 * t.lineScale, 0.5, 6))

    const style = [
      'margin:0',
      `margin-top:${px(spacing('a:spcBef'))}`,
      `margin-bottom:${px(spacing('a:spcAft'))}`,
      `padding-left:${px(Math.max(0, left))}`,
      `text-indent:${px(hang)}`,
      `text-align:${algn === 'ctr' ? 'center' : algn === 'r' ? 'right' : algn === 'just' || algn === 'dist' ? 'justify' : 'left'}`,
      `line-height:${lineHeight}`,
      `font-size:${px(basePx)}`,
      `white-space:${t.nowrap ? 'pre' : 'pre-wrap'}`,
      'overflow-wrap:break-word',
    ]
    let bullet = ''
    if (label) {
      // The bullet is set like the line it opens, in its own colour when the list names one.
      const own = colorOf(firstDefined(pChain, (n) => child(n, 'a:buClr')), s)
      const look = runStyle(basePr).replace(/text-decoration:[^;]*/, 'text-decoration:none')
      bullet = `<span style="display:inline-block;text-indent:0;min-width:${px(Math.max(0, -hang))};${look}${own ? `;color:${cssColor(own)}` : ''}">${esc(label)}</span>`
    }
    html += `<div style="${style.join(';')}">${bullet}${inner || '<br>'}</div>`
    if (said) hasText = true
  }
  return { html, hasText }
}

/** Corners of a preset shape, or '' for one drawn square. Everything that is not round is a rectangle here. */
function radiusOf(spPr: XmlNode | undefined, prst: string, b: Box): string {
  if (prst === 'ellipse' || prst === 'flowChartConnector') return 'border-radius:50%'
  if (/^round\d?(Same|Diag)?Rect$|^roundRect$|^flowChartAlternateProcess$|^flowChartTerminator$/.test(prst)) {
    if (prst === 'flowChartTerminator') return `border-radius:${px(Math.min(b.w, b.h) / 2)}`
    const adj = descendants(path(spPr, 'a:prstGeom', 'a:avLst'), 'a:gd')[0]
    const share = Number((attr(adj, 'fmla') ?? '').replace(/^val\s+/, ''))
    return `border-radius:${px((Number.isFinite(share) && attr(adj, 'fmla') ? clamp(share, 0, 50000) / 100000 : 0.16667) * Math.min(b.w, b.h))}`
  }
  return ''
}

const isLinePreset = (prst: string) => prst === 'line' || /Connector\d?$/.test(prst)

/** A preset geometry these pages draw as the file does: a box, rounded or not, an ellipse, a line. */
const drawnPreset = (prst: string) =>
  prst === 'rect' ||
  prst === 'ellipse' ||
  prst === 'flowChartConnector' ||
  prst === 'flowChartProcess' ||
  /^round\d?(Same|Diag)?Rect$|^roundRect$|^flowChartAlternateProcess$|^flowChartTerminator$/.test(prst) ||
  isLinePreset(prst)

/** A connector, corner to corner of its box, as a thin rotated bar: the one line every rasteriser draws. */
function renderLine(shape: XmlNode, b: Box, s: SlideCtx, scale: number): string {
  const spPr = child(shape, 'p:spPr')
  const own = readStroke(child(spPr, 'a:ln'), s, scale, colorOf(path(shape, 'p:style', 'a:lnRef'), s))
  const stroke = own === 'none' ? null : (own ?? styleStroke(shape, s))
  if (!stroke) return ''
  const len = Math.hypot(b.w, b.h)
  if (len < 0.5) return ''
  let angle = (Math.atan2(b.h, b.w) * 180) / Math.PI
  if (b.flipH !== b.flipV) angle = -angle
  const style = [
    'position:absolute',
    `left:${px(b.x + b.w / 2 - len / 2)}`,
    `top:${px(b.y + b.h / 2 - stroke.width / 2)}`,
    `width:${px(len)}`,
    `height:${px(stroke.width)}`,
    `background:${stroke.color}`,
    `transform:rotate(${num(angle + b.rot, 2)}deg)`,
  ]
  return `<div style="${style.join(';')}"></div>`
}

async function renderShape(sp: XmlNode, part: Part, xf: Xform, s: SlideCtx, inherited: boolean): Promise<string> {
  const ph = placeholderOf(sp)
  // A placeholder of a master or a layout is a slot, drawn only where a slide fills it.
  if (inherited && ph) return ''
  const layoutPh = ph ? matchLayout(s.layout, ph) : undefined
  const masterPh = ph ? matchMaster(s.master, ph.type ?? placeholderOf(layoutPh ?? sp)?.type) : undefined
  const spPr = child(sp, 'p:spPr')
  const layoutPr = child(layoutPh, 'p:spPr')
  const masterPr = child(masterPh, 'p:spPr')

  const box = boxOf(child(spPr, 'a:xfrm'), xf) ?? boxOf(child(layoutPr, 'a:xfrm'), BASE_XFORM) ?? boxOf(child(masterPr, 'a:xfrm'), BASE_XFORM)
  if (!box) return ''

  const geom = [spPr, layoutPr, masterPr].find((n) => child(n, 'a:prstGeom') || child(n, 'a:custGeom'))
  const prst = attr(child(geom, 'a:prstGeom'), 'prst') ?? 'rect'
  if (isLinePreset(prst)) return renderLine(sp, box, s, xf.sx)

  let fill = await readFill(spPr, part, s)
  if (fill === undefined) fill = await readFill(layoutPr, s.layout, s)
  if (fill === undefined) fill = await readFill(masterPr, s.master, s)
  if (fill === undefined) {
    const ref = path(sp, 'p:style', 'a:fillRef')
    const c = (numAttr(ref, 'idx') ?? 0) > 0 ? colorOf(ref, s) : null
    if (c) fill = { css: cssColor(c) }
  }
  const lnRefColor = colorOf(path(sp, 'p:style', 'a:lnRef'), s)
  let stroke = readStroke(child(spPr, 'a:ln'), s, xf.sx, lnRefColor)
  if (stroke === undefined) stroke = readStroke(child(layoutPr, 'a:ln'), s, 1 / EMU_PER_PX) ?? readStroke(child(masterPr, 'a:ln'), s, 1 / EMU_PER_PX)
  if (stroke === undefined) stroke = styleStroke(sp, s)

  const txBody = child(sp, 'p:txBody')
  const bodies = [child(txBody, 'a:bodyPr'), path(layoutPh, 'p:txBody', 'a:bodyPr'), path(masterPh, 'p:txBody', 'a:bodyPr')]
  const role = ph ? placeholderRole(ph.type ?? placeholderOf(layoutPh ?? sp)?.type) : null
  const kind: TextCtx['kind'] = role === 'title' ? 'title' : role === 'body' ? 'body' : 'other'
  const fit = child(bodies[0], 'a:normAutofit')
  let text = { html: '', hasText: false }
  if (txBody) {
    const fontRef = colorOf(path(sp, 'p:style', 'a:fontRef'), s)
    text = renderParagraphs(txBody, {
      s,
      near: [child(txBody, 'a:lstStyle'), path(layoutPh, 'p:txBody', 'a:lstStyle'), path(masterPh, 'p:txBody', 'a:lstStyle')],
      far: [path(s.master?.root, 'p:txStyles', kind === 'title' ? 'p:titleStyle' : kind === 'body' ? 'p:bodyStyle' : 'p:otherStyle'), s.deck.defaultTextStyle],
      kind,
      // A subtitle is a body in every respect but this one.
      bulletsByDefault: kind === 'body' && (ph?.type ?? placeholderOf(layoutPh ?? sp)?.type) !== 'subTitle',
      midColor: fontRef ? cssColor(fontRef) : undefined,
      fontScale: clamp((numAttr(fit, 'fontScale') ?? 100000) / 100000, 0.2, 1),
      lineScale: clamp(1 - (numAttr(fit, 'lnSpcReduction') ?? 0) / 100000, 0.5, 1),
      nowrap: firstDefined(bodies, (n) => attr(n, 'wrap')) === 'none',
    })
  }

  const painted = (fill && fill !== 'none') || (stroke && stroke !== 'none')
  // An empty placeholder shows its prompt in the editor and nothing in the show.
  if (!text.hasText && !painted) return ''
  // A chevron, a star, a free-form drawn as the rectangle it is not: worth saying.
  if (painted && !inherited && (child(geom, 'a:custGeom') || !drawnPreset(prst))) s.deck.missed++

  const style = boxStyle(box)
  if (fill && fill !== 'none') style.push(`background:${fill.css}`)
  if (stroke && stroke !== 'none') style.push(`border:${px(stroke.width)} ${stroke.style} ${stroke.color}`)
  const radius = radiusOf(geom, prst, box)
  if (radius) style.push(radius)
  if (!text.hasText) return `<div style="${style.join(';')}"></div>`

  const inset = (name: string, fallback: number) => (firstDefined(bodies, (n) => numAttr(n, name)) ?? fallback) / EMU_PER_PX
  const anchor = firstDefined(bodies, (n) => attr(n, 'anchor')) ?? 't'
  /*
   * A round shape sets its text in the rectangle INSIDE the curve, not in its
   * bounding box: for an ellipse that is the inscribed one, (1 − 1/√2)/2 in
   * from each side. Without it a word in a circle starts on the circle's edge.
   */
  const round = prst === 'ellipse' || prst === 'flowChartConnector' ? 0.14645 : 0
  const [gx, gy] = [box.w * round, box.h * round]
  style.push(
    'display:flex',
    'flex-direction:column',
    `justify-content:${anchor === 'ctr' ? 'center' : anchor === 'b' ? 'flex-end' : 'flex-start'}`,
    `padding:${px(inset('tIns', 45720) + gy)} ${px(inset('rIns', 91440) + gx)} ${px(inset('bIns', 45720) + gy)} ${px(inset('lIns', 91440) + gx)}`,
  )
  return `<div style="${style.join(';')}"><div style="min-width:0">${text.html}</div></div>`
}

async function renderPicture(pic: XmlNode, part: Part, xf: Xform, s: SlideCtx, inherited: boolean): Promise<string> {
  const ph = placeholderOf(pic)
  if (inherited && ph) return ''
  const spPr = child(pic, 'p:spPr')
  const box = boxOf(child(spPr, 'a:xfrm'), xf) ?? boxOf(path(ph ? matchLayout(s.layout, ph) : undefined, 'p:spPr', 'a:xfrm'), BASE_XFORM)
  if (!box) return ''
  const blipFill = child(pic, 'p:blipFill')
  const id = attr(child(blipFill, 'a:blip'), 'r:embed')
  const url = await s.pkg.picture(id ? part.rels.get(id)?.target : null)

  const style = boxStyle(box)
  style.push('overflow:hidden')
  const flips = [box.flipH ? 'scaleX(-1)' : '', box.flipV ? 'scaleY(-1)' : ''].filter(Boolean)
  if (flips.length) {
    const at = style.findIndex((d) => d.startsWith('transform:'))
    if (at >= 0) style[at] = `${style[at]} ${flips.join(' ')}`
    else style.push(`transform:${flips.join(' ')}`)
  }
  const radius = radiusOf(spPr, attr(child(spPr, 'a:prstGeom'), 'prst') ?? 'rect', box)
  if (radius) style.push(radius)
  const stroke = readStroke(child(spPr, 'a:ln'), s, xf.sx)
  if (stroke && stroke !== 'none') style.push(`border:${px(stroke.width)} ${stroke.style} ${stroke.color}`)
  if (!url) {
    if (!inherited) s.deck.missed++
    return `<div style="${style.join(';')};background:${GREY_BOX}"></div>`
  }

  // A crop, when it is a plain one: the picture laid out larger than its box and shifted under it.
  const src = child(blipFill, 'a:srcRect')
  const side = (name: string) => (numAttr(src, name) ?? 0) / 100000
  const [l, t, r, b] = [side('l'), side('t'), side('r'), side('b')]
  const simple = src && [l, t, r, b].every((v) => v >= 0 && v < 1) && l + r < 0.95 && t + b < 0.95 && l + t + r + b > 0
  const img = simple
    ? `position:absolute;left:${px((-l * box.w) / (1 - l - r))};top:${px((-t * box.h) / (1 - t - b))};width:${px(box.w / (1 - l - r))};height:${px(box.h / (1 - t - b))};max-width:none`
    : 'display:block;width:100%;height:100%;object-fit:cover'
  return `<div style="${style.join(';')}"><img alt="" src="${url}" style="${img}"></div>`
}

/** A table: the one graphic frame that is content rather than a drawing. */
function renderSlideTable(frame: XmlNode, tbl: XmlNode, xf: Xform, s: SlideCtx): string {
  const box = boxOf(child(frame, 'p:xfrm'), xf)
  if (!box) return ''
  const tblPr = child(tbl, 'a:tblPr')
  /*
   * A table's look comes from a style the file only names by id; the styles
   * themselves are a catalogue this does not carry. Named, it is drawn as the
   * one nearly every deck uses — a header in the first accent, banded rows,
   * white rules. Unnamed, as plain cells with a faint rule, so that the grid
   * is still a grid.
   */
  const styled = !!child(tblPr, 'a:tableStyleId')
  const accent = s.theme.colors.accent1 ?? (hexToRgba(OFFICE_THEME.accent1) as Rgba)
  const headerRow = styled && truthy(attr(tblPr, 'firstRow'))
  const banded = styled && truthy(attr(tblPr, 'bandRow'))
  const cols = children(child(tbl, 'a:tblGrid'), 'a:gridCol').map((c) => (numAttr(c, 'w') ?? 0) * xf.sx)

  let rows = ''
  children(tbl, 'a:tr').forEach((tr, r) => {
    let cells = ''
    let col = 0
    for (const tc of children(tr, 'a:tc')) {
      const span = Math.max(1, Math.floor(numAttr(tc, 'gridSpan') ?? 1))
      const at = col
      col += span
      // The cells a merge swallowed are still written, empty: they are not cells of the table drawn.
      if (truthy(attr(tc, 'hMerge')) || truthy(attr(tc, 'vMerge'))) continue
      const tcPr = child(tc, 'a:tcPr')
      const header = headerRow && r === 0
      const bodyRow = headerRow ? r - 1 : r
      const own = (() => {
        if (child(tcPr, 'a:noFill')) return 'transparent'
        const c = colorOf(child(tcPr, 'a:solidFill'), s)
        return c ? cssColor(c) : null
      })()
      const background = own ?? (header ? cssColor(accent) : styled ? cssColor(tint(accent, banded && bodyRow % 2 === 0 ? 0.4 : 0.2)) : 'transparent')
      const style = [
        `background:${background}`,
        `vertical-align:${attr(tcPr, 'anchor') === 'ctr' ? 'middle' : attr(tcPr, 'anchor') === 'b' ? 'bottom' : 'top'}`,
        `padding:${px((numAttr(tcPr, 'marT') ?? 45720) / EMU_PER_PX)} ${px((numAttr(tcPr, 'marR') ?? 91440) / EMU_PER_PX)} ${px((numAttr(tcPr, 'marB') ?? 45720) / EMU_PER_PX)} ${px((numAttr(tcPr, 'marL') ?? 91440) / EMU_PER_PX)}`,
        `border:1px solid ${styled ? '#ffffff' : 'rgba(0,0,0,0.25)'}`,
        'box-sizing:border-box',
        'overflow:hidden',
      ]
      const width = cols.slice(at, at + span).reduce((a, b) => a + b, 0)
      if (width > 0) style.push(`width:${px(width)}`)
      for (const [name, css] of [['a:lnL', 'border-left'], ['a:lnR', 'border-right'], ['a:lnT', 'border-top'], ['a:lnB', 'border-bottom']] as const) {
        const edge = readStroke(child(tcPr, name), s, xf.sx)
        if (edge === 'none') style.push(`${css}:0`)
        else if (edge) style.push(`${css}:${px(edge.width)} ${edge.style} ${edge.color}`)
      }
      const txBody = child(tc, 'a:txBody')
      const text = txBody
        ? renderParagraphs(txBody, {
            s,
            near: [child(txBody, 'a:lstStyle')],
            far: [path(s.master?.root, 'p:txStyles', 'p:otherStyle'), s.deck.defaultTextStyle],
            kind: 'other',
            bulletsByDefault: false,
            midColor: header ? cssColor(s.theme.colors.lt1 ?? WHITE) : undefined,
            midBold: header ? true : undefined,
            fontScale: 1,
            lineScale: 1,
            nowrap: false,
          }).html
        : ''
      const rowSpan = Math.max(1, Math.floor(numAttr(tc, 'rowSpan') ?? 1))
      cells += `<td${span > 1 ? ` colspan="${span}"` : ''}${rowSpan > 1 ? ` rowspan="${rowSpan}"` : ''} style="${style.join(';')}">${text}</td>`
    }
    rows += `<tr style="height:${px((numAttr(tr, 'h') ?? 0) * xf.sy)}">${cells}</tr>`
  })
  const style = ['position:absolute', `left:${px(box.x)}`, `top:${px(box.y)}`, `width:${px(box.w)}`, 'border-collapse:collapse', 'table-layout:fixed']
  return `<table style="${style.join(';')}"><tbody>${rows}</tbody></table>`
}

/** A shape the author hid in the selection pane: in the file, not on the slide. */
function isHidden(el: XmlNode): boolean {
  const nv = el.children.find((c) => c.name.startsWith('p:nv'))
  return truthy(attr(child(nv, 'p:cNvPr'), 'hidden'))
}

/** Every drawable of a shape tree, in paint order. Groups are walked with their own mapping. */
async function renderTree(tree: XmlNode, part: Part, xf: Xform, s: SlideCtx, inherited: boolean, depth = 0): Promise<string> {
  if (depth > 12) return ''
  let out = ''
  for (const el of tree.children) {
    if (s.shapes >= PPTX_MAX_SHAPES) break
    if (isHidden(el)) continue
    try {
      if (el.name === 'p:sp') {
        s.shapes++
        out += await renderShape(el, part, xf, s, inherited)
      } else if (el.name === 'p:pic') {
        s.shapes++
        out += await renderPicture(el, part, xf, s, inherited)
      } else if (el.name === 'p:cxnSp') {
        s.shapes++
        const box = boxOf(path(el, 'p:spPr', 'a:xfrm'), xf)
        if (box) out += renderLine(el, box, s, xf.sx)
      } else if (el.name === 'p:grpSp') {
        out += await renderTree(el, part, groupXform(el, xf), s, inherited, depth + 1)
      } else if (el.name === 'p:graphicFrame') {
        s.shapes++
        if (inherited && placeholderOf(el)) continue
        const tbl = firstDescendant(el, 'a:tbl')
        if (tbl) out += renderSlideTable(el, tbl, xf, s)
        else {
          // A chart, a diagram, an embedded sheet: drawn by an engine this is not. Its place is kept.
          const box = boxOf(child(el, 'p:xfrm'), xf)
          if (box) {
            out += `<div style="${boxStyle(box).join(';')};background:${GREY_BOX}"></div>`
            if (!inherited) s.deck.missed++
          }
        }
      } else if (el.name === 'mc:AlternateContent') {
        // The fallback is the version written for a reader that knows less — which is this one.
        const fallback = child(el, 'mc:Fallback')
        const pick = fallback && fallback.children.length ? fallback : child(el, 'mc:Choice')
        if (pick) out += await renderTree(pick, part, xf, s, inherited, depth + 1)
      }
    } catch {
      // One shape nobody could read is one shape missing (Q1).
    }
  }
  return out
}

/** A slide's own words, in shape order — not its date, its footer or its number, which are furniture. */
function slideText(tree: XmlNode | undefined, depth = 0): string[] {
  const out: string[] = []
  if (!tree || depth > 12) return out
  for (const el of tree.children) {
    if (isHidden(el)) continue
    if (el.name === 'p:sp') {
      const role = placeholderOf(el)
      if (role && ['dt', 'ftr', 'sldNum', 'hdr'].includes(role.type ?? '')) continue
      for (const p of children(child(el, 'p:txBody'), 'a:p')) {
        const line = paragraphPlain(p)
        if (line) out.push(line)
      }
    } else if (el.name === 'p:grpSp') out.push(...slideText(el, depth + 1))
    else if (el.name === 'p:graphicFrame') {
      for (const tr of descendants(el, 'a:tr')) {
        const cells = children(tr, 'a:tc')
          .filter((tc) => !truthy(attr(tc, 'hMerge')) && !truthy(attr(tc, 'vMerge')))
          .map((tc) => children(child(tc, 'a:txBody'), 'a:p').map(paragraphPlain).filter(Boolean).join(' '))
        if (cells.some(Boolean)) out.push(cells.join(' | '))
      }
    } else if (el.name === 'mc:AlternateContent') {
      const fallback = child(el, 'mc:Fallback')
      out.push(...slideText(fallback && fallback.children.length ? fallback : child(el, 'mc:Choice'), depth + 1))
    }
  }
  return out
}

async function loadPart(pkg: OfficePackage, partPath: string | null): Promise<Part | null> {
  if (!partPath) return null
  const root = await pkg.xml(partPath)
  return root ? { path: partPath, root, rels: await pkg.rels(partPath) } : null
}

async function backgroundOf(part: Part | null, s: SlideCtx): Promise<string | null> {
  const bg = path(part?.root, 'p:cSld', 'p:bg')
  if (!bg) return null
  const fill = await readFill(child(bg, 'p:bgPr'), part, s, true)
  if (fill && fill !== 'none') return fill.css
  // A reference into the theme's background styles: the colour it carries is the one painted.
  const ref = colorOf(child(bg, 'p:bgRef'), s)
  return ref ? cssColor(ref) : null
}

const blankSlide = (deck: Deck) => htmlPage(`<div style="position:relative;width:${px(deck.width)};height:${px(deck.height)};overflow:hidden;background:#ffffff"></div>`, '#ffffff')

async function renderSlide(pkg: OfficePackage, deck: Deck, slide: Part, index: number, themes: Map<string, Theme>): Promise<string> {
  const layout = await loadPart(pkg, relOfType(slide.rels, '/slideLayout'))
  const master = await loadPart(pkg, layout ? relOfType(layout.rels, '/slideMaster') : null)
  const themePath = master ? relOfType(master.rels, '/theme') : null
  let theme = themePath ? themes.get(themePath) : undefined
  if (!theme) {
    theme = parseTheme(themePath ? await pkg.xml(themePath) : null)
    if (themePath) themes.set(themePath, theme)
  }
  // The master maps the roles; a layout or a slide may map them again for itself.
  const clrMap = { ...DEFAULT_CLR_MAP, ...(child(master?.root, 'p:clrMap')?.attrs ?? {}) }
  for (const p of [layout, slide]) Object.assign(clrMap, path(p?.root, 'p:clrMapOvr', 'a:overrideClrMapping')?.attrs ?? {})

  const s: SlideCtx = { pkg, deck, theme, clrMap, master, layout, index, shapes: 0 }
  const background = (await backgroundOf(slide, s)) ?? (await backgroundOf(layout, s)) ?? (await backgroundOf(master, s)) ?? '#ffffff'

  let shapes = ''
  const showMaster = attr(slide.root, 'showMasterSp') !== '0'
  const masterTree = path(master?.root, 'p:cSld', 'p:spTree')
  if (master && masterTree && showMaster && attr(layout?.root, 'showMasterSp') !== '0') shapes += await renderTree(masterTree, master, BASE_XFORM, s, true)
  const layoutTree = path(layout?.root, 'p:cSld', 'p:spTree')
  if (layout && layoutTree && showMaster) shapes += await renderTree(layoutTree, layout, BASE_XFORM, s, true)
  const tree = path(slide.root, 'p:cSld', 'p:spTree')
  if (tree) shapes += await renderTree(tree, slide, BASE_XFORM, s, false)

  const frame = ['position:relative', `width:${px(deck.width)}`, `height:${px(deck.height)}`, 'overflow:hidden', `background:${background}`, `font-family:${fontStack(theme.minor)}`]
  return htmlPage(`<div style="${frame.join(';')}">${shapes}</div>`, '#ffffff')
}

export async function readPptx(zip: ZipArchive, opts: { maxPages?: number } = {}): Promise<OfficeReading> {
  if (officeKindOf(zip) !== 'pptx') throw new OfficeDocError('not-office')
  const pkg = new OfficePackage(zip)
  const presPath = 'ppt/presentation.xml'
  const pres = await pkg.xml(presPath)
  if (!pres || !/presentation$/.test(pres.name)) throw new OfficeDocError('unreadable')
  const rels = await pkg.rels(presPath)

  const size = child(pres, 'p:sldSz')
  // Bounded: the size becomes a canvas, and a canvas past a few thousand pixels fails in silence.
  const deck: Deck = {
    width: Math.round(clamp((numAttr(size, 'cx') ?? 12192000) / EMU_PER_PX, 160, 4000)),
    height: Math.round(clamp((numAttr(size, 'cy') ?? 6858000) / EMU_PER_PX, 90, 4000)),
    defaultTextStyle: child(pres, 'p:defaultTextStyle'),
    missed: 0,
  }

  let slides = children(child(pres, 'p:sldIdLst'), 'p:sldId')
    .map((id) => rels.get(attr(id, 'r:id') ?? '')?.target)
    .filter((p): p is string => !!p && pkg.has(p))
  if (!slides.length) {
    // No list, or one whose links lead nowhere: the files themselves, in the order of their numbers.
    const numbered = (p: string) => Number(/slide(\d+)\.xml$/i.exec(p)?.[1] ?? 0)
    slides = pkg.paths().filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p)).sort((a, b) => numbered(a) - numbered(b))
  }
  if (!slides.length) throw new OfficeDocError('unreadable')

  const max = clamp(Math.floor(opts.maxPages ?? OFFICE_MAX_PAGES), 1, 64)
  const themes = new Map<string, Theme>()
  const rendered: OfficePage[] = []
  const texts: string[] = []
  let chars = 0
  for (let i = 0; i < slides.length && (i < max || (i < PPTX_TEXT_SLIDES && chars < OFFICE_TEXT_MAX)); i++) {
    const slide = await loadPart(pkg, slides[i])
    if (i < max) {
      let html = blankSlide(deck)
      if (slide) {
        try {
          html = await renderSlide(pkg, deck, slide, i, themes)
        } catch {
          // A slide that could not be drawn stays in its place, blank: the pages keep their numbers.
        }
      }
      rendered.push({ html, width: deck.width, height: deck.height })
    }
    const lines = slideText(path(slide?.root, 'p:cSld', 'p:spTree'))
    if (lines.length) {
      const block = lines.join('\n')
      texts.push(block)
      chars += block.length
    }
  }
  return { kind: 'pptx', pages: slides.length, rendered, text: capText(texts.join('\n\n')), pageWidth: deck.width, pageHeight: deck.height, missed: deck.missed }
}

// ---------------------------------------------------------------------------
// DOCX
//
// Honoured: the paper size and margins; styles with their inheritance, and
// headings as headings; runs with their weight, slant, lines, colour, size,
// face, highlight and position; paragraphs with their alignment, spacing,
// indents, shading and bottom rule; bulleted and numbered lists with running
// counters; tables with spans, merges, shading and rules; inline and anchored
// pictures; explicit page breaks, shown as a gap.
//
// One flowing page, because that is what the file is: Word decides where a
// page ends when it lays the text out, and nothing in the XML says where.
// ---------------------------------------------------------------------------

const TWIP_TO_PX = 1 / 15
/** Half-points, the unit of `w:sz`, to px. */
const HALF_PT_TO_PX = PT_TO_PX / 2

interface RunProps {
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
  caps?: boolean
  smallCaps?: boolean
  hidden?: boolean
  /** CSS colour; undefined is "automatic", the page's ink. */
  color?: string
  /** Half-points. */
  size?: number
  font?: string
  background?: string
  vertAlign?: 'superscript' | 'subscript'
}

interface ParaProps {
  jc?: string
  before?: number
  after?: number
  line?: number
  lineRule?: string
  left?: number
  right?: number
  firstLine?: number
  hanging?: number
  shade?: string
  borderBottom?: string
  numId?: string
  ilvl?: number
  outline?: number
  pageBreakBefore?: boolean
  /** "No space between paragraphs of the same style": what keeps the items of a list together. */
  contextual?: boolean
}

interface DocStyle {
  id: string
  name: string
  basedOn?: string
  pPr?: XmlNode
  rPr?: XmlNode
  tblPr?: XmlNode
}

interface NumLevel {
  fmt: string
  text: string
  start: number
  /** The face the label is set in: a bullet is often a letter of Symbol or Wingdings. */
  font?: string
  left?: number
  hanging?: number
}

interface DocCtx {
  pkg: OfficePackage
  rels: Map<string, Rel>
  styles: Map<string, DocStyle>
  defaultParagraphStyle: string | undefined
  defaultTableStyle: string | undefined
  /** The styles of the tables being drawn, outermost first: a table's style also sets the paragraphs in its cells. */
  tableChains: DocStyle[][]
  docRPr: XmlNode | undefined
  docPPr: XmlNode | undefined
  theme: Theme
  /** numId → its abstract list, and the starts it overrides. */
  nums: Map<string, { abstractId: string; starts: Map<number, number> }>
  abstracts: Map<string, Map<number, NumLevel>>
  hasNumbering: boolean
  /** Running numbers by abstract list — two lists made from one definition count together, as in Word. */
  counters: Map<string, number[]>
  /** Lists whose start override has been applied: it applies once, where the list begins. */
  started: Set<string>
  paragraphs: number
  text: string[]
  /** What could not be drawn faithfully (`OfficeReading.missed`). */
  missed: number
  contentWidth: number
  marginLeft: number
  marginRight: number
}

const wVal = (node: XmlNode | undefined) => attr(node, 'w:val')

/** A toggle (`w:b`, `w:i`…): present means on, unless it says off. Absent means "not stated". */
function toggle(parent: XmlNode | undefined, name: string): boolean | undefined {
  const node = child(parent, name)
  if (!node) return undefined
  const v = wVal(node)
  return !(v === '0' || v === 'false' || v === 'off' || v === 'none')
}

const HIGHLIGHTS: Record<string, string> = {
  yellow: '#ffff00',
  green: '#00ff00',
  cyan: '#00ffff',
  magenta: '#ff00ff',
  blue: '#0000ff',
  red: '#ff0000',
  darkBlue: '#000080',
  darkCyan: '#008080',
  darkGreen: '#008000',
  darkMagenta: '#800080',
  darkRed: '#800000',
  darkYellow: '#808000',
  darkGray: '#808080',
  lightGray: '#c0c0c0',
  black: '#000000',
  white: '#ffffff',
}

/** A `w:color`-like attribute as a CSS colour: hex, or the theme slot it names. `auto` is undefined. */
function wordColor(node: XmlNode | undefined, valAttr: string, theme: Theme): string | undefined {
  const hex = hexToRgba(attr(node, valAttr))
  if (hex) return cssColor(hex)
  const slot = attr(node, 'w:themeColor')
  if (!slot) return undefined
  const key = ({ text1: 'dk1', dark1: 'dk1', background1: 'lt1', light1: 'lt1', text2: 'dk2', dark2: 'dk2', background2: 'lt2', light2: 'lt2', hyperlink: 'hlink', followedHyperlink: 'folHlink' } as Record<string, string>)[slot] ?? slot
  const c = theme.colors[key]
  return c ? cssColor(c) : undefined
}

function applyRPr(into: RunProps, rPr: XmlNode | undefined, theme: Theme): void {
  if (!rPr) return
  const set = <K extends keyof RunProps>(key: K, v: RunProps[K] | undefined) => {
    if (v !== undefined) into[key] = v
  }
  set('bold', toggle(rPr, 'w:b'))
  set('italic', toggle(rPr, 'w:i'))
  set('underline', toggle(rPr, 'w:u'))
  set('strike', toggle(rPr, 'w:strike') ?? toggle(rPr, 'w:dstrike'))
  set('caps', toggle(rPr, 'w:caps'))
  set('smallCaps', toggle(rPr, 'w:smallCaps'))
  set('hidden', toggle(rPr, 'w:vanish'))
  const color = child(rPr, 'w:color')
  if (color) into.color = wVal(color) === 'auto' ? undefined : (wordColor(color, 'w:val', theme) ?? into.color)
  const sz = numAttr(child(rPr, 'w:sz'), 'w:val')
  if (sz !== undefined && sz > 0) into.size = sz
  const fonts = child(rPr, 'w:rFonts')
  if (fonts) {
    const themed = attr(fonts, 'w:asciiTheme') ?? attr(fonts, 'w:hAnsiTheme')
    const face = attr(fonts, 'w:ascii') ?? attr(fonts, 'w:hAnsi') ?? (themed ? (/^major/.test(themed) ? theme.major : theme.minor) : undefined) ?? attr(fonts, 'w:cs') ?? attr(fonts, 'w:eastAsia')
    if (face) into.font = face
  }
  const highlight = wVal(child(rPr, 'w:highlight'))
  if (highlight) into.background = highlight === 'none' ? undefined : (HIGHLIGHTS[highlight] ?? into.background)
  const shd = child(rPr, 'w:shd')
  if (shd) {
    const fill = wordColor(shd, 'w:fill', theme)
    if (fill) into.background = fill
  }
  const vert = wVal(child(rPr, 'w:vertAlign'))
  if (vert) into.vertAlign = vert === 'superscript' || vert === 'subscript' ? vert : undefined
}

function applyPPr(into: ParaProps, pPr: XmlNode | undefined, theme: Theme): void {
  if (!pPr) return
  const jc = wVal(child(pPr, 'w:jc'))
  if (jc) into.jc = jc
  const spacing = child(pPr, 'w:spacing')
  if (spacing) {
    into.before = numAttr(spacing, 'w:before') ?? into.before
    into.after = numAttr(spacing, 'w:after') ?? into.after
    into.line = numAttr(spacing, 'w:line') ?? into.line
    into.lineRule = attr(spacing, 'w:lineRule') ?? into.lineRule
  }
  const ind = child(pPr, 'w:ind')
  if (ind) {
    into.left = numAttr(ind, 'w:left') ?? numAttr(ind, 'w:start') ?? into.left
    into.right = numAttr(ind, 'w:right') ?? numAttr(ind, 'w:end') ?? into.right
    const first = numAttr(ind, 'w:firstLine')
    const hanging = numAttr(ind, 'w:hanging')
    // The two are one setting said two ways: stating either replaces whichever was inherited.
    if (first !== undefined || hanging !== undefined) {
      into.firstLine = first
      into.hanging = hanging
    }
  }
  const shd = child(pPr, 'w:shd')
  if (shd) into.shade = wordColor(shd, 'w:fill', theme) ?? into.shade
  const bottom = path(pPr, 'w:pBdr', 'w:bottom')
  if (bottom) {
    const v = wVal(bottom)
    into.borderBottom = v && v !== 'nil' && v !== 'none' ? `${px(Math.max(1, ((numAttr(bottom, 'w:sz') ?? 4) / 8) * PT_TO_PX))} solid ${wordColor(bottom, 'w:color', theme) ?? '#000000'}` : undefined
  }
  const numPr = child(pPr, 'w:numPr')
  if (numPr) {
    into.numId = wVal(child(numPr, 'w:numId')) ?? into.numId
    into.ilvl = numAttr(child(numPr, 'w:ilvl'), 'w:val') ?? into.ilvl
  }
  const outline = numAttr(child(pPr, 'w:outlineLvl'), 'w:val')
  if (outline !== undefined) into.outline = outline
  const pb = toggle(pPr, 'w:pageBreakBefore')
  if (pb !== undefined) into.pageBreakBefore = pb
  const contextual = toggle(pPr, 'w:contextualSpacing')
  if (contextual !== undefined) into.contextual = contextual
}

/** A style and the ones it is based on, root first. Bounded, and a cycle ends where it closes. */
function styleChain(c: DocCtx, id: string | undefined): DocStyle[] {
  const out: DocStyle[] = []
  const seen = new Set<string>()
  let at = id
  while (at && !seen.has(at) && out.length < 24) {
    seen.add(at)
    const style = c.styles.get(at)
    if (!style) break
    out.unshift(style)
    at = style.basedOn
  }
  return out
}

/**
 * Which heading a style is, 1 to 6, or 0. By its NAME — "heading 2" in every
 * language's Word, whatever the id was translated to ("Titre2") — and "Title"
 * is the document's own, a first-level heading here.
 */
function headingLevel(chain: DocStyle[], outline: number | undefined, styleId: string | undefined): number {
  // With no styles part the id is all there is to read: "Heading1" still says what it is.
  const labels = chain.length ? chain.map((s) => [s.name, s.id]).reverse() : styleId ? [[styleId, styleId]] : []
  for (const [name, id] of labels) {
    const m = /(?:heading|titre|überschrift|ueberschrift|título|titulo|titolo|kop)\s*([1-9])\b/.exec(`${name} ${id}`.toLowerCase())
    if (m) return Math.min(6, Number(m[1]))
    if (/^(title|titre|titel|título|titolo)$/.test(name.toLowerCase().trim())) return 1
  }
  return outline !== undefined && outline >= 0 && outline < 9 ? Math.min(6, outline + 1) : 0
}

/** Sizes in half-points for a heading whose style names none — a file with no styles part at all. */
const HEADING_FALLBACK = [0, 40, 32, 28, 24, 22, 22]

function runCss(p: RunProps, fallbackSize: number): string {
  const lines = [p.underline ? 'underline' : '', p.strike ? 'line-through' : ''].filter(Boolean)
  const out = [
    `font-size:${px((p.size ?? fallbackSize) * HALF_PT_TO_PX * (p.vertAlign ? 0.66 : 1))}`,
    `font-weight:${p.bold ? 700 : 400}`,
    `font-style:${p.italic ? 'italic' : 'normal'}`,
    `text-decoration:${lines.length ? lines.join(' ') : 'none'}`,
    `color:${p.color ?? '#000000'}`,
    `font-family:${fontStack(p.font)}`,
  ]
  if (p.caps) out.push('text-transform:uppercase')
  else if (p.smallCaps) out.push('font-variant:small-caps')
  if (p.background) out.push(`background:${p.background}`)
  if (p.vertAlign) out.push(`vertical-align:${p.vertAlign === 'superscript' ? 'super' : 'sub'}`)
  return out.join(';')
}

const PAGE_GAP = (c: DocCtx) =>
  `<span style="display:block;height:32px;margin:24px ${px(-c.marginRight)} 24px ${px(-c.marginLeft)};background:#e5e5e5;text-indent:0"></span>`

function lengthPx(raw: string | undefined): number | undefined {
  const m = /^\s*(-?[\d.]+)\s*(pt|px|in|cm|mm)?\s*$/.exec(raw ?? '')
  if (!m) return undefined
  const v = Number(m[1])
  if (!Number.isFinite(v)) return undefined
  return m[2] === 'in' ? v * 96 : m[2] === 'cm' ? (v * 96) / 2.54 : m[2] === 'mm' ? (v * 96) / 25.4 : m[2] === 'px' ? v : v * PT_TO_PX
}

/** A drawing in a run: a picture, a text box, or the place of something nobody here can draw. */
async function drawingHtml(drawing: XmlNode, c: DocCtx, depth: number): Promise<string> {
  const frame = child(drawing, 'wp:inline') ?? child(drawing, 'wp:anchor')
  const extent = child(frame, 'wp:extent')
  const w = clamp((numAttr(extent, 'cx') ?? 0) / EMU_PER_PX, 0, 4000)
  const h = clamp((numAttr(extent, 'cy') ?? 0) / EMU_PER_PX, 0, 8000)

  // Where an anchored one sits: beside the text it is wrapped by, or on a line of its own.
  let place = 'vertical-align:bottom'
  if (frame?.name === 'wp:anchor') {
    const align = path(frame, 'wp:positionH', 'wp:align')?.text.trim()
    const offset = Number(path(frame, 'wp:positionH', 'wp:posOffset')?.text ?? 0) / EMU_PER_PX
    const right = align === 'right' || align === 'outside' || (!align && offset + w / 2 > c.contentWidth / 2)
    if (child(frame, 'wp:wrapSquare') || child(frame, 'wp:wrapTight') || child(frame, 'wp:wrapThrough')) {
      place = align === 'center' ? 'display:block;margin:8px auto' : right ? 'float:right;margin:4px 0 8px 14px' : 'float:left;margin:4px 14px 8px 0'
    } else place = `display:block;margin:8px ${align === 'center' ? 'auto' : right ? '0 8px auto' : 'auto 8px 0'}`
  }
  const size = `${w > 0 ? `width:${px(w)};` : ''}${h > 0 ? `height:${px(h)};` : ''}max-width:100%`

  const blip = firstDescendant(drawing, 'a:blip')
  if (blip) {
    const id = attr(blip, 'r:embed')
    const url = await c.pkg.picture(id ? c.rels.get(id)?.target : null)
    if (url) return `<img alt="" src="${url}" style="${size};${place}">`
    c.missed++
    return `<span style="display:inline-block;${size};background:${GREY_BOX};${place}"></span>`
  }
  const box = firstDescendant(drawing, 'w:txbxContent')
  if (box) {
    const inner = await renderBlocks(box.children, c, depth + 1)
    return `<span style="display:inline-block;box-sizing:border-box;${w > 0 ? `width:${px(w)};` : ''}max-width:100%;text-indent:0;text-align:left;vertical-align:top;${place}">${inner}</span>`
  }
  // A chart or a diagram keeps its place; a decorative line or rectangle is let go.
  const uri = attr(firstDescendant(drawing, 'a:graphicData'), 'uri') ?? ''
  if (!(/chart|diagram/i.test(uri) && w > 0 && h > 0)) return ''
  c.missed++
  return `<span style="display:inline-block;${size};background:${GREY_BOX};${place}"></span>`
}

async function pictHtml(pict: XmlNode, c: DocCtx, depth: number): Promise<string> {
  const data = firstDescendant(pict, 'v:imagedata')
  if (data) {
    const style = attr(firstDescendant(pict, 'v:shape'), 'style') ?? ''
    const w = lengthPx(/(?:^|;)\s*width:([^;]+)/.exec(style)?.[1])
    const h = lengthPx(/(?:^|;)\s*height:([^;]+)/.exec(style)?.[1])
    const size = `${w ? `width:${px(clamp(w, 0, 4000))};` : ''}${h ? `height:${px(clamp(h, 0, 8000))};` : ''}max-width:100%;vertical-align:bottom`
    const id = attr(data, 'r:id')
    const url = await c.pkg.picture(id ? c.rels.get(id)?.target : null)
    if (!url) c.missed++
    return url ? `<img alt="" src="${url}" style="${size}">` : `<span style="display:inline-block;${size};background:${GREY_BOX}"></span>`
  }
  const box = firstDescendant(pict, 'w:txbxContent')
  return box ? `<span style="display:inline-block;max-width:100%;text-indent:0;vertical-align:top">${await renderBlocks(box.children, c, depth + 1)}</span>` : ''
}

interface Inline {
  html: string
  text: string
}

/** The runs of a paragraph — and of whatever wraps runs: a link, a tracked insertion, a content control. */
async function renderInline(nodes: XmlNode[], c: DocCtx, base: RunProps, baseCss: string, fallbackSize: number, depth: number): Promise<Inline> {
  const out: Inline = { html: '', text: '' }
  if (depth > 12) return out
  for (const el of nodes) {
    if (el.name === 'w:r') {
      const rPr = child(el, 'w:rPr')
      const props: RunProps = { ...base }
      for (const style of styleChain(c, wVal(child(rPr, 'w:rStyle')))) applyRPr(props, style.rPr, c.theme)
      applyRPr(props, rPr, c.theme)
      if (props.hidden) continue
      const css = runCss(props, fallbackSize)
      let html = ''
      for (const part of el.children) {
        if (part.name === 'w:t') {
          html += esc(part.text)
          out.text += part.text
        } else if (part.name === 'w:tab') {
          html += '<span style="display:inline-block;width:48px;text-indent:0"></span>'
          out.text += '\t'
        } else if (part.name === 'w:br' || part.name === 'w:cr') {
          html += attr(part, 'w:type') === 'page' ? PAGE_GAP(c) : '<br>'
          out.text += '\n'
        } else if (part.name === 'w:noBreakHyphen') {
          html += '-'
          out.text += '-'
        } else if (part.name === 'w:drawing') html += await drawingHtml(part, c, depth)
        else if (part.name === 'w:pict') html += await pictHtml(part, c, depth)
        else if (part.name === 'mc:AlternateContent') {
          // The drawing first: it is the one read here. The fallback repeats it in an older grammar.
          const pick = child(part, 'mc:Choice') ?? child(part, 'mc:Fallback')
          for (const inner of pick?.children ?? []) {
            if (inner.name === 'w:drawing') html += await drawingHtml(inner, c, depth)
            else if (inner.name === 'w:pict') html += await pictHtml(inner, c, depth)
          }
        }
      }
      // A run that looks like its paragraph needs no element of its own: most of a document is such runs.
      if (html) out.html += css === baseCss ? html : `<span style="${css}">${html}</span>`
    } else if (['w:hyperlink', 'w:ins', 'w:moveTo', 'w:smartTag', 'w:fldSimple', 'w:sdtContent', 'w:dir', 'w:bdo'].includes(el.name)) {
      const inner = await renderInline(el.children, c, base, baseCss, fallbackSize, depth + 1)
      out.html += inner.html
      out.text += inner.text
    } else if (el.name === 'w:sdt') {
      const inner = await renderInline(child(el, 'w:sdtContent')?.children ?? [], c, base, baseCss, fallbackSize, depth + 1)
      out.html += inner.html
      out.text += inner.text
    }
  }
  return out
}

function formatNumber(n: number, fmt: string): string {
  switch (fmt) {
    case 'lowerLetter':
      return alpha(n)
    case 'upperLetter':
      return alpha(n).toUpperCase()
    case 'lowerRoman':
      return roman(n)
    case 'upperRoman':
      return roman(n).toUpperCase()
    case 'decimalZero':
      return String(n).padStart(2, '0')
    case 'none':
      return ''
    default:
      return String(n)
  }
}

/** The label of a list paragraph ("•", "2.", "1.3"), counting as it goes, and the level it was read from. */
function listLabel(c: DocCtx, numId: string, ilvl: number): { label: string; level: NumLevel | undefined } {
  // A file with no numbering part still marks its list paragraphs: a bullet says "list" without inventing a number.
  if (!c.hasNumbering) return { label: '•', level: undefined }
  const numDef = c.nums.get(numId)
  const levels = numDef ? c.abstracts.get(numDef.abstractId) : undefined
  const level = levels?.get(ilvl)
  if (!numDef || !levels || !level) return { label: '•', level: undefined }
  const counters = c.counters.get(numDef.abstractId) ?? []
  c.counters.set(numDef.abstractId, counters)
  const startKey = `${numId}:${ilvl}`
  const override = numDef.starts.get(ilvl)
  if (override !== undefined && !c.started.has(startKey)) {
    c.started.add(startKey)
    counters[ilvl] = override
  } else counters[ilvl] = counters[ilvl] === undefined ? level.start : counters[ilvl] + 1
  counters.length = ilvl + 1
  // A level reached without its parents having counted starts them where they start.
  for (let i = 0; i < ilvl; i++) if (counters[i] === undefined) counters[i] = levels.get(i)?.start ?? 1
  // Word's second-level bullet is the letter "o" of Courier New: a ring, not a letter.
  if (level.fmt === 'bullet') return { label: level.text === 'o' ? '◦' : bulletGlyph(level.text, level.font), level }
  const label = level.text.replace(/%([1-9])/g, (_m, d: string) => {
    const at = Number(d) - 1
    return formatNumber(counters[at] ?? 1, levels.get(at)?.fmt ?? 'decimal')
  })
  return { label, level }
}

/** The style a block is set in, when it is a paragraph: what "the same style" means to contextual spacing. */
function paragraphStyleId(node: XmlNode | undefined, c: DocCtx): string | null {
  return node?.name === 'w:p' ? (wVal(path(node, 'w:pPr', 'w:pStyle')) ?? c.defaultParagraphStyle ?? '') : null
}

async function renderDocParagraph(p: XmlNode, c: DocCtx, depth: number, around: { prev: string | null; next: string | null }): Promise<string> {
  const pPr = child(p, 'w:pPr')
  const chain = styleChain(c, wVal(child(pPr, 'w:pStyle')) ?? c.defaultParagraphStyle)
  const pp: ParaProps = {}
  const rp: RunProps = {}
  applyPPr(pp, c.docPPr, c.theme)
  applyRPr(rp, c.docRPr, c.theme)
  /*
   * A table's style sets the paragraphs of its cells — "Table Grid" is where
   * the eight points after every paragraph stop, which is the difference
   * between a table and a column of cards. Under the paragraph's own style,
   * which still wins where it speaks.
   */
  for (const tableChain of c.tableChains) {
    for (const style of tableChain) {
      applyPPr(pp, style.pPr, c.theme)
      applyRPr(rp, style.rPr, c.theme)
    }
  }
  for (const style of chain) {
    applyPPr(pp, style.pPr, c.theme)
    applyRPr(rp, style.rPr, c.theme)
  }
  applyPPr(pp, pPr, c.theme)

  const level = headingLevel(chain, pp.outline, wVal(child(pPr, 'w:pStyle')))
  // A heading whose style names no size — or a file with no styles part at all —
  // still reads as one: its level's size, and bold where nothing said otherwise.
  const unsized = level > 0 && !chain.some((s) => child(s.rPr, 'w:sz'))
  const baseProps: RunProps = unsized ? { ...rp, size: HEADING_FALLBACK[level], bold: rp.bold ?? (chain.length ? undefined : true) } : rp
  const fallbackSize = 22
  const baseCss = runCss(baseProps, fallbackSize)

  let label = ''
  let listLevel: NumLevel | undefined
  if (pp.numId && pp.numId !== '0') {
    const got = listLabel(c, pp.numId, clamp(Math.floor(pp.ilvl ?? 0), 0, 8))
    label = got.label
    listLevel = got.level
  }
  const inline = await renderInline(p.children, c, baseProps, baseCss, fallbackSize, depth)

  const ilvl = clamp(Math.floor(pp.ilvl ?? 0), 0, 8)
  const directInd = child(pPr, 'w:ind')
  // A list's own indent is its level's, unless the paragraph states one.
  const leftTw = label ? ((directInd ? pp.left : undefined) ?? listLevel?.left ?? pp.left ?? 720 * (ilvl + 1)) : (pp.left ?? 0)
  const hangTw = label ? ((directInd ? pp.hanging : undefined) ?? listLevel?.hanging ?? pp.hanging ?? 360) : (pp.hanging ?? 0)
  const firstTw = label ? 0 : (pp.firstLine ?? 0)

  const jc = pp.jc
  const own = paragraphStyleId(p, c)
  const before = pp.contextual && around.prev === own ? 0 : (pp.before ?? 0)
  const after = pp.contextual && around.next === own ? 0 : (pp.after ?? 0)
  const style = [
    // The indents are MARGINS: Word draws a paragraph's shading and its rule between them, not across the page.
    `margin:${px(before * TWIP_TO_PX)} ${px(Math.max(0, (pp.right ?? 0) * TWIP_TO_PX))} ${px(after * TWIP_TO_PX)} ${px(Math.max(0, leftTw * TWIP_TO_PX))}`,
    `text-indent:${px((firstTw - hangTw) * TWIP_TO_PX)}`,
    `text-align:${jc === 'center' ? 'center' : jc === 'right' || jc === 'end' ? 'right' : jc === 'both' || jc === 'distribute' ? 'justify' : 'left'}`,
    // "Single" is the face's own line, which is about a fifth more than its size.
    `line-height:${pp.line && pp.lineRule && pp.lineRule !== 'auto' ? px(pp.line * TWIP_TO_PX) : num(clamp(((pp.line ?? 240) / 240) * 1.2, 0.6, 6))}`,
    'white-space:pre-wrap',
    'overflow-wrap:break-word',
    baseCss,
  ]
  if (pp.shade) style.push(`background:${pp.shade}`)
  if (pp.borderBottom) style.push(`border-bottom:${pp.borderBottom}`, 'padding-bottom:1px')

  const bullet = label ? `<span style="display:inline-block;text-indent:0;min-width:${px(Math.max(0, hangTw * TWIP_TO_PX))}">${esc(label)}</span>` : ''
  const said = inline.text.replace(/\s+/g, ' ').trim()
  if (said || label) c.text.push(label && said ? `${label} ${said}` : said)
  const tag = level ? `h${level}` : 'div'
  const gap = pp.pageBreakBefore ? PAGE_GAP(c).replace('<span', '<div').replace('</span>', '</div>') : ''
  return `${gap}<${tag} style="${style.join(';')}">${bullet}${inline.html || '<br>'}</${tag}>`
}

function borderDeclared(borders: XmlNode | undefined): boolean {
  return !!borders && borders.children.some((b) => {
    const v = wVal(b)
    return !!v && v !== 'nil' && v !== 'none'
  })
}

async function renderDocTable(tbl: XmlNode, c: DocCtx, depth: number): Promise<string> {
  const tblPr = child(tbl, 'w:tblPr')
  const chain = styleChain(c, wVal(child(tblPr, 'w:tblStyle')) ?? c.defaultTableStyle)
  // "Table Grid", the commonest look there is, states its rules in the STYLE and nothing on the table.
  const ruled = borderDeclared(child(tblPr, 'w:tblBorders')) || chain.some((s) => borderDeclared(child(s.tblPr, 'w:tblBorders')))
  const ruleColor = (() => {
    const from = child(tblPr, 'w:tblBorders') ?? chain.map((s) => child(s.tblPr, 'w:tblBorders')).filter(isNode).pop()
    return firstDefined(from?.children ?? [], (b) => wordColor(b, 'w:color', c.theme)) ?? '#000000'
  })()
  const grid = children(child(tbl, 'w:tblGrid'), 'w:gridCol').map((g) => (numAttr(g, 'w:w') ?? 0) * TWIP_TO_PX)
  const rows = children(tbl, 'w:tr')

  // Each row's cells with the grid column they start at: a vertical merge is told apart by column, not by position.
  const laid = rows.map((tr) => {
    let col = Math.max(0, Math.floor(numAttr(path(tr, 'w:trPr', 'w:gridBefore'), 'w:val') ?? 0))
    return children(tr, 'w:tc').map((tc) => {
      const tcPr = child(tc, 'w:tcPr')
      const span = Math.max(1, Math.floor(numAttr(child(tcPr, 'w:gridSpan'), 'w:val') ?? 1))
      const merge = child(tcPr, 'w:vMerge')
      const cell = { tc, tcPr, col, span, merge: merge ? (wVal(merge) === 'restart' ? 'start' : 'continue') : 'none' }
      col += span
      return cell
    })
  })

  let body = ''
  for (let r = 0; r < laid.length; r++) {
    let cells = ''
    /** This row's cells, as words: one line of `text`, cell by cell. */
    const rowTexts: string[] = []
    for (const cell of laid[r]) {
      if (cell.merge === 'continue') continue
      let rowSpan = 1
      if (cell.merge === 'start') {
        while (r + rowSpan < laid.length && laid[r + rowSpan].some((x) => x.col === cell.col && x.merge === 'continue')) rowSpan++
      }
      const width = grid.slice(cell.col, cell.col + cell.span).reduce((a, b) => a + b, 0) || (numAttr(child(cell.tcPr, 'w:tcW'), 'w:w') ?? 0) * (attr(child(cell.tcPr, 'w:tcW'), 'w:type') === 'dxa' ? TWIP_TO_PX : 0)
      const vAlign = wVal(child(cell.tcPr, 'w:vAlign'))
      const style = ['padding:0 7px', `vertical-align:${vAlign === 'center' ? 'middle' : vAlign === 'bottom' ? 'bottom' : 'top'}`, 'box-sizing:border-box']
      if (width > 0) style.push(`width:${px(width)}`)
      const fill = wordColor(child(cell.tcPr, 'w:shd'), 'w:fill', c.theme)
      if (fill) style.push(`background:${fill}`)
      if (ruled) style.push(`border:1px solid ${ruleColor}`)
      else {
        for (const edge of child(cell.tcPr, 'w:tcBorders')?.children ?? []) {
          const side = edge.name.replace(/^w:/, '').replace('start', 'left').replace('end', 'right')
          const v = wVal(edge)
          if (['top', 'left', 'bottom', 'right'].includes(side) && v && v !== 'nil' && v !== 'none') style.push(`border-${side}:1px solid ${wordColor(edge, 'w:color', c.theme) ?? '#000000'}`)
        }
      }
      const before = c.text.length
      c.tableChains.push(chain)
      let inner = ''
      try {
        inner = await renderBlocks(cell.tc.children, c, depth + 1)
      } finally {
        c.tableChains.pop()
      }
      // The cell's words leave the running list and come back as one cell of a row.
      const said = c.text.splice(before).join(' ')
      cells += `<td${cell.span > 1 ? ` colspan="${cell.span}"` : ''}${rowSpan > 1 ? ` rowspan="${rowSpan}"` : ''} style="${style.join(';')}">${inner}</td>`
      rowTexts.push(said)
    }
    if (rowTexts.some(Boolean)) c.text.push(rowTexts.join(' | '))
    body += `<tr>${cells}</tr>`
  }
  const total = grid.reduce((a, b) => a + b, 0)
  const style = ['border-collapse:collapse', 'max-width:100%', total > 0 ? `width:${px(total)}` : 'width:100%', `margin:${wVal(child(tblPr, 'w:jc')) === 'center' ? '0 auto' : '0'}`]
  return `<table style="${style.join(';')}"><tbody>${body}</tbody></table>`
}

async function renderBlocks(nodes: XmlNode[], c: DocCtx, depth: number): Promise<string> {
  let out = ''
  if (depth > 8) return out
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i]
    if (c.paragraphs >= DOCX_MAX_PARAGRAPHS) break
    try {
      if (el.name === 'w:p') {
        c.paragraphs++
        out += await renderDocParagraph(el, c, depth, { prev: paragraphStyleId(nodes[i - 1], c), next: paragraphStyleId(nodes[i + 1], c) })
      } else if (el.name === 'w:tbl') out += await renderDocTable(el, c, depth)
      else if (el.name === 'w:sdt') out += await renderBlocks(child(el, 'w:sdtContent')?.children ?? [], c, depth + 1)
      else if (el.name === 'w:ins' || el.name === 'w:customXml' || el.name === 'w:smartTag') out += await renderBlocks(el.children, c, depth + 1)
    } catch {
      // One paragraph nobody could read is one paragraph missing (Q1).
    }
  }
  return out
}

function readStyles(root: XmlNode | null, c: DocCtx): void {
  const defaults = child(root, 'w:docDefaults')
  c.docRPr = path(defaults, 'w:rPrDefault', 'w:rPr')
  c.docPPr = path(defaults, 'w:pPrDefault', 'w:pPr')
  for (const s of children(root, 'w:style')) {
    const id = attr(s, 'w:styleId')
    if (!id) continue
    c.styles.set(id, { id, name: wVal(child(s, 'w:name')) ?? id, basedOn: wVal(child(s, 'w:basedOn')), pPr: child(s, 'w:pPr'), rPr: child(s, 'w:rPr'), tblPr: child(s, 'w:tblPr') })
    if (attr(s, 'w:type') === 'paragraph' && truthy(attr(s, 'w:default'))) c.defaultParagraphStyle = id
    if (attr(s, 'w:type') === 'table' && truthy(attr(s, 'w:default'))) c.defaultTableStyle = id
  }
}

function readNumbering(root: XmlNode | null, c: DocCtx): void {
  if (!root) return
  c.hasNumbering = true
  for (const a of children(root, 'w:abstractNum')) {
    const id = attr(a, 'w:abstractNumId')
    if (id === undefined) continue
    const levels = new Map<number, NumLevel>()
    for (const lvl of children(a, 'w:lvl')) {
      const ind = path(lvl, 'w:pPr', 'w:ind')
      levels.set(Math.floor(numAttr(lvl, 'w:ilvl') ?? 0), {
        fmt: wVal(child(lvl, 'w:numFmt')) ?? 'decimal',
        text: wVal(child(lvl, 'w:lvlText')) ?? '',
        start: Math.floor(numAttr(child(lvl, 'w:start'), 'w:val') ?? 1),
        font: attr(path(lvl, 'w:rPr', 'w:rFonts'), 'w:ascii') ?? attr(path(lvl, 'w:rPr', 'w:rFonts'), 'w:hAnsi'),
        left: numAttr(ind, 'w:left') ?? numAttr(ind, 'w:start'),
        hanging: numAttr(ind, 'w:hanging'),
      })
    }
    c.abstracts.set(id, levels)
  }
  for (const n of children(root, 'w:num')) {
    const id = attr(n, 'w:numId')
    const abstractId = wVal(child(n, 'w:abstractNumId'))
    if (id === undefined || abstractId === undefined) continue
    const starts = new Map<number, number>()
    for (const o of children(n, 'w:lvlOverride')) {
      const start = numAttr(child(o, 'w:startOverride'), 'w:val')
      if (start !== undefined) starts.set(Math.floor(numAttr(o, 'w:ilvl') ?? 0), Math.floor(start))
    }
    c.nums.set(id, { abstractId, starts })
  }
}

export async function readDocx(zip: ZipArchive): Promise<OfficeReading> {
  if (officeKindOf(zip) !== 'docx') throw new OfficeDocError('not-office')
  const pkg = new OfficePackage(zip)
  const docPath = 'word/document.xml'
  const doc = await pkg.xml(docPath)
  const body = child(doc, 'w:body')
  if (!doc || !body) throw new OfficeDocError('unreadable')
  const rels = await pkg.rels(docPath)

  // The LAST section's page: it is the one the document ends on, and for a file of one section, the only one.
  const sections = children(body, 'w:sectPr')
  const sect = sections[sections.length - 1] ?? descendants(body, 'w:sectPr').pop()
  const pgSz = child(sect, 'w:pgSz')
  const pgMar = child(sect, 'w:pgMar')
  const pageWidth = Math.round(clamp((numAttr(pgSz, 'w:w') ?? 11906) * TWIP_TO_PX, 200, 4000))
  const pageHeight = Math.round(clamp((numAttr(pgSz, 'w:h') ?? 16838) * TWIP_TO_PX, 200, 6000))
  const margin = (name: string) => clamp((numAttr(pgMar, name) ?? 1440) * TWIP_TO_PX, 0, pageWidth / 3)
  const [top, right, bottom, left] = [margin('w:top'), margin('w:right'), margin('w:bottom'), margin('w:left')]

  const c: DocCtx = {
    pkg,
    rels,
    styles: new Map(),
    defaultParagraphStyle: undefined,
    defaultTableStyle: undefined,
    tableChains: [],
    docRPr: undefined,
    docPPr: undefined,
    theme: parseTheme(await pkg.xml(relOfType(rels, '/theme') ?? 'word/theme/theme1.xml')),
    nums: new Map(),
    abstracts: new Map(),
    hasNumbering: false,
    counters: new Map(),
    started: new Set(),
    paragraphs: 0,
    text: [],
    missed: 0,
    contentWidth: pageWidth - left - right,
    marginLeft: left,
    marginRight: right,
  }
  readStyles(await pkg.xml(relOfType(rels, '/styles') ?? 'word/styles.xml'), c)
  readNumbering(await pkg.xml(relOfType(rels, '/numbering') ?? 'word/numbering.xml'), c)

  const base: RunProps = {}
  applyRPr(base, c.docRPr, c.theme)
  const content = await renderBlocks(body.children, c, 0)
  const sheet = [
    'box-sizing:border-box',
    `width:${px(pageWidth)}`,
    // A one-page letter is photographed as a sheet, not as a strip the height of its three lines.
    `min-height:${px(pageHeight)}`,
    `padding:${px(top)} ${px(right)} ${px(bottom)} ${px(left)}`,
    'background:#ffffff',
    'overflow:hidden',
    runCss(base, 22),
    'line-height:1.2',
  ]
  const html = htmlPage(`<div style="${sheet.join(';')}">${content}</div>`, '#ffffff')
  return { kind: 'docx', pages: 1, rendered: [{ html, width: pageWidth, height: 0 }], text: capText(c.text.join('\n')), pageWidth, pageHeight, missed: c.missed }
}
