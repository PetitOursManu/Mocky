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
import { LOCK_ATTR } from '../locks'
import { isVisualFamily, isVisualLayout, isVisualLook, isVisualMotion, isVisualVariant, type VisualDoc, type VisualFamily, type VisualLook, type VisualMotion, type VisualVariant } from './families'
import { iconKey, iconStyleFor, isVisualIconStyle, type VisualIconStyle } from './icons'

export const VISUAL_COMPONENT = 'Visual'

export interface ScreenVisual {
  /** Rank among the screen's visuals, in source order. */
  index: number
  family: string | null
  variant: string | null
  look: string | null
  motion: string | null
  /** The family's composition (VISUAL_LAYOUTS); null is the family's usual one. */
  layout: string | null
  /** The decor the model drew (lib/visuals/decor.ts), as written; null when none or computed. */
  decor: string | null
  /** The model's own drawings: one group per item, and a plate of its own (lib/visuals/decor.ts, ART_LIMITS). */
  motifs: string | null
  scene: string | null
  /** Phosphor's style for its icons (lib/visuals/icons.ts); null draws the icons a visual drew before Phosphor. */
  iconStyle: string | null
  /** The other families the generation proposed for this content, best first. */
  alternatives: VisualFamily[]
  doc: VisualDoc | null
}

