import { useEffect, useState } from 'react'
import { api, PLANS, type AdminUser, type Plan, type TextChoice, type TextChoicePatch, type TextConfig, type TextTestResult } from '../../lib/api'
import { groupProviders, providerGroupKey } from '../../lib/providerGroups'
import { readReasoning } from '../../lib/reasoning'
import { Button, Field, Icon, IconButton, Input, Select } from '../../ui'
import { useT } from '../../i18n'
import ReasoningSelect from '../ReasoningSelect'
import { AccountScope } from '../VideoExportSettings'
import { SettingCard } from './parts'

type Row = Omit<TextChoice, 'hasApiKey' | 'borrowsKey'> & {
  /** '' keeps the stored key, null clears it, anything else replaces it. */
  apiKey: string | null
  hasApiKey: boolean
  borrowsKey: boolean
  saved: boolean
}

// `note` and `plans` are absent from a server older than them: read as none.
const toRows = (cfg: TextConfig): Row[] =>
  (cfg.choices ?? []).map((c) => ({ ...c, note: c.note ?? '', plans: c.plans ?? [], apiKey: '', saved: true }))

/** Twelve hex characters, like the server's own: the id an account's pick names. */
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('')

/**
 * Admin → Text models → Models to choose from (server/text/config.js, `choices`).
 *
 * Up to eight models offered beside the instance's own, each to the account
 * types ticked (Free, Standard, Plus) and to the accounts named beside them.
 * Saved as a whole — it is one list — so Save is one button under it, and Test
 * on a row works once that row is saved, since the key never leaves the server
 * to be tried.
 *
 * A model starts offered to NOBODY: it bills the instance, and a list that
 * opened itself would be discovered on an invoice. The free plan is opened by
 * its own tick and by nothing else (server/text/config.js, `choiceOfferedTo`),
 * which is why that tick carries a warning and the list of accounts does not.
 */
