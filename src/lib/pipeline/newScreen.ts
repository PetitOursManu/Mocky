/**
 * A new screen, from a request to a finished component on the canvas.
 *
 * ── Why this is not in ProjectView any more ─────────────────────────────────
 *
 * It was a `useCallback` of a thousand lines, and that was fine while the
 * composer was the only door. The MCP server is a second one (plans/
 * mcp-serveur.md): a request arriving from Claude or ChatGPT has to run THIS
 * pipeline — the same direction, the same Muse, the same Motion Ultra, the same
 * planner — or every invariant those stages keep would need keeping twice. A
 * second pipeline written for the server would be a mirror of a thousand lines,
 * and this repository knows what its mirrors cost.
 *
 * So the stages live here, and everything the component used to touch directly
 * arrives through two arguments: `NewScreenRequest`, what the composer held when
 * "Générer" was pressed, and `NewScreenHooks`, where the run reports what it is
 * doing and writes what it made. ProjectView keeps the React state, the abort
 * controller and the error banner; a headless runner supplies the same hooks
 * without a composer behind them.
 *
 * The move was mechanical on purpose. Every comment below was written about
 * the code it sits on, and it still sits on it; what changed is how a stage
 * reaches the screen (`hooks.updateScreen` for `onUpdateScreen`), never what it
 * sends to a model. Checked by recording the provider's requests for the same
 * scenarios before and after the move: identical.
 */
import { projectRulesSection, rulesMuseLine } from '../rules'
import { characterSection } from '../characters'
import { CREATIVE_SECTION, CREATIVE_TEMPERATURE } from '../creative'
import { LIBRE_CAP } from '../libre'
import { askModel, creationsSection, inlineCreations, runCreationStage, type Creation } from '../creations/stage'
import { listCreations, renderInSandbox, saveCreation } from '../creations/browser'
import type { Settings } from '../settings'
import { buildDocumentInspirationReference, buildDocumentLayoutReference, buildIdentityReference, buildLayoutReference, deriveDesignSystem, detectComponentName, editComponent, generateComponent, readSiteContent, type GeneratedComponent } from '../generate'
import { deriveName, deriveProjectName, DEFAULT_PROJECT_NAME, newId, type Project, type Screen, type ScreenUltra } from '../project'
import { filmMedia } from '../screenMedia'
import { resolveDirection } from '../direction'
import { getPreset } from '../presets'
import { composerPageFormat, documentHint, documentPipeline, foldedSheet, ORNAMENTS_CAP, pickInspirations, pickLayoutModel, pickReference, type InspirationTemplate } from '../documentMode'
import { documentSequenceSection } from '../docSequence'
import type { FoldId } from '../folds'
import { brandMuseLine, brandSection, type BrandIdentity } from '../brand'
import type { ScreenPublication } from '../publication'
import type { PageFormatId } from '../pageFormats'
import { checkLegibility } from '../capture'
import { selectCapabilities, resolveCapabilities, capabilitiesFor } from '../capabilities/select'
import type { Capability } from '../capabilities/types'
import { planScreen, planToPromptSection, inferMode, modeToPromptSection } from '../plan'
import { runStoryboard, type UltraImageCount } from '../ultra/storyboard'
import { generateUltraImages } from '../ultra/images'
import { buildUltraPreamble } from '../ultra/preamble'
import { missingUltraImages, ultraMotionCount, ULTRA_BUDGET } from '../ultra/check'
import { filmSectionOf, plugFilmIntoSlot } from '../ultra/filmSlot'
import type { ScreenCampaign } from '../campaign'
import { buildReuseSection, projectPictures } from '../projectPictures'
import { screenThemeBriefLine, themeFolds, withScreenTheme, type ScreenThemeId } from '../screenThemes'
import { buildSiteReferenceSection, buildSitePicturesSection, parseSitePictures, siteLanguage, type SiteRefMode } from '../siteReference'
import { buildDocumentReferenceSection, documentDossierLine, type SiteDoc } from '../documentSource'
import { findSitePictures, type SitePictureFound } from '../sitePictures'
import {
  buildDocumentPictureSection,
  documentPictureSource,
  documentPictureWant,
  findDocumentPicture,
  imageGenerationAvailable,
  type DocumentImageChoice,
} from '../documentPictures'
import { cleanQuery, createStockFinder, judgeStockCandidates, photoReferenceNote, pickStockSlotImages, stockQuery, PHOTO_REFERENCES_MAX, type ImageSource, type StockCandidate } from '../stockImages'
import {
  runMuseDossier,
  generateSlotImages,
  buildMusePreamble,
  parseUrls,
  MUSE_LOOK_FAILED,
  cleanRead,
  siteName,
  withRead,
  type MuseRead,
  absoluteUrl,
  checkVision,
  filmToScrollSequence,
  generateScrollVideo,
  buildVideoPrompt,
  describeUserMedia,
  imageAsDataUrl,
  buildInspirationPrompt,
  INSPIRATION_NEGATIVE,
  padImageryPlan,
  type MuseConfig,
  type MuseDossier,
  type MuseResult,
  type MuseImageMode,
  type MusePreambleImages,
  type GeneratedSlotImage,
  type GeneratedVideo,
  type MuseVideoAvailability,
} from '../muse'
import { buildDesignPreamble, extractDesignColors } from '../design'
import { imageUrl, listLibrary, pinInserts, pinInspires, type LibraryImage, type PinnedImage } from '../imageLibrary'
import { importStock, stockVideoCandidates, videoBase, type PinnedVideo } from '../videoLibrary'
import type { MotionKindOffer } from '../video/client'
import type { FreePicture } from '../video/free'
import { makePageFilm } from '../video/cinema'
import { makeWrittenFilm } from '../video/filmBrief'
import { withAnimations } from '../animations'
import { readLinkedReferences } from '../linkedImage'
import { lintSlop } from '../lint'
import { buildProvidedPicturesSection, type ProvidedPicture } from '../providedPictures'
import { buildBriefMediaSection, extractBriefMedia } from '../briefMedia'
import { currentUsageRun, setUsageRun } from '../proxy'
import { briefFixInstruction, briefImageCount, interactUnused, missingBriefImages } from '../briefCheck'
import type { TranslationKey } from '../../i18n'
import { VISUAL_THEME, VISUALS_CAP, visualAskedSection, VISUAL_CREATIVE_SECTION, VISUAL_ON_PAGE_SECTION, VISUAL_PLAY_ON_PAGE_SECTION, VISUAL_PLAY_SECTION, requestAsksForPlay, requestAsksForVisual, screenDrawsVisuals, themeDrawsVisuals, type VisualFamily } from '../visuals/families'
import { checkVisualDecor, checkVisualFigures, checkVisualPlay, enforceChosenFamily } from '../visuals/check'
import { PLACE_CAP, PLACE_COMPONENT, drawsPlace, placeQueryIn, placeSection, resolvePlaceForRun, type PlaceForRun } from '../places'
import { POPUP_CHOSEN_SECTION, visualPageNote, type DrawingChoice } from '../visuals/drawings'
import { offeredOn, stillDocumentNotice, stillDocumentSection, webOnlyAsked, type UsageSubject } from '../visuals/usage'
import { FIGURE_CAP, drawsFigure, figureSection, requestAsksForFigure, withoutFigureWords } from '../figures'
import { chosenFamilySection } from '../visuals/choose'
import { setVisualDirection, visualPaletteOf } from '../visuals/read'
import { parseColors, readRadius } from '../designTokens'
import { parseDesignSpec } from '../designSpec'

/** One sentence on the inspiration sites of a run: which were read, and why the others were not. */
export function museReadsNotice(reads: MuseRead[], t: NewScreenHooks['t']): string {
  if (!reads.length) return ''
  // Two pages of one gallery are one name, and a site one of whose pages was read was read.
  const bySite = new Map<string, MuseRead>()
  for (const r of reads) {
    const seen = bySite.get(siteName(r.url))
    if (!seen || seen.state === 'failed') bySite.set(siteName(r.url), r)
  }
  const ok = [...bySite.values()].filter((r) => r.state === 'read' || r.state === 'seen')
  const failed = [...bySite.values()].filter((r) => r.state === 'failed')
  return [
    ok.length
      ? t('project.museReadOk', { list: ok.map((r) => (r.state === 'seen' ? t('project.museReadSeen', { site: siteName(r.url) }) : siteName(r.url))).join(', ') })
      : '',
    failed.length
      ? t('project.museReadFailed', { list: failed.map((r) => `${siteName(r.url)} (${t(`muse.readFailure.${r.reason ?? 'unreachable'}`)})`).join(', ') })
      : '',
  ]
    .filter(Boolean)
    .join(' ')
}

/** What the run is busy with, for the composer's progress line. */
export type NewScreenPhase = 'planning' | 'generating' | 'muse' | 'design' | 'ultra' | 'site' | 'sitePictures' | 'docPicture'

/** Site screenshots attached to the request, already cut into parts. */
export interface SiteRun {
  mode: SiteRefMode
  /** How many parts each screenshot was cut into, in order. */
  groups: number[]
  parts: string[]
  /**
   * The attachment is a DOCUMENT (lib/documentSource.ts): the new screen is a
   * document in the file's page format, and the prompt is the document's.
   */
  doc?: SiteDoc
}

/**
 * Everything the composer held when "Générer" was pressed.
 *
 * Read ONCE, at the press: the run outlives the render that started it, and a
 * value changed in the composer meanwhile belongs to the next run.
 */
