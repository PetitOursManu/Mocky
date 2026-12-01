/**
 * The visuals of a screen, read and changed WITHOUT a model call.
 *
 * `<Visual family doc …>` keeps its whole look in a few attributes and its
 * content in one literal, so switching a cycle to a timeline is writing one
 * attribute at an offset the parser vouched for (I1) — the way
 * `screenFrames.ts` changes a frame. Nothing else in the file moves, "Revert"
 * undoes it, and it costs nothing.
 *
 * `doc` is read as DATA: an object literal written inline, or the name of a
 * top-level `const` holding one. Anything else — a value computed, a spread, a
 * call — is reported as `null`, and then nothing here claims to know what the
 * visual says: the dialog still switches the family, the number check stays
 * silent. Never a guess.
 */
import { getLang, translate } from '../../i18n'
import { parseDesignSystem, readRadius } from '../designTokens'
import { parseDesignSpec } from '../designSpec'
import { creativeLookFor, isVisualFamily, isVisualLook, isVisualMotion, isVisualVariant, type VisualDoc, type VisualFamily, type VisualLook, type VisualMotion, type VisualVariant } from './families'

export const VISUAL_COMPONENT = 'Visual'

export interface ScreenVisual {
  /** Rank among the screen's visuals, in source order. */
  index: number
  family: string | null
  variant: string | null
  look: string | null
  motion: string | null
  /** The other families the generation proposed for this content, best first. */
  alternatives: VisualFamily[]
  doc: VisualDoc | null
}

export interface VisualChange {
  family?: VisualFamily
  variant?: VisualVariant
  look?: VisualLook
  motion?: VisualMotion
}

type Edit = { start: number; end: number; text: string }

const attrOf = (opening: any, name: string) =>
  (Array.isArray(opening?.attributes) ? opening.attributes : []).find((a: any) => a?.type === 'JSXAttribute' && a.name?.name === name)

function literal(attr: any): string | null {
  const v = attr?.value
  if (!v) return null
  if (v.type === 'StringLiteral') return v.value
  if (v.type === 'JSXExpressionContainer') {
    const e = v.expression
    if (e?.type === 'StringLiteral') return e.value
    if (e?.type === 'TemplateLiteral' && e.expressions?.length === 0) return e.quasis?.[0]?.value?.cooked ?? null
  }
  return null
}

const NOT_DATA = Symbol('not data')

/** A literal's value, or NOT_DATA when any part of it is computed. */
function staticValue(node: any, consts: Map<string, any>, depth = 0): unknown {
  if (!node || depth > 40) return NOT_DATA
  switch (node.type) {
    case 'StringLiteral':
    case 'NumericLiteral':
    case 'BooleanLiteral':
      return node.value
    case 'NullLiteral':
      return null
    case 'TemplateLiteral':
      return node.expressions?.length === 0 ? node.quasis?.[0]?.value?.cooked ?? NOT_DATA : NOT_DATA
    case 'UnaryExpression':
      if (node.operator === '-' && node.argument?.type === 'NumericLiteral') return -node.argument.value
      return NOT_DATA
    case 'ArrayExpression': {
      const out: unknown[] = []
      for (const el of node.elements ?? []) {
        const v = staticValue(el, consts, depth + 1)
        if (v === NOT_DATA) return NOT_DATA
        out.push(v)
      }
      return out
    }
    case 'ObjectExpression': {
      const out: Record<string, unknown> = {}
      for (const p of node.properties ?? []) {
        if (p.type !== 'ObjectProperty' || p.computed) return NOT_DATA
        const key = p.key?.type === 'Identifier' ? p.key.name : p.key?.type === 'StringLiteral' ? p.key.value : null
        if (key == null) return NOT_DATA
        const v = staticValue(p.value, consts, depth + 1)
        if (v === NOT_DATA) return NOT_DATA
        out[key] = v
      }
      return out
    }
    case 'Identifier': {
      const init = consts.get(node.name)
      return init ? staticValue(init, consts, depth + 1) : NOT_DATA
    }
    default:
      return NOT_DATA
  }
}

function asDoc(v: unknown): VisualDoc | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null
  const items = (v as { items?: unknown }).items
  if (!Array.isArray(items)) return null
  return v as VisualDoc
}

