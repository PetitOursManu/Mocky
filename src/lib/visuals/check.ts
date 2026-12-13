/**
 * What a new screen's visuals are checked for before the person sees them:
 * figures the request never gave (`numbers.ts`), taken out of the code.
 *
 * No model, no retry: the item keeps its words and loses only the number, and
 * the notice names what went. A family that NEEDS a value on every item (a
 * chart) then draws a bar of nothing for it, which is the honest picture of a
 * text that did not say — and the dialog offers the families that need none.
 */
import { changeScreenVisual, findScreenVisuals, dropVisualDecor, dropVisualFlowValues, dropVisualPlay, dropVisualReference, dropVisualValues, VISUAL_COMPONENT } from './read'
import { ART_LIMITS, cleanVisualDecor } from './decor'
import { inventedFlows, inventedReference, inventedValues } from './numbers'
import { playCount, playIssues, type PlayIssue } from './play'
import type { VisualFamily } from './families'

export interface DroppedFigure {
  label: string
  value: number
  unit?: string
}

export async function checkVisualFigures(code: string, text: string): Promise<{ code: string; dropped: DroppedFigure[] }> {
  if (!code.includes(`<${VISUAL_COMPONENT}`)) return { code, dropped: [] }
  let out = code
  const dropped: DroppedFigure[] = []
  const visuals = await findScreenVisuals(code)
  // From the last visual back, so a removal never moves an earlier one; each
  // rewrite is parsed again, since offsets move with every edit.
  for (const v of [...visuals].reverse()) {
    // A reference line (a target, an average) is a figure too: one the text
    // never gave goes whole, label and all — a line at nothing is no reference.
    if (inventedReference(v.doc, text)) {
      const ref = v.doc!.reference!
      const next = await dropVisualReference(out, v.index)
      if (next != null) {
        out = next
        dropped.unshift({ label: ref.label || 'reference', value: ref.value })
      }
    }
    // A Sankey's flows are figures too: one the text never gave loses its value.
    const flows = inventedFlows(v.doc, text)
    if (flows.length) {
      const next = await dropVisualFlowValues(out, v.index, flows)
      if (next != null) {
        out = next
        dropped.unshift(...flows.map((r) => ({ label: v.doc!.relations![r].label || 'flow', value: v.doc!.relations![r].value as number })))
      }
    }
    const bad = inventedValues(v.doc, text)
    if (!bad.length) continue
    const next = await dropVisualValues(out, v.index, bad)
    if (next == null) continue
    out = next
    // Walking backwards, so each visual's figures go in front of the later ones'.
    dropped.unshift(
      ...bad.map((i) => {
        const it = v.doc!.items[i]
        return { label: it.label, value: it.value as number, ...(it.unit ? { unit: it.unit } : {}) }
      }),
    )
  }
  return { code: out, dropped }
}

/**
 * A decor that carries anything the allow-list refuses (a word, a picture, a
 * script, an event…) is taken off WHOLE, never repaired: a decor half kept is
 * a drawing nobody chose (G5). The count is for the notice. No model.
 */
export async function checkVisualDecor(code: string): Promise<{ code: string; removed: number }> {
  if (!code.includes(`<${VISUAL_COMPONENT}`) || !/decor|motifs|scene/.test(code)) return { code, removed: 0 }
  let out = code
  let removed = 0
  // The model's own drawings (motifs, scene) answer to the same rule, with their budget.
  for (const name of ['decor', 'motifs', 'scene'] as const) {
    const visuals = await findScreenVisuals(out)
    for (const v of [...visuals].reverse()) {
      const raw = v[name]
      if (raw == null || cleanVisualDecor(raw, undefined, name === 'decor' ? undefined : ART_LIMITS[name]).dropped === 0) continue
      const next = await dropVisualDecor(out, v.index, name)
      if (next == null) continue
      out = next
      removed++
    }
  }
  return { code: out, removed }
}

/**
 * A playable diagram's machine (`doc.play`, play.ts) that does not hold
 * together is taken off WHOLE, never repaired: dropping the one move that
 * names a missing step leaves buttons whose labels no longer say what they do,
 * and that is a machine nobody wrote. The diagram stays, still. No model.
 *
 * A `play` this cannot read as data (a computed value, a spread) is left
 * alone — the component reads it tolerantly — and so is one written in a `doc`
 * that is not a literal: never a guess.
 */
export async function checkVisualPlay(code: string): Promise<{ code: string; removed: PlayIssue[] }> {
  if (!code.includes(`<${VISUAL_COMPONENT}`) || !/\bplay\b/.test(code)) return { code, removed: [] }
  let out = code
  const removed: PlayIssue[] = []
  const visuals = await findScreenVisuals(code)
  // From the last visual back, so a removal never moves an earlier one.
  for (const v of [...visuals].reverse()) {
    if (!v.doc || v.doc.play === undefined) continue
    const issues = playIssues(v.doc.play, playCount(v.family, v.doc))
    if (!issues.length) continue
    const next = await dropVisualPlay(out, v.index)
    if (next == null) continue
    out = next
    removed.unshift(issues[0])
  }
  return { code: out, removed }
}

/**
 * The family the PERSON chose before the generation (G6, decided with the user
 * on 2026-12-02): the page's diagram is drawn with it, whatever the model wrote.
 * No model, no retry — the attribute is rewritten at parser offsets, as the
 * "Visual…" switcher does, so the content the model wrote stays whole:
 *
 *  - no visual has the chosen family → the first one gets it;
 *  - a visual drawn from scratch (`custom`) gets it too: the model adapts the
 *    chosen diagram, it no longer invents one;
 *  - a `scene` of the model's own is taken off every visual: it would replace
 *    the family's plate, which is the diagram's principle (the conveyor's
 *    gantry, the bridge's river), not an adaptation of it.
 *
 * `missing` is a page with no <Visual> at all, which the caller says.
 */
export async function enforceChosenFamily(code: string, family: VisualFamily): Promise<{ code: string; changed: boolean; missing: boolean }> {
  if (!code.includes(`<${VISUAL_COMPONENT}`)) return { code, changed: false, missing: true }
  let out = code
  let visuals = await findScreenVisuals(out)
  if (!visuals.length) return { code, changed: false, missing: true }
  const targets = visuals.some((v) => v.family === family) ? [] : [visuals[0].index]
  for (const v of visuals) if (v.family === 'custom' && !targets.includes(v.index)) targets.push(v.index)
  for (const index of targets) {
    const next = await changeScreenVisual(out, index, { family })
    if (next != null) out = next
  }
  visuals = await findScreenVisuals(out)
  for (const v of [...visuals].reverse()) {
    if (v.scene == null) continue
    const next = await dropVisualDecor(out, v.index, 'scene')
    if (next != null) out = next
  }
  return { code: out, changed: out !== code, missing: false }
}
