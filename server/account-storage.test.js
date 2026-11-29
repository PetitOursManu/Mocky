import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import {
  DEFAULT_ACCOUNT_MB,
  MAX_ACCOUNT_MB,
  accountStorage,
  allowanceBytes,
  bodyLimitBytes,
  checkAccountWrite,
  cleanAccountStorage,
  dataBytes,
} from './account-storage.js'

const MB = 1024 * 1024

describe('the room an account is allowed', () => {
  it('defaults when nothing was chosen, and keeps a choice that is a whole figure', () => {
    expect(accountStorage({})).toEqual({ perAccountMb: DEFAULT_ACCOUNT_MB })
    expect(accountStorage({ storage: { perAccountMb: 50 } })).toEqual({ perAccountMb: 50 })
    expect(accountStorage({ storage: { perAccountMb: 'lots' } })).toEqual({ perAccountMb: DEFAULT_ACCOUNT_MB })
    expect(allowanceBytes({ storage: { perAccountMb: 0 } })).toBeNull()
    expect(allowanceBytes({ storage: { perAccountMb: 3 } })).toBe(3 * MB)
  })

  it('takes only what an administrator could mean', () => {
    expect(cleanAccountStorage({ perAccountMb: 0 })).toEqual({ perAccountMb: 0 })
    expect(cleanAccountStorage({ perAccountMb: '120' })).toEqual({ perAccountMb: 120 })
    for (const bad of [-1, 1.5, MAX_ACCOUNT_MB + 1, 'x', null, undefined]) {
      expect(cleanAccountStorage({ perAccountMb: bad })).toBeNull()
    }
  })

  it('refuses growth past the figure, never a write that shrinks', () => {
    const blob = (kb) => ({ projects: 'x'.repeat(kb * 1024) })
    const limit = 1 * MB
    expect(checkAccountWrite({ before: blob(10), after: blob(900), limit }).ok).toBe(true)
    expect(checkAccountWrite({ before: blob(900), after: blob(1100), limit }).ok).toBe(false)
    // Over already (the figure was lowered): smaller passes, larger does not.
    expect(checkAccountWrite({ before: blob(1500), after: blob(1200), limit }).ok).toBe(true)
    expect(checkAccountWrite({ before: blob(1500), after: blob(1600), limit }).ok).toBe(false)
    expect(checkAccountWrite({ before: blob(1500), after: blob(9000), limit: null }).ok).toBe(true)
    expect(checkAccountWrite({ before: null, after: blob(1), limit }).used).toBe(dataBytes(blob(1)))
  })

  it('lets the request body carry more than the allowance, and never less than 25 MB', () => {
    expect(bodyLimitBytes({ storage: { perAccountMb: 1 } })).toBeGreaterThanOrEqual(25 * MB)
    expect(bodyLimitBytes({ storage: { perAccountMb: 200 } })).toBeGreaterThan(200 * MB)
    expect(bodyLimitBytes({ storage: { perAccountMb: 0 } })).toBeGreaterThan(MAX_ACCOUNT_MB * MB)
  })

  it('is mirrored by the Admin field, which refuses what the server would', () => {
    const src = fs.readFileSync(new URL('../src/components/admin/AccountStorageSettings.tsx', import.meta.url), 'utf8')
    expect(Number(/const MAX_MB = (\d+)/.exec(src)?.[1])).toBe(MAX_ACCOUNT_MB)
  })
})
