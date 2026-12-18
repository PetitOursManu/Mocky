/**
 * Filing projects in folders with the decision model (server/decision/folders.js).
 *
 * Two doors, as the server has them:
 *  - a NEW project is filed on its own once its first screen exists — only
 *    where the account has a decision model, the composer's Auto rule: nobody
 *    asked, so nothing is spent on a text model or a person's own key;
 *  - "File automatically" on the projects page files the ones still at the top,
 *    on every account (the text model stands in for a missing decision model).
 *
 * What travels is the project's name, the request its first screen was made
 * from and its screens' types — never code — and each folder's name, where it
 * sits and, for a default one, which it is.
 */
import { proxyHeaders } from './proxy'
import { getLang } from '../i18n'
import type { Settings } from './settings'
import type { FolderTree } from './folderTree'
import type { Project } from './project'

export interface FilingFolder {
  id: string
  name: string
  /** The parent folder's name, when it is not at the top. */
  inside?: string
  preset?: string
}

export interface FilingProject {
  id: string
  name: string
  request: string
  types: string[]
}

export interface Filed {
  project: string
  folder: string
  p: number | null
}

/** Every folder of the tree, with its parent's name: "Clients inside Travail" is a different place from "Clients". */
export function foldersForFiling(tree: FolderTree): FilingFolder[] {
  return tree.all.map((f) => {
    const parent = tree.parentOf(f.id)
    const inside = parent ? tree.get(parent)?.name : undefined
    return { id: f.id, name: f.name, ...(inside ? { inside } : {}), ...(f.preset ? { preset: f.preset } : {}) }
  })
}

/** What a project says about itself: its name, its first request, the types of its screens. Pure. */
export function projectForFiling(p: Pick<Project, 'id' | 'name' | 'screens'>): FilingProject {
  const first = p.screens.find((s) => s.prompt?.trim())
  const types = [...new Set(p.screens.map((s) => s.theme).filter((t): t is string => !!t))]
  return { id: p.id, name: p.name, request: (first?.prompt ?? '').slice(0, 1200), types }
}

/** Whether this account files new projects on its own (it has a decision model). False on any doubt. */
export async function autoFilingAvailable(signal?: AbortSignal): Promise<boolean> {
  try {
    const res = await fetch('/api/muse/project-folders', { signal })
    if (!res.ok) return false
    return (await res.json().catch(() => null))?.available === true
  } catch {
    return false
  }
}

/** Ask. Throws on a refusal or a network failure; the caller leaves every project where it is. */
export async function fileProjects(
  req: { projects: FilingProject[]; folders: FilingFolder[]; auto: boolean },
  settings: Settings,
  signal?: AbortSignal,
): Promise<Filed[]> {
  const res = await fetch('/api/muse/project-folders', {
    method: 'POST',
    headers: proxyHeaders(settings),
    body: JSON.stringify({ ...req, lang: getLang(), model: settings.model }),
    signal,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(typeof body?.error === 'string' ? body.error : `HTTP ${res.status}`)
  }
  const body = await res.json().catch(() => null)
  const known = new Set(req.folders.map((f) => f.id))
  const asked = new Set(req.projects.map((p) => p.id))
  // Only what was asked about, into a folder that was offered.
  return (Array.isArray(body?.filed) ? body.filed : []).filter(
    (f: Filed) => f && asked.has(f.project) && known.has(f.folder),
  ) as Filed[]
}
