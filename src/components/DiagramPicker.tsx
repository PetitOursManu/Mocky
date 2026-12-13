import { useEffect, useMemo, useState } from 'react'
import { isOfferedFamily, VISUAL_OFFERED, type VisualFamily } from '../lib/visuals/families'
import { DIAGRAM_PROPOSALS, type RankedFamily } from '../lib/visuals/choose'
import { stillDocumentNotice, type UsageSubject } from '../lib/visuals/usage'
import Preview from './Preview'
import { FamilyGlyph } from './ScreenVisualDialog'
import UsageBadge from './UsageBadge'
import { Banner, Button, Modal, Spinner } from '../ui'
import { useT } from '../i18n'

/**
 * The diagram the PERSON chooses before a new screen is generated (G6,
 * decided with the user on 2026-12-02): the decision model ranked the catalogue
 * for the request (`lib/visuals/choose.ts`), the first few are shown drawn —
 * with the gallery's own sample content, since the request's is not written
 * yet — and the first, the most relevant, is selected, so "Generate" without a
 * click takes it. The whole catalogue is one click away, as glyphs: the
 * ranking proposes, it never narrows.
 *
 * Cancel gives the composer back with the request still in it.
 *
 * It is also where a person learns what a diagram on a DOCUMENT is
 * (lib/visuals/usage.ts) — every run that opens this picker is one: a still
 * plate, said once at the top rather than on each of six identical cards, with
 * where to ask for the ones that move. And a request that asked this document
 * for one of those is answered HERE, before a generation is paid for.
 */

const PALETTE = ['#2647A7', '#F04624', '#28945B', '#E0A800']

type Samples = Record<string, Record<string, unknown>>

/** A screen that draws one family with the gallery's sample for it. */
function thumbCode(family: VisualFamily, sample: Record<string, unknown> | undefined): string {
  const doc = sample ? { title: sample.title, ...(sample.subtitle ? { subtitle: sample.subtitle } : {}), items: sample.items } : { title: '', items: [] }
  return `export default function App() {
  return (
    <div className="w-screen h-screen bg-white p-6">
      <Visual family="${family}" doc={${JSON.stringify(doc)}} colors={${JSON.stringify(PALETTE)}} ink="#141416" ground="#ffffff" iconStyle="duotone" className="w-full h-full" />
    </div>
  )
}`
}

export default function DiagramPicker({
  ranked,
  asked = [],
  onPick,
  onCancel,
}: {
  /** The ranking, most relevant first; null while it is being made. */
  ranked: RankedFamily[] | null
  /** What the request asked for that only a web page carries (`webOnlyAsked`). */
  asked?: readonly UsageSubject[]
  onPick: (family: VisualFamily) => void
  onCancel: () => void
}) {
  const t = useT()
  const proposals = useMemo(
    () => (ranked ?? []).map((r) => r.id).filter(isOfferedFamily).slice(0, DIAGRAM_PROPOSALS),
    [ranked],
  )
  const [chosen, setChosen] = useState<VisualFamily | null>(null)
  const [all, setAll] = useState(false)
  const [samples, setSamples] = useState<Samples | null>(null)
  // The first proposal is the default; with no ranking at all, the catalogue opens.
  const picked: VisualFamily | null = chosen ?? proposals[0] ?? null
  const showAll = all || (ranked !== null && proposals.length === 0)

  useEffect(() => {
    let live = true
    import('../../scripts/visual-gallery/samples.json')
      .then((m) => live && setSamples((m.default ?? m) as Samples))
      .catch(() => live && setSamples({}))
    return () => {
      live = false
    }
  }, [])

  const W = 640, H = 400, scale = 200 / W
  return (
    <Modal
      title={t('visuals.picker.title')}
      onClose={onCancel}
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" onClick={() => setAll((v) => !v)} disabled={ranked === null}>
            {t(showAll && proposals.length ? 'visuals.picker.fewer' : 'visuals.picker.all')}
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onCancel}>
              {t('visuals.picker.cancel')}
            </Button>
            <Button variant="primary" disabled={!picked} onClick={() => picked && onPick(picked)}>
              {picked ? t('visuals.picker.generate', { name: t(`visuals.family.${picked}`) }) : t('visuals.picker.choose')}
            </Button>
          </div>
        </div>
      }
    >
      <p className="text-body-sm text-ink-muted">{t('visuals.picker.lead')}</p>
      <div className="mt-3 flex items-start gap-2">
        <UsageBadge usage="print" />
        <p className="min-w-0 flex-1 text-caption text-ink-muted">{t('visuals.picker.usage')}</p>
      </div>
      {asked.length > 0 && (
        <div className="mt-2">
          <Banner tone="info">{stillDocumentNotice(t, asked)}</Banner>
        </div>
      )}
      {ranked === null && (
        <p className="mt-4 flex items-center gap-2 text-body-sm text-ink-faint">
          <Spinner /> {t('visuals.picker.ranking')}
        </p>
      )}
      {ranked !== null && proposals.length === 0 && <p className="mt-3 text-caption text-ink-faint">{t('visuals.picker.noRanking')}</p>}
      {proposals.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {proposals.map((f, k) => {
            const on = picked === f
            return (
              <button
                key={f}
                type="button"
                onClick={() => setChosen(f)}
                aria-pressed={on}
                className={`flex flex-col gap-2 rounded-md border p-2 text-left transition-colors ${on ? 'border-accent ring-2 ring-accent/40' : 'border-line-soft hover:border-line'}`}
              >
                <div className="relative overflow-hidden rounded-sm bg-white" style={{ width: '100%', aspectRatio: `${W} / ${H}` }} aria-hidden="true">
                  {samples ? (
                    <div style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: '0 0', pointerEvents: 'none' }}>
                      <Preview code={thumbCode(f, samples[f])} caps={['visuals']} animations={false} radius="0" />
                    </div>
                  ) : (
                    <div className="flex h-full items-center justify-center text-ink-faint">
                      <FamilyGlyph family={f} className="h-10 w-12" />
                    </div>
                  )}
                </div>
                <span className="text-body-sm font-medium text-ink">
                  {t(`visuals.family.${f}`)}
                  {k === 0 && <span className="ml-2 text-caption text-accent-ink">{t('visuals.picker.best')}</span>}
                </span>
                <span className="text-caption text-ink-faint">{t(`visuals.family.${f}.desc`)}</span>
              </button>
            )
          })}
        </div>
      )}
      {showAll && (
        <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {VISUAL_OFFERED.map((f) => {
            const on = picked === f
            return (
              <button
                key={f}
                type="button"
                onClick={() => setChosen(f)}
                aria-pressed={on}
                title={t(`visuals.family.${f}.desc`)}
                className={`flex flex-col items-center gap-1 rounded-md border p-2 text-center ${on ? 'border-accent ring-2 ring-accent/40' : 'border-line-soft hover:border-line'}`}
              >
                <FamilyGlyph family={f} className="h-8 w-10 text-ink-muted" />
                <span className="text-caption text-ink">{t(`visuals.family.${f}`)}</span>
              </button>
            )
          })}
        </div>
      )}
    </Modal>
  )
}
