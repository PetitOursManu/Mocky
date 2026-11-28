import { useEffect, useMemo, useState } from 'react'
import { ICON_CATEGORIES, ICON_NAMES, VISUAL_ICON_THEMES, iconKey, type VisualIconStyle } from '../lib/visuals/icons'
import { loadIconStyle } from '../lib/visuals/iconData'
import type { VisualDoc } from '../lib/visuals/families'
import { Button } from '../ui'
import { useT } from '../i18n'

/**
 * The icons of one visual, changed without a model: each item's icon, picked
 * among Phosphor's 1,512 by searching their names and categories.
 *
 * The drawings come from the same file the preview frame loads
 * (`/icons/phosphor-<style>.js`, scripts/vendor-icons.mjs), loaded into
 * Mocky's own page the first time the picker opens — so the person picks
 * what the visual will draw, in the style it draws it, and the app's bundle
 * carries none of the path data.
 */

function usePhosphor(style: VisualIconStyle): Record<string, string> | null {
  const [icons, setIcons] = useState<Record<string, string> | null>(() => window.MockyPhosphor?.[style] ?? null)
  useEffect(() => {
    let live = true
    void loadIconStyle(style).then((set) => live && setIcons(set))
    return () => {
      live = false
    }
  }, [style])
  return icons
}

function Glyph({ inner, className }: { inner: string | undefined; className?: string }) {
  if (!inner) return <span className={`inline-block ${className ?? ''}`} aria-hidden="true" />
  return <svg viewBox="0 0 256 256" fill="currentColor" className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: inner }} />
}

const SUGGESTED = [...new Set(Object.values(VISUAL_ICON_THEMES).flat())]
const MAX_RESULTS = 60

/** Names matching a search, in order: the name starts with it, then contains it, then a category does. */
function search(query: string): string[] {
  const q = query.trim().toLowerCase().replace(/\s+/g, '-')
  if (!q) return SUGGESTED.slice(0, MAX_RESULTS)
  const starts: string[] = [], contains: string[] = [], category: string[] = []
  for (const n of ICON_NAMES) {
    if (n.startsWith(q)) starts.push(n)
    else if (n.includes(q)) contains.push(n)
    else if ((ICON_CATEGORIES[n] ?? []).some((c) => c.includes(q.replace(/-/g, ' ')))) category.push(n)
  }
  return [...starts, ...contains, ...category].slice(0, MAX_RESULTS)
}

export default function VisualIconPicker({
  doc,
  style,
  onPick,
}: {
  doc: VisualDoc
  /** The style the visual draws its icons in; `line` when it says none. */
  style: VisualIconStyle
  onPick: (item: number, icon: string) => void
}) {
  const t = useT()
  const icons = usePhosphor(style)
  const [open, setOpen] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const results = useMemo(() => search(query), [query])

  return (
    <div className="mt-2">
      <ul className="flex flex-col gap-1">
        {doc.items.map((it, i) => {
          const key = iconKey(it.icon)
          return (
            <li key={i}>
              <button
                type="button"
                aria-expanded={open === i}
                onClick={() => {
                  setOpen(open === i ? null : i)
                  setQuery('')
                }}
                className="flex w-full items-center gap-2 border border-line-soft px-2 py-1.5 text-left text-body-sm text-ink hover:border-line"
              >
                {key && icons ? <Glyph inner={icons[key]} className="h-5 w-5 shrink-0" /> : <span className="w-5 shrink-0 text-center text-ink-faint">–</span>}
                <span className="truncate">{it.label}</span>
                <span className="ml-auto truncate text-caption text-ink-faint">{key ?? t('visuals.icons.none')}</span>
              </button>
              {open === i && (
                <div className="border border-t-0 border-line-soft p-2">
                  <input
                    type="search"
                    className="input w-full"
                    autoFocus
                    value={query}
                    placeholder={t('visuals.icons.search')}
                    aria-label={t('visuals.icons.search')}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  <div className="mt-2 grid grid-cols-8 gap-1 sm:grid-cols-10">
                    {results.map((name) => (
                      <Button
                        key={name}
                        variant="ghost"
                        size="sm"
                        active={name === key}
                        aria-pressed={name === key}
                        title={name}
                        aria-label={name}
                        onClick={() => {
                          onPick(i, name)
                          setOpen(null)
                        }}
                      >
                        {icons ? <Glyph inner={icons[name]} className="h-5 w-5" /> : <span className="text-caption">{name}</span>}
                      </Button>
                    ))}
                  </div>
                  {!results.length && <p className="mt-2 text-caption text-ink-faint">{t('visuals.icons.noMatch')}</p>}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
