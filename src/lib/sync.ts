import { api } from './api'
import { mergeFolders, mergeProjects, parseProjects } from './merge'
import { FOLDERS_KEY, parseFolders } from './folderTree'
import { isMaintenanceError, onMaintenance } from './maintenance'
import { forgetAccountData, hasAccountData, localOwner, setLocalOwner } from './localOwner'

const PROJECTS_KEY = 'mocky.projects.v1'
const DESIGN_KEY = 'mocky.design.v1'

let enabled = false
let timer: number | null = null
/**
 * The account sync was switched on FOR. Every push and every read-back checks
 * that the browser's copy still belongs to it (lib/localOwner.ts): the session
 * cookie is shared by every tab, so a tab left open while somebody else signs
 * in elsewhere would otherwise push its account's projects into theirs.
 */
let account: string | null = null

/**
 * This tab, as the server knows it: its writes carry it, and the events stream
 * it opens carries it, so the server does not tell a tab about its own write.
 * Random per load — it names a tab, not a person.
 */
export const TAB_ID = (() => {
  try {
    return crypto.randomUUID()
  } catch {
    return `tab-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`
  }
})()

/**
 * Turn server-sync on/off (on when signed in). On also opens the stream that
 * says when another writer changed the account (see `startDataEvents`).
 */
export function enableSync(on: boolean, accountId: string | null = null) {
  enabled = on
  account = on ? accountId : null
  if (on) startDataEvents()
  else stopDataEvents()
}

// ---- observable status -------------------------------------------------
// Previously this module reported failures by throwing into a bare setTimeout,
// which meant a sync that had given up after 30 seconds of retries was visible
// to nobody: not the user, not the console. The UI needs a channel it can
// subscribe to, so a failed sync becomes something you can see and retry.

/**
 * `paused`: the server refused the write for maintenance. Not a failure — the
 * local copy is intact and is pushed the moment maintenance ends — so it must
 * not arm the unload warning or read as an error in red.
 */
export type SyncState = 'idle' | 'syncing' | 'failed' | 'paused'

let state: SyncState = 'idle'
const listeners = new Set<(s: SyncState) => void>()

/** Current sync state. */
export function getSyncState(): SyncState {
  return state
}