interface Visited {
  index: number
  opening: any
  /** The ObjectExpression the doc is written in (inline or a top-level const), or null. */
  docNode: any
  consts: Map<string, any>
}

async function visit(source: string): Promise<Visited[] | null> {
  if (!source) return []
  const out: Visited[] = []
  try {
    const Babel = await import('@babel/standalone')
    const transform = Babel.transform ?? (Babel as any).default?.transform
    if (typeof transform !== 'function') return null
    const consts = new Map<string, any>()
    let count = 0
    const plugin = () => ({
      visitor: {
        Program(path: any) {
          for (const st of path.node?.body ?? []) {
            const decl = st.type === 'ExportNamedDeclaration' ? st.declaration : st
            if (decl?.type !== 'VariableDeclaration' || decl.kind !== 'const') continue
            for (const d of decl.declarations ?? []) if (d.id?.type === 'Identifier' && d.init) consts.set(d.id.name, d.init)
          }
        },
        JSXElement(path: any) {
          const opening = path.node?.openingElement
          if (opening?.name?.type !== 'JSXIdentifier' || opening.name.name !== VISUAL_COMPONENT) return
          const attr = attrOf(opening, 'doc')
          let docNode: any = attr?.value?.type === 'JSXExpressionContainer' ? attr.value.expression : null
          if (docNode?.type === 'Identifier') docNode = consts.get(docNode.name) ?? null
          if (docNode?.type !== 'ObjectExpression') docNode = null
          out.push({ index: count++, opening, docNode, consts })
        },
      },
    })
    transform(source, { plugins: [plugin], parserOpts: { plugins: ['jsx'] }, code: false, filename: 'mocky-component.jsx' })
  } catch {
    return null
  }
  return out
}

/** The visuals of a screen. Never throws; `[]` when nothing parses. */
export async function findScreenVisuals(source: string): Promise<ScreenVisual[]> {
  const found = await visit(source)
  return (found ?? []).map(({ index, opening, docNode, consts }) => {
    const alt = attrOf(opening, 'alternatives')
    const altValue = alt?.value?.type === 'JSXExpressionContainer' ? staticValue(alt.value.expression, consts) : NOT_DATA
    const value = docNode ? staticValue(docNode, consts) : NOT_DATA
    return {
      index,
      family: literal(attrOf(opening, 'family')),
      variant: literal(attrOf(opening, 'variant')),
      look: literal(attrOf(opening, 'look')),
      motion: literal(attrOf(opening, 'motion')),
      alternatives: Array.isArray(altValue) ? altValue.filter((f): f is VisualFamily => isVisualFamily(f)) : [],
      doc: value === NOT_DATA ? null : asDoc(value),
    }
  })
}

function apply(source: string, edits: Edit[]): string {
  let out = source
  const ordered = edits.map((e, i) => ({ ...e, i })).sort((a, b) => b.start - a.start || b.i - a.i)
  for (const e of ordered) out = out.slice(0, e.start) + e.text + out.slice(e.end)
  return out
}

/** The source with one visual's family or variant changed; null when there is nothing to write. */
export async function changeScreenVisual(source: string, index: number, change: VisualChange): Promise<string | null> {
  if (change.family !== undefined && !isVisualFamily(change.family)) return null
  if (change.variant !== undefined && !isVisualVariant(change.variant)) return null
  if (change.look !== undefined && !isVisualLook(change.look)) return null
  if (change.motion !== undefined && !isVisualMotion(change.motion)) return null
  const found = await visit(source)
  const el = found?.find((v) => v.index === index)
  if (!el || typeof el.opening?.name?.end !== 'number') return null
  const edits: Edit[] = []
  const set = (name: string, value: string | undefined) => {
    if (value === undefined) return
    const attr = attrOf(el.opening, name)
    if (attr && typeof attr.start === 'number') edits.push({ start: attr.start, end: attr.end, text: `${name}="${value}"` })
    else edits.push({ start: el.opening.name.end, end: el.opening.name.end, text: ` ${name}="${value}"` })
  }
  set('family', change.family)
  set('variant', change.variant)
  set('look', change.look)
  set('motion', change.motion)
  // The family it is leaving stays on offer: it was the generation's first
  // choice, and after one switch the dialog would otherwise forget it.
  const before = literal(attrOf(el.opening, 'family'))
  if (change.family && before && before !== change.family && isVisualFamily(before)) {
    const attr = attrOf(el.opening, 'alternatives')
    const value = attr?.value?.type === 'JSXExpressionContainer' ? staticValue(attr.value.expression, el.consts) : NOT_DATA
    const current = Array.isArray(value) ? value.filter((f): f is VisualFamily => isVisualFamily(f)) : value === NOT_DATA && attr ? null : []
    if (current) {
      const next = [...new Set([before, ...current])].filter((f) => f !== change.family)
      const text = `alternatives={${JSON.stringify(next)}}`
      if (attr && typeof attr.start === 'number') edits.push({ start: attr.start, end: attr.end, text })
      else edits.push({ start: el.opening.name.end, end: el.opening.name.end, text: ` ${text}` })
    }
  }
  if (!edits.length) return null
  const out = apply(source, edits)
  return out === source ? null : out
}

