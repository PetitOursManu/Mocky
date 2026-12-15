import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import MusePanel from './MusePanel'
import { defaultMuseConfig } from '../lib/muse'

/**
 * The Vidéo row's sources. "Film créatif" is offered from the first screen of
 * a project — the Welcome composer mounts this same panel — wherever the
 * account may have a free scene made and a worker renders it; and it reads as
 * chosen from the config alone, so a reload keeps it.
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
  it('offers the creative film only where it can be made', () => {
    expect(sources(panel()).map((s) => s.label)).not.toContain('Film créatif')
    expect(sources(panel({ creative: true })).map((s) => s.label)).toContain('Film créatif')
  })

  it('reads the choice off the config, with its cost said under the row', () => {
    const html = panel({ creative: true, config: { ...defaultMuseConfig(), videoCreative: true } })
    expect(sources(html).find((s) => s.label === 'Film créatif')?.on).toBe(true)
    expect(html).toContain('deux à cinq minutes')
  })

  it('does not read as chosen where it cannot run any more', () => {
    const html = panel({ creative: false, config: { ...defaultMuseConfig(), videoCreative: true } })
    expect(sources(html).find((s) => s.on)?.label).toBe('Aucune')
  })
})
