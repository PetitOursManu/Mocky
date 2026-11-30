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
import { creativeLookFor, isVisualFamily, isVisualLayout, isVisualLook, isVisualMotion, isVisualVariant, type VisualDoc, type VisualFamily, type VisualLook, type VisualMotion, type VisualVariant } from './families'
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
      iconStyle: literal(attrOf(opening, 'iconStyle')),
      layout: literal(attrOf(opening, 'layout')),
      decor: literal(attrOf(opening, 'decor')),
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
export async function dropVisualDecor(source: string, index: number): Promise<string | null> {
  const found = await visit(source)
  const el = found?.find((v) => v.index === index)
  const attr = el ? attrOf(el.opening, 'decor') : null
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

/** What a direction says about a visual's look: its corners, its display face, its icons. */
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
  /**
   * Write an `iconStyle` on a visual that draws icons and does not say one —
   * Phosphor's style for this direction (`iconStyleFor`). Without it a visual
   * keeps the icons it drew before Phosphor.
   */
  icons?: boolean
  /**
   * The look written on a visual that says none — the finish a new visual is
   * drawn with: "atlas" since 2026-11-30 (a printed plate: warm paper, muted
   * inks, a serif, landscapes and seas under the families that are a place),
   * "illustrated" for a few hours before it. Créatif wins where both apply: it
   * asks for a bolder look.
   */
  finish?: string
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
 * attribute already there is the model's or the person's and is left alone.
 * Null when there is nothing to write.
 */
export async function setVisualDirection(source: string, dir: VisualDirection): Promise<string | null> {
  const radius = typeof dir.radius === 'string' && /^\d+(?:\.\d+)?(?:px|rem)$/.test(dir.radius.trim()) ? dir.radius.trim() : null
  const face = typeof dir.headingFont === 'string' && /^[\p{L}\p{N} -]{1,48}$/u.test(dir.headingFont.trim()) ? dir.headingFont.trim() : null
  const finish = isVisualLook(dir.finish) ? dir.finish : null
  if (!radius && !face && !dir.creative && !dir.icons && !finish) return null
  const found = await visit(source)
  if (!found?.length) return null
  const edits: Edit[] = []
  for (const el of found) {
    const at = el.opening?.name?.end
    if (typeof at !== 'number') continue
    if (radius && !attrOf(el.opening, 'radius')) edits.push({ start: at, end: at, text: ` radius="${radius}"` })
    if (face && !attrOf(el.opening, 'headingFont')) edits.push({ start: at, end: at, text: ` headingFont="${face}"` })
    if (dir.icons && !attrOf(el.opening, 'iconStyle') && drawsIcons(el)) {
      edits.push({ start: at, end: at, text: ` iconStyle="${iconStyleFor({ radius, headingFont: face })}"` })
    }
    if (dir.creative) {
      const lookAttr = attrOf(el.opening, 'look')
      const current = literal(lookAttr)
      // A look computed by the code is not ours to read, nor to replace.
      if (!lookAttr || current === 'flat') {
        const text = `look="${creativeLookFor(literal(attrOf(el.opening, 'ground')))}"`
        if (lookAttr && typeof lookAttr.start === 'number') edits.push({ start: lookAttr.start, end: lookAttr.end, text })
        else edits.push({ start: at, end: at, text: ` ${text}` })
      }
    } else if (finish && !attrOf(el.opening, 'look')) {
      edits.push({ start: at, end: at, text: ` look="${finish}"` })
    }
  }
  if (!edits.length) return null
  const out = apply(source, edits)
  return out === source ? null : out
}
