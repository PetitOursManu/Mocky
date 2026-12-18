import { useEffect, useRef, useState, type ReactNode } from 'react'
import AssistantConnections from './AssistantConnections'
import {
  PROVIDERS,
  type Settings,
  loadSettings,
  saveSettings,
} from '../lib/settings'
import { listModels, testConnection, type TestResult } from '../lib/provider'
import { groupProviders, providerGroupKey } from '../lib/providerGroups'
import { api, SPEND_PERIODS, type AccountPlan, type AuthUser } from '../lib/api'
import { Banner, Button, Field, Icon, IconButton, Input, Segmented, Select } from '../ui'
import { LANGS, useLang, useT } from '../i18n'
import ReasoningSelect from './ReasoningSelect'
import { readReasoning } from '../lib/reasoning'
import ChimeSetting from './ChimeSetting'
import BrandSection from './BrandSection'
import { modelTitle, type TextModelChoice } from '../lib/textModels'
import KosmyBoardLink from './KosmyBoardLink'
import SprixyLink from './SprixyLink'
import CreditsSection from './CreditsSection'
import ExportApps from './ExportApps'
import { SettingCard, SettingGroup, SettingSwitch, type SettingStatus } from './admin/parts'
import type { IconName } from '../ui'

type TestState =
  | { status: 'idle' }
  | { status: 'testing' }
  | { status: 'done'; result: TestResult }

type ModelsState = 'idle' | 'loading' | 'loaded' | 'error'

type SettingsSectionId = 'model' | 'brand' | 'account' | 'apps' | 'assistants' | 'browser' | 'credits'
type SettingsGroupId = 'account' | 'browser'

/**
 * The menu, as Admin's sections.ts draws its own: one subject per section, and
 * the groups answer the question people kept asking of this page — is this
 * kept on my ACCOUNT (every browser sees it) or only in THIS browser? The text
 * model sits in the first group although its personal key stays local (F4):
 * the choice between the instance's model and one's own key is on the account,
 * and the card for the key says where the key is.
 */
const SETTINGS_GROUPS: Array<{ id: SettingsGroupId | null; sections: Array<{ id: SettingsSectionId; icon: IconName }> }> = [
  {
    id: 'account',
    sections: [
      { id: 'model', icon: 'wand' },
      { id: 'brand', icon: 'star' },
      { id: 'account', icon: 'user' },
      { id: 'apps', icon: 'plug' },
      { id: 'assistants', icon: 'link' },
    ],
  },
  { id: 'browser', sections: [{ id: 'browser', icon: 'settings' }] },
  { id: null, sections: [{ id: 'credits', icon: 'list' }] },
]

/** What a signed-out page cannot show: each of these reads or writes the account. */
const ACCOUNT_ONLY = new Set<SettingsSectionId>(['brand', 'apps', 'assistants'])

/** Remembered per browser, like Admin's. */
const SETTINGS_SECTION_KEY = 'mocky.settings.section'

function loadSettingsSection(): SettingsSectionId {
  try {
    const v = localStorage.getItem(SETTINGS_SECTION_KEY)
    if (SETTINGS_GROUPS.some((g) => g.sections.some((s) => s.id === v))) return v as SettingsSectionId
  } catch {
    /* private mode */
  }
  return 'model'
}

/** Must match MIN_NEW_PASSWORD in server/index.js — the server is the authority. */
const MIN_PASSWORD = 8

