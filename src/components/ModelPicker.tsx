import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../ui'
import { useT } from '../i18n'
import { modelEntries, modelTitle, type TextModels } from '../lib/textModels'
import { OPTION_ROW } from './ComposerOptions'

/**
 * Which model writes the next screens, among those the administrator offers
 * this account (lib/textModels.ts).
 *
 * Two shapes, one menu. `chip` sits beside Generate on the first composer — it
 * is what Generate will use; `row` is one of the project column's options, where
 * a chip would be the only one of its kind. It was a labelled native select
 * first: a form field floating between the prompt and the options, in neither
 * one's vocabulary. The menu is the screen-type picker's (ScreenThemePicker says
 * why it is fixed and why it has a backdrop).
 */
export default function ModelPicker({
  models,
  onPick,
  disabled,
  shape = 'row',
}: {
  models: TextModels
  onPick: (id: string | null) => void
  /** While something is being written: the run's later calls would change model under it. */
  disabled?: boolean
  shape?: 'chip' | 'row'
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // Under the button where there is room for the whole menu, above it otherwise:
  // the two composers sit at opposite ends of the window.
  useLayoutEffect(() => {
    const menu = menuRef.current
    const button = buttonRef.current
    if (!open || !menu || !button) return
    const r = button.getBoundingClientRect()
    const gutter = 16
    const up = r.bottom + 4 + menu.offsetHeight > window.innerHeight - gutter && r.top > window.innerHeight - r.bottom
    menu.style.left = `${Math.max(gutter, Math.min(r.left, window.innerWidth - gutter - menu.offsetWidth))}px`
    menu.style.top = up ? '' : `${r.bottom + 4}px`
    menu.style.bottom = up ? `${window.innerHeight - r.top + 4}px` : ''
    menu.style.maxHeight = `${(up ? r.top : window.innerHeight - r.bottom) - gutter - 4}px`
    menu.style.transformOrigin = up ? 'bottom left' : 'top left'
  }, [open])

  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus()
  }, [open])

  if (!models.choices.length) return null

  const entries = modelEntries(models, t('composer.modelDefault'))
  const current = entries.find((e) => e.id === models.choice) ?? entries[0]
  // The button says the model and the administrator's comment on it ("Opus 5.5
  // — Ultra"). An instance model nobody named is shown by its technical name,
  // as before: "Instance's model" on a chip says nothing about which one.
  const named = current.id !== null || current.name !== t('composer.modelDefault')
  const shown = named ? modelTitle(current) : modelTitle({ name: current.detail || current.name, note: current.note })

  function close(refocus = true) {
    setOpen(false)
    if (refocus) buttonRef.current?.focus()
  }

  function onMenuKey(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
      return
    }
    if (e.key === 'Tab') {
      close(false)
      return
    }
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [])
    const at = items.indexOf(document.activeElement as HTMLButtonElement)
    const next = { ArrowDown: (at + 1) % items.length, ArrowUp: (at - 1 + items.length) % items.length, Home: 0, End: items.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    items[next].focus()
  }

  const button = {
    ref: buttonRef,
    type: 'button' as const,
    disabled,
    onClick: () => setOpen((v) => !v),
    'aria-haspopup': 'menu' as const,
    'aria-expanded': open,
    'aria-label': t('composer.modelAria', { name: shown }),
    title: t('composer.modelTitle'),
  }
  const chevron = <Icon name="chevronDown" size={12} className={`shrink-0 text-ink-faint transition-transform ${open ? 'rotate-180' : ''}`} />

  return (
    <>
      {shape === 'chip' ? (
        <button {...button} className="composer-chip !shrink min-w-0 max-w-[13rem]">
          <Icon name="cpu" size={16} className="shrink-0" />
          <span className="truncate">{shown}</span>
          {chevron}
        </button>
      ) : (
        <button {...button} className={OPTION_ROW}>
          <Icon name="cpu" size={16} className={`shrink-0 ${current.id ? 'text-accent-ink' : 'text-ink-faint'}`} />
          <span className="min-w-0 flex-1 text-body-sm font-medium text-ink-muted">{t('composer.model')}</span>
          <span className={`min-w-0 truncate text-body-sm ${current.id ? 'text-accent-ink' : 'text-ink-muted'}`}>{shown}</span>
          {chevron}
        </button>
      )}

      {open && (
        <>
          <div className="fixed inset-0 z-menu" onClick={() => close(false)} />
          <div
            ref={menuRef}
            role="menu"
            aria-label={t('composer.modelTitle')}
            onKeyDown={onMenuKey}
            className="menu-in fixed z-menu w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-lg border border-line bg-raised p-1 text-left shadow-2xl"
          >
            <p className="kicker px-2.5 pb-1.5 pt-1.5">{t('composer.modelTitle')}</p>
            {entries.map((e) => {
              const checked = e.id === current.id
              return (
                <button
                  key={e.id ?? ''}
                  type="button"
                  role="menuitemradio"
                  aria-checked={checked}
                  onClick={() => {
                    if (!checked) onPick(e.id)
                    close()
                  }}
                  className={`flex min-h-11 w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left transition ${
                    checked ? 'bg-selected text-on-selected' : 'text-ink hover:bg-ink/5'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-baseline gap-1.5">
                      <span className="truncate text-body-sm font-medium">{e.name}</span>
                      {/* The comment, beside the name it qualifies: what tells
                          two models apart for someone who knows neither. */}
                      {e.note && (
                        <span className={`shrink-0 text-caption ${checked ? 'text-on-selected/80' : 'text-ink-muted'}`}>— {e.note}</span>
                      )}
                    </span>
                    {e.detail && <span className={`block truncate text-caption ${checked ? 'text-on-selected/80' : 'text-ink-faint'}`}>{e.detail}</span>}
                  </span>
                  {checked && <Icon name="check" size={14} className="shrink-0" />}
                </button>
              )
            })}
          </div>
        </>
      )}
    </>
  )
}
