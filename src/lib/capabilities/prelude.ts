import type { Capability } from './types'
import { cnSource } from './snippets/cn'
import { sanitizeSource } from '../generate'
import { topLevelNames } from './declared'

/**
 * Builds the prelude source string that is prepended to the generated code
 * before Babel.transform. For snippet-pack capabilities, this includes the
 * `cn` helper and ALL snippet sources. For CDN capabilities, nothing is
 * prepended (they are loaded via <script>/<link> tags in the iframe HTML).
 *
 * Snippet-packs are ATOMIC: when a pack is selected, ALL of its snippet
 * sources are injected — never a subset, never filtered per-component.
 * Every source is sanitized to strip invisible/invalid characters.
 */
export function buildPrelude(caps: Capability[], screenCode?: string): string {
  const parts: string[] = []
  const own = new Set(screenCode ? topLevelNames(screenCode) : [])

  // Always include the cn helper if any snippet-pack is present
  const hasSnippets = caps.some((c) => c.kind === 'snippet-pack')
  if (hasSnippets) {
    parts.push('// --- cn() helper ---')
    parts.push(sanitizeSource(cnSource))
  }

  // Inject ALL snippet sources from each selected snippet-pack.
  // No per-component filtering — the whole pack is injected.
  for (const cap of caps) {
    if (cap.kind !== 'snippet-pack' || !cap.snippets) continue
    const allExports = cap.snippets.flatMap((s) => s.exports).join(', ')
    parts.push(`// --- ${allExports} (from ${cap.id}) ---`)
    const sources = cap.snippets.map((s) => sanitizeSource(s.source))
    const declared = sources.flatMap(topLevelNames)
    const taken = declared.filter((n) => own.has(n))
    if (!taken.length) {
      parts.push(...sources)
      continue
    }
    parts.push(scopedPack(cap.id, sources, declared, new Set(taken)))
  }

  return parts.join('\n\n')
}

/**
 * A pack whose top-level names include one the SCREEN declares, run in a scope
 * of its own.
 *
 * The prelude and the screen share one scope, so a pack's `var AnimatedTabs`
 * and a screen's `const AnimatedTabs` are a fatal redeclaration — a blank
 * frame, even when the screen also uses another component of that pack and so
 * genuinely needs it loaded. Inside a function, the pack keeps every one of its
 * names for itself (its own references to `AnimatedTabs` still reach its own),
 * and hands back to the shared scope every top-level name except the ones the
 * screen took: the screen's declaration wins, and the other packs still find
 * whatever they read off this one — `visuals` reads `document`'s unexported
 * `MockyDocContext`, which is why it is every top-level name and not only
 * `exports`. `tests/prelude-names.test.js` proves `topLevelNames` reads every
 * pack exactly, so that list is complete.
 *
 * Two differences from the unscoped pack, both confined to this case (which was
 * a blank frame before): a name handed back is a COPY taken when the pack has
 * run, so a primitive the pack reassigns afterwards is not seen outside it —
 * what crosses packs today is `Icon` and `MockyDocContext`, two objects never
 * reassigned — and the pack's functions are no longer hoisted above the packs
 * printed before it, which only matters to a pack calling another at load time.
 *
 * Only on a collision, so every other screen's prelude is byte-identical to the
 * one it had.
 */
function scopedPack(id: string, sources: string[], declared: string[], taken: Set<string>): string {
  const box = `__mockyPack_${id.replace(/[^A-Za-z0-9_$]/g, '_')}`
  const handed = [...new Set(declared)].filter((n) => !taken.has(n))
  const fields = handed.map((n) => `${n}: ${n}`).join(', ')
  const lines = [
    `// ${[...taken].join(', ')}: declared by the screen, left to it.`,
    `var ${box} = (function () {`,
    ...sources,
    `return { ${fields} };`,
    `})();`,
  ]
  if (handed.length) lines.push(`var ${handed.map((n) => `${n} = ${box}.${n}`).join(', ')};`)
  return lines.join('\n')
}

/**
 * Returns the set of component names that buildPrelude would inject for the
 * given caps. Derived from each snippet's explicit `exports` array — never
 * from parsing source code.
 */
export function injectedNames(caps: Capability[]): Set<string> {
  const names = new Set<string>()
  for (const cap of caps) {
    if (cap.kind !== 'snippet-pack' || !cap.snippets) continue
    for (const snippet of cap.snippets) {
      for (const name of snippet.exports) {
        names.add(name)
      }
    }
  }
  return names
}