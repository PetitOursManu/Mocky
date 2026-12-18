import { describe, it, expect } from 'vitest'
import { buildFolderTree, FOLDER_PRESETS, localizeFolders, missingDefaultFolders, parseFolders, presetFolderId, type Folder } from './folderTree'
import { mergeFolders } from './merge'
import { mergeFolders as serverMergeFolders } from '../../server/merge.js'
import { foldersForFiling, projectForFiling } from './projectFolders'
import { translate } from '../i18n'
import type { Project, Screen } from './project'

const fr = (p: string) => translate('fr', `projects.defaultFolder.${p}`)
const en = (p: string) => translate('en', `projects.defaultFolder.${p}`)

/**
 * "Créer quelques dossiers de base, genre réseaux sociaux, travail, perso… Il
 * faut leurs équivalents traduits à chaque fois." What makes that hold across
 * two devices, two languages and a deletion is in these few rules.
 */
describe('the default folders', () => {
  it('are created once, under fixed ids, in the language of whoever made them', () => {
    const made = missingDefaultFolders([], fr)
    expect(made.map((f) => f.id)).toEqual(FOLDER_PRESETS.map(presetFolderId))
    expect(made.map((f) => f.name)).toEqual(['Réseaux sociaux', 'Travail', 'Perso'])
    expect(made.every((f) => f.updatedAt === 0 && f.parentId === null)).toBe(true)
    expect(missingDefaultFolders(made, fr)).toEqual([])
  })

  it('are read in the reader’s language, whatever they were made in', () => {
    const made = missingDefaultFolders([], fr)
    expect(localizeFolders(made, en).map((f) => f.name)).toEqual(['Social media', 'Work', 'Personal'])
    // A folder of the person's own is never renamed.
    const own: Folder = { id: 'x', name: 'Mes clients', parentId: null, updatedAt: 5 }
    expect(localizeFolders([own], en)[0].name).toBe('Mes clients')
  })

  it('survive storage with what they are', () => {
    const made = missingDefaultFolders([], fr)
    expect(parseFolders(JSON.stringify(made))[0].preset).toBe('social')
    expect(parseFolders(JSON.stringify([{ id: 'y', name: 'n', preset: 'gold' }]))[0]).not.toHaveProperty('preset')
  })

  // Two devices seeding apart arrive at ONE folder each, and a deletion on
  // one is not undone by the other seeding again.
  it('are one folder across devices, and stay deleted once deleted', () => {
    const phone = missingDefaultFolders([], fr)
    const laptop = missingDefaultFolders([], en)
    expect(mergeFolders(phone, laptop)).toHaveLength(3)
    const long = Date.now() - 400 * 24 * 3600 * 1000 // far past the tombstone TTL
    const deleted = phone.map((f) => (f.preset === 'personal' ? { ...f, deletedAt: long, updatedAt: long } : f))
    for (const merge of [mergeFolders, serverMergeFolders]) {
      const merged = merge(deleted, laptop) as Folder[]
      expect(merged.find((f) => f.id === presetFolderId('personal'))?.deletedAt).toBe(long)
      expect(missingDefaultFolders(merged, fr)).toEqual([])
    }
    // An ordinary folder's old tombstone is still forgotten.
    const own = { id: 'x', name: 'n', parentId: null, updatedAt: long, deletedAt: long }
    expect(mergeFolders([own], [])).toEqual([])
  })
})

describe('what a project and the folders say to the filing decision', () => {
  it('a folder says where it sits; a default one, which it is', () => {
    const folders: Folder[] = [
      ...missingDefaultFolders([], fr),
      { id: 'c', name: 'Clients', parentId: presetFolderId('work'), updatedAt: 1 },
    ]
    const out = foldersForFiling(buildFolderTree(folders))
    expect(out.find((f) => f.id === 'c')).toEqual({ id: 'c', name: 'Clients', inside: 'Travail' })
    expect(out.find((f) => f.id === presetFolderId('social'))).toEqual({ id: 'df-social', name: 'Réseaux sociaux', preset: 'social' })
  })

  it('a project says its name, its first request and its types — never its code', () => {
    const screens = [
      { id: 'a', prompt: '', theme: 'instagram', code: 'SECRET' },
      { id: 'b', prompt: 'Un post pour la galette', theme: 'instagram', code: 'SECRET' },
      { id: 'c', prompt: 'Une story', theme: 'facebook', code: 'SECRET' },
    ] as Screen[]
    const out = projectForFiling({ id: 'p', name: 'Boulangerie', screens } as Project)
    expect(out).toEqual({ id: 'p', name: 'Boulangerie', request: 'Un post pour la galette', types: ['instagram', 'facebook'] })
    expect(JSON.stringify(out)).not.toContain('SECRET')
  })
})
