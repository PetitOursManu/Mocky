import { useEffect, useState } from 'react'
import { api, PLANS, SPEND_PERIODS, planOfAccount, type AdminUser, type Plan, type SpendLimits, type SpendPeriod } from '../../lib/api'
import { Banner, Button, Field, Icon, Input, Modal, Select } from '../../ui'
import { useT } from '../../i18n'
import type { Person } from '../../lib/dashboard'
import UsageReport from '../UsageReport'
import { SectionHead } from './parts'
import { OwnApiBadge, StateMark } from './ActivitySection'
import { fold } from './settingsIndex'
import { useFmt } from './format'
import type { useDashboard } from './useDashboard'

type Live = ReturnType<typeof useDashboard>

/** Must match MIN_NEW_PASSWORD in server/index.js — the server is the authority. */
const MIN_PASSWORD = 8

/** Past this many accounts the list gets a filter; under it, it would be furniture. */
const FILTER_FROM = 8

/**
 * The accounts: who exists, who is here, and what each one weighs.
 *
 * A row says who and how they are; everything that CHANGES an account is behind
 * its one button. Four actions a row, repeated down the page, were a wall of
 * identical buttons in which the one that deletes looked like the others. The
 * rules all accounts share (sign-ups, plans, room) are AccessSection.
 */