export interface NewScreenRequest {
  /** The request in words — the default sentence when screenshots stand in for it. */
  text: string
  settings: Settings
  project: Project
  /** The project's screens at the press (its identity reference, its first-screen naming). */
  screens: Screen[]
  /**
   * A DOCUMENT made as a new instance of one already in the project: its
   * composition is copied, only the content changes (`pickLayoutModel`,
   * `buildDocumentLayoutReference`). Asked for by a project started from a
   * template through the MCP server; absent, nothing changes.
   */
  followLayout?: boolean
  /**
   * Saved templates given as EXAMPLES of the series (MCP `inspiration_ids`): a
   * document of the same family, never a copy of one of them. A layout model
   * (`followLayout`) wins over them when both apply.
   */
  inspirations?: InspirationTemplate[]
  /** Pictures for the model, annotations FIRST: their numbers are the ones the user wrote. */
  images: string[]
  /** How many of `images` are annotations — the site section counts its own from after them. */
  annotationCount: number
  site: SiteRun | null
  /** The global DESIGN.md, when it is active. */
  globalMd?: string
  presetId: string
  themeId: ScreenThemeId | null
  pageFormatId: PageFormatId | null
  /**
   * The composer's fold for a type that offers folds (lib/folds.ts): the size
   * becomes its landscape sheet, cut into panels. Absent or null — every run of
   * a type without folds, and every run before folds — is a flat sheet, and the
   * request builds the prompt it always built.
   */
  foldId?: FoldId | null
  redesign: boolean
  museConfig: MuseConfig
  /** null while unknown — Muse then runs and degrades if the server says no (M3). */
  museAvail: boolean | null
  museVision: boolean | null
  pinnedImages: PinnedImage[]
  pinnedVideo: PinnedVideo | null | undefined
  videoAvail: MuseVideoAvailability | null
  /**
   * `freeScene`: this account may have films of its pages made — the opening and
   * the video background (`lib/video/cinema.ts`), which are free scenes.
   */
  motionAvail: { available: boolean; kinds: MotionKindOffer[]; threeD?: boolean; freeScene?: boolean; ultraFilm?: boolean } | null
  /** The project's Motion Ultra setting, unpaused and allowed for this account. */
  ultraActive: boolean
  ultraCount: number
  /** The composer's "Images" choice, after what the server allows. */
  effectiveImageSource: ImageSource
  /**
   * The composer's "Aucune": no new picture, generated or found, outside Motion
   * Ultra (which makes its own series). Absent means pictures are on, which is
   * what every caller but the composer wants.
   */
  picturesOff?: boolean
  /** A document's own picture choice, after what the server allows. */
  docPictureSource: ImageSource | null
  docImageChoice: DocumentImageChoice
  /** Whether picture generation exists here; null until the server has said. */
  imageGenOk: boolean | null
  stockImagesUsable: boolean
  /**
   * Pictures the requester supplied, already in the account's library — an
   * assistant's choice through MCP (lib/providedPictures.ts). Absent from every
   * composer run, which therefore builds the prompt it always built (X5).
   */
  providedPictures?: ProvidedPicture[]
  /** What a document's own picture should show, said by the requester; absent, it is read from the request. */
  pictureSubject?: string
  /**
   * Who writes the code. Absent — every composer run — Mocky's own model, by
   * `generateComponent`. The MCP "client" engine passes one that hands the
   * same two turns to the assistant's model and waits for its answer: every
   * stage before and after stays this function's, so the screen it writes is
   * prepared, checked and kept exactly as Mocky's would be (X5).
   */
  writer?: ScreenWriter
  /**
   * The composer's "Parcours": the screen is part of a working prototype, so
   * the flow kit is in scope with its rules (snippets/Flow.ts). Absent — the
   * MCP runner, and the composer with the switch off — builds the prompt it
   * always built.
   */
  flows?: boolean
  /**
   * The composer's "Schémas" (or Auto's answer for it): the request's facts are
   * to be SHOWN as diagrams, whatever words it used. The same as a request that
   * says "schéma" in so many words; absent, the words alone decide, as before.
   */
  diagrams?: boolean
  /**
   * The diagram family the PERSON chose before the run (G6, lib/visuals/choose.ts):
   * the page's diagram is drawn with it, and `enforceChosenFamily` puts it back
   * if the model wrote another. Absent, the model picks as before.
   */
  visualFamily?: VisualFamily
  /**
   * The drawing the PERSON chose in the picker (lib/visuals/drawings.ts): a
   * diagram of the catalogue, a diagram to operate, a technical figure, a
   * pop-up card or a neighbourhood plan. It is then the run's ONE drawing — the
   * request's words are not read for another. Absent: the words decide, as
   * they did before the window offered these (an assistant, Schémas off).
   */
  drawing?: DrawingChoice
  /** A companion screen's place in the flow (`companionSection`), appended to the plan. */
  flowContext?: string
  /** The route this screen answers to, for a companion screen. */
  route?: string
  /** The screen's name, when the caller knows a better one than the request cut short. */
  name?: string
  /**
   * A campaign piece's place in the campaign (`campaignSection` in
   * lib/campaign.ts), appended to the plan like `flowContext`. Absent on every
   * other run, which builds the prompt it always built.
   */
  campaignContext?: string
  /** What a campaign piece records about itself: its format and the facts it is written with. */
  campaign?: ScreenCampaign
  /** The digest of the text block this visual illustrates (lib/visuals/textBlocks.ts). */
  illustrates?: string
  /**
   * A publication sheet's place in its magazine or book (`publicationSection`
   * in lib/publication.ts), appended to the plan like `campaignContext`.
   */
  publicationContext?: string
  /**
   * The publication this sheet belongs to. Its `direction` stands where the
   * project's would (absent on the first sheet, whose Muse dossier then WINS
   * and becomes the publication's), and nothing this run decides is written to
   * the project's own direction: the outcome carries it back instead.
   */
  publication?: { direction?: string; record: ScreenPublication }
  /**
   * The account's brand identity, when the project uses it (`Project.useBrand`,
   * lib/brand.ts): its section goes AFTER the direction, so the brand's own
   * colours and logo win, and Muse is told it before it writes a dossier.
   * Absent — every project that did not switch it on — builds the prompt it
   * always built.
   */
  brand?: BrandIdentity
  /**
   * The project is in Créatif (`Project.creative`, lib/creative.ts). Ignored on
   * a reproduction, where fidelity to the screenshot is the whole request.
   * Absent — every project left on Normal — builds the request it always built.
   */
  creative?: boolean
  /**
   * Make what the kit lacks first (lib/creations). On by default — the user's
   * decision of 2026-11-29 removed the switch; `false` is the one way out.
   */
  creations?: boolean
  /**
   * Libre mode (lib/libre.ts, ADR 002): the model may write its own styles,
   * keyframes, SVG and canvas. The caller decides it (`libreActive`: the
   * account's access and the project's switch); absent — every account off the
   * administrator's list — builds the request it always built (L1).
   */
  libre?: boolean
}

/** Everything `generateComponent` would have been given, for a writer that is not Mocky's model. */
export interface ScreenWriterInput {
  text: string
  extraSystem: string | undefined
  caps: Capability[]
  capIds: string[]
  planSection: string | undefined
  /** The frame the screen is drawn in, for a writer that renders to check its work. */
  frame: { w: number; h: number }
}
export type ScreenWriter = (input: ScreenWriterInput) => Promise<GeneratedComponent>

/** A list updated either with a value or from the previous one, like a React setter. */
type ListUpdate<T> = T[] | ((prev: T[]) => T[])

/**
 * Where a run reports and writes. ProjectView backs these with its state; a
 * caller with no composer can make most of them no-ops — what it cannot skip
 * is `addScreen`, `updateScreen` and `currentScreens`, which ARE the project.
 */
export interface NewScreenHooks {
  signal: AbortSignal
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
  setPhase(phase: NewScreenPhase | null): void
  setMuseStage(label: string | null): void
  setUltraStage(label: string | null): void
  /** A sentence about this run that replaces what was said before. */
  replaceNotice(line: string): void
  /** A sentence added after what was already said. */
  notice(line: string): void
  setMuseResult(result: MuseResult | null): void
  /** What becomes of each inspiration site, as it is read. Optional: only a caller with somewhere to draw it needs it. */
  setMuseReads?(reads: MuseRead[]): void
  setMuseImages(update: ListUpdate<GeneratedSlotImage>): void
  /** `stock`: no free photo suited — not a provider failure, so the panel says so. */
  setMuseImageError(message: string | null, kind?: 'stock'): void
  setImageGenOk(ok: boolean): void
  /** Placed by the canvas, which is why it carries no position. */
  addScreen(screen: Omit<Screen, 'x' | 'y'>): void
  updateScreen(id: string, patch: Partial<Screen>): void
  removeScreen(id: string): void
  /** The project's screens NOW — a long run must not write over a newer state with an old one. */
  currentScreens(): Screen[]
  renameProject(name: string): void
  setDesign(markdown: string): void
  /** The site reading behind a screen, kept for its later edits. */
  rememberSiteRef(screenId: string, ref: SiteRun & { content: string | null; pictures: string }): void
  /** The screen exists and the model is about to write it. */
  screenStarted(screenId: string): void
  /** The model has finished writing it; what follows is checks and the film. */
  screenWritten(screenId: string): void
  /** Motion Ultra's film is being made for this screen. */
  motionStage(screenId: string, label: string): void
  motionStageDone(): void
  /**
   * Take Motion Ultra's film OUT of the run: the screen is finished for the
   * person as soon as its page is, and the film — a composition and minutes of
   * render — is made after, the section showing that it is coming. Given the
   * task, the caller runs it with a signal of its own. Absent (the MCP runner,
   * whose job ends when the film does), the run waits for it as it always did.
   */
  deferFilm?(task: (signal: AbortSignal) => Promise<void>): void
  /** A deferred film's progress for one screen, shown IN its slot; null when it is over. */
  filmPending?(screenId: string, label: string | null): void
}

export interface NewScreenOutcome {
  screenId: string
  /**
   * The code the screen was written with. The caller's own copy of the screens
   * is a render behind the moment this returns — the last `updateScreen` has
   * not been drawn yet — so a stage that reads the code next (the flow's
   * companion screens) takes it from here.
   */
  code?: string
  /** What the error banner should say, when something about the result needs saying. */
  error?: string
  /** Set when `error` is the placeholder-text advisory, which the polish path reads back. */
  slop?: string
  /**
   * The direction this screen was generated under — on a publication's first
   * sheet, the one the rest of the publication will follow.
   */
  direction?: string
  /** The trace of this run on the server (`GET /api/runs/:id`): its calls, timings and tokens. */
  runId?: string
}

export function joinSystem(parts: Array<string | undefined>): string | undefined {
  const joined = parts.filter(Boolean).join('\n\n')
  return joined || undefined
}

/**
 * The reference a new screen borrows from the project — a layout when one is
 * pinned (or the screens share a form), an identity otherwise. See
 * `pickReference` for which screen and why.
 */
export function identityOrLayoutReference(
  screens: Screen[],
  pinnedId: string | undefined,
  excludeId: string | undefined,
  forDocument: boolean,
): string | undefined {
  const ref = pickReference(screens, { pinnedId, excludeId, document: forDocument })
  if (!ref) return undefined
  return ref.kind === 'layout' ? buildLayoutReference(ref.screen.code) : buildIdentityReference(ref.screen.code)
}

/**
 * Run the whole pipeline for one new screen.
 *
 * Throws what the stages throw — an abort included, as an AbortError — and
 * cleans up after itself first: a screen that was added but never received a
 * character is removed, while one with code in it is kept as the work it is.
 */
/**
 * Every model call of one new screen carries one run id (`x-mocky-run`), so
 * the server can answer "what did this prompt cost" — calls, seconds, tokens
 * (plans/sites-interactifs.md, §6). The id is released when the run ends,
 * whatever way it ends.
 */
export async function runNewScreen(req: NewScreenRequest, hooks: NewScreenHooks): Promise<NewScreenOutcome> {
  const runId = newRunId()
  setUsageRun(runId)
  try {
    const out = await runNewScreenStages(req, hooks)
    try {
      ;(globalThis as { __mockyLastRun?: string }).__mockyLastRun = runId
    } catch {
      /* not a browser */
    }
    return { ...out, runId }
  } finally {
    if (currentUsageRun() === runId) setUsageRun(null)
  }
}

function newRunId(): string {
  const rnd = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '') : Math.random().toString(36).slice(2) + Date.now().toString(36)
  return `run_${rnd.slice(0, 24)}`
}

