import type { ProjectAnalysis } from './projectAnalysis'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { translate, useLang, type TranslationKey } from '../i18n'
import { setProjectsForSync, scheduleSync, reportStorageFailure, SERVER_FOLDERS_EVENT, SERVER_PROJECTS_EVENT } from './sync'
import { visibleProjects, mergeFolders, mergeProjects, TOMBSTONE_TTL_MS } from './merge'
import {
  buildFolderTree,
  canMoveFolder,
  cleanFolderName,
  folderIdOf,
  localizeFolders,
  missingDefaultFolders,
  type FolderPreset,
  FOLDERS_KEY,
  parseFolders,
  withLegacyFolders,
  type Folder,
} from './folderTree'
import { extractProductName } from './design'
import type { DesignSync } from './designRefresh'
import { normalizeNotes, type ScreenNote } from './screenNotes'
import type { SiteRefMode } from './siteReference'
import { canvasScale, normalizePageFormat, type PageFormatId } from './pageFormats'
import { normalizeBranch, restoreProject, MAIN_BRANCH, type VersionFull } from './versions'
import { normalizeScenarios, slugRoute, type DemoScenario } from './flows'
import { normalizeFold, type FoldId } from './folds'
import {
  normalizePublications,
  normalizeScreenPublication,
  upsertPublication,
  type Publication,
  type ScreenPublication,
} from './publication'
import { normalizeFill, type FillField } from './fillFields'
import { cleanRules } from './rules'
import { ILLUSTRATE_MAX_CHARS } from './visuals/textBlocks'
import { normalizeCampaign, normalizeScreenCampaign, type Campaign, type ScreenCampaign } from './campaign'

/** A link from an element (or region) of a screen to another screen. */
export interface Hotspot {
  id: string
  /** Rectangle normalized 0..1 relative to the screen's body — for display. */
  x: number
  y: number
  w: number
  h: number
  /** Target screen id to navigate to. */
  target: string
  /** CSS selector (inside the preview) of the bound element, if element-based. */
  selector?: string
  /** Human label of the bound element, for the link overlay. */
  label?: string
}

export interface Screen {
  id: string
  name: string
  prompt: string
  code: string
  componentName: string
  createdAt: number
  /** Previous code before the last edit — used for "revert" if the new version has errors. */
  previousCode?: string
  /** Selected capability IDs (e.g. ['motion', 'charts']) persisted for reload/edit. */
  caps?: string[]
  /**
   * The DESIGN.md this screen was actually generated from.
   *
   * A copy, taken at generation time, not a reference. The document is global
   * and mutable: read it back later and you get whatever it says *now*, which
   * is a different thing as soon as anyone edits it — so "the design used for
   * this screen" could not be answered at all, and the canvas could only ever
   * show the current one while implying it was this one's.
   *
   * Absent on screens generated before this existed, and on screens generated
   * with no design system active. Both cases mean "nothing to show" rather than
   * "empty design", and the UI distinguishes them.
   */
  design?: string
  /** Image Library hash of the Muse image backing this screen (shown on the canvas). */
  imageHash?: string
  /**
   * What that image was FOR — the canvas badge said only "Image Muse", so there
   * was no way to tell an art-direction reference from a picture embedded in the
   * screen, and therefore no way to check that inspiration mode was doing
   * anything at all.
   *  - 'content'     — placed in the screen as a real <img>
   *  - 'inspiration' — shown to the model as a reference, never embedded
   *  - 'both'        — embedded AND shown, so the model designs around it
   * Absent on screens generated before the distinction was recorded.
   */
  imageRole?: 'content' | 'inspiration' | 'both'
  /**
   * The scroll sequence backing this screen's hero, when Muse produced one.
   *
   * Both fields or neither: the component needs the frame count as much as the
   * address, and a sequence addressed with the wrong count draws the last
   * frame for the rest of the scroll.
   */
  videoHash?: string
  videoFrames?: number
  /**
   * A media ATTACHED to this screen. Metadata, and never the screen's code.
   *
   * Two relations exist between a screen and a media, and confusing them is what
   * this field's name is fighting. `src/lib/screenImages.ts` rewrites
   * `/api/images/HASH` URLs INSIDE `Screen.code`, at offsets an AST vouched for
   * — that is a substitution on generated source. This one is the other
   * relation, the one `imageHash` and `design` already have: nothing is in the
   * code, and the canvas draws it on a card beside the frame.
   *
   * A film could only ever be the second kind. The generated component contains
   * no `<video>` tag, so putting one there would be a generation rather than a
   * substitution — a different operation, with a model call, a repair loop and a
   * "Revert" behind it.
   *
   * Absent on every screen made before this existed, which is the ordinary case
   * and means "nothing attached" rather than "attached to nothing".
   */
  attachedMedia?: AttachedMedia
  /**
   * This screen's own answer about motion, overriding the composer's switch.
   *
   * `undefined` — the common case — means "follow the global setting", which is
   * what every screen generated before this existed says. Set explicitly, it
   * survives a reload and travels with the project, because "this one screen
   * must hold still for the demo" is a property of the screen, not of the
   * session that happened to be open.
   */
  animations?: boolean
  /**
   * The last quality check on this screen, kept small on purpose.
   *
   * Only the verdict is stored: the score, the rule ids still open, and how
   * many correction passes it took. The findings' names and descriptions are
   * NOT stored — they are reproducible from the rule id, and a project holds
   * many screens inside a localStorage budget that the component sources
   * already strain (see reportStorageFailure in lib/sync.ts). A few hundred
   * bytes per screen is affordable; a few kilobytes is not.
   *
   * Absent means "never checked", which is deliberately distinct from a stored
   * record with `open: []`, meaning "checked and clean".
   */
  quality?: ScreenQuality
  /**
   * What Motion Ultra made this screen from, when it did.
   *
   * A record, like `design`: the recipes the storyboard chose and the library
   * hashes of the pictures that were actually generated. The canvas reads it for
   * the badge; a later edit reads it to check the screen still uses what it was
   * built on. Absent means an ordinary screen.
   */
  ultra?: ScreenUltra
  /**
   * Built from screenshots of an existing site, and for which of the two
   * intents. The screenshots themselves are NOT kept — they are someone's site,
   * and M2 keeps third-party pictures out of storage — so this is what lets
   * "Regenerate" say it cannot redo the screen without them, instead of quietly
   * rolling an unrelated page from the short prompt that came with them.
   */
  siteRef?: { mode: SiteRefMode; shots: number }
  /**
   * The screen type chosen in the composer (`lib/screenThemes.ts`), when one
   * was. Kept so "Regenerate" asks for the same KIND of screen: its prompt is
   * often just "un dashboard", and without the type's brief a variant would be
   * rolled from those two words alone. An id, not the brief — a brief improved
   * later reaches old screens too. Absent means none, as on every screen made
   * before types existed; an unknown id reads as none.
   */
  theme?: string
  /**
   * The page format when this screen is a DOCUMENT (a flyer, and later other
   * printed or presented documents): fixed-size pages, see lib/pageFormats.ts.
   * Stored because an edit or a Regenerate must rebuild the page hint from the
   * screen itself — the composer's current format is not this screen's. Absent
   * means an ordinary screen, which is every screen made before documents.
   */
  page?: PageFormatId
  /**
   * The fold of a folded leaflet (lib/folds.ts): `page` is then the FLAT sheet,
   * printed on both sides, and each of its two pages is a row of panels. Kept
   * for the reason `page` is — an edit rebuilds the panel list from the screen —
   * and followed from the code's `<Doc fold>` like the format. Absent: flat.
   */
  fold?: FoldId
  /**
   * What the person wrote about this screen, for themselves. Never read by
   * anything that builds a prompt — see `lib/screenNotes.ts` for why, and
   * `tests/screen-notes-private.test.js` for what holds it. Absent means none.
   */
  userNotes?: ScreenNote[]
  /** Position on the infinite canvas (canvas coordinates). */
  x: number
  y: number
  /** Real size of the frame / preview viewport, in canvas pixels. */
  w: number
  h: number
  /** Device chrome to draw around the preview. */
  device: 'iphone' | 'none'
  /** Interaction links to other screens (used by demo mode). */
  links: Hotspot[]
  /**
   * The name other screens open this one by in a working prototype —
   * `MockyFlow.go("cart")` (lib/flows.ts). Set on the screens Mocky creates for
   * a flow and on the screen that led to them; absent on every other screen,
   * which the demo then finds by its slugged name instead.
   */
  route?: string
  /**
   * A campaign piece's own record (lib/campaign.ts): its format, and the value
   * of each fact it was written with — which is how the campaign panel knows
   * which pieces a changed date leaves out of date, without asking a model.
   * On the screen rather than the project so a restored version or a revert
   * carries its own answer. Absent on every screen that is not a piece.
   */
  campaign?: ScreenCampaign
  /**
   * The block of the project's text this visual was made from ("Illustrate a
   * text", lib/visuals/textBlocks.ts), as the DIGEST of its words: a paragraph
   * inserted above does not hand this visual to another one. Absent elsewhere.
   */
  illustrates?: string
  /**
   * A publication sheet's place (lib/publication.ts): which magazine or book,
   * which sheet of its plan, the folio it starts at. On the screen for the
   * reason `campaign` is. Absent on every screen that is not a sheet.
   */
  publication?: ScreenPublication
  /**
   * The fields a person fills on this screen (lib/fillFields.ts): which runs of
   * text and which pictures change from one copy to the next — a weekly menu's
   * dishes, a poster's date. Each holds the value the code says NOW, so a filled
   * copy fills from its own words. Absent on every screen nobody set up.
   */
  fill?: FillField[]
}

