/**
 * Who may use Libre mode (docs/adr/002-liberte-creative.md, invariants L1–L5).
 *
 * Libre lets the model write its own `<style>`, keyframes, SVG and canvas
 * instead of naming a preset. None of that crosses the wall — the preview stays
 * an `allow-scripts` frame with no same-origin and `connect-src 'none'`, for a
 * Libre screen exactly as for any other — so this list does not guard a secret.
 * It guards a TRADE the user chose to make on their own account first: pages
 * less consistent with each other and thumbnails less faithful, for pages that
 * look less generated. Starting closed is what keeps that trade from reaching
 * accounts nobody asked.
 *
 * So the scope is a NEW one and reads its mode the closed way (`scopeAllows`):
 * only `'all'` opens it, anything else means the list decides, and an
 * administrator is on it only if they added themselves.
 *
 * The answer is presentation, like `plan` in `publicUser`: the composer offers
 * the setting and the browser builds the prompt. A client that forges it only
 * changes the prompt of its own account's screens, which run under I2 like
 * every other screen — there is no server-side gate because there is nothing
 * server-side to open.
 */
import { scopeAllows } from './access.js'

const MODES = ['all', 'allowlist']

/** The stored scope, read so that a missing or malformed one is an empty list. */
export function libreAccess(cfg) {
  const access = cfg?.libre?.access
  const mode = access?.mode === 'all' ? 'all' : 'allowlist'
  const userIds = Array.isArray(access?.userIds)
    ? [...new Set(access.userIds.filter((id) => typeof id === 'string' && id.trim()).map((id) => id.trim()))]
    : []
  return { mode, userIds }
}

/**
 * What an administrator sent, cleaned. `null` when it is not a scope at all, so
 * the caller leaves the stored one alone rather than writing an empty list over
 * it — a malformed PUT must not close Libre for everyone in silence.
 */
export function cleanLibreAccess(value) {
  if (!value || typeof value !== 'object' || !MODES.includes(value.mode)) return null
  return libreAccess({ libre: { access: value } })
}

/**
 * Whether `user` has access: every signed-in account, since 2026-11-29.
 *
 * The user's decision, in their words: every feature a model drives must let it
 * create what it wants, if it wants. Libre is exactly that for a page — the kits
 * become shortcuts, not the only way (`LIBRE_SECTION`) — so the closed list and
 * the project's switch went, as Creations' and Motion Ultra's did the same day.
 * The stored scope is still read and cleaned (`libreAccess`, `cleanLibreAccess`):
 * an older Admin page or a migration may send one, and it must not be refused.
 * `cfg` stays in the signature for the callers that pass it.
 */
// eslint-disable-next-line no-unused-vars
export function libreAllowed(cfg, user) {
  return Boolean(user)
}

/** The closed reading, kept for what still asks it: a stored scope's own answer. */
export function libreScopeAllows(cfg, user) {
  return scopeAllows(libreAccess(cfg), user)
}
