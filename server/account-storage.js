// How much room one account's projects may take on the server.
//
// Since 2026-11-29 the server is where projects LIVE: the browser no longer
// keeps a copy (src/lib/project.ts), so the five megabytes a browser grants an
// origin stopped being the ceiling — and an account that used to be stopped by
// its own browser now grows until the volume is full. That is the
// administrator's call, so the ceiling is theirs: Admin → Accounts → "Espace
// des projets", one figure per account, 0 for none.
//
// What is counted is the account's data file as it would be written — the
// projects, the folders, DESIGN.md — the blob the account's own tabs push.
// Pictures and films are not: they are content-addressed and shared (M8), and
// the instance-wide disk budget (storage-quota.js) already answers for them.
//
// One rule decides a write: it is refused only when it would leave the account
// over its allowance AND larger than it was. A write that shrinks — a deleted
// project, a screen removed — always passes, or an account over its allowance
// (the administrator lowered it) could never get back under.

export const DEFAULT_ACCOUNT_MB = 200
/**
 * The largest figure an administrator can type. Not arbitrary: an account's
 * projects travel as ONE JSON string, pushed whole on every save, and V8 cannot
 * hold a string much past half a gigabyte. "No limit" (0) is this figure too,
 * as far as the request body is concerned.
 */
export const MAX_ACCOUNT_MB = 400
const MB = 1024 * 1024

/** The setting as saved, with the default filled in. */
export function accountStorage(cfg) {
  const mb = cfg?.storage?.perAccountMb
  return { perAccountMb: Number.isInteger(mb) && mb >= 0 && mb <= MAX_ACCOUNT_MB ? mb : DEFAULT_ACCOUNT_MB }
}

/** What an administrator sent, or null when it is not a figure we accept. */
export function cleanAccountStorage(value) {
  const mb = typeof value?.perAccountMb === 'string' ? Number(value.perAccountMb) : value?.perAccountMb
  if (!Number.isInteger(mb) || mb < 0 || mb > MAX_ACCOUNT_MB) return null
  return { perAccountMb: mb }
}

/** The allowance in bytes, or null for "no limit". */
export function allowanceBytes(cfg) {
  const { perAccountMb } = accountStorage(cfg)
  return perAccountMb === 0 ? null : perAccountMb * MB
}

/** The weight of an account's data as the server stores it. */
export function dataBytes(data) {
  return Buffer.byteLength(JSON.stringify(data ?? {}), 'utf8')
}

/**
 * May this write land? `before` and `after` are the data file's contents.
 * Answers the figures either way, so the browser can say how full it is.
 */
export function checkAccountWrite({ before, after, limit }) {
  const was = dataBytes(before)
  const used = dataBytes(after)
  const ok = limit == null || used <= limit || used <= was
  return { ok, used, limit }
}

/**
 * The JSON body limit for PUT /api/data. The general `/api` parser stops at
 * 25 MB, which an allowance above that would make a wall nobody set: an
 * account allowed 200 MB could not send its 30 MB of projects at all, and the
 * refusal would read as a network error. A margin above the allowance, so the
 * write that SHRINKS an account sitting over it still arrives.
 */
export function bodyLimitBytes(cfg) {
  const limit = allowanceBytes(cfg)
  return Math.max(25 * MB, (limit ?? MAX_ACCOUNT_MB * MB) + 32 * MB)
}

/** The sentence a refusal carries; the browser shows its own, keyed on the code. */
export function fullMessage({ used, limit }) {
  const mb = (n) => (n / MB).toFixed(1)
  return `This account's projects would take ${mb(used)} MB, over the ${mb(limit)} MB it is allowed. Delete projects or ask an administrator for more room.`
}
