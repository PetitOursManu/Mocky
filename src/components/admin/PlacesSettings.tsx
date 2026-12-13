import { useEffect, useState } from 'react'
import { api, type PlacesConfig } from '../../lib/api'
import { Button, Checkbox, Field, Input } from '../../ui'
import { useT } from '../../i18n'
import { SettingCard } from './parts'

/**
 * Admin → Images → Neighbourhood plans: the switch, and the two OpenStreetMap
 * services the server asks (server/places/index.js).
 *
 * Off by default, and the card says why before it says how: switching it on
 * sends the addresses people type to a service this instance does not run. The
 * two addresses are shown because an administrator who runs a mirror, or is
 * asked by a usage policy to use another one, has nowhere else to say so.
 */
export function PlacesSettings() {
  const t = useT()
  const [cfg, setCfg] = useState<PlacesConfig | null>(null)
  const [enabled, setEnabled] = useState(false)
  const [nominatim, setNominatim] = useState('')
  const [overpass, setOverpass] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const take = (c: PlacesConfig) => {
    setCfg(c)
    setEnabled(c.enabled)
    setNominatim(c.nominatim)
    setOverpass(c.overpass)
  }
  useEffect(() => {
    let live = true
    api.admin.getPlacesConfig().then((c) => { if (live) take(c) }).catch(() => {})
    return () => { live = false }
  }, [])

  async function save() {
    setBusy(true)
    setMessage(null)
    try {
      const next = await api.admin.setPlacesConfig({ enabled, nominatim, overpass })
      take(next)
      // An address the server would not keep is put back as it was: say so
      // rather than show "saved" over a field that just changed under the eye.
      const tidy = (v: string) => v.split(/[\s,]+/).filter(Boolean).map((u) => u.replace(/\/+$/, '')).join(' ')
      const kept = next.nominatim === tidy(nominatim) && next.overpass === tidy(overpass)
      setMessage({ ok: kept, text: t(kept ? 'settings.saved' : 'settings.placesUrlRefused') })
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : String(e) })
    } finally {
      setBusy(false)
    }
  }

  if (!cfg) return null
  return (
    <SettingCard
      data-admin-setting="places"
      title={t('settings.placesTitle')}
      summary={t('dashboard.card.places')}
      status={cfg.enabled ? { tone: 'ok', text: t('settings.placesOn') } : { tone: 'off', text: t('settings.placesOff') }}
    >
      <p className="measure mb-4 text-body-sm text-ink-muted">{t('settings.placesBlurb')}</p>
      <Checkbox checked={enabled} onChange={setEnabled}>{t('settings.placesEnable')}</Checkbox>
      <div className="mt-4 space-y-3">
        <Field label={t('settings.placesNominatim')} hint={t('settings.placesNominatimHint')}>
          {(p) => <Input {...p} value={nominatim} spellCheck={false} onChange={(e) => setNominatim(e.currentTarget.value)} />}
        </Field>
        <Field label={t('settings.placesOverpass')} hint={t('settings.placesOverpassHint')}>
          {(p) => <Input {...p} value={overpass} spellCheck={false} onChange={(e) => setOverpass(e.currentTarget.value)} />}
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="primary" size="sm" disabled={busy} onClick={() => void save()}>
          {busy ? t('settings.saving') : t('common.save')}
        </Button>
        {message && <span className={`text-body-sm ${message.ok ? 'text-ok' : 'text-danger'}`}>{message.text}</span>}
      </div>
      <p className="measure mt-4 text-caption text-ink-muted">{t('settings.placesNote')}</p>
    </SettingCard>
  )
}
