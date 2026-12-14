import { useEffect, useRef, useState } from 'react'
import { Banner, Button, Checkbox, Field, Icon, IconButton, Input, Modal, Select, Spinner } from '../ui'
import { useT } from '../i18n'
import { connectCalendy, disconnectCalendy, getCalendyLink, type CalendyLink } from '../lib/calendyClient'
import {
  addDestination,
  CALENDY_NETWORKS,
  listDestinations,
  removeDestination,
  SendError,
  sendFile,
  sendToCalendy,
  type CalendyNetwork,
  type Destination,
  type DestinationKind,
} from '../lib/destinations'

/** One file this dialog can make: the same exporters the downloads use. */
export interface SendFormat {
  id: string
  label: string
  make: (signal: AbortSignal) => Promise<{ blob: Blob; filename: string }>
}

const CALENDY = 'calendy'
type AppKind = DestinationKind | typeof CALENDY
const LAST_KEY = 'mocky.sendTo.v1'

const tomorrow = () => {
  const d = new Date(Date.now() + 86_400_000)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * "Envoyer vers une application": an export handed to another tool instead of
 * to the downloads folder (lib/destinations.ts).
 *
 * Where first, then what: what can be sent depends on where — Calendy takes a
 * post and its pictures, a folder or a webhook takes a file — and a format
 * chosen before an application that cannot take it is a choice thrown away.
 *
 * Applications are connected here, in the dialog that needs them, and kept on
 * the account. Nothing is sent until Send is pressed, and to Calendy it is
 * always an idea to validate.
 */
export default function SendDialog({
  name,
  projectName,
  formats,
  pictures,
  network = 'Instagram',
  onClose,
}: {
  /** What is being sent, as its title says it. */
  name: string
  projectName?: string
  formats: SendFormat[]
  /** The pictures of it, for a post. Absent — a project's code — and Calendy is not offered. */
  pictures?: (signal: AbortSignal) => Promise<Blob[]>
  /** The network its format was made for. */
  network?: CalendyNetwork
  onClose: () => void
}) {
  const t = useT()
  const [apps, setApps] = useState<Destination[] | null>(null)
  const [calendy, setCalendy] = useState<CalendyLink>({ connected: false })
  const [where, setWhere] = useState<string>('')
  const [format, setFormat] = useState(formats[0]?.id ?? '')
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState<'making' | 'sending' | null>(null)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  const abort = useRef<AbortController | null>(null)

  const [title, setTitle] = useState(name)
  const [date, setDate] = useState(tomorrow)
  const [time, setTime] = useState('')
  const [networks, setNetworks] = useState<CalendyNetwork[]>([network])

  // Closing the dialog stops what it was doing: a file that leaves after its
  // dialog has gone is one nobody can call back.
  useEffect(() => () => abort.current?.abort(), [])

  const calendyOn = calendy.connected && !!pictures
  useEffect(() => {
    let alive = true
    const noCalendy: CalendyLink = { connected: false }
    Promise.all([listDestinations().catch(() => ({ destinations: [] as Destination[] })), getCalendyLink().catch(() => noCalendy)]).then(([d, c]) => {
      if (!alive) return
      setApps(d.destinations)
      setCalendy(c)
      const ids = [...(c.connected && pictures ? [CALENDY] : []), ...d.destinations.map((x) => x.id)]
      let last = ''
      try {
        last = localStorage.getItem(LAST_KEY) ?? ''
      } catch {
        /* private mode */
      }
      setWhere(ids.includes(last) ? last : (ids[0] ?? ''))
      if (!ids.length) setAdding(true)
    })
    return () => {
      alive = false
    }
    // Read once: the dialog is mounted for one thing to send.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const say = (e: unknown) => (e instanceof SendError ? t(`send.failure.${e.code}`) : e instanceof Error ? e.message : String(e))

  async function send() {
    if (busy || !where) return
    const ac = new AbortController()
    abort.current = ac
    setResult(null)
    setBusy('making')
    try {
      if (where === CALENDY && pictures) {
        const shots = await pictures(ac.signal)
        setBusy('sending')
        await sendToCalendy({ title: title.trim() || name, date, time, networks }, shots, ac.signal)
        setResult({ ok: true, text: t('send.doneCalendy', { host: calendy.host ?? 'Calendy' }) })
      } else {
        const chosen = formats.find((f) => f.id === format) ?? formats[0]
        const file = await chosen.make(ac.signal)
        setBusy('sending')
        const out = await sendFile(where, file, { title: name, project: projectName }, ac.signal)
        setResult({ ok: true, text: t('send.done', { file: out.filename, app: apps?.find((a) => a.id === where)?.name ?? '' }) })
      }
      try {
        localStorage.setItem(LAST_KEY, where)
      } catch {
        /* private mode: the choice lasts as long as the dialog */
      }
    } catch (e) {
      if (ac.signal.aborted) return
      setResult({ ok: false, text: say(e) })
    } finally {
      if (abort.current === ac) abort.current = null
      if (!ac.signal.aborted) setBusy(null)
    }
  }

  async function remove(id: string, label: string) {
    if (!window.confirm(t('send.removeConfirm', { name: label }))) return
    try {
      if (id === CALENDY) setCalendy(await disconnectCalendy())
      else setApps((await removeDestination(id)).destinations)
      if (where === id) setWhere('')
    } catch (e) {
      setResult({ ok: false, text: say(e) })
    }
  }

  const rows = [
    ...(calendyOn ? [{ id: CALENDY, name: 'Calendy', detail: t('send.kind.calendy', { host: calendy.host ?? '' }), icon: 'calendar' as const }] : []),
    ...(apps ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      detail: t(`send.kind.${a.kind}`, { host: a.host }),
      icon: a.kind === 'webdav' ? ('folder' as const) : ('plug' as const),
    })),
  ]
  const ready = !!where && rows.some((r) => r.id === where) && (where !== CALENDY || (networks.length > 0 && !!date))

  return (
    <Modal title={t('send.title', { name })} onClose={onClose} size="md">
      {apps === null ? (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      ) : (
        <div className="space-y-4">
          {rows.length > 0 && (
            <div role="radiogroup" aria-label={t('send.where')} className="space-y-1.5">
              <p className="kicker">{t('send.where')}</p>
              {rows.map((r) => (
                <div key={r.id} className={`flex items-center gap-2 border transition ${where === r.id ? 'border-accent bg-accent/5' : 'border-line-soft hover:border-line'}`}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={where === r.id}
                    disabled={!!busy}
                    onClick={() => {
                      setWhere(r.id)
                      setResult(null)
                    }}
                    className="tap-target flex min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left"
                  >
                    <Icon name={r.icon} size={18} className={`shrink-0 ${where === r.id ? 'text-accent-ink' : 'text-ink-muted'}`} />
                    <span className="min-w-0">
                      <span className="block truncate text-body font-medium text-ink">{r.name}</span>
                      <span className="block truncate text-caption text-ink-muted">{r.detail}</span>
                    </span>
                  </button>
                  <IconButton label={t('send.remove', { name: r.name })} variant="quiet" disabled={!!busy} onClick={() => void remove(r.id, r.name)}>
                    <Icon name="trash" size={15} />
                  </IconButton>
                </div>
              ))}
            </div>
          )}

          {adding ? (
            <ConnectForm
              calendy={!!pictures && !calendy.connected}
              onCancel={rows.length ? () => setAdding(false) : undefined}
              onCalendy={(link) => {
                setCalendy(link)
                setWhere(CALENDY)
                setAdding(false)
              }}
              onAdded={(list, id) => {
                setApps(list)
                setWhere(id)
                setAdding(false)
              }}
            />
          ) : (
            <Button size="sm" variant="quiet" disabled={!!busy} onClick={() => setAdding(true)}>
              <Icon name="plus" size={15} />
              {t('send.add')}
            </Button>
          )}

          {!adding && where === CALENDY && calendyOn && (
            <div className="space-y-3 border-t border-line-soft pt-3">
              <Field label={t('send.postTitle')}>{(p) => <Input {...p} value={title} maxLength={200} onChange={(e) => setTitle(e.currentTarget.value)} />}</Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t('send.date')}>{(p) => <Input {...p} type="date" value={date} onChange={(e) => setDate(e.currentTarget.value)} />}</Field>
                <Field label={t('send.time')}>{(p) => <Input {...p} type="time" value={time} onChange={(e) => setTime(e.currentTarget.value)} />}</Field>
              </div>
              <div role="group" aria-label={t('send.networks')} className="flex flex-wrap gap-x-4 gap-y-1">
                {CALENDY_NETWORKS.map((n) => (
                  <Checkbox key={n} checked={networks.includes(n)} onChange={(on) => setNetworks((all) => (on ? [...all, n] : all.filter((x) => x !== n)))}>
                    {n}
                  </Checkbox>
                ))}
              </div>
              <p className="text-caption text-ink-faint">{t('send.calendyIdea')}</p>
            </div>
          )}

          {!adding && where && where !== CALENDY && formats.length > 1 && (
            <Field label={t('send.format')}>
              {(p) => (
                <Select {...p} value={format} disabled={!!busy} onChange={(e) => setFormat(e.currentTarget.value)}>
                  {formats.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}

          <div aria-live="polite">{result && <Banner tone={result.ok ? 'ok' : 'danger'}>{result.text}</Banner>}</div>

          {!adding && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {busy && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    abort.current?.abort()
                    setBusy(null)
                  }}
                >
                  {t('docExport.cancel')}
                </Button>
              )}
              <Button variant="primary" disabled={!ready || !!busy} onClick={() => void send()}>
                {busy ? <Spinner /> : <Icon name="upload" size={16} />}
                {t(busy ? `send.${busy}` : 'send.send')}
              </Button>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

/**
 * Connect one application. Three kinds, and one line each on where to find what is asked.
 * Exported for Settings → Connected apps (ExportApps.tsx), which connects the same three.
 */
export function ConnectForm({
  calendy,
  onAdded,
  onCalendy,
  onCancel,
}: {
  /** Calendy can be connected here: not yet, and there is something to post. */
  calendy: boolean
  onAdded: (list: Destination[], id: string) => void
  onCalendy: (link: CalendyLink) => void
  onCancel?: () => void
}) {
  const t = useT()
  const [kind, setKind] = useState<AppKind>(calendy ? CALENDY : 'webdav')
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [user, setUser] = useState('')
  const [secret, setSecret] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function connect(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (kind === CALENDY) onCalendy(await connectCalendy(url, secret))
      else {
        const out = await addDestination({ kind, name, url, user, secret })
        onAdded(out.destinations, out.id)
      }
    } catch (err) {
      setError(err instanceof SendError ? t(`send.failure.${err.code}`) : err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => void connect(e)} className="space-y-3 border border-line-soft bg-ink/5 p-3">
      <Field label={t('send.kindLabel')} hint={t(`send.hint.${kind}`)}>
        {(p) => (
          <Select
            {...p}
            value={kind}
            onChange={(e) => {
              setKind(e.currentTarget.value as AppKind)
              setSecret('')
              setError(null)
            }}
          >
            {calendy && <option value={CALENDY}>Calendy</option>}
            <option value="webdav">{t('send.option.webdav')}</option>
            <option value="webhook">{t('send.option.webhook')}</option>
          </Select>
        )}
      </Field>
      {kind !== CALENDY && (
        <Field label={t('send.name')}>
          {(p) => <Input {...p} value={name} maxLength={40} placeholder={kind === 'webdav' ? 'Nextcloud' : 'n8n'} onChange={(e) => setName(e.currentTarget.value)} />}
        </Field>
      )}
      <Field label={t('send.address')}>
        {(p) => (
          <Input
            {...p}
            type="url"
            required
            spellCheck={false}
            value={url}
            placeholder={
              kind === CALENDY
                ? 'https://calendy.example.org'
                : kind === 'webdav'
                  ? 'https://cloud.example.org/remote.php/dav/files/me/Mocky/'
                  : 'https://n8n.example.org/webhook/…'
            }
            onChange={(e) => setUrl(e.currentTarget.value)}
          />
        )}
      </Field>
      {kind === 'webdav' && (
        <Field label={t('send.user')}>{(p) => <Input {...p} autoComplete="off" value={user} onChange={(e) => setUser(e.currentTarget.value)} />}</Field>
      )}
      <Field label={t(kind === 'webdav' ? 'send.password' : kind === 'webhook' ? 'send.tokenOptional' : 'send.token')}>
        {(p) => <Input {...p} type="password" autoComplete="off" value={secret} onChange={(e) => setSecret(e.currentTarget.value)} />}
      </Field>
      {error && <p className="text-body-sm text-danger">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            {t('docExport.cancel')}
          </Button>
        )}
        <Button type="submit" variant="primary" size="sm" disabled={busy || !url.trim() || (kind === CALENDY && !secret.trim())}>
          {busy ? <Spinner /> : <Icon name="plug" size={15} />}
          {t('send.connect')}
        </Button>
      </div>
    </form>
  )
}
