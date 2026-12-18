import { describe, it, expect } from 'vitest'
import { EMPTY_PROJECT_GRACE_MS, emptyProjectsToDelete, isEmptyProject, type Project, type Screen } from './project'

const now = 1_800_000_000_000
const project = (over: Partial<Project> = {}): Project => ({ id: 'p', name: 'x', createdAt: now, updatedAt: now, screens: [], ...over })
const screen = { id: 's', code: 'export default function A(){return null}' } as Screen

/**
 * "Je ne veux plus voir de projet vide apparaître." A project record exists
 * from the click on "New project", before anything is generated — so the rule
 * for what counts as empty, and for WHEN one may be deleted, is what stands
 * between that sentence and deleting somebody's work in progress.
 */
describe('an empty project', () => {
  it('is one with no screen and nothing typed that lives on it alone', () => {
    expect(isEmptyProject(project())).toBe(true)
    expect(isEmptyProject(project({ screens: [screen] }))).toBe(false)
    // A campaign brief, a text to illustrate, a magazine's plan: work, before any screen.
    expect(isEmptyProject(project({ campaign: { brief: 'Fête du pain' } as Project['campaign'] }))).toBe(false)
    expect(isEmptyProject(project({ illustration: { text: 'Un long texte' } }))).toBe(false)
    expect(isEmptyProject(project({ publications: [{}] as Project['publications'] }))).toBe(false)
  })

  it('stays empty with a direction copied from the library, or a new name', () => {
    expect(isEmptyProject(project({ design: '# Direction', name: 'Renamed' }))).toBe(true)
  })
})

describe('which empty projects are deleted', () => {
  const ask = (projects: Project[], over: Partial<Parameters<typeof emptyProjectsToDelete>[1]> = {}) =>
    emptyProjectsToDelete(projects, { openId: null, openedHere: new Set(), now, ...over })

  it('the one this tab opened and left, at once', () => {
    expect(ask([project({ id: 'mine' })], { openedHere: new Set(['mine']) })).toEqual(['mine'])
  })

  it('never the one that is open — its first screen is being written', () => {
    expect(ask([project({ id: 'mine' })], { openId: 'mine', openedHere: new Set(['mine']) })).toEqual([])
  })

  // Another tab, another device, or an assistant through the MCP runner whose
  // project reaches the server before its screen does.
  it('one from elsewhere only once nobody has touched it for the grace period', () => {
    const fresh = project({ id: 'fresh', updatedAt: now - 60_000 })
    const stale = project({ id: 'stale', updatedAt: now - EMPTY_PROJECT_GRACE_MS - 1 })
    expect(ask([fresh, stale])).toEqual(['stale'])
  })

  it('never a project that holds something, however old, nor one already deleted', () => {
    const old = now - EMPTY_PROJECT_GRACE_MS * 10
    expect(ask([project({ id: 'full', updatedAt: old, screens: [screen] }), project({ id: 'gone', updatedAt: old, deletedAt: old })])).toEqual([])
  })
})