/**
 * The source with its `<Doc format>` set to another page — what "Decline"
 * writes into a COPY of a visual. A visual measures its own box, so the same
 * content laid out again at another size is the whole job: no model. Null when
 * the code has no `<Doc>` with a written format, or it already says this one.
 */
export async function setDocFormat(source: string, format: string): Promise<string | null> {
  if (!/^[a-z0-9-]{2,24}$/.test(format)) return null
  let edit: Edit | null = null
  try {
    const Babel = await import('@babel/standalone')
    const transform = Babel.transform ?? (Babel as any).default?.transform
    if (typeof transform !== 'function') return null
    const plugin = () => ({
      visitor: {
        JSXOpeningElement(path: any) {
          if (edit || path.node?.name?.type !== 'JSXIdentifier' || path.node.name.name !== 'Doc') return
          const attr = attrOf(path.node, 'format')
          if (!attr || literal(attr) == null || typeof attr.start !== 'number') return
          edit = { start: attr.start, end: attr.end, text: `format="${format}"` }
        },
      },
    })
    transform(source, { plugins: [plugin], parserOpts: { plugins: ['jsx'] }, code: false, filename: 'mocky-component.jsx' })
  } catch {
    return null
  }
  if (!edit) return null
  const out = apply(source, [edit])
  return out === source ? null : out
}

/**
 * The source with the `value` and `unit` of some items taken out of one
 * visual's doc — the figures the text never gave (`numbers.ts`). The item
 * stays: its words were the text's, only the number was made up. Null when
 * the doc is not a literal this can edit, or nothing changes.
 */
export async function dropVisualValues(source: string, index: number, items: readonly number[]): Promise<string | null> {
  if (!items.length) return null
  const found = await visit(source)
  const el = found?.find((v) => v.index === index)
  const itemsProp = el?.docNode?.properties?.find(
    (p: any) => p.type === 'ObjectProperty' && !p.computed && (p.key?.name === 'items' || p.key?.value === 'items'),
  )
  const list = itemsProp?.value?.type === 'ArrayExpression' ? itemsProp.value.elements : null
  if (!list) return null
  const edits: Edit[] = []
  for (const i of items) {
    const obj = list[i]
    if (obj?.type !== 'ObjectExpression') continue
    const props: any[] = obj.properties ?? []
    props.forEach((p: any, k: number) => {
      const key = p.type === 'ObjectProperty' && !p.computed ? (p.key?.name ?? p.key?.value) : null
      if (key !== 'value' && key !== 'unit') return
      // From this property to the next one, so its comma goes with it; the
      // last one takes the comma BEFORE it instead.
      const next = props[k + 1]
      const prev = props[k - 1]
      if (next) edits.push({ start: p.start, end: next.start, text: '' })
      else if (prev) edits.push({ start: prev.end, end: p.end, text: '' })
      else edits.push({ start: p.start, end: p.end, text: '' })
    })
  }
  if (!edits.length) return null
  // Two adjacent removals (value then unit, unit last) overlap on the comma
  // between them: merge overlapping ranges before writing.
  edits.sort((a, b) => a.start - b.start)
  const merged: Edit[] = []
  for (const e of edits) {
    const last = merged[merged.length - 1]
    if (last && e.start <= last.end) last.end = Math.max(last.end, e.end)
    else merged.push({ ...e })
  }
  const out = apply(source, merged)
  return out === source ? null : out
}

