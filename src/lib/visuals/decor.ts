/**
 * A visual's DECOR: the one thing in a `<Visual>` the model draws itself —
 * ornaments under the diagram (a burst behind the star, a hand-drawn underline,
 * scattered dots, a wave), as SVG markup in a 0–100 box stretched to the
 * visual. Decided with the user (plans/visuels.md, lot 6): allowed everywhere,
 * printed documents included.
 *
 * G1 says the model never draws a visual; G5 says what it may draw instead,
 * and this file is how that is held:
 *
 *  - an ALLOW-LIST, not a block-list: nine shapes, groups and gradients, a
 *    closed set of attributes, colours that are hexes (snapped to the visual's
 *    own palette), `url(#id)` only to a gradient of the same decor. No text, no
 *    image, no `use`, no `foreignObject`, no style, no event, no animation;
 *  - a size: at most `DECOR_MAX_ELEMENTS` elements and `DECOR_MAX_CHARS` of
 *    markup — a decor is a few strokes, not an illustration;
 *  - the layout masks it away around every box and every word, so it can never
 *    lower the contrast the layout measured (snippets/Visual.ts).
 *
 * `cleanVisualDecor` is SELF-CONTAINED on purpose: the snippet receives its
 * source (`.toString()`), so the preview frame and this module run the same
 * function — no import, no module constant, no backtick inside it.
 */

export const DECOR_MAX_ELEMENTS = 80
export const DECOR_MAX_CHARS = 8000
/**
 * The model's own DRAWINGS — `motifs` (one group per item) and `scene` (a
 * plate of its own) — go through the same allow-list with a larger budget: they
 * are illustrations at the level of the plates, not a few strokes.
 */
export const ART_LIMITS = { motifs: { elements: 900, chars: 90000 }, scene: { elements: 500, chars: 50000 } } as const

export interface DecorResult {
  /** The markup kept, rebuilt from what passed: never the input as it came. */
  svg: string
  /** How many elements or attributes were refused. Zero means the decor came through whole. */
  dropped: number
}

/**
 * The decor as Mocky will draw it. `palette` is the visual's own colours
 * (`colors`, `ink`, `ground`): every colour the decor names is replaced by the
 * nearest of them, so an ornament cannot bring a hue the page does not have.
 */