export interface VisualChange {
  family?: VisualFamily
  variant?: VisualVariant
  look?: VisualLook
  motion?: VisualMotion
  iconStyle?: VisualIconStyle
  /** A composition of the family the visual has after this change. */
  layout?: string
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
  /** It carries a lock, or sits inside an element that does (lib/locks.ts). */
  locked: boolean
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
          const locked = !!path.find((p: any) => p.isJSXElement?.() && attrOf(p.node.openingElement, LOCK_ATTR))
          out.push({ index: count++, opening, docNode, consts, locked })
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
      iconStyle: literal(attrOf(opening, 'iconStyle')),
      layout: literal(attrOf(opening, 'layout')),
      decor: literal(attrOf(opening, 'decor')),
      motifs: literal(attrOf(opening, 'motifs')),
      scene: literal(attrOf(opening, 'scene')),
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
  if (change.iconStyle !== undefined && !isVisualIconStyle(change.iconStyle)) return null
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
  set('iconStyle', change.iconStyle)
  // A composition belongs to a family: checked against the family the visual
  // will have, and one the new family does not know is taken off.
  const nextFamily = change.family ?? literal(attrOf(el.opening, 'family'))
  if (change.layout !== undefined) {
    if (!isVisualLayout(nextFamily, change.layout)) return null
    set('layout', change.layout)
  } else if (change.family) {
    const layoutAttr = attrOf(el.opening, 'layout')
    const current = literal(layoutAttr)
    if (layoutAttr && typeof layoutAttr.start === 'number' && current != null && !isVisualLayout(change.family, current)) {
      edits.push({ start: layoutAttr.start, end: layoutAttr.end, text: '' })
    }
  }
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
    const gone = props.map((p: any) => {
      const key = p.type === 'ObjectProperty' && !p.computed ? (p.key?.name ?? p.key?.value) : null
      return key === 'value' || key === 'unit' || key === 'from' || key === 'total'
    })
    const lastKept = gone.lastIndexOf(false)
    props.forEach((p: any, k: number) => {
      if (!gone[k]) return
      // From this property to the next one, so its comma goes with it; the
      // ones after the last property kept go with the comma BEFORE them.
      if (k < lastKept) edits.push({ start: p.start, end: props[k + 1].start, text: '' })
      else if (lastKept >= 0) edits.push({ start: props[lastKept].end, end: p.end, text: '' })
      else edits.push({ start: props[0].start, end: props[props.length - 1].end, text: '' })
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

/**
 * The source with one visual's `decor` taken off — what the check does with a
 * decor that carried anything the allow-list refuses (G5: removed, never
 * repaired), and what "Remove the decor" writes. Null when it has none.
 */
export async function dropVisualDecor(source: string, index: number, name: 'decor' | 'motifs' | 'scene' = 'decor'): Promise<string | null> {
  const found = await visit(source)
  const el = found?.find((v) => v.index === index)
  const attr = el ? attrOf(el.opening, name) : null
  if (!attr || typeof attr.start !== 'number') return null
  // With the space before it, so the tag reads as if it had never had one.
  const start = source.charAt(attr.start - 1) === ' ' ? attr.start - 1 : attr.start
  const out = apply(source, [{ start, end: attr.end, text: '' }])
  return out === source ? null : out
}

/**
 * The source with the flow `value` of some relations taken out — a Sankey's
 * figures the text never gave. The relation stays (the text named the link);
 * it is then drawn at a neutral width. Null when nothing changes.
 */
export async function dropVisualFlowValues(source: string, index: number, relations: readonly number[]): Promise<string | null> {
  if (!relations.length) return null
  const found = await visit(source)
  const el = found?.find((v) => v.index === index)
  const relProp = el?.docNode ? propOf(el.docNode, 'relations') : null
  const list: any[] | null = relProp?.value?.type === 'ArrayExpression' ? relProp.value.elements : null
  if (!list) return null
  const edits: Edit[] = []
  for (const i of relations) {
    const obj = list[i]
    if (obj?.type !== 'ObjectExpression') continue
    const prop = propOf(obj, 'value')
    if (prop) edits.push(removal(obj, prop))
  }
  if (!edits.length) return null
  const out = apply(source, edits)
  return out === source ? null : out
}

/** A property of an object literal, by key; null when absent or computed. */
function propOf(obj: any, key: string): any {
  return (obj?.properties ?? []).find((p: any) => p.type === 'ObjectProperty' && !p.computed && (p.key?.name ?? p.key?.value) === key) ?? null
}

/** The edit that removes one property of an object literal, its comma with it. */
function removal(obj: any, prop: any): Edit {
  const props: any[] = obj.properties ?? []
  const k = props.indexOf(prop)
  const next = props[k + 1]
  const prev = props[k - 1]
  if (next) return { start: prop.start, end: next.start, text: '' }
  if (prev) return { start: prev.end, end: prop.end, text: '' }
  return { start: prop.start, end: prop.end, text: '' }
}

/**
 * The source with one visual's `reference` line taken out — the check of a
 * figure the text never gave (`inventedReference`), like `dropVisualValues`.
 * Null when there is no such literal to edit.
 */
export async function dropVisualReference(source: string, index: number): Promise<string | null> {
  const found = await visit(source)
  const el = found?.find((v) => v.index === index)
  const prop = el?.docNode ? propOf(el.docNode, 'reference') : null
  if (!prop || typeof prop.start !== 'number') return null
  const out = apply(source, [removal(el!.docNode, prop)])
  return out === source ? null : out
}

/**
 * The source with one visual's `play` taken out — a machine that does not hold
 * together (`playIssues`), whole: the diagram stays, still. Null when there is
 * no such literal to edit.
 */
export async function dropVisualPlay(source: string, index: number): Promise<string | null> {
  const found = await visit(source)
  const el = found?.find((v) => v.index === index)
  const prop = el?.docNode ? propOf(el.docNode, 'play') : null
  if (!prop || typeof prop.start !== 'number') return null
  const out = apply(source, [removal(el!.docNode, prop)])
  return out === source ? null : out
}

/**
 * The source with ONE item marked `emphasis` — the star — or none when `item`
 * is null: every other item's `emphasis` is taken out, so there is never two.
 * What "Visual…" writes; no model. Null when the doc is not a literal this can
 * edit, or nothing changes.
 */
export async function setVisualEmphasis(source: string, index: number, item: number | null): Promise<string | null> {
  const found = await visit(source)
  const el = found?.find((v) => v.index === index)
  const itemsProp = el?.docNode ? propOf(el.docNode, 'items') : null
  const list: any[] | null = itemsProp?.value?.type === 'ArrayExpression' ? itemsProp.value.elements : null
  if (!list) return null
  if (item != null && list[item]?.type !== 'ObjectExpression') return null
  const edits: Edit[] = []
  list.forEach((obj, i) => {
    if (obj?.type !== 'ObjectExpression') return
    const prop = propOf(obj, 'emphasis')
    if (i === item) {
      if (prop) {
        if (prop.value?.type === 'BooleanLiteral' && prop.value.value === true) return
        edits.push({ start: prop.value.start, end: prop.value.end, text: 'true' })
      } else {
        const props: any[] = obj.properties ?? []
        const last = props[props.length - 1]
        edits.push(last ? { start: last.end, end: last.end, text: ', emphasis: true' } : { start: obj.start + 1, end: obj.start + 1, text: ' emphasis: true ' })
      }
    } else if (prop) {
      edits.push(removal(obj, prop))
    }
  })
  if (!edits.length) return null
  const out = apply(source, edits)
  return out === source ? null : out
}

/**
 * The source with one item's `icon` set to a Phosphor name — what the icon
 * picker of "Visual…" writes. The name is checked against Phosphor's list
 * before anything is written, and only an item written as an object literal
 * is edited: an item computed by the code is not ours to rewrite. Null when
 * there is nothing to write.
 */
export async function setVisualItemIcon(source: string, index: number, item: number, icon: string): Promise<string | null> {
  const key = iconKey(icon)
  if (!key) return null
  const found = await visit(source)
  const el = found?.find((v) => v.index === index)
  const itemsProp = el?.docNode?.properties?.find(
    (p: any) => p.type === 'ObjectProperty' && !p.computed && (p.key?.name === 'items' || p.key?.value === 'items'),
  )
  const obj = itemsProp?.value?.type === 'ArrayExpression' ? itemsProp.value.elements[item] : null
  if (obj?.type !== 'ObjectExpression' || typeof obj.start !== 'number') return null
  const props: any[] = obj.properties ?? []
  const current = props.find((p: any) => p.type === 'ObjectProperty' && !p.computed && (p.key?.name ?? p.key?.value) === 'icon')
  let edit: Edit
  if (current) {
    if (typeof current.value?.start !== 'number') return null
    edit = { start: current.value.start, end: current.value.end, text: JSON.stringify(key) }
  } else {
    // After the item's last property, so its label stays first.
    const last = props[props.length - 1]
    edit = last ? { start: last.end, end: last.end, text: `, icon: ${JSON.stringify(key)}` } : { start: obj.start + 1, end: obj.start + 1, text: ` icon: ${JSON.stringify(key)} ` }
  }
  const out = apply(source, [edit])
  return out === source ? null : out
}

/**
 * The source with one visual redrawn as an idea of lib/visuals/ideas.ts: its
 * family and composition, the made-to-measure family's drawings, and the place
 * each caption points at. The content is not touched (G3). Drawings the idea
 * does not carry are taken off — a catalogue family drawn under the previous
 * idea's people would be neither. Null when nothing could be written.
 */
export async function applyVisualIdea(
  source: string,
  index: number,
  idea: { family: VisualFamily; layout?: string; motifs?: string; points?: Array<{ x: number; y: number } | null> },
): Promise<string | null> {
  if (!isVisualFamily(idea.family)) return null
  if (idea.layout !== undefined && !isVisualLayout(idea.family, idea.layout)) return null
  const found = await visit(source)
  const el = found?.find((v) => v.index === index)
  if (!el || typeof el.opening?.name?.end !== 'number') return null
  const at = el.opening.name.end
  const edits: Edit[] = []
  const put = (name: string, text: string | null) => {
    const attr = attrOf(el.opening, name)
    if (attr && typeof attr.start === 'number') edits.push({ start: attr.start, end: attr.end, text: text == null ? '' : `${name}=${text}` })
    else if (text != null) edits.push({ start: at, end: at, text: ` ${name}=${text}` })
  }
  put('family', JSON.stringify(idea.family))
  put('layout', idea.layout ? JSON.stringify(idea.layout) : null)
  put('motifs', idea.motifs ? `{${JSON.stringify(idea.motifs)}}` : null)
  if (idea.points?.length) {
    const itemsProp = el.docNode?.properties?.find((p: any) => p.type === 'ObjectProperty' && !p.computed && (p.key?.name === 'items' || p.key?.value === 'items'))
    const elements: any[] = itemsProp?.value?.type === 'ArrayExpression' ? itemsProp.value.elements : []
    idea.points.forEach((pt, i) => {
      const obj = elements[i]
      if (!pt || obj?.type !== 'ObjectExpression') return
      const props: any[] = obj.properties ?? []
      for (const key of ['x', 'y'] as const) {
        const value = String(Math.round(Math.max(0, Math.min(100, pt[key]))))
        const cur = props.find((p: any) => p.type === 'ObjectProperty' && !p.computed && (p.key?.name ?? p.key?.value) === key)
        if (cur && typeof cur.value?.start === 'number') edits.push({ start: cur.value.start, end: cur.value.end, text: value })
        else if (props.length) edits.push({ start: props[props.length - 1].end, end: props[props.length - 1].end, text: `, ${key}: ${value}` })
      }
    })
  }
  const out = apply(source, edits)
  return out === source ? null : out
}

/** What a direction says about a visual's look: its corners, its display face, its icons. */
export interface VisualDirection {
  /** A length, as `readRadius` (designTokens.ts) states it: "0px", "14px". */
  radius?: string | null
  /** A face name, as the direction's typography line names it. */
  headingFont?: string | null
  /**
   * Write an `iconStyle` on a visual that draws icons and does not say one —
   * Phosphor's style for this direction (`iconStyleFor`). Without it a visual
   * keeps the icons it drew before Phosphor.
   */
  icons?: boolean
  /**
   * The direction's colours, accents first (`visualPaletteOf`). Written as
   * `colors` on a visual that names none, or whose colours are ALL weak.
   */
  palette?: string[] | null
}

const HEX_RE = /^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/

function rgbOf(hex: string): [number, number, number] {
  const h = hex.slice(1)
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number]
}

function lumOf(hex: string): number {
  const [r, g, b] = rgbOf(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * A colour a diagram can be drawn in: saturated, and dark enough to show on
 * paper. The renderer mutes every colour it is given and warms the ground into
 * paper, so a pastel or a near-white comes out as one more grey — which is
 * what a real poster got: the model passed the page's ivory, sand, white and
 * clay pink as `colors`, never its brick red, and the diagram came back grey.
 */
export function isStrongVisualColor(hex: string): boolean {
  if (!HEX_RE.test(hex)) return false
  const [r, g, b] = rgbOf(hex)
  return (Math.max(r, g, b) - Math.min(r, g, b)) / 255 >= 0.2 && lumOf(hex) <= 0.6
}

/** A grey with body: neither the page's paper nor its ink. */
function isMidNeutral(hex: string): boolean {
  if (!HEX_RE.test(hex)) return false
  const l = lumOf(hex)
  return l >= 0.04 && l <= 0.4
}

/**
 * The colours of a direction a diagram may use, read off its tokens: the
 * strong ones, accents first, then — when fewer than two — the mid-tone greys
 * that give a single accent something to alternate with. The paper, the ink
 * and the pastels stay out. Empty when the direction has no strong colour:
 * then nothing is written and the model's choice stands.
 */
export function visualPaletteOf(tokens: Array<{ hex: string; role: string }>): string[] {
  const ranked = tokens.filter((t) => HEX_RE.test(t.hex)).sort((a, b) => Number(b.role === 'accent') - Number(a.role === 'accent'))
  const strong = ranked.filter((t) => isStrongVisualColor(t.hex)).map((t) => t.hex.toLowerCase())
  if (!strong.length) return []
  const out = [...new Set(strong)].slice(0, 4)
  if (out.length < 2) for (const t of ranked) if (out.length < 3 && isMidNeutral(t.hex) && !out.includes(t.hex.toLowerCase())) out.push(t.hex.toLowerCase())
  return out
}

/**
 * The colours a visual's `colors` attribute names, when it is a literal array
 * of strings — `undefined` when the attribute is absent, `null` when it is
 * something the code computes (not ours to judge).
 */
function literalColors(attr: any): string[] | null | undefined {
  if (!attr) return undefined
  const e = attr.value?.type === 'JSXExpressionContainer' ? attr.value.expression : null
  if (e?.type !== 'ArrayExpression') return null
  const out: string[] = []
  for (const el of e.elements ?? []) {
    if (el?.type !== 'StringLiteral') return null
    out.push(el.value)
  }
  return out
}

/** Whether a visual draws icons: an item names one, or it is a pictogram (which draws people by default). */
function drawsIcons(el: Visited): boolean {
  if (literal(attrOf(el.opening, 'family')) === 'pictogram') return true
  const value = el.docNode ? staticValue(el.docNode, el.consts) : NOT_DATA
  const doc = value === NOT_DATA ? null : asDoc(value)
  return !!doc && doc.items.some((it) => !!it && typeof it.icon === 'string' && it.icon.trim() !== '')
}

/**
 * The source with the direction's corners and display face written on every
 * `<Visual>` that does not already say them — what a model was never relied on
 * to pass: a festival flyer whose direction said `rounded-none` came back with
 * a diagram of rounded boxes. Written IN the code, like a lock, so the preview,
 * the exports, a version and a later edit all carry it with no bookkeeping. An
 * attribute already there is the model's or the person's and is left alone —
 * except `colors` when not one of them can be seen (`isStrongVisualColor`).
 * Null when there is nothing to write.
 */
export async function setVisualDirection(source: string, dir: VisualDirection): Promise<string | null> {
  const radius = typeof dir.radius === 'string' && /^\d+(?:\.\d+)?(?:px|rem)$/.test(dir.radius.trim()) ? dir.radius.trim() : null
  const face = typeof dir.headingFont === 'string' && /^[\p{L}\p{N} -]{1,48}$/u.test(dir.headingFont.trim()) ? dir.headingFont.trim() : null
  const palette = (dir.palette ?? []).filter((c) => HEX_RE.test(c)).slice(0, 4)
  if (!radius && !face && !dir.icons && !palette.length) return null
  const found = await visit(source)
  if (!found?.length) return null
  const edits: Edit[] = []
  for (const el of found) {
    const at = el.opening?.name?.end
    if (typeof at !== 'number') continue
    if (palette.length) {
      // The colours stay the model's when ONE of them can be seen; replaced
      // whole when none can, written when the visual names none (it would
      // otherwise fall back on a palette no direction chose). A single strong
      // `color` counts as a choice.
      const attr = attrOf(el.opening, 'colors')
      const named = literalColors(attr)
      const single = literal(attrOf(el.opening, 'color'))
      const text = `{${JSON.stringify(palette)}}`
      if (named === undefined && !(single && isStrongVisualColor(single))) edits.push({ start: at, end: at, text: ` colors=${text}` })
      else if (named && !named.some(isStrongVisualColor) && typeof attr.value?.start === 'number') edits.push({ start: attr.value.start, end: attr.value.end, text })
    }
    if (radius && !attrOf(el.opening, 'radius')) edits.push({ start: at, end: at, text: ` radius="${radius}"` })
    if (face && !attrOf(el.opening, 'headingFont')) edits.push({ start: at, end: at, text: ` headingFont="${face}"` })
    if (dir.icons && !attrOf(el.opening, 'iconStyle') && drawsIcons(el)) {
      edits.push({ start: at, end: at, text: ` iconStyle="${iconStyleFor({ radius, headingFont: face })}"` })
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

const dataOf = (v: Visited): string | null => {
  const value = v.docNode ? staticValue(v.docNode, v.consts) : NOT_DATA
  return value !== NOT_DATA && asDoc(value) ? JSON.stringify(value) : null
}

/** Which diagram of the new code stands for each of the old: the one that says the same, else the next one left. */
function pairVisuals(was: Visited[], now: Visited[]): Array<[Visited, Visited]> {
  const left = [...now]
  const pairs = new Map<Visited, Visited>()
  for (const b of was) {
    const says = dataOf(b)
    const i = says ? left.findIndex((a) => dataOf(a) === says) : -1
    if (i >= 0) pairs.set(b, left.splice(i, 1)[0])
  }
  for (const b of was) if (!pairs.has(b)) pairs.set(b, left.shift() as Visited)
  return [...pairs]
}

/**
 * The diagrams of a screen through a RESTYLE (lib/redirection.ts), enforced
 * after the model and never trusted to it — the same contract as `keepLocks`.
 *
 * A restyle is told to change every colour, and a model told that redrew the
 * diagrams by hand, rewrote their content or left them in the old palette: the
 * `<Visual>` is a component whose look lives in a few attributes, and nothing
 * in "change the whole look" says which ones. So, for each diagram:
 *
 * - WHAT it says stays: `family`, `layout`, `doc`, and the drawings the model
 *   had made for it (`motifs`, `scene`) when they were dropped. A new look is
 *   not a new diagram; switching a family is the Visual dialog's.
 * - HOW it looks follows the new direction: `radius` and `headingFont` are the
 *   direction's (overwritten, unlike `setVisualDirection`, because the ones
 *   there were the OLD direction's), and a `ground`, `ink` or `colors` still in
 *   a hex of the screen's old palette that the new direction does not have is
 *   given the new one's. A colour the model did change is its choice and is
 *   kept, unless it cannot be seen (`isStrongVisualColor`).
 * - A LOCKED one is left alone: the lock already put it back as it was.
 * - A diagram that disappeared refuses the pass (`VisualLostError`).
 *
 * `direction` is the document the screen was restyled under. Unreadable code
 * on either side returns `after` untouched (Q1).
 */
export async function keepVisualsOnRestyle(before: string, after: string, direction: string): Promise<{ code: string; restored: number }> {
  const was = await visit(before)
  if (!was?.length) return { code: after, restored: 0 }
  const now = await visit(after)
  if (!now) return { code: after, restored: 0 }
  if (now.length < was.length) throw new VisualLostError(was.length - now.length)

  const sys = parseDesignSystem(direction)
  const states = (role: string) => sys.colors.some((c) => c.role === role)
  const fresh = hexSet(direction)
  const stale = new Set([...hexSet(before)].filter((h) => !fresh.has(h)))
  const isStale = (v: string | null) => {
    const k = hexKey(v)
    return !!k && stale.has(k)
  }
  const palette = visualPaletteOf(sys.colors)
  const radiusRaw = readRadius(direction)
  const radius = radiusRaw && /^\d+(?:\.\d+)?(?:px|rem)$/.test(radiusRaw.trim()) ? radiusRaw.trim() : null
  const faceRaw = parseDesignSpec(direction).typography.display
  const face = typeof faceRaw === 'string' && /^[\p{L}\p{N} -]{1,48}$/u.test(faceRaw.trim()) ? faceRaw.trim() : null

  const edits: Edit[] = []
  let restored = 0
  for (const [b, a] of pairVisuals(was, now)) {
    const at = a.opening?.name?.end
    if (a.locked || typeof at !== 'number') continue
    const set = (name: string, text: string) => {
      const attr = attrOf(a.opening, name)
      if (attr && typeof attr.start === 'number') edits.push({ start: attr.start, end: attr.end, text })
      else if (!attr) edits.push({ start: at, end: at, text: ` ${text}` })
    }
    // What it says.
    const wasRestored = edits.length
    for (const name of ['family', 'layout']) {
      const value = literal(attrOf(b.opening, name))
      if (value && literal(attrOf(a.opening, name)) !== value) set(name, `${name}=${JSON.stringify(value)}`)
    }
    const says = dataOf(b)
    if (says && dataOf(a) !== says) set('doc', `doc={${says}}`)
    for (const name of ['motifs', 'scene']) {
      const value = literal(attrOf(b.opening, name))
      if (value && !attrOf(a.opening, name)) set(name, `${name}={${JSON.stringify(value)}}`)
    }
    if (edits.length > wasRestored) restored++
    // How it looks.
    const literalOrAbsent = (name: string) => {
      const attr = attrOf(a.opening, name)
      return !attr || literal(attr) !== null
    }
    if (radius && literalOrAbsent('radius') && literal(attrOf(a.opening, 'radius')) !== radius) set('radius', `radius="${radius}"`)
    if (face && literalOrAbsent('headingFont') && literal(attrOf(a.opening, 'headingFont')) !== face) set('headingFont', `headingFont="${face}"`)
    // Only a colour the direction STATES: a page nobody declared is a guess.
    if (states('bg') && isStale(literal(attrOf(a.opening, 'ground')))) set('ground', `ground="${sys.roles.bg}"`)
    if (states('text') && isStale(literal(attrOf(a.opening, 'ink')))) set('ink', `ink="${sys.roles.text}"`)
    const colors = literalColors(attrOf(a.opening, 'colors'))
    if (palette.length && colors?.length && (colors.every(isStale) || !colors.some(isStrongVisualColor))) set('colors', `colors={${JSON.stringify(palette)}}`)
  }
  return { code: edits.length ? apply(after, edits) : after, restored }
}
