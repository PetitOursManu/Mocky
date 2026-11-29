import { describe, it, expect, beforeEach, vi } from 'vitest'

/**
 * The debounced save in project.ts, and the infinite reload loop it caused.
 *
 * Since 2026-11-29 the save goes to the PUSH (lib/sync.ts) and never to
 * localStorage (invariant I11); the loop below is history, and the guard that
 * ended it — `discardPendingSave` — still has to hold, because a pre-merge
 * snapshot handed to the push would be sent to the server instead.
 *
 * THE BUG, IN ORDER
 *
 *   1. `useProjects` mounts, reads localStorage, and queues a save of what it
 *      read. On a fresh origin — a Docker instance on another port, a new
 *      browser profile — what it read is `[]`.
 *   2. `reconcileOnLogin` fetches the server's copy (every project the account
 *      owns), merges, writes it to localStorage, and asks App.tsx to reload so
 *      the running stores pick it up.
 *   3. The reload fires `beforeunload`, where `flushProjectsNow` is registered
 *      with capture. It writes the queued `[]` back — over the merge.
 *   4. The next load reads `[]`, reconciles against the server again, finds the
 *      same difference again, and reloads again. Several times a second.
 *
 * The environment is plain Node (no jsdom in this project), so the browser
 * globals project.ts touches are stubbed before importing it.
 */

class MemoryStorage {
  private map = new Map<string, string>()
  getItem(k: string) {
    return this.map.has(k) ? (this.map.get(k) as string) : null
  }
  setItem(k: string, v: string) {
    this.map.set(k, String(v))
  }
  removeItem(k: string) {
    this.map.delete(k)
  }
  clear() {
    this.map.clear()
  }
}

const storage = new MemoryStorage()
const listeners = new Map<string, Array<() => void>>()

vi.stubGlobal('localStorage', storage)
vi.stubGlobal('window', {
  // Lambdas, not .bind: fake timers replace the global, and a bound reference
  // would keep calling the real one.
  setTimeout: (fn: () => void, ms?: number) => setTimeout(fn, ms),
  clearTimeout: (id: unknown) => clearTimeout(id as ReturnType<typeof setTimeout>),
  addEventListener: (type: string, fn: () => void) => {
    const list = listeners.get(type) ?? []
    list.push(fn)
    listeners.set(type, list)
  },
  removeEventListener: (type: string, fn: () => void) => {
    listeners.set(type, (listeners.get(type) ?? []).filter((f) => f !== fn))
  },
})

const handed: (string | null)[] = []
vi.mock('./sync', () => ({
  setProjectsForSync: (json: string | null) => handed.push(json),
  scheduleSync: () => {},
  reportStorageFailure: () => {},
  SERVER_PROJECTS_EVENT: 'mocky:server-projects',
  SERVER_FOLDERS_EVENT: 'mocky:server-folders',
}))

const { saveProjects, discardPendingSave } = await import('./project')

const PROJECTS_KEY = 'mocky.projects.v1'

/** Runs every beforeunload handler, as the browser does during a reload. */
function fireBeforeUnload() {
  for (const fn of listeners.get('beforeunload') ?? []) fn()
}

beforeEach(() => {
  storage.clear()
  discardPendingSave()
  handed.length = 0
})

describe('the queued save', () => {
  it('goes to the push, and nothing goes to the browser', async () => {
    vi.useFakeTimers()
    try {
      saveProjects([{ id: 'p2', name: 'Autre', createdAt: 0, updatedAt: 2_000, screens: [] }])
      await vi.advanceTimersByTimeAsync(400)
    } finally {
      vi.useRealTimers()
    }

    expect(JSON.parse(handed[0] as string)[0].id).toBe('p2')
    expect(storage.getItem(PROJECTS_KEY)).toBeNull()
  })

  it('is handed over by the unload flush when the debounce has not fired', () => {
    saveProjects([{ id: 'p3', name: 'Vite', createdAt: 0, updatedAt: 3_000, screens: [] }])
    fireBeforeUnload()
    expect(String(handed[0])).toContain('p3')
  })

  it('is handed to nobody once discarded — not even by the unload flush', () => {
    saveProjects([])
    discardPendingSave()
    fireBeforeUnload()
    expect(handed).toEqual([])
  })

  it('also cancels the debounce timer, not just the unload flush', async () => {
    vi.useFakeTimers()
    try {
      saveProjects([])
      discardPendingSave()
      await vi.advanceTimersByTimeAsync(1_000)
    } finally {
      vi.useRealTimers()
    }
    expect(handed).toEqual([])
  })
})
