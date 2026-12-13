import { haptic } from '../lib/touch'
import type { ReactNode } from 'react'
import { Icon, type IconName } from '../ui'
import type { TranslationKey } from '../i18n'
import type { AutoDecision, AutoOption } from '../lib/composerAuto'

/** A switch felt in the hand on a phone, then the switch itself. */
const tapped = (fn: () => void) => () => {
  haptic()
  fn()
}

/**
 * The composer's options, as labelled groups of rows.
 *
 * They were chips — one small box per option, a hairline between "groups" —
 * and the line breaks of a 300px column decided where a group ended, so nothing
 * said which options belonged together, and an option's state was a colour on
 * a word. A row says three things at once: what the option is, what it does,
 * and whether it is on (the switch). The groups have names.
 */
export function OptionGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <p className="kicker mb-1.5 px-1">{label}</p>
      <div className="flex flex-col gap-0.5">{children}</div>
    </section>
  )
}

/** The look every row shares, for the controls that draw their own content. */
export const OPTION_ROW =
  'tap-target flex w-full min-w-0 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-50'

/**
 * Something an option lets the person DO besides switching it — "Choisir" on
 * Schémas, which opens the drawing window now instead of at the next
 * generation (asked for by the user on 2026-12-13, with "usable on a phone").
 */
export interface OptionActionButton {
  label: string
  onClick: () => void
  title?: string
}

/**
 * The action's own button. A SIBLING of the switch's button, never inside it:
 * a button in a button is not HTML, and on a phone the tap went to the outer
 * one. It also stays usable where the switch is disabled (a Visual is always
 * drawn, and its drawing can still be chosen).
 *
 * The pill is 24 px high because that is what fits between a tile's icon and
 * its switch; the `before` box around it is what a finger meets — 44 px high,
 * on every pointer, since a taller target costs a mouse nothing.
 *
 * Two things the first version got wrong, both found by measuring it in a
 * browser (scripts/kit-lab/options.html) and neither by reading it:
 *  - the caller says how it is POSITIONED (`relative` in a row, `absolute` in a
 *    tile's head) — both classes on one element, and the tile's pill was laid
 *    out in the flow, stretched to the tile's width under its sentence;
 *  - the label is cut by a span INSIDE it, never by the button: `overflow:
 *    hidden` on the button clips the `before` box, and the 44 px target was the
 *    24 px pill again.
 */
function OptionActionPill({ action, className }: { action: OptionActionButton; className: string }) {
  return (
    <button
      type="button"
      onClick={tapped(action.onClick)}
      title={action.title}
      data-option-action=""
      className={`inline-flex h-6 shrink-0 items-center rounded-full border border-line bg-raised px-2 text-caption font-medium text-ink transition hover:border-ink/40 hover:bg-ink/5 before:absolute before:-inset-x-1.5 before:-inset-y-2.5 before:content-[''] ${className}`}
    >
      {/* Its own line height: at 1, the box that cuts an over-long label cut the tail of every "g" too. */}
      <span className="min-w-0 truncate leading-[1.35]">{action.label}</span>
    </button>
  )
}

/** An on/off option: icon, name, one line of what it does, and a switch. */
export function OptionToggle({
  icon,
  label,
  hint,
  on,
  onClick,
  title,
  disabled,
  sweep = false,
  action,
}: {
  icon: IconName
  label: string
  hint?: string
  on: boolean
  onClick: () => void
  title?: string
  disabled?: boolean
  /** Muse's hint: the name washes in the accent while it is off (`.muse-sweep`). */
  sweep?: boolean
  /** A button of its own at the end of the row, beside the switch's. */
  action?: OptionActionButton
}) {
  const row = (
    <button type="button" onClick={tapped(onClick)} title={title} disabled={disabled} aria-pressed={on} className={`${OPTION_ROW}${action ? ' flex-1' : ''}`}>
      <Icon name={icon} size={16} className={`shrink-0 ${on ? 'text-accent-ink' : sweep ? 'muse-sweep-icon' : 'text-ink-faint'}`} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-body-sm font-medium ${on ? 'text-ink' : 'text-ink-muted'}`}>
          <span className={sweep && !on ? 'muse-sweep' : undefined}>{label}</span>
        </span>
        {hint && <span className="block truncate text-caption text-ink-faint">{hint}</span>}
      </span>
      <Switch on={on} />
    </button>
  )
  if (!action) return row
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      {row}
      <OptionActionPill action={action} className="relative mr-1" />
    </div>
  )
}

/** An option that opens something rather than toggling: a state word and a chevron. */
export function OptionAction({
  icon,
  label,
  hint,
  status,
  lit = false,
  onClick,
  title,
}: {
  icon: IconName
  label: string
  hint?: string
  /** What the row's state is, in a word ("on", "2 attached"). */
  status?: string
  lit?: boolean
  onClick: () => void
  title?: string
}) {
  return (
    <button type="button" onClick={onClick} title={title} className={OPTION_ROW}>
      <Icon name={icon} size={16} className={`shrink-0 ${lit ? 'text-accent-ink' : 'text-ink-faint'}`} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-body-sm font-medium ${lit ? 'text-ink' : 'text-ink-muted'}`}>{label}</span>
        {hint && <span className="block truncate text-caption text-ink-faint">{hint}</span>}
      </span>
      {status && <span className={`shrink-0 text-caption ${lit ? 'text-accent-ink' : 'text-ink-faint'}`}>{status}</span>}
      <Icon name="chevronRight" size={14} className="shrink-0 text-ink-faint" />
    </button>
  )
}