/** What a direction says about a visual's look: its corners, its display face. */
export interface VisualDirection {
  /** A length, as `readRadius` (designTokens.ts) states it: "0px", "14px". */
  radius?: string | null
  /** A face name, as the direction's typography line names it. */
  headingFont?: string | null
  /**
   * The project is in Créatif: a visual with no look, or the flat one, gets a
   * bolder one (`creativeLookFor`, by the ground it sits on).
   */
  creative?: boolean
}

/**
 * The source with the direction's corners and display face written on every
 * `<Visual>` that does not already say them — what a model was never relied on
 * to pass: a festival flyer whose direction said `rounded-none` came back with
 * a diagram of rounded boxes. Written IN the code, like a lock, so the preview,
 * the exports, a version and a later edit all carry it with no bookkeeping. An
 * attribute already there is the model's or the person's and is left alone.
 * Null when there is nothing to write.
 */
export async function setVisualDirection(source: string, dir: VisualDirection): Promise<string | null> {
  const radius = typeof dir.radius === 'string' && /^\d+(?:\.\d+)?(?:px|rem)$/.test(dir.radius.trim()) ? dir.radius.trim() : null
  const face = typeof dir.headingFont === 'string' && /^[\p{L}\p{N} -]{1,48}$/u.test(dir.headingFont.trim()) ? dir.headingFont.trim() : null
  if (!radius && !face && !dir.creative) return null
  const found = await visit(source)
  if (!found?.length) return null
  const edits: Edit[] = []
  for (const el of found) {
    const at = el.opening?.name?.end
    if (typeof at !== 'number') continue
    if (radius && !attrOf(el.opening, 'radius')) edits.push({ start: at, end: at, text: ` radius="${radius}"` })
    if (face && !attrOf(el.opening, 'headingFont')) edits.push({ start: at, end: at, text: ` headingFont="${face}"` })
    if (dir.creative) {
      const lookAttr = attrOf(el.opening, 'look')
      const current = literal(lookAttr)
      // A look computed by the code is not ours to read, nor to replace.
      if (!lookAttr || current === 'flat') {
        const text = `look="${creativeLookFor(literal(attrOf(el.opening, 'ground')))}"`
        if (lookAttr && typeof lookAttr.start === 'number') edits.push({ start: lookAttr.start, end: lookAttr.end, text })
        else edits.push({ start: at, end: at, text: ` ${text}` })
      }
    }
  }
  if (!edits.length) return null
  const out = apply(source, edits)
  return out === source ? null : out
}

/**
 * A restyle removed a diagram the screen had. Refused like a lost lock
 * (`LockedElementError`): the screen is put back as it was, because a new look
 * is not worth a diagram the person built, and a diagram cannot be put back
 * into a layout that no longer has its place.
 */
export class VisualLostError extends Error {
  constructor(public lost: number) {
    super(translate(getLang(), 'visuals.lostOnRestyle', { count: lost }))
    this.name = 'VisualLostError'
  }
}

const hexKey = (v: string | null | undefined) => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(v ?? '').trim())
  if (!m) return null
  const h = m[1].toLowerCase()
  return h.length === 3 ? h.split('').map((c) => c + c).join('') : h
}
const hexSet = (text: string) => {
  const out = new Set<string>()
  for (const m of text.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)) out.add(hexKey(m[1]) as string)
  return out
}

/**
 * The diagrams of a screen through a RESTYLE (lib/redirection.ts), enforced
 * after the model and never trusted to it — the same contract as `keepLocks`.
 *
 * A restyle is told to change every colour, and a model told that redrew the
 * diagrams by hand, rewrote their content or left them in the old palette: the
 * `<Visual>` is a component whose look lives in a few attributes, and nothing
 * in "change the whole look" says which ones. So, for each diagram, in source
 * order:
 *
 * - WHAT it says stays: `family` and `doc` are written back as they were. A
 *   new look is not a new diagram; switching a family is the Visual dialog's.
 * - HOW it looks follows the new direction: `radius` and `headingFont` are the
 *   direction's (overwritten, unlike `setVisualDirection`, because the ones
 *   there were the OLD direction's), and a `ground`, `ink` or `colors` still in
 *   a hex of the screen's old palette that the new direction does not have is
 *   given the new direction's page, text and accents. A colour the model did
 *   change is its choice and is kept.
 * - A diagram that disappeared refuses the pass (`VisualLostError`).
 *
 * `direction` is the document the screen was restyled under. Unreadable code
 * on either side returns `after` untouched (Q1).
 */
