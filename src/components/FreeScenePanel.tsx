import { useEffect, useMemo, useRef, useState } from 'react'
import { Banner, Button, Field, Icon, Segmented, Select } from '../ui'
import { useT } from '../i18n'
import { awaitVideoJob, type VideoJob } from '../lib/video/client'
import { composeFreeScene, freePreviewDocument, startFreeRender, FREE_SCENE_RATIOS, FREE_SCENE_SIZES, type FilmLook, type FreePicture, type FreeScene } from '../lib/video/free'
import { defaultFilmSeconds, writeFilmBrief } from '../lib/video/filmBrief'
import { listLibrary } from '../lib/imageLibrary'
import { type FilmPlacement, type FilmPlacementMode } from '../lib/video/filmPlacement'
import { absoluteUrl, filmToScrollSequence } from '../lib/muse'
import { loadSettings } from '../lib/settings'

/**
 * A FREE film scene (ADR 002 D6, invariant L5): a brief, the scene the model
 * writes for it, a live preview, and the film the worker renders from it.
 *
 * Offered only where `/api/video/status` says `freeScene`; the routes are the
 * gates. The preview is the scene in a sandboxed frame with no same-origin and
 * no network (`freePreviewDocument`), scaled to fit; the film is drawn frame by
 * frame in the worker's own sandbox.
 *
 * In a project with screens, the film's destination is a SCREEN, not the
 * downloads folder: "Ajouter" renders it, and the edit pass places it in the
 * screen, replacing what it replaces (lib/video/filmPlacement.ts). Muse can
 * write the brief, the length and the format from the screen's own request and
 * the project's direction (lib/video/filmBrief.ts) — the person need not.
 *
 * It is drawn twice, once per film a model writes (`look`, the user's decision,
 * 2026-12-15): Motion Ultra is entirely drawn and is offered no picture; Motion
 * is made of the pictures the target screen shows, plus any chosen in the block
 * montage. Nothing else differs — which is why this is one component.
 */

/** The lengths offered, as pills: a range input drew as two grey bars in the app's theme. */
const SECONDS = [4, 6, 7, 8, 10, 12, 15, 20] as const

export interface FreeSceneScreen {
  id: string
  name: string
  /** What the screen was asked for: the request Muse writes the film from. */
  prompt?: string
  /** Library hashes of the pictures the screen shows: what a Motion film is made of. */
  pictures?: string[]
}