/** Subscribe to sync-state changes. Returns an unsubscribe function. */
export function onSyncState(cb: (s: SyncState) => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

function setState(next: SyncState) {
  if (state === next) return
  state = next
  for (const cb of listeners) cb(next)
}

/** True while changes made in this tab have not reached the server yet. */
export function hasUnsyncedChanges(): boolean {
  return enabled && (state === 'syncing' || state === 'failed' || state === 'paused' || dirty)
}

/** A translatable reason, resolved by whoever displays it. */
export interface StorageError {
  key: string
  detail?: string
}

let storageError: StorageError | null = null

/**
 * The last write failure, if any: the browser's storage refusing the folders or
 * DESIGN.md, or the SERVER refusing the projects because the account is over
 * the room an administrator gave it (`sync.accountFull`).
 */
export function getStorageError(): StorageError | null {
  return storageError
}

/**
 * Called when persisting to localStorage throws — the quota is finite (~5 MB)
 * and Mocky stores full component source per screen. This has to be visible:
 * silently failing to save is the worst possible outcome for a design tool.
 */
export function reportStorageFailure(err: unknown) {
  // Translated at the point it is shown, not here: this module has no React
  // context, and a message frozen in one language would stay in that language
  // after the user switched. The indicator resolves the key.
  storageError =
    err instanceof Error && /quota/i.test(err.name + err.message)
      ? { key: 'sync.quotaFull' }
      : { key: 'sync.storageFailed', detail: err instanceof Error ? err.message : String(err) }
  setState('failed')
}

// ---- pushing -----------------------------------------------------------

/**
 * The projects as the running store holds them — the only copy in this browser.
 *
 * Since 2026-11-29 the projects live on the SERVER (the user's decision): the
 * browser keeps them in memory and pushes them, and writes none of them to
 * localStorage. The five megabytes a browser gives an origin had become the
 * size of an account, and past them a new project was refused locally, never
 * sent, and gone at the next reload. The room an account has is now the
 * administrator's figure (server/account-storage.js).
 *
 * Null until the store or the reconcile below sets it: a push with no projects
 * leaves the server's alone (server/merge.js), which is what a tab that has not
 * read them yet must do.
 */
let workingProjects: string | null = null

export function setProjectsForSync(json: string | null) {
  workingProjects = json
}

/** How full the account is, as the server last said (bytes; limit null = none). */
export interface AccountStorage {
  used: number
  limit: number | null
}

let accountStorage: AccountStorage | null = null

export function getAccountStorage(): AccountStorage | null {
  return accountStorage
}

function noteStorage(v: unknown) {
  const o = v as { used?: unknown; limit?: unknown } | null
  if (o && typeof o.used === 'number') accountStorage = { used: o.used, limit: typeof o.limit === 'number' ? o.limit : null }
}

/** The server refused the projects: the account is over its room. */
function isAccountFull(err: unknown): err is Error & { status: number; code: string } {
  return (err as { code?: string } | null)?.code === 'account-storage-full'
}

const MB = 1024 * 1024

function reportAccountFull(err: unknown) {
  const e = err as { used?: number; limit?: number }
  if (typeof e.used === 'number') accountStorage = { used: e.used, limit: typeof e.limit === 'number' ? e.limit : null }
  const used = accountStorage ? (accountStorage.used / MB).toFixed(1) : '?'
  const limit = accountStorage?.limit != null ? (accountStorage.limit / MB).toFixed(0) : '?'
  storageError = { key: 'sync.accountFull', detail: `${used} / ${limit}` }
  setState('failed')
}

let pending: Promise<void> | null = null
/**
 * Set by every scheduleSync() that lands while a push is already in flight.
 * Without it those writes were simply dropped: pushNow() returned the in-flight
 * promise, and that promise had already read localStorage — so anything typed
 * during a 15-second retry sequence never reached the server, and the next
 * reconcile would then hand the stale server copy back.
 */
let dirty = false

/** Debounced push of the local projects + design to the server. */
export function scheduleSync() {
  if (!enabled) return
  dirty = true
  // Paused for maintenance: every push would be refused. The change is in
  // localStorage and `dirty` remembers it; the resume below sends it.
  if (state === 'paused') return
  if (timer) clearTimeout(timer)
  timer = window.setTimeout(() => {
    void pushNow().catch(() => {
      /* reported through the status channel */
    })
  }, 800)
}

export async function pushNow(): Promise<void> {
  if (!enabled) return
  if (pending) return pending // already in flight — coalesce, `dirty` re-runs it
  setState('syncing')
  pending = doPushWithRetry()
  try {
    await pending
    setState('idle')
  } catch (err) {
    setState(isMaintenanceError(err) ? 'paused' : 'failed')
    throw err
  } finally {
    pending = null
  }
  // A write that arrived mid-flight was not included in what we just pushed.
  if (dirty && state !== 'paused') {
    await pushNow()
  }
}

/**
 * The copy in this browser is no longer the one sync was switched on for:
 * another account signed in, here or in another tab. Stop rather than write
 * one account's projects into another's.
 */
function ownerMoved(): boolean {
  if (!account || localOwner() === account) return false
  stopForAnotherAccount()
  return true
}

function stopForAnotherAccount() {
  dirty = false
  if (timer) clearTimeout(timer)
  timer = null
  enableSync(false)
}

async function doPushWithRetry(): Promise<void> {
  const maxAttempts = 5
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (ownerMoved()) return
    // Read INSIDE the loop: a retry sequence can span ~15 seconds, and the user
    // keeps working during it. Reading once up front pushed a snapshot that was
    // already stale by the time it landed.
    dirty = false
    const projects = workingProjects
    const design = localStorage.getItem(DESIGN_KEY)
    const folders = localStorage.getItem(FOLDERS_KEY)
    try {
      const answer = await api.putData(projects, design, TAB_ID, folders, account)
      noteStorage(answer?.storage)
      if (storageError?.key === 'sync.accountFull') storageError = null
      // The server kept something this copy did not have — a project another
      // device or the MCP runner wrote. Read it back so it appears here.
      if (answer?.merged) void pullNow()
      return
    } catch (err) {
      // Over the account's room: the server will say the same thing until
      // something is deleted (a write that shrinks always passes), so no
      // retries — the next edit tries again.
      if (isAccountFull(err)) {
        dirty = true
        reportAccountFull(err)
        throw err
      }
      // Retrying a refusal the server will repeat until an admin lifts it only
      // spends fifteen seconds reaching the same answer. Kept dirty, pushed on
      // resume (below).
      if (isMaintenanceError(err)) {
        dirty = true
        throw err
      }
      // The session is somebody else's now (server/index.js, PUT /api/data).
      if ((err as { status?: number })?.status === 409) {
        stopForAnotherAccount()
        return
      }
      if (attempt === maxAttempts - 1) {
        // Mark dirty again so the next scheduleSync/pushNow retries from scratch
        // rather than assuming this payload made it.
        dirty = true
        throw new Error('Sync failed after retries')
      }
      // Backoff: 1s, 2s, 4s, 8s…
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt))
    }
  }
}

/**
 * Warn before closing the tab while a change has not reached the server.
 *
 * It used to be armed for a FAILED sync only, because the browser kept a copy
 * and an in-flight push lost nothing. The browser keeps none now: a change
 * still in the debounce, or in a push not yet answered, exists nowhere else.
 * Returns a teardown function.
 */
