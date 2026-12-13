import { useEffect, useMemo, useState } from 'react'
import { isOfferedFamily, VISUAL_OFFERED, type VisualFamily } from '../lib/visuals/families'
import { DIAGRAM_PROPOSALS, type DiagramRanking } from '../lib/visuals/choose'
import { defaultDrawing, drawingsFor, orderDrawings, type DrawingChoice, type DrawingKind, type Support } from '../lib/visuals/drawings'
import { stillDocumentNotice, usageOf, webOnlyAsked } from '../lib/visuals/usage'
import { placeQueryIn } from '../lib/places'
import Preview from './Preview'
import { FamilyGlyph } from './ScreenVisualDialog'
import UsageBadge from './UsageBadge'
import { drawingSample } from './drawingSamples'
import { Banner, Button, Icon, Input, Modal, Spinner } from '../ui'
import { getLang, useT } from '../i18n'

/**
 * The drawing the PERSON chooses before a new screen is generated (G6, decided
 * with the user on 2026-12-02; widened on 2026-12-13, lib/visuals/drawings.ts).
 *
 * Three things, in the order a person needs them:
 *
 *  1. WHERE the screen goes — paper or the web. The composer's type says it
 *     most of the time and the window only states it; when no type was chosen
 *     and nothing could decide, it ASKS, with two buttons, because what follows
 *     depends on the answer: a still drawing for paper, one to handle for the
 *     web. Nothing is proposed until it is answered — a guess here is how a
 *     flyer was offered a pop-up card.
 *  2. The WORKED drawings that support can carry — a diagram to operate, a
 *     technical figure, a pop-up card, a neighbourhood plan — drawn, before
 *     the catalogue: they were reachable only by words nobody had been told.
 *  3. The catalogue's families, ranked for the request, then all of them.
 *
 * The first selected is the most RELEVANT, not the most worked: a worked
 * drawing leads only when the request names it or the decision chose it
 * (`defaultDrawing`), so "Generate" without a click is never a technical
 * figure of a festival.
 *
 * Cancel gives the composer back with the request still in it.
 */

const PALETTE = ['#2647A7', '#F04624', '#28945B', '#E0A800']

type Samples = Record<string, Record<string, unknown>>
type Selected = { kind: DrawingKind } | { kind: 'family'; family: VisualFamily }

/** What the run is given: the drawing, and where the screen goes (the person's answer when the window asked). */
export interface DiagramPick {
  choice: DrawingChoice
  support: Support
}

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

const W = 640, H = 400, SCALE = 200 / W

/** One live thumbnail: the real preview document, scaled down, never interactive. */
function Thumb({ code, caps }: { code: string; caps: string[] }) {
  return (
    <div style={{ width: W, height: H, transform: `scale(${SCALE})`, transformOrigin: '0 0', pointerEvents: 'none' }}>
      <Preview code={code} caps={caps} animations={false} radius="0" />
    </div>
  )
}