export async function keepVisualsOnRestyle(
  before: string,
  after: string,
  direction: string,
): Promise<{ code: string; restored: number }> {
  const was = await visit(before)
  if (!was?.length) return { code: after, restored: 0 }
  const now = await visit(after)
  if (!now) return { code: after, restored: 0 }
  if (now.length < was.length) throw new VisualLostError(was.length - now.length)

  const sys = parseDesignSystem(direction)
  const fresh = hexSet(direction)
  const stale = new Set([...hexSet(before)].filter((h) => !fresh.has(h)))
  const isStale = (v: string | null) => {
    const k = hexKey(v)
    return !!k && stale.has(k)
  }
  const accents = [...new Set([sys.roles.accent, ...sys.colors.filter((c) => c.role === 'accent' || c.role === 'other').map((c) => c.hex)])]
    .map((h) => `#${hexKey(h)}`)
    .filter((h) => h !== '#null')
  const radiusRaw = readRadius(direction)
  const radius = radiusRaw && /^\d+(?:\.\d+)?(?:px|rem)$/.test(radiusRaw.trim()) ? radiusRaw.trim() : null
  const faceRaw = parseDesignSpec(direction).typography.display
  const face = typeof faceRaw === 'string' && /^[\p{L}\p{N} -]{1,48}$/u.test(faceRaw.trim()) ? faceRaw.trim() : null

  const edits: Edit[] = []
  let restored = 0
  for (let i = 0; i < was.length; i++) {
    const b = was[i]
    const a = now[i]
    const at = a.opening?.name?.end
    if (typeof at !== 'number') continue
    const set = (name: string, text: string) => {
      const attr = attrOf(a.opening, name)
      if (attr && typeof attr.start === 'number') edits.push({ start: attr.start, end: attr.end, text })
      else if (!attr) edits.push({ start: at, end: at, text: ` ${text}` })
    }
    // What it says.
    const family = literal(attrOf(b.opening, 'family'))
    if (family && literal(attrOf(a.opening, 'family')) !== family) {
      set('family', `family="${family}"`)
      restored++
    }
    const docBefore = b.docNode ? staticValue(b.docNode, b.consts) : NOT_DATA
    if (docBefore !== NOT_DATA && asDoc(docBefore)) {
      const docAfter = a.docNode ? staticValue(a.docNode, a.consts) : NOT_DATA
      if (docAfter === NOT_DATA || JSON.stringify(docAfter) !== JSON.stringify(docBefore)) {
        set('doc', `doc={${JSON.stringify(docBefore)}}`)
        restored++
      }
    }
    // How it looks.
    const literalOrAbsent = (name: string) => {
      const attr = attrOf(a.opening, name)
      return !attr || literal(attr) !== null
    }
    if (radius && literalOrAbsent('radius') && literal(attrOf(a.opening, 'radius')) !== radius) set('radius', `radius="${radius}"`)
    if (face && literalOrAbsent('headingFont') && literal(attrOf(a.opening, 'headingFont')) !== face) set('headingFont', `headingFont="${face}"`)
    const ground = literal(attrOf(a.opening, 'ground'))
    if (isStale(ground)) set('ground', `ground="${sys.roles.bg}"`)
    const ink = literal(attrOf(a.opening, 'ink'))
    if (isStale(ink)) set('ink', `ink="${sys.roles.text}"`)
    const colorsAttr = attrOf(a.opening, 'colors')
    const colors = colorsAttr?.value?.type === 'JSXExpressionContainer' ? staticValue(colorsAttr.value.expression, a.consts) : NOT_DATA
    if (Array.isArray(colors) && colors.length && accents.length && colors.every((c) => typeof c === 'string' && isStale(c))) {
      const next = Array.from({ length: Math.min(colors.length, 4) }, (_, k) => accents[k % accents.length])
      set('colors', `colors={${JSON.stringify(next)}}`)
    }
  }
  if (!edits.length) return { code: after, restored }
  return { code: apply(after, edits), restored }
}
