/**
 * A small XML reader for the parts of an Office file (lib/officeDoc.ts).
 *
 * A .pptx or a .docx is a zip of XML, and the browser has a parser for that —
 * `DOMParser`. It is not used, for two reasons. The converters are the half of
 * "a document attached to be reproduced or redesigned" that a test can check,
 * and the suite runs in Node, where there is no DOMParser to hand them. And the
 * file is somebody else's: this reader expands the five predefined entities and
 * numeric references and NOTHING else, so a document type that declares a
 * thousand nested entities is a run of characters it skips, not a bomb it
 * unfolds.
 *
 * It is not a validating parser and does not try to be. Office writes
 * well-formed XML; what matters here is that a part cut short or a tag closed
 * out of order still yields the tree up to that point (Q1: degrade, never
 * fail) rather than an exception that loses the whole document for one shape.
 *
 * Names keep their prefix as written (`a:srgbClr`, `w:p`): the namespaces
 * Office uses are fixed by convention, every producer writes the same
 * prefixes, and resolving URIs would triple this file to learn nothing.
 */

export interface XmlNode {
  /** The tag as written, prefix included. */
  name: string
  attrs: Record<string, string>
  children: XmlNode[]
  /** The element's OWN character data. Office keeps text in leaves (`a:t`, `w:t`), so mixed content is not modelled. */
  text: string
}

/**
 * Deeper than any Office part nests (a table in a table in a text box is under
 * thirty). The walkers over this tree are recursive, so the bound is what keeps
 * a hostile part from being a stack overflow in them.
 */
export const XML_MAX_DEPTH = 256

/** Elements in one part. A 3 000-paragraph document is ~100 000; past this it is not a document. */
export const XML_MAX_NODES = 1_500_000

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

/** `&amp;`, `&#233;`, `&#xE9;` — and an unknown `&name;` left as it is written. */
export function decodeXml(s: string): string {
  if (!s.includes('&')) return s
  return s.replace(/&(#x[0-9a-fA-F]{1,6}|#[0-9]{1,7}|[a-zA-Z]+);/g, (whole, ref: string) => {
    if (ref[0] !== '#') return NAMED[ref] ?? whole
    const code = ref[1] === 'x' || ref[1] === 'X' ? parseInt(ref.slice(2), 16) : parseInt(ref.slice(1), 10)
    // A lone surrogate or a code past Unicode would throw in fromCodePoint.
    if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return ''
    return String.fromCodePoint(code)
  })
}