export default function TextChoicesSettings({ cfg, onConfig }: { cfg: TextConfig; onConfig: (c: TextConfig) => void }) {
  const t = useT()
  const max = cfg.maxChoices ?? 4
  const noteMax = cfg.noteMax ?? 40
  const [rows, setRows] = useState<Row[]>(() => toRows(cfg))
  const [users, setUsers] = useState<AdminUser[]>([])
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tests, setTests] = useState<Record<string, TextTestResult | 'running'>>({})

  useEffect(() => {
    api.admin
      .listUsers()
      .then(setUsers)
      .catch(() => setUsers([]))
  }, [])

  const edit = (fn: (rows: Row[]) => Row[]) => {
    setDirty(true)
    setSaved(false)
    setRows(fn)
  }
  const change = (id: string, patch: Partial<Row>) => edit((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  const add = () => {
    const p = cfg.providers.find((x) => x.id === cfg.generation.provider) ?? cfg.providers[0]
    edit((rs) => [
      ...rs,
      {
        id: newId(),
        label: '',
        note: '',
        plans: [],
        provider: p.id,
        baseUrl: '',
        model: '',
        apiKey: '',
        hasApiKey: false,
        borrowsKey: false,
        reasoning: 'auto',
        access: { mode: 'allowlist', userIds: [] },
        saved: false,
      },
    ])
  }

  async function save() {
    setSaving(true)
    setError(null)
    try {
      const choices: TextChoicePatch[] = rows.map(({ saved: _s, hasApiKey: _h, borrowsKey: _b, apiKey, ...r }) => ({
        ...r,
        ...(apiKey === null ? { apiKey: null } : apiKey ? { apiKey } : {}),
      }))
      const fresh = await api.admin.setTextConfig({ choices })
      onConfig(fresh)
      setRows(toRows(fresh))
      setDirty(false)
      setSaved(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  async function test(id: string) {
    setTests((x) => ({ ...x, [id]: 'running' }))
    const out = await api.admin
      .testTextChoice(id)
      .catch((e): TextTestResult => ({ ok: false, error: e instanceof Error ? e.message : String(e) }))
    setTests((x) => ({ ...x, [id]: out }))
  }

  const togglePlan = (r: Row, plan: Plan) =>
    // Kept in the plans' own order, so two saves of the same ticks are the same list.
    change(r.id, { plans: PLANS.filter((x) => (x === plan ? !r.plans.includes(x) : r.plans.includes(x))) })

  const keyHint = (r: Row) =>
    t(
      r.apiKey === null
        ? 'settings.choices.keyCleared'
        : r.hasApiKey
          ? 'settings.keyStored'
          : r.borrowsKey
            ? 'settings.choices.keyBorrowed'
            : 'settings.choices.keyNone',
    )

  return (
    <SettingCard
      wide
      data-admin-setting="text-choices"
      title={t('settings.choices.title')}
      summary={t('dashboard.card.choices')}
      status={
        cfg.choices?.length
          ? { tone: 'ok', text: t('dashboard.status.models', { n: cfg.choices.length }) }
          : { tone: 'off', text: t('dashboard.status.none') }
      }
    >
      <p className="measure text-body-sm text-ink-muted">{t('settings.choices.blurb', { max })}</p>

      <ul className="mt-4 grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        {rows.map((r, i) => {
          const result = tests[r.id]
          return (
            <li key={r.id} className="rounded-lg border border-line-soft bg-ink/5 p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="kicker">{t('settings.choices.one', { n: i + 1 })}</span>
                <IconButton
                  label={t('settings.choices.remove', { name: r.label || r.model || String(i + 1) })}
                  onClick={() => edit((rs) => rs.filter((x) => x.id !== r.id))}
                >
                  <Icon name="trash" size={16} />
                </IconButton>
              </div>
              <div className="space-y-3">
                <Field label={t('settings.choices.label')} hint={t('settings.choices.labelHint')}>
                  {(p) => (
                    <Input
                      {...p}
                      value={r.label}
                      maxLength={40}
                      placeholder={r.model || 'Claude, GPT…'}
                      onChange={(e) => change(r.id, { label: e.currentTarget.value })}
                    />
                  )}
                </Field>
                <Field label={t('settings.choices.note')} hint={t('settings.choices.noteHint')}>
                  {(p) => (
                    <Input
                      {...p}
                      value={r.note}
                      maxLength={noteMax}
                      placeholder={t('settings.choices.notePlaceholder')}
                      onChange={(e) => change(r.id, { note: e.currentTarget.value })}
                    />
                  )}
                </Field>
                <Field label={t('settings.provider')}>
                  {(p) => (
                    <Select
                      {...p}
                      value={r.provider}
                      // The key and the address belong to the provider they were typed for.
                      onChange={(e) =>
                        change(r.id, { provider: e.currentTarget.value, baseUrl: '', model: '', apiKey: '', hasApiKey: false, borrowsKey: false })
                      }
                    >
                      {groupProviders(cfg.providers).map((block) => (
                        <optgroup key={block.group} label={t(providerGroupKey(block.group))}>
                          {block.items.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label={t('settings.model')}>
                  {(p) => (
                    <Input
                      {...p}
                      value={r.model}
                      spellCheck={false}
                      placeholder={t('settings.choices.modelDefault')}
                      onChange={(e) => change(r.id, { model: e.currentTarget.value })}
                    />
                  )}
                </Field>
                <Field label={t('settings.baseUrl')} hint={t('settings.choices.baseUrlHint')}>
                  {(p) => (
                    <Input
                      {...p}
                      value={r.baseUrl}
                      spellCheck={false}
                      placeholder="https://…"
                      onChange={(e) => change(r.id, { baseUrl: e.currentTarget.value })}
                    />
                  )}
                </Field>
                <Field label={t('settings.apiKey')} hint={keyHint(r)}>
                  {(p) => (
                    <Input
                      {...p}
                      type="password"
                      autoComplete="off"
                      value={r.apiKey ?? ''}
                      placeholder={r.hasApiKey ? t('settings.keyStoredPlaceholder') : 'sk-…'}
                      onChange={(e) => change(r.id, { apiKey: e.currentTarget.value })}
                    />
                  )}
                </Field>
                {r.hasApiKey && r.apiKey !== null && (
                  <button
                    type="button"
                    className="text-caption text-ink-muted underline underline-offset-2 hover:text-ink"
                    onClick={() => change(r.id, { apiKey: null })}
                  >
                    {t('settings.clearKey')}
                  </button>
                )}
                <ReasoningSelect value={readReasoning(r.reasoning)} onChange={(reasoning) => change(r.id, { reasoning })} />
              </div>
              <fieldset className="mt-4 rounded-lg border border-line-soft bg-ink/5 p-3">
                <legend className="px-1 text-body-sm font-medium text-ink">{t('settings.choices.plans')}</legend>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {PLANS.map((plan) => (
                    <label key={plan} className="flex cursor-pointer items-center gap-2 text-body text-ink">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-accent"
                        checked={r.plans.includes(plan)}
                        onChange={() => togglePlan(r, plan)}
                      />
                      {t(`plan.${plan}`)}
                    </label>
                  ))}
                </div>
                <p className="measure mt-2 text-caption text-ink-faint">{t('settings.choices.plansHelp')}</p>
                {/* Said where the tick is: it is the one setting on this page
                    that lets an account that pays nothing reach a model that bills. */}
                {r.plans.includes('free') && <p className="measure mt-2 text-caption text-warn">{t('settings.choices.plansFree')}</p>}
              </fieldset>
              <AccountScope
                modes={['all', 'allowlist']}
                access={r.access.mode}
                onAccess={(mode) => change(r.id, { access: { ...r.access, mode } })}
                allowed={r.access.userIds}
                onToggle={(id) =>
                  change(r.id, {
                    access: {
                      ...r.access,
                      userIds: r.access.userIds.includes(id) ? r.access.userIds.filter((x) => x !== id) : [...r.access.userIds, id],
                    },
                  })
                }
                users={users}
                labels={{
                  title: 'settings.choices.access',
                  help: 'settings.choices.accessHelp',
                  listTitle: 'settings.choices.accessList',
                  empty: 'settings.choices.accessEmpty',
                  allNote: 'settings.choices.accessAll',
                }}
                footnote="settings.choices.accessFree"
              />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  disabled={!r.saved || dirty || result === 'running'}
                  title={dirty || !r.saved ? t('settings.choices.saveFirst') : undefined}
                  onClick={() => void test(r.id)}
                >
                  {result === 'running' ? t('settings.testing') : t('settings.testShort')}
                </Button>
                {result && result !== 'running' && (
                  <span className={`flex min-w-0 items-center gap-1.5 text-body-sm ${result.ok ? 'text-ok' : 'text-danger'}`}>
                    <Icon name={result.ok ? 'check' : 'close'} size={16} />
                    {result.ok ? t('settings.testReply', { model: result.model ?? '', reply: result.reply ?? '' }) : result.error}
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button onClick={add} disabled={rows.length >= max}>
          <Icon name="plus" size={16} /> {t('settings.choices.add')}
        </Button>
        <Button variant="primary" disabled={!dirty || saving} onClick={() => void save()}>
          {saving ? t('settings.saving') : t('common.save')}
        </Button>
        {rows.length >= max && <span className="text-caption text-ink-faint">{t('settings.choices.full', { max })}</span>}
        {saved && !dirty && <span className="text-body-sm text-ok">{t('settings.savedLower')}</span>}
        {error && <span className="text-body-sm text-danger">{error}</span>}
      </div>
    </SettingCard>
  )
}