/**
 * What is attached to a screen. See Screen.attachedMedia.
 *
 * Two kinds, one field, because a screen carries at most one and the alternative
 * — a hash plus a flag saying which store to look in — is the shape that lets a
 * caller read a film's hash out of the sequence library and get a 404 it cannot
 * explain.
 *
 *  - 'film'     — an .mp4 from the Motion export store, `GET /api/video/:hash`
 *  - 'sequence' — a scroll sequence from the clip library, `/api/videos/:hash`
 *
 * The hash is kept whatever the store currently holds: a media deleted from the
 * library leaves a card that says so, and only an explicit detach clears the
 * field (M8, Q1).
 */
export interface AttachedMedia {
  kind: 'film' | 'sequence'
  hash: string
  /**
   * Frames — sequences only, and mandatory for them, for the reason
   * `Screen.videoFrames` exists: a sequence addressed with the wrong count draws
   * its last frame for the rest of the scroll.
   */
  frames?: number
}

/** See Screen.ultra. */
export interface ScreenUltra {
  /** Recipe ids, in page order. */
  recipes: string[]
  /** Library hashes of the pictures generated for it. */
  images: string[]
  /** How many were asked for (×3 or ×6) — `images` can be shorter. */
  planned: number
}

/** Motion Ultra as a project setting. See Project.ultra. */
export interface ProjectUltra {
  /** Pictures per screen: the composer's ×3 / ×6, remembered. */
  count: 3 | 6
  /**
   * One section of each new screen gets a video background — a Motion film
   * rendered by the local worker, never a paid AI video. Off by default: it
   * costs a text call and one to three minutes of the machine per screen.
   */
  video?: boolean
}

/** The compact record of one quality check. See Screen.quality. */
export interface ScreenQuality {
  /** Health score out of 20 when the check ran. */
  score: number
  band: 'excellent' | 'good' | 'acceptable' | 'poor' | 'critical'
  /** Rule ids still failing and worth acting on. */
  open: string[]
  /**
   * Rule ids the correction pass resolved.
   *
   * Without this, a converged polish and a polish that found nothing look
   * identical in storage and in the UI — both leave `open` empty. That is the
   * one question worth answering afterwards: what did it change?
   */
  fixed: string[]
  /** How many correction passes ran to get here. */
  iterations: number
  /** Whether the model-judged half of the pass contributed. */
  judged: boolean
  checkedAt: number
}

/** Legacy frame-header height; frames are now chrome-less, so this is 0. */
export const FRAME_HEADER = 0

