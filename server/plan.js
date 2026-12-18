/**
 * The plans: who pays for an account's generations, and how much it may cost.
 *
 * Every account is on one of three plans. `plus` is what every account was
 * before the free plan existed: the instance's own text model, its image and
 * video generators, paid for by whoever holds the keys. `standard` is the same
 * paid tier one step down — an administrator tells the two apart by which
 * models each is offered (server/text/config.js, `plans` on a choice) and by
 * how much each may spend (`spendLimitSettings`, below). `free` spends nothing
 * but the server's hardware — its text goes to the administrator's FREE model,
 * its pictures and footage come from the free libraries, and the paid
 * generators answer it with a refusal. It is what lets an instance open its
 * sign-ups to strangers without opening its wallet to them.
 *
 * Until 2026-12-18 there were two, `free` and `standard`, and `standard` was
 * the paid tier. The user asked for a third and for "the current Standard
 * accounts [to] become Plus" — so `plus` is the plan an account with no field
 * reads as, which is what every one of them has, and no file is rewritten. The
 * `standard` an account carries from now on is written out in full.
 *
 * Five rules, each the reason something below is written the way it is:
 *
 *  - The plan is read off the ACCOUNT, on the server. Never off a header or a
 *    body: anything the browser says about what it is allowed to spend, a
 *    curious person edits.
 *  - The free profile has NO fallback onto the paid one. `resolveTextTarget`
 *    lets 'inspiration' borrow 'generation' when it is empty, which is right for
 *    a second model and exactly wrong here: an unconfigured free model would
 *    have quietly billed every free account to the instance. With no free model
 *    a free account falls back to its own browser Settings — its own key, which
 *    costs the instance nothing — or to nothing at all.
 *  - An account with no `plan` field is on Plus. Every account created before
 *    the free plan existed has none, and waking up on a new version to find the
 *    family's accounts downgraded is not an upgrade.
 *  - An administrator is on Plus unless they ask otherwise, for themselves:
 *    they are the one configuring and testing the paid models, and a plan that
 *    locks them out of their own instance's keys protects nothing. What they
 *    may want is to SEE another plan — the model, the limit, the refusals —
 *    without making a second account, so `testPlan` is their own switch
 *    (Admin → Accounts). It is not `plan`: no route sets it on someone else,
 *    and an account that stops being an administrator stops reading it.
 *  - A spending limit is measured on the LEDGER (server/admin/spend.js), which
 *    is what an administrator already reads to know where the money went. So a
 *    limit and the Spending page can never tell two stories — and a call the
 *    ledger cannot price (a model with no price in the table) is one a limit
 *    cannot count, which the page says in so many words.
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

export const PLANS = ['free', 'standard', 'plus']

/** The plans an administrator may put their OWN account on to see them (`testPlan`): Plus is theirs already. */
export const TEST_PLANS = ['free', 'standard']

/**
 * What an instance does until its administrator says otherwise: new accounts
 * start free, with twenty generations a day.
 *
 * Free by default because the dangerous mistake is the other one — an admin who
 * opens sign-ups to show the instance to a friend should not have to remember a
 * second switch to keep strangers off the paid model. Twenty because a shared
 * free key is SMALL: OpenRouter gives a key with no credit 50 calls a day, and
 * one screen is several calls.
 */
export const DEFAULT_FREE_PLAN = Object.freeze({ newAccounts: 'free', dailyLimit: 20 })

/** Upper bound on the daily limit an admin can type; a typo of 2000000 is not a setting. */
export const MAX_DAILY_LIMIT = 10_000

/**
 * The plan an account is on. Unknown or missing → plus; an administrator →
 * plus, unless they put themselves on another plan to see it (`testPlan`).
 */
export function planOf(user) {
  if (!user) return 'plus'
  if ((user.role || 'user') === 'admin') return TEST_PLANS.includes(user.testPlan) ? user.testPlan : 'plus'
  return user.plan === 'free' ? 'free' : user.plan === 'standard' ? 'standard' : 'plus'
}

/**
 * Write `plan` on an account record. Plus is the ABSENCE of the field, as it
 * has been for every account since before plans existed: one spelling of the
 * top tier, so no code has to wonder whether `'plus'` and nothing differ.
 */
export function setPlanOn(user, plan) {
  if (plan === 'free' || plan === 'standard') user.plan = plan
  else delete user.plan
  return user
}

