import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import {
  api,
  type ImageProfile,
  type ImagesConfig,
  type ImagesProfileConfig,
  type ImagesProfilePatch,
  type ImagesTestResult,
  type AdminUser,
  type VideoAccessMode,
  type VideoAccessScope,
} from '../lib/api'
import { AccountScope } from './VideoExportSettings'
import { SectionHead, SettingCard, SettingGroup, useScopeStatus, type SettingStatus } from './admin/parts'
import { PlacesSettings } from './admin/PlacesSettings'
import { checkVideoAvailability, type MuseVideoAvailability } from '../lib/muse'
import { STOCK_LABELS, STOCK_PROVIDERS, type StockProvider } from '../lib/videoLibrary'
import { Button, Field, Icon, Input, Select } from '../ui'
import { useT } from '../i18n'

/** Translation keys, resolved at render — `useT` only runs inside a component. */
const LABEL_KEYS: Record<string, string> = {
  pollinations: 'settings.imgLabelPollinations',
  fal: 'settings.imgLabelFal',
  'openai-image': 'settings.imgLabelOpenai',
  'cloudflare-workers-ai': 'settings.imgLabelCloudflare',
  'sd-webui': 'settings.imgLabelSdWebui',
  none: 'settings.imgLabelNone',
}

const HINT_KEYS: Record<string, string> = {
  '': 'settings.imgHintInherit',
  pollinations: 'settings.imgHintPollinations',
  fal: 'settings.imgHintFal',
  'openai-image': 'settings.imgHintOpenai',
  'cloudflare-workers-ai': 'settings.imgHintCloudflare',
  'sd-webui': 'settings.imgHintSdWebui',
  none: 'settings.imgHintNone',
}

type SecretName = 'pollinations' | 'fal' | 'openai' | 'cloudflare'

/**
 * One image profile's form. Rendered twice: the model that makes the pictures
 * embedded in the screen, and the (optional) model that makes the art-direction
 * reference Muse shows to the LLM.
 */