const ATTR = /([^\s=/<>"']+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g

function readAttrs(raw: string): Record<string, string> {
  const out: Record<string, string> = {}
  ATTR.lastIndex = 0
  for (let m = ATTR.exec(raw); m; m = ATTR.exec(raw)) out[m[1]] = decodeXml(m[2] ?? m[3] ?? '')
  return out
}

/** Where the tag opened at `from` ends: the first `>` that is not inside a quoted value. */
function tagEnd(src: string, from: number): number {
  let quote = ''
  for (let i = from; i < src.length; i++) {
    const c = src[i]
    if (quote) {
      if (c === quote) quote = ''
    } else if (c === '"' || c === "'") quote = c
    else if (c === '>') return i
  }
  return -1
}

/**
 * The root element of `source`, or null when it holds none (or nests or grows
 * past the bounds above). Never throws.
 */
export function parseXml(source: string): XmlNode | null {
  const top: XmlNode = { name: '', attrs: {}, children: [], text: '' }
  const stack: XmlNode[] = [top]
  const n = source.length
  let nodes = 0
  let i = 0
  while (i < n) {
    const lt = source.indexOf('<', i)
    const cur = stack[stack.length - 1]
    if (lt < 0) {
      cur.text += decodeXml(source.slice(i))
      break
    }
    if (lt > i) cur.text += decodeXml(source.slice(i, lt))

    if (source.startsWith('<!--', lt)) {
      const end = source.indexOf('-->', lt + 4)
      i = end < 0 ? n : end + 3
      continue
    }
    if (source.startsWith('<![CDATA[', lt)) {
      const end = source.indexOf(']]>', lt + 9)
      cur.text += source.slice(lt + 9, end < 0 ? n : end)
      i = end < 0 ? n : end + 3
      continue
    }
    if (source.startsWith('<?', lt)) {
      const end = source.indexOf('?>', lt + 2)
      i = end < 0 ? n : end + 2
      continue
    }
    if (source.startsWith('<!', lt)) {
      // A document type, with or without an internal subset. Skipped whole:
      // whatever it declares is never expanded (see the header).
      let depth = 0
      let j = lt + 2
      for (; j < n; j++) {
        const c = source[j]
        if (c === '[') depth++
        else if (c === ']') depth--
        else if (c === '>' && depth <= 0) break
      }
      i = j + 1
      continue
    }

    const end = tagEnd(source, lt + 1)
    if (end < 0) break
    if (source[lt + 1] === '/') {
      const name = source.slice(lt + 2, end).trim()
      // Close the nearest open element of that name; one that was never opened
      // closes nothing. A tree cut short keeps what it had.
      for (let k = stack.length - 1; k > 0; k--) {
        if (stack[k].name === name) {
          stack.length = k
          break
        }
      }
      i = end + 1
      continue
    }

    const selfClosing = source[end - 1] === '/'
    const inner = source.slice(lt + 1, selfClosing ? end - 1 : end)
    const space = inner.search(/\s/)
    const name = space < 0 ? inner : inner.slice(0, space)
    i = end + 1
    if (!name) continue
    if (++nodes > XML_MAX_NODES || stack.length > XML_MAX_DEPTH) return null
    const node: XmlNode = { name, attrs: space < 0 ? {} : readAttrs(inner.slice(space)), children: [], text: '' }
    cur.children.push(node)
    if (!selfClosing) stack.push(node)
  }
  return top.children[0] ?? null
}

/** The first direct child called `name`. */
export function child(node: XmlNode | null | undefined, name: string): XmlNode | undefined {
  if (!node) return undefined
  for (const c of node.children) if (c.name === name) return c
  return undefined
}

/** Every direct child called `name`, in document order. */
export function children(node: XmlNode | null | undefined, name: string): XmlNode[] {
  return node ? node.children.filter((c) => c.name === name) : []
}

/** A path of direct children: `path(sp, 'p:nvSpPr', 'p:nvPr', 'p:ph')`. */
export function path(node: XmlNode | null | undefined, ...names: string[]): XmlNode | undefined {
  let at = node ?? undefined
  for (const name of names) {
    at = child(at, name)
    if (!at) return undefined
  }
  return at
}

/** Every descendant called `name`, depth first, in document order — `node` itself left out. */
export function descendants(node: XmlNode | null | undefined, name: string): XmlNode[] {
  const out: XmlNode[] = []
  const walk = (at: XmlNode) => {
    for (const c of at.children) {
      if (c.name === name) out.push(c)
      walk(c)
    }
  }
  if (node) walk(node)
  return out
}

/** The first descendant called `name`, depth first. */
export function firstDescendant(node: XmlNode | null | undefined, name: string): XmlNode | undefined {
  if (!node) return undefined
  for (const c of node.children) {
    if (c.name === name) return c
    const deep = firstDescendant(c, name)
    if (deep) return deep
  }
  return undefined
}

/** An attribute's value, or undefined when the element does not carry it. */
export function attr(node: XmlNode | null | undefined, name: string): string | undefined {
  return node ? node.attrs[name] : undefined
}

/** An attribute as a finite number, or undefined. */
export function numAttr(node: XmlNode | null | undefined, name: string): number | undefined {
  const raw = attr(node, name)
  if (raw === undefined || raw.trim() === '') return undefined
  const v = Number(raw)
  return Number.isFinite(v) ? v : undefined
}