export default function DiagramPicker({
  ranking,
  support,
  text,
  places = false,
  onPick,
  onCancel,
}: {
  /** The ranking, most relevant first; null while it is being made. */
  ranking: DiagramRanking | null
  /** Where the screen goes, when the composer's type says it; null: the window asks. */
  support: Support | null
  /** The request, for the drawings it names in its own words. */
  text: string
  /** This instance reads maps: a neighbourhood plan can be offered. */
  places?: boolean
  onPick: (pick: DiagramPick) => void
  onCancel: () => void
}) {
  const t = useT()
  const lang = getLang() === 'en' ? 'en' : 'fr'
  const [answered, setAnswered] = useState<Support | null>(null)
  const where = support ?? answered
  const [chosen, setChosen] = useState<Selected | null>(null)
  const [all, setAll] = useState(false)
  const [place, setPlace] = useState(() => placeQueryIn(text) ?? '')
  const [samples, setSamples] = useState<Samples | null>(null)

  const proposals = useMemo(
    () => (ranking?.families ?? []).map((r) => r.id).filter(isOfferedFamily).slice(0, DIAGRAM_PROPOSALS),
    [ranking],
  )
  const worked = useMemo(
    () => (where ? orderDrawings(drawingsFor(where, places), ranking?.drawings ?? [], text) : []),
    [where, places, ranking, text],
  )
  const lead = useMemo(
    () => (where && ranking ? defaultDrawing(worked, (ranking.drawings ?? []).filter((d) => worked.includes(d.id)), text, proposals[0] ?? null) : null),
    [where, ranking, worked, text, proposals],
  )
  // A drawing picked for the web is not one paper can carry: the pick is dropped when the answer changes.
  const kept = chosen && (chosen.kind === 'family' || worked.includes(chosen.kind)) ? chosen : null
  const picked: Selected | null = kept ?? lead
  const showAll = all || (ranking !== null && !!where && proposals.length === 0 && worked.length === 0)
  // What the request asks of paper that only a web page carries: answered here, before a generation is paid for.
  const refused = where === 'print' ? webOnlyAsked(text, true) : []

  useEffect(() => {
    let live = true
    import('../../scripts/visual-gallery/samples.json')
      .then((m) => live && setSamples((m.default ?? m) as Samples))
      .catch(() => live && setSamples({}))
    return () => {
      live = false
    }
  }, [])

  const nameOf = (s: Selected) => (s.kind === 'family' ? t(`visuals.family.${s.family}`) : t(`visuals.usage.subject.${s.kind}`))
  const same = (a: Selected | null, b: Selected) => !!a && a.kind === b.kind && (a.kind !== 'family' || (b.kind === 'family' && a.family === b.family))
  const needsPlace = picked?.kind === 'place' && !place.trim()
  const ready = !!where && !!picked && !needsPlace

  function confirm() {
    if (!where || !picked || needsPlace) return
    const choice: DrawingChoice =
      picked.kind === 'family' ? { kind: 'family', family: picked.family } : picked.kind === 'place' ? { kind: 'place', place: place.trim() } : { kind: picked.kind }
    onPick({ choice, support: where })
  }

  const frame = (on: boolean) => `flex flex-col gap-2 rounded-md border p-2 text-left transition-colors ${on ? 'border-accent ring-2 ring-accent/40' : 'border-line-soft hover:border-line'}`
  const best = <span className="ml-2 text-caption text-accent-ink">{t('visuals.picker.best')}</span>

  return (
    <Modal
      title={t('visuals.picker.title')}
      onClose={onCancel}
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" onClick={() => setAll((v) => !v)} disabled={ranking === null || !where}>
            {t(showAll && (proposals.length || worked.length) ? 'visuals.picker.fewer' : 'visuals.picker.all')}
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onCancel}>
              {t('visuals.picker.cancel')}
            </Button>
            <Button variant="primary" disabled={!ready} onClick={confirm}>
              {picked && where ? t('visuals.picker.generate', { name: nameOf(picked) }) : t(where ? 'visuals.picker.choose' : 'visuals.picker.askFirst')}
            </Button>
          </div>
        </div>
      }
    >
      <p className="text-body-sm text-ink-muted">{t('visuals.picker.lead')}</p>

      {/* 1. Where the screen goes: stated when the type says it, asked when nothing does. */}
      {support ? (
        <div className="mt-3 flex items-start gap-2" data-picker-support={support}>
          <UsageBadge usage={support} />
          <p className="min-w-0 flex-1 text-caption text-ink-muted">{t(support === 'print' ? 'visuals.picker.usage' : 'visuals.picker.usageWeb')}</p>
        </div>
      ) : (
        <fieldset className="mt-4 border border-line-soft p-3" data-picker-ask="">
          <legend className="px-1 text-body-sm font-medium text-ink">{t('visuals.picker.ask')}</legend>
          <div className="flex flex-wrap gap-2">
            {(['print', 'web'] as const).map((s) => (
              <Button key={s} variant="ghost" active={answered === s} aria-pressed={answered === s} onClick={() => setAnswered(s)}>
                <Icon name={s === 'print' ? 'formats' : 'globe'} size={14} />
                {t(`visuals.picker.ask.${s}`)}
              </Button>
            ))}
          </div>
          <p className="mt-2 text-caption text-ink-faint">{t(answered ? `visuals.picker.ask.${answered}Hint` : 'visuals.picker.askHint')}</p>
        </fieldset>
      )}
      {refused.length > 0 && (
        <div className="mt-2">
          <Banner tone="info">{stillDocumentNotice(t, refused)}</Banner>
        </div>
      )}

      {where && ranking === null && (
        <p className="mt-4 flex items-center gap-2 text-body-sm text-ink-faint">
          <Spinner /> {t('visuals.picker.ranking')}
        </p>
      )}

      {/* 2. The worked drawings this support can carry, before the catalogue. */}
      {where && worked.length > 0 && (
        <section className="mt-4" aria-labelledby="picker-worked">
          <h3 id="picker-worked" className="kicker">{t('visuals.picker.worked')}</h3>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {worked.map((kind) => {
              const item: Selected = { kind }
              const on = same(picked, item)
              const sample = drawingSample(kind, lang, PALETTE)
              return (
                <button key={kind} type="button" data-picker-drawing={kind} onClick={() => setChosen(item)} aria-pressed={on} className={frame(on)}>
                  <div className="relative overflow-hidden rounded-sm bg-white" style={{ width: '100%', aspectRatio: `${W} / ${H}` }} aria-hidden="true">
                    {sample ? (
                      <Thumb code={sample.code} caps={sample.caps} />
                    ) : (
                      <div className="flex h-full items-center justify-center text-ink-faint">
                        <Icon name="pin" size={36} />
                      </div>
                    )}
                  </div>
                  <span className="text-body-sm font-medium text-ink">
                    {t(`visuals.usage.subject.${kind}`)}
                    {same(lead, item) && best}
                  </span>
                  <span className="text-caption text-ink-faint">{t(`visuals.picker.drawing.${kind}`)}</span>
                  <span>
                    <UsageBadge usage={usageOf(kind)} />
                  </span>
                </button>
              )
            })}
          </div>
          {picked?.kind === 'place' && (
            <div className="mt-3 max-w-md">
              <label htmlFor="picker-place" className="text-body-sm text-ink">{t('visuals.picker.place')}</label>
              <Input id="picker-place" value={place} onChange={(e) => setPlace(e.target.value)} placeholder={t('visuals.picker.placeHint')} className="mt-1" />
            </div>
          )}
        </section>
      )}

      {/* 3. The catalogue's families: the ones ranked for the request, then all of them. */}
      {where && ranking !== null && proposals.length === 0 && worked.length === 0 && <p className="mt-3 text-caption text-ink-faint">{t('visuals.picker.noRanking')}</p>}
      {where && proposals.length > 0 && (
        <section className="mt-5" aria-labelledby="picker-catalogue">
          <h3 id="picker-catalogue" className="kicker">{t('visuals.picker.catalogue')}</h3>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {proposals.map((f) => {
              const item: Selected = { kind: 'family', family: f }
              const on = same(picked, item)
              return (
                <button key={f} type="button" data-picker-family={f} onClick={() => setChosen(item)} aria-pressed={on} className={frame(on)}>
                  <div className="relative overflow-hidden rounded-sm bg-white" style={{ width: '100%', aspectRatio: `${W} / ${H}` }} aria-hidden="true">
                    {samples ? (
                      <Thumb code={thumbCode(f, samples[f])} caps={['visuals']} />
                    ) : (
                      <div className="flex h-full items-center justify-center text-ink-faint">
                        <FamilyGlyph family={f} className="h-10 w-12" />
                      </div>
                    )}
                  </div>
                  <span className="text-body-sm font-medium text-ink">
                    {t(`visuals.family.${f}`)}
                    {same(lead, item) && best}
                  </span>
                  <span className="text-caption text-ink-faint">{t(`visuals.family.${f}.desc`)}</span>
                </button>
              )
            })}
          </div>
        </section>
      )}
      {where && showAll && (
        <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {VISUAL_OFFERED.map((f) => {
            const item: Selected = { kind: 'family', family: f }
            const on = same(picked, item)
            return (
              <button
                key={f}
                type="button"
                onClick={() => setChosen(item)}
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
