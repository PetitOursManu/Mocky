import { describe, expect, it } from 'vitest'
import { cleanLibreAccess, libreAccess, libreAllowed, libreScopeAllows } from './libre.js'

const me = { id: 'u1', role: 'admin' }
const other = { id: 'u2', role: 'user' }

describe('Libre access (L1, ADR 002 §3)', () => {
  it('is every signed-in account since 2026-11-29, whatever the stored list says', () => {
    expect(libreAllowed({}, me)).toBe(true)
    expect(libreAllowed(undefined, other)).toBe(true)
    expect(libreAllowed({ libre: { access: { mode: 'allowlist', userIds: [] } } }, other)).toBe(true)
    expect(libreAllowed({}, null)).toBe(false)
  })

  it('still reads a stored scope the closed way, for what asks it', () => {
    expect(libreAccess({})).toEqual({ mode: 'allowlist', userIds: [] })
    expect(libreScopeAllows({ libre: { access: { mode: 'everyone', userIds: [] } } }, other)).toBe(false)
    expect(libreScopeAllows({ libre: { access: { mode: 'all' } } }, other)).toBe(true)
    const cfg = { libre: { access: { mode: 'allowlist', userIds: [' u1 ', 'u1', 7] } } }
    expect(libreAccess(cfg).userIds).toEqual(['u1'])
    expect(libreScopeAllows(cfg, me)).toBe(true)
    expect(libreScopeAllows(cfg, other)).toBe(false)
  })

  it('refuses to clean something that is not a scope, so nothing is overwritten', () => {
    expect(cleanLibreAccess(null)).toBe(null)
    expect(cleanLibreAccess({ mode: 'open' })).toBe(null)
    expect(cleanLibreAccess({ mode: 'all', userIds: 'u1' })).toEqual({ mode: 'all', userIds: [] })
  })
})