export interface Project {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  screens: Screen[]
  /**
   * A screen pinned as the shared-layout reference. Its code is injected into
   * every NEW generation so screens keep a consistent nav/header/sidebar.
   */
  referenceScreenId?: string
  /**
   * Set instead of removing the record, so the deletion can travel to the other
   * devices. Sync merges by union — without a tombstone, a project deleted here
   * would simply be handed back by whichever device still had a copy. Records
   * are dropped for good after TOMBSTONE_TTL_MS (see ./merge).
   */
  deletedAt?: number
  /**
   * The folder this project is filed under — the NAME itself, not an id.
   *
   * There is deliberately no folder registry anywhere. A folder exists exactly
   * as long as some project names it, and the folder list is the set of distinct
   * values (see `listFolders`). That removes a whole class of state nobody would
   * have enjoyed: no id→name table to keep in step, no orphan id pointing at a
   * folder that was deleted on another device, and no empty folders left behind.
   *
   * It rides on the Project and not on a separate store because that is the only
   * place that survives every hop unchanged: the server keeps the projects blob
   * as an opaque string it never parses, `mergeProjects` moves whole Project
   * objects by reference, and `loadProjects` spreads `...p`. The same field on a
   * Screen would be dropped silently — `normalizeScreen` rebuilds each screen
   * from a fixed whitelist.
   *
   * The cost of naming rather than pointing: renaming a folder rewrites every
   * project in it. That is a loop over a handful of records, and each one bumps
   * `updatedAt`, so it merges like any other edit.
   *
   * Since folders nest (lib/folderTree.ts) this is the label only: it is what a
   * project filed before then still says, and what an assistant is shown. The
   * place is `folderId`.
   */
  folder?: string
  /** The folder this project is in. Absent: the top, or an older name in `folder`. */
  folderId?: string
  /**
   * The design direction THIS project works under.
   *
   * DESIGN.md is global — one per browser, shared by every project (see
   * loadDesign). That is almost certainly why Muse was written to ignore it and
   * mint its own dossier per generation: it had nowhere to put a direction that
   * belonged to one project. The consequence was the bug this field closes —
   * every screen carried a different design document, so a project had as many
   * visual languages as it had screens, which is the one thing Mocky exists to
   * prevent.
   *
   * Absent means "use the global DESIGN.md", which is what every existing
   * project does and keeps doing. Nothing is rewritten behind anyone's back.
   *
   * Here and not on Screen for the same reason `folder` is: the server keeps the
   * projects blob as an opaque string, `mergeProjects` moves whole Project
   * objects, and `loadProjects` spreads `...p` — while `normalizeScreen` rebuilds
   * every screen from a fixed whitelist and would drop it.
   */
  design?: string
  /**
   * The last time `design` was brought up to date from a screen, by hash
   * (lib/designRefresh.ts) — so the same screen against the same document is
   * not sent to the model again. On Project for the reason `folder` is.
   */
  designSync?: DesignSync
  /**
   * What the thing being designed is CALLED — "Softly", not "a page de contact".
   *
   * A direction says what a project looks like; it says nothing about what the
   * product is named, and the two are not the same fact. The name was already
   * travelling between screens, but only inside the model's head:
   * `buildIdentityReference` shows it the reference screen and asks it to keep
   * the wordmark, so nothing ever wrote the name down and nothing outside
   * generation could use it. That is why a card meant to show a project's
   * identity ended up showing the sentence that produced one screen of it.
   *
   * Filled from a derived DESIGN.md's `## Product` section. Absent on every
   * project made before this existed, and absent for any screen that shows no
   * product name — callers name the document instead of inventing one.
   *
   * On Project and not on Screen, for the same reason `design` is: it is one
   * fact per project, and `normalizeScreen` rebuilds screens from a whitelist
   * that would drop it.
   */
  productName?: string
  /**
   * Motion Ultra, switched on for this project. Absent means off.
   *
   * A project setting and not a composer toggle, because it is a decision about
   * what the project IS — a showcase site is Ultra on every screen, an admin
   * tool is not — and a toggle that reset with each session would be forgotten
   * on the third screen. The composer can still pause it for one generation.
   *
   * On Project for the reason `design` is: `normalizeScreen` rebuilds screens
   * from a whitelist, the projects blob travels as an opaque string.
   */
  ultra?: ProjectUltra
  /**
   * Screens deleted from this project, by id, with when — the screen-level
   * tombstones `mergeProjects` needs to take the UNION of two copies' screens.
   *
   * The merge used to keep the newer copy of a project whole, which dropped a
   * screen another writer had just added: the MCP runner writes a screen into
   * a project while the person, in a tab, edits another one — the tab's copy is
   * newer, and the runner's screen was gone on both sides. Now the screens only
   * one copy has are kept, and this map is how a screen DELETED here is told
   * apart from a screen the other side added. Forgotten after TOMBSTONE_TTL_MS,
   * like a project's own tombstone.
   */
  removedScreens?: Record<string, number>
  /**
   * The branch this working copy is on (`lib/versions.ts`). Absent means the
   * main one — what every project made before branches says, and what most
   * projects keep saying. A NAME, like `folder`: a branch is the versions that
   * carry it on the server, and nothing here keeps a registry of them.
   *
   * On Project for the reason `folder` is: the projects blob travels as an
   * opaque string and `loadProjects` spreads `...p`.
   */
  branch?: string
  /**
   * Ways to start the demo (lib/flows.ts): a screen, and the shared data as it
   * should be — "a visitor", "signed in with two items in the cart". Recorded
   * from a demo in progress. Small by construction (`SCENARIO_STATE_MAX_BYTES`)
   * and on Project for the reason `folder` is.
   */
  scenarios?: DemoScenario[]
  /**
   * The campaign this project is (lib/campaign.ts): the brief, its key facts
   * and the formats ticked. Decided with the user: a project IS a campaign, so
   * its direction and pictures — already the project's — are the campaign's.
   * On Project for the reason `folder` is.
   */
  campaign?: Campaign
  /**
   * The text being illustrated, block by block ("Illustrate a text",
   * components/IllustratePanel.tsx), and the size its visuals are made at.
   * On Project for the reason `folder` is.
   */
  illustration?: ProjectIllustration
  /**
   * The magazines and books made in this project (lib/publication.ts), each
   * with its plan and its OWN direction — not the project's, which a flyer for
   * the launch party beside the issue goes on using. On Project for the reason
   * `folder` is.
   */
  publications?: Publication[]
  /**
   * This project is made in the account's brand identity (lib/brand.ts): its
   * logo, colours, typefaces and tone reach every generation and edit. Off by
   * default — a person's own company and a client's project are not the same
   * brand. On Project for the reason `folder` is.
   */
  useBrand?: boolean
  /**
   * WHICH of the account's brands (`BrandIdentity.id`), when it has several.
   * Absent is the first — every project from before there were several. Kept
   * when the brand is switched off, so switching it back on finds the same one.
   */
  brandId?: string
  /**
   * The project's standing rules (lib/rules.ts), one per line: what the person
   * corrected once and kept for every screen of this project. Beside a brand's
   * own rules, which hold for every project in that brand.
   */
  rules?: string
  /**
   * The template this project EDITS (lib/templates.ts): set when a template is
   * opened from Media → Design → Edit, or by an assistant's edit_template.
   * "Update the template" writes the project back into it; until then the
   * template is unchanged. Absent on every other project — including one made
   * with "New project from this template", which is a copy and owes the
   * template nothing. On Project for the reason `folder` is.
   */
  templateId?: string
  /**
   * Créatif instead of Normal (lib/creative.ts): bolder layouts for new
   * screens, in Muse's dossier and in the generation. Absent is Normal, the
   * behaviour every project had before. On Project for the reason `folder` is.
   */
  creative?: boolean
  /**
   * New screens of this project may make what the kit lacks (lib/creations):
   * one more model call per screen, plus a review for each thing it makes, so
   * it is asked for. Absent is the pipeline every project had before. On
   * Project for the reason `folder` is.
   */
  creations?: boolean
  /**
   * Libre mode for new screens (lib/libre.ts, ADR 002), for an account on the
   * administrator's list. The one setting here whose ABSENCE means on — the
   * user's choice, "activé par défaut" — so only `false` is ever written, and
   * an account without access reads nothing from it at all (L1).
   */
  libre?: false
  /**
   * The project's audits (lib/projectAnalysis.ts): the grid they ask, once, and
   * the last few runs, newest first — what lets a second audit say what the
   * changes since the first one moved. On Project for the reason `folder` is.
   */
  analysis?: ProjectAnalysis
}

const PROJECTS_KEY = 'mocky.projects.v1'
const LEGACY_HISTORY_KEY = 'mocky.history.v1'

// Debounced persistence: we batch rapid edits (canvas drag, typing-triggered
// re-renders…) and hand them to the push at most once per 300ms.
//
// To the SERVER, and only there, since 2026-11-29 (the user's decision): the
// projects used to be written to localStorage first, whose five megabytes had
// become the size of an account — past them a new project was refused, never
// sent, and gone at the next reload. `PROJECTS_KEY` is now only READ, once, for
// the copy an older Mocky left in this browser; `reconcileOnLogin` sends it up
// and removes it (lib/sync.ts). With no local copy, a change still in flight
// exists nowhere else, which is why the unload guard now warns for it.
let saveTimer: number | null = null
let pendingProjects: Project[] | null = null
let beforeunloadHooked = false

function flushProjectsNow() {
  if (pendingProjects === null) return
  setProjectsForSync(JSON.stringify(pendingProjects))
  pendingProjects = null
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  scheduleSync()
}

function scheduleSaveProjects(projects: Project[]) {
  pendingProjects = projects
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = window.setTimeout(flushProjectsNow, 300)
  // Install the unload flush once, lazily, so we don't lose data on close.
  if (!beforeunloadHooked) {
    beforeunloadHooked = true
    window.addEventListener('beforeunload', flushProjectsNow, { capture: true })
  }
}

/** Hand a queued save to the push now — before sign-out pushes it (App.tsx). */
export function flushPendingSave(): void {
  flushProjectsNow()
}

/** Queue a debounced hand-over of the whole project list to the push. */
export function saveProjects(projects: Project[]): void {
  scheduleSaveProjects(projects)
}

/**
 * Throw away a queued save instead of writing it.
 *
 * Needed when something OUTSIDE this module has just set a newer value — in
 * practice `reconcileOnLogin()` merging in the copy the server holds. The
 * queued snapshot predates that merge, and `flushProjectsNow` is also wired to
 * `beforeunload` with capture, so it would run during the reload that follows
 * and put the pre-merge array straight back. (Written when the projects lived
 * in localStorage; the guard costs nothing and the ordering still holds.)
 *
 * That is not a lost write, it is an infinite loop: the next load reads the
 * stale array, reconciles against the server again, finds a difference again,
 * and reloads again — several times a second, forever. A fresh origin (a Docker
 * instance on another port, a new browser profile) walks straight into it,
 * because there the pre-merge array is empty while the server holds every
 * project the account owns.
 *
 * The snapshot dropped here is by construction the one taken at mount, before
 * the merge — `useProjects` no longer queues that write at all, so in practice
 * there is nothing to drop and this is a guard rather than a mechanism.
 */
export function discardPendingSave(): void {
  pendingProjects = null
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
}

/** How a screen being added is placed: beside another one, when it is a pair with it. */
export interface AddScreenOptions {
  beside?: string
}