/**
 * The plan a newcomer starts on, read from what the setting has meant over
 * time. Before Plus existed the field was `newAccounts`, and its `standard` was
 * the paid tier every such account is now on — so an instance that set
 * "newcomers are standard" then keeps giving them what it meant, Plus. A value
 * saved since is `newcomers`, three plans, read as written.
 */
function newcomerPlanOf(raw) {
  if (PLANS.includes(raw.newcomers)) return raw.newcomers
  if (raw.newAccounts === 'standard') return 'plus'
  if (raw.newAccounts === 'free') return 'free'
  return DEFAULT_FREE_PLAN.newAccounts
}

/** The free-plan settings stored in config.json, normalised. */
export function freePlanSettings(config) {
  const raw = config && typeof config.freePlan === 'object' && config.freePlan ? config.freePlan : {}
  const newAccounts = newcomerPlanOf(raw)
  const n = Number(raw.dailyLimit)
  const dailyLimit = Number.isInteger(n) && n >= 0 && n <= MAX_DAILY_LIMIT ? n : DEFAULT_FREE_PLAN.dailyLimit
  return { newAccounts, dailyLimit }
}

/**
 * Apply an admin's patch. Fields that are absent or invalid keep their value —
 * a form that sends one field must not reset the other.
 *
 * What comes back is what is STORED: the newcomers' plan under `newcomers`, the
 * legacy `newAccounts` gone, so the old reading ("standard means the paid
 * tier") can never be applied to a value chosen among three.
 */
export function mergeFreePlanSettings(current, patch) {
  const base = freePlanSettings({ freePlan: current })
  const p = patch && typeof patch === 'object' ? patch : {}
  const out = { newcomers: base.newAccounts, dailyLimit: base.dailyLimit }
  if (PLANS.includes(p.newAccounts)) out.newcomers = p.newAccounts
  const n = Number(p.dailyLimit)
  if (p.dailyLimit !== undefined && p.dailyLimit !== null && Number.isInteger(n) && n >= 0 && n <= MAX_DAILY_LIMIT) {
    out.dailyLimit = n
  }
  return out
}

/**
 * Model calls that count as a GENERATION against the daily limit: the ones a
 * person asked for, each of which rewrites a screen. The calls that serve them
 * — the planner, a repair, reading a screenshot, choosing a photo — ride along,
 * or one new screen would cost four generations and nobody could predict their
 * own day. The purposes are the closed list of server/admin/activity.js.
 */
export const COUNTED_PURPOSES = new Set(['generate', 'edit', 'polish', 'audit-fix', 'fit', 'translate', 'responsive'])

/**
 * Every call made on the shared free model counts against a second, hidden
 * ceiling: the daily limit times this. The purpose header is the browser's word,
 * and a browser that labels every call `plan` would otherwise never spend a
 * generation. Generous on purpose — a screen with Muse, the planner and two
 * repairs is under ten calls — so an honest account never meets it.
 */
export const CALLS_PER_GENERATION = 12

/** Today's date on the SERVER's clock, as the quota's key: it resets at local midnight. */
function dayOf(date) {
  const p = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}

/**
 * What each free account spent today, on disk.
 *
 * On disk and not in memory because a restart — an update, a crash, the
 * container being moved — would otherwise hand every account a fresh day. One
 * small file rewritten atomically, like every other store here; yesterday's
 * entries are dropped the first time today is read, so it never grows past one
 * line per account that worked today.
 */
export class FreeQuota {
  /** @param {string} dataDir @param {{ now?: () => Date }} [opts] */
  constructor(dataDir, { now = () => new Date() } = {}) {
    this.file = path.join(dataDir, 'free-quota.json')
    this.now = now
  }