export default function SettingsPanel() {
  const t = useT()
  const [lang, setLang] = useLang()
  const [settings, setSettings] = useState<Settings>(() => loadSettings())
  const [showKey, setShowKey] = useState(false)
  const [test, setTest] = useState<TestState>({ status: 'idle' })
  const [savedFlash, setSavedFlash] = useState(false)
  const [models, setModels] = useState<string[]>([])
  const [modelsState, setModelsState] = useState<ModelsState>('idle')
  const [modelsError, setModelsError] = useState<string | null>(null)
  const [section, setSection] = useState<SettingsSectionId>(loadSettingsSection)
  /** The phone's dropdown of sections. */
  const [navOpen, setNavOpen] = useState(false)
  useEffect(() => {
    if (!navOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setNavOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navOpen])
  const rootRef = useRef<HTMLDivElement>(null)
  /** How many export applications the account has; null until ExportApps has asked. */
  const [appsCount, setAppsCount] = useState<number | null>(null)
  /** Whether this instance offers a Kosmy Board link: an empty card otherwise. */
  const [kosmyEnabled, setKosmyEnabled] = useState(false)
  const settingsRef = useRef(settings)
  settingsRef.current = settings
  // Who is signed in — the password form needs an account, and a forced change
  // asked by an admin has to be announced here.
  const [account, setAccount] = useState<AuthUser | null>(null)
  useEffect(() => {
    api
      .me()
      .then((u) => {
        setAccount(u)
        // An administrator asked for a new password: that is the page to open on.
        if (u?.mustChangePassword) setSection('account')
      })
      .catch(() => setAccount(null))
  }, [])
  // The plan, as this account sees it: its name, what it may still spend where
  // an administrator set a limit and — on the free plan — which model answers
  // and how much of the day is left. Null until the server has answered.
  const [accountPlan, setAccountPlan] = useState<AccountPlan | null>(null)
  useEffect(() => {
    api
      .plan()
      .then(setAccountPlan)
      .catch(() => setAccountPlan(null))
  }, [])
  const plan = accountPlan?.plan === 'free' ? accountPlan : null
  /** The spending limits that apply, as sentences: one per window an administrator limited. */
  const spendLines = SPEND_PERIODS.flatMap((k) => {
    const w = accountPlan?.spend?.[k]
    return w ? [t(`plan.spendUsage.${k}`, { spent: w.spent.toFixed(2), limit: w.limit.toFixed(2) })] : []
  })
  // When an admin set an instance-wide model, there is nothing to fill in here
  // — unless this account chose its own key over it (server/own-text.js).
  const [managed, setManaged] = useState<{
    model: string | null
    provider: string | null
    inspirationModel?: string | null
  } | null>(null)
  /**
   * The choice between the instance's model and this account's own key. Null
   * when the instance has no model for this account: then the form below is
   * the only way to generate, and there is nothing to choose.
   */
  const [source, setSource] = useState<{
    own: boolean
    allowed: boolean
    instance: { model: string; provider: string; label?: string; note?: string }
  } | null>(null)
  /** The models the administrator offers this account beside the instance's own (lib/textModels.ts). */
  const [choices, setChoices] = useState<{ list: TextModelChoice[]; picked: string | null }>({ list: [], picked: null })
  const [sourceBusy, setSourceBusy] = useState(false)
  const [sourceError, setSourceError] = useState<string | null>(null)
  function loadSource() {
    return api
      .config()
      .then((c) => {
        const tp = c.textProvider
        setKosmyEnabled(Boolean(c.kosmyBoard?.enabled))
        setManaged(
          tp?.configured
            ? { model: tp.model, provider: tp.provider, inspirationModel: tp.inspirationModel ?? null }
            : null,
        )
        setChoices({ list: tp?.choices ?? [], picked: tp?.own ? null : (tp?.choice ?? null) })
        setSource(tp?.instance ? { own: Boolean(tp.own), allowed: tp.ownAllowed !== false, instance: tp.instance } : null)
      })
      .catch(() => {
        setManaged(null)
        setSource(null)
      })
  }
  useEffect(() => {
    loadSource()
  }, [])

  async function chooseSource(own: boolean) {
    setSourceBusy(true)
    setSourceError(null)
    try {
      const s = settingsRef.current
      await api.setTextSource(own ? { own: true, provider: s.provider, model: s.model } : { own: false })
      await loadSource()
      setTest({ status: 'idle' })
    } catch (e) {
      setSourceError(e instanceof Error ? e.message : String(e))
    } finally {
      setSourceBusy(false)
    }
  }

  async function chooseModel(id: string | null) {
    setSourceBusy(true)
    setSourceError(null)
    try {
      await api.setTextModel(id)
      await loadSource()
      setTest({ status: 'idle' })
    } catch (e) {
      setSourceError(e instanceof Error ? e.message : String(e))
    } finally {
      setSourceBusy(false)
    }
  }

  // On its own key, the account keeps the administrator told WHICH provider and
  // model it uses (the badge in Admin → Users) — never the key. Debounced: the
  // model field is typed into.
  const own = source?.own === true
  useEffect(() => {
    if (!own) return
    const timer = setTimeout(() => {
      api.setTextSource({ own: true, provider: settings.provider, model: settings.model }).catch(() => {})
    }, 800)
    return () => clearTimeout(timer)
  }, [own, settings.provider, settings.model])

  // Persist on every change so the form is the source of truth in localStorage.
  useEffect(() => {
    saveSettings(settings)
    setSavedFlash(true)
    const timer = setTimeout(() => setSavedFlash(false), 1200)
    return () => clearTimeout(timer)
  }, [settings])

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((s) => ({ ...s, [key]: value }))
    setTest({ status: 'idle' })
  }

  const activeProvider = PROVIDERS.find((p) => p.id === settings.provider) ?? PROVIDERS[0]

  async function loadModels() {
    setModelsState('loading')
    setModelsError(null)
    const res = await listModels(settingsRef.current)
    if (res.ok) {
      setModels(res.models)
      setModelsState('loaded')
    } else {
      setModels([])
      setModelsState('error')
      // A provider with no listing is not a failure: the free-text field below
      // takes the id, and saying so beats a bare "HTTP 404".
      setModelsError(res.noListing ? t('settings.modelsNoListing') : (res.error ?? t('settings.modelsLoadFailed')))
    }
  }

  // Auto-load the model list on first mount when we already have credentials.
  useEffect(() => {
    if (settingsRef.current.baseUrl.trim()) loadModels()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function onTest() {
    setTest({ status: 'testing' })
    const result = await testConnection(settings)
    setTest({ status: 'done', result })
    if (result.models && result.models.length) {
      setModels([...result.models].sort((a, b) => a.localeCompare(b)))
      setModelsState('loaded')
    }
  }

  const modelOptions = Array.from(new Set([settings.model, ...models].filter(Boolean)))

  const signedIn = account !== null
  const visible = SETTINGS_GROUPS.map((g) => ({
    ...g,
    sections: g.sections.filter((s) => signedIn || !ACCOUNT_ONLY.has(s.id)),
  })).filter((g) => g.sections.length > 0)
  const all = visible.flatMap((g) => g.sections)
  const current = all.find((s) => s.id === section) ?? all[0]

  function pick(id: SettingsSectionId) {
    setSection(id)
    setNavOpen(false)
    try {
      localStorage.setItem(SETTINGS_SECTION_KEY, id)
    } catch {
      /* a convenience only */
    }
    // Opened from low on a long section: start the next one at its top.
    if (rootRef.current && rootRef.current.getBoundingClientRect().top < 0) rootRef.current.scrollIntoView({ block: 'start' })
  }

  const providerStatus: SettingStatus = settings.model.trim()
    ? { tone: settings.apiKey.trim() || !activeProvider.keyUrl ? 'ok' : 'warn', text: `${settings.model} · ${activeProvider.label}` }
    : { tone: 'warn', text: t('settings.card.noModel') }

  const navRows = visible.map((g) => (
    <li key={g.id ?? 'end'} className="pb-1.5">
      {g.id && (
        <span id={`settings-group-${g.id}`} className="kicker block px-5 pb-1 pt-2.5">
          {t(`settings.group.${g.id}`)}
        </span>
      )}
      <ul aria-labelledby={g.id ? `settings-group-${g.id}` : undefined}>
        {g.sections.map((s) => {
          const active = s.id === current.id
          return (
            <li key={s.id}>
              <button
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => pick(s.id)}
                className={
                  'tap-target mx-2 flex w-[calc(100%-1rem)] items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-1.5 text-left text-body-sm transition ' +
                  (active ? 'bg-selected font-medium text-on-selected' : 'text-ink-muted hover:bg-ink/5 hover:text-ink')
                }
              >
                <Icon name={s.icon} size={17} className="shrink-0" />
                <span className="min-w-0 flex-1 truncate">{t(`settings.nav.${s.id}`)}</span>
                {s.id === 'account' && account?.mustChangePassword && (
                  <span className="rounded-full bg-warn/15 px-1.5 font-mono text-caption text-warn">!</span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </li>
  ))

  const body = (() => {
    switch (current.id) {
      case 'model':
        return (
          <>
            <Head
              id="model"
              blurb={t('settings.blurb.model')}
              actions={
                <span
                  className={`flex items-center gap-1.5 text-body-sm text-ok transition-opacity ${savedFlash ? 'opacity-100' : 'opacity-0'}`}
                >
                  <Icon name="check" size={16} />
                  {t('settings.saved')}
                </span>
              }
            />
            {plan && (
              <Banner tone="info" title={t('plan.cardTitle')} className="mb-6">
                <span className="block">{t('plan.cardBody')}</span>
                <span className="mt-1 block">
                  {plan.model ? t('plan.model', { model: plan.model }) : source?.own ? t('plan.ownChosen') : t('plan.ownKey')}
                  {plan.model && (
                    <>
                      {' '}
                      {plan.dailyLimit ? t('plan.usage', { used: plan.used, limit: plan.dailyLimit }) : t('plan.unlimited')}
                    </>
                  )}
                </span>
                {spendLines.map((line) => (
                  <span key={line} className="mt-1 block">
                    {line}
                  </span>
                ))}
                <span className="mt-1 block text-ink-faint">
                  {account?.role === 'admin' ? t('plan.testBadgeTitle') : t('plan.askAdmin')}
                </span>
              </Banner>
            )}
            {/* A paid plan says its name too — there are two of them now — and
                what it may still spend, when an administrator set a limit. */}
            {accountPlan && accountPlan.plan !== 'free' && (
              <Banner tone="info" title={t('plan.cardTitlePaid', { plan: t(`plan.${accountPlan.plan}`) })} className="mb-6">
                <span className="block">{t('plan.cardBodyPaid')}</span>
                {spendLines.map((line) => (
                  <span key={line} className="mt-1 block">
                    {line}
                  </span>
                ))}
                {account?.role === 'admin' && accountPlan.plan !== 'plus' && (
                  <span className="mt-1 block text-ink-faint">{t('plan.testBadgeTitle')}</span>
                )}
              </Banner>
            )}

            {(source || choices.list.length > 0) && (
              <SettingGroup title={t('settings.textSource')}>
                <div role="radiogroup" aria-label={t('settings.textSource')} className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {source && (
                    <SourceChoice
                      checked={!source.own && !choices.picked}
                      disabled={sourceBusy}
                      onChoose={() => (choices.list.length ? chooseModel(null) : chooseSource(false))}
                      // The name and the comment an administrator gave the instance's model, when they did.
                      title={modelTitle({ name: source.instance.label || t('settings.textSourceInstance'), note: source.instance.note ?? '' })}
                      detail={`${source.instance.model} · ${source.instance.provider}`}
                    />
                  )}
                  {choices.list.map((c) => (
                    <SourceChoice
                      key={c.id}
                      checked={choices.picked === c.id}
                      disabled={sourceBusy}
                      onChoose={() => chooseModel(c.id)}
                      title={modelTitle({ name: c.label, note: c.note ?? '' })}
                      detail={`${c.model} · ${c.provider}`}
                    />
                  ))}
                  {source && (
                    <SourceChoice
                      checked={source.own}
                      disabled={sourceBusy || (!source.allowed && !source.own)}
                      onChoose={() => chooseSource(true)}
                      title={t('settings.textSourceOwn')}
                      detail={source.allowed ? t('settings.textSourceOwnDetail') : t('settings.textSourceOwnClosed')}
                    />
                  )}
                  {/* The instance has no model of its own: the way back from a picked
                      one is the form below, with the person's own key. */}
                  {!source && (
                    <SourceChoice
                      checked={!choices.picked}
                      disabled={sourceBusy}
                      onChoose={() => chooseModel(null)}
                      title={t('settings.textSourceOwn')}
                      detail={t('settings.textSourceOwnDetail')}
                    />
                  )}
                </div>
                {source?.own && (
                  <p className="measure mt-1 flex items-start gap-2 text-body-sm text-ink-muted">
                    <Icon name="key" size={16} className="mt-0.5 shrink-0" />
                    <span>{t('settings.textSourceOwnNote')}</span>
                  </p>
                )}
                {sourceError && <p className="text-body-sm text-danger">{sourceError}</p>}
              </SettingGroup>
            )}

            <SettingGroup title={t('settings.group.engine')}>
              {/* An admin can set one model for the whole instance. When they have,
                  there is nothing to ask for — only who is in charge. */}
              {managed ? (
                <div className="rounded-xl border border-line bg-raised px-4 py-3">
                  <span className="block text-body font-medium text-ink">{t('settings.instanceModel')}</span>
                  <span className="mt-0.5 block text-body text-accent-ink">
                    {managed.model || '—'}
                    {managed.provider && <span className="text-ink-muted"> · {managed.provider}</span>}
                  </span>
                  <p className="measure mt-2 text-body-sm text-ink-muted">{t('settings.managedBlurb')}</p>
                  {managed.inspirationModel && (
                    <p className="mt-3 flex items-start gap-2 border-t border-line-soft pt-3 text-body-sm text-ink-muted">
                      <Icon name="muse" size={16} className="mt-0.5 shrink-0" />
                      <span>
                        {t('settings.museDossierWith')}{' '}
                        <strong className="font-medium text-ink">{managed.inspirationModel}</strong>.
                      </span>
                    </p>
                  )}
                </div>
              ) : (
                <SettingCard
                  title={t('settings.providerConnection')}
                  summary={t('settings.card.providerSummary')}
                  status={providerStatus}
                  open={!settings.apiKey.trim() && Boolean(activeProvider.keyUrl)}
                >
                  <ProviderForm
                    settings={settings}
                    setSettings={setSettings}
                    update={update}
                    activeProvider={activeProvider}
                    showKey={showKey}
                    setShowKey={setShowKey}
                    models={models}
                    modelsState={modelsState}
                    modelsError={modelsError}
                    modelOptions={modelOptions}
                    loadModels={loadModels}
                    resetTest={() => setTest({ status: 'idle' })}
                  />
                  <div className="mt-5 border-t border-line-soft pt-4">
                    <Button variant="primary" onClick={onTest} disabled={test.status === 'testing'}>
                      {test.status === 'testing' ? t('settings.testing') : t('settings.test')}
                    </Button>
                    {test.status === 'done' && <TestBanner result={test.result} onPick={(m) => update('model', m)} />}
                  </div>
                </SettingCard>
              )}
              {/* The planner applies whichever provider is in use — the person's own
                  or the instance's. */}
              <SettingSwitch
                title={t('settings.usePlanner')}
                summary={t('settings.usePlannerHelp')}
                checked={settings.usePlanner}
                onChange={(v) => update('usePlanner', v)}
              />
            </SettingGroup>
            <p className="measure mt-6 text-caption text-ink-faint">{t('settings.footerNote')}</p>
          </>
        )
      case 'brand':
        return (
          <>
            <Head id="brand" blurb={t('settings.blurb.brand')} />
            <BrandSection headless />
          </>
        )
      case 'account':
        return (
          <>
            <Head id="account" blurb={t('settings.blurb.account')} />
            {account?.mustChangePassword && (
              <Banner tone="warn" title={t('settings.pwChangeRequested')} className="mb-6">
                {t('settings.pwChangeRequestedHelp')}
              </Banner>
            )}
            <SettingGroup>
              {account && (
                <SettingCard
                  title={t('account.picture')}
                  summary={t('account.pictureHint')}
                  status={account.avatar ? { tone: 'ok', text: t('settings.card.pictureSet') } : { tone: 'off', text: t('settings.card.pictureNone') }}
                >
                  <AvatarSection account={account} onChanged={setAccount} />
                </SettingCard>
              )}
              <SettingCard
                title={t('account.password')}
                summary={account ? t('settings.passwordChangeSignsOut') : undefined}
                status={account ? { tone: account.mustChangePassword ? 'warn' : 'ok', text: account.username } : null}
                open={!account || account.mustChangePassword}
              >
                <PasswordSection account={account} onChanged={setAccount} />
              </SettingCard>
              {account && (kosmyEnabled || account.kosmyBoard) && (
                <SettingCard
                  title={t('auth.kosmy.sectionTitle')}
                  summary={t('settings.card.kosmySummary')}
                  status={account.kosmyBoard ? { tone: 'ok', text: t('settings.card.linked') } : { tone: 'off', text: t('settings.card.notLinked') }}
                >
                  <KosmyBoardLink account={account} onChanged={setAccount} headless />
                </SettingCard>
              )}
            </SettingGroup>
          </>
        )
      case 'apps':
        return (
          <>
            <Head id="apps" blurb={t('settings.blurb.apps')} />
            <SettingGroup>
              <SettingCard
                title={t('settings.apps.exports')}
                summary={t('settings.apps.exportsSummary')}
                status={
                  appsCount === null
                    ? null
                    : appsCount
                      ? { tone: 'ok', text: t(appsCount === 1 ? 'settings.apps.count_one' : 'settings.apps.count_other', { n: appsCount }) }
                      : { tone: 'off', text: t('settings.apps.countNone') }
                }
                open
              >
                <ExportApps onCount={setAppsCount} />
              </SettingCard>
              <SettingCard title={t('sprixy.title')} summary={t('settings.card.sprixySummary')}>
                <SprixyLink headless />
              </SettingCard>
            </SettingGroup>
          </>
        )
      case 'assistants':
        return (
          <>
            <Head id="assistants" />
            <AssistantConnections headless />
          </>
        )
      case 'browser':
        return (
          <>
            <Head id="browser" blurb={t('settings.blurb.browser')} />
            <SettingGroup>
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-raised px-4 py-3">
                <span className="min-w-0 flex-1 basis-64">
                  <span className="block text-body font-medium text-ink">{t('lang.label')}</span>
                  <span className="block text-body-sm text-ink-muted">{t('settings.langHelp')}</span>
                </span>
                <Segmented
                  label={t('lang.label')}
                  value={lang}
                  onChange={(v) => {
                    // Segmented turns a mode off when its active item is clicked; a
                    // language cannot be "off", so ignore that case.
                    if (v) setLang(v)
                  }}
                  options={LANGS.map((l) => ({ value: l.id, label: l.label }))}
                />
              </div>
              <ChimeSetting headless />
            </SettingGroup>
          </>
        )
      case 'credits':
        return (
          <>
            <Head id="credits" />
            <CreditsSection headless />
          </>
        )
    }
  })()

  return (
    // The Admin page's frame (AdminDashboard.tsx): a menu on the left, one
    // subject on the right. It replaced a single scroll of three grids — the
    // model, the brands, the account, five connections and the credits, in
    // that order — where the one thing a person came for was always below the
    // four they did not.
    <div ref={rootRef} className="rounded-2xl border border-line bg-surface md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:overflow-clip">
      <nav
        aria-label={t('settings.nav.label')}
        className="sticky top-0 z-10 rounded-t-2xl border-b border-line bg-surface md:static md:rounded-none md:border-b-0 md:border-r md:bg-transparent"
      >
        {/* Below md, the same dropdown as Admin's: one control that says which
            section is open and unfolds the rows of the column. */}
        <div className="relative md:hidden">
          <div className="px-3 py-2">
            <button
              type="button"
              aria-expanded={navOpen}
              aria-haspopup="true"
              aria-label={t('settings.nav.label')}
              onClick={() => setNavOpen((v) => !v)}
              className="tap-target flex w-full min-w-0 items-center gap-2.5 rounded-lg border border-line bg-raised px-3 py-2 text-left text-body-sm text-ink transition hover:border-ink/25"
            >
              <Icon name={current.icon} size={18} className="shrink-0 text-accent-ink" />
              <span className="min-w-0 flex-1 truncate font-medium">{t(`settings.nav.${current.id}`)}</span>
              <Icon name="chevronDown" size={16} className={`shrink-0 text-ink-faint transition-transform ${navOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>
          {navOpen && (
            <>
              <div className="fixed inset-0 z-10" aria-hidden onClick={() => setNavOpen(false)} />
              <ul className="absolute inset-x-0 top-full z-20 max-h-[70dvh] overflow-y-auto border-b border-line bg-surface py-2 shadow-2xl">
                {navRows}
              </ul>
            </>
          )}
        </div>
        <div className="hidden md:sticky md:top-0 md:flex md:max-h-dvh md:flex-col">
          <header className="px-5 pb-3 pt-5">
            <h2 className="truncate text-h4 text-ink">{t('settings.title')}</h2>
            {account && <p className="mt-0.5 truncate text-caption text-ink-muted">{account.username}</p>}
          </header>
          <ul className="min-h-0 flex-1 overflow-y-auto border-t border-line-soft py-2">{navRows}</ul>
        </div>
      </nav>

      <div className="min-w-0 px-3 py-5 sm:px-8 sm:py-7">{body}</div>
    </div>
  )
}

/** The heading every section opens with, as Admin's SectionHead draws it. */
function Head({ id, blurb, actions }: { id: SettingsSectionId; blurb?: ReactNode; actions?: ReactNode }) {
  const t = useT()
  const group = SETTINGS_GROUPS.find((g) => g.sections.some((s) => s.id === id))?.id
  return (
    <header className="mb-6 flex flex-wrap items-end gap-x-4 gap-y-3">
      <div className="min-w-0 flex-1 basis-72">
        {group && <span className="kicker">{t(`settings.group.${group}`)}</span>}
        <h2 className="mt-1 text-h2 text-ink">{t(`settings.nav.${id}`)}</h2>
        {blurb && <p className="measure mt-1.5 text-body text-ink-muted">{blurb}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

/** The person's own provider, address, key and model. */
function ProviderForm({
  settings,
  setSettings,
  update,
  activeProvider,
  showKey,
  setShowKey,
  models,
  modelsState,
  modelsError,
  modelOptions,
  loadModels,
  resetTest,
}: {
  settings: Settings
  setSettings: React.Dispatch<React.SetStateAction<Settings>>
  update: <K extends keyof Settings>(key: K, value: Settings[K]) => void
  activeProvider: (typeof PROVIDERS)[number]
  showKey: boolean
  setShowKey: React.Dispatch<React.SetStateAction<boolean>>
  models: string[]
  modelsState: ModelsState
  modelsError: string | null
  modelOptions: string[]
  loadModels: () => void
  resetTest: () => void
}) {
  const t = useT()
  return (
    <div className="space-y-4">
      <Field label={t('settings.provider')}>
        {(p) => (
          <Select
            {...p}
            value={settings.provider}
            onChange={(e) => {
              const chosen = PROVIDERS.find((x) => x.id === e.currentTarget.value) ?? PROVIDERS[0]
              // The model travels with the provider. Now that the list spans
              // several vendors, keeping the old id would leave an Ollama name
              // like `gpt-oss:120b` pointed at OpenAI — a 400 with no obvious
              // cause. Keys are per-vendor; carrying one across is never right.
              setSettings((s) => ({
                ...s,
                provider: chosen.id,
                baseUrl: chosen.defaultBaseUrl,
                model: chosen.defaultModel,
                apiKey: '',
              }))
              resetTest()
            }}
          >
            {groupProviders(PROVIDERS).map((block) => (
              <optgroup key={block.group} label={t(providerGroupKey(block.group))}>
                {block.items.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
        )}
      </Field>

      <Field label={t('settings.baseUrl')} hint={t('settings.baseUrlHint', { url: activeProvider.defaultBaseUrl })}>
        {(p) => (
          <Input
            {...p}
            type="text"
            spellCheck={false}
            value={settings.baseUrl}
            placeholder={activeProvider.defaultBaseUrl}
            onChange={(e) => update('baseUrl', e.currentTarget.value)}
          />
        )}
      </Field>

      <Field
        label={t('settings.apiKey')}
        hint={
          activeProvider.keyUrl ? (
            <>
              {t('settings.apiKeyHint')} {t('settings.apiKeyWhere')}{' '}
              <a
                href={activeProvider.keyUrl}
                target="_blank"
                rel="noreferrer"
                className="break-all text-accent-ink underline underline-offset-2 hover:opacity-80"
              >
                {activeProvider.keyUrl.replace(/^https:\/\//, '')}
              </a>
            </>
          ) : (
            t('settings.apiKeyHint')
          )
        }
      >
        {(p) => (
          <div className="flex gap-2">
            <Input
              {...p}
              className="min-w-0 flex-1"
              type={showKey ? 'text' : 'password'}
              autoComplete="off"
              spellCheck={false}
              value={settings.apiKey}
              placeholder="ollama-…"
              onChange={(e) => update('apiKey', e.currentTarget.value)}
            />
            <Button variant="quiet" className="shrink-0" onClick={() => setShowKey((v) => !v)}>
              {showKey ? t('settings.hide') : t('settings.show')}
            </Button>
          </div>
        )}
      </Field>

      <Field label={t('settings.model')} hint={t('settings.modelHint', { model: activeProvider.defaultModel })}>
        {(p) => (
          <div className="space-y-2">
            <div className="flex gap-2">
              {/* `min-w-0`: a select is as wide as its longest option, and a
                  model id like `accounts/fireworks/models/…` is longer than a
                  phone — as a flex item it refused to shrink below it. */}
              <Select
                {...p}
                className="min-w-0 flex-1"
                value={modelOptions.includes(settings.model) ? settings.model : ''}
                onChange={(e) => update('model', e.currentTarget.value)}
              >
                <option value="" disabled>
                  {modelsState === 'loading'
                    ? t('settings.modelsLoading')
                    : models.length
                      ? t('settings.modelsChoose')
                      : t('settings.modelsNone')}
                </option>
                {modelOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
              <IconButton label={t('settings.modelsReload')} onClick={loadModels} disabled={modelsState === 'loading'}>
                <Icon name="refresh" size={16} />
              </IconButton>
            </div>

            {modelsState === 'error' && <span className="block text-body-sm text-danger">{modelsError}</span>}
            {modelsState === 'loaded' && (
              <span className="block text-body-sm text-ink-muted">
                <span className="font-mono text-accent-ink">{models.length}</span>{' '}
                {t(models.length === 1 ? 'settings.modelsCount_one' : 'settings.modelsCount_other')}
              </span>
            )}

            <Input
              type="text"
              spellCheck={false}
              value={settings.model}
              placeholder={t('settings.modelCustomPlaceholder', { model: activeProvider.defaultModel })}
              onChange={(e) => update('model', e.currentTarget.value)}
              aria-label={t('settings.modelCustom')}
            />
          </div>
        )}
      </Field>

      <ReasoningSelect value={readReasoning(settings.reasoning)} onChange={(l) => update('reasoning', l)} />
    </div>
  )
}

/**
 * Change your own password.
 *
 * The server signs every other device out and re-issues this browser's cookie,
 * so a successful change does not log the user out of the tab they are in.
 */
function PasswordSection({
  account,
  onChanged,
}: {
  account: AuthUser | null
  onChanged: (u: AuthUser) => void
}) {
  const t = useT()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  if (!account) {
    return (
      <section>
        <p className="measure text-body text-ink-muted">
          {t('settings.signInToChangePassword')}
        </p>
      </section>
    )
  }

  const tooShort = next.length > 0 && next.length < MIN_PASSWORD
  const mismatch = confirm.length > 0 && confirm !== next
  const canSubmit =
    !busy && current.length > 0 && next.length >= MIN_PASSWORD && confirm === next

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setDone(false)
    setBusy(true)
    try {
      const user = await api.changePassword(current, next)
      setCurrent('')
      setNext('')
      setConfirm('')
      setDone(true)
      onChanged(user)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <p className="measure mb-4 text-body text-ink-muted">
        {t('settings.accountIs')} <strong className="font-medium text-ink">{account.username}</strong>.
      </p>

      <form onSubmit={submit} className="space-y-4">
        <Field label={t('settings.currentPassword')}>
          {(p) => (
            <Input
              {...p}
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.currentTarget.value)}
            />
          )}
        </Field>

        <Field
          label={t('settings.newPassword')}
          hint={t('settings.minChars', { n: MIN_PASSWORD })}
          error={tooShort ? t('settings.minChars', { n: MIN_PASSWORD }) : null}
        >
          {(p) => (
            <Input
              {...p}
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.currentTarget.value)}
            />
          )}
        </Field>

        <Field
          label={t('settings.confirmPassword')}
          error={mismatch ? t('settings.passwordMismatch') : null}
        >
          {(p) => (
            <Input
              {...p}
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.currentTarget.value)}
            />
          )}
        </Field>

        <Button type="submit" variant="primary" disabled={!canSubmit}>
          {busy ? t('settings.changingPassword') : t('settings.changePassword')}
        </Button>

        {error && (
          <Banner tone="danger" title={t('settings.passwordNotChanged')}>
            {error}
          </Banner>
        )}
        {done && !error && (
          <Banner tone="ok" title={t('settings.passwordChanged')}>
            {t('settings.otherDevicesSignedOut')}
          </Banner>
        )}
      </form>
    </section>
  )
}

function TestBanner({ result, onPick }: { result: TestResult; onPick: (m: string) => void }) {
  const t = useT()
  // A 404 on the listing is a warning, not a failure: the provider may simply
  // publish no list, and generation works with a typed model id.
  const tone = result.ok
    ? 'border-ok/50 bg-ok/10 text-ok'
    : result.noListing
      ? 'border-warn/40 bg-warn/10 text-warn'
      : 'border-danger/50 bg-danger/10 text-danger'
  return (
    <div className={`mt-4 border p-3 text-body ${tone}`}>
      <div className="flex items-start gap-1.5 font-medium">
        <Icon name={result.ok ? 'check' : result.noListing ? 'warning' : 'close'} size={16} className="mt-0.5" />
        <span>{result.noListing ? t('settings.modelsNoListing') : result.message}</span>
      </div>
      {result.models && result.models.length > 0 && (
        <div className="mt-2">
          <div className="kicker mb-1.5">{t('settings.availableModels')}</div>
          <div className="flex flex-wrap gap-1.5">
            {result.models.map((m) => (
              // A model id has no space to wrap at; `break-all` lets one longer
              // than a phone break inside its own button.
              <Button key={m} size="sm" className="max-w-full break-all text-left" onClick={() => onPick(m)} title={t('settings.useThisModel')}>
                {m}
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * The account picture.
 *
 * Square, and that is a decision rather than an oversight: `rounded-full` is
 * the one exception the design system grants, and it grants it to status dots.
 * A circular avatar would be the only round thing on a page made of rules and
 * rectangles — the shell is meant to look printed.
 */
function AvatarSection({
  account,
  onChanged,
}: {
  account: AuthUser | null
  onChanged: (u: AuthUser) => void
}) {
  const t = useT()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!account) return null
  const url = api.avatarUrl(account)

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (fileRef.current) fileRef.current.value = ''
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      onChanged(await api.setAvatar(file))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>

      {error && (
        <div className="mb-3">
          <Banner tone="danger">{error}</Banner>
        </div>
      )}

      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-line-soft bg-ink/5">
          {url ? (
            <img src={url} alt="" className="h-full w-full object-cover" />
          ) : (
            <Icon name="user" size={24} className="text-ink-faint" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => fileRef.current?.click()}>
              <Icon name="upload" size={14} />
              {account.avatar ? t('account.pictureReplace') : t('account.pictureAdd')}
            </Button>
            {account.avatar && (
              <Button
                variant="quiet"
                size="sm"
                className="text-danger"
                disabled={busy}
                onClick={async () => {
                  setBusy(true)
                  try {
                    onChanged(await api.removeAvatar())
                  } catch (err) {
                    setError(err instanceof Error ? err.message : String(err))
                  } finally {
                    setBusy(false)
                  }
                }}
              >
                <Icon name="trash" size={14} />
                {t('account.pictureRemove')}
              </Button>
            )}
          </div>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={pick}
      />
    </section>
  )
}

/** One of the two answers to "which model generates for me", as a selectable card. */
function SourceChoice({
  checked,
  disabled,
  onChoose,
  title,
  detail,
}: {
  checked: boolean
  disabled?: boolean
  onChoose: () => void
  title: string
  detail: string
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled && !checked}
      onClick={() => !checked && onChoose()}
      className={`flex items-start gap-3 border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
        checked ? 'border-accent bg-accent/5' : 'border-line-soft hover:border-line'
      }`}
    >
      <span
        aria-hidden
        className={`mt-1 block h-3.5 w-3.5 shrink-0 rounded-full border-2 ${checked ? 'border-accent bg-accent' : 'border-line'}`}
      />
      <span className="min-w-0">
        <span className="block text-body font-medium text-ink">{title}</span>
        <span className="mt-0.5 block break-words text-body-sm text-ink-muted">{detail}</span>
      </span>
    </button>
  )
}
