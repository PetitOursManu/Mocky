import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { OptionTile, OptionToggle } from './ComposerOptions'

/**
 * The button an option may carry beside its switch — "Choisir" on Schémas.
 * How it looks and where a finger lands on it were measured in a browser
 * (scripts/kit-lab/options.html); what is held here is the structure that
 * measurement depends on, which broke twice before it was measured.
 */
const action = { label: 'Choisir', onClick: () => {}, title: 'Choisir le dessin maintenant' }
const tile = (over: Record<string, unknown> = {}) =>
  renderToStaticMarkup(<OptionTile icon="grid" label="Schémas" hint="Un schéma ou un dessin" on={false} onClick={() => {}} {...over} />)
const row = (over: Record<string, unknown> = {}) =>
  renderToStaticMarkup(<OptionToggle icon="grid" label="Schémas" hint="Un schéma ou un dessin" on={false} onClick={() => {}} {...over} />)

/** The action's opening tag, and whether it sits inside the switch's button. */
function parts(html: string) {
  const tag = /<button[^>]*data-option-action[^>]*>/.exec(html)?.[0] ?? ''
  const before = html.slice(0, html.indexOf(tag))
  // Every <button opened before the action's own tag is closed before it.
  const opened = (before.match(/<button/g) ?? []).length
  const closed = (before.match(/<\/button>/g) ?? []).length
  return { tag, inside: opened > closed }
}

describe('an option with a button of its own', () => {
  it('draws it as a sibling of the switch’s button, never inside it', () => {
    for (const html of [tile({ action }), row({ action })]) {
      expect(html).toContain('data-option-action')
      expect(html).toContain('>Choisir<')
      // A button in a button is not HTML, and on a phone the tap went to the outer one.
      expect(parts(html).inside).toBe(false)
      expect(html.match(/<button/g)).toHaveLength(2)
    }
  })

  it('keeps it usable where the switch is disabled: a Visual is always drawn, and choosable', () => {
    const html = tile({ action, disabled: true, on: true })
    expect(html.match(/disabled=""/g)).toHaveLength(1)
    expect(parts(html).tag).not.toContain('disabled')
    // The tile is not greyed whole any more — only the switch's side of it.
    expect(/^<div class="[^"]*opacity-50/.test(html)).toBe(false)
    expect(tile({ disabled: true })).toMatch(/^<div class="[^"]*opacity-50/)
  })

  it('lets the caller say how it is positioned: one position, never two', () => {
    // `relative` and `absolute` on one element laid the tile's pill out in the flow, the width of the tile.
    const inTile = parts(tile({ action })).tag
    expect(inTile).toMatch(/class="(?:[^"]* )?absolute(?: [^"]*)?"/)
    expect(inTile).not.toMatch(/class="(?:[^"]* )?relative(?: [^"]*)?"/)
    const inRow = parts(row({ action })).tag
    expect(inRow).toMatch(/class="(?:[^"]* )?relative(?: [^"]*)?"/)
    // `before:absolute` is the target's own box; the button itself is not absolute.
    expect(inRow).not.toMatch(/class="(?:[^"]* )?absolute(?: [^"]*)?"/)
  })

  it('cuts an over-long label in a span of its own, so the finger’s target is not clipped with it', () => {
    for (const html of [tile({ action }), row({ action })]) {
      const { tag } = parts(html)
      // overflow: hidden on the button itself clips the 44 px `before` box back to the 24 px pill.
      expect(tag).not.toMatch(/\btruncate\b|overflow-hidden/)
      expect(tag).toContain('before:-inset-y-2.5')
      expect(html).toMatch(/<span class="[^"]*truncate[^"]*">Choisir<\/span>/)
    }
  })

  it('is absent from every option that has none, which is drawn as it always was', () => {
    expect(tile()).not.toContain('data-option-action')
    expect(row()).not.toContain('data-option-action')
    expect(row()).toMatch(/^<button /)
    expect(tile().match(/<button/g)).toHaveLength(1)
  })
})
