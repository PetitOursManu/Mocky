import type { IconName } from '../../ui'

/**
 * The Admin menu: every section, under the group a person would look in.
 *
 * It was eleven entries in one flat list, two of which had become the whole
 * page again: "Providers" held six subjects and fifteen Save buttons over
 * 6,000 px, "Users" squeezed the accounts beside 3,000 px of settings. So the
 * rule is one SUBJECT per section, and the groups answer the first question an
 * administrator has: am I watching, managing people, or setting something up?
 *
 * The label of a section (`dashboard.nav.<id>`) is also the title at the top of
 * it. They used to differ ("Users" opened "Accounts", "System" opened "The
 * machine"), which costs a reader the proof that they arrived.
 */
export type SectionId =
  | 'overview'
  | 'activity'
  | 'providers'
  | 'spend'
  | 'system'
  | 'audit'
  | 'users'
  | 'access'
  | 'sessions'
  | 'text'
  | 'images'
  | 'videos'
  | 'inspiration'
  | 'motion'
  | 'assistants'
  | 'announcement'
  | 'maintenance'

export type GroupId = 'watch' | 'people' | 'models' | 'instance'

export interface Section {
  id: SectionId
  icon: IconName
}

/** The overview stands above the groups: it is the way in, not a member of one. */
export const SECTION_GROUPS: Array<{ id: GroupId | null; sections: Section[] }> = [
  { id: null, sections: [{ id: 'overview', icon: 'grid' }] },
  {
    id: 'people',
    sections: [
      { id: 'users', icon: 'user' },
      { id: 'access', icon: 'shield' },
      { id: 'sessions', icon: 'key' },
    ],
  },
  {
    id: 'models',
    sections: [
      { id: 'text', icon: 'wand' },
      { id: 'images', icon: 'image' },
      { id: 'videos', icon: 'film' },
      { id: 'motion', icon: 'sparkle' },
      { id: 'inspiration', icon: 'muse' },
    ],
  },
  {
    id: 'watch',
    sections: [
      { id: 'activity', icon: 'pulse' },
      { id: 'providers', icon: 'plug' },
      { id: 'spend', icon: 'coins' },
      { id: 'system', icon: 'cpu' },
      { id: 'audit', icon: 'list' },
    ],
  },
  {
    id: 'instance',
    sections: [
      { id: 'assistants', icon: 'link' },
      { id: 'announcement', icon: 'megaphone' },
      { id: 'maintenance', icon: 'settings' },
    ],
  },
]

export const SECTIONS: Section[] = SECTION_GROUPS.flatMap((g) => g.sections)

export function groupOf(id: SectionId): GroupId | null {
  return SECTION_GROUPS.find((g) => g.sections.some((s) => s.id === id))?.id ?? null
}