export function installUnloadGuard(): () => void {
  const onBeforeUnload = (e: BeforeUnloadEvent) => {
    if (!hasUnsyncedChanges()) return
    e.preventDefault()
    e.returnValue = ''
  }
  window.addEventListener('beforeunload', onBeforeUnload)
  return () => window.removeEventListener('beforeunload', onBeforeUnload)
}

// ---- reconciling -------------------------------------------------------

/**
 * On sign-in (or startup while signed in), bring the local and server copies
 * into agreement.
 *
 * This used to be "if the server has anything, the server wins", which loses
 * work whenever the local copy is the fresher one — the common case being a tab
 * closed before the 800 ms debounce fired. It now merges by `updatedAt`
 * (see ./merge), so the newer side wins per project and neither side can drop a
 * project the other alone knows about.
 *
 * The projects are handed to the running store (SERVER_PROJECTS_EVENT), not
 * written to localStorage: since 2026-11-29 they live on the server alone. A
 * copy an older Mocky left in this browser is the "local" side once more — it
 * is merged, sent, and removed once the server holds it.
 *
 * Returns true when localStorage changed (DESIGN.md or the folders; the caller
 * reloads so the running stores pick them up).
 */
export async function reconcileOnLogin(accountId: string): Promise<boolean | 'switched'> {
  const server = await api.getData()
  // A copy that is not this account's is never merged into it (lib/localOwner.ts).
  // Another account's is forgotten whole. One nobody claimed — written before
  // the owner existed — keeps only the projects the server already holds FOR
  // THIS account: those are certainly its own, possibly with a newer edit, and
  // every other one may be whoever used this browser before.
  const owner = localOwner()
  const switched = owner !== accountId
  let hadData = false
  let leftover: ReturnType<typeof parseProjects> = []
  if (switched) {
    hadData = hasAccountData()
    const known = new Set(parseProjects(server.projects).map((p) => p.id))
    const kept = owner === null ? parseProjects(localStorage.getItem(PROJECTS_KEY)).filter((p) => known.has(p.id)) : []
    forgetAccountData({ keepSettings: owner === null })
    if (kept.length) leftover = kept
    setLocalOwner(accountId)
  }
  noteStorage(server.storage)
  // What an older Mocky left here — or, past a switch, what of it survived.
  const localRaw = switched ? (leftover.length ? JSON.stringify(leftover) : null) : localStorage.getItem(PROJECTS_KEY)
  const localDesign = localStorage.getItem(DESIGN_KEY)

  const merged = mergeProjects(parseProjects(localRaw), parseProjects(server.projects))
  const mergedRaw = JSON.stringify(merged)
  workingProjects = mergedRaw

  // DESIGN.md has no per-record timestamp, so it rides on the blob-level one the
  // server stamps at write time (server/index.js, PUT /api/data). Adopt the
  // server's only when it is genuinely newer than our newest local project;
  // otherwise the local one stands.
  const localNewest = merged.reduce((max, p) => Math.max(max, p.updatedAt || 0), 0)
  const serverIsNewer = typeof server.updatedAt === 'number' && server.updatedAt > localNewest
  // A forgotten copy has no DESIGN.md of its own to defend: the account's stands.
  const nextDesign = switched ? (server.design ?? null) : serverIsNewer && server.design != null ? server.design : localDesign

  const designChanged = (nextDesign ?? '') !== (localDesign ?? '')

  const localFolders = localStorage.getItem(FOLDERS_KEY)
  const foldersRaw = JSON.stringify(mergeFolders(parseFolders(localFolders), parseFolders(server.folders)))
  let foldersChanged = foldersRaw !== (localFolders ?? '[]')
  const hand = (event: string, detail: unknown) => {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent(event, { detail }))
    }
  }
  // The store merges what it is handed the way it merges a pull: per project,
  // newest wins, and nothing it alone holds is dropped.
  hand(SERVER_PROJECTS_EVENT, merged)
  /*
   * A browser whose storage is FULL cannot take the folders' merge — and the
   * write used to throw out of here, which the caller reads as "not signed in".
   * So a refused write hands the merge to the running store directly and says
   * nothing changed in storage: a reload to "pick it up" would find the same
   * full storage.
   */
  if (foldersChanged) {
    try {
      localStorage.setItem(FOLDERS_KEY, foldersRaw)
    } catch (err) {
      reportStorageFailure(err)
      hand(SERVER_FOLDERS_EVENT, parseFolders(foldersRaw))
      foldersChanged = false
    }
  }
  if (designChanged && nextDesign != null) {
    try {
      localStorage.setItem(DESIGN_KEY, nextDesign)
    } catch (err) {
      reportStorageFailure(err)
    }
  }

  // Push whenever the merge produced something the server does not have yet —
  // typically because the local side contributed the newer copy.
  const serverIsStale =
    mergedRaw !== (server.projects ?? '') || (nextDesign ?? '') !== (server.design ?? '') || foldersRaw !== (server.folders ?? '[]')
  // The old copy is removed only once the server holds what it contributed: a
  // refusal leaves it where the next load finds it again.
  let serverHolds = !serverIsStale
  if (serverIsStale) {
    try {
      noteStorage((await api.putData(mergedRaw, nextDesign ?? null, TAB_ID, foldersRaw))?.storage)
      serverHolds = true
    } catch (err) {
      // During maintenance the merge still stands in this tab — throwing here
      // would read as "not signed in" to the caller — and it goes up on resume.
      // Over the account's room: the same, said by the indicator instead.
      if (isAccountFull(err)) {
        dirty = true
        reportAccountFull(err)
      } else {
        if (!isMaintenanceError(err)) throw err
        dirty = true
        setState('paused')
      }
    }
  }
  if (serverHolds) {
    try {
      localStorage.removeItem(PROJECTS_KEY)
    } catch {
      /* nothing to free, or nothing allowed: the next load merges it again, harmlessly */
    }
  }

  // Whatever was forgotten is still in the running stores: only a reload clears them.
  if (switched && hadData) return 'switched'
  return designChanged || foldersChanged
}

