import type { ReactNode } from 'react'
import { Icon } from '../../ui'
import { useT } from '../../i18n'
import { groupOf, type SectionId } from './sections'

/**
 * The pieces every Admin section is made of: its heading, and the row a setting
 * is. One file, because four frames for "a block of settings" — square and
 * rounded, kicker and heading, tinted and not — is what made the page read as
 * four pages.
 */

/** The heading every section opens with: where it sits in the menu, its name there, one sentence. */
export function SectionHead({
  section,
  blurb,
  actions,
  'data-admin-setting': adminSetting,
}: {
  section: SectionId
  blurb?: ReactNode
  actions?: ReactNode
  /** Where the Admin search lands for this section (settingsIndex.ts). */
  'data-admin-setting'?: string
}) {
  const t = useT()
  const group = groupOf(section)
  return (
    <header data-admin-setting={adminSetting} className="mb-6 flex scroll-mt-32 flex-wrap items-end gap-x-4 gap-y-3 md:scroll-mt-6">
      <div className="min-w-0 flex-1 basis-72">
        {group && <span className="kicker">{t(`dashboard.group.${group}`)}</span>}
        <h2 className="mt-1 text-h2 text-ink">{t(`dashboard.nav.${section}`)}</h2>
        {blurb && <p className="measure mt-1.5 text-body text-ink-muted">{blurb}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

/** A few settings that belong together, under a name. */
export function SettingGroup({ title, blurb, children }: { title?: string; blurb?: ReactNode; children: ReactNode }) {
  return (
    <div className="mt-8 first-of-type:mt-0">
      {title && <h3 className="text-h4 text-ink">{title}</h3>}
      {blurb && <p className="measure mt-1 text-body-sm text-ink-muted">{blurb}</p>}
      <div className={`space-y-2 ${title || blurb ? 'mt-3' : ''}`}>{children}</div>
    </div>
  )
}

export interface SettingStatus {
  /** `off` is a fact, not a fault: an optional thing that was left empty. */
  tone: 'ok' | 'warn' | 'off'
  text: string
}

/** What a setting is set to, in words, with a mark. Never the mark alone. */
export function StatusMark({ status }: { status: SettingStatus }) {
  const dot = status.tone === 'ok' ? 'bg-ok' : status.tone === 'warn' ? 'bg-warn' : 'border border-ink-faint'
  const ink = status.tone === 'ok' ? 'text-ink' : status.tone === 'warn' ? 'text-warn' : 'text-ink-muted'
  return (
    <span className={`inline-flex min-w-0 items-center gap-2 text-body-sm ${ink}`}>
      <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
      <span className="min-w-0 truncate" title={status.text}>
        {status.text}
      </span>
    </span>
  )
}

const FRAME = 'rounded-xl border border-line bg-raised scroll-mt-32 md:scroll-mt-6'

/**
 * One setting, folded: its name, what it is for, what it is set to now. Opened,
 * its form.
 *
 * Folded by default because a section is read far more often than it is edited:
 * six forms laid out in full hide the one answer an administrator came for
 * ("which model is writing the screens?") among thirty fields they did not.
 *
 * A native <details>, so the keyboard and the browser's own find-in-page work,
 * and so the form stays mounted — a half-typed key survives closing the card.
 * The Admin search opens the card it lands in (AdminDashboard).
 */
export function SettingCard({
  title,
  summary,
  status,
  children,
  open,
  wide = false,
  'data-admin-setting': adminSetting,
}: {
  title: string
  /** One short sentence: what this is for. */
  summary?: ReactNode
  status?: SettingStatus | null
  children: ReactNode
  /** Open on arrival — for a card that asks for something. */
  open?: boolean
  /** The whole width for a table; a form reads better at the width of a form. */
  wide?: boolean
  'data-admin-setting'?: string
}) {
  return (
    <details data-admin-setting={adminSetting} open={open} className={`group/card ${FRAME}`}>
      <summary className="tap-target flex cursor-pointer list-none items-center gap-4 rounded-xl px-4 py-3 transition hover:bg-ink/5 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-1 flex-col gap-x-6 gap-y-1 md:flex-row md:items-center">
          <span className="min-w-0 md:flex-1">
            <span className="block text-body font-medium text-ink">{title}</span>
            {summary && <span className="block text-body-sm text-ink-muted">{summary}</span>}
          </span>
          {status && (
            <span className="flex min-w-0 md:max-w-[45%] md:justify-end">
              <StatusMark status={status} />
            </span>
          )}
        </span>
        <Icon name="chevronDown" size={16} className="shrink-0 text-ink-faint transition-transform group-open/card:rotate-180" />
      </summary>
      <div className="border-t border-line-soft px-4 pb-4 pt-4">
        <div className={wide ? '' : 'max-w-2xl'}>{children}</div>
      </div>
    </details>
  )
}

/** One setting that is a yes or a no: the same row, with a switch where the status would be. */
export function SettingSwitch({
  title,
  summary,
  checked,
  disabled,
  onChange,
  'data-admin-setting': adminSetting,
}: {
  title: string
  summary?: ReactNode
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
  'data-admin-setting'?: string
}) {
  return (
    <label
      data-admin-setting={adminSetting}
      className={`flex items-center gap-4 px-4 py-3 ${FRAME} ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer transition hover:bg-ink/5'}`}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-body font-medium text-ink">{title}</span>
        {summary && <span className="block max-w-3xl text-body-sm text-ink-muted">{summary}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.currentTarget.checked)}
      />
      <span
        aria-hidden
        className="relative h-6 w-10 shrink-0 rounded-full border border-field bg-surface transition after:absolute after:left-0.5 after:top-1/2 after:h-4 after:w-4 after:-translate-y-1/2 after:rounded-full after:bg-ink-muted after:transition-transform peer-checked:border-accent peer-checked:bg-accent peer-checked:after:translate-x-[18px] peer-checked:after:bg-on-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring peer-focus-visible:outline-solid motion-reduce:after:transition-none"
      />
    </label>
  )
}

/** Who a scope opens a feature to, as a status: everyone, so many accounts, nobody. */
export function useScopeStatus() {
  const t = useT()
  return (mode: string | undefined, userIds: string[] | undefined): SettingStatus => {
    if (mode !== 'allowlist') return { tone: 'ok', text: t('dashboard.status.everyone') }
    const n = userIds?.length ?? 0
    return n ? { tone: 'ok', text: t('dashboard.status.accounts', { n }) } : { tone: 'off', text: t('dashboard.status.nobody') }
  }
}
