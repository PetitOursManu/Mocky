import { LIBRE_CAP, libreModuleCaps } from '../libre'
import type { Capability } from './types'
import { CAPABILITIES, CAPABILITY_MAP } from './registry'
import { topLevelNames } from './declared'

/**
 * Deterministic keyword/intent scoring over (userPrompt + active DESIGN.md).
 * No LLM. Returns a list of selected capability IDs with dependency resolution.
 *
 * Scoring: for each capability, count how many of its trigger keywords appear
 * in the combined text (case-insensitive). If any keyword matches, the
 * capability is selected. Dependencies (requires) are auto-pulled.
 * Conflicts (conflictsWith) are removed after selection.
 */
export function selectCapabilities(userPrompt: string, designMarkdown?: string): string[] {
  const text = (userPrompt + ' ' + (designMarkdown || '')).toLowerCase()

  const selected = new Set<string>()

  // Always include baseline capabilities (e.g. icons)
  for (const cap of CAPABILITIES) {
    if (cap.baseline) selected.add(cap.id)
  }

  for (const cap of CAPABILITIES) {
    if (cap.baseline) continue
    const allTriggers = [...cap.triggers.keywords, ...cap.triggers.intents]
    const hit = allTriggers.some((kw) => text.includes(kw.toLowerCase()))
    if (hit) {
      selected.add(cap.id)
    }
  }

  // Resolve dependencies: if a selected cap requires others, add them.
  const resolveDeps = (ids: Set<string>) => {
    let changed = true
    while (changed) {
      changed = false
      for (const id of Array.from(ids)) {
        const cap = CAPABILITY_MAP[id]
        if (cap?.requires) {
          for (const dep of cap.requires) {
            if (!ids.has(dep)) {
              ids.add(dep)
              changed = true
            }
          }
        }
      }
    }
  }
  resolveDeps(selected)

  // Remove conflicting caps. If A conflicts with B and both are selected,
  // keep the one with more keyword hits (simplified: keep the first one).
  for (const cap of CAPABILITIES) {
    if (cap.conflictsWith) {
      for (const conflict of cap.conflictsWith) {
        if (selected.has(cap.id) && selected.has(conflict)) {
          selected.delete(conflict)
        }
      }
    }
  }

  return Array.from(selected)
}

/**
 * Resolve a list of capability IDs into Capability objects, with dependencies.
 * Used when rebuilding from persisted caps on a Screen.
 */
/**
 * Capabilities the CODE actually uses, whatever the prompt asked for.
 *
 * `selectCapabilities` reads the prompt, before a single line exists. The model
 * then writes whatever it likes — and when it reaches for `<Animated>` on a
 * prompt that never said "animation", the prelude has no such global and React
 * renders `undefined`. That is error #130, once per use, and the screen only
 * survives because an error boundary catches it.
 *
 * This closes the class rather than the case: every capability declares the
 * globals it defines, so the check is "does the code name one of them", asked
 * after the fact and for all of them at once.
 *
 * Word-boundary matching, and only where a component can appear — as a JSX tag
 * or as a namespace before a dot. A capability whose name merely occurs inside
 * a string or a class attribute must not be loaded: each one costs a script in
 * every preview.
 */
export function capabilitiesUsedBy(code: string): string[] {
  if (!code || !code.trim()) return []
  const out = new Set<string>()
  /*
   * A name the screen DECLARES is its own component, not a use of the pack's.
   * `const AnimatedTabs = …` followed by `<AnimatedTabs>` loaded ui-layout, whose
   * `var AnimatedTabs` then met the screen's `const` in one scope: "Identifier
   * 'AnimatedTabs' has already been declared", and a blank frame. Such a name is
   * skipped, never the pack: a screen that also uses ANOTHER of its names still
   * loads it, and `buildPrelude` leaves the declared one to the screen.
   */
  const own = new Set(topLevelNames(code))
  for (const cap of CAPABILITIES) {
    // Its names are ordinary words a screen defines for itself — see the field.
    if (cap.forcedOnly) continue
    // Not every capability ships code: daisyUI is a stylesheet and declares no
    // globals, so there is nothing here to look for.
    const names = (cap.snippets ?? []).flatMap((s) => s.exports ?? [])
    // A stylesheet's classes, inside a class string: bounded by a quote, a
    // brace or whitespace on both sides, so `u-glass` does not match inside
    // `menu-glass` or `u-glass-light` stand in for a name it is not.
    for (const cls of cap.classes ?? []) {
      const c = cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      if (new RegExp(`(?:^|[\\s"'\`{])${c}(?=[\\s"'\`}]|$)`).test(code)) {
        out.add(cap.id)
        break
      }
    }
    if (out.has(cap.id)) continue
    for (const name of names) {
      if (own.has(name)) continue
      // `<Animated`, `<Icon.Mail`, `Icon.Mail`, or the bare identifier in an
      // expression. Escaped because a name could in principle contain a dot.
      const n = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      // A lowercase name is a hook or a function (`useGlideTrack(…)`,
      // `sheetCropSvg(…)`): it is called, never written as a tag. Capitalised
      // names keep the tag-or-namespace rule, because `function Counter(` is
      // how a screen declares its OWN component.
      const called = /^[a-z]/.test(name) ? `|\\b${n}\\s*\\(` : ''
      if (new RegExp(`<\\s*${n}[\\s/>.]|\\b${n}\\s*\\.${called}`).test(code)) {
        out.add(cap.id)
        break
      }
    }
  }
  return [...out]
}

/**
 * What the prompt asked for, plus what the code turned out to need.
 *
 * The union, because both are evidence and neither is complete: the prompt knows
 * the intent before the code exists, the code knows what was actually reached
 * for. Dropping a capability the prompt selected but the code never used would
 * be tempting and wrong — a later edit may add it back, and the screen would
 * break with no change to its own text.
 */
export function capabilitiesFor(promptIds: string[], code: string): string[] {
  return [...new Set([...promptIds, ...capabilitiesUsedBy(code)])]
}

export function resolveCapabilities(ids: string[]): Capability[] {
  const set = new Set(ids)
  // Resolve dependencies
  let changed = true
  while (changed) {
    changed = false
    for (const id of Array.from(set)) {
      const cap = CAPABILITY_MAP[id]
      if (cap?.requires) {
        for (const dep of cap.requires) {
          if (!set.has(dep)) {
            set.add(dep)
            changed = true
          }
        }
      }
    }
  }
  return Array.from(set).map((id) => CAPABILITY_MAP[id]).filter(Boolean)
}
/**
 * The capabilities a FRAME loads for this code: the screen's own, plus — on a
 * Libre screen only — the full bundles its imports name (lib/libre.ts), each
 * replacing its partial twin. Identity for every other screen (L1).
 *
 * At render and not in `Screen.caps`, because the imports are in the code: an
 * edit that adds `import * as THREE from 'three'` loads three with nothing else
 * to update, and one that removes it stops loading it.
 */
export function renderCapabilities(caps: Capability[], code: string): Capability[] {
  if (!caps.some((c) => c.id === LIBRE_CAP)) return caps
  const have = new Set(caps.map((c) => c.id))
  const extra = libreModuleCaps(code)
    .filter((id) => !have.has(id))
    .map((id) => CAPABILITY_MAP[id])
    .filter(Boolean)
  if (!extra.length) return caps
  const all = [...caps, ...extra]
  const replaced = new Set(all.flatMap((c) => c.supersedes ?? []))
  return all.filter((c) => !replaced.has(c.id))
}