export function cleanVisualDecor(raw: unknown, palette?: readonly string[], limits?: { elements: number; chars: number }): DecorResult {
  var ELEMENTS: Record<string, number> = { path: 1, circle: 1, ellipse: 1, rect: 1, line: 1, polyline: 1, polygon: 1, g: 2, defs: 2, lineargradient: 2, radialgradient: 2, stop: 1 }
  var CASE: Record<string, string> = { lineargradient: 'linearGradient', radialgradient: 'radialGradient' }
  var NUMERIC: Record<string, number> = { 'stroke-miterlimit': 1, cx: 1, cy: 1, r: 1, rx: 1, ry: 1, x: 1, y: 1, x1: 1, y1: 1, x2: 1, y2: 1, width: 1, height: 1, fx: 1, fy: 1, opacity: 1, 'fill-opacity': 1, 'stroke-opacity': 1, 'stop-opacity': 1, 'stroke-width': 1, offset: 1 }
  var COLOURS: Record<string, number> = { fill: 1, stroke: 1, 'stop-color': 1 }
  var WORDS: Record<string, Record<string, number>> = {
    'stroke-linecap': { butt: 1, round: 1, square: 1 },
    'stroke-linejoin': { miter: 1, round: 1, bevel: 1 },
    gradientUnits: { userSpaceOnUse: 1, objectBoundingBox: 1 },
    'fill-rule': { nonzero: 1, evenodd: 1 },
    'clip-rule': { nonzero: 1, evenodd: 1 },
  }
  var MAX_ELEMENTS = limits && limits.elements > 0 ? limits.elements : 80, MAX_CHARS = limits && limits.chars > 0 ? limits.chars : 8000
  var dropped = 0
  var text = typeof raw === 'string' ? raw : ''
  if (!text) return { svg: '', dropped: raw == null || raw === '' ? 0 : 1 }
  if (text.length > MAX_CHARS * 2) { text = text.slice(0, MAX_CHARS * 2); dropped++ }

  var rgbOf = function (hex: string) {
    var h = hex.replace('#', '')
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2)
    var n = parseInt(h, 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  var pal = (palette || []).filter(function (c) { return typeof c === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c) })
  var snap = function (hex: string) {
    if (!pal.length) return hex.toLowerCase()
    var a = rgbOf(hex), best = pal[0], bd = Infinity
    for (var i = 0; i < pal.length; i++) {
      var b = rgbOf(pal[i]), d = (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2])
      if (d < bd) { bd = d; best = pal[i] }
    }
    return best.toLowerCase()
  }
  var cleanValue = function (name: string, value: string): string | null {
    var v = value.trim()
    if (!v || v.length > 2000) return null
    if (/[<>&\\]|javascript|expression|data:|@import/i.test(v)) return null
    if (name === 'd') return /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s+-]+$/.test(v) ? v : null
    if (name === 'points') return /^[0-9eE.,\s+-]+$/.test(v) ? v : null
    if (name === 'id') return /^[A-Za-z][A-Za-z0-9_-]{0,30}$/.test(v) ? v : null
    if (name === 'transform' || name === 'gradientTransform') return /^((translate|rotate|scale|skewX|skewY|matrix)\([0-9eE.,\s+-]*\)\s*)+$/.test(v) ? v : null
    if (name === 'stroke-dasharray') return /^[0-9.,\s]+$/.test(v) ? v : null
    if (NUMERIC[name]) return /^-?[0-9]*\.?[0-9]+(e-?[0-9]+)?%?$/i.test(v) ? v : null
    if (COLOURS[name]) {
      if (v === 'none' || v === 'currentColor') return v
      if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) return snap(v)
      var m = /^url\(#([A-Za-z][A-Za-z0-9_-]{0,30})\)$/.exec(v)
      return m ? 'url(#' + m[1] + ')' : null
    }
    if (WORDS[name]) return WORDS[name][v] ? v : null
    return null
  }
  var ALLOWED_ATTRS: Record<string, number> = { d: 1, points: 1, id: 1, transform: 1, gradientTransform: 1, 'stroke-dasharray': 1, 'stroke-linecap': 1, 'stroke-linejoin': 1, gradientUnits: 1, 'fill-rule': 1, 'clip-rule': 1 }
  for (var k in NUMERIC) ALLOWED_ATTRS[k] = 1
  for (var c in COLOURS) ALLOWED_ATTRS[c] = 1

  var out: string[] = [], stack: string[] = [], count = 0, ids: Record<string, number> = {}
  var tag = /<\s*(\/?)\s*([A-Za-z][A-Za-z0-9:-]*)([^<>]*?)(\/?)\s*>|<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<[!?][^>]*>/g
  var m2: RegExpExecArray | null
  var last = 0
  var skipDepth = 0
  while ((m2 = tag.exec(text))) {
    // Anything between tags is text, and a decor carries none.
    if (text.slice(last, m2.index).trim()) dropped++
    last = tag.lastIndex
    if (!m2[2]) { dropped++; continue }
    var closing = m2[1] === '/', name = m2[2].toLowerCase(), selfClosing = m2[4] === '/' || /\/\s*$/.test(m2[3] || '')
    var kind = ELEMENTS[name]
    if (skipDepth) {
      // Inside a refused element: everything is dropped until it closes.
      if (!kind && !selfClosing) skipDepth += closing ? -1 : 1
      dropped++
      continue
    }
    // A wrapping <svg> is the model's habit, not a refused element: its content is the decor.
    if (name === 'svg') continue
    if (!kind) {
      dropped++
      if (!closing && !selfClosing) skipDepth = 1
      continue
    }
    var tagName = CASE[name] || name
    if (closing) {
      var top = stack[stack.length - 1]
      if (top === tagName) { out.push('</' + tagName + '>'); stack.pop() }
      // The closing tag of a shape written <path></path>: already closed above.
      else if (top === '#' + tagName) stack.pop()
      else dropped++
      continue
    }
    if (count >= MAX_ELEMENTS) { dropped++; if (!selfClosing && kind === 2) skipDepth = 1; continue }
    count++
    var attrs: string[] = []
    var attrRe = /([A-Za-z_:][A-Za-z0-9_:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/g
    var am: RegExpExecArray | null
    var body = (m2[3] || '').replace(/\/\s*$/, '')
    var seen = 0
    while ((am = attrRe.exec(body))) {
      seen += am[0].length
      var an = am[1], av = am[3] != null ? am[3] : am[4]
      if (!ALLOWED_ATTRS[an]) { dropped++; continue }
      var cv = cleanValue(an, av)
      if (cv == null) { dropped++; continue }
      if (an === 'id') ids[cv] = 1
      attrs.push(an + '="' + cv + '"')
    }
    // Whatever was left that is not whitespace was an attribute with no quoted value.
    if (body.replace(attrRe, '').trim()) dropped++
    if (kind === 2 && !selfClosing) { out.push('<' + tagName + (attrs.length ? ' ' + attrs.join(' ') : '') + '>'); stack.push(tagName) }
    else {
      out.push('<' + tagName + (attrs.length ? ' ' + attrs.join(' ') : '') + '/>')
      if (!selfClosing) stack.push('#' + tagName)
    }
  }
  if (text.slice(last).trim()) dropped++
  while (stack.length) { var open = stack.pop() as string; if (open.charAt(0) !== '#') out.push('</' + open + '>') }
  var svg = out.join('')
  // A url(#id) that names nothing in this decor would reach for the page's own defs.
  svg = svg.replace(/url\(#([A-Za-z][A-Za-z0-9_-]*)\)/g, function (all: string, id: string) {
    if (ids[id]) return all
    dropped++
    return 'none'
  })
  if (svg.length > MAX_CHARS) return { svg: '', dropped: dropped + 1 }
  return { svg: svg, dropped: dropped }
}