export default function UsersSection({ live, currentUsername }: { live: Live; currentUsername: string }) {
  const t = useT()
  const f = useFmt()
  /** The plan a newcomer starts on; null until the server answered. */
  const [freeDefault, setFreeDefault] = useState<Plan | null>(null)
  /** Each plan's spending limits: what an account follows where it has none of its own. */
  const [planLimits, setPlanLimits] = useState<Record<Plan, SpendLimits> | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')

  const [adding, setAdding] = useState(false)
  /** The account whose sheet is open, by id so it follows a refresh. */
  const [managingId, setManagingId] = useState<string | null>(null)
  const [resetting, setResetting] = useState<AdminUser | null>(null)
  const managing = users.find((u) => u.id === managingId) ?? null

  async function refresh() {
    try {
      const [cfg, list] = await Promise.all([api.admin.getConfig(), api.admin.listUsers()])
      setFreeDefault(cfg.freePlan?.newAccounts ?? null)
      setPlanLimits(cfg.spendLimits ?? null)
      setUsers(list)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    void refresh()
  }, [])

  const presence = new Map((live.data?.people || []).map((p) => [p.id, p]))

  async function act(fn: () => Promise<string>) {
    setError(null)
    setNotice(null)
    try {
      setNotice(await fn())
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  async function removeUser(u: AdminUser) {
    if (!confirm(t('settings.deleteAccountConfirm', { name: u.username }))) return
    setManagingId(null)
    await act(async () => {
      await api.admin.deleteUser(u.id)
      await refresh()
      return t('settings.accountDeleted', { name: u.username })
    })
  }

  async function changePlan(u: AdminUser, plan: Plan) {
    await act(async () => {
      await api.admin.setUserPlan(u.id, plan)
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, plan } : x)))
      return t('plan.changed', { name: u.username, plan: t(`plan.${plan}`) })
    })
  }

  async function signOut(u: AdminUser) {
    const self = u.username === currentUsername
    if (!confirm(t(self ? 'dashboard.users.signOutSelfConfirm' : 'dashboard.users.signOutConfirm', { name: u.username }))) return
    setManagingId(null)
    await act(async () => {
      const out = await api.admin.dashboard.signOutEverywhere(u.id)
      return t('dashboard.users.signedOut', { name: u.username, n: out.revoked })
    })
  }

  const wanted = fold(filter)
  const shown = wanted ? users.filter((u) => fold(u.username).includes(wanted)) : users

  return (
    <section>
      <SectionHead
        section="users"
        blurb={t('dashboard.users.blurb')}
        actions={
          <Button data-admin-setting="add-user" variant="primary" onClick={() => setAdding(true)}>
            <Icon name="plus" size={16} /> {t('admin.addUser')}
          </Button>
        }
      />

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

      {users.length > FILTER_FROM && (
        <Input
          type="search"
          value={filter}
          aria-label={t('dashboard.users.filter')}
          placeholder={t('dashboard.users.filter')}
          onChange={(e) => setFilter(e.currentTarget.value)}
          className="mb-3 max-w-xs"
        />
      )}

      <div data-admin-setting="user-list" className="overflow-hidden rounded-xl border border-line bg-raised">
        {loading ? (
          <p className="px-4 py-3 text-body text-ink-faint">{t('common.loading')}</p>
        ) : shown.length === 0 ? (
          <p className="px-4 py-3 text-body text-ink-faint">{t('dashboard.users.none')}</p>
        ) : (
          <ul>
            {shown.map((u) => (
              <AccountRow
                key={u.id}
                u={u}
                p={presence.get(u.id)}
                isSelf={u.username === currentUsername}
                seen={(at) => f.ago(at, live.data?.now)}
                onManage={() => setManagingId(u.id)}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="mt-10">
        <UsageReport />
      </div>

      {adding && (
        <AddUserModal
          freeDefault={freeDefault}
          onClose={() => setAdding(false)}
          onDone={async (name) => {
            setAdding(false)
            setError(null)
            setNotice(t('settings.accountCreated', { name }))
            await refresh()
          }}
        />
      )}

      {managing && !resetting && (
        <Modal title={managing.username} onClose={() => setManagingId(null)}>
          {error && (
            <Banner tone="danger" className="mb-4">
              {error}
            </Banner>
          )}
          <dl className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-3 text-body-sm">
            <dt className="text-ink-muted">{t('settings.role')}</dt>
            <dd className="text-ink">{t(managing.role === 'admin' ? 'settings.roleAdmin' : 'settings.roleUser')}</dd>
            {managing.role !== 'admin' && (
              <>
                <dt className="text-ink-muted">{t('plan.label')}</dt>
                <dd>
                  <Select
                    aria-label={t('plan.label')}
                    value={planOfAccount(managing)}
                    onChange={(e) => void changePlan(managing, e.currentTarget.value as Plan)}
                  >
                    {PLANS.map((plan) => (
                      <option key={plan} value={plan}>
                        {t(`plan.${plan}`)}
                      </option>
                    ))}
                  </Select>
                </dd>
              </>
            )}
            <dt className="text-ink-muted">{t('dashboard.users.createdAt')}</dt>
            <dd className="text-ink">{new Date(managing.createdAt).toLocaleDateString()}</dd>
          </dl>

          <UserSpendLimits
            // Remounted when the plan changes: the figures it falls back on are the plan's.
            key={`${managing.id}:${planOfAccount(managing)}`}
            user={managing}
            planLimits={planLimits?.[planOfAccount(managing)] ?? null}
            onSaved={(limits) => {
              setUsers((list) => list.map((x) => (x.id === managing.id ? { ...x, spendLimits: limits } : x)))
              setError(null)
              setNotice(t('plan.spendUserSaved', { name: managing.username }))
            }}
            onError={setError}
          />

          <div className="mt-6 space-y-2 border-t border-line-soft pt-4">
            <ActionRow
              title={t('dashboard.users.password')}
              help={t('dashboard.users.passwordHelp')}
              action={
                <Button
                  onClick={() => {
                    setError(null)
                    setNotice(null)
                    setResetting(managing)
                  }}
                >
                  {t('dashboard.users.change')}
                </Button>
              }
            />
            <ActionRow
              title={t('dashboard.users.signOutAll')}
              help={t('dashboard.users.signOutAllHelp')}
              action={<Button onClick={() => void signOut(managing)}>{t('dashboard.users.signOut')}</Button>}
            />
            {managing.username !== currentUsername && (
              <ActionRow
                title={t('admin.deleteUser')}
                help={t('dashboard.users.deleteHelp')}
                action={
                  <Button variant="danger" onClick={() => void removeUser(managing)}>
                    {t('common.delete')}
                  </Button>
                }
              />
            )}
          </div>
        </Modal>
      )}

      {resetting && (
        <ResetPasswordModal
          user={resetting}
          isSelf={resetting.username === currentUsername}
          onClose={() => setResetting(null)}
          onDone={async (username) => {
            setResetting(null)
            setManagingId(null)
            setNotice(t('settings.passwordResetNotice', { name: username }))
            await refresh()
          }}
        />
      )}
    </section>
  )
}

/**
 * One account's own spending limits, over its plan's (server/plan.js).
 *
 * Three figures, each left EMPTY to follow the plan — which is why the plan's
 * own figure is the placeholder: an empty field then says what applies. 0 is
 * typed on purpose and means "no limit for this account", so it cannot be the
 * way of saying "nothing here". Saved with a button, for the reason the free
 * plan's limit is: "15" typed through "1" would otherwise be a limit of one
 * dollar for as long as the second digit took.
 */
function UserSpendLimits({
  user,
  planLimits,
  onSaved,
  onError,
}: {
  user: AdminUser
  planLimits: SpendLimits | null
  onSaved: (limits: Partial<SpendLimits> | null) => void
  onError: (message: string) => void
}) {
  const t = useT()
  const stored = user.spendLimits ?? {}
  const text = (v: number | undefined) => (v === undefined ? '' : String(v))
  const [draft, setDraft] = useState<Record<SpendPeriod, string>>({ day: text(stored.day), week: text(stored.week), month: text(stored.month) })
  const [busy, setBusy] = useState(false)

  const parsed = (k: SpendPeriod) => (draft[k].trim() === '' ? null : Number(draft[k].replace(',', '.')))
  const valid = SPEND_PERIODS.every((k) => {
    const n = parsed(k)
    return n === null || (Number.isFinite(n) && n >= 0)
  })
  const dirty = SPEND_PERIODS.some((k) => (parsed(k) ?? undefined) !== stored[k])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!valid) return
    setBusy(true)
    try {
      const out = await api.admin.setUserSpendLimits(user.id, { day: parsed('day'), week: parsed('week'), month: parsed('month') })
      onSaved(out.user.spendLimits)
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const follows = (k: SpendPeriod) => {
    const n = planLimits?.[k] ?? 0
    return n > 0 ? t('plan.spendFollows', { amount: n }) : t('plan.spendFollowsNone')
  }

  return (
    <form onSubmit={save} className="mt-6 border-t border-line-soft pt-4">
      <h3 className="text-body font-medium text-ink">{t('plan.spendUserTitle')}</h3>
      <p className="measure mt-1 text-body-sm text-ink-muted">{t('plan.spendUserHelp')}</p>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {SPEND_PERIODS.map((k) => (
          <Field key={k} label={t(`plan.spend.${k}`)}>
            {(p) => (
              <Input
                {...p}
                inputMode="decimal"
                value={draft[k]}
                placeholder={follows(k)}
                onChange={(e) => setDraft((d) => ({ ...d, [k]: e.currentTarget.value }))}
              />
            )}
          </Field>
        ))}
      </div>
      <Button type="submit" className="mt-3" disabled={busy || !valid || !dirty}>
        {t('plan.save')}
      </Button>
    </form>
  )
}

function Badge({ children, tone = 'plain' }: { children: React.ReactNode; tone?: 'plain' | 'accent' | 'ok' }) {
  const look = { plain: 'bg-ink/5 text-ink-muted', accent: 'bg-accent/10 text-accent-ink', ok: 'bg-ok/10 text-ok' }[tone]
  return <span className={`rounded-full px-2 py-0.5 text-caption font-medium ${look}`}>{children}</span>
}

/** One account: who, how they are, one button. Columns from md, stacked under it. */
function AccountRow({
  u,
  p,
  isSelf,
  seen,
  onManage,
}: {
  u: AdminUser
  p: Person | undefined
  isSelf: boolean
  seen: (at: number) => string
  onManage: () => void
}) {
  const t = useT()
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-line-soft px-4 py-2.5 last:border-b-0 md:grid-cols-[minmax(0,1fr)_13rem_auto]">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className="truncate text-body font-medium text-ink">{u.username}</span>
        {isSelf && <span className="text-body-sm text-ink-faint">{t('settings.you')}</span>}
        {/* Only what sets an account apart: "user", on every row, says nothing. */}
        {u.role === 'admin' && <Badge tone="accent">{t('settings.roleAdminShort')}</Badge>}
        {/* The plan of every ordinary account, since there are three; an
            administrator's only while they are trying another one than their own. */}
        {u.role === 'admin' ? (
          planOfAccount(u) !== 'plus' && <Badge tone="ok">{t('plan.testBadgeOf', { plan: t(`plan.${planOfAccount(u)}`) })}</Badge>
        ) : (
          <Badge tone={planOfAccount(u) === 'free' ? 'ok' : planOfAccount(u) === 'plus' ? 'accent' : 'plain'}>{t(`plan.${planOfAccount(u)}`)}</Badge>
        )}
        {u.spendLimits && <Badge>{t('plan.spendOwnBadge')}</Badge>}
        {u.ownText && (
          <span
            className="flex items-center gap-1.5 text-caption text-ink-muted"
            title={u.ownText.model ? `${u.ownText.provider} · ${u.ownText.model}` : u.ownText.provider}
          >
            <OwnApiBadge />
            <span className="font-mono">{u.ownText.model ? `${u.ownText.provider} · ${u.ownText.model}` : u.ownText.provider}</span>
          </span>
        )}
        {u.disabled && (
          <span className="flex items-center gap-1 text-caption text-danger" title={t('settings.disabledBadgeTitle')}>
            <Icon name="warning" size={14} />
            {t('settings.disabledBadge')}
          </span>
        )}
        {u.mustChangePassword && (
          <span className="flex items-center gap-1 text-caption text-warn" title={t('settings.mustChangeBadgeTitle')}>
            <Icon name="warning" size={14} />
            {t('settings.mustChangeBadge')}
          </span>
        )}
      </div>
      <div className="col-start-1 row-start-2 text-body-sm md:col-start-2 md:row-start-1">
        <StateMark state={p?.state || 'offline'} mcp={p?.mcp} />
        {p?.lastSeen && p.state === 'offline' ? <span className="text-ink-faint"> · {seen(p.lastSeen)}</span> : null}
      </div>
      <Button
        size="sm"
        className="row-span-2 md:col-start-3 md:row-span-1"
        onClick={onManage}
        aria-label={t('dashboard.users.manageOf', { name: u.username })}
      >
        {t('dashboard.users.manage')}
      </Button>
    </li>
  )
}

/** One thing that can be done to an account, named before it is offered. */
function ActionRow({ title, help, action }: { title: string; help: string; action: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 py-1.5">
      <div className="min-w-0 flex-1">
        <span className="block text-body font-medium text-ink">{title}</span>
        <span className="block text-body-sm text-ink-muted">{help}</span>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  )
}

function AddUserModal({
  freeDefault,
  onClose,
  onDone,
}: {
  freeDefault: Plan | null
  onClose: () => void
  onDone: (username: string) => void | Promise<void>
}) {
  const t = useT()
  const [newName, setNewName] = useState('')
  const [newPass, setNewPass] = useState('')
  const [newRole, setNewRole] = useState<'admin' | 'user'>('user')
  // On by default: a password an admin typed for someone else is a shared
  // secret from the moment it is written down or dictated.
  const [newMustChange, setNewMustChange] = useState(true)
  /** Null = follow the newcomers' default, which is what the select shows. */
  const [newPlan, setNewPlan] = useState<Plan | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ready = newName.trim().length >= 3 && newPass.length >= MIN_PASSWORD

  // Reachable both from the form (Enter) and from the footer button, which the
  // Modal renders outside the <form>.
  async function submit(e: React.FormEvent | React.MouseEvent) {
    e.preventDefault()
    if (!ready || busy) return
    setBusy(true)
    setError(null)
    try {
      // An administrator is always on Plus (server/plan.js): no plan to send.
      await api.admin.addUser(newName.trim(), newPass, newRole, newMustChange, newRole === 'admin' ? undefined : (newPlan ?? undefined))
      await onDone(newName.trim())
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={t('admin.addUser')}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={submit} disabled={busy || !ready}>
            {busy ? t('settings.creating') : t('settings.createAccount')}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('account.username')}>
            {(p) => (
              <Input
                {...p}
                value={newName}
                autoComplete="off"
                spellCheck={false}
                placeholder={t('settings.minCharsPlaceholder', { n: 3 })}
                onChange={(e) => setNewName(e.currentTarget.value)}
              />
            )}
          </Field>

          <Field label={t('account.password')} hint={t('settings.minChars', { n: MIN_PASSWORD })}>
            {(p) => (
              <Input
                {...p}
                // Readable on purpose: the admin has to be able to dictate
                // this password to the person it belongs to.
                type="text"
                value={newPass}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setNewPass(e.currentTarget.value)}
              />
            )}
          </Field>

          <Field label={t('settings.role')}>
            {(p) => (
              <Select {...p} value={newRole} onChange={(e) => setNewRole(e.currentTarget.value as 'admin' | 'user')}>
                <option value="user">{t('settings.roleUser')}</option>
                <option value="admin">{t('settings.roleAdmin')}</option>
              </Select>
            )}
          </Field>

          {newRole === 'user' && freeDefault && (
            <Field label={t('plan.label')}>
              {(p) => (
                <Select
                  {...p}
                  value={newPlan ?? freeDefault}
                  onChange={(e) => setNewPlan(e.currentTarget.value as Plan)}
                >
                  {PLANS.map((plan) => (
                    <option key={plan} value={plan}>
                      {t(`plan.${plan}`)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line-soft bg-surface p-3">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-accent"
            checked={newMustChange}
            onChange={(e) => setNewMustChange(e.target.checked)}
          />
          <span>
            <span className="block text-body font-medium text-ink">{t('settings.mustChangeFirstLogin')}</span>
            <span className="measure mt-0.5 block text-body-sm text-ink-muted">{t('settings.mustChangeFirstLoginHelp')}</span>
          </span>
        </label>

        {error && <Banner tone="danger">{error}</Banner>}
        {/* Enter submits from a field; the visible button is in the footer. */}
        <button type="submit" className="hidden" tabIndex={-1} aria-hidden />
      </form>
    </Modal>
  )
}

/**
 * Set someone's password without asking for theirs — or for the admin's own.
 *
 * Deliberate: an admin who can already delete the account gains nothing from a
 * second prompt, and a locked-out colleague should not have to wait for one.
 */
function ResetPasswordModal({
  user,
  isSelf,
  onClose,
  onDone,
}: {
  user: AdminUser
  isSelf: boolean
  onClose: () => void
  onDone: (username: string) => void | Promise<void>
}) {
  const t = useT()
  const [password, setPassword] = useState('')
  const [mustChange, setMustChange] = useState(!isSelf)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const tooShort = password.length > 0 && password.length < MIN_PASSWORD

  // Reachable both from the form (Enter) and from the footer button, which the
  // Modal renders outside the <form>.
  async function submit(e: React.FormEvent | React.MouseEvent) {
    e.preventDefault()
    if (password.length < MIN_PASSWORD) return
    setBusy(true)
    setError(null)
    try {
      await api.admin.setUserPassword(user.id, password, mustChange)
      await onDone(user.username)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title={t('settings.resetPasswordTitle', { name: user.username })}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={submit} disabled={busy || password.length < MIN_PASSWORD}>
            {busy ? t('settings.resetting') : t('settings.reset')}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <p className="measure text-body text-ink-muted">
          {isSelf ? t('settings.resetSelfBlurb') : t('settings.resetOtherBlurb', { name: user.username })}
        </p>

        {user.sso && (
          <Banner tone="warn" title={t('settings.dashyAccount')}>
            {t('settings.dashyAccountHelp')}
          </Banner>
        )}

        <Field
          label={t('settings.newPassword')}
          hint={t('settings.minChars', { n: MIN_PASSWORD })}
          error={tooShort ? t('settings.minChars', { n: MIN_PASSWORD }) : null}
        >
          {(p) => (
            <Input
              {...p}
              // Visible: this password has to be read back and communicated.
              type="text"
              value={password}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setPassword(e.currentTarget.value)}
            />
          )}
        </Field>

        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line-soft bg-ink/5 p-3">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-accent"
            checked={mustChange}
            onChange={(e) => setMustChange(e.target.checked)}
          />
          <span>
            <span className="block text-body font-medium text-ink">{t('settings.mustChangeShort')}</span>
            <span className="measure mt-0.5 block text-body-sm text-ink-muted">{t('settings.mustChangeShortHelp')}</span>
          </span>
        </label>

        {error && (
          <Banner tone="danger" title={t('settings.resetFailed')}>
            {error}
          </Banner>
        )}
      </form>
    </Modal>
  )
}
