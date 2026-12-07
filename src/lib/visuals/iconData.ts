/**
 * Phosphor's path data, in Mocky's own page (not a preview frame): for the icon
 * picker of "Visual…" and for a code export, which must carry the icons its
 * screens name because an exported project has no `/icons/` to load them from.
 *
 * The data is the same file the frame loads (`/icons/phosphor-<style>.js`,
 * scripts/vendor-icons.mjs), added to this page by a script tag the first time
 * it is needed — so the app's bundle carries none of it.
 */
import { VISUAL_ICON_STYLES, iconKeysIn, isVisualIconStyle, type VisualIconStyle } from './icons'

declare global {
  interface Window {
    MockyPhosphor?: Record<string, Record<string, string>>
  }
}

const loads: Partial<Record<VisualIconStyle, Promise<Record<string, string> | null>>> = {}

/** One style's icons, or null when the file cannot be loaded (degrade: no icon, never an error). */
export function loadIconStyle(style: VisualIconStyle): Promise<Record<string, string> | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return Promise.resolve(null)
  const ready = window.MockyPhosphor?.[style]
  if (ready) return Promise.resolve(ready)
  if (!loads[style]) {
    loads[style] = new Promise((resolve) => {
      const tag = document.createElement('script')
      tag.src = `/icons/phosphor-${style}.js`
      tag.async = true
      tag.onload = () => resolve(window.MockyPhosphor?.[style] ?? null)
      tag.onerror = () => {
        delete loads[style]
        resolve(null)
      }
      document.head.appendChild(tag)
    })
  }
  return loads[style]!
}

/** The styles a set of screens draws icons in: every `iconStyle` they write, and `line` for a visual that writes none. */
export function iconStylesIn(codes: readonly string[]): VisualIconStyle[] {
  const out = new Set<VisualIconStyle>()
  for (const code of codes) {
    if (!code.includes('<Visual')) continue
    out.add('line')
    for (const m of code.matchAll(/\biconStyle\s*=\s*\{?\s*["']([a-z]+)["']/g)) if (isVisualIconStyle(m[1])) out.add(m[1])
  }
  return VISUAL_ICON_STYLES.filter((s) => out.has(s))
}

/** The icons a set of screens names, in the styles they draw them in — what an export embeds. */
export async function iconsFor(codes: readonly string[]): Promise<Record<string, Record<string, string>>> {
  const visual = codes.filter((c) => c.includes('<Visual'))
  const names = new Set(visual.flatMap((c) => iconKeysIn(c)))
  // A pictogram with no icon draws people.
  if (visual.some((c) => /family\s*=\s*\{?\s*["']pictogram["']/.test(c))) names.add('users')
  if (!names.size) return {}
  const out: Record<string, Record<string, string>> = {}
  for (const style of iconStylesIn(visual)) {
    const all = await loadIconStyle(style)
    if (!all) continue
    const picked: Record<string, string> = {}
    for (const n of names) if (all[n]) picked[n] = all[n]
    if (Object.keys(picked).length) out[style] = picked
  }
  return out
}
