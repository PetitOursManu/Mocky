import { useState } from 'react'
import { api } from '../../lib/api'
import { Button, Field, Input } from '../../ui'
import { useT } from '../../i18n'
import { SettingCard } from './parts'

/** Mirrors MAX_ACCOUNT_MB in server/account-storage.js; the server refuses anything above. */
const MAX_MB = 400

/**
 * Admin → Access and plans → the room each account's projects may take on the server.
 *
 * The projects live on the server since 2026-11-29 (lib/sync.ts): the browser's
 * five megabytes stopped being the ceiling, so the ceiling is a figure the
 * administrator chooses. One figure for every account; 0 for none.
 */
export default function AccountStorageSettings({ initial, onError }: { initial: number; onError: (message: string) => void }) {
  const t = useT()
  const [value, setValue] = useState(String(initial))
  /** What the server holds, which is what the card says while a new figure is typed. */
  const [stored, setStored] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const mb = Number(value)
  const valid = value.trim() !== '' && Number.isInteger(mb) && mb >= 0 && mb <= MAX_MB

  async function save() {
    if (!valid) return
    setSaving(true)
    setSaved(false)
    try {
      const cfg = await api.admin.setAccountStorage(mb)
      if (cfg.storage) {
        setValue(String(cfg.storage.perAccountMb))
        setStored(cfg.storage.perAccountMb)
      }
      setSaved(true)
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <SettingCard
      data-admin-setting="account-storage"
      title={t('admin.storageHeading')}
      summary={t('dashboard.card.storage')}
      status={{ tone: stored ? 'ok' : 'off', text: stored ? t('dashboard.status.mb', { n: stored }) : t('dashboard.status.unlimited') }}
    >
      <p className="measure text-body-sm text-ink-muted">{t('admin.storageBlurb')}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Field label={t('admin.storagePerAccount')} hint={t('admin.storageHelp', { max: MAX_MB })} className="w-72">
          {(p) => (
            <Input
              {...p}
              type="number"
              min={0}
              max={MAX_MB}
              step={1}
              inputMode="numeric"
              value={value}
              onChange={(e) => {
                setSaved(false)
                setValue(e.target.value)
              }}
            />
          )}
        </Field>
        <Button variant="primary" size="sm" onClick={() => void save()} disabled={saving || !valid}>
          {saving ? t('settings.saving') : t('common.save')}
        </Button>
        {saved && <span className="text-body-sm text-ok">{t('settings.saved')}</span>}
      </div>
    </SettingCard>
  )
}
