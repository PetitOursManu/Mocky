import { useEffect, useState } from 'react'
import { Banner, Button, Icon, IconButton, Spinner } from '../ui'
import { useT } from '../i18n'
import { disconnectCalendy, getCalendyLink, type CalendyLink } from '../lib/calendyClient'
import { listDestinations, removeDestination, SendError, type Destination } from '../lib/destinations'
import { ConnectForm } from './SendDialog'

/**
 * Settings → Connected apps: where an export can be SENT instead of
 * downloaded — Calendy, a WebDAV folder, a webhook.
 *
 * All three were already kept on the ACCOUNT (server/calendy.js,
 * server/destinations.js: one record per account id, the secret never sent
 * back), but they could only be reached from the dialogs that use them — the
 * send dialog offered Calendy only when there was a picture to post, and the
 * campaign calendar only Calendy. So "connected in one browser, missing in the
 * other" was what people believed, because nothing showed them the list. This
 * is that list, and it says where it lives.
 *
 * The form is the send dialog's own (`ConnectForm`): one form for one set of
 * kinds, or the two drift.
 */
export default function ExportApps({ onCount }: { onCount?: (n: number) => void }) {
  const t = useT()
  const [apps, setApps] = useState<Destination[] | null>(null)
  const [calendy, setCalendy] = useState<CalendyLink>({ connected: false })
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    Promise.all([
      listDestinations().catch(() => ({ destinations: [] as Destination[] })),
      getCalendyLink().catch((): CalendyLink => ({ connected: false })),
    ]).then(([d, c]) => {
      if (!alive) return
      setApps(d.destinations)
      setCalendy(c)
    })
    return () => {
      alive = false
    }
  }, [])

  const count = (apps?.length ?? 0) + (calendy.connected ? 1 : 0)
  useEffect(() => {
    if (apps) onCount?.(count)
  }, [apps, count, onCount])

  const say = (e: unknown) => (e instanceof SendError ? t(`send.failure.${e.code}`) : e instanceof Error ? e.message : String(e))

  async function remove(id: string | 'calendy', label: string) {
    if (!window.confirm(t('send.removeConfirm', { name: label }))) return
    setError(null)
    try {
      if (id === 'calendy') setCalendy(await disconnectCalendy())
      else setApps((await removeDestination(id)).destinations)
    } catch (e) {
      setError(say(e))
    }
  }

  if (apps === null) {
    return (
      <div className="flex justify-center py-4">
        <Spinner />
      </div>
    )
  }

  const rows = [
    ...(calendy.connected
      ? [{ id: 'calendy', name: 'Calendy', detail: t('send.kind.calendy', { host: calendy.host ?? '' }), icon: 'calendar' as const }]
      : []),
    ...apps.map((a) => ({
      id: a.id,
      name: a.name,
      detail: t(`send.kind.${a.kind}`, { host: a.host }),
      icon: a.kind === 'webdav' ? ('folder' as const) : ('plug' as const),
    })),
  ]

  return (
    <div className="space-y-3">
      <p className="measure flex items-start gap-2 text-body-sm text-ink-muted">
        <Icon name="shield" size={16} className="mt-0.5 shrink-0" />
        <span>{t('settings.apps.where')}</span>
      </p>
      {rows.length > 0 ? (
        <ul className="divide-y divide-line-soft rounded-lg border border-line-soft">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 px-3 py-2">
              <Icon name={r.icon} size={18} className="shrink-0 text-ink-muted" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body font-medium text-ink">{r.name}</span>
                <span className="block truncate text-caption text-ink-muted">{r.detail}</span>
              </span>
              <IconButton label={t('send.remove', { name: r.name })} variant="quiet" onClick={() => void remove(r.id, r.name)}>
                <Icon name="trash" size={15} />
              </IconButton>
            </li>
          ))}
        </ul>
      ) : (
        !adding && <p className="text-body-sm text-ink-muted">{t('settings.apps.none')}</p>
      )}
      {error && <Banner tone="danger">{error}</Banner>}
      {adding ? (
        <ConnectForm
          calendy={!calendy.connected}
          onCancel={() => setAdding(false)}
          onCalendy={(link) => {
            setCalendy(link)
            setAdding(false)
          }}
          onAdded={(list) => {
            setApps(list)
            setAdding(false)
          }}
        />
      ) : (
        <Button size="sm" variant="ghost" onClick={() => setAdding(true)}>
          <Icon name="plus" size={15} />
          {t('send.add')}
        </Button>
      )}
    </div>
  )
}
