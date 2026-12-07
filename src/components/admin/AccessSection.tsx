import { useEffect, useState } from 'react'
import { api, type AuthUser, type FreePlanSettings, type Plan } from '../../lib/api'
import { Banner, Button, Field, Input, Select } from '../../ui'
import { useT } from '../../i18n'
import KosmyBoardSettings from './KosmyBoardSettings'
import AccountStorageSettings from './AccountStorageSettings'
import { SectionHead, SettingCard, SettingGroup, SettingSwitch } from './parts'

/**
 * The rules every account lives under: who may come in, what a free account
 * gets, how much room each one has.
 *
 * Apart from the list of accounts (UsersSection), which it used to squeeze into
 * half a column: the rules are set once, the list is opened every week.
 */
export default function AccessSection({ onAccountChange }: {
  /** The signed-in account changed (its test plan): the composer and Settings follow it. */
  onAccountChange?: (user: AuthUser) => void
}) {
  const t = useT()
  /** Null until the server answered: a switch drawn before that would be a guess. */
  const [allowReg, setAllowReg] = useState<boolean | null>(null)
  const [ownKeys, setOwnKeys] = useState(true)
  const [freePlan, setFreePlan] = useState<FreePlanSettings | null>(null)
  /** The plan this administrator's own account behaves as. */
  const [testPlan, setTestPlan] = useState<Plan | null>(null)
  /** The room each account's projects may take, in MB. */
  const [storageMb, setStorageMb] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const fail = (msg: string) => {
    setNotice(null)
    setError(msg)
  }

  useEffect(() => {
    api.admin
      .getConfig()
      .then((cfg) => {
        setAllowReg(cfg.allowRegistration)
        setOwnKeys(cfg.ownKeys !== false)
        setFreePlan(cfg.freePlan ?? null)
        setTestPlan(cfg.testPlan ?? 'standard')
        setStorageMb(cfg.storage?.perAccountMb ?? null)
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  async function toggleReg(next: boolean) {
    setAllowReg(next)
    try {
      await api.admin.setAllowRegistration(next)
    } catch (e) {
      setAllowReg(!next)
      fail(e instanceof Error ? e.message : String(e))
    }
  }

  async function toggleOwnKeys(next: boolean) {
    setOwnKeys(next)
    try {
      await api.admin.setOwnKeys(next)
    } catch (e) {
      setOwnKeys(!next)
      fail(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <section>
      <SectionHead section="access" blurb={t('dashboard.access.blurb')} />

      {error && (
        <Banner tone="danger" title={t('common.error')} className="mb-4">
          {error}
        </Banner>
      )}
      {notice && !error && (
        <Banner tone="ok" className="mb-4">
          {notice}
        </Banner>
      )}

      {allowReg == null ? (
        !error && <p className="text-body text-ink-faint">{t('common.loading')}</p>
      ) : (
        <>
          <SettingGroup title={t('dashboard.access.signIn')}>
            <SettingSwitch
              data-admin-setting="signups"
              title={t('admin.allowSignups')}
              summary={t('settings.allowSignupsHelp')}
              checked={allowReg}
              onChange={(v) => void toggleReg(v)}
            />
            <SettingSwitch
              data-admin-setting="own-keys"
              title={t('settings.ownKeysAllow')}
              summary={t('settings.ownKeysAllowHelp')}
              checked={ownKeys}
              onChange={(v) => void toggleOwnKeys(v)}
            />
            <KosmyBoardSettings />
          </SettingGroup>

          <SettingGroup title={t('dashboard.access.limits')}>
            {freePlan && (
              <FreePlanForm
                settings={freePlan}
                onSaved={(next) => {
                  setFreePlan(next)
                  setError(null)
                  setNotice(t('plan.saved'))
                }}
                onError={fail}
              />
            )}
            {testPlan && (
              <TestPlanSwitch
                plan={testPlan}
                onChanged={(user) => {
                  const plan: Plan = user.plan === 'free' ? 'free' : 'standard'
                  setTestPlan(plan)
                  setError(null)
                  setNotice(t('plan.testSaved', { plan: t(`plan.${plan}`) }))
                  onAccountChange?.(user)
                }}
                onError={fail}
              />
            )}
            {storageMb != null && <AccountStorageSettings initial={storageMb} onError={fail} />}
          </SettingGroup>
        </>
      )}
    </section>
  )
}

/**
 * The free plan's two settings: which plan a newcomer starts on, and how many
 * generations a free account gets a day (server/plan.js).
 *
 * Saved with a button rather than on every keystroke: typing "15" through "1"
 * would otherwise set a limit of one for as long as the second digit took.
 */
function FreePlanForm({
  settings,
  onSaved,
  onError,
}: {
  settings: FreePlanSettings
  onSaved: (next: FreePlanSettings) => void
  onError: (message: string) => void
}) {
  const t = useT()
  const [newAccounts, setNewAccounts] = useState<Plan>(settings.newAccounts)
  const [limit, setLimit] = useState(String(settings.dailyLimit))
  const [busy, setBusy] = useState(false)

  const parsed = Number(limit)
  const valid = limit.trim() !== '' && Number.isInteger(parsed) && parsed >= 0
  const dirty = newAccounts !== settings.newAccounts || (valid && parsed !== settings.dailyLimit)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!valid) return
    setBusy(true)
    try {
      const cfg = await api.admin.setFreePlan({ newAccounts, dailyLimit: parsed })
      onSaved(cfg.freePlan)
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SettingCard
      data-admin-setting="free-plan"
      title={t('plan.adminHeading')}
      summary={t('dashboard.card.freePlan')}
      status={{
        tone: settings.modelConfigured ? 'ok' : 'warn',
        text: settings.modelConfigured
          ? settings.dailyLimit
            ? t('dashboard.status.perDay', { n: settings.dailyLimit })
            : t('dashboard.status.unlimited')
          : t('dashboard.status.noFreeModel'),
      }}
    >
      <form onSubmit={save} className="space-y-4">
        <p className="measure text-body-sm text-ink-muted">{t('plan.adminBlurb')}</p>

        {!settings.modelConfigured && (
          <Banner tone="warn" className="text-body-sm">
            {t('plan.noModel')}
          </Banner>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('plan.newAccounts')} hint={t('plan.newAccountsHelp')}>
            {(p) => (
              <Select {...p} value={newAccounts} onChange={(e) => setNewAccounts(e.currentTarget.value as Plan)}>
                <option value="free">{t('plan.free')}</option>
                <option value="standard">{t('plan.standard')}</option>
              </Select>
            )}
          </Field>

          <Field label={t('plan.dailyLimit')} hint={t('plan.dailyLimitHelp')}>
            {(p) => (
              <Input
                {...p}
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={limit}
                onChange={(e) => setLimit(e.currentTarget.value)}
              />
            )}
          </Field>
        </div>

        <Button type="submit" variant="primary" disabled={busy || !valid || !dirty}>
          {t('plan.save')}
        </Button>
      </form>
    </SettingCard>
  )
}

/**
 * The administrator's own account, on the free plan or not — to judge a free
 * model in the conditions it will serve in (its limit, its pictures, its closed
 * generators) without a second account to sign in with.
 *
 * Saved on change, unlike the form above: a choice of two is not typed, and the
 * point of the switch is to go and try it.
 */
function TestPlanSwitch({
  plan,
  onChanged,
  onError,
}: {
  plan: Plan
  onChanged: (user: AuthUser) => void
  onError: (message: string) => void
}) {
  const t = useT()
  const [busy, setBusy] = useState(false)

  async function change(next: Plan) {
    setBusy(true)
    try {
      const { user } = await api.admin.setTestPlan(next)
      onChanged(user)
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SettingCard
      data-admin-setting="test-plan"
      title={t('plan.testHeading')}
      summary={t('dashboard.card.testPlan')}
      status={plan === 'free' ? { tone: 'warn', text: t('plan.testBadge') } : { tone: 'off', text: t('plan.standard') }}
    >
      <div className="space-y-4">
        <p className="measure text-body-sm text-ink-muted">{t('plan.testBlurb')}</p>
        <Field label={t('plan.testLabel')}>
          {(p) => (
            <Select {...p} value={plan} disabled={busy} onChange={(e) => change(e.currentTarget.value as Plan)}>
              <option value="standard">{t('plan.standard')}</option>
              <option value="free">{t('plan.free')}</option>
            </Select>
          )}
        </Field>
        {plan === 'free' && (
          <Banner tone="warn" className="text-body-sm">
            {t('plan.testOn')}
          </Banner>
        )}
      </div>
    </SettingCard>
  )
}
