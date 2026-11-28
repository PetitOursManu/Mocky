/**
 * What a rendered LIBRE screen measures, as findings Polish can act on (ADR 002,
 * phase 4).
 *
 * The quality pass reads source. A Libre screen lays itself out with its own
 * CSS — absolute layers, transforms, clip-paths, a canvas under the headline —
 * and the three defects that come with that freedom cannot be seen in source:
 * content pushed past the edge, words drawn over words, and text on a ground
 * nobody chose a colour for. So they are MEASURED on a render and handed to the
 * loop like any finding: rule ids that never change (Q3: progress is counted on
 * ids), `enforce` so a pass may spend an iteration on them, and a description
 * that names what the model must find.
 *
 * Only on a Libre screen (L1): every other screen is checked as it was.
 */
import { measureRendered, type RenderedMeasure } from './capture'
import type { Capability } from './capabilities/types'
import { readLibre } from './libre'
import { RESPONSIVE_NOISE_PX } from './responsive'
import type { QualityFinding } from './quality'

export const RENDER_RULES = ['render-overflow', 'render-overlap', 'render-contrast'] as const

const quote = (s: string) => `“${s}”`

/** The measures as findings. Pure: the tests feed it numbers. */
export function renderedFindingsFrom(m: RenderedMeasure): QualityFinding[] {
  const out: QualityFinding[] = []
  const cut = m.overflow.items.filter((i) => i.px > RESPONSIVE_NOISE_PX)
  if (cut.length || m.overflow.page > RESPONSIVE_NOISE_PX) {
    const named = cut.slice(0, 3).map((i) => `${i.text ? quote(i.text) : `<${i.tag}>`} by ${Math.round(i.px)} px`)
    out.push({
      rule: 'render-overflow',
      source: 'mocky',
      name: 'Content past the edge',
      description:
        (named.length ? `Measured on the rendered page, content is cut by an edge: ${named.join('; ')}.` : 'Measured on the rendered page, it scrolls sideways.') +
        (m.overflow.page > RESPONSIVE_NOISE_PX ? ` The page scrolls ${Math.round(m.overflow.page)} px sideways.` : '') +
        ' Keep every element inside the viewport at this width.',
      severity: 'error',
      category: 'layout',
      dimension: 'responsive',
      priority: 'P1',
      disposition: 'enforce',
    })
  }
  if (m.overlaps.length) {
    out.push({
      rule: 'render-overlap',
      source: 'mocky',
      name: 'Text drawn over text',
      description: `Measured on the rendered page, runs of text cover each other: ${m.overlaps
        .slice(0, 3)
        .map((o) => `${quote(o.a)} over ${quote(o.b)}`)
        .join('; ')}. Give each its own space; layering is fine for pictures and shapes, never for two runs of words.`,
      severity: 'error',
      category: 'layout',
      dimension: 'responsive',
      priority: 'P1',
      disposition: 'enforce',
    })
  }
  if (m.contrast && m.contrast.length) {
    out.push({
      rule: 'render-contrast',
      source: 'mocky',
      name: 'Text below its contrast on the pixels behind it',
      description: `Measured on the rendered pixels: ${m.contrast
        .slice(0, 3)
        .map((c) => `${quote(c.text)} at ${c.ratio.toFixed(1)}:1 (needs ${c.need}:1)`)
        .join('; ')}. Change the text colour or what is behind it — a scrim, a darker or lighter ground — without changing the design.`,
      severity: 'error',
      category: 'accessibility',
      dimension: 'accessibility',
      priority: 'P1',
      disposition: 'enforce',
    })
  }
  return out
}

/**
 * Render once and measure. The contrast is read on html2canvas's pixels, so it
 * is skipped — said in `notes`, never guessed — on a page that uses what
 * html2canvas cannot paint (filters, blend modes, WebGL: `readLibre`).
 * Never rejects: a render that fails is "not measured", not a finding (Q1).
 */
export async function renderedFindings(
  code: string,
  width: number,
  height: number,
  caps: Capability[],
): Promise<{ findings: QualityFinding[]; notes: string[] }> {
  const notes: string[] = []
  try {
    const reading = await readLibre(code)
    const pixels = !reading || (!reading.webgl && reading.effects.length === 0)
    if (!pixels) notes.push('Contrast on pixels not measured: the page uses effects the measuring render cannot paint.')
    const measure = await measureRendered(code, width, height, caps, pixels)
    return { findings: renderedFindingsFrom(measure), notes }
  } catch {
    return { findings: [], notes: ['Rendered layout not measured: the screen could not be rendered for it.'] }
  }
}