  _read() {
    const today = dayOf(this.now())
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'))
      if (raw && raw.day === today && raw.users && typeof raw.users === 'object') return raw
    } catch {
      // Missing or unreadable: a fresh day. Losing a count errs toward the
      // account, which is the safe direction for a counter that only throttles.
    }
    return { day: today, users: {} }
  }

  _write(state) {
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true })
      const tmp = `${this.file}.${crypto.randomBytes(6).toString('hex')}.tmp`
      fs.writeFileSync(tmp, JSON.stringify(state), { mode: 0o600 })
      fs.renameSync(tmp, this.file)
    } catch (err) {
      // Degrade, never fail (Q1): the call goes through, the count lives on in
      // memory for this one request, and the log says why it did not persist.
      console.error(`mocky: could not save the free-plan quota to ${this.file} — ${err.message}`)
    }
  }

  /** What `userId` spent today: `{ generations, calls }`. */
  usage(userId) {
    const u = this._read().users[userId]
    return { generations: Number(u?.g) || 0, calls: Number(u?.c) || 0 }
  }

  /**
   * Spend one call — and one generation when `generation` is set — if the day
   * allows it. Checked and recorded in one step, so two tabs racing cannot both
   * take the last one. `limit` 0 means unlimited: nothing is refused, and
   * nothing is written either.
   *
   * Once the generations are spent, EVERY call is refused, not only the counted
   * ones: otherwise the next new screen would still run its direction and its
   * planner on the shared key, and only then fail — spending a stranger's share
   * of the day to produce an error.
   *
   * @returns {{ ok: boolean, used: number, limit: number }}
   */
  take(userId, limit, { generation = false } = {}) {
    if (!limit) return { ok: true, used: 0, limit: 0 }
    const state = this._read()
    const cur = state.users[userId] || { g: 0, c: 0 }
    const g = Number(cur.g) || 0
    const c = Number(cur.c) || 0
    if (g >= limit || c >= limit * CALLS_PER_GENERATION) return { ok: false, used: g, limit }
    state.users[userId] = { g: g + (generation ? 1 : 0), c: c + 1 }
    this._write(state)
    return { ok: true, used: state.users[userId].g, limit }
  }
}

/**
 * The refusal a free account meets when its day is spent, in the language its
 * browser asked for. The `code` is what the client keys on; the words are for
 * whoever reads the error as it is.
 */
export function quotaRefusal(req, limit) {
  const en = /^en\b/i.test(String(req?.headers?.['accept-language'] || ''))
  return {
    code: 'free-quota',
    limit,
    error: en
      ? `Daily limit reached: the free plan allows ${limit} generations a day. It resets at midnight.`
      : `Limite du jour atteinte : le forfait gratuit permet ${limit} générations par jour. Le compteur repart à minuit.`,
  }
}

/**
 * The refusal for Motion Ultra's film on the free plan: the DRAWN film, which
 * the user kept for the paid plans on 2026-12-16 ("désactive le Motion Ultra
 * pour les comptes gratuits, laisse seulement le Motion classique"). The same
 * code as a paid generator's, because the client already knows what to say for
 * it; the words name the film that IS there.
 */
export function ultraFilmRefusal(req) {
  const en = /^en\b/i.test(String(req?.headers?.['accept-language'] || ''))
  return {
    code: 'free-plan',
    error: en
      ? 'Not on the free plan: its film is Motion, made of the page’s photographs. An administrator can move your account to a paid plan (Standard or Plus) for a Motion Ultra film.'
      : 'Pas avec le forfait gratuit : son film est Motion, fait des photos de la page. Un administrateur peut passer votre compte à un forfait payant (Standard ou Plus) pour un film Motion Ultra.',
  }
}

/** The refusal for a paid generator (images, video) on the free plan. */
export function paidRefusal(req) {
  const en = /^en\b/i.test(String(req?.headers?.['accept-language'] || ''))
  return {
    code: 'free-plan',
    error: en
      ? 'Not on the free plan: pictures come from the free photo libraries. An administrator can move your account to a paid plan (Standard or Plus).'
      : 'Pas avec le forfait gratuit : les images viennent des banques de photos libres. Un administrateur peut passer votre compte à un forfait payant (Standard ou Plus).',
  }
}

/*
 * ── Spending limits ────────────────────────────────────────────────────────
 *
 * How much one account may cost the instance in a day, a week and a month, in
 * the ledger's own unit (dollars, server/admin/spend.js). Asked for on
 * 2026-12-18: "que l'admin puisse choisir des limites de dépense maximum par
 * utilisateur au mois, à la semaine et au jour".
 *
 * Set per PLAN — that is what a plan is for, and three plans are three rows an
 * administrator fills once — with an override per ACCOUNT for the person who
 * needs more, or less, than their plan. 0 is "no limit", as for the daily
 * limit above: an instance that set nothing behaves as it always did.
 *
 * Three periods and not one, because they catch different things: the day
 * stops a loop left running overnight, the month is the invoice, and the week
 * is what keeps a month's allowance from being spent on its first Tuesday.
 */

export const SPEND_PERIODS = ['day', 'week', 'month']

/** Upper bound on a limit an admin can type, in dollars; a typo of 5000000 is not a setting. */
export const MAX_SPEND_LIMIT = 100_000

