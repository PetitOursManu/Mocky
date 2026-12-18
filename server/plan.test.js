import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  PLANS,
  planOf,
  setPlanOn,
  freePlanSettings,
  mergeFreePlanSettings,
  spendLimitSettings,
  mergeSpendLimits,
  cleanUserSpendLimits,
  spendLimitsFor,
  spendVerdict,
  spendRefusal,
  MAX_SPEND_LIMIT,
  FreeQuota,
  DEFAULT_FREE_PLAN,
  CALLS_PER_GENERATION,
  MAX_DAILY_LIMIT,
  quotaRefusal,
  paidRefusal,
} from './plan.js'

let dir
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mocky-plan-'))
})
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true })
})

describe('planOf', () => {
  it('reads free only off an ordinary account that says so', () => {
    expect(planOf({ role: 'user', plan: 'free' })).toBe('free')
    expect(planOf({ plan: 'free' })).toBe('free') // a missing role is a user
  })

  // Every account created before plans existed has no field at all, and those
  // were the paid tier: "the current Standard accounts become Plus".
  it('an account with no plan is on Plus — nobody is downgraded by an upgrade', () => {
    expect(planOf({ role: 'user' })).toBe('plus')
    expect(planOf({ role: 'user', plan: 'gold' })).toBe('plus')
    expect(planOf(null)).toBe('plus')
  })

  it('Standard is an account that says so, in full', () => {
    expect(planOf({ role: 'user', plan: 'standard' })).toBe('standard')
    expect(planOf({ plan: 'plus' })).toBe('plus')
  })

  it('an administrator leaves Plus only by their own test switch, never by `plan`', () => {
    expect(planOf({ role: 'admin', plan: 'free' })).toBe('plus')
    expect(planOf({ role: 'admin', plan: 'standard' })).toBe('plus')
    expect(planOf({ role: 'admin', testPlan: 'free' })).toBe('free')
    expect(planOf({ role: 'admin', testPlan: 'standard' })).toBe('standard')
    expect(planOf({ role: 'admin', testPlan: 'gold' })).toBe('plus')
  })

  // A test switch left on by someone who is no longer an administrator must not
  // make them a free user — `plan` is what decides that, and it was never set.
  it('a demoted administrator stops reading the test switch', () => {
    expect(planOf({ role: 'user', testPlan: 'free' })).toBe('plus')
  })

  it('Plus is written as the absence of the field, the two others in full', () => {
    expect(setPlanOn({ plan: 'free' }, 'plus')).toEqual({})
    expect(setPlanOn({}, 'standard')).toEqual({ plan: 'standard' })
    expect(setPlanOn({ plan: 'standard' }, 'free')).toEqual({ plan: 'free' })
    expect(PLANS).toEqual(['free', 'standard', 'plus'])
  })
})

describe('free-plan settings', () => {
  it('defaults to free newcomers and twenty a day', () => {
    expect(freePlanSettings({})).toEqual(DEFAULT_FREE_PLAN)
    expect(freePlanSettings(null)).toEqual({ newAccounts: 'free', dailyLimit: 20 })
  })

  it('refuses nonsense rather than storing it', () => {
    expect(freePlanSettings({ freePlan: { newAccounts: 'gold', dailyLimit: -3 } })).toEqual(DEFAULT_FREE_PLAN)
    expect(freePlanSettings({ freePlan: { dailyLimit: 2.5 } }).dailyLimit).toBe(20)
    expect(freePlanSettings({ freePlan: { dailyLimit: MAX_DAILY_LIMIT + 1 } }).dailyLimit).toBe(20)
  })

  // An instance that chose "newcomers are standard" before Plus existed chose
  // the paid tier, which is Plus now: the setting keeps meaning what it meant.
  it('a newcomers setting saved before Plus existed is read as what it meant', () => {
    expect(freePlanSettings({ freePlan: { newAccounts: 'standard' } }).newAccounts).toBe('plus')
    expect(freePlanSettings({ freePlan: { newAccounts: 'free' } }).newAccounts).toBe('free')
  })

  it('a setting saved since is read as written, and wins over the old field', () => {
    expect(freePlanSettings({ freePlan: { newcomers: 'standard' } }).newAccounts).toBe('standard')
    expect(freePlanSettings({ freePlan: { newcomers: 'standard', newAccounts: 'free' } }).newAccounts).toBe('standard')
  })

  it('a patch with one field keeps the other, and 0 is a real value (unlimited)', () => {
    const a = mergeFreePlanSettings({ newAccounts: 'standard', dailyLimit: 5 }, { dailyLimit: 0 })
    // Stored under the new name, so the old reading can never apply to it again.
    expect(a).toEqual({ newcomers: 'plus', dailyLimit: 0 })
    const b = mergeFreePlanSettings(a, { newAccounts: 'standard' })
    expect(b).toEqual({ newcomers: 'standard', dailyLimit: 0 })
    expect(freePlanSettings({ freePlan: b })).toEqual({ newAccounts: 'standard', dailyLimit: 0 })
    expect(mergeFreePlanSettings(b, { dailyLimit: 'lots' })).toEqual(b)
    expect(mergeFreePlanSettings(b, { dailyLimit: null })).toEqual(b)
    expect(mergeFreePlanSettings(b, { newAccounts: 'gold' })).toEqual(b)
  })
})

