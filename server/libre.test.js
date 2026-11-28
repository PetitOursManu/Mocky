import { describe, expect, it } from 'vitest'
import { cleanLibreAccess, libreAccess, libreAllowed } from './libre.js'

const me = { id: 'u1', role: 'admin' }
const other = { id: 'u2', role: 'user' }

describe('Libre access (L1, ADR 002 §3)', () => {
  it('is closed with no config at all — an administrator included', () => {
    expect(libreAllowed({}, me)).toBe(false)
    expect(libreAllowed(undefined, me)).toBe(false)
    expect(libreAccess({})).toEqual({ mode: 'allowlist', userIds: [] })
  })

  it('reads an unknown mode as the list, never as open', () => {
    expect(libreAllowed({ libre: { access: { mode: 'everyone', userIds: [] } } }, other)).toBe(false)
    expect(libreAllowed({ libre: { access: { mode: 'all' } } }, other)).toBe(true)
  })

  it('lets the named accounts in, and only them', () => {
    const cfg = { libre: { access: { mode: 'allowlist', userIds: [' u1 ', 'u1', 7] } } }
    expect(libreAccess(cfg).userIds).toEqual(['u1'])
    expect(libreAllowed(cfg, me)).toBe(true)
    expect(libreAllowed(cfg, other)).toBe(false)
  })

  it('refuses to clean something that is not a scope, so nothing is overwritten', () => {
    expect(cleanLibreAccess(null)).toBe(null)
    expect(cleanLibreAccess({ mode: 'open' })).toBe(null)
    expect(cleanLibreAccess({ mode: 'all', userIds: 'u1' })).toEqual({ mode: 'all', userIds: [] })
  })
})
