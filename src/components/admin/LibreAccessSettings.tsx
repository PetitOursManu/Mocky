import { useState } from 'react'
import { api, type AdminUser, type AuthUser, type VideoAccessScope } from '../../lib/api'
import { Button } from '../../ui'
import { useT } from '../../i18n'
import { AccountScope } from '../VideoExportSettings'

/**
 * Admin → Accounts → Libre mode: who may let the model write its own styles,
 * keyframes, SVG and canvas (docs/adr/002-liberte-creative.md).
 *
 * The list starts empty and is read closed (server/libre.js): an administrator
 * who wants Libre adds themselves, as for every list in `server/access.js`. The
 * whole scope saves under one button, like the other access forms, because a
 * mode and a list half-saved are a permission nobody chose.
 */
export default function LibreAccessSettings({
  initial,
  users,
  onAccountChange,
  onError,
}: {
  initial: VideoAccessScope
  users: AdminUser[]
  /** Saving may add or remove the reading administrator: the composer follows. */
  onAccountChange?: (user: AuthUser) => void
  onError: (message: string) => void
}) {
  const t = useT()
  const [scope, setScope] = useState<VideoAccessScope>(initial)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  async function save() {
    setSaving(true)
    setSaved(false)
    try {
      const cfg = await api.admin.setLibreAccess(scope)
      if (cfg.libre?.access) setScope(cfg.libre.access)
      setSaved(true)
      const me = await api.me().catch(() => null)
      if (me) onAccountChange?.(me)
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div data-admin-setting="libre" className="mt-4 rounded-lg border border-line-soft bg-ink/5 p-3">
      <div className="kicker">{t('libre.admin.heading')}</div>
      <p className="measure mt-1 text-body-sm text-ink-muted">{t('libre.admin.blurb')}</p>
      <AccountScope
        modes={['allowlist', 'all']}
        access={scope.mode}
        onAccess={(mode) => {
          setSaved(false)
          setScope((s) => ({ ...s, mode }))
        }}
        allowed={scope.userIds}
        onToggle={(id) => {
          setSaved(false)
          setScope((s) => ({ ...s, userIds: s.userIds.includes(id) ? s.userIds.filter((x) => x !== id) : [...s.userIds, id] }))
        }}
        users={users}
        labels={{
          title: 'libre.admin.access.title',
          help: 'libre.admin.access.help',
          listTitle: 'libre.admin.access.listTitle',
          empty: 'libre.admin.access.empty',
          allNote: 'libre.admin.access.allNote',
        }}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="primary" size="sm" onClick={() => void save()} disabled={saving}>
          {saving ? t('settings.saving') : t('common.save')}
        </Button>
        {saved && <span className="text-body-sm text-ok">{t('settings.saved')}</span>}
      </div>
    </div>
  )
}