describe('spending limits', () => {
  it('an instance that set nothing limits nothing', () => {
    expect(spendLimitSettings({})).toEqual({
      free: { day: 0, week: 0, month: 0 },
      standard: { day: 0, week: 0, month: 0 },
      plus: { day: 0, week: 0, month: 0 },
    })
    expect(spendVerdict(spendLimitsFor({ role: 'user' }, {}), { day: 99, week: 99, month: 99 })).toBeNull()
  })

  it('a patch changes the figures it names and refuses what is not an amount', () => {
    const a = mergeSpendLimits(undefined, { plus: { day: 5, month: 50 }, standard: { week: '12.345' }, gold: { day: 1 } })
    expect(a.plus).toEqual({ day: 5, week: 0, month: 50 })
    expect(a.standard).toEqual({ day: 0, week: 12.35, month: 0 }) // cents
    expect(a).not.toHaveProperty('gold')
    const b = mergeSpendLimits(a, { plus: { day: -1, week: 'lots', month: MAX_SPEND_LIMIT + 1 } })
    expect(b.plus).toEqual(a.plus)
    expect(mergeSpendLimits(b, { plus: { day: 0 } }).plus.day).toBe(0)
  })

  it('an account follows its plan, period by period, unless it has its own', () => {
    const config = { spendLimits: { standard: { day: 2, week: 10, month: 30 }, plus: { day: 10 } } }
    expect(spendLimitsFor({ plan: 'standard' }, config)).toEqual({ day: 2, week: 10, month: 30 })
    expect(spendLimitsFor({}, config)).toEqual({ day: 10, week: 0, month: 0 })
    // Its own day, and 0 for the week is a real answer: no weekly limit for it.
    expect(spendLimitsFor({ plan: 'standard', spendLimits: { day: 5, week: 0 } }, config)).toEqual({ day: 5, week: 0, month: 30 })
    expect(cleanUserSpendLimits({ day: 'x', week: null })).toBeNull()
    expect(cleanUserSpendLimits({ day: 1.999 })).toEqual({ day: 2 })
  })

  it('an administrator testing a plan lives under that plan’s limits', () => {
    const config = { spendLimits: { free: { day: 1 }, plus: { day: 10 } } }
    expect(spendLimitsFor({ role: 'admin', testPlan: 'free' }, config).day).toBe(1)
    expect(spendLimitsFor({ role: 'admin' }, config).day).toBe(10)
  })

  it('names the first limit reached, the soonest to lift first', () => {
    const limits = { day: 2, week: 10, month: 30 }
    expect(spendVerdict(limits, { day: 1.99, week: 9, month: 29 })).toBeNull()
    expect(spendVerdict(limits, { day: 2, week: 10, month: 30 })).toMatchObject({ period: 'day', limit: 2 })
    expect(spendVerdict(limits, { day: 0, week: 10.5, month: 12 })).toMatchObject({ period: 'week', limit: 10 })
    expect(spendVerdict(limits, { day: 0, week: 3, month: 31 })).toMatchObject({ period: 'month', limit: 30 })
  })

  it('the refusal carries a code, the period and words in the browser’s language', () => {
    const verdict = { period: 'week', limit: 12.5, spent: 13 }
    const fr = spendRefusal({ headers: { 'accept-language': 'fr-FR' } }, verdict)
    expect(fr).toMatchObject({ code: 'spend-limit', period: 'week', limit: 12.5 })
    expect(fr.error).toMatch(/12\.50 \$ par semaine/)
    expect(spendRefusal({ headers: { 'accept-language': 'en-GB' } }, { period: 'day', limit: 3, spent: 3 }).error).toMatch(/\$3 a day/)
  })
})