export default function FreeScenePanel({
  look,
  projectId,
  direction,
  pictures = [],
  screens = [],
  defaultScreenId,
  onAdd,
}: {
  /** Motion Ultra (drawn) or Motion (the screen's pictures, animated). */
  look: FilmLook
  projectId?: string
  direction?: string
  /** Pictures the person chose themselves (the block montage's): they come first in a Motion film. */
  pictures?: FreePicture[]
  /** The project's screens, when the film can be ADDED to one. */
  screens?: FreeSceneScreen[]
  defaultScreenId?: string
  /** Places a rendered film in a screen (ProjectView runs the edit). */
  onAdd?: (screenId: string, placement: FilmPlacement) => void
}) {
  const t = useT()
  const [brief, setBrief] = useState('')
  // The length follows the PLACE until the person (or Muse) says otherwise: an
  // opening is short — the visitor scrolls through all of it before the page —
  // and a film that plays in a section has the twelve seconds a directed film
  // of five shots needs (lib/video/filmLength.ts).
  const [seconds, setSeconds] = useState<number>(() => defaultFilmSeconds('opening'))
  /** The person or Muse chose a length: it no longer follows the place. */
  const [lengthChosen, setLengthChosen] = useState(false)
  const [ratio, setRatio] = useState<FreeScene['aspectRatio']>('16:9')
  const [scene, setScene] = useState<FreeScene | null>(null)
  const [busy, setBusy] = useState<'muse' | 'compose' | 'render' | 'add' | null>(null)
  const [stage, setStage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notices, setNotices] = useState<string[]>([])
  const [job, setJob] = useState<VideoJob | null>(null)
  const canAdd = !!onAdd && screens.length > 0 && !!projectId
  const [target, setTarget] = useState<string>(() => (screens.some((s) => s.id === defaultScreenId) ? defaultScreenId! : (screens[0]?.id ?? '')))
  const [mode, setMode] = useState<FilmPlacementMode>('scroll')
  const abortRef = useRef<AbortController | null>(null)
  useEffect(() => () => abortRef.current?.abort(), [])

  /*
   * What a Motion film is made of: the pictures chosen by hand, then the ones
   * the target screen shows, six at most — the scene's own limit. Each travels
   * with what the library knows it shows, because neither Muse nor the model
   * that writes the scene sees a picture: an unlabelled one is used blind.
   * A library that does not answer leaves them unlabelled, which is what they
   * all were before this (Q1).
   */
  const [about, setAbout] = useState<Record<string, string>>({})
  useEffect(() => {
    if (look !== 'motion') return
    const ac = new AbortController()
    listLibrary({}, ac.signal)
      .then((list) => setAbout(Object.fromEntries(list.map((im) => [im.hash, im.prompt || '']))))
      .catch(() => {})
    return () => ac.abort()
  }, [look])
  const offered = useMemo<FreePicture[]>(() => {
    if (look !== 'motion') return []
    const ids: string[] = []
    for (const id of [...pictures.map((p) => p.id), ...(screens.find((s) => s.id === target)?.pictures ?? [])]) if (!ids.includes(id)) ids.push(id)
    return ids.slice(0, 6).map((id) => ({ id, label: pictures.find((p) => p.id === id)?.label || (about[id] ?? '').replace(/\s+/g, ' ').trim().slice(0, 160) }))
  }, [look, pictures, screens, target, about])

  const preview = useMemo(() => (scene ? freePreviewDocument(scene) : null), [scene])
  const [w, h] = FREE_SCENE_SIZES[scene?.aspectRatio ?? ratio]
  const boxW = 560
  const scale = boxW / w

  function fresh() {
    abortRef.current?.abort()
    const ac = new AbortController()
    abortRef.current = ac
    setError(null)
    return ac
  }
  const failed = (e: unknown) => {
    if ((e as { name?: string })?.name !== 'AbortError') setError(e instanceof Error ? e.message : String(e))
  }

  /** Muse writes the brief, the length and the format from the screen and the direction. */
  async function museWrite() {
    const ac = fresh()
    setBusy('muse')
    try {
      const screen = screens.find((s) => s.id === target)
      const request = [screen?.prompt, screen?.name, brief].map((s) => (s ?? '').trim()).find(Boolean) ?? ''
      const out = await writeFilmBrief(
        loadSettings(),
        { request: request || t('video.free.museNoRequest'), direction, place: mode === 'scroll' ? 'opening' : 'section', look, pictures: offered },
        ac.signal,
      )
      setScene(null)
      if (!out.fromMuse) {
        // Muse did not answer: the person keeps their own words (or the
        // screen's request), in their language, and is told so — the English
        // frame of `fallbackBrief` is for a model, not for this field.
        if (!brief.trim()) setBrief(request)
        setNotices([t('video.free.museFallback')])
        return
      }
      setNotices([])
      setBrief(out.brief)
      setSeconds(out.seconds)
      setLengthChosen(true)
      setRatio(out.ratio)
    } catch (e) {
      failed(e)
    } finally {
      setBusy(null)
    }
  }

  async function compose() {
    if (!brief.trim()) return
    const ac = fresh()
    setBusy('compose')
    setNotices([])
    setJob(null)
    try {
      const out = await composeFreeScene(brief.trim(), {
        direction,
        durationMs: Math.round(seconds * 1000),
        aspectRatio: ratio,
        pictures: offered.length ? offered : undefined,
        // Added as a scroll sequence, it is the page's opening: seen at its first frame.
        opening: mode === 'scroll',
        look,
        signal: ac.signal,
      })
      setScene(out.scene)
      setNotices(out.notices)
    } catch (e) {
      failed(e)
    } finally {
      setBusy(null)
    }
  }

  /** Renders the scene and waits for the film. */
  async function film(ac: AbortController): Promise<VideoJob | null> {
    if (!scene) return null
    const queued = await startFreeRender(scene, { project: projectId, brief: brief.trim() || undefined, signal: ac.signal })
    setJob(queued)
    const done = await awaitVideoJob(queued.id, ac.signal)
    setJob(done)
    if (done.status !== 'done' || !done.videoHash) {
      setError(done.error || t('video.free.failed'))
      return null
    }
    return done
  }

  async function render() {
    const ac = fresh()
    setBusy('render')
    try {
      await film(ac)
    } catch (e) {
      failed(e)
    } finally {
      setBusy(null)
    }
  }

  /** Renders, cuts for the scroll when asked, and hands the film to the screen. */
  async function add() {
    if (!onAdd || !target || !projectId) return
    const ac = fresh()
    setBusy('add')
    try {
      setStage(t('video.free.addRendering'))
      const done = await film(ac)
      if (!done?.videoHash) return
      const about = brief.trim()
      if (mode === 'scroll') {
        setStage(t('video.free.addCutting'))
        const seq = await filmToScrollSequence(done.videoHash, projectId, ac.signal)
        onAdd(target, { mode: 'scroll', base: seq.base, frames: seq.frames, hash: seq.hash, brief: about, seconds: (scene?.durationMs ?? seconds * 1000) / 1000 })
      } else {
        onAdd(target, { mode: 'loop', src: absoluteUrl(`/api/video/${done.videoHash}`), brief: about })
      }
    } catch (e) {
      failed(e)
    } finally {
      setStage(null)
      setBusy(null)
    }
  }

  return (
    <div className="space-y-4">
      <p className="measure text-body-sm text-ink-muted">{t(look === 'motion' ? 'video.free.blurbMotion' : 'video.free.blurb')}</p>
      {look === 'motion' && (
        <p className="text-caption text-ink-faint">{offered.length > 0 ? t('video.free.pictures', { n: offered.length }) : t('video.free.noPictures')}</p>
      )}

      {canAdd && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('video.free.addTo')}>
            {(p) => (
              <Select {...p} value={target} disabled={!!busy} onChange={(e) => setTarget(e.currentTarget.value)}>
                {screens.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div>
            <span className="mb-1.5 block text-body-sm font-medium text-ink">{t('video.free.place')}</span>
            <Segmented
              label={t('video.free.place')}
              value={mode}
              onChange={(v) => {
                if (!v) return
                setMode(v)
                if (!lengthChosen) setSeconds(defaultFilmSeconds(v === 'scroll' ? 'opening' : 'section'))
              }}
              options={[
                { value: 'scroll', label: t('video.free.placeScroll'), title: t('video.free.placeScrollHint') },
                { value: 'loop', label: t('video.free.placeLoop'), title: t('video.free.placeLoopHint') },
              ]}
            />
          </div>
        </div>
      )}

      <Field label={t('video.free.brief')}>
        {(p) => (
          <textarea
            {...p}
            className="input min-h-[96px] w-full"
            value={brief}
            placeholder={t(look === 'motion' ? 'video.free.briefPlaceholderMotion' : 'video.free.briefPlaceholder')}
            onChange={(e) => setBrief(e.currentTarget.value)}
          />
        )}
      </Field>
      <div className="-mt-2 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" onClick={() => void museWrite()} disabled={!!busy}>
          <Icon name="muse" size={14} />
          {busy === 'muse' ? t('video.free.museWriting') : t('video.free.museWrite')}
        </Button>
        <span className="text-caption text-ink-faint">{t('video.free.museHint')}</span>
      </div>

      <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
        <div>
          <span className="mb-1.5 block text-body-sm font-medium text-ink">{t('video.free.durationLabel')}</span>
          <Segmented
            label={t('video.free.durationLabel')}
            value={String(seconds)}
            onChange={(v) => {
              if (!v) return
              setSeconds(Number(v))
              setLengthChosen(true)
            }}
            options={[...new Set([...SECONDS, seconds])].sort((a, b) => a - b).map((s) => ({ value: String(s), label: t('video.free.seconds', { s }) }))}
          />
        </div>
        <div>
          <span className="mb-1.5 block text-body-sm font-medium text-ink">{t('video.free.ratio')}</span>
          <Segmented
            label={t('video.free.ratio')}
            value={ratio}
            onChange={(v) => v && setRatio(v)}
            options={FREE_SCENE_RATIOS.map((r) => ({ value: r, label: r }))}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button variant={scene ? 'ghost' : 'primary'} onClick={() => void compose()} disabled={!!busy || !brief.trim()}>
          {busy === 'compose' ? t('video.free.composing') : scene ? t('video.free.again') : t('video.free.compose')}
        </Button>
        {scene && canAdd && (
          <Button variant="primary" onClick={() => void add()} disabled={!!busy || !target}>
            <Icon name="plus" size={15} />
            {busy === 'add' ? (stage ?? t('video.free.adding')) : t('video.free.add')}
          </Button>
        )}
        {scene && (
          <Button variant={canAdd ? 'ghost' : 'primary'} onClick={() => void render()} disabled={!!busy}>
            {busy === 'render' ? t('video.free.rendering') : canAdd ? t('video.free.renderOnly') : t('video.free.render')}
          </Button>
        )}
      </div>

      {error && <Banner tone="danger">{error}</Banner>}
      {notices.length > 0 && <Banner tone="warn">{notices.join(' ')}</Banner>}

      {preview && (
        <div>
          <div className="kicker mb-2">{t('video.free.preview')}</div>
          <div className="overflow-hidden rounded-lg border border-line-soft bg-black" style={{ width: boxW, height: Math.round(h * scale) }}>
            {/* The preview's wall (I2): scripts, an opaque origin, nothing out. */}
            <iframe
              title={t('video.free.preview')}
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              srcDoc={preview}
              style={{ width: w, height: h, border: 0, transform: `scale(${scale})`, transformOrigin: '0 0' }}
            />
          </div>
          <details className="mt-2">
            <summary className="cursor-pointer text-body-sm text-ink-muted">{t('video.free.code')}</summary>
            <pre className="mt-2 max-h-64 overflow-auto rounded border border-line-soft bg-ink/5 p-2 text-caption">{scene?.html}</pre>
          </details>
        </div>
      )}

      {job?.status === 'done' && job.videoHash && busy !== 'add' && (
        <Banner tone="ok">
          {t('video.free.done')}{' '}
          <a className="underline" href={`/api/video/${job.videoHash}`} target="_blank" rel="noreferrer">
            {t('video.free.open')}
          </a>
        </Banner>
      )}
      {job && (job.status === 'queued' || job.status === 'rendering') && busy !== 'add' && (
        <p className="text-body-sm text-ink-muted">{t(job.status === 'queued' ? 'video.free.queued' : 'video.free.inProgress')}</p>
      )}
    </div>
  )
}
