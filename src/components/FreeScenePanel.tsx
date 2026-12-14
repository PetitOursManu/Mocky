import { useEffect, useMemo, useRef, useState } from 'react'
import { Banner, Button, Field, Select } from '../ui'
import { useT } from '../i18n'
import { awaitVideoJob, type VideoJob } from '../lib/video/client'
import { composeFreeScene, freePreviewDocument, startFreeRender, FREE_SCENE_RATIOS, FREE_SCENE_SIZES, type FreePicture, type FreeScene } from '../lib/video/free'

/**
 * A FREE film scene (ADR 002 D6, invariant L5): a brief, the scene the model
 * writes for it, a live preview, and the film the worker renders from it.
 *
 * Offered only where `/api/video/status` says `freeScene` (films AND the Libre
 * list); the routes are the gates. The preview is the scene in a sandboxed frame
 * with no same-origin and no network (`freePreviewDocument`), scaled to fit; the
 * film is drawn frame by frame in the worker's own sandbox.
 */
export default function FreeScenePanel({ projectId, direction, pictures = [] }: { projectId?: string; direction?: string; pictures?: FreePicture[] }) {
  const t = useT()
  const [brief, setBrief] = useState('')
  // Twelve seconds and not six: a directed film needs room for four to six
  // shots and a rest at the end (the free scene's prompt asks for both), and six
  // seconds is one reveal and a title.
  const [seconds, setSeconds] = useState(12)
  const [ratio, setRatio] = useState<FreeScene['aspectRatio']>('16:9')
  const [scene, setScene] = useState<FreeScene | null>(null)
  const [busy, setBusy] = useState<'compose' | 'render' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notices, setNotices] = useState<string[]>([])
  const [job, setJob] = useState<VideoJob | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  useEffect(() => () => abortRef.current?.abort(), [])

  const preview = useMemo(() => (scene ? freePreviewDocument(scene) : null), [scene])
  const [w, h] = FREE_SCENE_SIZES[scene?.aspectRatio ?? ratio]
  const boxW = 560
  const scale = boxW / w

  async function compose() {
    if (!brief.trim()) return
    abortRef.current?.abort()
    const ac = new AbortController()
    abortRef.current = ac
    setBusy('compose')
    setError(null)
    setNotices([])
    setJob(null)
    try {
      const out = await composeFreeScene(brief.trim(), {
        direction,
        durationMs: Math.round(seconds * 1000),
        aspectRatio: ratio,
        pictures: pictures.length ? pictures : undefined,
        signal: ac.signal,
      })
      setScene(out.scene)
      setNotices(out.notices)
    } catch (e) {
      if ((e as { name?: string })?.name !== 'AbortError') setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  async function render() {
    if (!scene) return
    abortRef.current?.abort()
    const ac = new AbortController()
    abortRef.current = ac
    setBusy('render')
    setError(null)
    try {
      const queued = await startFreeRender(scene, { project: projectId, brief: brief.trim() || undefined, signal: ac.signal })
      setJob(queued)
      const done = await awaitVideoJob(queued.id, ac.signal)
      setJob(done)
      if (done.status !== 'done') setError(done.error || t('video.free.failed'))
    } catch (e) {
      if ((e as { name?: string })?.name !== 'AbortError') setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-4">
      <p className="measure text-body-sm text-ink-muted">{t('video.free.blurb')}</p>
      {pictures.length > 0 && <p className="text-caption text-ink-faint">{t('video.free.pictures', { n: pictures.length })}</p>}
      <Field label={t('video.free.brief')}>
        {(p) => (
          <textarea
            {...p}
            className="input min-h-[96px] w-full"
            value={brief}
            placeholder={t('video.free.briefPlaceholder')}
            onChange={(e) => setBrief(e.currentTarget.value)}
          />
        )}
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t('video.free.duration', { s: seconds })}>
          {(p) => <input {...p} type="range" min={2} max={20} step={1} value={seconds} onChange={(e) => setSeconds(Number(e.currentTarget.value))} className="w-full accent-accent" />}
        </Field>
        <Field label={t('video.free.ratio')}>
          {(p) => (
            <Select {...p} value={ratio} onChange={(e) => setRatio(e.currentTarget.value as FreeScene['aspectRatio'])}>
              {FREE_SCENE_RATIOS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant={scene ? 'ghost' : 'primary'} onClick={() => void compose()} disabled={!!busy || !brief.trim()}>
          {busy === 'compose' ? t('video.free.composing') : scene ? t('video.free.again') : t('video.free.compose')}
        </Button>
        {scene && (
          <Button variant="primary" onClick={() => void render()} disabled={!!busy}>
            {busy === 'render' ? t('video.free.rendering') : t('video.free.render')}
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

      {job?.status === 'done' && job.videoHash && (
        <Banner tone="ok">
          {t('video.free.done')}{' '}
          <a className="underline" href={`/api/video/${job.videoHash}`} target="_blank" rel="noreferrer">
            {t('video.free.open')}
          </a>
        </Banner>
      )}
      {job && (job.status === 'queued' || job.status === 'rendering') && <p className="text-body-sm text-ink-muted">{t(job.status === 'queued' ? 'video.free.queued' : 'video.free.inProgress')}</p>}
    </div>
  )
}
