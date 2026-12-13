import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import DiagramPicker from './DiagramPicker'
import UsageBadge from './UsageBadge'
import { USAGES } from '../lib/visuals/usage'
import { partsEn, partsFr } from '../i18n/parts'

/**
 * The picker opens for a document's diagram, and that is where a person is
 * told what such a diagram is (lib/visuals/usage.ts, G7) — and, when their
 * request asked the document for more, told so before the generation.
 */
describe('the diagram picker', () => {
  const open = (asked?: Parameters<typeof DiagramPicker>[0]['asked']) =>
    renderToStaticMarkup(<DiagramPicker ranked={null} asked={asked} onPick={() => {}} onCancel={() => {}} />)

  it('says a document’s diagram is a still plate, under the print label', () => {
    const html = open()
    expect(html).toContain('role="dialog"')
    expect(html).toContain('data-usage="print"')
    expect(html).toContain(partsFr['visuals.picker.usage'])
    // Nothing was asked that a document cannot carry: no answer to give.
    expect(html).not.toContain('page web pour le manipuler')
  })

  it('answers a request that asked this document for a web drawing, before anything is generated', () => {
    const html = open(['popup'])
    expect(html).toContain('Carte pop-up')
    expect(html).toContain('page web pour le manipuler')
    const both = open(['play', 'popup'])
    expect(both).toContain('Schéma jouable et carte pop-up')
  })
})

describe('the usage label', () => {
  it('always writes its word, and explains itself, in both languages', () => {
    for (const usage of USAGES) {
      const html = renderToStaticMarkup(<UsageBadge usage={usage} />)
      expect(html, usage).toContain(`data-usage="${usage}"`)
      expect(html, usage).toContain(`>${partsFr[`visuals.usage.${usage}`]}<`)
      expect(html, usage).toContain(`title="${partsFr[`visuals.usage.${usage}.help`]}"`)
      expect(partsEn[`visuals.usage.${usage}`], usage).toBeTruthy()
    }
  })
})