// ---- reading back what another writer did --------------------------------

/**
 * Fired on `window` with the server's projects as `detail`. `useProjects`
 * merges them into its state the way it merges another tab's `storage` event —
 * per project, newest wins, nothing only one side knows is dropped — so a screen
 * being generated here survives a read-back that does not have it yet.
 */
export const SERVER_PROJECTS_EVENT = 'mocky:server-projects'
/** The same, with the server's folders as `detail`. */
export const SERVER_FOLDERS_EVENT = 'mocky:server-folders'

let pulling: Promise<void> | null = null
let pullAgain = false

/**
 * Read the account's projects from the server and hand them to the store.
 *
 * Not `reconcileOnLogin`: that one migrates an old local copy and may ask for a
 * reload, which is right once at sign-in and wrong in a tab somebody is working
 * in. A read-back here goes through React state, and the store's own save
 * pushes whatever this tab contributed.
 */
export async function pullNow(): Promise<void> {
  if (!enabled) return
  if (pulling) {
    // A second "changed" while the first read is in flight may describe a
    // write the first read missed.
    pullAgain = true
    return pulling
  }
  pulling = (async () => {
    try {
      const server = await api.getData()
      noteStorage(server.storage)
      // Read with the tab's session, which another sign-in may have replaced.
      if (ownerMoved() || (account && server.account && server.account !== account)) {
        stopForAnotherAccount()
        return
      }
      window.dispatchEvent(new CustomEvent(SERVER_PROJECTS_EVENT, { detail: parseProjects(server.projects) }))
      window.dispatchEvent(new CustomEvent(SERVER_FOLDERS_EVENT, { detail: parseFolders(server.folders) }))
    } catch {
      // The next event or the next push asks again; a failed read loses nothing.
    }
  })()
  try {
    await pulling
  } finally {
    pulling = null
  }
  if (pullAgain) {
    pullAgain = false
    await pullNow()
  }
}

let source: EventSource | null = null
let pullTimer: number | null = null

/** Several writes in a burst are one read. */
function schedulePull() {
  if (pullTimer) clearTimeout(pullTimer)
  pullTimer = window.setTimeout(() => {
    pullTimer = null
    void pullNow()
  }, 300)
}

/**
 * Listen for "your projects changed somewhere else" (server/data-events.js).
 *
 * The stream carries a name and nothing else; the data comes from
 * `GET /api/data` with this tab's own session. EventSource reconnects by itself
 * after a network cut or a server restart, and a reconnect reads once: whatever
 * was written while the stream was down was announced to nobody.
 */
function startDataEvents() {
  if (source || typeof EventSource === 'undefined') return
  let opened = false
  const es = new EventSource(`/api/data/events?tab=${encodeURIComponent(TAB_ID)}`)
  source = es
  es.addEventListener('data-changed', schedulePull)
  es.onopen = () => {
    if (opened) schedulePull()
    opened = true
  }
}

function stopDataEvents() {
  source?.close()
  source = null
  if (pullTimer) clearTimeout(pullTimer)
  pullTimer = null
}

// ---- resuming after maintenance -----------------------------------------
// Whatever was refused while the instance was read-only is still in this tab;
// send it as soon as the instance says it is open again.
onMaintenance((m) => {
  if (m.on || state !== 'paused') return
  setState('idle')
  if (enabled && dirty) {
    void pushNow().catch(() => {
      /* reported through the status channel */
    })
  }
})