/** Default real frame size for a new screen (in canvas pixels). */
export const DEFAULT_W = 1024
export const DEFAULT_H = 720
export const MIN_W = 240
export const MIN_H = 200
/**
 * Breathing room between arranged frames.
 *
 * Two values, because the two axes have different jobs. Canvas draws the
 * reference/design column to the RIGHT of a frame and OUTSIDE its bounds — 40 px
 * of offset plus a 320 px card — and the layout below reasons only about the
 * frame, so a horizontal gap narrower than that column puts it on top of the
 * next screen. Vertically nothing is drawn outside the frame, and inheriting the
 * horizontal figure there would only push the board apart for no reason.
 */
const GAP_X = 400
const GAP_Y = 80
/** The smaller of the two, for the overlap test — a collision on either axis. */
const GAP = GAP_Y
const COLS = 3

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

export function deriveName(prompt: string): string {
  const clean = prompt.trim().replace(/\s+/g, ' ')
  if (!clean) return 'Untitled screen'
  return clean.length > 48 ? clean.slice(0, 48) + '…' : clean
}

/** The placeholder a project gets before it has any screen. */
export const DEFAULT_PROJECT_NAME = 'Untitled project'

/**
 * A project's name as a person reads it. The placeholder is stored in English
 * because it is a MARKER — the first generation recognises it and names the
 * project after its prompt (`pipeline/newScreen.ts`) — so it is translated on
 * the way to the screen, never in the data: a French reader met "Untitled
 * project" in the header of a French interface.
 */
export function shownProjectName(name: string, untitled: string): string {
  return name.trim() === DEFAULT_PROJECT_NAME ? untitled : name
}

/**
 * A short, human project title derived from the first prompt, so projects stop
 * being called "Untitled project". Drops the leading boilerplate people write
 * ("une page d'accueil pour…", "a landing page for…"), keeps the subject, and
 * cuts on a word boundary.
 */