/** The switch itself: drawn, not a native checkbox — the row is the control. */
export function Switch({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition ${on ? 'bg-accent' : 'bg-ink/20'}`}
    >
      <span
        className={`absolute left-0.5 h-3 w-3 rounded-full transition-transform ${
          on ? 'translate-x-3 bg-on-accent' : 'translate-x-0 bg-ink-muted'
        }`}
      />
    </span>
  )
}

/**
 * The first composer's options, as TILES: equal boxes in one wrapping row, each
 * with its icon and its switch on top, its name, and what it does in full.
 *
 * Rows in three columns were tried there first and read badly: a 200px column
 * cut every explanation to "Inspiration, direction, v…", the columns ended at
 * three different heights, and a group of one option was mostly empty. A tile
 * has room for the whole sentence, and a grid of equal tiles has no ragged edge.
 */
export const OPTION_TILE =
  'flex min-h-[6.5rem] w-full min-w-0 flex-col gap-1.5 rounded-xl border p-3 text-left transition'

const tileLook = (on: boolean) =>
  on ? 'border-accent/40 bg-accent/5 hover:border-accent/60' : 'border-line bg-raised/40 hover:border-ink/25 hover:bg-ink/5'

/** An on/off tile: icon and switch, name, and the whole sentence of what it does. */
export function OptionTile({
  icon,
  label,
  hint,
  on,
  onClick,
  title,
  sweep = false,
  disabled = false,
  action,
  children,
}: {
  icon: IconName
  label: string
  hint: string
  on: boolean
  onClick: () => void
  title?: string
  sweep?: boolean
  /**
   * A button of its own in the tile's head, between the icon and the switch
   * (`OptionActionPill`). It is placed OVER the head, as a sibling: the head is
   * part of the switch's button.
   */
  action?: OptionActionButton
  /**
   * Shown and greyed rather than hidden: an option that appears only on some
   * types was looked for on the others and read as missing. The tile's
   * sentence then says why it cannot be used here.
   */
  disabled?: boolean
  /**
   * Settings shown once the option is on (Motion Ultra's), IN PLACE of the
   * sentence: appended under it they made the tile taller, and a taller tile
   * could give the page a scrollbar that narrowed the whole composer.
   */
  children?: ReactNode
}) {
  return (
    // With an action the tile is not greyed whole: its switch may be disabled
    // while the action is not (a Visual's drawing is always on, and choosable).
    <div className={`${OPTION_TILE} relative ${tileLook(on)} ${disabled && !action ? 'opacity-50' : ''}`}>
      <button
        type="button"
        onClick={tapped(onClick)}
        title={title}
        aria-pressed={on}
        disabled={disabled}
        className={`flex min-w-0 flex-1 flex-col gap-1.5 text-left disabled:cursor-not-allowed ${disabled && action ? 'opacity-50' : ''}`}
      >
        <span className="flex w-full items-center justify-between">
          <Icon name={icon} size={18} className={on ? 'text-accent-ink' : sweep ? 'muse-sweep-icon' : 'text-ink-faint'} />
          <Switch on={on} />
        </span>
        <span className={`text-body-sm font-semibold ${on ? 'text-ink' : 'text-ink-muted'}`}>
          <span className={sweep && !on ? 'muse-sweep' : undefined}>{label}</span>
        </span>
        {!children && <span className="text-caption leading-snug text-ink-faint">{hint}</span>}
      </button>
      {/* 38 px from the left: the tile's padding, its icon and a gap. Never
          wider than what the switch leaves, on a 320 px phone too. */}
      {action && <OptionActionPill action={action} className="absolute left-[38px] top-[9px] max-w-[calc(100%-5.25rem)]" />}
      {children}
    </div>
  )
}

/**
 * A tile whose control is a choice of several values (where pictures come
 * from): the same head as every other tile — icon, name, sentence — and the
 * choice at its foot. It held the control alone at first, with the tile's
 * remaining height empty under it.
 */
export function OptionTileChoice({
  icon,
  label,
  hint,
  lit = false,
  children,
}: {
  icon: IconName
  label: string
  hint: string
  lit?: boolean
  children: ReactNode
}) {
  return (
    <div className={`${OPTION_TILE} ${lit ? 'border-accent/40 bg-accent/5' : 'border-line bg-raised/40'}`}>
      <Icon name={icon} size={18} className={lit ? 'text-accent-ink' : 'text-ink-faint'} />
      <span className={`text-body-sm font-semibold ${lit ? 'text-ink' : 'text-ink-muted'}`}>{label}</span>
      <span className="text-caption leading-snug text-ink-faint">{hint}</span>
      <div className="mt-auto pt-1">{children}</div>
    </div>
  )
}

/** A tile that opens something: icon and a state word on top, name, sentence. */
export function OptionTileAction({
  icon,
  label,
  hint,
  status,
  lit = false,
  onClick,
  title,
}: {
  icon: IconName
  label: string
  hint: string
  status?: string
  lit?: boolean
  onClick: () => void
  title?: string
}) {
  return (
    <button type="button" onClick={onClick} title={title} className={`${OPTION_TILE} ${tileLook(lit)}`}>
      <span className="flex w-full items-center justify-between">
        <Icon name={icon} size={18} className={lit ? 'text-accent-ink' : 'text-ink-faint'} />
        <span className={`flex items-center gap-1 text-caption ${lit ? 'text-accent-ink' : 'text-ink-faint'}`}>
          {status}
          <Icon name="chevronRight" size={13} />
        </span>
      </span>
      <span className={`text-body-sm font-semibold ${lit ? 'text-ink' : 'text-ink-muted'}`}>{label}</span>
      <span className="text-caption leading-snug text-ink-faint">{hint}</span>
    </button>
  )
}

/**
 * Manual or Auto (lib/composerAuto.ts), drawn only where a decision model is.
 * Two buttons and not a switch: neither is "off" — each is a way of working,
 * and the one in use is named under it.
 */
export function ComposerModeSwitch({
  mode,
  onChange,
  labels,
  className = '',
}: {
  mode: 'manual' | 'auto'
  onChange: (mode: 'manual' | 'auto') => void
  labels: { group: string; manual: string; auto: string; hint: string; manualTitle: string; autoTitle: string }
  className?: string
}) {
  const one = (m: 'manual' | 'auto', label: string, title: string) => (
    <button
      type="button"
      onClick={tapped(() => onChange(m))}
      aria-pressed={mode === m}
      title={title}
      className={`flex-1 rounded-md px-3 py-1 text-body-sm font-medium transition ${
        mode === m ? 'bg-accent text-on-accent' : 'text-ink-muted hover:bg-ink/5 hover:text-ink'
      }`}
    >
      {label}
    </button>
  )
  return (
    <div className={`min-w-0 ${className}`}>
      <div role="group" aria-label={labels.group} className="flex gap-0.5 rounded-lg border border-line p-0.5">
        {one('manual', labels.manual, labels.manualTitle)}
        {one('auto', labels.auto, labels.autoTitle)}
      </div>
      <p className="mt-1 px-1 text-caption text-ink-faint">{labels.hint}</p>
    </div>
  )
}

/**
 * An option Auto decides: the same row as a switch, with a state WORD in its
 * place — "Jev decides" before a run, the answer and its probability after.
 * Not a button: in Auto the person does not set it, and a dead switch would
 * read as a broken one.
 */
export function OptionDecided({
  icon,
  label,
  status,
  on,
  title,
}: {
  icon: IconName
  label: string
  status: string
  /** null: not decided yet. */
  on: boolean | null
  title?: string
}) {
  return (
    <div title={title} className={`${OPTION_ROW} hover:bg-transparent`}>
      <Icon name={icon} size={16} className={`shrink-0 ${on ? 'text-accent-ink' : 'text-ink-faint'}`} />
      <span className={`min-w-0 flex-1 truncate text-body-sm font-medium ${on ? 'text-ink' : 'text-ink-muted'}`}>{label}</span>
      <span className={`shrink-0 text-caption tabular-nums ${on ? 'text-accent-ink' : 'text-ink-faint'}`}>{status}</span>
    </div>
  )
}

/** How each option Auto decides is named and drawn: the names Manual's own switches carry. */
export const AUTO_OPTION_LABEL: Record<AutoOption, TranslationKey> = {
  redesign: 'project.redesignChip',
  creative: 'workspace.creative.toggle',
  creations: 'workspace.creations.toggle',
  muse: 'muse.title',
  ultra: 'project.ultraChip',
  flows: 'flows.toggle',
  diagrams: 'composer.diagrams',
}
export const AUTO_OPTION_ICON: Record<AutoOption, IconName> = {
  redesign: 'wand',
  creative: 'sparkle',
  creations: 'wand',
  muse: 'muse',
  ultra: 'film',
  flows: 'cable',
  diagrams: 'grid',
}

/** What Auto said about one option on the last run, as its row shows it. */
export function autoOptionStatus(
  last: { decision: AutoDecision | null; offered: AutoOption[] } | null,
  o: AutoOption,
  t: (k: TranslationKey, v?: Record<string, string | number>) => string,
): { status: string; on: boolean | null; title: string } {
  if (!last || !last.offered.includes(o)) return { status: t('workspace.autoPending'), on: null, title: t('workspace.autoPendingTitle') }
  const a = last.decision?.options[o]
  if (!a) return { status: t('workspace.autoKept'), on: null, title: t('workspace.autoKeptTitle') }
  const pct = Math.round(a.p * 100)
  return { status: t(a.on ? 'workspace.autoOn' : 'workspace.autoOff', { pct }), on: a.on, title: t('workspace.autoTitle', { pct }) }
}