/** A limit as stored: dollars with at most two decimals, or null when it is not one. */
function cleanAmount(v) {
  if (v === '' || v === null || v === undefined) return null
  const n = Number(v)
  if (!Number.isFinite(n) || n < 0 || n > MAX_SPEND_LIMIT) return null
  return Math.round(n * 100) / 100
}

const NO_LIMITS = Object.freeze({ day: 0, week: 0, month: 0 })

/** One plan's three limits, from whatever was stored: anything unreadable is "no limit". */
function planLimits(raw) {
  const r = raw && typeof raw === 'object' ? raw : {}
  return Object.fromEntries(SPEND_PERIODS.map((k) => [k, cleanAmount(r[k]) ?? 0]))
}

/** The spending limits stored in config.json, per plan, normalised. */
export function spendLimitSettings(config) {
  const raw = config && typeof config.spendLimits === 'object' && config.spendLimits ? config.spendLimits : {}
  return Object.fromEntries(PLANS.map((plan) => [plan, planLimits(raw[plan])]))
}

/**
 * Apply an admin's patch: `{ plus: { day: 5 } }` changes that one figure. A
 * value that is not an amount leaves the stored one alone, for the reason
 * `mergeFreePlanSettings` gives; an unknown plan is ignored.
 */
export function mergeSpendLimits(current, patch) {
  const out = spendLimitSettings({ spendLimits: current })
  const p = patch && typeof patch === 'object' ? patch : {}
  for (const plan of PLANS) {
    const row = p[plan]
    if (!row || typeof row !== 'object') continue
    for (const k of SPEND_PERIODS) {
      const n = cleanAmount(row[k])
      if (row[k] !== undefined && n !== null) out[plan][k] = n
    }
  }
  return out
}

/**
 * One account's own limits, as stored on it: only the periods it overrides,
 * or null when it overrides none. `null` for a period means "follow the plan"
 * and removes the override; 0 is a real value — no limit for this account.
 */
export function cleanUserSpendLimits(raw) {
  if (!raw || typeof raw !== 'object') return null
  const out = {}
  for (const k of SPEND_PERIODS) {
    const n = cleanAmount(raw[k])
    if (n !== null) out[k] = n
  }
  return Object.keys(out).length ? out : null
}

/**
 * The limits `user` lives under: its own where it has one, its plan's
 * elsewhere. `{ day, week, month }`, 0 for none.
 */
export function spendLimitsFor(user, config) {
  const plan = spendLimitSettings(config)[planOf(user)] || NO_LIMITS
  const own = cleanUserSpendLimits(user?.spendLimits) || {}
  return Object.fromEntries(SPEND_PERIODS.map((k) => [k, own[k] ?? plan[k]]))
}

/**
 * The first period whose limit is reached, or null. Day before week before
 * month: the refusal names the one that lifts soonest, which is the one a
 * person can do something about.
 * @param {{day:number, week:number, month:number}} limits
 * @param {{day:number, week:number, month:number}} spent
 */
export function spendVerdict(limits, spent) {
  for (const period of SPEND_PERIODS) {
    const limit = limits?.[period] || 0
    if (limit > 0 && (spent?.[period] || 0) >= limit) return { period, limit, spent: spent[period] || 0 }
  }
  return null
}

const money = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2))

/**
 * The refusal an account meets once a spending limit is reached, in the
 * language its browser asked for. Like `quotaRefusal`: the `code` is what the
 * client keys on, the words are for whoever reads the error as it is.
 */
export function spendRefusal(req, verdict) {
  const en = /^en\b/i.test(String(req?.headers?.['accept-language'] || ''))
  const when = {
    day: en ? ['a day', 'It starts over at midnight.'] : ['par jour', 'Le compteur repart à minuit.'],
    week: en ? ['a week', 'It starts over on Monday.'] : ['par semaine', 'Le compteur repart lundi.'],
    month: en ? ['a month', 'It starts over on the 1st.'] : ['par mois', 'Le compteur repart le 1er du mois.'],
  }[verdict.period]
  return {
    code: 'spend-limit',
    period: verdict.period,
    limit: verdict.limit,
    error: en
      ? `Spending limit reached: your account may spend $${money(verdict.limit)} ${when[0]}. ${when[1]} An administrator can raise it.`
      : `Limite de dépense atteinte : votre compte peut dépenser ${money(verdict.limit)} $ ${when[0]}. ${when[1]} Un administrateur peut la relever.`,
  }
}
