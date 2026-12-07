import { describe, expect, it } from 'vitest'
import { IconsSource } from '../capabilities/snippets/Icons'
import { ICON_ALIASES, ICON_NAMES, VISUAL_ICON_STYLES, VISUAL_ICON_THEMES, iconKey, iconKeysIn, iconStyleFor, isVisualIconStyle } from './icons'
import { iconStylesIn } from './iconData'

const OLD_ICONS = [...IconsSource.matchAll(/^Icon\.([A-Za-z0-9]+) =/gm)].map((m) => m[1])

describe('Phosphor icons for visuals', () => {
  it('has the whole catalogue', () => {
    expect(ICON_NAMES.size).toBeGreaterThan(1400)
    expect(ICON_NAMES.has('ticket')).toBe(true)
  })

  it('resolves every name of the old Icon namespace, so a screen made before keeps its icons', () => {
    expect(OLD_ICONS.length).toBeGreaterThan(70)
    for (const name of OLD_ICONS) expect(iconKey(name), name).not.toBeNull()
  })

  it('points every alias at an icon that exists', () => {
    for (const [from, to] of Object.entries(ICON_ALIASES)) expect(ICON_NAMES.has(to), `${from} → ${to}`).toBe(true)
  })

  it('offers only names that exist, in every theme', () => {
    for (const [theme, names] of Object.entries(VISUAL_ICON_THEMES)) {
      expect(names.length, theme).toBeGreaterThan(5)
      for (const n of names) expect(ICON_NAMES.has(n), `${theme}: ${n}`).toBe(true)
    }
  })

  it('reads a name however a model writes it', () => {
    expect(iconKey('MusicNotes')).toBe('music-notes')
    expect(iconKey('music_notes')).toBe('music-notes')
    expect(iconKey(' calendar-check ')).toBe('calendar-check')
    expect(iconKey('Volume2')).toBe('speaker-high')
    expect(iconKey('Utensils')).toBe('fork-knife')
    expect(iconKey('not-an-icon-at-all')).toBeNull()
    expect(iconKey('')).toBeNull()
    expect(iconKey(undefined)).toBeNull()
  })

  it('finds the icons a screen names, and the styles it draws them in', () => {
    const code = `<Visual iconStyle="bold" doc={{ items: [{ label: "A", icon: "Ticket" }, { label: "B", "icon": 'bus' }, { label: "C", icon: "nope-nope" }] }} />`
    expect(iconKeysIn(code).sort()).toEqual(['bus', 'ticket'])
    expect(iconStylesIn([code])).toEqual(['line', 'bold'])
    expect(iconStylesIn(['<div />'])).toEqual([])
  })

  it('picks a style from the direction, always one it knows', () => {
    expect(iconStyleFor({ headingFont: 'Archivo Black', radius: '0px' })).toBe('fill')
    expect(iconStyleFor({ headingFont: 'Anton', radius: '14px' })).toBe('bold')
    expect(iconStyleFor({ headingFont: 'Playfair Display' })).toBe('thin')
    expect(iconStyleFor({ radius: '0px' })).toBe('bold')
    expect(iconStyleFor({})).toBe('duotone')
    for (const s of VISUAL_ICON_STYLES) expect(isVisualIconStyle(s)).toBe(true)
    expect(isVisualIconStyle('light')).toBe(false)
  })
})