export function deriveProjectName(prompt: string): string {
  let clean = prompt.trim().replace(/\s+/g, ' ')
  if (!clean) return DEFAULT_PROJECT_NAME

  // Strip the "<screen kind> for/pour" preamble — the subject is what matters.
  clean = clean.replace(
    /^(?:une?|an?|the|le|la|les)?\s*(?:page|écran|ecran|screen|site|app(?:lication)?|dashboard|tableau de bord|landing(?:\s*page)?|maquette|interface|vue)\b[^,]*?\s(?:pour|for|de|d['’]|du|des)\s+/i,
    '',
  )
  clean = clean.replace(/^(?:une?|an?|the|le|la|les|des|du|de)\s+/i, '')

  // Cut on a word boundary, never mid-word.
  const MAX = 42
  if (clean.length > MAX) {
    const cut = clean.slice(0, MAX)
    const lastSpace = cut.lastIndexOf(' ')
    clean = (lastSpace > 12 ? cut.slice(0, lastSpace) : cut).replace(/[,;:.\-–—]+$/, '') + '…'
  }
  clean = clean.replace(/[,;:.]+$/, '').trim()
  if (!clean) return DEFAULT_PROJECT_NAME
  return clean.charAt(0).toUpperCase() + clean.slice(1)
}

/**
 * The screens of a walkthrough, in the order they should play.
 *
 * ORDER IS THE ARRAY, which is creation order — `addScreen` only ever appends,
 * nothing in the app re-sorts `project.screens`, and every other list already
 * reads it that way (export sidebar, links panel, project cover).
 *
 * Canvas position was the tempting alternative, since dragging is the only
 * ordering gesture the product offers. It loses on one fact: `packScreens` —
 * the Arrange button — derives POSITION FROM ARRAY ORDER, and says so ("order is
 * preserved: arranging must be predictable, not clever"). A chain read out of
 * x/y would therefore be silently rewritten the first time anyone tidied the
 * canvas, with no undo. Position is downstream of the array here, so the array
 * is what a sequence must be built on.
 *
 * Screens with no code are dropped rather than shown as a blank step: a screen
 * that never generated is a hole in the story, not a beat of it.
 *
 * `from` starts the walk at a chosen screen and keeps everything after it, which
 * is what "play from here" means on a canvas the user has scrolled through. An
 * unknown id is ignored rather than yielding nothing.
 */
export function autoFlow(screens: Screen[], from?: string): string[] {
  const usable = screens.filter((s) => s.code && s.code.trim().length > 0)
  if (usable.length === 0) return []
  const at = from ? usable.findIndex((s) => s.id === from) : 0
  return usable.slice(at > 0 ? at : 0).map((s) => s.id)
}

/**
 * Which design direction applies to a screen of this project.
 *
 * One rule, in one place, so nothing has to guess: the project's own direction
 * wins, the global DESIGN.md is the fallback, and an empty or whitespace-only
 * value counts as absent — a blank direction is not a direction, and treating it
 * as one would silently strip the fallback.
 *
 * Returns undefined when neither exists, which every caller already handles as
 * "generate without a design preamble".
 */
export { FOLDER_MAX_LEN, normalizeFolder } from './folderTree'

export function designForProject(
  project: Pick<Project, 'design'> | null | undefined,
  globalMarkdown?: string,
): string | undefined {
  const own = project?.design
  if (own && own.trim()) return own
  return globalMarkdown && globalMarkdown.trim() ? globalMarkdown : undefined
}

/**
 * A project with nothing in it: no screen, and nothing a person typed that
 * lives on the project alone — a campaign brief, a text to illustrate, the
 * plan of a magazine. Those are work even before their first screen exists.
 *
 * What the home page no longer shows and App deletes (2026-12-18, "je ne veux
 * plus voir de projet vide apparaître"): "New project" makes the record before
 * anything is generated, so every project opened and left, and every first
 * generation cancelled, stayed on the shelf as a card with no picture.
 *
 * A direction is NOT content here. A project started from a saved direction
 * (Media → Design) holds a copy of one the library still has, and counting it
 * would leave exactly the empty cards this is meant to remove.
 */
export function isEmptyProject(p: Pick<Project, 'screens' | 'campaign' | 'illustration' | 'publications'>): boolean {
  return (p.screens?.length ?? 0) === 0 && !p.campaign && !p.illustration && !p.publications?.length
}

/**
 * How long an empty project this tab did not open itself is left alone before
 * it is deleted. Another tab may have just created it and be writing its first
 * screen, and so may an assistant through the MCP runner — whose project
 * reaches the server before its screen does. Hidden meanwhile, deleted after.
 */
export const EMPTY_PROJECT_GRACE_MS = 60 * 60 * 1000

/**
 * The empty projects to delete now: those this tab opened and has left —
 * nobody else is working in them — and those nobody touched for the grace
 * period. Never the one that is open. Pure, so the rule is a test.
 */
export function emptyProjectsToDelete(
  projects: Project[],
  { openId, openedHere, now }: { openId: string | null; openedHere: ReadonlySet<string>; now: number },
): string[] {
  return projects
    .filter((p) => p.id !== openId && !p.deletedAt && isEmptyProject(p))
    .filter((p) => openedHere.has(p.id) || now - (p.updatedAt || p.createdAt || 0) > EMPTY_PROJECT_GRACE_MS)
    .map((p) => p.id)
}

/**
 * A project name as a headline.
 *
 * A project created from a pasted brief inherits its first words verbatim, so
 * the front page ended up leading with `<reference-prompt> # Summary A
 * futuristic…`. That is markup, not a title, and it reads as a bug. Stripped
 * for display only — the stored name is untouched, so renaming still shows
 * exactly what the user typed.
 */
export function headline(name: string): string {
  const clean = name
    .replace(/<\/?[a-z][\w-]*(?:\s[^>]*)?>/gi, ' ') // XML-ish tags from pasted briefs
    .replace(/^[\s#>*_`\-–—]+/, '') // markdown lead-ins
    .replace(/\s+/g, ' ')
    .trim()
  // If stripping left nothing, the markup WAS the name — show it as it is
  // rather than an empty headline.
  return clean || name
}

/** Grid slot for the Nth screen, used when a screen has no explicit position. */
export function slotPosition(index: number): { x: number; y: number } {
  const col = index % COLS
  const row = Math.floor(index / COLS)
  return { x: col * (DEFAULT_W + GAP_X), y: row * (DEFAULT_H + GAP_Y) }
}

/** A positioned box on the canvas — the only part of a Screen layout cares about. */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/**
 * The box a screen OCCUPIES on the canvas: its own, except a small document,
 * which is drawn magnified (`canvasScale`). Placement, packing and framing all
 * ask this, never `w`/`h`, or a card is placed under its neighbour.
 */
export function drawnBox(s: Box & { page?: unknown }): Box {
  const k = canvasScale(s.page)
  return k === 1 ? { x: s.x, y: s.y, w: s.w, h: s.h } : { x: s.x, y: s.y, w: s.w * k, h: s.h * k }
}

/** Do two boxes touch, once the gutter is counted as part of each? */
function collides(a: Box, b: Box, gap = GAP): boolean {
  return (
    a.x < b.x + b.w + gap && a.x + a.w + gap > b.x && a.y < b.y + b.h + gap && a.y + a.h + gap > b.y
  )
}

/**
 * Where to drop a NEW screen so it lands on empty canvas.
 *
 * The old rule was `slotPosition(screens.length)`: a fixed 1024x720 cell on a
 * three-column grid, indexed by how many screens existed. It overlapped in two
 * separate ways, and both are routine rather than edge cases.
 *
 * First, the cell is one size and screens are not: a desktop screen is 1440
 * wide, so it ran 336px into the next column every single time — and desktop is
 * now the default format. Second, the index says nothing about occupancy: drag
 * one screen anywhere (the ordinary thing to do on a canvas) and slot N is no
 * longer free, yet the next screen was posted to it regardless.
 *
 * This scans a lattice sized to the INCOMING screen and returns the first
 * position that touches nothing. Same reading order as before — left to right,
 * then down — so where screens land still feels predictable.
 */
export function placeScreen(existing: (Box & { page?: unknown })[], w: number, h: number): { x: number; y: number } {
  const boxes = existing.filter((b) => Number.isFinite(b.x) && Number.isFinite(b.y)).map(drawnBox)
  if (!boxes.length) return { x: 0, y: 0 }

  // Anchor on the existing cluster rather than the origin, so a project whose
  // screens were all dragged elsewhere does not get its next screen back at 0,0.
  const originX = Math.min(...boxes.map((b) => b.x))
  const originY = Math.min(...boxes.map((b) => b.y))
  const stepX = w + GAP_X
  const stepY = h + GAP_Y

  for (let row = 0; row < 400; row++) {
    for (let col = 0; col < COLS; col++) {
      const cand: Box = { x: originX + col * stepX, y: originY + row * stepY, w, h }
      if (!boxes.some((b) => collides(cand, b))) return { x: cand.x, y: cand.y }
    }
  }
  // Unreachable in practice; below everything is still a correct answer.
  return { x: originX, y: Math.max(...boxes.map((b) => b.y + b.h)) + GAP_Y }
}

/**
 * Where to drop a screen that belongs NEXT TO another — a past version kept
 * beside the present one (lib/versions.ts), so the two read as a pair rather
 * than as one more screen at the end of the board.
 *
 * Right of the anchor first, then below it, each only if that spot touches
 * nothing; otherwise the ordinary rule, which always finds room.
 */
export function placeBeside(
  existing: (Box & { page?: unknown })[],
  at: Box & { page?: unknown },
  w: number,
  h: number,
): { x: number; y: number } {
  const boxes = existing.filter((b) => Number.isFinite(b.x) && Number.isFinite(b.y)).map(drawnBox)
  const anchor = drawnBox(at)
  for (const cand of [
    { x: anchor.x + anchor.w + GAP_X, y: anchor.y, w, h },
    { x: anchor.x, y: anchor.y + anchor.h + GAP_Y, w, h },
  ]) {
    if (!boxes.some((b) => collides(cand, b))) return { x: cand.x, y: cand.y }
  }
  return placeScreen(boxes, w, h)
}

/**
 * Lay a whole set out again — what the "Arrange" button does.
 *
 * Row height is the tallest screen IN THAT ROW and each column is as wide as it
 * needs to be, so a mobile screen next to a desktop one no longer has the
 * desktop one written across it. Order is preserved: arranging must be
 * predictable, not clever.
 */
export function packScreens(given: (Box & { page?: unknown })[], maxPerRow = COLS): { x: number; y: number }[] {
  const screens = given.map(drawnBox)
  const out: { x: number; y: number }[] = []
  let rowTop = 0
  for (let i = 0; i < screens.length; i += maxPerRow) {
    const row = screens.slice(i, i + maxPerRow)
    let x = 0
    for (const s of row) {
      out.push({ x, y: rowTop })
      x += (Number.isFinite(s.w) ? s.w : DEFAULT_W) + GAP_X
    }
    rowTop += Math.max(...row.map((s) => (Number.isFinite(s.h) ? s.h : DEFAULT_H))) + GAP_Y
  }
  return out
}

/**
 * Backfill x/y/w/h on screens loaded from storage (older records lacked them).
 *
 * Exported for the tests, and only for them. Nothing else should call it — the
 * two entry points are `loadProjects` and `migrateLegacy` — but the whitelist
 * below is the kind of thing that fails a week later, silently, at the reload
 * nobody was watching. A field it forgets survives every save in the session
 * that added it and is gone the next morning, so it is worth being able to ask
 * the question directly.
 */
export function normalizeScreen(s: Partial<Screen>, index: number): Screen {
  const pos =
    typeof s.x === 'number' && typeof s.y === 'number' ? { x: s.x, y: s.y } : slotPosition(index)
  return {
    id: s.id || newId(),
    name: s.name || 'Untitled screen',
    prompt: s.prompt || '',
    code: s.code || '',
    componentName: s.componentName || 'App',
    createdAt: s.createdAt || Date.now(),
    ...pos,
    w: typeof s.w === 'number' ? s.w : DEFAULT_W,
    h: typeof s.h === 'number' ? s.h : DEFAULT_H,
    device: s.device === 'iphone' ? 'iphone' : 'none',
    links: Array.isArray(s.links) ? s.links : [],
    caps: Array.isArray(s.caps) ? s.caps : [],
    // Trimmed, not padded: a stored empty string would claim "this screen was
    // generated with an empty design system", which is not the same as "no
    // design system was recorded for this screen".
    design: typeof s.design === 'string' && s.design.trim() ? s.design : undefined,
    imageHash: typeof s.imageHash === 'string' ? s.imageHash : undefined,
    imageRole:
      s.imageRole === 'content' || s.imageRole === 'inspiration' || s.imageRole === 'both'
        ? s.imageRole
        : undefined,
    // Kept as a pair — see the note on Screen.videoHash.
    videoHash: typeof s.videoHash === 'string' && s.videoFrames ? s.videoHash : undefined,
    videoFrames: typeof s.videoFrames === 'number' && s.videoFrames > 0 ? s.videoFrames : undefined,
    attachedMedia: normalizeAttachedMedia(s.attachedMedia),
    // Only a real boolean is an override; anything else means "follow the
    // composer", which is what every screen made before this field says.
    animations: typeof s.animations === 'boolean' ? s.animations : undefined,
    // Kept as the raw id: an id this build does not know (a type removed later)
    // already reads as "no type" in getScreenTheme, so there is nothing to
    // validate here — only something to forget, which is what Regenerate did
    // after the first reload before this line existed.
    theme: typeof s.theme === 'string' && s.theme ? s.theme : undefined,
    // Same rule as `theme`: a format this build does not know reads as "not a
    // document" rather than as a guess at one.
    page: normalizePageFormat(s.page),
    // Only on a document: a fold without a sheet is a fold of nothing.
    fold: normalizePageFormat(s.page) ? normalizeFold(s.fold) : undefined,
    // Rebuilt field by field rather than passed through: this record is written
    // from a server response, and everything on a Screen survives a reload only
    // if it is named here.
    quality: normalizeQuality(s.quality),
    ultra: normalizeUltra(s.ultra),
    userNotes: normalizeNotes(s.userNotes),
    route: typeof s.route === 'string' && slugRoute(s.route) ? slugRoute(s.route) : undefined,
    campaign: normalizeScreenCampaign(s.campaign),
    publication: normalizeScreenPublication(s.publication),
    fill: normalizeFill(s.fill),
    illustrates: typeof s.illustrates === 'string' && /^[a-z0-9]{1,16}$/.test(s.illustrates) ? s.illustrates : undefined,
  }
}

/** What "Illustrate a text" keeps on a project. */
export interface ProjectIllustration {
  text: string
  page?: PageFormatId
}

/** A stored illustration, or undefined when there is no text worth keeping. */
export function normalizeIllustration(v: unknown): ProjectIllustration | undefined {
  if (!v || typeof v !== 'object') return undefined
  const o = v as Record<string, unknown>
  const text = typeof o.text === 'string' ? o.text.slice(0, ILLUSTRATE_MAX_CHARS) : ''
  if (!text.trim()) return undefined
  const page = normalizePageFormat(o.page)
  return { text, ...(page ? { page } : {}) }
}

/** Validate a stored Motion Ultra record, or drop it. */
function normalizeUltra(u: Partial<ScreenUltra> | undefined): ScreenUltra | undefined {
  if (!u || typeof u !== 'object' || !Array.isArray(u.recipes)) return undefined
  const strings = (a: unknown) => (Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : [])
  return {
    recipes: strings(u.recipes),
    images: strings(u.images),
    planned: u.planned === 6 ? 6 : 3,
  }
}

/**
 * Validate a stored attachment, or drop it.
 *
 * A sequence with no frame count is dropped rather than kept as a bare hash,
 * exactly as the `videoHash`/`videoFrames` pair above is: half a sequence is not
 * a sequence, and a card drawing one from a count of `undefined` asks the server
 * for frame `NaN`.
 *
 * An unknown hash is NOT dropped. The library is a separate store and can lose a
 * file at any time; a screen whose media went away has to keep saying which one
 * it was, so the interface can offer to detach it instead of silently pretending
 * nothing was ever attached (M8, Q1).
 */
function normalizeAttachedMedia(m: Partial<AttachedMedia> | undefined): AttachedMedia | undefined {
  if (!m || typeof m !== 'object') return undefined
  if (typeof m.hash !== 'string' || !m.hash.trim()) return undefined
  if (m.kind === 'film') return { kind: 'film', hash: m.hash }
  if (m.kind === 'sequence' && typeof m.frames === 'number' && m.frames > 0) {
    return { kind: 'sequence', hash: m.hash, frames: Math.floor(m.frames) }
  }
  return undefined
}

/** Validate a stored quality record, or drop it. */
function normalizeQuality(q: Partial<ScreenQuality> | undefined): ScreenQuality | undefined {
  if (!q || typeof q !== 'object') return undefined
  if (typeof q.score !== 'number' || !Number.isFinite(q.score)) return undefined
  const bands = ['excellent', 'good', 'acceptable', 'poor', 'critical'] as const
  return {
    score: Math.max(0, Math.min(20, Math.round(q.score))),
    band: bands.includes(q.band as (typeof bands)[number]) ? (q.band as ScreenQuality['band']) : 'good',
    open: Array.isArray(q.open) ? q.open.filter((r): r is string => typeof r === 'string') : [],
    fixed: Array.isArray(q.fixed) ? q.fixed.filter((r): r is string => typeof r === 'string') : [],
    iterations: typeof q.iterations === 'number' && q.iterations >= 0 ? Math.floor(q.iterations) : 0,
    judged: q.judged === true,
    checkedAt: typeof q.checkedAt === 'number' && q.checkedAt > 0 ? q.checkedAt : Date.now(),
  }
}

function migrateLegacy(): Project[] {
  try {
    const legacy = localStorage.getItem(LEGACY_HISTORY_KEY)
    if (!legacy) return []
    const screens = JSON.parse(legacy)
    if (!Array.isArray(screens) || screens.length === 0) {
      localStorage.removeItem(LEGACY_HISTORY_KEY)
      return []
    }
    const now = Date.now()
    const positioned: Screen[] = screens.map((s: Partial<Screen>, i: number) => normalizeScreen(s, i))
    const project: Project = {
      id: newId(),
      name: 'My screens',
      createdAt: now,
      updatedAt: now,
      screens: positioned,
    }
    localStorage.setItem(PROJECTS_KEY, JSON.stringify([project]))
    localStorage.removeItem(LEGACY_HISTORY_KEY)
    return [project]
  } catch {
    return []
  }
}

/**
 * What the store starts from: the copy an older Mocky left in this browser, if
 * any, so it shows at once while the server's is read — and nothing otherwise.
 * The account's projects arrive from the server (SERVER_PROJECTS_EVENT).
 */
function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      const now = Date.now()
      return (
        (parsed as Project[])
          // Forget tombstones once every device has had a month to see them,
          // otherwise deleted projects would weigh on the blob forever.
          .filter((p) => !(p.deletedAt && now - p.deletedAt > TOMBSTONE_TTL_MS))
          // Backfill w/h (and x/y) on screens persisted before frames had a size.
          .map((p) => ({
            ...p,
            screens: (p.screens || []).map((s, i) => normalizeScreen(s, i)),
          }))
      )
    }
    return migrateLegacy()
  } catch {
    return []
  }
}

export function useProjects() {
  // `all` includes deleted records (tombstones), because those have to be
  // persisted and synced for the deletion to reach other devices. Everything
  // outside this hook only ever sees the visible ones.
  const [all, setProjects] = useState<Project[]>(() => loadProjects())
  const projects = useMemo(() => visibleProjects(all), [all])

  // Persist on change — but never on mount. The mount-time value is what we
  // just READ from storage, so writing it back is at best a no-op. At worst it
  // is the bug described on `discardPendingSave`: on a fresh origin the value
  // read is `[]` while the server holds every project, and queuing that empty
  // array both clobbers the merge that is about to land and schedules a sync
  // that would push it to the server.
  const mounted = useRef(false)
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    saveProjects(all)
  }, [all])

  // Another tab's write, another device's, or a screen made from Claude through
  // the MCP runner: all of them reach this tab through the SERVER now (sync.ts
  // reads it back when told) — the projects are no longer in localStorage, so
  // the `storage` event this store used to listen to never fires for them.
  //
  // Merged, never replaced. Wholesale replacement is "last writer wins": this
  // tab's own writes are debounced, so a screen mid-generation is not in the
  // incoming copy yet — adopting it dropped the screen, and every later
  // onUpdateScreen for it became a silent no-op against an id that no longer
  // existed. mergeProjects resolves per project by updatedAt and keeps what
  // only one side knows about.
  useEffect(() => {
    const onServer = (e: Event) => {
      const incoming = (e as CustomEvent<unknown>).detail
      if (!Array.isArray(incoming)) return
      const normalized = (incoming as Project[])
        .filter((p) => p && typeof p.id === 'string')
        .map((p) => ({ ...p, screens: (p.screens || []).map((s, i) => normalizeScreen(s, i)) }))
      setProjects((prev) => {
        const merged = mergeProjects(prev, normalized)
        // Nothing newer arrived: keep the same array, so no save and no push
        // follow a read that changed nothing. Ties go to `prev`, so "nothing
        // newer" is exactly "every record is one this tab already had".
        const had = new Set(prev)
        return merged.length === prev.length && merged.every((p) => had.has(p)) ? prev : merged
      })
    }
    window.addEventListener(SERVER_PROJECTS_EVENT, onServer)
    return () => window.removeEventListener(SERVER_PROJECTS_EVENT, onServer)
  }, [])

  // The folders, beside the projects and synced with them. A separate state
  // because they are a separate list; the same three-way merge because they
  // have the same three writers (this tab, another tab, the server).
  const [allFolders, setAllFolders] = useState<Folder[]>(() => {
    try {
      return parseFolders(localStorage.getItem(FOLDERS_KEY))
    } catch {
      return []
    }
  })
  const foldersMounted = useRef(false)
  useEffect(() => {
    if (!foldersMounted.current) {
      foldersMounted.current = true
      return
    }
    try {
      localStorage.setItem(FOLDERS_KEY, JSON.stringify(allFolders))
      scheduleSync()
    } catch (err) {
      reportStorageFailure(err)
    }
  }, [allFolders])
  useEffect(() => {
    setAllFolders((prev) => withLegacyFolders(prev, projects))
  }, [projects])
  useEffect(() => {
    const absorb = (incoming: Folder[]) =>
      setAllFolders((prev) => {
        const merged = mergeFolders(prev, incoming)
        const had = new Set(prev)
        return merged.length === prev.length && merged.every((f) => had.has(f)) ? prev : merged
      })
    const onStorage = (e: StorageEvent) => {
      if (e.key === FOLDERS_KEY && e.newValue != null) absorb(parseFolders(e.newValue))
    }
    const onServer = (e: Event) => {
      const incoming = (e as CustomEvent<unknown>).detail
      if (Array.isArray(incoming)) absorb(incoming as Folder[])
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener(SERVER_FOLDERS_EVENT, onServer)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener(SERVER_FOLDERS_EVENT, onServer)
    }
  }, [])
  // A default folder is shown under its name in the reader's language
  // (lib/folderTree.ts): localised HERE, once, so every list, breadcrumb and
  // menu downstream reads `name` as it always did.
  const [lang] = useLang()
  const presetName = useCallback((preset: FolderPreset) => translate(lang, `projects.defaultFolder.${preset}` as TranslationKey), [lang])
  const folders = useMemo(() => localizeFolders(allFolders.filter((f) => !f.deletedAt), presetName), [allFolders, presetName])

  /**
   * Give the account the default folders it never had. Called once the
   * server's copy is in hand (App): asked earlier, a browser that had not yet
   * read the account would create folders their owner deleted elsewhere — the
   * merge would still sort it out (they are stamped 0), but a folder that
   * flashes back for a second reads as a deletion that did not hold.
   */
  const seedDefaultFolders = useCallback(() => {
    setAllFolders((prev) => {
      const add = missingDefaultFolders(prev, presetName)
      return add.length ? [...prev, ...add] : prev
    })
  }, [presetName])

  const createFolder = useCallback((name: string, parentId: string | null): string | null => {
    const clean = cleanFolderName(name)
    if (!clean) return null
    const id = newId()
    setAllFolders((prev) => [...prev, { id, name: clean, parentId, updatedAt: Date.now() }])
    return id
  }, [])

  const renameFolder = useCallback((id: string, name: string) => {
    const clean = cleanFolderName(name)
    if (!clean) return
    const now = Date.now()
    setAllFolders((prev) =>
      prev.map((f) => {
        if (f.id !== id || (f.name === clean && !f.preset)) return f
        // A default folder that is given a name stops following the language.
        const { preset: _was, ...rest } = f
        return { ...rest, name: clean, updatedAt: now }
      }),
    )
    // The label an assistant reads (`Project.folder`) follows.
    setProjects((prev) =>
      prev.map((p) => (folderIdOf(p) === id && p.folder !== clean ? { ...p, folder: clean, updatedAt: now } : p)),
    )
  }, [])

  const moveFolder = useCallback((id: string, parentId: string | null) => {
    setAllFolders((prev) => {
      if (!canMoveFolder(buildFolderTree(prev), id, parentId)) return prev
      const now = Date.now()
      return prev.map((f) => (f.id === id && f.parentId !== parentId ? { ...f, parentId, updatedAt: now } : f))
    })
  }, [])

  const moveProjects = useCallback(
    (ids: string[], folderId: string | null) => {
      const set = new Set(ids)
      const now = Date.now()
      const label = folderId ? allFolders.find((f) => f.id === folderId)?.name : undefined
      setProjects((prev) =>
        prev.map((p) => {
          if (!set.has(p.id) || folderIdOf(p) === folderId) return p
          const next = { ...p, updatedAt: now }
          delete next.folder
          delete next.folderId
          if (folderId) {
            next.folderId = folderId
            if (label) next.folder = label
          }
          return next
        }),
      )
    },
    [allFolders],
  )

  /**
   * Deleting a folder deletes no work: what it held moves up one level. A
   * project is deleted on purpose, one confirmation at a time, never as the
   * side effect of tidying a shelf.
   */
  const deleteFolder = useCallback(
    (id: string) => {
      const tree = buildFolderTree(allFolders)
      if (!tree.has(id)) return
      const parent = tree.parentOf(id)
      const now = Date.now()
      setAllFolders((prev) =>
        prev.map((f) => {
          if (f.id === id) return { ...f, deletedAt: now, updatedAt: now }
          if (f.parentId === id) return { ...f, parentId: parent, updatedAt: now }
          return f
        }),
      )
      const label = parent ? tree.get(parent)?.name : undefined
      setProjects((prev) =>
        prev.map((p) => {
          if (folderIdOf(p) !== id) return p
          const next = { ...p, updatedAt: now }
          delete next.folder
          delete next.folderId
          if (parent) {
            next.folderId = parent
            if (label) next.folder = label
          }
          return next
        }),
      )
    },
    [allFolders],
  )

  const createProject = useCallback((name?: string, folderId?: string | null): string => {
    const now = Date.now()
    const project: Project = {
      id: newId(),
      name: name?.trim() || DEFAULT_PROJECT_NAME,
      createdAt: now,
      updatedAt: now,
      screens: [],
      ...(folderId ? { folderId } : {}),
    }
    setProjects((prev) => [project, ...prev])
    return project.id
  }, [])

  /**
   * A project built elsewhere, whole — today only `projectFromTemplate`
   * (lib/templates.ts), which hands over fresh ids. Refused if the id is taken:
   * this adds, it never replaces.
   */
  const addProject = useCallback((project: Project) => {
    setProjects((prev) => (prev.some((p) => p.id === project.id) ? prev : [project, ...prev]))
  }, [])

  const deleteProject = useCallback((id: string) => {
    // Tombstone rather than removal — see Project.deletedAt. Dropping the record
    // outright made deletions un-syncable: the next merge with a device that
    // still had the project simply brought it back.
    const now = Date.now()
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, deletedAt: now, updatedAt: now } : p)))
  }, [])

  const renameProject = useCallback((id: string, name: string) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name, updatedAt: Date.now() } : p)),
    )
  }, [])

  /**
   * Fix this project's design direction, or clear it back to the global one.
   *
   * The only writer. Every path that changes a direction — "make this screen my
   * DESIGN.md", a Muse run the user allowed to redefine it — comes through here,
   * so there is one place to look when a project's look changes and nobody
   * remembers asking.
   */
  const setProjectDesign = useCallback((id: string, markdown: string | null, sync?: DesignSync) => {
    const clean = markdown && markdown.trim() ? markdown : null
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p
        // A refresh that found nothing to change still has something to
        // remember: that this screen has been read.
        if ((p.design ?? null) === clean && !sync) return p
        const next = { ...p, updatedAt: Date.now() }
        if (sync) next.designSync = sync
        if (clean) next.design = clean
        else delete next.design
        // The product's name rides along with the document that carries it.
        // Done here rather than at each call site because this is the ONLY
        // place a project's design changes — derive, adopt, edit and clear all
        // funnel through it — so the name cannot drift from the document.
        //
        // A document with no `## Product` section leaves the previous name
        // alone rather than clearing it: older DESIGN.md files predate the
        // section, and losing a known name to a hand-edit that simply did not
        // mention it would be worse than keeping it.
        const derived = clean ? extractProductName(clean) : null
        if (derived) next.productName = derived
        else if (!clean) delete next.productName
        return next
      }),
    )
  }, [])

  const addScreen = useCallback((projectId: string, screen: Omit<Screen, 'x' | 'y'>, opts?: AddScreenOptions) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p
        // Placed against what is actually on the canvas, not against a count.
        const k = canvasScale(screen.page)
        const w = (typeof screen.w === 'number' ? screen.w : DEFAULT_W) * k
        const h = (typeof screen.h === 'number' ? screen.h : DEFAULT_H) * k
        const anchor = opts?.beside ? p.screens.find((s) => s.id === opts.beside) : undefined
        const at = anchor ? placeBeside(p.screens, anchor, w, h) : placeScreen(p.screens, w, h)
        const full: Screen = { ...screen, ...at }
        return { ...p, screens: [...p.screens, full], updatedAt: Date.now() }
      }),
    )
  }, [])

  const updateScreen = useCallback((projectId: string, screenId: string, patch: Partial<Screen>) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              screens: p.screens.map((s) => (s.id === screenId ? { ...s, ...patch } : s)),
              updatedAt: Date.now(),
            }
          : p,
      ),
    )
  }, [])

  const removeScreen = useCallback((projectId: string, screenId: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              screens: p.screens.filter((s) => s.id !== screenId),
              // If the pinned reference screen is deleted, un-pin it.
              referenceScreenId: p.referenceScreenId === screenId ? undefined : p.referenceScreenId,
              // So a copy that still has it does not hand it back (see `removedScreens`).
              removedScreens: { ...(p.removedScreens || {}), [screenId]: Date.now() },
              updatedAt: Date.now(),
            }
          : p,
      ),
    )
  }, [])

  /** Pin (or, with null, un-pin) a screen as the project's shared-layout reference. */
  const setReferenceScreen = useCallback((projectId: string, screenId: string | null) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, referenceScreenId: screenId || undefined, updatedAt: Date.now() }
          : p,
      ),
    )
  }, [])

  /** Switch Motion Ultra on for a project (with its picture count), or off with null. */
  const setProjectUltra = useCallback((projectId: string, ultra: ProjectUltra | null) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p
        if ((p.ultra?.count ?? null) === (ultra?.count ?? null) && !!p.ultra?.video === !!ultra?.video) return p
        const next = { ...p, updatedAt: Date.now() }
        if (ultra) next.ultra = { count: ultra.count === 6 ? 6 : 3, ...(ultra.video ? { video: true } : {}) }
        else delete next.ultra
        return next
      }),
    )
  }, [])

  /**
   * Put a project on another branch without touching its screens — what
   * "New branch" does: the working copy IS the new branch's starting point.
   */
  const setProjectBranch = useCallback((projectId: string, branch: string | null) => {
    const wanted = normalizeBranch(branch)
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p
        if ((normalizeBranch(p.branch) || MAIN_BRANCH) === (wanted || MAIN_BRANCH)) return p
        const next = { ...p, updatedAt: Date.now() }
        if (wanted && wanted !== MAIN_BRANCH) next.branch = wanted
        else delete next.branch
        return next
      }),
    )
  }, [])

  /**
   * Turn the working copy into a saved version — a restore, or the head of the
   * branch being switched to. The rules are `restoreProject`'s; the caller has
   * already saved what was there (`lib/versions.ts`).
   */
  const restoreProjectVersion = useCallback((projectId: string, version: VersionFull) => {
    setProjects((prev) => prev.map((p) => (p.id === projectId ? restoreProject(p, version) : p)))
  }, [])

  /** Replace a project's demo scenarios (an empty list clears them). */
  const setProjectScenarios = useCallback((projectId: string, scenarios: DemoScenario[]) => {
    const clean = normalizeScenarios(scenarios)
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p
        const next = { ...p, updatedAt: Date.now() }
        if (clean) next.scenarios = clean
        else delete next.scenarios
        return next
      }),
    )
  }, [])

  /** Switch the account's brand identity on or off for one project, and say which brand. */
  const setProjectUseBrand = useCallback((projectId: string, on: boolean, brandId?: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p
        if (!!p.useBrand === on && (brandId === undefined || p.brandId === brandId)) return p
        const next = { ...p, updatedAt: Date.now() }
        if (on) next.useBrand = true
        else delete next.useBrand
        if (brandId) next.brandId = brandId
        return next
      }),
    )
  }, [])

  /** Replace one project's rules (lib/rules.ts); nothing worth keeping removes them. */
  const setProjectRules = useCallback((projectId: string, rules: string | undefined) => {
    const clean = cleanRules(rules)
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || p.rules === clean) return p
        const next = { ...p, updatedAt: Date.now() }
        if (clean) next.rules = clean
        else delete next.rules
        return next
      }),
    )
  }, [])

  /** Put one project in Créatif, or back to Normal. */
  /** The project's audits (lib/projectAnalysis.ts); undefined forgets them. */
  const setProjectAnalysis = useCallback((projectId: string, analysis: ProjectAnalysis | undefined) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || p.analysis === analysis) return p
        const next = { ...p, updatedAt: Date.now() }
        if (analysis) next.analysis = analysis
        else delete next.analysis
        return next
      }),
    )
  }, [])

  const setProjectCreative = useCallback((projectId: string, on: boolean) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || !!p.creative === on) return p
        const next = { ...p, updatedAt: Date.now() }
        if (on) next.creative = true
        else delete next.creative
        return next
      }),
    )
  }, [])

  /** Libre on is the default: switching it on DELETES the field, off writes `false`. */
  const setProjectLibre = useCallback((projectId: string, on: boolean) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || (p.libre !== false) === on) return p
        const next = { ...p, updatedAt: Date.now() }
        if (on) delete next.libre
        else next.libre = false
        return next
      }),
    )
  }, [])

  /** Link a project to the template it edits, or (null) let it go. */
  const setProjectTemplateLink = useCallback((projectId: string, templateId: string | null) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || (p.templateId ?? null) === templateId) return p
        const next = { ...p, updatedAt: Date.now() }
        if (templateId) next.templateId = templateId
        else delete next.templateId
        return next
      }),
    )
  }, [])

  const setProjectCreations = useCallback((projectId: string, on: boolean) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId || !!p.creations === on) return p
        const next = { ...p, updatedAt: Date.now() }
        if (on) next.creations = true
        else delete next.creations
        return next
      }),
    )
  }, [])

  /** Add or replace one publication of a project, by id. */
  const setProjectPublication = useCallback((projectId: string, pub: Publication) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p
        const list = normalizePublications(upsertPublication(p.publications, pub))
        const next = { ...p, updatedAt: Date.now() }
        if (list) next.publications = list
        else delete next.publications
        return next
      }),
    )
  }, [])

  /** Replace the text a project is illustrating (undefined, or an empty text, clears it). */
  const setProjectIllustration = useCallback((projectId: string, illustration: ProjectIllustration | undefined) => {
    const clean = normalizeIllustration(illustration)
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p
        const next = { ...p, updatedAt: Date.now() }
        if (clean) next.illustration = clean
        else delete next.illustration
        return next
      }),
    )
  }, [])

  /** Replace a project's campaign brief (undefined, or nothing worth keeping, clears it). */
  const setProjectCampaign = useCallback((projectId: string, campaign: Campaign | undefined) => {
    const clean = normalizeCampaign(campaign)
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p
        const next = { ...p, updatedAt: Date.now() }
        if (clean) next.campaign = clean
        else delete next.campaign
        return next
      }),
    )
  }, [])

  return {
    projects,
    createProject,
    addProject,
    deleteProject,
    renameProject,
    folders,
    seedDefaultFolders,
    createFolder,
    moveFolder,
    moveProjects,
    deleteFolder,
    setProjectDesign,
    setProjectUltra,
    renameFolder,
    addScreen,
    updateScreen,
    removeScreen,
    setReferenceScreen,
    setProjectBranch,
    restoreProjectVersion,
    setProjectScenarios,
    setProjectCampaign,
    setProjectIllustration,
    setProjectPublication,
    setProjectUseBrand,
    setProjectCreative,
    setProjectCreations,
    setProjectLibre,
    setProjectTemplateLink,
    setProjectRules,
    setProjectAnalysis,
  }
}