function ProfileForm({
  profile,
  title,
  summary,
  blurb,
  emptyLabel,
  emptyHint,
  providerIds,
  restriction,
  cfg,
  onConfig,
  'data-admin-setting': adminSetting,
}: {
  profile: ImageProfile
  title: string
  /** One sentence for the folded card; `blurb` is the whole explanation, inside. */
  summary: string
  blurb: React.ReactNode
  /** Non-empty only for an optional profile. What "" means differs per profile:
   *  inspiration inherits content, edit turns the feature off. */
  emptyLabel?: string
  /** What "" means, when it is not "inherit the content model". */
  emptyHint?: string
  /** Narrower than cfg.providers for the edit profile — see `restriction`. */
  providerIds?: string[]
  /** One sentence saying why some providers are absent from the list. */
  restriction?: string
  cfg: ImagesConfig
  onConfig: (c: ImagesConfig) => void
  'data-admin-setting': string
}) {
  const t = useT()
  const section: ImagesProfileConfig = cfg[profile]
  const options = providerIds ?? cfg.providers

  const [provider, setProvider] = useState(section.provider)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [testing, setTesting] = useState(false)
  const [test, setTest] = useState<ImagesTestResult | null>(null)

  // Editable fields (secrets stay empty = "keep the stored value").
  const [poToken, setPoToken] = useState('')
  const [falKey, setFalKey] = useState('')
  const [falModel, setFalModel] = useState('')
  const [falTimeout, setFalTimeout] = useState(300)
  const [oaBase, setOaBase] = useState('')
  const [oaModel, setOaModel] = useState('')
  const [oaKey, setOaKey] = useState('')
  const [cfAccount, setCfAccount] = useState('')
  const [cfModel, setCfModel] = useState('')
  const [cfToken, setCfToken] = useState('')
  const [sdBase, setSdBase] = useState('')
  const [sdSteps, setSdSteps] = useState(20)

  function hydrate(s: ImagesProfileConfig) {
    setProvider(s.provider)
    setFalModel(s.fal.model)
    setFalTimeout(s.fal.timeoutSec ?? 300)
    setOaBase(s.openai.baseUrl)
    setOaModel(s.openai.model)
    setCfAccount(s.cloudflare.accountId)
    setCfModel(s.cloudflare.model)
    setSdBase(s.sdWebui.baseUrl)
    setSdSteps(s.sdWebui.steps)
    setPoToken('')
    setFalKey('')
    setOaKey('')
    setCfToken('')
  }

  // Keyed on the profile's VALUE, not its object identity. Saving one profile
  // hands the parent a brand-new ImagesConfig, so both ProfileForms received a
  // `section` with a new identity and both re-hydrated — wiping the keys and
  // model you had just typed into the other one, with no warning. Comparing the
  // serialised value means only the profile that actually changed re-hydrates.
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (savedTimer.current) clearTimeout(savedTimer.current) }, [])

  const sectionKey = JSON.stringify(section)
  useEffect(() => {
    hydrate(section)
    // Re-hydrate only when the server view of THIS profile changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionKey])

  async function push(patch: ImagesProfilePatch) {
    const fresh = await api.admin.setImagesConfig({ [profile]: patch })
    onConfig(fresh)
    hydrate(fresh[profile])
  }

  async function save() {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      await push({
        provider,
        pollinations: { token: poToken || undefined },
        fal: { model: falModel, apiKey: falKey || undefined, timeoutSec: falTimeout },
        openai: { baseUrl: oaBase, model: oaModel, apiKey: oaKey || undefined },
        cloudflare: { accountId: cfAccount, model: cfModel, apiToken: cfToken || undefined },
        sdWebui: { baseUrl: sdBase, steps: sdSteps },
      })
      setSaved(true)
      // Tracked so it can be cleared on unmount — an untracked timer fires into
      // a component that is no longer there.
      if (savedTimer.current) clearTimeout(savedTimer.current)
      savedTimer.current = setTimeout(() => setSaved(false), 2500)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  async function clearSecret(which: SecretName) {
    if (!confirm(t('settings.clearKeyConfirm'))) return
    const patch: ImagesProfilePatch =
      which === 'pollinations'
        ? { pollinations: { token: null } }
        : which === 'fal'
          ? { fal: { apiKey: null } }
          : which === 'openai'
            ? { openai: { apiKey: null } }
            : { cloudflare: { apiToken: null } }
    try {
      await push(patch)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  async function runTest() {
    setTesting(true)
    setTest(null)
    try {
      setTest(await api.admin.testImagesProvider(provider, profile))
    } catch (e) {
      setTest({ ok: false, provider, error: e instanceof Error ? e.message : String(e) })
    } finally {
      setTesting(false)
    }
  }

  const secretSet = (isSet: boolean, which: SecretName) =>
    isSet ? (
      <span className="text-caption text-ok">
        ● {t('settings.keyStored')} —{' '}
        <button type="button" className="underline underline-offset-2 hover:text-ink" onClick={() => clearSecret(which)}>
          {t('settings.clearKey')}
        </button>
      </span>
    ) : (
      <span className="text-caption text-ink-faint">{t('settings.noKeyStored')}</span>
    )

  // What is SAVED, not the draft in the form.
  const savedModel: Record<string, string> = {
    fal: section.fal.model,
    'openai-image': section.openai.model,
    'cloudflare-workers-ai': section.cloudflare.model,
  }
  const status: SettingStatus =
    section.provider && section.provider !== 'none'
      ? {
          tone: 'ok',
          text: savedModel[section.provider] || (LABEL_KEYS[section.provider] ? t(LABEL_KEYS[section.provider]) : section.provider),
        }
      : { tone: 'off', text: section.provider === 'none' ? t(LABEL_KEYS.none) : (emptyLabel ?? t('dashboard.status.none')) }

  return (
    <SettingCard data-admin-setting={adminSetting} title={title} summary={summary} status={status}>
      <p className="measure mb-4 text-body-sm text-ink-muted">{blurb}</p>

      {error && <div className="mb-3 border border-danger/50 bg-danger/10 p-2 text-body-sm text-danger">{error}</div>}

      <label className="block">
        <span className="mb-1 block text-body-sm font-medium text-ink">{t('settings.provider')}</span>
        <select className="input w-full" value={provider} onChange={(e) => setProvider(e.target.value)}>
          {emptyLabel && <option value="">{emptyLabel}</option>}
          {options.map((id) => (
            <option key={id} value={id}>
              {LABEL_KEYS[id] ? t(LABEL_KEYS[id]) : id}
            </option>
          ))}
        </select>
      </label>
      <p className="mt-1.5 text-caption text-ink-muted">
        {provider === '' && emptyHint ? emptyHint : HINT_KEYS[provider] ? t(HINT_KEYS[provider]) : ''}
      </p>
      {/* Absence needs a reason. A shorter list with no explanation reads as a
          bug in the panel, and the missing entries are the ones an admin is most
          likely to already be paying for. */}
      {restriction && <p className="measure mt-1.5 text-caption text-ink-faint">{restriction}</p>}

      {/* Per-provider fields */}
      <div className="mt-4 space-y-3">
        {provider === 'pollinations' && (
          <label className="block">
            <span className="mb-1 block text-body-sm font-medium text-ink">{t('settings.tokenOptional')}</span>
            <input
              className="input w-full"
              type="password"
              placeholder={
                section.pollinations.hasToken
                  ? t('settings.tokenStoredPlaceholder')
                  : t('settings.pollinationsTokenPlaceholder')
              }
              value={poToken}
              onChange={(e) => setPoToken(e.target.value)}
            />
            <div className="mt-1">{secretSet(section.pollinations.hasToken, 'pollinations')}</div>
          </label>
        )}

        {provider === 'fal' && (
          <>
            <label className="block">
              <span className="mb-1 block text-body-sm font-medium text-ink">{t('settings.model')}</span>
              <input
                className="input w-full"
                value={falModel}
                onChange={(e) => setFalModel(e.target.value)}
                placeholder="fal-ai/flux/schnell"
              />
              <span className="mt-1 block text-caption text-ink-faint">
                {t('settings.falModelHint1')} <code>fal-ai/</code>
                {t('settings.falModelHint2')} <code>fal-ai/flux/schnell</code>{' '}
                {t('settings.falModelHintFast')} <code>bytedance/seedream/v5/pro/text-to-image</code>{' '}
                {t('settings.falModelHintSlow')}
              </span>
            </label>
            <label className="block">
              <span className="mb-1 block text-body-sm font-medium text-ink">{t('settings.timeoutSeconds')}</span>
              <input
                className="input w-32"
                type="number"
                min={30}
                max={900}
                value={falTimeout}
                onChange={(e) => setFalTimeout(Number(e.target.value))}
              />
              <span className="mt-1 block text-caption text-ink-faint">
                {t('settings.timeoutHint')}
              </span>
            </label>
            <label className="block">
              <span className="mb-1 block text-body-sm font-medium text-ink">{t('settings.apiKey')}</span>
              <input
                className="input w-full"
                type="password"
                placeholder={
                  section.fal.hasApiKey
                    ? t('settings.keyStoredPlaceholder')
                    : t('settings.falKeyPlaceholder')
                }
                value={falKey}
                onChange={(e) => setFalKey(e.target.value)}
              />
              <div className="mt-1">{secretSet(section.fal.hasApiKey, 'fal')}</div>
            </label>
          </>
        )}

        {provider === 'openai-image' && (
          <>
            <label className="block">
              <span className="mb-1 block text-body-sm font-medium text-ink">{t('settings.baseUrl')}</span>
              <input className="input w-full" value={oaBase} onChange={(e) => setOaBase(e.target.value)} placeholder="https://api.openai.com" />
            </label>
            <label className="block">
              <span className="mb-1 block text-body-sm font-medium text-ink">{t('settings.model')}</span>
              <input className="input w-full" value={oaModel} onChange={(e) => setOaModel(e.target.value)} placeholder="gpt-image-1 / dall-e-3" />
            </label>
            <label className="block">
              <span className="mb-1 block text-body-sm font-medium text-ink">{t('settings.apiKey')}</span>
              <input
                className="input w-full"
                type="password"
                placeholder={section.openai.hasApiKey ? t('settings.keyStoredPlaceholder') : 'sk-…'}
                value={oaKey}
                onChange={(e) => setOaKey(e.target.value)}
              />
              <div className="mt-1">{secretSet(section.openai.hasApiKey, 'openai')}</div>
            </label>
          </>
        )}

        {provider === 'cloudflare-workers-ai' && (
          <>
            <label className="block">
              <span className="mb-1 block text-body-sm font-medium text-ink">{t('settings.cfAccountId')}</span>
              <input className="input w-full" value={cfAccount} onChange={(e) => setCfAccount(e.target.value)} placeholder="a1b2c3…" />
            </label>
            <label className="block">
              <span className="mb-1 block text-body-sm font-medium text-ink">{t('settings.model')}</span>
              <input className="input w-full" value={cfModel} onChange={(e) => setCfModel(e.target.value)} placeholder="@cf/black-forest-labs/flux-1-schnell" />
            </label>
            <label className="block">
              <span className="mb-1 block text-body-sm font-medium text-ink">{t('settings.apiToken')}</span>
              <input
                className="input w-full"
                type="password"
                placeholder={
                  section.cloudflare.hasApiToken
                    ? t('settings.tokenStoredPlaceholder')
                    : t('settings.cfTokenPlaceholder')
                }
                value={cfToken}
                onChange={(e) => setCfToken(e.target.value)}
              />
              <div className="mt-1">{secretSet(section.cloudflare.hasApiToken, 'cloudflare')}</div>
            </label>
          </>
        )}

        {provider === 'sd-webui' && (
          <>
            <label className="block">
              <span className="mb-1 block text-body-sm font-medium text-ink">{t('settings.instanceUrl')}</span>
              <input className="input w-full" value={sdBase} onChange={(e) => setSdBase(e.target.value)} placeholder="http://127.0.0.1:7860" />
            </label>
            <label className="block">
              <span className="mb-1 block text-body-sm font-medium text-ink">{t('settings.sdSteps')}</span>
              <input
                className="input w-32"
                type="number"
                min={1}
                max={150}
                value={sdSteps}
                onChange={(e) => setSdSteps(Number(e.target.value))}
              />
            </label>
            <p className="flex items-start gap-2 text-caption text-warn">
              <Icon name="warning" size={16} />
              <span>{t('settings.sdWebuiWarn')}</span>
            </p>
          </>
        )}
      </div>

      {/* Actions */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary" onClick={save} disabled={saving}>
          {saving ? t('settings.saving') : t('common.save')}
        </button>
        {provider && (
          <button type="button" className="btn-ghost px-3 py-2 text-body-sm" onClick={runTest} disabled={testing}>
            {testing ? t('settings.testing') : t('settings.testImage')}
          </button>
        )}
        {saved && (
          <span className="flex items-center gap-1.5 text-body-sm text-ok">
            <Icon name="check" size={16} />
            {t('settings.savedLower')}
          </span>
        )}
        {test && (
          <span className={`flex items-center gap-1.5 text-body-sm ${test.ok ? 'text-ok' : 'text-danger'}`}>
            <Icon name={test.ok ? 'check' : 'close'} size={16} />
            {test.ok
              ? test.skipped
                ? t('settings.imgTestSkipped')
                : t('settings.imgTestOk', { kb: Math.round((test.bytes || 0) / 1024) })
              : test.error}
          </span>
        )}
      </div>
    </SettingCard>
  )
}

/**
 * Scroll-sequence video settings.
 *
 * Separate from the image profiles because it has a second prerequisite none of
 * them has: ffmpeg, which lives in the container rather than in this form. The
 * status line reports both halves — a configured provider is useless without
 * the binary, and the admin needs to know which one is missing before going
 * looking.
 */
function VideoForm({ cfg, onConfig }: { cfg: ImagesConfig; onConfig: (c: ImagesConfig) => void }) {
  const t = useT()
  const section = cfg.video

  const [provider, setProvider] = useState(section.provider)
  const [model, setModel] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [timeoutSec, setTimeoutSec] = useState(section.fal.timeoutSec)
  // How a clip is cut. Independent of the provider — an imported clip is cut by
  // the same three numbers as a generated one.
  const [fps, setFps] = useState(section.frames.fps)
  const [frameWidth, setFrameWidth] = useState(section.frames.width)
  const [maxFrames, setMaxFrames] = useState(section.frames.max)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<MuseVideoAvailability | null>(null)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    setProvider(section.provider)
    setModel(section.fal.model)
    setTimeoutSec(section.fal.timeoutSec)
    setApiKey('')
  }, [section])

  useEffect(() => {
    checkVideoAvailability().then(setStatus)
  }, [])

  async function recheck() {
    setChecking(true)
    try {
      const res = await fetch('/api/videos/recheck', { method: 'POST' })
      if (res.ok) setStatus(await res.json())
    } catch {
      /* the status line simply stays as it was */
    } finally {
      setChecking(false)
    }
  }

  async function save() {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const fresh = await api.admin.setImagesConfig({
        video: {
          provider,
          fal: { model, apiKey: apiKey || undefined, timeoutSec },
          frames: { fps, width: frameWidth, max: maxFrames },
        },
      })
      onConfig(fresh)
      setApiKey('')
      setSaved(true)
      await recheck()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <SettingCard
      data-admin-setting="videos"
      title={t('settings.videoTitle')}
      summary={t('dashboard.card.video')}
      status={
        section.provider && section.provider !== 'none'
          ? { tone: 'ok', text: section.fal.model }
          : { tone: 'off', text: t('settings.videoProviderOff') }
      }
    >
      <p className="measure text-body-sm text-ink-muted">{t('settings.videoBlurb')}</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label={t('settings.videoProvider')}>
          {(p) => (
            <Select {...p} value={provider} onChange={(e) => setProvider(e.target.value)}>
              <option value="">{t('settings.videoProviderOff')}</option>
              {cfg.videoProviders.map((id) => (
                <option key={id} value={id}>
                  {id === 'none' ? t('settings.imgLabelNone') : t('settings.imgLabelFal')}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('settings.videoModel')} hint={t('settings.videoModelHint')}>
          {(p) => (
            <Input
              {...p}
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="fal-ai/ltx-video"
            />
          )}
        </Field>
        <Field label={t('settings.videoKey')} hint={section.fal.hasApiKey ? t('settings.keyStored') : undefined}>
          {(p) => (
            <Input
              {...p}
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={section.fal.hasApiKey ? '••••••••' : ''}
              autoComplete="off"
            />
          )}
        </Field>
        <Field label={t('settings.videoTimeout')} hint={t('settings.videoTimeoutHint')}>
          {(p) => (
            <Input
              {...p}
              type="number"
              min={60}
              max={1800}
              value={timeoutSec}
              onChange={(e) => setTimeoutSec(Number(e.target.value) || 600)}
            />
          )}
        </Field>
      </div>

      {/* ---- how a clip is cut ----
          Its own block because these three are the only settings here that also
          govern IMPORTED clips, which reach none of the fields above. */}
      <h5 className="kicker mt-5">{t('settings.framesTitle')}</h5>
      <p className="measure mt-1 text-body-sm text-ink-muted">{t('settings.framesBlurb')}</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Field label={t('settings.framesFps')} hint={t('settings.framesFpsHint')}>
          {(p) => (
            <Input
              {...p}
              type="number"
              min={4}
              max={30}
              value={fps}
              onChange={(e) => setFps(Number(e.target.value) || section.frames.fps)}
            />
          )}
        </Field>
        <Field label={t('settings.framesWidth')} hint={t('settings.framesWidthHint')}>
          {(p) => (
            <Input
              {...p}
              type="number"
              min={320}
              max={1920}
              step={80}
              value={frameWidth}
              onChange={(e) => setFrameWidth(Number(e.target.value) || section.frames.width)}
            />
          )}
        </Field>
        <Field label={t('settings.framesMax')} hint={t('settings.framesMaxHint')}>
          {(p) => (
            <Input
              {...p}
              type="number"
              min={10}
              max={600}
              step={10}
              value={maxFrames}
              onChange={(e) => setMaxFrames(Number(e.target.value) || section.frames.max)}
            />
          )}
        </Field>
      </div>

      {/* The coupling, spelled out rather than left to be discovered: `max` is a
          COUNT, so raising the rate without raising it shortens the longest clip
          that survives intact. Showing the resulting duration is the only way
          that is obvious at the moment of typing. */}
      <p className="mt-2 font-mono text-caption text-ink-faint">
        {t('settings.framesBudget', {
          seconds: (maxFrames / Math.max(1, fps)).toFixed(1),
          frames: maxFrames,
          fps,
        })}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="primary" size="sm" onClick={save} disabled={saving}>
          {saving ? t('settings.saving') : t('common.save')}
        </Button>
        <Button variant="ghost" size="sm" onClick={recheck} disabled={checking}>
          <Icon name="refresh" size={15} />
          {t('settings.videoRecheck')}
        </Button>
        {saved && <span className="text-body-sm text-ok">{t('settings.saved')}</span>}
        {error && <span className="text-body-sm text-danger">{error}</span>}
      </div>

      {/* Both prerequisites, always both stated. */}
      {status && (
        <ul className="mt-3 space-y-1 text-caption">
          <li className={status.provider ? 'text-ok' : 'text-ink-faint'}>
            <Icon name={status.provider ? 'check' : 'close'} size={13} className="mr-1 inline-block" />
            {status.provider
              ? t('settings.videoStatusProviderOn', { model: status.model })
              : t('settings.videoStatusProviderOff')}
          </li>
          <li className={status.ffmpeg.available ? 'text-ok' : 'text-warn'}>
            <Icon name={status.ffmpeg.available ? 'check' : 'close'} size={13} className="mr-1 inline-block" />
            {status.ffmpeg.available
              ? status.ffmpeg.version || t('settings.videoStatusFfmpegOn')
              : t('settings.videoStatusFfmpegOff', { reason: status.ffmpeg.reason || '' })}
          </li>
        </ul>
      )}
    </SettingCard>
  )
}

/**
 * The model that cuts a picture out of its background (server/images/cutout.js).
 *
 * Optional, and empty is a real answer: the image model then stands in, as the
 * hint says. Set up, it is a model made for this — it returns the picture's own
 * pixels where an image model repaints them.
 */
function CutoutForm({ cfg, onConfig }: { cfg: ImagesConfig; onConfig: (c: ImagesConfig) => void }) {
  const t = useT()
  const section = cfg.cutout
  const [provider, setProvider] = useState(section?.provider ?? '')
  const [model, setModel] = useState(section?.fal.model ?? '')
  const [apiKey, setApiKey] = useState('')
  const [baseUrl, setBaseUrl] = useState(section?.rembg.baseUrl ?? '')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  if (!section) return null

  async function run(op: () => Promise<{ ok: boolean; text: string }>) {
    setBusy(true)
    setMessage(null)
    try {
      setMessage(await op())
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : String(e) })
    } finally {
      setBusy(false)
    }
  }
  const save = () =>
    run(async () => {
      onConfig(
        await api.admin.setImagesConfig({
          cutout: { provider, fal: { model, ...(apiKey ? { apiKey } : {}) }, rembg: { baseUrl } },
        }),
      )
      setApiKey('')
      return { ok: true, text: t('settings.saved') }
    })
  const test = () =>
    run(async () => {
      const r = await api.admin.testCutout()
      return { ok: r.ok, text: r.ok ? t('settings.cutoutTestOk') : (r.error ?? '') }
    })

  return (
    <SettingCard
      data-admin-setting="cutout"
      title={t('settings.cutoutTitle')}
      summary={t('dashboard.card.cutout')}
      status={
        section.provider === 'fal'
          ? { tone: 'ok', text: section.fal.model || 'fal.ai' }
          : section.provider === 'rembg'
            ? { tone: 'ok', text: t('settings.cutoutRembg') }
            : { tone: 'off', text: t('settings.cutoutNone') }
      }
    >
      <p className="measure mb-4 text-body-sm text-ink-muted">{t('settings.cutoutBlurb')}</p>
      <Field label={t('settings.provider')} hint={t(provider === 'fal' ? 'settings.cutoutHintFal' : provider === 'rembg' ? 'settings.cutoutHintRembg' : 'settings.cutoutHintNone')}>
        {(p) => (
          <Select {...p} value={provider} onChange={(e) => setProvider(e.currentTarget.value)}>
            <option value="">{t('settings.cutoutNone')}</option>
            <option value="fal">fal.ai (BiRefNet, Bria RMBG…)</option>
            <option value="rembg">{t('settings.cutoutRembg')}</option>
          </Select>
        )}
      </Field>
      {provider === 'fal' && (
        <div className="mt-3 space-y-3">
          <Field label={t('settings.model')}>
            {(p) => <Input {...p} value={model} spellCheck={false} placeholder="fal-ai/birefnet/v2" onChange={(e) => setModel(e.currentTarget.value)} />}
          </Field>
          <Field label={t('settings.apiKey')} hint={section.fal.hasApiKey ? t('settings.keyStored') : section.fal.borrowsKey ? t('settings.cutoutKeyBorrowed') : undefined}>
            {(p) => (
              <Input {...p} type="password" autoComplete="off" value={apiKey} placeholder={section.fal.hasApiKey ? '••••••••' : ''} onChange={(e) => setApiKey(e.currentTarget.value)} />
            )}
          </Field>
        </div>
      )}
      {provider === 'rembg' && (
        <div className="mt-3">
          <Field label={t('settings.baseUrl')}>
            {(p) => <Input {...p} value={baseUrl} spellCheck={false} placeholder="http://127.0.0.1:7000" onChange={(e) => setBaseUrl(e.currentTarget.value)} />}
          </Field>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="primary" size="sm" disabled={busy} onClick={() => void save()}>
          {busy ? t('settings.saving') : t('common.save')}
        </Button>
        {section.provider && section.provider === provider && (
          <Button variant="ghost" size="sm" disabled={busy} onClick={() => void test()}>
            {t('settings.testShort')}
          </Button>
        )}
        {message && <span className={`text-body-sm ${message.ok ? 'text-ok' : 'text-danger'}`}>{message.text}</span>}
      </div>
    </SettingCard>
  )
}

/**
 * Free stock footage: one API key per library, and nothing else to choose.
 *
 * A key is the whole switch — with one, the library appears in Media's search;
 * without, it is absent. Saved from its own button because it has nothing to do
 * with the paid provider above: an instance with no fal account at all is
 * exactly the one this is for. The test runs one real search, so "the key
 * works" means footage came back, not merely that nobody refused it.
 */
function StockForm({ cfg, onConfig }: { cfg: ImagesConfig; onConfig: (c: ImagesConfig) => void }) {
  const t = useT()
  const stock = cfg.video.stock ?? { pexels: { hasApiKey: false }, pixabay: { hasApiKey: false } }
  const keyed = STOCK_PROVIDERS.filter((p) => stock[p].hasApiKey)
  const [keys, setKeys] = useState<Record<StockProvider, string>>({ pexels: '', pixabay: '' })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tests, setTests] = useState<Partial<Record<StockProvider, { ok: boolean; text: string } | 'running'>>>({})

  async function persist(patch: Partial<Record<StockProvider, string | null>>) {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const fresh = await api.admin.setImagesConfig({
        video: {
          stock: {
            pexels: { apiKey: patch.pexels === undefined ? undefined : patch.pexels },
            pixabay: { apiKey: patch.pixabay === undefined ? undefined : patch.pixabay },
          },
        },
      })
      onConfig(fresh)
      setKeys({ pexels: '', pixabay: '' })
      setTests({})
      setSaved(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  async function runTest(p: StockProvider) {
    setTests((prev) => ({ ...prev, [p]: 'running' }))
    try {
      const res = await fetch('/api/admin/videos/stock-test', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider: p }),
      })
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; count?: number; error?: string }
      setTests((prev) => ({
        ...prev,
        [p]: j.ok
          ? { ok: true, text: t('settings.stockTestOk', { count: j.count ?? 0 }) }
          : { ok: false, text: j.error || `HTTP ${res.status}` },
      }))
    } catch (e) {
      setTests((prev) => ({ ...prev, [p]: { ok: false, text: e instanceof Error ? e.message : String(e) } }))
    }
  }

  return (
    <SettingCard
      data-admin-setting="stock-photos"
      title={t('settings.stockTitle')}
      summary={t('dashboard.card.stockKeys')}
      status={
        keyed.length
          ? { tone: 'ok', text: keyed.map((p) => STOCK_LABELS[p]).join(', ') }
          : { tone: 'off', text: t('dashboard.status.noKey') }
      }
    >
      <p className="measure text-body-sm text-ink-muted">{t('settings.stockBlurb')}</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {STOCK_PROVIDERS.map((p) => {
          const has = stock[p].hasApiKey
          const test = tests[p]
          return (
            <div key={p}>
              <Field
                label={t('settings.stockKey', { name: STOCK_LABELS[p] })}
                hint={has ? t('settings.keyStored') : t('settings.stockKeyWhere')}
              >
                {(fp) => (
                  <Input
                    {...fp}
                    type="password"
                    value={keys[p]}
                    onChange={(e) => setKeys((prev) => ({ ...prev, [p]: e.target.value }))}
                    placeholder={has ? '••••••••' : ''}
                    autoComplete="off"
                  />
                )}
              </Field>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-caption">
                <a href={STOCK_KEY_PAGE[p]} target="_blank" rel="noopener noreferrer" className="text-ink-faint underline underline-offset-2">
                  {t('settings.stockGetKey')}
                </a>
                {has && (
                  <>
                    <Button variant="ghost" size="sm" onClick={() => void runTest(p)} disabled={test === 'running'}>
                      {test === 'running' ? t('settings.stockTesting') : t('settings.stockTest')}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => void persist({ [p]: null })} disabled={saving}>
                      {t('settings.stockRemove')}
                    </Button>
                  </>
                )}
                {test && test !== 'running' && (
                  <span className={test.ok ? 'text-ok' : 'text-danger'}>{test.text}</span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          size="sm"
          onClick={() => void persist({ pexels: keys.pexels || undefined, pixabay: keys.pixabay || undefined })}
          disabled={saving || (!keys.pexels.trim() && !keys.pixabay.trim())}
        >
          {saving ? t('settings.saving') : t('common.save')}
        </Button>
        {saved && <span className="text-body-sm text-ok">{t('settings.saved')}</span>}
        {error && <span className="text-body-sm text-danger">{error}</span>}
      </div>
    </SettingCard>
  )
}

/**
 * Who may use which kind of clip: generated (paid per use) and free (stock
 * libraries). Two scopes with Motion's own control, because they are the same
 * kind of decision about the same accounts; a third vocabulary for "who may"
 * would be one more thing to learn. An account in neither sees no video
 * option at all, and the server refuses it whatever the panel shows.
 */
function VideoAccessForm({ cfg, onConfig }: { cfg: ImagesConfig; onConfig: (c: ImagesConfig) => void }) {
  const t = useT()
  const current = cfg.video.access ?? {
    generated: { mode: 'all' as const, userIds: [] },
    stock: { mode: 'all' as const, userIds: [] },
  }
  const modes = cfg.video.accessModes ?? (['all', 'allowlist'] as VideoAccessMode[])
  const scopeStatus = useScopeStatus()
  // Two scopes, one line: said as one only when they are.
  const sameScope = JSON.stringify(current.generated) === JSON.stringify(current.stock)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [generated, setGenerated] = useState<VideoAccessScope>(current.generated)
  const [stock, setStock] = useState<VideoAccessScope>(current.stock)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.admin
      .listUsers()
      .then(setUsers)
      .catch(() => setUsers([]))
  }, [])

  const toggle = (set: (fn: (s: VideoAccessScope) => VideoAccessScope) => void) => (id: string) => {
    setSaved(false)
    set((s) => ({ ...s, userIds: s.userIds.includes(id) ? s.userIds.filter((x) => x !== id) : [...s.userIds, id] }))
  }

  async function save() {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const fresh = await api.admin.setImagesConfig({ video: { access: { generated, stock } } })
      onConfig(fresh)
      setSaved(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <SettingCard
      data-admin-setting="video-access"
      title={t('settings.videoAccessTitle')}
      summary={t('dashboard.card.videoAccess')}
      status={sameScope ? scopeStatus(current.generated.mode, current.generated.userIds) : { tone: 'ok', text: t('dashboard.status.perKind') }}
    >
      <p className="measure text-body-sm text-ink-muted">{t('settings.videoAccessBlurb')}</p>

      <AccountScope
        modes={modes}
        access={generated.mode}
        onAccess={(mode) => {
          setGenerated((s) => ({ ...s, mode }))
          setSaved(false)
        }}
        allowed={generated.userIds}
        onToggle={toggle(setGenerated)}
        users={users}
        labels={{
          title: 'settings.videoAccessGenerated',
          help: 'settings.videoAccessGeneratedHelp',
          listTitle: 'settings.videoAccessGeneratedList',
          empty: 'settings.videoAccessEmpty',
          allNote: 'settings.videoAccessAllNote',
        }}
      />
      <AccountScope
        modes={modes}
        access={stock.mode}
        onAccess={(mode) => {
          setStock((s) => ({ ...s, mode }))
          setSaved(false)
        }}
        allowed={stock.userIds}
        onToggle={toggle(setStock)}
        users={users}
        labels={{
          title: 'settings.videoAccessStock',
          help: 'settings.videoAccessStockHelp',
          listTitle: 'settings.videoAccessStockList',
          empty: 'settings.videoAccessEmpty',
          allNote: 'settings.videoAccessAllNote',
        }}
        footnote="settings.videoAccessNote"
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="primary" size="sm" onClick={() => void save()} disabled={saving}>
          {saving ? t('settings.saving') : t('common.save')}
        </Button>
        {saved && <span className="text-body-sm text-ok">{t('settings.saved')}</span>}
        {error && <span className="text-body-sm text-danger">{error}</span>}
      </div>
    </SettingCard>
  )
}

/**
 * Free stock PHOTOS, for Muse's hero and Motion Ultra's series when the
 * composer says "Images: free", and for the search in Media → Images.
 *
 * Only a question of WHO: the keys are the footage keys, pasted once under
 * Videos, because a Pexels or Pixabay key is not scoped to one medium. The card
 * says which libraries those keys turn on, so an administrator does not look for
 * a second place to paste them — and says plainly when there are none, since an
 * access list over a feature with no key opens nothing.
 */
function StockImagesForm({ cfg, onConfig }: { cfg: ImagesConfig; onConfig: (c: ImagesConfig) => void }) {
  const t = useT()
  const keyed = STOCK_PROVIDERS.filter((p) => cfg.video.stock?.[p]?.hasApiKey)
  return (
    <ImageScopeForm
      data-admin-setting="stock-images"
      cfg={cfg}
      onConfig={onConfig}
      field="stockImages"
      title="settings.stockImagesTitle"
      summary="dashboard.card.stockImages"
      blurb="settings.stockImagesBlurb"
      // An access list over a feature with no key opens nothing.
      off={keyed.length ? undefined : t('dashboard.status.noKey')}
      status={
        <p className={`mt-2 text-body-sm ${keyed.length ? 'text-ok' : 'text-warn'}`}>
          {keyed.length
            ? t('settings.stockImagesKeys', { names: keyed.map((p) => STOCK_LABELS[p]).join(', ') })
            : t('settings.stockImagesNoKey')}
        </p>
      }
      labels={{
        title: 'settings.stockImagesAccess',
        help: 'settings.stockImagesAccessHelp',
        listTitle: 'settings.stockImagesAccessList',
        empty: 'settings.videoAccessEmpty',
        allNote: 'settings.videoAccessAllNote',
      }}
      footnote="settings.stockImagesNote"
    />
  )
}

/**
 * Who may GENERATE a picture — the images' twin of "AI-generated videos".
 *
 * It was missing: the only per-account brake on a paid picture was the free
 * plan, which also swaps the text model and counts a quota. An account left out
 * here is told "no image model" (GET /api/images/providers) and refused by name
 * if it asks anyway, so the composer falls back to the free libraries.
 */
function GeneratedImagesForm({ cfg, onConfig }: { cfg: ImagesConfig; onConfig: (c: ImagesConfig) => void }) {
  return (
    <ImageScopeForm
      data-admin-setting="generated-images"
      cfg={cfg}
      onConfig={onConfig}
      field="generatedImages"
      title="settings.generatedImagesTitle"
      summary="dashboard.card.generatedImages"
      blurb="settings.generatedImagesBlurb"
      labels={{
        title: 'settings.generatedImagesAccess',
        help: 'settings.generatedImagesAccessHelp',
        listTitle: 'settings.generatedImagesAccessList',
        empty: 'settings.videoAccessEmpty',
        allNote: 'settings.videoAccessAllNote',
      }}
      footnote="settings.generatedImagesNote"
    />
  )
}

/** One per-account image scope, as a card: the two above differ only in words. */
function ImageScopeForm({
  cfg,
  onConfig,
  field,
  title,
  summary,
  blurb,
  status,
  off,
  labels,
  footnote,
  'data-admin-setting': adminSetting,
}: {
  cfg: ImagesConfig
  onConfig: (c: ImagesConfig) => void
  field: 'stockImages' | 'generatedImages'
  title: string
  summary: string
  blurb: string
  status?: ReactNode
  /** Why the feature is closed to everyone, whatever the list says. */
  off?: string
  labels: ComponentProps<typeof AccountScope>['labels']
  footnote: string
  'data-admin-setting': string
}) {
  const t = useT()
  const scopeStatus = useScopeStatus()
  const modes = cfg.video.accessModes ?? (['all', 'allowlist'] as VideoAccessMode[])
  const [users, setUsers] = useState<AdminUser[]>([])
  const [scope, setScope] = useState<VideoAccessScope>(cfg[field]?.access ?? { mode: 'all', userIds: [] })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.admin
      .listUsers()
      .then(setUsers)
      .catch(() => setUsers([]))
  }, [])

  async function save() {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      onConfig(await api.admin.setImagesConfig({ [field]: { access: scope } }))
      setSaved(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <SettingCard
      data-admin-setting={adminSetting}
      title={t(title)}
      summary={t(summary)}
      status={off ? { tone: 'off', text: off } : scopeStatus(cfg[field]?.access?.mode, cfg[field]?.access?.userIds)}
    >
      <p className="measure text-body-sm text-ink-muted">{t(blurb)}</p>
      {status}

      <div className="mt-4">
        <AccountScope
          bare
          modes={modes}
          access={scope.mode}
          onAccess={(mode) => {
            setScope((s) => ({ ...s, mode }))
            setSaved(false)
          }}
          allowed={scope.userIds}
          onToggle={(id) => {
            setSaved(false)
            setScope((s) => ({ ...s, userIds: s.userIds.includes(id) ? s.userIds.filter((x) => x !== id) : [...s.userIds, id] }))
          }}
          users={users}
          labels={labels}
          footnote={footnote}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="primary" size="sm" onClick={() => void save()} disabled={saving}>
          {saving ? t('settings.saving') : t('common.save')}
        </Button>
        {saved && <span className="text-body-sm text-ok">{t('settings.saved')}</span>}
        {error && <span className="text-body-sm text-danger">{error}</span>}
      </div>
    </SettingCard>
  )
}

/** Where each library hands out its free key. */
const STOCK_KEY_PAGE: Record<StockProvider, string> = {
  pexels: 'https://www.pexels.com/api/',
  pixabay: 'https://pixabay.com/api/docs/',
}

/** The images config both pages edit: one document on the server, two subjects on screen. */
function useImagesConfig() {
  const [cfg, setCfg] = useState<ImagesConfig | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    api.admin
      .getImagesConfig()
      .then(setCfg)
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
  }, [])
  return { cfg, setCfg, error }
}

/**
 * Admin → Images. Three profiles, because the three jobs need different models:
 * the art-direction reference must render a convincing site/app layout (slower,
 * stronger model), hero/product pictures want to be fast and cheap, and
 * image-to-image is a different endpoint that most text-to-image ids do not
 * have at all. Then the pictures that are found rather than made, and who may
 * use either. Secrets are stored server-side and never returned.
 */
export function ImagesSection() {
  const t = useT()
  const { cfg, setCfg, error } = useImagesConfig()
  return (
    <section>
      <SectionHead
        section="images"
        blurb={
          <>
            {t('settings.imagesBlurb1')} <strong>{t('settings.imagesBlurbStrong')}</strong>
            {t('settings.imagesBlurb2')}
          </>
        }
      />
      {!cfg ? (
        <p className="text-body text-ink-faint">{error || t('common.loading')}</p>
      ) : (
        <>
          <SettingGroup title={t('dashboard.images.models')}>
            <ProfileForm
              data-admin-setting="images"
              profile="content"
              title={t('settings.imgProfileContent')}
              summary={t('dashboard.card.imgContent')}
              blurb={
                <>
                  {t('settings.imgContent1')} <strong>{t('settings.imgContentEmbedded')}</strong>
                  {t('settings.imgContent2')} <strong>{t('settings.imgContentFastCheap')}</strong>.
                </>
              }
              cfg={cfg}
              onConfig={setCfg}
            />
            <ProfileForm
              data-admin-setting="image-inspiration"
              profile="inspiration"
              title={t('settings.imgProfileInspiration')}
              summary={t('dashboard.card.imgInspiration')}
              blurb={
                <>
                  {t('settings.imgInsp1')} <strong>{t('settings.imgInspRef')}</strong> {t('settings.imgInsp2')} {t('settings.imgInspFaint')}
                </>
              }
              emptyLabel={t('settings.imgEmptyInspiration')}
              cfg={cfg}
              onConfig={setCfg}
            />
            <ProfileForm
              data-admin-setting="image-edit"
              profile="edit"
              title={t('settings.imgProfileEdit')}
              summary={t('dashboard.card.imgEdit')}
              blurb={
                <>
                  {t('settings.imgEdit1')} <strong>{t('settings.imgEditFromImage')}</strong>
                  {t('settings.imgEdit2')} {t('settings.imgEditFaint')}
                </>
              }
              emptyLabel={t('settings.imgEmptyEdit')}
              emptyHint={t('settings.imgHintEditOff')}
              providerIds={cfg.editProviders}
              restriction={t('settings.imgEditRestriction')}
              cfg={cfg}
              onConfig={setCfg}
            />
            <CutoutForm cfg={cfg} onConfig={setCfg} />
          </SettingGroup>

          {/* The free libraries' keys sit with the pictures although clips use
              them too: pasted under Videos, nobody looking for free photos
              found them. */}
          <SettingGroup title={t('dashboard.images.free')}>
            <StockForm cfg={cfg} onConfig={setCfg} />
          </SettingGroup>

          <SettingGroup title={t('dashboard.images.access')}>
            <GeneratedImagesForm cfg={cfg} onConfig={setCfg} />
            <StockImagesForm cfg={cfg} onConfig={setCfg} />
          </SettingGroup>

          {/* Drawn from a real map rather than made by a model: with the
              pictures because that is where somebody looking for "a map of
              the street" opens Admin. */}
          <SettingGroup title={t('dashboard.images.places')}>
            <PlacesSettings />
          </SettingGroup>
        </>
      )}
    </section>
  )
}

/** Admin → Videos: the clips a page scrolls through, and who may use them. */
export function VideosSection() {
  const t = useT()
  const { cfg, setCfg, error } = useImagesConfig()
  return (
    <section>
      <SectionHead section="videos" blurb={t('dashboard.videos.blurb')} />
      {!cfg ? (
        <p className="text-body text-ink-faint">{error || t('common.loading')}</p>
      ) : (
        <SettingGroup>
          <VideoForm cfg={cfg} onConfig={setCfg} />
          <VideoAccessForm cfg={cfg} onConfig={setCfg} />
        </SettingGroup>
      )}
    </section>
  )
}
