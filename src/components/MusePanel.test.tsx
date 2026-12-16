import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import MusePanel from './MusePanel'
import { defaultMuseConfig } from '../lib/muse'

/**
 * The Vidéo row's sources. The two films a model writes — "Motion" (the
 * screen's pictures, animated) and "Motion Ultra" (entirely drawn; "Film
 * créatif" until 2026-12-15) — are offered from the first screen of a project:
 * the Welcome composer mounts this same panel, wherever the account may have a
 * free scene made and a worker renders it. Each reads as chosen from the config
 * alone, so a reload keeps it.
 */
const video = { available: false, access: { generate: false, stock: true } } as never
function panel(over: Partial<Parameters<typeof MusePanel>[0]> = {}) {
  return renderToStaticMarkup(
    <MusePanel
      config={defaultMuseConfig()}
      onChange={() => {}}
      available
      result={null}
      images={[]}
      stage={null}
      busy={false}
      onOpenLibrary={() => {}}
      pinned={[]}
      onUnpin={() => {}}
      onPinChange={() => {}}
      video={video}
      {...over}
    />,
  )
}
/** The buttons of the Vidéo group only: the images row has pressed buttons too. */
const sources = (html: string) => [...(/role="group" aria-label="Vidéo">([\s\S]*?)<\/span>/.exec(html)?.[1] ?? '').matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*>([^<]+)<\/button>/g)].map((m) => ({ label: m[2], on: m[1] === 'true' }))

describe('Muse’s video sources', () => {
  it('offers Motion Ultra only where it can be made', () => {
    expect(sources(panel()).map((s) => s.label)).not.toContain('Motion Ultra')
    expect(sources(panel({ creative: true })).map((s) => s.label)).toContain('Motion Ultra')
  })

  it('reads the choice off the config, with its cost said under the row', () => {
    const html = panel({ creative: true, config: { ...defaultMuseConfig(), videoCreative: true } })
    expect(sources(html).find((s) => s.label === 'Motion Ultra')?.on).toBe(true)
    expect(html).toContain('deux à cinq minutes')
    // Said where the choice is made: this film has no photograph in it.
    expect(html).toContain('aucune photo')
  })

  it('does not read as chosen where it cannot run any more', () => {
    const html = panel({ creative: false, config: { ...defaultMuseConfig(), videoCreative: true } })
    expect(sources(html).find((s) => s.on)?.label).toBe('Aucune')
  })

  /**
   * Two films, side by side, and never one name for both (2026-12-15): the
   * film of photographs the "creative film" kept giving is Motion, and the
   * drawn one is Motion Ultra. The old name is gone from the row.
   */
  it('offers Motion beside it, and no "Film créatif" any more', () => {
    const labels = sources(panel({ motion: true, creative: true })).map((s) => s.label)
    expect(labels).toEqual(['Aucune', 'Mes vidéos', 'Motion', 'Motion Ultra'])
    expect(labels).not.toContain('Film créatif')
    const html = panel({ motion: true, creative: true, config: { ...defaultMuseConfig(), videoMotion: true } })
    expect(sources(html).find((s) => s.on)?.label).toBe('Motion')
    expect(html).toContain('à partir des images de l’écran')
  })
})