describe('FreeQuota', () => {
  it('counts generations up to the limit, then refuses', () => {
    const q = new FreeQuota(dir)
    expect(q.take('u1', 2, { generation: true })).toMatchObject({ ok: true, used: 1 })
    expect(q.take('u1', 2, { generation: true })).toMatchObject({ ok: true, used: 2 })
    expect(q.take('u1', 2, { generation: true })).toMatchObject({ ok: false, used: 2, limit: 2 })
    expect(q.usage('u1')).toEqual({ generations: 2, calls: 2 })
  })

  // Spending the shared key on a planner call whose screen can only be refused
  // is spending somebody else's share of the day for an error message.
  it('once the generations are spent, every call is refused, counted or not', () => {
    const q = new FreeQuota(dir)
    q.take('u1', 1, { generation: true })
    expect(q.take('u1', 1).ok).toBe(false)
  })

  it('calls that serve a screen ride along, up to a hidden ceiling', () => {
    const q = new FreeQuota(dir)
    for (let i = 0; i < CALLS_PER_GENERATION; i++) expect(q.take('u1', 1).ok).toBe(true)
    expect(q.usage('u1')).toEqual({ generations: 0, calls: CALLS_PER_GENERATION })
    // A browser that labels every call as a planner call still meets a wall.
    expect(q.take('u1', 1).ok).toBe(false)
  })

  it('accounts are counted apart', () => {
    const q = new FreeQuota(dir)
    q.take('u1', 1, { generation: true })
    expect(q.take('u2', 1, { generation: true }).ok).toBe(true)
  })

  it('0 means unlimited, and an unlimited day writes nothing', () => {
    const q = new FreeQuota(dir)
    for (let i = 0; i < 50; i++) expect(q.take('u1', 0, { generation: true }).ok).toBe(true)
    expect(fs.existsSync(path.join(dir, 'free-quota.json'))).toBe(false)
  })

  // A restart must not hand every account a fresh day.
  it('survives a restart', () => {
    new FreeQuota(dir).take('u1', 3, { generation: true })
    expect(new FreeQuota(dir).usage('u1').generations).toBe(1)
  })

  it('starts over the next day, on the server’s own clock', () => {
    let now = new Date(2026, 9, 10, 23, 59)
    const q = new FreeQuota(dir, { now: () => now })
    q.take('u1', 1, { generation: true })
    expect(q.take('u1', 1, { generation: true }).ok).toBe(false)
    now = new Date(2026, 9, 11, 0, 1)
    expect(q.usage('u1')).toEqual({ generations: 0, calls: 0 })
    expect(q.take('u1', 1, { generation: true }).ok).toBe(true)
  })

  it('a corrupt file reads as a fresh day instead of throwing', () => {
    fs.writeFileSync(path.join(dir, 'free-quota.json'), '{not json')
    expect(new FreeQuota(dir).take('u1', 1, { generation: true }).ok).toBe(true)
  })
})

describe('refusals', () => {
  it('carry a code the client keys on, in the language the browser asked for', () => {
    const fr = quotaRefusal({ headers: { 'accept-language': 'fr-FR,fr;q=0.9' } }, 20)
    expect(fr).toMatchObject({ code: 'free-quota', limit: 20 })
    expect(fr.error).toMatch(/20 générations par jour/)
    expect(quotaRefusal({ headers: { 'accept-language': 'en-US' } }, 20).error).toMatch(/20 generations a day/)
    expect(paidRefusal({ headers: {} }).code).toBe('free-plan')
  })
})