async function runNewScreenStages(req: NewScreenRequest, hooks: NewScreenHooks): Promise<NewScreenOutcome> {
  const {
    text,
    settings,
    project,
    images,
    site,
    globalMd,
    presetId,
    themeId,
    pageFormatId,
    museConfig,
    museAvail,
    museVision,
    pinnedImages,
    pinnedVideo,
    videoAvail,
    motionAvail,
    ultraActive,
    effectiveImageSource,
    docPictureSource,
    docImageChoice,
    imageGenOk,
    stockImagesUsable,
  } = req
  const ultraCount = req.ultraCount as UltraImageCount
  const { signal, t } = hooks
  /** On a new screen, screenshots come with an intent (lib/siteReference.ts). */
  const siteNew = !!site
  /** A reproduction takes the look from the screenshots, so nothing else may supply one. */
  const reproducing = siteNew && site.mode === 'reproduce'
  const creative = !!req.creative && !reproducing
  const redesigning = req.redesign
  /** The site's section, or the document's (lib/documentSource.ts): never both, never merged. */
  const referenceSection = (content?: string | null) =>
    site?.doc
      ? buildDocumentReferenceSection(site.mode, site.doc, site.groups, req.annotationCount + 1, content)
      : buildSiteReferenceSection(site!.mode, site!.groups, req.annotationCount + 1, content)
  let siteSection = siteNew ? referenceSection() : undefined
  /**
   * The free-photo finder for this run, when the composer says "Images: free".
   *
   * Vision is what makes it choose well (the judge looks at the thumbnails),
   * so it is asked for here if Muse did not already probe it: Motion Ultra
   * can run without Muse, and then nobody had. The answer is cached server
   * side, so asking again costs a round trip at most.
   */
  const stockFinder = async (ultra?: number) => {
    const vision = museVision ?? (await checkVision(signal)).vision
    return createStockFinder({
      project: project.id,
      settings,
      vision: vision === true,
      brief: text,
      ultra,
      signal,
    })
  }
  /** The screen this run created, if any — so a failure can clean it up. */
  let newScreenId: string | null = null
  try {
    // Create a new screen using the selected format preset.
    const preset = getPreset(presetId)
    /*
     * The screen type rides on the form-factor hint, so it reaches every
     * stage the hint does — the preamble (and Muse's), the planner, the
     * storyboard. Not on a reproduction: the screenshot is the brief, and a
     * type's structure would argue with the structure it shows. No type,
     * and this IS `preset.hint`, byte for byte.
     */
    const runTheme = reproducing ? null : themeId
    /*
     * A DOCUMENT type makes a document: its page format, its page hint in
     * place of the preset's, and every stage decision in one place
     * (`documentPipeline`). No document type, and `pipe` changes nothing —
     * `formHint` is the line it always was.
     */
    // A document attached is reproduced or redesigned in ITS format, whatever
    // the composer shows (lib/documentSource.ts says why).
    const chosenPage = site?.doc ? site.doc.page : composerPageFormat(runTheme, pageFormatId)
    /*
     * A fold turns the chosen size into the sheet it is printed on (its
     * landscape twin) and travels with the page hint; only a type that offers
     * folds takes one, and a fold the size cannot take is dropped rather than
     * drawn as a guess (`foldedSheet`).
     */
    const folded = chosenPage && req.foldId && themeFolds(runTheme) ? foldedSheet(chosenPage, req.foldId) : null
    const runPage = folded ? folded.page : chosenPage
    const runFold = folded?.fold
    const pipe = documentPipeline(runPage)
    /*
     * The document's picture source for THIS run. A remembered "Générée"
     * cannot be honoured until the server has said whether generation
     * exists here, and a run started before that answer went ahead with no
     * picture and no word about it. So a pending answer is awaited, once.
     */
    let runDocPicture = docPictureSource
    if (pipe.document && docImageChoice === 'ai' && imageGenOk === null) {
      const ok = await imageGenerationAvailable(signal).catch(() => false)
      hooks.setImageGenOk(ok)
      runDocPicture = documentPictureSource(docImageChoice, { generation: ok, stock: stockImagesUsable })
    }
    /*
     * Where a document's pictures come from: its OWN choice, for every path
     * that makes one. On a document the composer shows that choice INSTEAD
     * of the general Images control, so the general one is invisible there —
     * and "Sans image" beside a Muse hero or redesigned-site pictures being
     * generated from the hidden setting was a paid picture the screen said
     * would not happen. Muse still writes its dossier (palette, type); only
     * its pictures follow the document's choice.
     */
    const museImageSource: ImageSource = pipe.document && runDocPicture ? runDocPicture : effectiveImageSource
    /*
     * And whether this run may add a picture at all. A document answers with
     * its own choice; anything else with the composer's "Aucune", which
     * switches off every NEW picture outside Motion Ultra — Muse's, a site's
     * replaced ones — and leaves the project's existing pictures on offer.
     */
    /*
     * Pictures the brief imposes by address (lib/briefMedia.ts) are the page's
     * pictures: Muse's page pictures, its mood plate, a site's replacements and
     * a Motion Ultra series would be paid for and then compete with them for the
     * same slots (cahier, "les illustrations imposées gardent la priorité").
     * Read here, before any of those stages, with no model.
     */
    const briefImposesPictures = !reproducing && !pipe.document && briefImageCount(extractBriefMedia(text)) > 0
    const picturesAllowed = pipe.document ? runDocPicture !== null : !req.picturesOff && !briefImposesPictures
    const pictureSource: ImageSource = pipe.document && runDocPicture ? runDocPicture : effectiveImageSource
    const formHint = withScreenTheme(pipe.format ? documentHint(pipe.format, runFold) : preset.hint, runTheme)
    /** Motion Ultra for THIS run: the project's setting, unless the screen is a document. */
    const runUltra = ultraActive && pipe.motionUltra
    if (ultraActive && !runUltra) hooks.replaceNotice(t('project.docUltraSkipped'))
    const frameW = pipe.frame?.w ?? preset.w
    const frameH = pipe.frame?.h ?? preset.h
    // With site screenshots, the site's own brand is the identity to carry,
    // not the one an earlier screen invented. A PINNED layout still holds on
    // a redesign — pinning is the user's own statement — and never on a
    // reproduction, whose chrome is the screenshot's.
    const layoutModel = req.followLayout && pipe.document && !siteNew ? pickLayoutModel(req.screens, { page: runPage, theme: runTheme }) : undefined
    const examples = !layoutModel && req.inspirations?.length && pipe.document && !siteNew ? pickInspirations(req.inspirations, { page: runPage, theme: runTheme }) : []
    const referencePreamble = layoutModel
      ? buildDocumentLayoutReference(layoutModel.screen.code, layoutModel.sameFormat)
      : examples.length
      ? buildDocumentInspirationReference(examples)
      : !siteNew
      ? identityOrLayoutReference(req.screens, project.referenceScreenId, undefined, pipe.document)
      : !reproducing && project.referenceScreenId
        ? identityOrLayoutReference(req.screens, project.referenceScreenId, undefined, pipe.document)
        : undefined

    // --- Muse: build a Design Dossier + hero image. The dossier is a
    // CANDIDATE direction, not the authority it once was — see the
    // resolveDirection call below. Muse must never block generation (M3),
    // and when OFF the path below is byte-identical to pre-Muse Mocky (M1).
    /** The Motion kinds this account can render right now — empty when it cannot. */
    const motionKindIds = motionAvail?.available ? motionAvail.kinds.map((k) => k.id) : []
    let musePreamble: string | undefined
    let museMarkdown: string | undefined
    /** Whether Muse got far enough to have something to say. */
    let museRan = false
    /** This run's dossier — kept for its palette and its imagery plan. */
    let museDossier: MuseDossier | undefined
    /** The images this run ended up with, pinned or generated. */
    let museImgs: GeneratedSlotImage[] = []
    /** Art-direction reference sent to a vision model ("inspiration" mode). */
    let museVisionRef: string | undefined
    /** A picture linked in Muse's Inspiration field, as a data URL, when the model can look at it. */
    let museLinkRef: string | undefined
    /** Whether the dossier was written from such a picture — it then outranks the project's direction. */
    let museLinkUsed = false
    /** Whether the reference the generation is shown is that picture, rather than a library pick or the plate. */
    let museRefIsLink = false
    /**
     * Thumbnails of the free photos this run FOUND, shown to the model that
     * writes the page so it designs around them (`photoReferenceNote`).
     * Only filled when a vision model chose them — the thumbnails exist
     * because it looked.
     */
    let photoRefs: string[] = []
    /** Library hash of the image backing this screen, shown on the canvas. */
    let museImageHash: string | undefined
    /** The scroll sequence, when one was asked for and produced. */
    let museVideo: GeneratedVideo | null = null
    /** Muse's Vidéo · Motion was asked for: a film of the page's photographs, made once they are. */
    let motionFilm = false
    /** Muse's Vidéo · Motion Ultra (`videoCreative`): an entirely drawn film, at the same moment. */
    let creativeFilm = false
    // A clip pinned before the administrator closed video to this account
    // is not used: the pin lives in the browser, the permission on the
    // server, and the server's answer is the one that holds. Nor on a
    // document: a scroll sequence scrubs on a scroll a page does not have.
    const runPin =
      pipe.scrollVideo &&
      pinnedVideo &&
      (!videoAvail?.access || videoAvail.access.generate || videoAvail.access.stock)
        ? pinnedVideo
        : null
    /*
     * The person's own pictures, split by what they ticked them for in the
     * library: the page, a mood reference, or both. A model without vision
     * cannot look at a reference, so on one the references are dropped for
     * THIS run — a picture ticked for both still goes in the page.
     */
    const insertPins = pinnedImages.filter(pinInserts)
    const inspirePins = museVision === false ? [] : pinnedImages.filter(pinInspires)
    /** What the prompt is told this run's pictures are for; settled with them below. */
    let museImageUse: MusePreambleImages = 'content'
    /** What the screen records about its card picture (`Screen.imageRole`). */
    let museImageRole: MuseImageMode = 'content'
    /*
     * A redesign reads the site's CONTENT first — brand, navigation, sections,
     * copy — as words. Without it Muse wrote its dossier from "Refonte
     * graphique de ce site" alone, invented a product to go with it, and its
     * preamble made that invention authoritative: the first real test came
     * back as an unrelated site. With it, the dossier is about the site that
     * exists, and the page gets the copy in words as well as in pixels.
     *
     * A reproduction reads too, for the list of the site's PICTURES the
     * reading also returns: each gets a replacement below.
     */
    let siteContent: string | null = null
    if (siteNew) {
      hooks.setPhase('site')
      siteContent = await readSiteContent(settings, site.parts, signal)
      siteSection = referenceSection(siteContent)
    }
    /** Muse would write about a product it cannot see: not without the reading. */
    const museBlind = siteNew && !reproducing && !siteContent
    if (museBlind && museConfig.enabled && museAvail !== false) hooks.replaceNotice(t('project.siteMuseSkipped'))
    const siteLang = siteLanguage(siteContent)
    const museBriefBase = siteContent
      ? `${text}\n\n${site?.doc ? documentDossierLine(site.doc) : "The existing site to REDESIGN, as read from the user's screenshots. Its brand, content and copy are to be KEPT; only its visual design is to be reinvented."}${siteLang ? ` All copy stays in ${siteLang}.` : ''}\n\n${siteContent}`
      : text
    // The dossier is told WHAT it is dressing — a dashboard wants no hero
    // photograph — and nothing more: the layout is the page's business.
    const museThemeLine = screenThemeBriefLine(runTheme)
    const museBrief = [museBriefBase, museThemeLine, req.brand ? brandMuseLine(req.brand) : undefined, rulesMuseLine(req.project.rules) || undefined].filter(Boolean).join('\n\n')
    // A reproduction's direction is the screenshot: a dossier would be a
    // second, contradicting one, and a paid call to write it.
    // A visual is a diagram in the project's direction: a dossier would plan
    // sections and pictures it never draws, and cost a call to write them.
    const museForVisual = runTheme !== VISUAL_THEME
    if (!museForVisual && museConfig.enabled && museAvail !== false) hooks.replaceNotice(t('visuals.museSkipped'))
    if (museConfig.enabled && museAvail !== false && !reproducing && !museBlind && museForVisual) {
      try {
        hooks.setMuseResult(null)
        hooks.setMuseReads?.([])
        hooks.setMuseImages([])
        hooks.setMuseImageError(null)
        hooks.setPhase('muse')

        /*
         * The user's own media, described BEFORE the dossier is written.
         *
         * This is the difference between a screen that merely contains the
         * user's picture and one that was designed around it: the dossier
         * writes the palette, and until now it wrote it blind. A chosen
         * sequence wins over a pinned image — it is the hero, and the whole
         * page is built on top of it.
         *
         * Best-effort throughout. No media, an unreadable file, a model
         * without vision: Muse runs exactly as it did before.
         */
        let userMedia = null
        // A reference first: it was chosen to be designed from, which is
        // exactly what this description is for.
        const mediaPin = inspirePins[0] ?? insertPins[0]
        const mediaSource = runPin
          ? { url: absoluteUrl(runPin.poster), kind: 'video' as const }
          : mediaPin
            ? { url: absoluteUrl(mediaPin.url), kind: 'image' as const }
            : null
        if (mediaSource) {
          hooks.setMuseStage(t('project.museStageMedia'))
          userMedia = await describeUserMedia(mediaSource.url, mediaSource.kind, {
            vision: museVision,
            signal: signal,
          })
          if (userMedia && runPin?.drive === 'pointer') userMedia = { ...userMedia, drive: 'pointer' as const }
        }

        /*
         * A PICTURE linked in the Inspiration field (lib/linkedImage.ts). The
         * page fetcher read it as an empty page and the screen followed nothing
         * the person had shown; it is the look to be inspired by, so the dossier
         * gets it as its REFERENCE and the generation is shown it as a mood
         * reference — never placed, and the screen type stays the person's.
         * Vision is asked for here if nobody has yet: without it the dossier
         * gets the palette alone, and the person is told so.
         */
        const linked = await readLinkedReferences(parseUrls(museConfig.urls), { signal })
        for (const key of linked.notices) hooks.notice(t(key))
        let linkReference = null
        if (linked.picture) {
          hooks.setMuseStage(t('project.museStageMedia'))
          const vision = museVision ?? (await checkVision(signal)).vision
          linkReference = await describeUserMedia(linked.picture.dataUrl, 'image', { vision, signal, reference: true })
          if (!linkReference) hooks.notice(t('project.museLinkUnreadable'))
          else if (vision !== true) hooks.notice(t('project.museLinkNoVision'))
          else museLinkRef = linked.picture.dataUrl
        }

        let reads: MuseRead[] = []
        hooks.setMuseStage(t('project.museStageDossier'))
        const res = await runMuseDossier(museBrief, {
          language: siteLang,
          urls: linked.pages,
          projectName: project.name,
          userMedia,
          reference: linkReference,
          // With Muse on, the dossier plans the picture and the document's own
          // search never runs: the requester's subject has to reach it.
          pictureSubject: req.pictureSubject?.trim() || undefined,
          ...(creative ? { creative: true } : {}),
          // No question about films: none is made on its own any more (see
          // the note where the screen's 3D is read, after generation).
          onEvent: (e) => {
            if (e.type === 'read') {
              reads = withRead(reads, e.read)
              hooks.setMuseReads?.(reads)
              if (e.read.state === 'reading') hooks.setMuseStage(t('project.museStageReading', { site: siteName(e.read.url) }))
            } else if (e.stage === 'distilling') hooks.setMuseStage(t('project.museStageDistilling'))
            else if (e.stage === 'dossier' || e.stage === 'refining') hooks.setMuseStage(t('project.museStageDossier'))
          },
          signal: signal,
        })
        hooks.setMuseResult(res)
        // Said where the run is followed, not only in Muse's panel: whether the
        // sites were read is the first thing to know about a page "inspired" by them.
        reads = (res.reads ?? reads).map(cleanRead).filter((r): r is MuseRead => !!r)
        hooks.setMuseReads?.(reads)
        const readLine = museReadsNotice(reads, t)
        if (readLine) hooks.notice(readLine)
        museLinkUsed = !!linkReference
        // Only when the generation will see the picture: the sentences say it
        // follows the picture, and without vision `museLinkNoVision` already
        // said what is left — the colours.
        if (linkReference && museLinkRef) {
          // Said in the composer, not only in the panel's last line: this is the
          // run where the person will look at the screen and see their picture
          // nowhere, and the reason was a notice nobody opened.
          if (res.source === 'fallback') hooks.notice(t('project.museLinkFallback'))
          else if (res.notices?.some((n) => n.includes(MUSE_LOOK_FAILED))) hooks.notice(t('project.museLinkDossierBlind'))
        }
        /*
         * As many page slots as the person asked for. The dossier plans the
         * pictures it thinks the page wants — usually a hero and a couple of
         * others — and a count above that reuses its subjects from another
         * angle rather than inventing one it did not plan.
         */
        const wanted = museConfig.contentImages
        const plan = padImageryPlan(res.dossier.imageryPlan || [], wanted ?? 0)
        // Library pictures ticked "in the project" (possibly from other
        // projects) fill the first slots BEFORE any new generation (§4.3). URLs
        // must be absolute for the null-origin preview iframe (M6).
        const pins: GeneratedSlotImage[] = insertPins.map((p, i) => ({
          slot: plan[i]?.slot || plan[i]?.id || `image-${i + 1}`,
          id: plan[i]?.id || `pin-${i + 1}`,
          url: absoluteUrl(p.url),
        }))
        /*
         * "Aucune" in a project whose screens already show pictures: those fill
         * the dossier's slots, the way a pin does. Offered only further down, in
         * the plan section, they lost every time to the dossier — AUTHORITATIVE,
         * and describing the pictures it planned — so the screen came back with
         * gradients where the project's own photographs were waiting. In a slot,
         * the preamble names them as the pictures this screen MUST use.
         */
        const reused: GeneratedSlotImage[] =
          pins.length === 0 && req.picturesOff && !pipe.document && !runUltra
            ? projectPictures(hooks.currentScreens())
                .slice(0, Math.max(1, plan.length))
                .map((hash, i) => ({
                  slot: plan[i]?.slot || plan[i]?.id || `image-${i + 1}`,
                  id: plan[i]?.id || `reuse-${i + 1}`,
                  url: absoluteUrl(imageUrl(hash)),
                }))
            : []
        let imgs: GeneratedSlotImage[] = [...pins, ...reused]
        if (imgs.length) hooks.setMuseImages(imgs)

        /*
         * Muse's own mood plate, whenever pictures are GENERATED here.
         *
         * It used to be one of three answers to "what is the generated image
         * for", and the answer that took it also took the picture out of the
         * page. Two jobs, two pictures now: this one is looked at and never
         * embedded — an abstract art-direction plate built from the dossier's
         * palette and mood (`buildInspirationPrompt`) — and the page's pictures
         * are made below, as many as asked. Not when the person brought a
         * reference of their own (theirs is the plate), nor without vision,
         * where nobody could look at it, nor beside Motion Ultra's own series.
         */
        let plate: GeneratedSlotImage | null = null
        const plateWanted =
          !runUltra &&
          picturesAllowed &&
          museImageSource === 'ai' &&
          imageGenOk !== false &&
          museVision !== false &&
          inspirePins.length === 0 &&
          !museLinkRef
        if (plateWanted) {
          hooks.setMuseStage(t('project.museStageInspiration'))
          const made = await generateSlotImages(
            [{ id: 'art-direction', slot: 'inspiration', prompt: buildInspirationPrompt(res.dossier), negative: INSPIRATION_NEGATIVE }],
            project.id,
            {
              max: 1,
              profile: 'inspiration',
              signal: signal,
              onImage: (im) => hooks.setMuseImages((a) => [...a, im]),
              onError: (msg) => hooks.setMuseImageError(msg),
            },
          )
          plate = made[0] ?? null
        }

        // The page's own pictures, past the ones the library already covers.
        // Motion Ultra generates its own series further down, planned as one
        // shoot: Muse's on top of it would be pictures nobody placed, paid for
        // on every run.
        const remaining = plan.slice(pins.length)
        if (remaining.length && !runUltra && picturesAllowed) {
          /*
           * Free photos instead of a model. "Auto" is up to three rather than
           * one: the cap on generation is Pollinations' pace and a price per
           * picture, and a search has neither — a page with its real product
           * shots is worth three quick requests. "Auto" also adds nothing past
           * a library pick, which is what a pin always did.
           */
          const autoMax = museImageSource === 'stock' ? 3 : 1
          const count = wanted == null ? (pins.length ? 0 : autoMax) : Math.max(0, wanted - pins.length)
          let gen: GeneratedSlotImage[] = []
          if (count > 0 && museImageSource === 'stock') {
            hooks.setMuseStage(t('project.museStageStock'))
            const finder = await stockFinder()
            gen = await pickStockSlotImages(remaining, finder, {
              max: count,
              signal: signal,
              onImage: (im) => hooks.setMuseImages((a) => [...a, im]),
              onError: (msg) => hooks.setMuseImageError(msg, 'stock'),
            })
            // Shown to the model unless a reference already takes that place.
            if (!inspirePins.length && !museLinkRef && !plate) photoRefs = finder.chosen().slice(0, PHOTO_REFERENCES_MAX)
          } else if (count > 0) {
            hooks.setMuseStage(t('project.museStageHero'))
            gen = await generateSlotImages(remaining, project.id, {
              max: count,
              profile: 'content',
              signal: signal,
              onImage: (im) => hooks.setMuseImages((a) => [...a, im]),
              onError: (msg) => hooks.setMuseImageError(msg),
            })
          }
          imgs = [...imgs, ...gen]
        } else if (!remaining.length && !imgs.length && !plate && !runUltra) {
          // No imagery slot at all. The dossier now guarantees a hero, so
          // this means something upstream produced nothing — say so rather
          // than finishing silently with an image-less screen.
          hooks.setMuseImageError(t('project.museNoImage'))
        }

        /*
         * What the model is shown. A reference the person chose wins over the
         * plate. A picture ticked for BOTH is the old "both": looked at, and
         * the very picture the page embeds.
         */
        const reference = inspirePins[0] ? absoluteUrl(inspirePins[0].url) : museLinkRef ?? (plate ? plate.url : null)
        museRefIsLink = !inspirePins[0] && !!museLinkRef
        if (reference) {
          const dataUrl = await imageAsDataUrl(reference, signal)
          if (dataUrl) museVisionRef = dataUrl
        }
        const referenceIsEmbedded = !!inspirePins[0] && pinInserts(inspirePins[0])
        museImageUse = !museVisionRef
          ? 'content'
          : referenceIsEmbedded
            ? 'both'
            : imgs.length
              ? 'separate'
              : 'inspiration'
        museImageRole = museImageUse === 'separate' ? 'content' : museImageUse
        // The card beside the frame shows the page's picture, the plate when
        // the page has none.
        if (!imgs.length && plate) imgs = [plate]
        // Remember which image backs this screen so the canvas can show it.
        if (imgs.length) museImageHash = imgs[0].url.split('/').pop() || undefined

        /*
         * The scroll sequence, when it was asked for.
         *
         * Runs LAST and on the hero's own prompt, so the clip and the still
         * describe the same subject — the still is what the screen falls
         * back to if this fails, and two unrelated pictures would be worse
         * than one.
         *
         * A failure here does not sink the generation: the screen is built
         * without the sequence, which is exactly the screen the user would
         * have got with the box unticked. But it is reported, unlike an
         * image failure, because this one cost minutes and money.
         */
        if (runPin) {
          // A sequence chosen from the library wins over generating one.
          // Same rule the pinned IMAGES follow, and for the same reason:
          // the user has already answered the question this step exists to
          // ask, and answering it again costs minutes and money.
          museVideo = {
            hash: runPin.hash,
            base: absoluteUrl(videoBase(runPin.hash)),
            poster: absoluteUrl(runPin.poster),
            frames: runPin.frames,
            fromCache: true,
            drive: runPin.drive,
          }
        } else if (museConfig.videoCreative && pipe.scrollVideo && motionAvail?.available && motionAvail.freeScene && motionAvail.ultraFilm) {
          /*
           * Vidéo · Motion Ultra: Muse writes an entirely DRAWN film from the
           * request and the direction it has just chosen (lib/video/filmBrief.ts)
           * — the page's object in relief, its plan, its exploded view. It is
           * made at the same moment as Motion's, below, and is given none of
           * the page's pictures: handed them, it came back as a film of two
           * photographs three times in a row.
           *
           * `ultraFilm`: not on the free plan, which keeps Motion alone. A
           * setting kept from before the plan changed makes no film rather
           * than one the server refuses — the panel shows "none" for it, and
           * the run does what the panel says.
           */
          creativeFilm = true
        } else if (museConfig.videoMotion && pipe.scrollVideo && motionAvail?.available && motionAvail.freeScene) {
          /*
           * Vidéo · Motion: a film of the page's own pictures, so it is made once
           * they exist — after Motion Ultra's series, below. Made here it had
           * none: Ultra runs on every new screen and makes the pictures, and the
           * film of a photographic page came back as a chart and a cube.
           */
          motionFilm = true
        } else if (museConfig.videoFind && pipe.scrollVideo) {
          /*
           * Auto chose a FREE clip: found here rather than in Media. Searched
           * from the hero's own words, LOOKED at by the vision model — the
           * free photos' rule — and refused when none fits: an empty hero
           * beats a wrong clip. Blind, the search engine's first answer.
           */
          hooks.setMuseStage(t('project.museStageVideoFind'))
          try {
            const heroSlot = plan[0]
            const query = cleanQuery(heroSlot?.searchQuery) || stockQuery(heroSlot?.subject || text)
            const found = await stockVideoCandidates(query, signal)
            if (!found.length) throw new Error(t('project.museVideoNoneFound'))
            const eyes = (museVision ?? (await checkVision(signal)).vision) === true
            const verdict = eyes
              ? await judgeStockCandidates(
                  settings,
                  { subject: heroSlot?.subject || text, role: 'hero', brief: text },
                  found as unknown as StockCandidate[],
                  [],
                  signal,
                )
              : null
            const pick = verdict ? verdict.pick : 1
            if (pick === 0) throw new Error(t('project.museVideoNoneFits'))
            const chosen = found[pick - 1]
            const imported = await importStock(chosen.provider, chosen.id, { project: project.id, signal })
            museVideo = {
              hash: imported.hash,
              base: absoluteUrl(videoBase(imported.hash)),
              poster: absoluteUrl(imported.poster),
              frames: imported.frames,
              fromCache: false,
            }
          } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') throw err
            hooks.setMuseImageError(t('project.museVideoFindFailed', { detail: err instanceof Error ? err.message : String(err) }))
          }
        } else if (museConfig.video && videoAvail?.available && pipe.scrollVideo) {
          const heroSlot = plan[0]
          const heroPrompt = heroSlot?.prompt || heroSlot?.subject || text
          hooks.setMuseStage(t('project.museStageVideo'))
          try {
            museVideo = await generateScrollVideo(buildVideoPrompt(heroPrompt), project.id, {
              negative: heroSlot?.negative,
              slot: 'hero',
              signal: signal,
            })
          } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') throw err
            hooks.setMuseImageError(
              t('project.museVideoFailed', { detail: err instanceof Error ? err.message : String(err) }),
            )
          }
        }

        /*
         * Muse's results are published only once it has finished.
         *
         * All of it or none of it, which is the M3 contract read strictly: a
         * run that threw halfway used to leave the preamble unbuilt — Muse
         * contributed nothing — while still labelling the screen with the
         * dossier it had written. Now that a dossier can become the whole
         * project's direction, that discrepancy stops being cosmetic.
         */
        museMarkdown = res.markdown
        museDossier = res.dossier
        museImgs = imgs
        museRan = true
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') throw err
        // Degrade: continue without Muse rather than fail the generation.
        hooks.setMuseStage(null)
      }
    }

    /*
     * One direction per project — decided here, once, for this run.
     *
     * Muse used to be the authority by construction: whatever dossier it had
     * just written superseded everything, on every generation, so a project
     * accumulated one visual language per screen. It is now a candidate like
     * any other, and it only wins when there is nothing to protect (the
     * project's first screen) or when the user asked for a redesign.
     */
    /*
     * A publication sheet answers to its publication's direction, not the
     * project's: on the first sheet there is none yet, so a fresh dossier wins
     * (and is carried back in the outcome rather than set on the project), and
     * without one the project's direction — then DESIGN.md — stands in.
     */
    const pub = req.publication
    const dir: { markdown?: string; establish?: string } = reproducing
      ? {}
      : pub
        ? resolveDirection({
            established: pub.direction,
            fresh: museMarkdown,
            global: project.design?.trim() ? project.design : globalMd,
            redesign: false,
          })
        : resolveDirection({
            established: project.design,
            fresh: museMarkdown,
            global: globalMd,
            redesign: redesigning,
            // A dossier written from the user's own reference picture is a
            // direction they gave, like a redesign: kept, it was thrown away
            // as soon as the project had one, and the screen came back in the
            // old look with the reference nowhere in it.
            reference: museRan && museLinkUsed,
          })
    if (!pub && museLinkUsed && dir.establish && project.design?.trim() && !redesigning) {
      hooks.notice(t('project.museLinkDirection'))
    }

    /*
     * Muse's preamble, carrying whichever direction won.
     *
     * The palette is restated as Tailwind classes because the dossier's own
     * hex list, buried in a long markdown block, lost every time to the base
     * rules naming concrete Tailwind families — see buildMusePreamble. So the
     * restatement has to describe the direction ACTUALLY in force: handing
     * over the fresh dossier's tokens while the text above them is last
     * week's direction is worse than not restating anything.
     *
     * Radius is dropped along with them. It is still stated inside the
     * document itself; only the emphatic repetition goes.
     */
    const writeMusePreamble = () => {
      if (!museRan || !dir.markdown) return
      const tokens = dir.establish
        ? museDossier?.tokens
        : { colors: extractDesignColors(dir.markdown).slice(0, 12) }
      musePreamble = buildMusePreamble(
        dir.markdown,
        // The plate is attached, never listed: listing it would embed it.
        museImageUse === 'inspiration' ? [] : museImgs,
        museImageUse,
        museDossier ? { ...museDossier, tokens } : undefined,
        museVideo,
        null,
        { userReference: museRefIsLink && !!museVisionRef },
      )
    }
    writeMusePreamble()

    // Muse's preamble supersedes DESIGN.md's when present; otherwise the
    // exact pre-Muse composition (M1). Both now carry the same direction.
    const dirPreamble = dir.markdown ? buildDesignPreamble(dir.markdown) : undefined
    const brandPreamble = req.brand ? brandSection(req.brand, (h) => absoluteUrl(imageUrl(h))) : undefined
    // The project's own rules (lib/rules.ts), after the brand's: the narrower word.
    const rulesPreamble = projectRulesSection(req.project.rules) || undefined
    // Créatif's section goes LAST: it asks for bolder layout inside the
    // direction above it, never for another direction (lib/creative.ts).
    const creativePreamble = creative ? CREATIVE_SECTION : undefined
    const systemNow = () => musePreamble
      ? joinSystem([musePreamble, brandPreamble, rulesPreamble, referencePreamble, formHint, creativePreamble])
      : joinSystem([dirPreamble, brandPreamble, rulesPreamble, referencePreamble, formHint, creativePreamble])
    let extraSystem = systemNow()

    // Deterministic shortlist first — this is the guaranteed fallback.
    const shortlist = selectCapabilities(text, dir.markdown)
    // Optional planner pass. It runs first (so its capability choice and
    // structure guide generation), but can NEVER block: on failure/timeout
    // it returns null and we use the shortlist unchanged. Skipped when Muse
    // ran — the dossier already provides the structure.
    let capIds = shortlist
    let planSection: string | undefined
    // What the visitor of this screen is here to do. The planner decides it
    // when it runs; otherwise a keyword guess, because the planner is
    // skipped on every Muse run and whenever the setting is off, and a mode
    // that only existed on the planner path would almost never exist.
    let mode = inferMode(text)

    /*
     * Motion Ultra: storyboard → a series of pictures → a section that
     * replaces the planner's (the storyboard IS the plan, in recipes).
     *
     * Off, this block does not run and the path below is exactly the one
     * every non-Ultra project has always taken. On, it degrades rather than
     * fails: the storyboard falls back on its own, a picture that could not
     * be made leaves its recipe to <Backdrop>, and anything that throws here
     * short of a cancel leaves an ordinary generation.
     */
    let ultraRecord: ScreenUltra | undefined
    /** The series with what each picture shows — what a free film is told about them. */
    let ultraPictures: FreePicture[] = []
    let ultraImageHash: string | undefined
    /** The one section whose background becomes a rendered film (v2), if any. */
    let ultraFilmSection: string | null = null
    /** Video background asked for, and a film can be rendered right now. */
    const ultraVideo = !!project.ultra?.video && motionKindIds.includes('background')
    /*
     * Not on site screenshots. A storyboard invents the page's sections, and
     * the site already has its sections — the page would be asked to follow
     * two structures at once. Said, because the project setting is on.
     */
    if (runUltra && siteNew) hooks.replaceNotice(t('project.siteUltraSkipped'))
    if (runUltra && project.ultra && !siteNew) {
      try {
        hooks.setPhase('ultra')
        hooks.setUltraStage(t('project.ultraStageStoryboard'))
        const board = await runStoryboard(settings, text, ultraCount as UltraImageCount, mode, {
          design: dir.markdown,
          presetHint: formHint,
          signal: signal,
          stockQueries: effectiveImageSource === 'stock',
        })
        // The storyboard read the whole request; its mode beats the keyword guess.
        mode = board.mode
        const total = board.images.length
        hooks.setUltraStage(t('project.ultraStageImages', { done: 0, total }))
        const failures: string[] = []
        const finder = effectiveImageSource === 'stock' && !briefImposesPictures ? await stockFinder(ultraCount) : undefined
        // The brief brought its own pictures: the storyboard keeps its sections
        // and recipes, and the series is not made (see briefImposesPictures).
        const made = briefImposesPictures ? [] : await generateUltraImages(board, project.id, {
          signal: signal,
          onImage: (_im, done) => hooks.setUltraStage(t('project.ultraStageImages', { done, total })),
          onError: (msg) => failures.push(msg),
          series: ultraCount,
          source: effectiveImageSource,
          finder,
        })
        // In storyboard order, since the finder runs one picture at a time.
        if (finder) photoRefs = finder.chosen().slice(0, PHOTO_REFERENCES_MAX)
        if (!briefImposesPictures && made.length < total) {
          hooks.setMuseImageError(
            t(finder ? 'project.ultraPhotosMissing' : 'project.ultraImagesMissing', { made: made.length, total, reason: failures[0] || '—' }),
            finder ? 'stock' : undefined,
          )
        }
        ultraFilmSection = ultraVideo ? filmSectionOf(board.sections, board.mode) : null
        ultraPictures = made.map((im) => ({ id: im.hash, label: im.subject }))
        planSection = [
          buildUltraPreamble(briefImposesPictures ? { ...board, images: [] } : board, made, { filmSection: ultraFilmSection }),
          modeToPromptSection(mode),
        ].join('\n\n')
        ultraRecord = {
          recipes: board.sections.map((s) => s.recipe),
          images: made.map((im) => im.hash),
          planned: ultraCount,
        }
        ultraImageHash = made[0]?.hash
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') throw err
        if (signal.aborted) throw err
      } finally {
        hooks.setUltraStage(null)
      }
    }

    /*
     * The opening film, written by a model and cut for the scroll like any clip
     * (lib/video/filmBrief.ts). Two of them, told apart by what they are MADE
     * of (the user's decision, 2026-12-15):
     *
     * - Vidéo · Motion: the page's own photographs, with animation drawn over
     *   and between them. It replaced the film a fixed camera shot across those
     *   photographs (server/video/cinema.js, which now makes only the video
     *   background) — there is no falling back on it.
     * - Vidéo · Motion Ultra: entirely drawn, and given no picture at all.
     *
     * A failure leaves the hero its picture, and is said — it took minutes.
     */
    if ((motionFilm || creativeFilm) && museRan && pipe.scrollVideo) {
      hooks.setPhase('muse')
      hooks.setMuseStage(t(creativeFilm ? 'project.museStageCreative' : 'project.museStageMotion'))
      try {
        const slots = museDossier?.imageryPlan || []
        const ofMuse: FreePicture[] =
          museImageUse === 'inspiration'
            ? []
            : museImgs.map((im) => ({
                id: im.url.split('/').pop() || '',
                label: slots.find((p) => (p.slot || p.id) === im.slot)?.subject || im.slot,
              }))
        // A phone page is scrolled in portrait: the film is vertical whatever
        // Muse would have chosen. Elsewhere the format is Muse's.
        const made = await makeWrittenFilm(
          settings,
          {
            look: creativeFilm ? 'ultra' : 'motion',
            request: text,
            direction: dir.markdown,
            place: 'opening',
            ratioHint: presetId === 'mobile' ? '9:16' : undefined,
            pictures: creativeFilm ? [] : [...ofMuse, ...ultraPictures],
            project: project.id,
          },
          signal,
        )
        museVideo = await filmToScrollSequence(made.hash, project.id, signal)
        museVideo.shows = made.brief.brief
        museVideo.filmed = made.pictures.length > 0
        // Its length is Muse's, short for an opening: the page's scroll through it follows.
        museVideo.seconds = made.brief.seconds
        // The page is told about the film it has: the preamble was written without it.
        writeMusePreamble()
        extraSystem = systemNow()
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') throw err
        hooks.setMuseImageError(t('project.museMotionFailed', { detail: err instanceof Error ? err.message : String(err) }))
      } finally {
        hooks.setMuseStage(null)
      }
    }

    // Nor the planner, for the same reason: the screenshots are the plan.
    // Nor on a document: its vocabulary is screens a visitor uses, and the
    // page hint and the type's brief already say what a page holds.
    if (settings.usePlanner && pipe.planner && !musePreamble && !ultraRecord && !siteNew) {
      hooks.setPhase('planning')
      const plan = await planScreen(
        settings, text, shortlist,
        { design: dir.markdown, presetHint: formHint },
        signal,
      )
      if (plan) {
        capIds = plan.capabilities
        planSection = planToPromptSection(plan)
        if (plan.mode) mode = plan.mode
      }
    }
    // Appended to the plan section rather than folded into it, so the mode
    // still reaches generation on the paths where no plan was produced.
    // A reproduction's mode is whatever the site is; the generic advice for
    // a mode would only argue with the screenshot.
    if (!planSection && !reproducing && pipe.modeGuidance) planSection = modeToPromptSection(mode)
    /*
     * No series for THIS screen, but the project's other screens already show
     * pictures: offer them, and ask for them to be reused (lib/projectPictures.ts).
     * Only a project whose screens show a library picture is touched, so one
     * that never had any takes exactly the path it always took (U1, M1).
     * The ones Muse already placed in its slots above are not offered twice. A
     * library that does not answer costs the descriptions, not the pictures:
     * the URLs are in the screens' own code, and they are what the model needs.
     */
    if (!ultraRecord && !reproducing) {
      const placed = new Set(museImgs.map((im) => im.url.split('/').pop()))
      const owned = projectPictures(hooks.currentScreens()).filter((hash) => !placed.has(hash))
      if (owned.length) {
        let lib: LibraryImage[] = []
        try {
          lib = await listLibrary({ project: project.id }, signal)
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') throw err
        }
        const pictures = owned.map((hash) => {
          const meta = lib.find((m) => m.hash === hash)
          return { url: absoluteUrl(imageUrl(hash)), about: (meta?.prompt || '').split('.')[0].slice(0, 140) || 'a picture of this project' }
        })
        const reuse = buildReuseSection(pictures)
        if (reuse) planSection = [planSection, reuse].filter(Boolean).join('\n\n')
      }
    }
    // Page animations are always offered: the vocabulary costs nothing and
    // a screen that does not need motion simply does not use it. Holding a
    // screen still is its own setting, in its menu.
    /*
     * The site's pictures, replaced: a free photo of the same subject, or a
     * generated one, following the composer's "Images" choice. A reproduction
     * with every photograph turned into a flat block was faithful and
     * unshowable. Not on a redesign Muse ran for — its dossier already
     * planned and made the pictures, and a second set would compete.
     */
    let sitePics: SitePictureFound[] = []
    let sitePicturesSection = ''
    const sitePictures = siteNew && (reproducing || !museRan) && picturesAllowed ? parseSitePictures(siteContent) : []
    if (sitePictures.length) {
      hooks.setPhase('sitePictures')
      const failures: string[] = []
      const finder = pictureSource === 'stock' ? await stockFinder() : undefined
      const got = await findSitePictures(sitePictures, {
        source: pictureSource,
        project: project.id,
        finder,
        signal: signal,
        onError: (m) => failures.push(m),
      })
      sitePics = got.found
      sitePicturesSection = buildSitePicturesSection(got.found, got.missing)
      if (got.missing) {
        const line = t('project.sitePicturesMissing', {
          missing: got.missing,
          total: sitePictures.length,
          // The finder's sentences end with a full stop; this one is in brackets.
          reason: failures.find(Boolean)?.replace(/[.\s]+$/, '') || '—',
        })
        hooks.notice(line)
      }
    }
    /*
     * A document's own picture, when nothing above made one and the person
     * ASKED for one: Motion Ultra is skipped for paper and Muse is off by
     * default, so this is the only way a flyer gets a hero — and it may be
     * a paid generation, which is why "Sans image" is the default and the
     * choice is drawn wherever a page format is (lib/documentPictures.ts).
     * With none, the flyer's brief composes shapes instead. Not on site
     * captures, whose pictures were just replaced above.
     */
    let docPicture: { hash: string; url: string } | null = null
    if (pipe.ownPicture && pipe.format && !museRan && !siteNew && runDocPicture) {
      hooks.setPhase('docPicture')
      // What the picture should SHOW, when the requester said it apart from the
      // request (an assistant through MCP, in English): far better for a photo
      // library than words lifted from the front of a French sentence.
      const want = documentPictureWant(req.pictureSubject?.trim() || text, pipe.format)
      let miss = ''
      const finder = runDocPicture === 'stock' ? await stockFinder() : undefined
      docPicture = await findDocumentPicture(want, {
        source: runDocPicture,
        project: project.id,
        finder,
        signal: signal,
        onError: (m) => {
          miss = m
        },
      })
      if (docPicture) {
        planSection = [planSection, buildDocumentPictureSection({ ...want, url: docPicture.url })].filter(Boolean).join('\n\n')
        if (finder) photoRefs = finder.chosen().slice(0, PHOTO_REFERENCES_MAX)
      } else {
        const line = t('project.docPictureMissing', { reason: miss.replace(/[.\s]+$/, '') || '—' })
        hooks.notice(line)
      }
    }
    // Pictures the requester chose themselves: said by URL, like a document's
    // own picture, and only when there are some.
    const provided = req.providedPictures?.length ? req.providedPictures : null
    if (provided) planSection = [planSection, buildProvidedPicturesSection(provided)].filter(Boolean).join('\n\n')
    // Media the brief names by address (lib/briefMedia.ts): allowed by their
    // exact address, and what the preview cannot play is said by name. Not on
    // a reproduction, whose pictures are read off the screenshot and replaced.
    const briefMedia = reproducing ? [] : extractBriefMedia(text)
    if (!reproducing) {
      const mediaSection = buildBriefMediaSection(briefMedia)
      if (mediaSection) planSection = [planSection, mediaSection].filter(Boolean).join('\n\n')
      for (const m of briefMedia) {
        if (m.kind === 'video') hooks.notice(t('project.briefVideoBlocked', { url: m.url }))
        else if (m.kind === 'script') hooks.notice(t('project.briefScriptBlocked', { url: m.url }))
      }
    }
    // Last, so on a reproduction it is the final word over the base rules' taste.
    if (siteSection) planSection = [planSection, siteSection, sitePicturesSection].filter(Boolean).join('\n\n')
    if (req.flowContext) planSection = [planSection, req.flowContext].filter(Boolean).join('\n\n')
    if (req.campaignContext) planSection = [planSection, req.campaignContext].filter(Boolean).join('\n\n')
    if (req.publicationContext) planSection = [planSection, req.publicationContext].filter(Boolean).join('\n\n')
    /*
     * Parcours on a DOCUMENT: not the flow kit, which has no next page to open
     * on paper, but the sequence of its pages — a recto and a verso, the images
     * of a carousel (lib/docSequence.ts). Off, nothing is added (V7).
     */
    if (req.flows && pipe.document) {
      const sequence = documentSequenceSection(runTheme, runPage, runFold)
      if (sequence) planSection = [planSection, sequence].filter(Boolean).join('\n\n')
    }
    capIds = withAnimations(capIds)

    // A sequence exists → the component that plays it must be in scope,
    // whatever the shortlist or the planner decided. 'scrollvideo' has no
    // keyword triggers precisely because it is never a guess: it is added
    // here, and only here, when there is something for it to draw.
    if (museVideo) capIds = capIds.includes('scrollvideo') ? capIds : [...capIds, 'scrollvideo']
    // Same rule for the Ultra kit: force-added when a storyboard exists, and
    // then persisted on the screen, so every later edit of it sees the kit.
    if (ultraRecord && !capIds.includes('ultra')) capIds = [...capIds, 'ultra']
    // A document: what cannot live on paper out, the page kit in. Identity
    // for every other screen.
    capIds = pipe.caps(capIds)
    /*
     * A technical figure (lib/figures.ts): a real object in isometric relief,
     * asked for in words on a web page or a document — it is at home on both.
     * The kit is forced with the section that says how to build an OBJECT; the
     * card alone hands a model the vocabulary without the craft. Read off the
     * request with no model; a run that does not ask is byte-identical.
     *
     * Its words are then taken out of what the diagram readers below are
     * shown: "an exploded diagram of the pump" asks for ONE drawing.
     */
    /*
     * The drawing a PERSON chose (lib/visuals/drawings.ts) is the run's one
     * drawing: with it, no word of the request asks for another. A page of
     * prices whose brief says "interactif" and whose person picked a figure
     * gets the figure — not the figure and a playable diagram beside it.
     */
    const chosen = !reproducing && req.drawing ? req.drawing.kind : null
    const figureAsked = !reproducing && (chosen ? chosen === 'figure' : requestAsksForFigure(text))
    const diagramWords = chosen ? '' : figureAsked ? withoutFigureWords(text) : text
    const visualPage = runTheme === VISUAL_THEME
    if (figureAsked) {
      if (!capIds.includes(FIGURE_CAP)) capIds = [...capIds, FIGURE_CAP]
      planSection = [planSection, figureSection({ document: pipe.document, visualPage })].filter(Boolean).join('\n\n')
    }
    // A visual: the component that draws it, whatever the shortlist said (the
    // pack is never a guess — `forcedOnly`, see the registry).
    const diagramsAsked = req.diagrams === true || !!req.visualFamily || requestAsksForVisual(diagramWords)
    if ((screenDrawsVisuals(runTheme, pipe.document, diagramWords, diagramsAsked) || req.visualFamily) && !capIds.includes(VISUALS_CAP)) capIds = [...capIds, VISUALS_CAP]
    // A flyer, a poster, a post… asked for a diagram: its brief does not say
    // when to use the kit, so the request's own wish is said here.
    if (!themeDrawsVisuals(runTheme) && pipe.document && diagramsAsked) {
      planSection = [planSection, visualAskedSection(runPage)].filter(Boolean).join('\n\n')
    }
    // Créatif and a diagram to draw: an expressive family, a look that is not
    // flat (lib/visuals/families.ts). Normal mode's request is unchanged.
    if (creative && capIds.includes(VISUALS_CAP)) {
      planSection = [planSection, VISUAL_CREATIVE_SECTION].filter(Boolean).join('\n\n')
    }
    // A diagram the visitor can OPERATE (lib/visuals/play.ts): the kit on ANY
    // screen that asks for one — a landing page too, which no sentence above
    // gives it to — and the section that says what a button is. Read off the
    // request with no model; a run that does not ask is byte-identical. Never
    // on a document: a page that leaves as a PDF has nobody to press it.
    const playAsked = !reproducing && !pipe.document && (chosen ? chosen === 'play' : requestAsksForPlay(diagramWords, visualPage && !figureAsked))
    if (playAsked) {
      if (!capIds.includes(VISUALS_CAP)) capIds = [...capIds, VISUALS_CAP]
      // On a page that is not a Visual, nothing else says the diagram is the
      // kit's to draw, once: a landing page drew a second one by hand.
      planSection = [planSection, VISUAL_PLAY_SECTION, visualPage ? '' : VISUAL_PLAY_ON_PAGE_SECTION].filter(Boolean).join('\n\n')
    }
    // A diagram of the catalogue chosen for a WEB page, not to be operated: the
    // page is told the same thing — who draws it, once, in which colours.
    if (chosen === 'family' && !pipe.document && !playAsked) {
      planSection = [planSection, VISUAL_ON_PAGE_SECTION].filter(Boolean).join('\n\n')
    }
    // A pop-up card the person chose: the interaction kit, which a keyword
    // would have brought, and what goes ON the card, which a keyword never said.
    const popupChosen = chosen === 'popup' && !pipe.document
    if (popupChosen) {
      if (!capIds.includes('interact')) capIds = [...capIds, 'interact']
      planSection = [planSection, POPUP_CHOSEN_SECTION].filter(Boolean).join('\n\n')
    }
    /*
     * A document is a still (lib/visuals/usage.ts), and a request that asks
     * one for what only a web page carries is ANSWERED. An A4 flyer was asked
     * for a pop-up card: `pipe.caps` above had taken the interaction kit out of
     * the offer, the flyer came back without a card, and nothing said why. The
     * model is told to compose the still (or it writes the 3D transform the
     * document rules forbid), and the person is told where to ask for the rest.
     */
    // A drawing CHOSEN for a document that only a web page carries (an
    // assistant can pass one; the window does not offer it) is answered the
    // same way as one asked for in words: never dropped in silence.
    const stillAsked: UsageSubject[] =
      !pipe.document || reproducing ? [] : chosen ? (chosen !== 'family' && !offeredOn(chosen, true) ? [chosen] : []) : webOnlyAsked(diagramWords, visualPage && !figureAsked)
    if (stillAsked.length) {
      planSection = [planSection, stillDocumentSection(stillAsked)].filter(Boolean).join('\n\n')
      hooks.notice(stillDocumentNotice(t, stillAsked))
    }
    // A character to draw: how to (lib/characters.ts). Not on a reproduction,
    // where the figure is in the screenshot and is copied, not invented.
    const characters = reproducing ? '' : characterSection(text)
    if (characters) planSection = [planSection, characters].filter(Boolean).join('\n\n')
    // A real neighbourhood to draw (lib/places.ts): the request names a place,
    // the server reads it off the map, and the run is handed its id — the kit
    // forced with it, since no keyword could offer a place nobody has read.
    // No model reads the request for it. A failure is SAID (the plans are
    // off on this instance, the address was not found, the map is busy) and the
    // page is generated without the plan: a generation is never held up by a
    // volunteer's server (Q1). A request that names no place is byte-identical.
    let placeRun: PlaceForRun | null = null
    // The place the person typed in the picker, or the one the request announces.
    const placeQuery = reproducing ? null : req.drawing ? (req.drawing.kind === 'place' ? req.drawing.place.trim() || placeQueryIn(text) : null) : placeQueryIn(text)
    // A plan chosen with nowhere to read: said, like every plan that is not drawn.
    if (chosen === 'place' && !placeQuery) hooks.notice(t('visuals.placeNoAddress'))
    if (placeQuery) {
      try {
        placeRun = await resolvePlaceForRun(placeQuery, signal)
        if (!capIds.includes(PLACE_CAP)) capIds = [...capIds, PLACE_CAP]
        planSection = [planSection, placeSection(placeRun), visualPage ? `- ${visualPageNote(PLACE_COMPONENT)}` : ''].filter(Boolean).join('\n\n')
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') throw err
        hooks.notice(t('visuals.placeUnavailable', { place: placeQuery, reason: err instanceof Error ? err.message : String(err) }))
      }
    }
    // The person chose the diagram (G6): said last, so it outranks every
    // sentence above that would have let the model pick one.
    if (req.visualFamily) planSection = [planSection, chosenFamilySection(req.visualFamily)].filter(Boolean).join('\n\n')
    // A working prototype: the kit and its rules, on a screen (never a page of
    // a document — paper has no next page to open).
    if (req.flows && !pipe.document && !capIds.includes('flow')) capIds = [...capIds, 'flow']
    // The user's reference picture draws shapes — blobs, drawn lines, arches —
    // and the closed catalogue is the only pen that can redraw them: offered
    // as it is to every document, and named by the reference's own sentence.
    if (museLinkUsed && !capIds.includes(ORNAMENTS_CAP)) capIds = [...capIds, ORNAMENTS_CAP]
    // Libre: a permission carried as a capability, so `Screen.caps` takes it
    // to every later pass and the frame knows it owes the still contract
    // (lib/libre.ts). Last, after every filter — a document may be Libre too.
    if (req.libre && !capIds.includes(LIBRE_CAP)) capIds = [...capIds, LIBRE_CAP]

    hooks.setPhase('generating')
    const caps = resolveCapabilities(capIds)

    // What the kit lacks, made and checked before the page is written, so the
    // page only ever names things that exist. Not for a reproduction (the
    // screenshot is the brief), a document (paper holds no motion) or an
    // assistant's own writer, whose model is not ours to ask.
    let creations: Creation[] = []
    // ALWAYS on since 2026-11-29, at the user's request (no switch any more):
    // only a request that sets `creations: false` skips it.
    if (req.creations !== false && !reproducing && !pipe.document && !req.writer) {
      hooks.setMuseStage(t('library.creations.stage'))
      try {
        const stage = await runCreationStage(text, {
          list: listCreations,
          save: saveCreation,
          render: renderInSandbox,
          ask: askModel(settings, signal),
        // A Libre screen may keep, for itself alone, a creation the review did
        // not approve for the library (lib/creations/stage.ts, ADR 002 phase 5).
        // And a screen whose subject is a drawing the kit makes — a diagram the
        // visitor operates, a figure, a plan — neither makes nor is offered an
        // element of its own (A5): the page is handed ONE component for the job.
        }, { libre: !!req.libre, drawn: playAsked || figureAsked || popupChosen || !!placeRun || (diagramsAsked && capIds.includes(VISUALS_CAP)) })
        creations = stage.offered
        if (stage.made.length) hooks.notice(t('library.creations.made', { names: stage.made.join(', ') }))
        if (stage.screenOnly?.length) hooks.notice(t('library.creations.screenOnly', { names: stage.screenOnly.join(', ') }))
        const owned = stage.refused.filter((r) => r.reason === 'kit'), dropped = stage.refused.filter((r) => r.reason !== 'kit')
        if (owned.length) hooks.notice(t('library.creations.kit', { names: owned.map((r) => r.name).join(', ') }))
        if (dropped.length) hooks.notice(t('library.creations.refused', { names: dropped.map((r) => r.name).join(', ') }))
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') throw err
        hooks.notice(t('library.creations.failed'))
      } finally {
        hooks.setMuseStage(null)
      }
    }
    const screenId = newId()
    newScreenId = screenId
    hooks.addScreen({
      id: screenId,
      name: req.name?.trim() || deriveName(text),
      prompt: text,
      code: '',
      componentName: 'App',
      createdAt: Date.now(),
      w: frameW,
      h: frameH,
      device: pipe.document ? 'none' : preset.device,
      links: [],
      caps: capIds,
      // Whatever was ACTUALLY authoritative for this screen — which, now
      // that a project has one direction, is the same document for every
      // screen in it. That is the point: the field is a record of what
      // produced the screen, and it used to record a different answer each
      // time because a different answer was being invented each time.
      //
      // Kept per-screen rather than read off the project, because a screen
      // generated under an older direction must keep saying so — that is
      // what makes "reprendre ce DESIGN.md" meaningful.
      design: dir.markdown,
      imageHash: museImageHash ?? ultraImageHash ?? sitePics[0]?.hash ?? docPicture?.hash ?? provided?.[0]?.hash,
      // Recorded so the canvas can say what the image was for. Without it
      // the badge could only ever say "Image Muse", which is exactly the
      // ambiguity that made it impossible to tell whether inspiration mode
      // had done anything.
      imageRole: museImageHash ? museImageRole : ultraImageHash || sitePics.length || docPicture || provided ? 'content' : undefined,
      ultra: ultraRecord,
      // Persisted as a pair so a reload can rebuild the sequence without
      // asking the server what it cut.
      videoHash: museVideo?.hash,
      videoFrames: museVideo?.frames,
      siteRef: siteNew ? { mode: site.mode, shots: site.groups.length } : undefined,
      theme: runTheme ?? undefined,
      page: runPage ?? undefined,
      ...(runFold ? { fold: runFold } : {}),
      // A document holds still: an entrance whose resting state is
      // opacity 0 prints blank. Undefined — the default — otherwise.
      animations: pipe.animations,
      ...(req.route ? { route: req.route } : {}),
      ...(req.campaign ? { campaign: req.campaign } : {}),
      ...(req.illustrates ? { illustrates: req.illustrates } : {}),
      ...(pub ? { publication: pub.record } : {}),
    })
    if (siteNew) hooks.rememberSiteRef(screenId, { ...site, content: siteContent, pictures: sitePicturesSection })
    // Name the project after its FIRST prompt, so it stops being called
    // "Untitled project". A name the user already chose is never touched.
    if (req.screens.length === 0 && project.name.trim() === DEFAULT_PROJECT_NAME) {
      hooks.renameProject(deriveProjectName(text))
    }
    hooks.screenStarted(screenId)
    // The found photos go LAST, after the user's annotations and any
    // inspiration reference: the note that explains them counts from the end.
    const result = req.writer
      ? // The assistant's model writes it (MCP "client" engine). It sees no
        // picture — the references are for a model Mocky calls — so the note
        // that counts them is not sent either.
        await req.writer({
          text,
          extraSystem,
          caps,
          capIds,
          planSection: planSection || undefined,
          frame: { w: frameW, h: frameH },
        })
      : await generateComponent(
          settings, text, joinSystem([extraSystem, creationsSection(creations)]),
          [...images, ...(museVisionRef ? [museVisionRef] : []), ...photoRefs],
          signal,
          (partial) => hooks.updateScreen(screenId, { code: partial }),
          caps,
          [planSection, photoReferenceNote(photoRefs.length)].filter(Boolean).join('\n\n') || undefined,
          creative ? CREATIVE_TEMPERATURE : undefined,
        )
    if (creations.length) result.code = await inlineCreations(result.code, creations)
    hooks.updateScreen(screenId, {
      code: result.code,
      componentName: result.componentName,
      // A document was OFFERED no animation and no 3D, and may have used
      // one anyway: load what the code names, or it renders undefined.
      ...(pipe.document ? { caps: capabilitiesFor(capIds, result.code) } : {}),
    })
    hooks.screenWritten(screenId)
    // The family the person chose is the one drawn (G6), whatever the model
    // wrote — the assistant's own code included. Before the figures check, so
    // that check reads the family the page really has.
    if (req.visualFamily && !result.truncated) {
      try {
        const held = await enforceChosenFamily(result.code, req.visualFamily)
        if (held.changed) {
          result.code = held.code
          hooks.updateScreen(screenId, { code: result.code })
        }
      } catch {
        // Q1: the page keeps what the model wrote; the Visual dialog can switch it.
      }
    }
    // A visual shows only the figures the request gave (lib/visuals/check.ts):
    // one it made up is taken out before anybody reads it as a fact — the
    // assistant's own code included, no model call. Only on a VISUAL screen,
    // where the request IS the text: a report or a post is asked to invent
    // realistic sample figures, and emptying its charts would be the bug.
    if (runTheme === VISUAL_THEME && result.code.includes('<Visual') && !result.truncated) {
      try {
        const checked = await checkVisualFigures(result.code, text)
        if (checked.dropped.length) {
          result.code = checked.code
          hooks.updateScreen(screenId, { code: result.code })
          hooks.notice(t('visuals.figuresDropped', {
            count: checked.dropped.length,
            list: checked.dropped.slice(0, 3).map((d) => `${d.label} (${d.value}${d.unit ? ` ${d.unit}` : ''})`).join(' · '),
          }))
        }
      } catch {
        // Q1: a check that cannot run is not a finding.
      }
    }
    // A diagram follows the direction's corners, display face, icon style and colours,
    // written on the element by Mocky rather than asked of the model
    // (lib/visuals/read.ts): on any screen that drew one, the assistant's code
    // included. The icon style is written with or without a direction — a new
    // visual draws Phosphor's icons (lib/visuals/icons.ts).
    // "Schémas" ticked and no <Visual> in the page: said, never hidden. A flyer
    // came back with numbered steps and a line drawn between them by hand, and
    // nothing told the person their box had not been honoured.
    // On a web page too, once a person chose a diagram of the catalogue for it.
    if ((req.diagrams === true || req.visualFamily) && (pipe.document || !!req.visualFamily) && !result.truncated && !/<Visual[\s>]/.test(result.code)) {
      hooks.notice(t('visuals.diagramsMissing'))
    }
    // The plan the request asked for, read and handed over, and not on the
    // page: said, for the reason the missing diagram is. And when the map gave
    // no height for most of the buildings, the relief is the usual one for each
    // kind — which the person should know before somebody takes it for a survey.
    if (placeRun && !result.truncated) {
      const { place } = placeRun
      if (!drawsPlace(result.code, place.hash)) hooks.notice(t('visuals.placeNotDrawn', { place: place.name || placeQuery || '' }))
      else if (place.counts.guessedHeights * 2 > place.counts.buildings) hooks.notice(t('visuals.placeGuessedHeights', { count: place.counts.guessedHeights, total: place.counts.buildings }))
    }
    let playRemoved = false
    if (result.code.includes('<Visual') && !result.truncated) {
      try {
        const next = await setVisualDirection(result.code, {
          radius: dir.markdown ? readRadius(dir.markdown) : null,
          headingFont: dir.markdown ? parseDesignSpec(dir.markdown).typography.display : null,
          icons: true,
          // Its colours too, when the model's are all too pale to be seen —
          // a poster's diagram came back grey, drawn in the page's ivory and sand.
          palette: dir.markdown ? visualPaletteOf(parseColors(dir.markdown)) : null,
        })
        if (next) {
          result.code = next
          hooks.updateScreen(screenId, { code: result.code })
        }
      } catch {
        // Q1: the visual keeps its own look.
      }
      // The decor the model drew (G5): one that carries anything the allow-list
      // refuses is taken off whole, and the notice says so. On every screen
      // that drew a visual, the assistant's code included.
      try {
        const decor = await checkVisualDecor(result.code)
        if (decor.removed) {
          result.code = decor.code
          hooks.updateScreen(screenId, { code: result.code })
          hooks.notice(t('visuals.decorDropped', { count: decor.removed }))
        }
      } catch {
        // Q1: the frame cleans the decor again when it draws it.
      }
      // A playable diagram's machine (lib/visuals/play.ts): one that does not
      // hold together is taken off whole and the notice names why — the
      // diagram stays, still. The assistant's own code included, no model.
      try {
        const played = await checkVisualPlay(result.code)
        if (played.removed.length) {
          playRemoved = true
          result.code = played.code
          hooks.updateScreen(screenId, { code: result.code })
          hooks.notice(t('visuals.playDropped', { reason: t(`visuals.playIssue.${played.removed[0]}`) }))
        }
      } catch {
        // Q1: the component reads the machine tolerantly when it draws it.
      }
    }
    // Asked for and not written — no machine, or no diagram at all: said, never
    // hidden, the sentence a ticked "Schémas" gets when a page comes back
    // without one. Not after a removal, whose own notice already says why.
    if (playAsked && !playRemoved && !result.truncated && !/\bplay\s*:/.test(result.code)) hooks.notice(t('visuals.playMissing'))
    // A figure asked for and not on the page: said, for the reason the missing
    // diagram and the missing plan are — the request is never dropped in silence.
    if (figureAsked && !result.truncated && !drawsFigure(result.code)) hooks.notice(t('visuals.figureMissing'))
    // The same for a pop-up card the person chose in the picker.
    if (popupChosen && !result.truncated && !/<PopUp3D[\s/>]/.test(result.code)) hooks.notice(t('visuals.drawingMissing', { what: t('visuals.usage.subject.popup') }))
    // Every picture of the series was paid for; one the page left out is
    // worth a sentence (see lib/ultra/check.ts).
    // What the brief imposed and the code left out (lib/briefCheck.ts), and
    // the ONE correction pass that may follow — decided with the user: at most
    // one, only when a check failed, only on a brief that imposed pictures (a
    // page that merely says "carousel" never pays for it), never on an
    // assistant's own code (MCP "client" engine) nor on a cut answer. Kept only
    // if it fixed something and broke nothing the checks can see; otherwise the
    // first answer stays and the notices say what is still missing.
    {
      let missing = missingBriefImages(result.code, briefMedia)
      let unused = interactUnused(result.code, capIds)
      const worth = !req.writer && !result.truncated && briefImposesPictures && (missing.length > 0 || unused)
      if (worth) {
        const first = result.code
        try {
          const fixed = await editComponent(
            settings, briefFixInstruction(text, missing, unused), first, extraSystem, undefined, signal,
            (partial) => hooks.updateScreen(screenId, { code: partial }), caps, 'brief-fix',
          )
          const m2 = fixed.code.trim() && !fixed.truncated ? missingBriefImages(fixed.code, briefMedia) : null
          const u2 = m2 ? interactUnused(fixed.code, capIds) : true
          const better = m2 !== null && m2.length <= missing.length && (!u2 || unused) && (m2.length < missing.length || (unused && !u2))
          if (better) {
            result.code = fixed.code
            result.componentName = fixed.componentName
            hooks.notice(t('project.briefFixed', { fixed: missing.length - m2.length + (unused && !u2 ? 1 : 0) }))
            missing = m2
            unused = u2
          }
          hooks.updateScreen(screenId, { code: result.code, componentName: result.componentName })
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') throw err
          if (signal.aborted) throw err
          hooks.updateScreen(screenId, { code: first })
        }
      }
      if (missing.length) hooks.notice(t('project.briefImagesUnused', { count: missing.length, total: briefImageCount(briefMedia), list: missing.slice(0, 3).join(' · ') }))
      if (unused) hooks.notice(t('project.interactUnused'))
    }
    if (ultraRecord) {
      const said: string[] = []
      const unused = missingUltraImages(result.code, ultraRecord)
      if (unused.length) {
        said.push(t('project.ultraUnusedImages', { count: unused.length, total: ultraRecord.images.length }))
      }
      // The budget the prompt states, checked on what came back.
      const moving = ultraMotionCount(result.code)
      if (moving.over) {
        said.push(
          t('project.ultraTooMuchMotion', {
            backdrops: moving.backdrops,
            loops: moving.loops,
            maxBackdrops: ULTRA_BUDGET.backdrops,
            maxLoops: ULTRA_BUDGET.loops,
          }),
        )
      }
      if (said.length) hooks.replaceNotice(said.join(' '))
      /*
       * Text laid over a picture, read on the rendered pixels (see
       * lib/legibility.ts) — the one thing the class-based contrast audit
       * cannot see. In the background, after the screen is on the canvas:
       * about a second of rendering, no model call, and a failure to check
       * is not a finding (Q1).
       */
    }
    /*
     * Text laid over a picture, read on the rendered pixels (lib/legibility.ts)
     * — for EVERY screen that lays text over one, not only Motion Ultra's: a
     * Muse hero photo or a pinned image has the same blind spot in the
     * class-based audit. A screen with no picture is never rendered for it.
     * Local, about a second, in the background; a failure to check is not a
     * finding (Q1).
     */
    if (ultraRecord || ['/api/images/', '<Backdrop', '<MotionFilm', '<ScrollSequence', '<PointerSequence'].some((k) => result.code.includes(k))) {
      checkLegibility(result.code, frameW, pipe.format?.h ?? preset.h, caps)
        .then((hard) => {
          if (!hard.length) return
          const list = hard.slice(0, 3).map((f) => `« ${f.text.length > 40 ? f.text.slice(0, 40) + '…' : f.text} »`).join(', ')
          const line = t(ultraRecord ? 'project.ultraLegibility' : 'project.legibility', { count: hard.length, list })
          hooks.notice(line)
        })
        .catch(() => {})
    }

    /*
     * No film is made on its own any more. The composer's animation switch
     * used to decide one — "forced" rendered a film for EVERY screen, a
     * text call and minutes of the worker each time — and it is gone: page
     * animations are always on and free, and a film is made only when asked
     * for, by Motion Ultra's video background below or the Motion panel.
     */


    /*
     * Motion Ultra's video background (v2).
     *
     * The page already has the place for it — `<Backdrop slot="film">` in
     * the section the storyboard pass chose — and is already alive there in
     * CSS. What runs here is the film: made of the series' pictures
     * (lib/video/cinema.ts), rendered by the LOCAL worker (no video is
     * billed), then plugged into that slot by one attribute at a parsed
     * offset, with no call and no rewrite. Every failure leaves the section
     * exactly as designed and says so (U4).
     */
    if (project.ultra?.video && ultraRecord && !ultraFilmSection) {
      hooks.notice(t(ultraVideo ? 'project.ultraFilmNoSection' : 'project.ultraFilmUnavailable'))
    }
    if (ultraFilmSection && ultraRecord) {
      // The film is a task of its own: run here, or handed to a caller that
      // runs it once the screen is given back (`deferFilm`).
      const deferred = !!(hooks.deferFilm && hooks.filmPending)
      const stage = (label: string) => (deferred ? hooks.filmPending!(screenId, label) : hooks.motionStage(screenId, label))
      const stageDone = () => (deferred ? hooks.filmPending!(screenId, null) : hooks.motionStageDone())
      const filmTask = async (signal: AbortSignal) => {
      try {
        stage(t('project.ultraFilmStage', { step: t('project.ultraFilmCompose') }))
        const film = await makePageFilm('background', {
          brief: `The section: ${ultraFilmSection}.\n\n${text}`,
          direction: dir.markdown,
          pictures: ultraPictures,
          project: project.id,
          signal,
        })
        const now = hooks.currentScreens().find((s) => s.id === screenId)
        const plugged = now ? await plugFilmIntoSlot(now.code, absoluteUrl(`/api/video/${film.hash}`)) : null
        if (now && plugged) {
          hooks.updateScreen(screenId, {
            code: plugged,
            componentName: detectComponentName(plugged),
            previousCode: now.code,
            attachedMedia: filmMedia(film.hash),
          })
        } else {
          hooks.updateScreen(screenId, { attachedMedia: filmMedia(film.hash) })
          hooks.notice(t('project.ultraFilmNoSlot'))
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          // A deferred film stopped by its caller (the view closed) is not a
          // failure to report; one inside the run aborts the run, as before.
          if (deferred) return
          throw err
        }
        hooks.notice(t('project.ultraFilmFailed', { detail: err instanceof Error ? err.message : String(err) }))
      } finally {
        stageDone()
      }
      }
      if (deferred) hooks.deferFilm!(filmTask)
      else await filmTask(signal)
    }

    /*
     * The direction is kept only once the screen exists.
     *
     * Doing it at onAddScreen time would have changed what the whole project
     * looks like on the strength of a run the user then cancelled — and a
     * cancelled run deletes its screen, so there would be nothing left to
     * explain why every subsequent screen had changed.
     */
    if (pub) {
      // The publication keeps its own direction; the caller stores it.
    } else if (dir.establish) {
      hooks.setDesign(dir.establish)
    } else if ((redesigning || (reproducing && !project.design?.trim())) && result.code.trim()) {
      /*
       * A redesign with Muse off.
       *
       * There is no dossier to keep, so the direction is read back off the
       * screen the prompt just produced — the same derivation as "Faire de
       * cet écran mon DESIGN.md", run automatically because the user already
       * said that is what they wanted by ticking the box.
       *
       * Best-effort: the screen is finished and correct either way, and a
       * failure here only means the next screen falls back to the direction
       * that was in force before.
       *
       * A reproduction takes the same road when the project has no direction
       * yet: the site it copied becomes the project's look, so the next page
       * asked for is a page of that site and not of the global DESIGN.md.
       */
      hooks.setPhase('design')
      try {
        const derived = await deriveDesignSystem(settings, result.code, signal)
        if (derived.trim()) hooks.setDesign(derived)
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') throw err
      }
    }

    if (result.truncated) {
      // The code is cut mid-token; the preview would only show a cryptic
      // "Unterminated string constant". Say what actually happened.
      return { screenId, code: result.code, error: t('project.truncated'), direction: dir.markdown }
    } else {
      // Anti-slop lint (§5.2): flag placeholder text so the user can regenerate.
      const lint = lintSlop(result.code)
      if (!lint.ok) {
        const advisory = t('project.slop', { list: lint.violations.join(', ') })
        return { screenId, code: result.code, error: advisory, slop: advisory, direction: dir.markdown }
      }
    }
    return { screenId, code: result.code, direction: dir.markdown }
  } catch (err) {
    // A screen that was added but never received a single character is not a
    // draft, it is debris: pressing "Stop" one second in used to leave a blank
    // frame on the canvas that the user then had to find and delete by hand.
    // Anything with code in it is kept — that is work, however partial.
    if (newScreenId) {
      const added = hooks.currentScreens().find((s) => s.id === newScreenId)
      if (added && !added.code.trim()) hooks.removeScreen(newScreenId)
    }
    throw err
  }
}
