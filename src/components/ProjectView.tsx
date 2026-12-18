import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { promptRefusesUltra } from '../lib/ultra/refusal'
import { describeLibreLoss, libreActive } from '../lib/libre'
import { loadSettings, type Settings } from '../lib/settings'
import { buildDesignPreamble, isDesignActive, loadBrands, loadDesign, saveBrand, extractDesignColors, extractProductName } from '../lib/design'
import { brandOfProject, brandSection, defaultBrandId, type BrandIdentity } from '../lib/brand'
import { editComponent, fixComponent, generateComponent, fitComponent, responsiveComponent, detectComponentName, buildAnimationInstruction, ANIMATION_LEVELS, buildElementEditInstruction, buildElementsEditInstruction, tryDirectTextReplace, deriveDesignSystem, refreshDesignSystem, type AnimationLevel } from '../lib/generate'
import { designSyncOf, isDesignFresh, type DesignSync } from '../lib/designRefresh'
import {
  applyCuts,
  planGridPlacement,
  planMove,
  planRemovals,
  type Cut,
  type MoveRefusal,
  type MoveRequest,
  type PickedSource,
} from '../lib/screenElements'
import { deriveName, designForProject, newId, type AttachedMedia, type Hotspot, type Project, type ProjectUltra, type Screen, headline } from '../lib/project'
import { filmMedia } from '../lib/screenMedia'
import { api, type Plan } from '../lib/api'
import { useMedia, usePhone } from '../lib/usePhone'
import { useTimeAgo } from '../lib/timeAgo'
import { getSyncState, onSyncState, type SyncState } from '../lib/sync'
import { createPortal } from 'react-dom'
import Inspector from './Inspector'
import {
  AUTO_OPTION_ICON,
  AUTO_OPTION_LABEL,
  ComposerModeSwitch,
  OPTION_ROW,
  OptionAction,
  OptionDecided,
  OptionGroup,
  OptionToggle,
  autoOptionStatus,
} from './ComposerOptions'
import {
  autoDocImageDefault,
  autoImageDefault,
  composerAutoAvailable,
  decideComposerOptions,
  loadComposerMode,
  offeredOptions,
  runOptionsFor,
  museVideoFor,
  saveComposerMode,
  type AutoDecision,
  type AutoOption,
  type AutoVideo,
  type ComposerMode,
  type RunOptions,
} from '../lib/composerAuto'
import { BarMenu, BarMenuItem, BarMenuLabel, BarMenuRule } from './ProjectBar'
import { useAutoGrow } from '../lib/useAutoGrow'
import { useWorkChime } from '../lib/useWorkChime'
import { DEFAULT_PRESET_ID, getPreset } from '../lib/presets'
import {
  composerPageFormat,
  docFrameUpdate,
  documentPipeline,
  hintForScreen,
  pageFormatName,
} from '../lib/documentMode'
import { docFrameHeight, getPageFormat, type PageFormatId } from '../lib/pageFormats'
import { fitFindings, fitVerdict, measureFit, pageExcessPx, type FitReport, type FitVerdict } from '../lib/docExport/fit'
import DocumentDownloadDialog from './DocumentDownloadDialog'
import { captureRegion } from '../lib/capture'
import { queueThumbs } from '../lib/thumbnails'
import { proposeLinks, withoutExisting, type LinkCandidate } from '../lib/autolink'
import { selectCapabilities, resolveCapabilities, capabilitiesFor } from '../lib/capabilities/select'
import { withAnimations } from '../lib/animations'
import { isEnvironmentError, MAX_FIX_ATTEMPTS } from '../lib/previewErrors'
import { type QualityFinding } from '../lib/quality'
import { editScreen, fixScreenAudit, polishScreenCode, resolveEditDirection, screenCapabilities } from '../lib/pipeline/screenPasses'
import { restyleIntent } from '../lib/redirection'
import { ultraLoss } from '../lib/ultra/check'
import { briefImageCount, interactLossNotice } from '../lib/briefCheck'
import { extractBriefMedia } from '../lib/briefMedia'
import { closeSlot, toggleSlot, type RightSlot } from '../lib/rightSlot'
import type { ProjectAnalysis } from '../lib/projectAnalysis'
import { followRecolor } from '../lib/designFollow'
import { planPropagation, propagateInto, tokenChanges, type PropagationPlan } from '../lib/tokenPropagate'
import { LANG_NAMES, translateCode, type TranslateLang } from '../lib/translate'
import TranslateDialog from './TranslateDialog'
import FillDialog from './FillDialog'
import BrandPicker from './BrandPicker'
import RulesDialog, { ruleOfferOn, setRuleOfferOn } from './RulesDialog'
import DirectionsDialog from './DirectionsDialog'
import DiagramPicker, { type DiagramPick } from './DiagramPicker'
import { appendRule, projectRulesSection, ruleList, suggestRule } from '../lib/rules'
import { applyFill, type FillField, type FillRefusal } from '../lib/fillFields'
import { buildZip, downloadZip, downloadTsx } from '../lib/export'
import { networkFor } from '../lib/destinations'
import { sendFormatsFor, sendPictures } from '../lib/sendFormats'
import SendDialog from './SendDialog'
import { downloadBlob } from '../lib/docExport/files'
import type { WebExportKind } from '../lib/docExport/web'
import type { StackTarget } from '../lib/export/project'
import { replaceTokenHex, type DesignToken } from '../lib/designTokens'
import Welcome from './Welcome'
import Canvas from './Canvas'
import MobileProject from './MobileProject'
import type { SweptElement } from './Preview'
import DesignSystemPanel from './DesignSystemPanel'
import PresetPicker from './PresetPicker'
import ScreenThemePicker from './ScreenThemePicker'
import { EnhanceNotice, PromptEnhanceButton } from './PromptEnhancer'
import { usePromptEnhancer } from '../lib/usePromptEnhancer'
import { enhanceContextFor } from '../lib/enhancePrompt'
import { characterSection } from '../lib/characters'
import { useTextModels } from '../lib/textModels'
import ModelPicker from './ModelPicker'
import MuseReads from './MuseReads'
import {
  getScreenTheme,
  isScreenThemeId,
  promptForThemeChange,
  projectScreenType,
  themeFolds,
  themePublication,
  withScreenTheme,
  type ScreenThemeId,
} from '../lib/screenThemes'
import FoldControl from './FoldControl'
import { foldsFor, getFold, type FoldId } from '../lib/folds'
import { addPublicationPage, planPublication, runPublication } from '../lib/pipeline/publication'
import { latestPublication, type Publication, type PublicationKind } from '../lib/publication'
import DemoPlayer from './DemoPlayer'
import ProposedLinks from './ProposedLinks'
import CodeView from './CodeView'
import ShareDialog from './ShareDialog'
import VersionsPanel from './VersionsPanel'
import VersionCompare, { type CompareSource } from './VersionCompare'
import ScreenHistoryDialog from './ScreenHistoryDialog'
import { useVersions } from '../lib/useVersions'
import type { AddScreenOptions, ProjectIllustration } from '../lib/project'
import ReviewPanel from './ReviewPanel'
import type { ProjectReviewState } from '../lib/review'
import type { DemoScenario } from '../lib/flows'
import { currentBranch, type VersionFull } from '../lib/versions'
import ScreenNotesDialog from './ScreenNotesDialog'
import { SaveDesignDialog } from './DesignLibrary'
import DesignSpecSheet from './DesignSpecSheet'
import { setUsageProject } from '../lib/proxy'
import { DesignViews } from './DesignWebPreview'
import { type PickInfo } from './Preview'
import MusePanel from './MusePanel'
import Bibliotheque, { type MediaTab } from './Bibliotheque'
import { SaveTemplateDialog, TemplateEditBar } from './DesignModels'
import { instantiateScreens, type ProjectTemplate } from '../lib/templates'
import ImageLightbox from './ImageLightbox'
import FilmLightbox from './FilmLightbox'
import ScreenImagesDialog from './ScreenImagesDialog'
import ScreenFramesDialog from './ScreenFramesDialog'
import ScreenVisualDialog from './ScreenVisualDialog'
import VideoExportDialog from './VideoExportDialog'
import MotionReviseDialog from './MotionReviseDialog'
import AuditPanel from './AuditPanel'
import ImageSourceControl, { DocumentImageControl } from './ImageSourceControl'
import {
  buildSiteReferenceSection,
  partsUsed,
  prepareSiteShot,
  refuseSiteFile,
  SITE_PARTS_MAX,
  type SiteRefMode,
  type SiteShot,
} from '../lib/siteReference'
import { siteSourceKind } from '../lib/siteSource'
import { SiteSourceError, renderSiteSource } from '../lib/siteSourceRender'
import { buildDocumentReferenceSection, documentKindOf, type SiteDoc } from '../lib/documentSource'
import { DocumentSourceError, readDocumentFile } from '../lib/documentSourceRender'
import { SiteAttachButton, SiteShotsRow, siteDropHandlers } from './SiteReferencePicker'
import {
  documentImageChoices,
  documentPictureSectionFor,
  documentPictureSource,
  imageGenerationAvailable,
  loadDocumentImageChoice,
  saveDocumentImageChoice,
  shownDocumentImageChoice,
  type DocumentImageChoice,
} from '../lib/documentPictures'
import {
  loadImageSource,
  loadPicturesOff,
  saveImageSource,
  savePicturesOff,
  stockImageStatus,
  stockUsable,
  type ImageChoice,
  type ImageSource,
  type StockImageStatus,
} from '../lib/stockImages'
import {
  absoluteUrl,
  loadMuseConfig,
  saveMuseConfig,
  museAvailable,
  checkVision,
  checkVideoAvailability,
  type MuseConfig,
  type MuseResult,
  type GeneratedSlotImage,
  type MuseVideoAvailability,
  type MuseRead,
} from '../lib/muse'
import { imageUrl, listLibrary, pinInserts, uploadImage, type LibraryImage, type PinnedImage } from '../lib/imageLibrary'
import type { PdfImportResult } from './PdfImportDialog'
import { videoPosterUrl, type PinnedVideo } from '../lib/videoLibrary'
import {
  fetchVideoAccess,
  awaitVideoJob,
  motionNotices,
  proposeVideoTimeline,
  startVideoRender,
  videoStreamUrl,
  BRIEF_MAX_LENGTH,
  type MotionKindOffer,
} from '../lib/video/client'
import { toRenderInputFrom } from '../lib/video/draft'
import { holdNavigation, navigationHold, releaseNavigation } from '../lib/navigationHold'
import { pageScenesIn } from '../lib/video/pageScenes'
import { themeFromBrief } from '../lib/video/briefTheme'
import { directionBriefFrom } from '../lib/video/directionBrief'
import { filmPlacementInstruction, placementCapability, type FilmPlacement } from '../lib/video/filmPlacement'
import { matchImagesToScreens } from '../lib/imageBackfill'
import {
  identityOrLayoutReference as referenceFor,
  joinSystem,
  runNewScreen,
  type NewScreenHooks,
  type NewScreenRequest,
} from '../lib/pipeline/newScreen'
import { runFlowCompanions } from '../lib/pipeline/flowCompanions'
import FlowCountDialog from './FlowCountDialog'
import { readCampaignFacts, runCampaign, writePublicationPack } from '../lib/pipeline/campaign'
import { updateCampaignPiece } from '../lib/pipeline/campaignUpdate'
import { CAMPAIGN_FORMAT_IDS, type Campaign, type CampaignFormatId } from '../lib/campaign'
import type { PackCaption, PackNetwork } from '../lib/publicationPack'
import CampaignPanel, { type PieceResult } from './CampaignPanel'
import { setDocFormat } from '../lib/visuals/read'
import IllustratePanel from './IllustratePanel'
import { blockName, type TextBlock } from '../lib/visuals/textBlocks'
import { VISUAL_PLAY_SECTION, VISUAL_THEME, VISUALS_CAP, requestAsksForPlay, requestAsksForVisual, themeDrawsVisuals, type VisualFamily } from '../lib/visuals/families'
import { checkVisualPlay } from '../lib/visuals/check'
import { FIGURE_CAP, requestAsksForFigure } from '../lib/figures'
import { stillDocumentNotice, stillDocumentSection, webOnlyAsked } from '../lib/visuals/usage'
import { rankDiagramChoices, type DiagramRanking } from '../lib/visuals/choose'
import { pickFits, type DrawingChoice, type Support } from '../lib/visuals/drawings'
import { flowFromScreenInstruction, flowScreenName, knownRoutes, loadFlowsOn, missingRoutes, readFlow, saveFlowsOn } from '../lib/flows'
import { getLang, useT, type TranslationKey } from '../i18n'
import { Banner, Button, Icon, IconButton, MockyLoader, Modal, Select, type IconName } from '../ui'
import { isLocked, setLocks } from '../lib/locks'
import {
  BLOCK_ATTR,
  blockInstances,
  createBlock,
  deleteBlock,
  extractBlock,
  insertBlock,
  instanceAt,
  listBlocks,
  markInstance,
  refreshInstances,
  updateBlock,
  type Block,
  type BlockInstance,
  type BlockKind,
  type Extraction,
} from '../lib/blocks'
import { BlockLibraryDialog, BlockSaveDialog } from './BlockDialogs'
import ResponsiveCompare, { type CorrectResult } from './ResponsiveCompare'

/** Translation keys per animation state — resolved at render, like every label. */
/** Fixed viewport formats offered in the screen context menu. */
type ViewportFormat = 'mobile' | 'tablet' | 'desktop' | 'full'
const VIEWPORTS: Record<Exclude<ViewportFormat, 'full'>, { w: number; h: number; device: 'iphone' | 'none' }> = {
  mobile: { w: 390, h: 844, device: 'iphone' },
  tablet: { w: 768, h: 1024, device: 'none' },
  desktop: { w: 1280, h: 1024, device: 'none' },
}

const FRAME_PREF_KEY = 'mocky.showFrame'
/*
 * The composer field, in px: two lines of body text when empty (py-2, a 24 px
 * line, the border), and about nine before it scrolls — a long brief stays
 * readable without the bar covering the board it describes.
 */
const COMPOSER_MIN_H = 66
const COMPOSER_MAX_H = 240
const BRIEF_PREF_KEY = 'mocky.brief.open'

/** One-tap recolor swatches offered in the no-code Modify panel (Lot C.2). */
const MODIFY_SWATCHES: { nameKey: string; hex: string }[] = [
  { nameKey: 'project.colorInk', hex: '#0f172a' },
  { nameKey: 'project.colorWhite', hex: '#ffffff' },
  { nameKey: 'project.colorRed', hex: '#ef4444' },
  { nameKey: 'project.colorAmber', hex: '#f59e0b' },
  { nameKey: 'project.colorGreen', hex: '#10b981' },
  { nameKey: 'project.colorBlue', hex: '#3b82f6' },
  { nameKey: 'project.colorIndigo', hex: '#6366f1' },
  { nameKey: 'project.colorFuchsia', hex: '#d946ef' },
]

/** Animation intensities, as dictionary keys — the labels are translated at render. */
const ANIMATION_LEVEL_KEYS: Record<AnimationLevel, string> = {
  subtle: 'project.animSubtle',
  moderate: 'project.animModerate',
  rich: 'project.animRich',
}

/** Decisive recolor instruction: acts on bg for filled elements, text otherwise. */
function recolorChange(hex: string): string {
  return `Change this element's color to ${hex}. If it has a background color (a bg-* class or a background style), replace the background; otherwise change its text color. Prefer an arbitrary Tailwind value like bg-[${hex}] or text-[${hex}]. Keep any text readable (adjust the text color to contrast if needed). Change nothing else.`
}

const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

/** Why a drag was not written, as dictionary keys. `same` is no notice at all. */
const MOVE_REFUSALS: Record<Exclude<MoveRefusal, 'same'>, TranslationKey> = {
  root: 'project.moveRoot',
  unknown: 'project.moveUnknown',
  computed: 'project.moveComputed',
  repeated: 'project.moveRepeated',
  container: 'project.moveContainer',
  className: 'project.moveClassName',
  component: 'project.moveComponent',
}


const EXAMPLE_KEYS = ['project.example1', 'project.example2', 'project.example3']

/** The three export targets, as [stack, label key, hint key]. */
/** `sendFor` when it is the project's code being sent, not one of its screens. */
const SEND_PROJECT = '@project'

const EXPORT_TARGETS: [StackTarget, string, string][] = [
  ['shadcn', 'project.exportShadcn', 'project.exportShadcnHint'],
  ['plain', 'project.exportPlain', 'project.exportPlainHint'],
  ['daisyui', 'project.exportDaisy', 'project.exportDaisyHint'],
]

/**
 * A toolbar action that folds into the "Plus" menu below md.
 *
 * Data rather than JSX because the bar and the menu offer the same eight
 * actions, and the alternative was copying eight blocks of `onClick` — which is
 * how a mode ends up toggling on the bar and doing nothing in the menu. (Count
 * them in `foldedTools` before trusting that number; it said six for two tools
 * longer than it was true.)
 */
type FoldedTool = {
  id: string
  icon: IconName
  /** Only for glyphs that read a size larger than the rest; 16 otherwise. */
  iconSize?: number
  label: string
  title: string
  active?: boolean
  disabled?: boolean
  /** Draws the group rule before this one, the way the bar always has. */
  startsGroup?: boolean
  onClick: () => void
}

export default function ProjectView({
  project,
  onAddScreen,
  onUpdateScreen,
  onRemoveScreen,
  onOpenSettings,
  onOpenDesign,
  designNonce = 0,
  onBack,
  onSetReference,
  onRenameProject,
  onSetDesign,
  onSetUltra,
  onRestoreVersion,
  onSetBranch,
  reviewState,
  onReviewChanged,
  onSetScenarios,
  onSetCampaign,
  onSetIllustration,
  onSetPublication,
  onSetUseBrand,
  onSetCreative,
  onSetRules,
  onSetAnalysis,
  onSetCreations,
  onSetTemplateLink,
  allProjects,
  onUpdateScreenIn,
  initialFocusScreenId,
  plan = 'plus',
  libreAccess = false,
}: {
  project: Project
  onAddScreen: (screen: Omit<Screen, 'x' | 'y'>, opts?: AddScreenOptions) => void
  onUpdateScreen: (screenId: string, patch: Partial<Screen>) => void
  onRemoveScreen: (screenId: string) => void
  onOpenSettings: () => void
  onOpenDesign: () => void
  /** Bumped when the DESIGN.md overlay closes, so this view re-reads the file. */
  designNonce?: number
  onBack: () => void
  onSetReference: (screenId: string | null) => void
  onRenameProject: (name: string) => void
  /** Set this project's own design direction, or null to fall back to DESIGN.md. */
  onSetDesign: (markdown: string | null, sync?: DesignSync) => void
  /** Switch Motion Ultra on for this project (with its picture count), or off with null. */
  onSetUltra: (ultra: ProjectUltra | null) => void
  /** Replace the working copy with a saved version (lib/versions.ts — it was saved first). */
  onRestoreVersion: (version: VersionFull) => void
  /** Put the working copy on another branch, keeping its screens (null = the main one). */
  onSetBranch: (branch: string | null) => void
  /** This project's approval status, read off its newest review round (lib/review.ts). */
  reviewState?: ProjectReviewState
  /** A round was sent, closed or read: the status badges should ask again. */
  onReviewChanged?: () => void
  /** Replace the project's demo scenarios (lib/flows.ts). */
  onSetScenarios?: (scenarios: DemoScenario[]) => void
  /** Replace the project's campaign brief (lib/campaign.ts); undefined clears it. */
  onSetCampaign?: (campaign: Campaign | undefined) => void
  /** The text "Illustrate a text" works from (IllustratePanel). */
  onSetIllustration?: (illustration: ProjectIllustration | undefined) => void
  /** Add or replace one of this project's publications (lib/publication.ts). */
  onSetPublication?: (publication: Publication) => void
  /** Use the account's brand identity in this project, or stop (lib/brand.ts). */
  onSetUseBrand?: (on: boolean, brandId?: string) => void
  /** Créatif or Normal for this project (lib/creative.ts). */
  onSetCreative?: (on: boolean) => void
  /** Replace the project's rules (lib/rules.ts). */
  onSetRules?: (rules: string | undefined) => void
  /** The project's audits (lib/projectAnalysis.ts), from the Audit panel's "Le projet" tab. */
  onSetAnalysis?: (analysis: ProjectAnalysis | undefined) => void
  /** The project may make what the kit lacks (lib/creations). */
  onSetCreations?: (on: boolean) => void
  /** Link the project to the template it edits, or (null) let it go (`TemplateEditBar`). */
  onSetTemplateLink?: (templateId: string | null) => void
  /** Every project of the account: a block's change reaches its copies in the others too (lib/blocks.ts). */
  allProjects?: Project[]
  /** Write a screen of ANOTHER project. Only a block update does, and only on a click. */
  onUpdateScreenIn?: (projectId: string, screenId: string, patch: Partial<Screen>) => void
  /** A screen to select and centre on when the project opens — a /p/ link named it. */
  initialFocusScreenId?: string
  /** The account's plan (server/plan.js): on `free`, pictures come from the free libraries only. */
  plan?: Plan
  /** The server lets this account write beyond the kits — every account since 2026-11-29 (server/libre.js). */
  libreAccess?: boolean
}) {
  const t = useT()
  const [prompt, setPrompt] = useState('')
  /** The composer's field grows with the request (lib/useAutoGrow.ts): two lines empty, a scroll past the ceiling. */
  const composerField = useRef<HTMLTextAreaElement>(null)
  useAutoGrow(composerField, prompt, COMPOSER_MIN_H, COMPOSER_MAX_H)
  const [busy, setBusy] = useState(false)
  const [phase, setPhase] = useState<'auto' | 'diagram' | 'planning' | 'generating' | 'muse' | 'design' | 'ultra' | 'site' | 'sitePictures' | 'docPicture' | null>(null)
  /**
   * Motion Ultra paused for the next generations, from the composer.
   *
   * The project decides whether it is an Ultra project; this is the composer's
   * "not this one". Kept for the session rather than spent on one generation:
   * someone who pauses it to add three plain settings screens should not have
   * to pause it three times. Not persisted — a reload hands the decision back
   * to the project.
   */
  const [ultraPaused, setUltraPaused] = useState(false)
  /** Where a running Motion Ultra pass is: "storyboard", "images 2/6"… */
  const [ultraStage, setUltraStage] = useState<string | null>(null)
  // Declared up here because `ultraActive` needs it; filled by the same
  // /api/video/status probe as `motionAvail` below.
  const [ultraCountsAllowed, setUltraCountsAllowed] = useState<number[] | null>(null)
  /**
   * The Motion Ultra series sizes this account may use (Admin → Motion Ultra).
   * Unknown reads as both: the server is the gate — it refuses a series size it
   * was not given — so the composer only ever hides what would be refused.
   */
  const ultraCounts = ultraCountsAllowed ?? [3, 6]
  /*
   * Motion Ultra is ON for every new screen since 2026-11-29 — the user's
   * decision, which removed its switch — wherever the account may use a series
   * at all. The one way out is the request itself (`promptRefusesUltra`, read
   * at generation time).
   */
  const ultraActive = ultraCounts.length > 0
  /** The size a generation will use: the project's, or the first one allowed. */
  const ultraCount = project.ultra && ultraCounts.includes(project.ultra.count) ? project.ultra.count : ultraCounts[0]
  /**
   * "Cette génération redéfinit la direction" — armed by hand, spent on use.
   *
   * A project keeps one design direction; this is the composer's way of saying
   * the next prompt replaces it. Deliberately not persisted: a flag that
   * survived a reload would be a standing instruction to redesign, which is the
   * opposite of what a one-shot means.
   */
  const [redesign, setRedesign] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // --- Muse — optional design-intelligence pass before generation ---
  const [museConfig, setMuseConfig] = useState<MuseConfig>(() => loadMuseConfig())
  /** The composer's "Parcours": new screens are pages of a working prototype (lib/flows.ts). */
  const [flowsOn, setFlowsOnState] = useState<boolean>(() => loadFlowsOn())
  /**
   * The composer's "Schémas": the request's facts are drawn as diagrams on a
   * document, whatever words it used. For this composer's session only — a
   * diagram is a wish about one piece, not a project setting.
   */
  const [diagramsOn, setDiagramsOn] = useState(false)
  /** The drawing chosen ahead of the run with "Choisir"; consumed by the next new screen. */
  const [preDrawing, setPreDrawing] = useState<DiagramPick | null>(null)
  /** The screen "Générer le parcours…" was asked of: its dialog asks how many screens. */
  const [flowCountFor, setFlowCountFor] = useState<string | null>(null)
  const toggleFlows = useCallback(() => {
    setFlowsOnState((on) => {
      saveFlowsOn(!on)
      return !on
    })
  }, [])
  /**
   * Where this browser wants a generation's pictures from — made by the image
   * model, or found in the free libraries. Remembered like Muse's own choices.
   */
  const [imageSource, setImageSourceState] = useState<ImageSource>(() => loadImageSource())
  const setImageSource = useCallback((s: ImageSource) => {
    setImageSourceState(s)
    saveImageSource(s)
  }, [])
  /** "Aucune": no new picture outside Motion Ultra. Kept apart from the source (lib/stockImages.ts). */
  const [picturesOff, setPicturesOffState] = useState<boolean>(() => loadPicturesOff())
  /** Which free libraries this ACCOUNT may use; null until the server answered. */
  const [stockImages, setStockImages] = useState<StockImageStatus | null>(null)
  // Every model call made from this view is filed under this project in the
  // administrator's spending (lib/proxy.ts → server/admin/spend.js).
  useEffect(() => {
    setUsageProject(project.id)
    return () => setUsageProject(null)
  }, [project.id])
  useEffect(() => {
    const ac = new AbortController()
    stockImageStatus(ac.signal).then((s) => !ac.signal.aborted && setStockImages(s))
    return () => ac.abort()
  }, [])
  const stockImagesUsable = stockUsable(stockImages)
  /**
   * The source a generation actually uses. A saved "free" on an account that
   * lost access, or an instance whose key was removed, is honoured as "AI"
   * without touching the preference — the same degradation Muse's image mode
   * makes when the model loses vision.
   */
  //
  // On the free plan "IA" is not offered: the image generator refuses a free
  // account (server/plan.js), so its pictures come from the free libraries
  // whatever this browser once chose — and the preference is left alone, for
  // the day the account moves to the standard plan.
  const freePlan = plan === 'free'
  /** New screens of this project are made in Libre (lib/libre.ts): access AND the project's switch. */
  const libreOn = libreActive({ libre: libreAccess }, project)
  const effectiveImageSource: ImageSource = (imageSource === 'stock' || freePlan) && stockImagesUsable ? 'stock' : 'ai'
  /*
   * The composer's "Images" choice as drawn: the doors this account can open,
   * and "Aucune" except while Motion Ultra is on — its series IS the pictures,
   * and it is paused from its own control right beside this one. So "Aucune"
   * also yields to Motion Ultra in what a run does, or the choice drawn
   * ("IA") and the run (no picture on a site capture) would disagree.
   *
   * A free account with no library has no source at all: its pictures are off
   * rather than a generation the server refuses on every screen.
   */
  const imageChoices: ImageChoice[] = [
    ...(freePlan ? [] : (['ai'] as const)),
    ...(stockImagesUsable ? (['stock'] as const) : []),
    ...(ultraActive ? [] : (['none'] as const)),
  ]
  const noPictureSource = freePlan && !stockImagesUsable
  const runPicturesOff = (picturesOff || noPictureSource) && !ultraActive
  const imageChoiceShown: ImageChoice = runPicturesOff ? 'none' : effectiveImageSource
  const onImageChoice = useCallback(
    (c: ImageChoice) => {
      const off = c === 'none'
      setPicturesOffState(off)
      savePicturesOff(off)
      if (!off) setImageSource(c)
    },
    [setImageSource],
  )
  /**
   * A DOCUMENT's own picture: "Sans image" unless this browser chose a source
   * for documents (lib/documentPictures.ts). Its own preference, not the one
   * above — that one's "AI" default is what billed a picture per flyer.
   */
  const [docImageChoice, setDocImageChoiceState] = useState<DocumentImageChoice>(() => loadDocumentImageChoice())
  const setDocImageChoice = useCallback((c: DocumentImageChoice) => {
    setDocImageChoiceState(c)
    saveDocumentImageChoice(c)
  }, [])
  /** Whether this instance can generate a picture at all; null until asked. */
  const [imageGenOk, setImageGenOk] = useState<boolean | null>(null)
  useEffect(() => {
    const ac = new AbortController()
    imageGenerationAvailable(ac.signal).then((ok) => !ac.signal.aborted && setImageGenOk(ok))
    return () => ac.abort()
  }, [])
  const docImageDoors = { generation: imageGenOk, stock: stockImagesUsable }
  const docImageChoicesNow = documentImageChoices(docImageDoors)
  const docImageShown = shownDocumentImageChoice(docImageChoice, docImageDoors)
  /** Null: this document gets no picture of its own. */
  const docPictureSource = documentPictureSource(docImageChoice, docImageDoors)
  /*
   * The composer's Auto mode (lib/composerAuto.ts): drawn only where this
   * account has a decision model. Auto decides one run's options and writes
   * no preference, so everything above stays Manual's.
   */
  const [composerMode, setComposerModeState] = useState<ComposerMode>(() => loadComposerMode())
  const [autoAvail, setAutoAvail] = useState(false)
  useEffect(() => {
    const ac = new AbortController()
    composerAutoAvailable(ac.signal).then((ok) => !ac.signal.aborted && setAutoAvail(ok))
    return () => ac.abort()
  }, [])
  const autoMode = autoAvail && composerMode === 'auto'
  /** What the last Auto run was asked and answered; null before one, or after switching modes. */
  const [autoLast, setAutoLast] = useState<{ decision: AutoDecision | null; offered: AutoOption[] } | null>(null)
  const setComposerMode = useCallback((m: ComposerMode) => {
    setComposerModeState(m)
    saveComposerMode(m)
    setAutoLast(null)
  }, [])
  /*
   * Auto's pictures: the free libraries by default, and still the person's to
   * change — "AI" without going back to Manual (the user's rule). Kept for the
   * page only: a reload starts Auto on free photos again.
   */
  const [autoImage, setAutoImage] = useState<ImageChoice | null>(null)
  const [autoDocImage, setAutoDocImage] = useState<DocumentImageChoice | null>(null)
  const autoImageChoices: ImageChoice[] = [
    ...(freePlan ? [] : (['ai'] as const)),
    ...(stockImagesUsable ? (['stock'] as const) : []),
    'none',
  ]
  const autoImageShown: ImageChoice =
    autoImage && autoImageChoices.includes(autoImage) ? autoImage : autoImageDefault(autoImageChoices)
  const autoDocImageShown: DocumentImageChoice =
    autoDocImage && docImageChoicesNow.includes(autoDocImage) ? autoDocImage : autoDocImageDefault(docImageChoicesNow)
  const [museAvail, setMuseAvail] = useState<boolean | null>(null)
  const [museResult, setMuseResult] = useState<MuseResult | null>(null)
  const [museImages, setMuseImages] = useState<GeneratedSlotImage[]>([])
  const [museStage, setMuseStage] = useState<string | null>(null)
  /** The inspiration sites of the last run, and what became of each. */
  const [museReads, setMuseReads] = useState<MuseRead[]>([])
  const [museImageError, setMuseImageError] = useState<string | null>(null)
  const [museImageKind, setMuseImageKind] = useState<'stock' | null>(null)
  /* A free photo the libraries did not have is not a broken provider: the panel
     used to say "Image non générée — Vérifiez le fournisseur dans Admin" for
     both, and a person on free photos had nothing to check there. */
  const reportMuseImage = (message: string | null, kind?: 'stock') => {
    setMuseImageError(message)
    setMuseImageKind(message && kind ? kind : null)
  }
  /** null until probed: does the active model accept images? */
  const [museVision, setMuseVision] = useState<boolean | null>(null)
  /** Whether Muse will paint its own mood plate on the next run — the pipeline's rule, for the panel's words. */
  const musePlateOn = !runPicturesOff && effectiveImageSource === 'ai' && imageGenOk !== false && museVision !== false && !ultraActive
  /** auto (Mocky decides) · on (force) · off (hold still). See lib/animations. */
  /**
   * One screen's own answer about motion: animated (the default) or held still.
   *
   * Two states now. There used to be a third, "follow the composer's switch",
   * and the switch is gone — page animations are always on — so "follow" and
   * "on" became the same thing. Holding one screen still is what is left, and
   * it is what a demo or a screen recording needs.
   */
  const cycleScreenAnimations = useCallback(
    (screenId: string) => {
      const screen = screensRef.current.find((s) => s.id === screenId)
      if (!screen) return
      onUpdateScreen(screenId, { animations: screen.animations === false ? undefined : false })
    },
    [onUpdateScreen],
  )
  const [showLibrary, setShowLibrary] = useState(false)
  /** "Save as template" (Export menu): the dialog that names and keeps it. */
  const [savingTemplate, setSavingTemplate] = useState(false)
  /**
   * Which media tab the library opens on next time.
   *
   * Held here rather than inside `Bibliotheque` because the caller is what knows
   * WHY it is being opened: "Media" in the toolbar means images, "see it in
   * Media" after a render means the cut that was just made. Once the library is
   * open, which tab is showing is the user's business again — this only decides
   * the first one.
   */
  const [libraryTab, setLibraryTab] = useState<MediaTab>('images')
  /** Image opened full size (from the canvas card or the library grid). */
  const [lightboxHash, setLightboxHash] = useState<string | null>(null)
  /** The series the open picture belongs to, when the canvas opened a Motion Ultra card. */
  const [lightboxSeries, setLightboxSeries] = useState<string[] | undefined>(undefined)
  /**
   * A film opened for playback from the attached-media card on the canvas.
   *
   * The counterpart of `lightboxHash` for the other kind of attachment. A
   * sequence has no state here on purpose: it is played by scrubbing numbered
   * stills, which `VideoPlayer` already does properly inside Média — a second
   * scrubber written for one card is two players that would drift.
   */
  const [playingFilm, setPlayingFilm] = useState<string | null>(null)
  /** The screen whose images are being swapped, if any. Id, not the screen: the
   *  dialog must follow the record as it is rewritten, not a stale copy. */
  const [imagesForScreen, setImagesForScreen] = useState<string | null>(null)
  const [framesForScreen, setFramesForScreen] = useState<string | null>(null)
  /** The screen whose "Visuel…" dialog is open (ScreenVisualDialog). */
  const [visualForScreen, setVisualForScreen] = useState<string | null>(null)
  /** The screen whose "Traduire…" dialog is open, if any. */
  const [translateFor, setTranslateFor] = useState<string | null>(null)
  // The size comparison's screen (ResponsiveCompare).
  const [responsiveFor, setResponsiveFor] = useState<string | null>(null)
  /** What "Envoyer vers une application" is sending: a screen's id, or the project's code. */
  const [sendFor, setSendFor] = useState<string | null>(null)
  const [fillFor, setFillFor] = useState<string | null>(null)
  /** The project's rules dialog (lib/rules.ts). */
  const [rulesOpen, setRulesOpen] = useState(false)
  /** Three art directions to choose from (DirectionsDialog). */
  const [directionsOpen, setDirectionsOpen] = useState(false)
  /**
   * Auto suggested a PAID video clip: the run waits on the person's answer
   * (`askAiVideo`). A paid clip is a choice a person makes, never a guess —
   * the pictures' rule, said for a clip that costs more than a picture.
   */
  const [aiVideoAsk, setAiVideoAsk] = useState<((answer: 'ai' | 'motion' | 'none') => void) | null>(null)
  /**
   * The diagram the person picks before a run that draws one (G6,
   * lib/visuals/choose.ts): the picker opens at once, the ranking fills it, and
   * the run waits on the answer — a family, or null when the person cancelled.
   */
  const [diagramAsk, setDiagramAsk] = useState<{
    ranking: DiagramRanking | null
    /** Where the screen goes, when its type says it; null: the window asks. */
    support: Support | null
    text: string
    places: boolean
    answer: (pick: DiagramPick | null) => void
  } | null>(null)
  function askDiagram(req: { text: string; screenType: string | null; support: Support | null }, settings: Settings, signal: AbortSignal): Promise<DiagramPick | null> {
    return new Promise((resolve) => {
      let open = true
      const answer = (pick: DiagramPick | null) => {
        if (!open) return
        open = false
        signal.removeEventListener('abort', onAbort)
        setDiagramAsk(null)
        resolve(pick)
      }
      const onAbort = () => answer(null)
      signal.addEventListener('abort', onAbort)
      const base = { support: req.support, text: req.text, answer }
      setDiagramAsk({ ...base, ranking: null, places: false })
      // The ranking and whether this instance reads maps: asked together, and
      // neither holds the window up — a plan nobody can read is not offered.
      void Promise.all([
        rankDiagramChoices({ ...req, lang: getLang() === 'en' ? 'en' : 'fr' }, settings, signal).catch((): DiagramRanking => ({ families: [], drawings: [] })),
        api.places.status().then((p) => !!p.enabled).catch(() => false),
      ]).then(([ranking, places]) => {
        if (open) setDiagramAsk({ ...base, ranking, places })
      })
    })
  }
  function askAiVideo(): Promise<'ai' | 'motion' | 'none'> {
    return new Promise((resolve) => {
      setAiVideoAsk(() => (answer: 'ai' | 'motion' | 'none') => {
        setAiVideoAsk(null)
        resolve(answer)
      })
    })
  }
  /**
   * "Retenir comme règle ?" after a correction: the rule as the person will
   * keep it (prefilled with the correction's words) and where.
   */
  const [ruleOffer, setRuleOffer] = useState<{ text: string; target: 'project' | 'brand' } | null>(null)
  const [showVideoExport, setShowVideoExport] = useState(false)
  /**
   * The render this session last started, kept here rather than in the dialog.
   *
   * A render takes minutes and the panel is a modal over the canvas, so closing
   * it while the queue works is the normal thing to do. Held inside the dialog,
   * the job id would die with it and the finished file would have no route back
   * to the person who asked for it — the download link is reachable only through
   * the id, and nothing else in the interface lists past exports.
   */
  const [videoJobId, setVideoJobId] = useState<string | null>(null)
  const [pinnedImages, setPinnedImages] = useState<PinnedImage[]>([])
  /** The brief above the composer. Folded by default: open, it eats the canvas. */
  /*
   * Folded on every touch device, whatever was remembered: unfolded, the brief
   * is the whole Muse panel, and on a phone or a tablet it stood between the
   * person and the project they had just opened. The remembered choice is a
   * desk's, where the column has room for it.
   */
  const [briefOpen, setBriefOpen] = useState(
    () => localStorage.getItem(BRIEF_PREF_KEY) === '1' && !window.matchMedia?.('(pointer: coarse)').matches,
  )
  const updateMuse = useCallback((c: MuseConfig) => {
    setMuseConfig(c)
    saveMuseConfig(c)
  }, [])
  /**
   * A sequence chosen from the library for the next screen.
   *
   * At most one, because a screen has one hero. When it is set, the generation
   * skips the provider entirely — which is how an instance with no fal account
   * still gets a scroll sequence, using footage the user imported themselves.
   *
   * Read from the Muse settings rather than held here: it can also be chosen
   * from the standalone Media page, which has no project in scope, and it has
   * to survive a reload like every other Muse choice.
   */
  const pinnedVideo = museConfig.videoPin
  const setPinnedVideo = useCallback(
    (pin: PinnedVideo | null) => {
      // Choosing a sequence implies wanting the effect; see setMuseVideoPin.
      updateMuse({ ...museConfig, videoPin: pin, video: pin ? true : museConfig.video })
    },
    [museConfig, updateMuse],
  )
  // The Muse toggle washes the accent through its label whenever Muse is off —
  // here as well as on the first-screen composer, because this is the one a
  // user with projects actually sees. See `.muse-sweep` in index.css.
  const museHint = !museConfig.enabled
  const toggleMuse = useCallback(() => {
    updateMuse({ ...museConfig, enabled: !museConfig.enabled })
  }, [museConfig, updateMuse])
  const togglePin = useCallback((img: LibraryImage) => {
    setPinnedImages((arr) =>
      arr.some((p) => p.hash === img.hash)
        ? arr.filter((p) => p.hash !== img.hash)
        : [...arr, { hash: img.hash, url: imageUrl(img.hash), label: img.prompt.slice(0, 40) }],
    )
  }, [])
  /** What a chosen picture is for — ticked in the library or in the Muse panel. */
  const setPinUse = useCallback((hash: string, use: { insert: boolean; inspire: boolean }) => {
    setPinnedImages((arr) => arr.map((p) => (p.hash === hash ? { ...p, ...use } : p)))
  }, [])
  const abortRef = useRef<AbortController | null>(null)
  /** The screen whose Motion film the revise dialog is asking about, or null when it is closed. */
  const [reviseFilmScreenId, setReviseFilmScreenId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [presetId, setPresetId] = useState<string>(DEFAULT_PRESET_ID)
  /**
   * The screen type for the NEXT screen (lib/screenThemes.ts). It starts on the
   * type this project's latest screen was made with and STAYS armed after a
   * generation (`projectScreenType` says why: a flyer's recto came back as a
   * website once the menu had gone back to nothing). The screen keeps it
   * (`Screen.theme`) for Regenerate.
   */
  const [themeId, setThemeId] = useState<ScreenThemeId | null>(() => projectScreenType(project.screens).theme)
  /**
   * The page format picked for DOCUMENT types, starting — like the type — on
   * the latest screen's. Null until one is known: the type's own default stands
   * until then (`composerPageFormat`), and the app preset is kept untouched
   * beside it.
   */
  const [pageFormatId, setPageFormatId] = useState<PageFormatId | null>(() => projectScreenType(project.screens).page)
  /**
   * Flat sheet or folded leaflet, for a type that folds (lib/folds.ts) —
   * remembered from the latest screen like the size, and offered only on the
   * sizes that can take it (`foldsFor`).
   */
  const [foldId, setFoldId] = useState<FoldId | null>(() => projectScreenType(project.screens).fold)
  /** The document whose download dialog is open, or null. */
  const [downloadDocId, setDownloadDocId] = useState<string | null>(null)
  /**
   * The overflow already reported per document, so a page that runs past its
   * edge is named once per distinct answer rather than on every re-measure.
   */
  const docOverflowSaid = useRef<Record<string, string>>({})
  /**
   * The one panel over the canvas' top-right corner — see lib/rightSlot.ts.
   *
   * One value and not three booleans: the Design System inspector, the audit
   * panel and the Links list all live at `absolute right-4 top-11`, and as
   * separate flags two of them could be — and were — open at once, painting over
   * each other with no z-index to settle it.
   */
  // Open on Style where the inspector has a column of its own (xl): the
  // reference shows it, and an empty right edge reads as a missing panel.
  // Narrower, it would float over the canvas the moment a project opens.
  const [rightSlot, setRightSlot] = useState<RightSlot>(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(min-width: 1280px)').matches ? 'system' : null,
  )
  const linkMode = rightSlot === 'links'
  const showSystem = rightSlot === 'system'
  const showAudit = rightSlot === 'audit'
  const showVersions = rightSlot === 'versions'
  const showReview = rightSlot === 'review'
  const showCampaign = rightSlot === 'campaign'
  const showIllustrate = rightSlot === 'illustrate'
  /** What the campaign panel says while one of its runs is going. */
  const [campaignProgress, setCampaignProgress] = useState<string | null>(null)
  /** What "Illustrate a text" is making, said in a line (IllustratePanel). */
  const [illustrateProgress, setIllustrateProgress] = useState<string | null>(null)
  /** How each piece came out of the last campaign update, for the panel. */
  const [campaignResults, setCampaignResults] = useState<Record<string, PieceResult>>({})
  /*
   * Stable, so the panel's save-after-typing timer is not reset by every render
   * of this view: App hands a new arrow each time.
   */
  const onSetPublicationRef = useRef(onSetPublication)
  onSetPublicationRef.current = onSetPublication
  const onSetCampaignRef = useRef(onSetCampaign)
  onSetCampaignRef.current = onSetCampaign
  const saveCampaign = useCallback((c: Campaign) => onSetCampaignRef.current?.(c), [])
  const onSetIllustrationRef = useRef(onSetIllustration)
  onSetIllustrationRef.current = onSetIllustration
  const saveIllustration = useCallback((i: ProjectIllustration | undefined) => onSetIllustrationRef.current?.(i), [])
  const [modifyMode, setModifyMode] = useState(false)
  const [pendingModify, setPendingModify] = useState<{ screenId: string; info: PickInfo; group?: PickInfo[] } | null>(null)
  /** Elements gathered with Shift or Ctrl in Modify mode, all on one screen. */
  const [pickedElements, setPickedElements] = useState<{ screenId: string; items: PickInfo[] } | null>(null)
  /** Whether the element(s) open in the Modify popup are locked (lib/locks.ts): null while it is read. */
  const [pendingLocked, setPendingLocked] = useState<boolean | null>(null)
  // The Modify popup shows a locked element as locked: what it offers there
  // would be written back by the next pass anyway (lib/locks.ts).
  useEffect(() => {
    if (!pendingModify) {
      setPendingLocked(null)
      return
    }
    const code = screensRef.current.find((s) => s.id === pendingModify.screenId)?.code ?? ''
    const items = pendingModify.group ?? [pendingModify.info]
    let live = true
    void Promise.all(items.map((i) => isLocked(code, i.source))).then((all) => live && setPendingLocked(all.length > 0 && all.every(Boolean)))
    return () => {
      live = false
    }
  }, [pendingModify])

  // ---- Reusable blocks (lib/blocks.ts) ----
  const [blocks, setBlocks] = useState<Block[] | null>(null)
  const [blocksFailed, setBlocksFailed] = useState(false)
  const [blockSave, setBlockSave] = useState<{
    screenId: string
    code: string
    ex: Extract<Extraction, { kind: 'ok' }>
    name: string
    kind: BlockKind
  } | null>(null)
  const [blockSaving, setBlockSaving] = useState(false)
  const [blockSaveError, setBlockSaveError] = useState<string | null>(null)
  /** Where the next inserted block goes: after the picked element, or at the end of the screen. */
  const [blockInsert, setBlockInsert] = useState<{ screenId: string; chain?: PickedSource[] } | null>(null)
  const [blockOffer, setBlockOffer] = useState<BlockOffer | null>(null)
  const [applyingBlocks, setApplyingBlocks] = useState(false)
  /** The copy of a block the Modify popup's element belongs to, if any. */
  const [pendingInstance, setPendingInstance] = useState<BlockInstance | null>(null)
  const allProjectsRef = useRef(allProjects)
  allProjectsRef.current = allProjects

  useEffect(() => {
    let live = true
    listBlocks()
      .then((b) => live && setBlocks(b))
      .catch(() => {
        if (!live) return
        setBlocks([])
        setBlocksFailed(true)
      })
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    if (!pendingModify || (pendingModify.group && pendingModify.group.length > 1)) {
      setPendingInstance(null)
      return
    }
    const code = screensRef.current.find((s) => s.id === pendingModify.screenId)?.code ?? ''
    let live = true
    void instanceAt(code, pendingModify.info.source).then((i) => live && setPendingInstance(i))
    return () => {
      live = false
    }
  }, [pendingModify])

  // Opening a project: copies the library has moved past are OFFERED an update,
  // never given one — the change may have been made for another client.
  const blocksChecked = useRef(false)
  useEffect(() => {
    if (!blocks?.length || blocksChecked.current) return
    blocksChecked.current = true
    void planBlockOffer(blocks, false).then((offer) => offer && setBlockOffer({ ...offer, reason: 'open' }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks])

  /** Alt+Arrow with the focus outside the frame: the frame knows the neighbours, so it is asked. */
  const [pickStep, setPickStep] = useState<{ screenId: string; delta: -1 | 1; nonce: number } | null>(null)
  /** A removal that needs an answer first: the element is drawn several times. */
  const [pendingRemoval, setPendingRemoval] = useState<{ screenId: string; code: string; count: number | null; cuts: Cut[]; item?: Cut[] } | null>(null)
  /** What the last refresh replaced, for the panel's Undo. Null: the project followed the global DESIGN.md. */
  const [designUndo, setDesignUndo] = useState<{ screenId: string; markdown: string | null } | null>(null)
  const [modifyText, setModifyText] = useState('')
  const [modifyLabelDraft, setModifyLabelDraft] = useState('')
  const [modifyHex, setModifyHex] = useState('')
  const [interactAll, setInteractAll] = useState(false)
  const [showFrame, setShowFrame] = useState(() => localStorage.getItem(FRAME_PREF_KEY) !== '0')
  /**
   * An element picked in link mode. While `list` is unset its cable is in hand
   * on the canvas (`CableConnect`); `list` means the user asked for the list of
   * screens instead — the same pick, answered from a dialog.
   */
  const [pendingLink, setPendingLink] = useState<{ screenId: string; info: PickInfo; list?: boolean } | null>(null)
  // Leaving link mode lets go of a cable in hand: it was a modal once, and
  // nothing else could happen while it was open; on the canvas it can.
  useEffect(() => {
    if (!linkMode) setPendingLink(null)
  }, [linkMode])
  const [demoStartId, setDemoStartId] = useState<string | null>(null)
  const [exportMenu, setExportMenu] = useState(false)
  /**
   * Below md the composer is a sheet over the bottom of the canvas, and its
   * options (format, the chips) fold away behind one button: open, they took
   * half a 700px-high window before a single screen could be seen.
   */
  const [narrowOptions, setNarrowOptions] = useState(false)
  /**
   * Below md, whether the composer sheet is unfolded. Unfolded, with Muse's
   * brief open above the field, it covered the whole phone: the project was
   * under it and nothing folded it away. It starts folded on a project that has
   * screens to look at, open on one that has none, and folds itself when a
   * generation starts so the screen being written can be watched.
   */
  const [sheetOpen, setSheetOpen] = useState(() => project.screens.length === 0)
  /** The toolbar's overflow menu below md. See the bar itself for why it exists. */
  const [plusMenu, setPlusMenu] = useState(false)
  /** The screen menu; `only: 'export'` is the download pill's short version of it. */
  const [menu, setMenu] = useState<{ screenId: string; x: number; y: number; only?: 'export' } | null>(null)
  /** The screen whose original request is shown (the screen menu's "see the request"). */
  const [promptScreenId, setPromptScreenId] = useState<string | null>(null)
  // An id, not the object. Holding the Screen froze whatever it contained at
  // click time: a regeneration or an auto-repair behind the open viewer left it
  // showing — and offering to copy — source the screen no longer had. Resolving
  // by id also closes the viewer by itself if the screen is deleted meanwhile.
  const [codeScreenId, setCodeScreenId] = useState<string | null>(null)
  const codeScreen = codeScreenId ? (project.screens.find((s) => s.id === codeScreenId) ?? null) : null
  const setCodeScreen = (s: Screen | null) => setCodeScreenId(s ? s.id : null)
  const contentHeights = useRef<Record<string, number>>({})

  // Esc closes the context menu / code viewer / the two toolbar dropdowns.
  // Escape is the second way out of the toolbar menus, never the only one: a
  // phone has no Escape key, so each of them also carries a tap-to-dismiss
  // backdrop. A dropdown whose only exit is a hardware key is a dropdown a
  // touch user cannot close.
  // The list of link targets too: it is the keyboard path to a link, and a
  // keyboard path with no key out of it is half of one. (A cable in hand, the
  // same pick without the list, handles its own Escape in `CableConnect`.)
  const linkListOpen = !!pendingLink?.list
  useEffect(() => {
    if (!menu && !codeScreen && !pendingModify && !plusMenu && !exportMenu && !linkListOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenu(null)
        setCodeScreen(null)
        setPendingModify(null)
        setPlusMenu(false)
        setExportMenu(false)
        setPendingLink((p) => (p?.list ? null : p))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu, codeScreen, pendingModify, plusMenu, exportMenu, linkListOpen])

  // Probe the backend once Muse is switched on (Muse needs it; frontend-only ⇒ unavailable).
  useEffect(() => {
    if (!museConfig.enabled || museAvail !== null) return
    let alive = true
    museAvailable().then((ok) => alive && setMuseAvail(ok))
    return () => {
      alive = false
    }
  }, [museConfig.enabled, museAvail])

  // Does the model accept images? Decides whether "inspiration" mode is usable.
  // Probed once per session when Muse is on; the answer is cached server-side.
  useEffect(() => {
    if (!museConfig.enabled || museAvail === false || museVision !== null) return
    let alive = true
    checkVision().then((r) => {
      if (!alive) return
      setMuseVision(r.vision)
      // A failed probe must NOT rewrite the saved choice: it used to persist
      // imageMode:'content' over the user's "Inspiration"/"Les deux", so a
      // transient probe failure silently and permanently undid their setting.
      // The mode is now only downgraded for the run in progress (see
      // `effectiveImageMode`), and the panel says why.
    })
    return () => {
      alive = false
    }
  }, [museConfig, museAvail, museVision, updateMuse])

  // Can this instance make a scroll sequence at all? Two prerequisites live in
  // two different places (a video provider in Admin, ffmpeg in the container),
  // so the answer carries which one is missing and the panel says so rather
  // than greying a box out for no stated reason.
  const [videoAvail, setVideoAvail] = useState<MuseVideoAvailability | null>(null)
  useEffect(() => {
    if (!museConfig.enabled || videoAvail !== null) return
    let alive = true
    checkVideoAvailability().then((r) => {
      if (alive && r) setVideoAvail(r)
    })
    return () => {
      alive = false
    }
  }, [museConfig.enabled, videoAvail])

  /*
   * And can it cut a Motion FILM? A different question with a different answer.
   *
   * `checkVideoAvailability` above is about the clip library: a video provider
   * in Admin and ffmpeg in the container. Motion needs neither — it needs the
   * export feature enabled for this ACCOUNT and a render worker that answers. So
   * it is `GET /api/video/status`, the route the export panel already polls, and
   * the two probes are kept apart for the reason the two features are: one letter
   * of directory name apart, and nothing else in common.
   *
   * Degrades to "not available" on any failure (Q1): a probe that throws must
   * not take the composer down, and a control that is not drawn is the honest
   * outcome of not knowing.
   */
  const [motionAvail, setMotionAvail] = useState<{ available: boolean; kinds: MotionKindOffer[]; threeD?: boolean; freeScene?: boolean; ultraFilm?: boolean } | null>(null)
  /**
   * Muse may offer an opening film a model WRITES — Motion (the page's
   * pictures, animated) and Motion Ultra (entirely drawn) alike: a worker, and
   * this account may have free scenes made. The name is from when only the
   * second existed, as "the creative film".
   */
  const creativeFilmAvailable = !!motionAvail?.available && motionAvail.freeScene === true
  /**
   * Motion Ultra's film, the drawn one, of those two: not on the free plan,
   * which keeps Motion alone (the user's decision, 2026-12-16). The server
   * says so (`ultraFilm`), and refuses the composition whatever is drawn here.
   */
  const ultraFilmAvailable = creativeFilmAvailable && motionAvail?.ultraFilm === true
  /**
   * The hero-video sources Auto may choose between, for this account: a free
   * clip where the free libraries are allowed and ffmpeg can cut one, Motion
   * where a model may write a film and the worker render it, Motion Ultra's
   * drawn film where the plan has it, a paid clip where generating is on —
   * that last one only ever SUGGESTED (askAiVideo). Motion is a film of the
   * page's photographs: on a run that will have none it is not a choice, and
   * that is Mocky's to know, not a question for a model that sees no picture.
   */
  const autoVideoChoices: Exclude<AutoVideo, 'none'>[] = [
    ...(videoAvail?.access?.stock && videoAvail.ffmpeg?.available ? (['free'] as const) : []),
    ...(creativeFilmAvailable && videoAvail?.ffmpeg?.available && !runPicturesOff ? (['motion'] as const) : []),
    ...(ultraFilmAvailable && videoAvail?.ffmpeg?.available ? (['drawn'] as const) : []),
    ...(videoAvail?.available ? (['ai'] as const) : []),
  ]
  useEffect(() => {
    // Asked once whatever Muse's state: the composer's animation switch can
    // impose a film without Muse, so whether one can be made is a question the
    // generation always needs answered.
    if (motionAvail !== null) return
    let alive = true
    fetchVideoAccess()
      .then((access) => {
        if (!alive) return
        setMotionAvail({
          available: Boolean(access.enabled && access.worker?.available),
          kinds: Array.isArray(access.motionKinds) ? access.motionKinds : [],
          // `true` only when the server says so: a permission fails shut.
          threeD: access.threeD === true,
          // The model may WRITE the opening film and the video background.
          freeScene: access.freeScene === true,
          // Motion Ultra's film: films, and a plan that has it.
          ultraFilm: access.ultraFilm === true,
        })
        if (Array.isArray(access.ultraCounts)) setUltraCountsAllowed(access.ultraCounts)
      })
      .catch(() => alive && setMotionAvail({ available: false, kinds: [] }))
    return () => {
      alive = false
    }
  }, [motionAvail])

  // Screens generated before the canvas image card existed have no imageHash,
  // even though the library still records which project each image belongs to
  // and when. Recover the link once per project (see lib/imageBackfill) so past
  // work shows its image instead of staying blank forever.
  const backfilledRef = useRef<string | null>(null)
  // Read through refs so the effect can depend on the project id ALONE.
  // `onUpdateScreen` is a fresh closure on every App render and `project.screens`
  // a fresh array, so depending on them re-ran the effect constantly — and its
  // cleanup cancelled the in-flight lookup before it could apply anything
  // (StrictMode's double-mount made that a guarantee, not a race).
  const screensRef = useRef(project.screens)
  screensRef.current = project.screens
  const updateScreenRef = useRef(onUpdateScreen)
  updateScreenRef.current = onUpdateScreen
  // Versions read the project through a ref, for the reason screensRef exists:
  // a restore must save the working copy as it is NOW (lib/useVersions.ts).
  const projectRef = useRef(project)
  projectRef.current = project
  /** The screen whose history is open, and the comparison on screen. */
  const [historyScreenId, setHistoryScreenId] = useState<string | null>(null)
  const [compare, setCompare] = useState<{ left: CompareSource; right: CompareSource; screenId?: string } | null>(null)
  /*
   * What the next automatic version of a screen will say changed — the
   * instruction of an edit, "Polish", "Restored"… Every automatic version used
   * to read "Modification" beside the screen's name, which is its FIRST prompt:
   * ten of them in a row and no way to tell which one held the dark background.
   * Set where a change is written back, read and cleared by the automatic save
   * that follows (`autoSaveScreen`). A ref, not state: nothing renders it.
   */
  const changeNotes = useRef(new Map<string, string>())
  const noteChange = useCallback((screenId: string, note: string) => {
    if (note.trim()) changeNotes.current.set(screenId, note.trim())
  }, [])

  const versions = useVersions({
    projectId: project.id,
    getProject: () => projectRef.current,
    onRestoreProject: (version) => {
      const label = version.label || new Date(version.createdAt).toLocaleString()
      for (const s of version.screens) noteChange(s.id, t('versions.note.restored', { label }))
      onRestoreVersion(version)
    },
    onSetBranch,
    onUpdateScreen: (screenId, patch) => {
      const before = screensRef.current.find((s) => s.id === screenId)?.code
      if (patch.code !== undefined) noteChange(screenId, t('versions.note.restoredScreen'))
      onUpdateScreen(screenId, patch)
      if (before !== undefined && patch.code !== undefined) followDesign(screenId, before, patch.code, { record: false })
    },
    // Shown once added, like any new screen: a version kept beside its present
    // is the thing the person wants to look at next. `setFocus` is read when it
    // is called, after this render has declared it.
    onAddScreen: (screen, opts) => {
      onAddScreen(screen, opts)
      setFocus({ screenId: screen.id, nonce: Date.now() })
    },
    t,
    enabled: rightSlot === 'versions' || historyScreenId !== null || compare !== null,
  })

  useEffect(() => {
    if (backfilledRef.current === project.id) return
    backfilledRef.current = project.id
    if (!screensRef.current.some((s) => !s.imageHash)) return
    listLibrary({ project: project.id })
      .then((images) => {
        // Idempotent: only ever fills an empty imageHash, so applying it after a
        // re-render (or a remount) is harmless.
        for (const m of matchImagesToScreens(screensRef.current, images, project.id)) {
          updateScreenRef.current(m.screenId, { imageHash: m.hash })
        }
      })
      .catch(() => {
        // Backend absent (frontend-only mode) — nothing to recover, never fail.
      })
  }, [project.id])
  const [highlightHotspot, setHighlightHotspot] = useState<string | null>(null)
  const [focus, setFocus] = useState<{ screenId: string; nonce: number } | null>(null)
  /*
   * A screen added to the board, and the camera brought over it.
   *
   * A new screen lands wherever the board has room, often outside the view, so
   * the person pressed Generate and saw nothing happen until they went looking.
   * The canvas flies to it instead (Canvas.tsx, FOCUS_ANIM_MS), straight away —
   * the frame shows its progress while it is written.
   */
  const addScreenAndShow = useCallback(
    (screen: Parameters<typeof onAddScreen>[0], opts?: AddScreenOptions) => {
      onAddScreen(screen, opts)
      setFocus({ screenId: screen.id, nonce: Date.now() })
    },
    [onAddScreen],
  )
  // A project link that named a screen opens on it: selected, so the composer
  // edits it, and centred, so it is the one the person sees. A screen the
  // project no longer has is simply not found — the project still opens.
  useEffect(() => {
    if (!initialFocusScreenId || !project.screens.some((s) => s.id === initialFocusScreenId)) return
    setSelectedIds([initialFocusScreenId])
    setFocus({ screenId: initialFocusScreenId, nonce: Date.now() })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFocusScreenId])
  const [annotateMode, setAnnotateMode] = useState(false)
  const [captureReq, setCaptureReq] = useState<
    { screenId: string; id: string; clientRect: { left: number; top: number; width: number; height: number } } | null
  >(null)
  const [capturing, setCapturing] = useState(false)

  /*
   * Automatic linking, in three pieces of state.
   *
   * `sweepReq` asks one screen's preview to list what could be linked FROM — a
   * nonce rather than a flag, so asking twice about the same screen is possible.
   * `proposals` is what came back, scored. Nothing is written until the user
   * says so: `Hotspot` carries no provenance, so a machine-made link would be
   * indistinguishable from one they drew, in a panel whose only affordance is a
   * delete button per row.
   */
  const [sweepReq, setSweepReq] = useState<{ screenId: string; nonce: number } | null>(null)
  const [proposals, setProposals] = useState<{ screenId: string; items: LinkCandidate[] } | null>(null)
  const [sweeping, setSweeping] = useState(false)
  /**
   * Which screen the panel will read.
   *
   * Chosen in the panel because it cannot be chosen on the canvas: Link mode
   * makes every frame pickable, so a click inside one designates an element.
   * Seeded from the canvas selection made BEFORE entering the mode, which is the
   * one moment the two agree.
   */
  const [autoLinkFrom, setAutoLinkFrom] = useState('')
  useEffect(() => {
    if (!linkMode) return
    const usable = screens.filter((s) => s.code && s.code.trim())
    if (usable.length === 0) return
    const picked = selectedIds.find((id) => usable.some((s) => s.id === id))
    setAutoLinkFrom(picked ?? usable[0].id)
    // Only when the mode opens: re-seeding on every selection change would undo
    // a choice the user had just made in the dropdown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkMode])
  const [annotations, setAnnotations] = useState<{ id: string; dataUrl: string }[]>([])
  /**
   * Screenshots of an existing site, attached from the composer (file picker,
   * paste or drop), and what they are for. Kept apart from the annotations
   * because they are not one picture each — a full page arrives cut into parts —
   * and because, on a new screen, they change which stages of the pipeline run.
   * See lib/siteReference.ts.
   */
  const [siteShots, setSiteShots] = useState<SiteShot[]>([])
  const [siteMode, setSiteMode] = useState<SiteRefMode>('reproduce')
  /**
   * What the composer's format chips show: a page format, or null for the app
   * presets. Null too while site captures are to be REPRODUCED — the type is
   * ignored then (the captures are the brief), so the next screen is not a
   * document and the chips must not say it will be.
   */
  const composerPage = composerPageFormat(siteShots.length > 0 && siteMode === 'reproduce' ? null : themeId, pageFormatId)
  /*
   * "Schémas" is there for EVERY type of screen since 2026-12-13 (the user's
   * rule, after their first real page): it used to be a document's alone, and a
   * web page could reach a playable diagram or a technical figure only by words
   * nobody had been told. Ticked, the run opens the picker, which offers what
   * that screen can carry (lib/visuals/drawings.ts). A Visual always opens it —
   * the page IS the drawing — so its toggle is on and says so.
   */
  const diagramsIncluded = themeId === VISUAL_THEME
  const diagramsOffered = !diagramsIncluded
  const diagramsUnavailable = diagramsOffered ? null : t('composer.diagramsIncluded')
  /*
   * "Choisir", on the Schémas option: the same window, opened NOW rather than
   * at the next generation (the user, after their first run through it). The
   * choice waits in `preDrawing` and the run takes it without asking again —
   * as long as it still fits where the screen goes (`pickFits`): a drawing
   * chosen for a web page is not carried onto a flyer in silence.
   */
  const composerSupport: Support | null = themeId ? (composerPage ? 'print' : 'web') : null
  const preChosen = pickFits(preDrawing, composerSupport) ? preDrawing : null
  const preChosenName = preChosen
    ? preChosen.choice.kind === 'family'
      ? t(`visuals.family.${preChosen.choice.family}`)
      : t(`visuals.usage.subject.${preChosen.choice.kind}`)
    : null
  const diagramsAction = {
    label: t(preChosen ? 'composer.diagramsChange' : 'composer.diagramsChoose'),
    title: t('composer.diagramsChooseTitle'),
    onClick: () => void chooseDiagramNow(),
  }
  const diagramsHint = preChosenName ? t('composer.diagramsChosen', { name: preChosenName }) : diagramsUnavailable || t('composer.diagramsHint')
  function toggleDiagrams() {
    const next = !diagramsOn
    setDiagramsOn(next)
    // Switched off: what was chosen for it is forgotten with it.
    if (!next) setPreDrawing(null)
  }
  async function chooseDiagramNow() {
    if (diagramAsk) return
    const ac = new AbortController()
    const pick = await askDiagram({ text: prompt.trim(), screenType: themeId, support: composerSupport }, loadSettings(), ac.signal)
    if (!pick) return
    setPreDrawing(pick)
    setDiagramsOn(true)
  }
  /** The folds the composer offers right now: none unless the type folds and the size can take one. */
  const composerFolds = composerPage && themeFolds(themeId) ? foldsFor(composerPage) : []
  const composerFold = foldId && composerFolds.includes(foldId) ? foldId : null
  /** Decoding and cutting a large capture takes a moment; the thumbnail row says so. */
  const [siteReading, setSiteReading] = useState(0)
  const [siteDragOver, setSiteDragOver] = useState(false)
  /** Mirrors `siteShots` for the async reader, which outlives the render that started it. */
  const siteShotsRef = useRef<SiteShot[]>([])
  /** Whether the choice is drawn: a real choice, and a pass that puts pictures in a screen is on. */
  const imageChoiceAvailable = imageChoices.length > 1 && (museConfig.enabled || ultraActive || siteShots.length > 0)
  /*
   * The Images choice the composer DRAWS: Auto's own while Auto is on — always
   * shown there, since Muse or Motion Ultra may be switched on by the decision.
   */
  const imagePick = autoMode
    ? { value: autoImageShown, choices: autoImageChoices, onChange: setAutoImage, available: autoImageChoices.length > 1 }
    : { value: imageChoiceShown, choices: imageChoices, onChange: onImageChoice, available: imageChoiceAvailable }
  const docImagePick = autoMode
    ? { value: autoDocImageShown, choices: docImageChoicesNow, onChange: setAutoDocImage }
    : { value: docImageShown, choices: docImageChoicesNow, onChange: setDocImageChoice }
  siteShotsRef.current = siteShots
  /**
   * The screenshots each screen was built from, for THIS session only.
   *
   * "Regenerate" on a reproduced screen without its screenshots would roll an
   * unrelated page from the three words that came with them. They are not
   * persisted (see `Screen.siteRef`), so a reload loses them, and regenerate
   * then says so rather than guessing.
   */
  const siteRefsByScreen = useRef<
    Map<string, { mode: SiteRefMode; groups: number[]; parts: string[]; doc?: SiteDoc; content?: string | null; pictures?: string }>
  >(new Map())

  /**
   * Read image files into site screenshots, one after the other, each cut to
   * fit what is left of the request's budget. A refused file says why and the
   * others still go through. An .html or .zip of the site is rendered into its
   * screenshot first, in frames that keep its scripts away from Mocky
   * (lib/siteSource.ts). A PowerPoint, Word or PDF file becomes the pictures
   * of its pages, with its page format and its own text (lib/documentSource.ts).
   */
  async function addSiteFiles(files: File[]) {
    const images = files.filter((f) => f.type.startsWith('image/') || siteSourceKind(f) || documentKindOf(f))
    if (!images.length) return
    for (const file of images) {
      // Read fresh each time: a thumbnail removed while the previous file was
      // being cut must not come back with the next one.
      const shots = siteShotsRef.current
      const refusal = refuseSiteFile(file, shots)
      if (refusal) {
        setError(t(refusal as TranslationKey))
        if (refusal === 'project.siteFull') break
        continue
      }
      setSiteReading((n) => n + 1)
      try {
        const left = SITE_PARTS_MAX - partsUsed(siteShotsRef.current)
        const shot = documentKindOf(file)
          ? await readDocumentFile(file, newId(), left)
          : await prepareSiteShot(siteSourceKind(file) ? await renderSiteSource(file) : file, newId(), file.name || '', left)
        const next = [...siteShotsRef.current, shot]
        siteShotsRef.current = next
        setSiteShots(next)
        // A chart or a special shape a .pptx/.docx reader drew as a block: said
        // now, with the faithful way, before a run copies the block.
        if (shot.doc?.missed) setNotice(t('project.docApprox', { count: shot.doc.missed, kind: shot.doc.kind.toUpperCase() }))
      } catch (e) {
        setError(
          t(
            e instanceof SiteSourceError || e instanceof DocumentSourceError
              ? e.key
              : documentKindOf(file)
                ? 'project.docUnreadable'
                : siteSourceKind(file)
                  ? 'project.siteSourceFailed'
                  : 'project.siteUnreadable',
          ),
        )
      } finally {
        setSiteReading((n) => n - 1)
      }
    }
  }

  function removeSiteShot(id: string) {
    setSiteShots((arr) => arr.filter((x) => x.id !== id))
  }

  /** A pasted screenshot goes to the site references; pasted text stays text. */
  function onComposerPaste(e: React.ClipboardEvent) {
    const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith('image/'))
    if (!files.length) return
    e.preventDefault()
    void addSiteFiles(files)
  }
  /**
   * Per screen: how many repairs ran, the last error, and what to fall back on.
   *
   * `fallback` is the screen's `previousCode` at the FIRST failure — the version
   * before the write that broke it. Read later it would be useless: each repair
   * records the broken code as `previousCode`. `reverted` stops a fallback that
   * itself fails from being reverted again.
   */
  const retryRefs = useRef<Record<string, { count: number; lastError: string; fallback?: string; reverted?: boolean }>>({})
  /** In-flight auto-repairs, keyed by screen id so each can be cancelled alone. */
  const retryAborts = useRef<Map<string, AbortController>>(new Map())
  // ProjectView is mounted with key={project.id} and unmounted the moment you
  // go Back, switch project, or open Settings/Design/Media. Nothing used to stop
  // the work in flight: the provider kept streaming — and billing — for a screen
  // nobody would ever see, calling setState on a component that no longer exists.
  useEffect(
    () => () => {
      abortRef.current?.abort()
      for (const ac of retryAborts.current.values()) ac.abort()
      retryAborts.current.clear()
    },
    [],
  )
  const [generatingIds, setGeneratingIds] = useState<Set<string>>(new Set())
  // Screens being regenerated: unlike generatingIds, we DON'T stream partial
  // code into these — the existing iframe stays fully rendered until the new
  // code is ready, then swaps in one clean step (no blank/flicker).
  const [regeneratingIds, setRegeneratingIds] = useState<Set<string>>(new Set())
  // Screens whose render error the auto-fixer is currently repairing.
  const [fixingIds, setFixingIds] = useState<Set<string>>(new Set())
  /** Phone: a coarse pointer AND a narrow viewport. See lib/usePhone.ts. */
  const phone = usePhone()
  /** From md the composer is a column beside the canvas and the tools are in the top bar. */
  const wide = useMedia('(min-width: 768px)')
  /** From xl the inspector is a column too; below, it floats over the canvas. */
  const docked = useMedia('(min-width: 1280px)')
  const timeAgo = useTimeAgo()
  /** Whether the work has reached the server — the canvas bar's right end. */
  const [syncState, setSyncState] = useState<SyncState>(() => getSyncState())
  useEffect(() => onSyncState(setSyncState), [])
  /** The App bar's slot for this project's tools — see the portal in the render. */
  const [barEl, setBarEl] = useState<HTMLElement | null>(null)
  useEffect(() => {
    setBarEl(document.getElementById('mocky-project-bar'))
  }, [wide])
  const [regenLabel, setRegenLabel] = useState(() => t('canvas.regenerating'))

  /**
   * Is a Motion film mid-flight, and would leaving lose it?
   *
   * A ref rather than state: the only reader is a `beforeunload` handler, and
   * re-registering that listener on every render to close over fresh state is
   * how the listener ends up registered twice.
   *
   * The warning is honest about WHICH half is lost, and they are not the same.
   * The render itself is a server-side job on the worker and survives anything
   * the browser does — the film lands in the export store either way. What does
   * NOT survive is the browser's part: attaching it to the screen and running
   * the edit pass that writes `<MotionFilm>` into the page. Leave now and the
   * film exists in Media, and the screen that was supposed to carry it does not
   * know about it.
   */
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (!navigationHold()) return
      // The only portable way to ask: no current browser shows custom text, so
      // the sentence lives in the on-canvas badge and in `leaveProject` below.
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onLeave)
    return () => {
      window.removeEventListener('beforeunload', onLeave)
      releaseNavigation()
    }
  }, [])

  /**
   * Going back to the project list, asked about while a film is mid-flight.
   *
   * `beforeunload` covers closing the tab and reloading, and it covered NOTHING
   * the user actually did: clicking "Accueil" is an in-app callback, the page
   * never unloads, so the browser is never consulted. ProjectView simply
   * unmounts, its AbortController fires, and the composition or the placement
   * dies with no dialog and no trace — which is precisely the report, "je ne
   * vois pas de popup".
   *
   * `window.confirm` rather than the browser's own: this one gets to say what is
   * actually at stake, and the two halves are not the same. The RENDER is a
   * server-side job and survives — the film lands in Media either way. What
   * dies is the browser's half: attaching it to the screen and writing
   * <MotionFilm> into the page.
   */
  const leaveProject = useCallback(() => {
    const held = navigationHold()
    if (held && !window.confirm(t(held as TranslationKey))) return
    onBack()
  }, [onBack, t])
  /** Neutral one-liner in the composer — the quality pass reporting back. */
  const [notice, setNotice] = useState<string | null>(null)
  /**
   * The direction changed a token that screens already on the board still
   * paint (lib/tokenPropagate.ts). Offered, never applied on its own — decided
   * with the user. `base` is the direction BEFORE the first unapplied change,
   * so two recolours in a row offer the screens one move, old → newest, and
   * not a second move from a colour no screen ever painted.
   */
  const [tokenOffer, setTokenOffer] = useState<{ base: string; plan: PropagationPlan } | null>(null)
  const [applyingTokens, setApplyingTokens] = useState(false)

  function onCaptureRegion(screenId: string, clientRect: { left: number; top: number; width: number; height: number }) {
    setCapturing(true)
    setCaptureReq({ screenId, id: newId(), clientRect })
  }

  async function onCaptureRect(id: string, rect: { x: number; y: number; w: number; h: number }) {
    const screenId = captureReq?.screenId
    setCaptureReq(null)
    const screen = screens.find((s) => s.id === screenId)
    if (!screen) {
      setCapturing(false)
      return
    }
    try {
      // The screen's own capabilities, as the thumbnails pass them. Without them
      // the capture shell has no Icon/Charts/Motion globals, and since nearly
      // every generated screen uses Icon, the component threw on render and
      // every snip ended in "la capture a échoué" — only a screen with no icon
      // at all could be annotated.
      const caps = resolveCapabilities(
        screen.caps && screen.caps.length > 0 ? screen.caps : selectCapabilities(screen.prompt),
      )
      const dataUrl = await captureRegion(screen.code, screen.w, screen.h, rect, caps)
      setAnnotations((a) => [...a, { id, dataUrl }])
    } catch (err) {
      // Kept in the console: a bare "capture failed" banner is all the person
      // sees, and without the cause this bug stayed undiagnosable for weeks.
      console.warn('mocky: annotation capture failed —', err)
      setError(t('project.captureFailed'))
    } finally {
      setCapturing(false)
    }
  }

  // Re-read DESIGN.md whenever the overlay that edits it closes — ProjectView
  // stays mounted underneath it, so nothing else would tell it the file has
  // changed. Nothing in this view writes the global document any more: the
  // quick-style picker and the Design-system frame both edit the project's own
  // direction, which arrives through props and re-renders on its own.
  const design = useMemo(() => loadDesign(), [designNonce])
  const designActive = isDesignActive(design)

  /**
   * The direction in force, read fresh at call time.
   *
   * Every generation path used to open with the same three lines — load
   * DESIGN.md, check it is active, keep the markdown — which meant the project's
   * own direction had five separate places to be forgotten. One function now,
   * called by all of them.
   *
   * Fresh rather than memoised because DESIGN.md is edited in an overlay that
   * leaves this view mounted underneath; a value captured at render would be the
   * document as it stood before the user changed it.
   */
  /**
   * The project's brand, when it uses the account's (lib/brand.ts). Read fresh:
   * the brand is edited in Settings, which leaves this view mounted.
   */
  /**
   * Whether the account has a brand to offer — read when the view mounts and
   * whenever the design blob changes (`designNonce`), so a brand saved in
   * Settings shows its button on the way back.
   */
  const brands = useMemo(() => loadBrands(), [designNonce])
  const brandAvailable = brands.length > 0
  const projectBrand = useCallback(
    (): BrandIdentity | undefined => brandOfProject(project, loadBrands()),
    [project.useBrand, project.brandId],
  )
  /**
   * Which brand the composer shows as chosen, and the one switching the brand
   * on writes down: every project switched on names its brand, so removing or
   * adding a brand later never moves it to another one.
   */
  const chosenBrandId = project.brandId ?? defaultBrandId(project, brands)
  const toggleBrand = useCallback(
    () => onSetUseBrand?.(!project.useBrand, project.useBrand ? undefined : chosenBrandId),
    [onSetUseBrand, project.useBrand, chosenBrandId],
  )
  const pickBrand = useCallback((id: string) => onSetUseBrand?.(true, id), [onSetUseBrand])
  /**
   * The direction an EXISTING screen is reworked under: the project's, and the
   * brand's section after it when the project uses one, so an edit or a repair
   * keeps the logo and the colours a new screen was given.
   */
  const withBrand = useCallback(
    (md: string | undefined): string | undefined => {
      const b = projectBrand()
      // The project's own rules (lib/rules.ts) after the brand's section: an
      // edit or a repair keeps them as a new screen did.
      const parts = [md, b ? brandSection(b, (h) => absoluteUrl(imageUrl(h))) : '', projectRulesSection(project.rules)].filter(Boolean)
      return parts.length ? parts.join('\n\n') : undefined
    },
    [projectBrand, project.rules],
  )

  const activeDirection = useCallback((): string | undefined => {
    const d = loadDesign()
    return withBrand(designForProject(project, isDesignActive(d) ? d.markdown : undefined))
  }, [project, withBrand])

  /**
   * The same resolution, as the render sees it.
   *
   * Everything the interface SHOWS about the design — the swatches, the
   * Design-system frame, whether the welcome screen says a direction is in
   * force — must be the document that will actually govern the next screen. Two
   * answers to that question is how the frame ended up offering to recolour a
   * palette no generation would ever read.
   */
  const directionMd = useMemo(
    () => designForProject(project, designActive ? design.markdown : undefined),
    [project, design, designActive],
  )
  const designColors = useMemo(() => extractDesignColors(directionMd || '').slice(0, 10), [directionMd])

  /*
   * Every way the direction moves is a way the screens fall behind it: a
   * swatch recoloured, the DESIGN.md edited, a screen's design adopted, an
   * edit that recoloured one screen and took the direction with it — the
   * OTHER screens are still in the old palette in each case. So this watches
   * the direction itself rather than each of those paths. A restore moves the
   * screens with it, and a plan that finds no screen still painting the old
   * token offers nothing.
   */
  const lastDirectionRef = useRef<{ projectId: string; md: string | undefined }>({ projectId: project.id, md: directionMd ?? undefined })
  useEffect(() => {
    const last = lastDirectionRef.current
    lastDirectionRef.current = { projectId: project.id, md: directionMd ?? undefined }
    if (last.projectId !== project.id) {
      setTokenOffer(null)
      return
    }
    if (last.md === (directionMd ?? undefined)) return
    setTokenOffer((offer) => {
      const base = offer?.base ?? last.md
      const changes = tokenChanges(base, directionMd)
      if (!base || !changes.length) return null
      const plan = planPropagation(screensRef.current, changes)
      return plan.screenIds.length ? { base, plan } : null
    })
  }, [directionMd, project.id])

  /** The models this account may pick between (lib/textModels.ts). What was learnt about the old one — its vision — is asked again. */
  const textModels = useTextModels(useCallback(() => setMuseVision(null), []))

  /*
   * ── Auto's question, asked by two buttons ───────────────────────────────
   * "Générer" in Auto asks the decision model which options the run takes, and
   * "Améliorer" has to ask the same thing FIRST: a brief is written for the run
   * that will read it, and in Auto that run is not Manual's switches. One
   * function, so the two cannot ask different questions.
   */
  function autoQuestion(siteNew: boolean, doc?: SiteDoc) {
    const hasDirection = !!activeDirection()?.trim()
    /*
     * The type is Auto's to choose when the composer has none — not on site
     * screenshots, which ARE the page's structure. A document attached for a
     * REDESIGN is the exception the request named ("selon le format, le mode
     * auto doit savoir quoi mettre"): a deck may become a report, a one-page
     * PDF a flyer or a poster, and the file's format is there to say which.
     */
    const chooseType = !themeId && (!siteNew || (!!doc && siteMode === 'redesign'))
    const offeredFor = (theme: ScreenThemeId | null, document: boolean) =>
      offeredOptions({
        document,
        hasDirection,
        ultraAllowed: false,
        creative: !!onSetCreative,
        creations: false,
        diagrams: document && !themeDrawsVisuals(theme),
      })
    // With the type still open, everything either shape could use is
    // asked; what the chosen shape cannot use is dropped in `askAuto`.
    // A document attached makes a document, whatever the composer shows.
    const asked = doc
      ? offeredFor(chooseType ? null : themeId, true)
      : chooseType
        ? [...new Set([...offeredFor(null, false), ...offeredFor(null, true)])]
        : offeredFor(themeId, !!composerPage)
    return { hasDirection, chooseType, offeredFor, asked }
  }
  async function askAuto(text: string, settings: Settings, siteNew: SiteRefMode | null, signal: AbortSignal, doc?: SiteDoc) {
    const { hasDirection, chooseType, offeredFor, asked } = autoQuestion(!!siteNew, doc)
    const decision = await decideComposerOptions(
      {
        text,
        lang: getLang() === 'en' ? 'en' : 'fr',
        screenType: themeId,
        document: !!composerPage || !!doc,
        site: siteNew,
        // What the file is, for the type and the options: a 16:9 deck of 12
        // slides and a one-page A4 PDF ask for different things.
        ...(doc ? { attachedDocument: { kind: doc.kind, pages: doc.pages, format: doc.page } } : {}),
        project: { name: project.name, hasDirection, screens: screens.length },
        offered: asked,
        ...(chooseType ? { chooseType: true } : {}),
        // The hero's video, on a page (never a document) and only
        // among the sources this account really has.
        ...(!composerPage && !doc && autoVideoChoices.length ? { videoChoices: autoVideoChoices } : {}),
      },
      settings,
      signal,
    )
    const type =
      chooseType && decision.screenType?.on && isScreenThemeId(decision.screenType.value) ? decision.screenType.value : themeId
    const offered = chooseType ? offeredFor(type, !!doc || !!composerPageFormat(type, pageFormatId)) : asked
    return { decision, themeId: type, offered }
  }
  /** Manual's switches, as one run uses them. */
  const manualRun = (redesigning: boolean): RunOptions => ({
    redesign: redesigning,
    creative: !!project.creative,
    creations: true,
    muse: museConfig.enabled,
    ultra: ultraActive,
    flows: flowsOn,
    diagrams: diagramsOn,
  })
  /**
   * What Auto answered for a brief "Améliorer" just wrote. Generating that very
   * text takes the same answer: asked again about its own 200-word rewrite, the
   * decision model could pick another type than the one the brief was written
   * for. A word changed in the field, or another type chosen, and it is asked.
   */
  const enhancedAuto = useRef<{ text: string; key: string; answer: Awaited<ReturnType<typeof askAuto>> } | null>(null)
  const autoKey = `${project.id}|${themeId ?? ''}|${pageFormatId ?? ''}|${directionMd ? 1 : 0}`

  /** "Améliorer le prompt" — one state for both composers, see usePromptEnhancer. */
  const enhancer = usePromptEnhancer(prompt, setPrompt)
  function startEnhance() {
    const text = prompt.trim()
    let answer: Awaited<ReturnType<typeof askAuto>> | null = null
    enhancer.start(
      async (signal) => {
        if (autoMode) {
          try {
            answer = await askAuto(text, loadSettings(), null, signal)
            setAutoLast({ decision: answer.decision, offered: answer.offered })
          } catch (err) {
            if (signal.aborted) throw err
            // No decision: the brief is written for Manual's switches, which is
            // what a run whose decision fails takes too.
          }
        }
        const run = runOptionsFor(answer?.decision ?? null, answer?.offered ?? [], manualRun(redesign))
        const type = answer?.themeId ?? themeId
        const page = answer ? composerPageFormat(type, pageFormatId) : composerPage
        const video = answer?.decision.video?.value
        return enhanceContextFor({
          formFactor: page ? pageFormatName(page) : getPreset(presetId).label,
          theme: getScreenTheme(type),
          document: !!page,
          hasDirection: !!directionMd,
          museAvailable: museAvail !== false,
          run: { ...run, ultra: ultraActive && !promptRefusesUltra(text) },
          pictureSource: page
            ? autoMode
              ? documentPictureSource(autoDocImageShown, docImageDoors)
              : docPictureSource
            : autoMode
              ? autoImageShown === 'none'
                ? null
                : autoImageShown
              : runPicturesOff
                ? null
                : effectiveImageSource,
          pinned: pinnedImages.filter(pinInserts).length,
          heroVideo: video ? video !== 'none' : !!(museConfig.video || museConfig.videoPin || museConfig.videoMotion || (museConfig.videoCreative && ultraFilmAvailable) || museConfig.videoFind),
          fold: composerFold ? getFold(composerFold).name : undefined,
          publication: !!page && themePublication(type),
          brandName: projectBrand()?.name || (projectBrand() ? project.name : undefined),
          rules: ruleList(project.rules),
          screens: screens.map((s) => s.name).filter(Boolean),
        })
      },
      (result) => {
        enhancedAuto.current = answer ? { text: result.trim(), key: autoKey, answer } : null
      },
    )
  }
  /** A type chosen on an empty field brings its starter prompt; typed words are never replaced. */
  function chooseTheme(id: ScreenThemeId | null) {
    const starter = (th: ScreenThemeId | null) => (th ? t(`composer.themes.${th}.starter`) : undefined)
    setThemeId(id)
    setPrompt(promptForThemeChange(prompt, starter(themeId), starter(id)))
  }

  /**
   * Apply a starter style from the Welcome quick-picker (D.1).
   *
   * This project's direction, not the global file. Picking a style on an empty
   * project is a statement about that project; writing it globally repainted
   * every other one, which is the same bug as Muse re-rolling a dossier per
   * screen, wearing a different hat.
   */
  function applyStyleMarkdown(markdown: string) {
    onSetDesign(markdown)
  }

  /**
   * Fill this EMPTY project from a template (lib/templates.ts): its screens with
   * fresh ids, at the places they had, its direction and its settings. Through
   * the same writes as everything else — add, then place, then each setting — so
   * nothing here knows how a project is stored. Refused on a project that already
   * has screens: a template is a starting point, not something merged into work.
   */
  function applyTemplate(template: ProjectTemplate) {
    if (screens.length > 0) return
    const { screens: fresh, referenceScreenId } = instantiateScreens(template)
    for (const s of fresh) {
      const { x, y, ...rest } = s
      onAddScreen(rest)
      onUpdateScreen(s.id, { x, y })
    }
    if (referenceScreenId) onSetReference(referenceScreenId)
    if (template.design) onSetDesign(template.design)
    const st = template.settings || {}
    onSetUltra(st.ultra ?? null)
    onSetUseBrand?.(!!st.useBrand, st.brandId)
    onSetCreative?.(!!st.creative)
    onSetRules?.(st.rules)
    onSetCreations?.(!!st.creations)
  }

  /**
   * Recolor one token from the Design-system frame (D.2).
   *
   * Edits the direction the frame is DISPLAYING. It used to read the global file
   * while the swatches beside it came from elsewhere, so on a Muse project the
   * recolour landed in a document no generation would read and the palette on
   * screen never moved.
   */
  /**
   * After an edit, move the direction's colours where the edit moved the
   * screen's (`lib/designFollow.ts`): "du rouge au bleu" came back blue while
   * the Design System panel and every NEXT screen stayed red. Only an edit the
   * person asked for — never Polish or an accessibility fix, whose colour
   * changes are corrections, not a new palette.
   *
   * The screen's own record (`Screen.design`) follows too when it was the
   * direction, or when there is no direction and the panel is showing it: a
   * record that disagreed with the code beside it is the bug, one layer down.
   *
   * Going BACK is the same question asked the other way round: a restored
   * version or a Revert puts the red code back, and a direction left blue was
   * the same panel lying in the other direction. A restore already brings the
   * screen's record back with its code, so it passes `record: false`.
   */
  function followDesign(screenId: string, before: string, after: string, opts: { record?: boolean } = {}) {
    const sc = screensRef.current.find((x) => x.id === screenId)
    const direction = activeDirection()
    const source = direction?.trim() ? direction : sc?.design?.trim() ? sc.design : null
    if (!source) return
    const out = followRecolor(source, before, after)
    if (!out) return
    if (direction?.trim()) onSetDesign(out.markdown)
    if (opts.record !== false && sc?.design?.trim() && sc.design.trim() === source.trim()) onUpdateScreen(screenId, { design: out.markdown })
    setNotice(
      t('project.designFollowed', {
        changes: out.changes.map((c) => t('project.designFollowedOne', { label: c.label, from: c.from, to: c.to })).join(', '),
      }),
    )
  }

  /**
   * Rewrite the offered screens to the direction's new tokens — no model, one
   * screen at a time, each with the conventions of every other write here: the
   * code re-read just before writing (a screen changed meanwhile keeps its own
   * change), `previousCode` so Revert undoes it, a note for its history. A
   * screen a pass is working on is skipped rather than raced.
   */
  async function applyTokenOffer() {
    const offer = tokenOffer
    if (!offer || applyingTokens) return
    setApplyingTokens(true)
    let done = 0
    let skipped = 0
    try {
      for (const id of offer.plan.screenIds) {
        const screen = screensRef.current.find((x) => x.id === id)
        if (!screen || generatingIds.has(id) || regeneratingIds.has(id) || fixingIds.has(id)) {
          skipped++
          continue
        }
        const codeAtStart = screen.code
        const next = await propagateInto(codeAtStart, offer.plan.changes)
        const now = screensRef.current.find((x) => x.id === id)
        if (!next || !now || now.code !== codeAtStart) {
          skipped++
          continue
        }
        noteChange(id, t('versions.note.tokens'))
        onUpdateScreen(id, { code: next, previousCode: codeAtStart })
        done++
      }
    } finally {
      setApplyingTokens(false)
      setTokenOffer(null)
    }
    setNotice(skipped ? t('project.tokens.appliedSome', { n: done, skipped }) : t('project.tokens.applied', { n: done }))
  }

  /** What the offer says changed, in a line: "Accent #c6ff3d → #7a5cff, display Playfair Display → Fraunces". */
  function tokenOfferText(plan: PropagationPlan): string {
    const parts = plan.changes.map((c) =>
      c.kind === 'color'
        ? t('project.tokens.color', { label: c.label, from: c.from, to: c.to })
        : t('project.tokens.font', { label: t(`project.tokens.role.${c.label}`), from: c.from.family, to: c.to.family }),
    )
    return t('project.tokens.offer', { n: plan.screenIds.length, changes: parts.join(', ') })
  }

  function recolorToken(token: DesignToken, newHex: string) {
    const md = activeDirection()
    if (!md) return
    onSetDesign(replaceTokenHex(md, token, newHex))
  }

  /**
   * What a new screen must inherit from the ones already here.
   *
   * Two contracts, and which one applies depends on whether the user pinned
   * anything:
   *
   *  - a screen IS pinned → the whole shared chrome, unchanged behaviour. Pinning
   *    is a statement that these screens are pages of one layout.
   *  - nothing pinned → only the product's identity, taken from the screen that
   *    established it. A direction says what a project looks like and nothing
   *    about what the product is CALLED, so the second screen was free to invent
   *    a second brand — and did.
   *
   * `excludeId` keeps a regenerating screen from being handed its own source as
   * a reference to copy. `forDocument` says what is being made: documents and app
   * screens do not lend each other a layout (`pickReference`).
   *
   * The identity comes from the oldest screen that actually rendered — the one
   * whose name and mark the rest of the project has been following. Not simply
   * screens[0]: a screen that never generated has no identity to lend, and
   * canvas order is position on a board, not chronology.
   */
  function identityOrLayoutReference(excludeId: string | undefined, forDocument: boolean): string | undefined {
    return referenceFor(screens, project.referenceScreenId, excludeId, forDocument)
  }

  /**
   * Copy a screen, unlinked.
   *
   * "Regenerate" was the only way to explore a variant, and it overwrites — so
   * comparing two takes meant losing one of them. A duplicate is the cheap
   * alternative: keep this one, work on the copy.
   *
   * `links` are deliberately dropped. A hotspot points at a screen id, and a
   * copy that inherited them would silently drive the ORIGINAL's demo flow from
   * a different frame. Everything else travels, including the recorded
   * DESIGN.md — the copy really was made from that design.
   */
  function duplicateScreen(s: Screen) {
    // Notes stay behind, like links: they were written about the original, and
    // a copy that arrives already annotated reads as if someone had reviewed it.
    const { id: _id, x: _x, y: _y, links: _links, userNotes: _notes, ...rest } = s
    addScreenAndShow({
      ...rest,
      id: newId(),
      name: t('project.copyOf', { name: s.name }),
      createdAt: Date.now(),
      links: [],
    })
  }

  /**
   * A visual at another size: a COPY beside it whose `<Doc format>` says the
   * new page (lib/visuals/read.ts). The visual measures its own box, so the
   * layout follows with no model call; the original is untouched. Links and
   * notes stay behind, as in a duplicate.
   */
  async function declineVisual(screenId: string, page: PageFormatId) {
    const s = screensRef.current.find((x) => x.id === screenId)
    if (!s) return
    const code = await setDocFormat(s.code, page)
    if (!code) {
      setError(t('visuals.declineFailed'))
      return
    }
    const format = getPageFormat(page)
    const { id: _id, x: _x, y: _y, links: _links, userNotes: _notes, previousCode: _prev, ...rest } = s
    addScreenAndShow(
      {
        ...rest,
        id: newId(),
        name: `${s.name} — ${t(`composer.pageFormat.${page}`)}`,
        code,
        page,
        w: format.w,
        h: docFrameHeight(format, 1),
        createdAt: Date.now(),
        links: [],
      },
      { beside: s.id },
    )
  }

  /** The screen whose share dialog is open, if any. */
  const [shareScreenId, setShareScreenId] = useState<string | null>(null)
  /** The screen whose private notes are open, if any. */
  const [notesScreenId, setNotesScreenId] = useState<string | null>(null)
  /** The screen whose recorded design is being looked at full size, if any. */
  const [inspectDesignId, setInspectDesignId] = useState<string | null>(null)
  /** Set when saving that design into the named library. */
  const [saveDesignFrom, setSaveDesignFrom] = useState<Screen | null>(null)

  /** The screen a DESIGN.md is currently being derived from, if any. */
  const [derivingDesignId, setDerivingDesignId] = useState<string | null>(null)
  /*
   * A chime and a title mark when the work ends while this tab is hidden. Fed
   * with the state every flow already sets: `busy` covers generation, edit,
   * regenerate, polish, animations, audit fix, modify and Motion Ultra; the
   * automatic repair and the DESIGN.md derivation run outside it. `error` is the
   * banner, which is what makes a burst "failed". See lib/workChime.ts.
   *
   * Three pieces of state exist only for it, each because the banner alone
   * told the wrong story. `workFailures` counts failures that never reach the
   * banner — a repair that gave up and left a broken or reverted screen — so a
   * hidden tab no longer chimes "done" over a red overlay. `slopAdvisory` is the
   * placeholder-text hint, which shares the banner but describes a screen that
   * works, so it does not make the burst "failed". `filmRendering` is a render
   * in the Motion Ultra export panel, the longest job anyone walks away from.
   */
  const [workFailures, setWorkFailures] = useState(0)
  const noteWorkFailure = useCallback(() => setWorkFailures((n) => n + 1), [])
  const [slopAdvisory, setSlopAdvisory] = useState<string | null>(null)
  const [filmRendering, setFilmRendering] = useState(false)
  useWorkChime(
    busy || fixingIds.size > 0 || derivingDesignId !== null || filmRendering,
    error !== null && error === slopAdvisory ? null : error,
    workFailures,
  )

  /**
   * Adopt the DESIGN.md a screen recorded at generation time.
   *
   * No model call: the document is already there, byte for byte. This is the
   * difference the recorded copy buys — reconstructing a design system by
   * reading rendered code is an approximation that costs tokens and seconds,
   * while restoring the one that actually produced the screen is neither.
   */
  function applyScreenDesign(screenId: string) {
    const sc = screensRef.current.find((s) => s.id === screenId)
    const md = sc?.design?.trim()
    if (!sc || !md) return
    const before = activeDirection()?.trim()
    if (before === md) return // already current — say nothing, do nothing
    if (before && !confirm(t('project.applyDesignConfirm', { name: sc.name }))) return
    // This project's direction, not the global file: adopting a look here must
    // not repaint every other project on the machine. The direction being
    // replaced is not lost either — every screen made under it still records it,
    // which is what this very menu entry reads.
    onSetDesign(md)
  }

  /**
   * Bring the direction up to date from a screen, and remember having done it.
   *
   * Not `deriveDesignFrom`: that one replaces the document, and a dossier's
   * concept and forbidden list are not in any screen. No confirmation either,
   * since nothing is lost and the panel offers to undo it. The same screen
   * against the same document costs no second call (`isDesignFresh`); the
   * result lives on the project, so every later screen reads it without anyone
   * pressing this again.
   */
  async function refreshDesignFrom(screen: Screen) {
    if (derivingDesignId) return
    if (!screen.code.trim()) {
      setError(t('project.deriveDesignEmpty'))
      return
    }
    if (isDesignFresh(project.designSync, screen, directionMd)) {
      setNotice(t('project.designAlreadyFresh', { name: screen.name }))
      return
    }
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }
    const current = directionMd?.trim() ? directionMd : null
    const restore = project.design ?? null
    setDerivingDesignId(screen.id)
    setError(null)
    const ac = new AbortController()
    retryAborts.current.set(`design:${screen.id}`, ac)
    try {
      const markdown = current
        ? await refreshDesignSystem(settings, current, screen.code, ac.signal)
        : await deriveDesignSystem(settings, screen.code, ac.signal)
      if (!markdown.trim()) {
        setError(t('project.deriveDesignEmptyResult'))
        return
      }
      onSetDesign(markdown, designSyncOf(screen, markdown))
      onUpdateScreen(screen.id, { design: markdown })
      setDesignUndo({ screenId: screen.id, markdown: restore })
      setNotice(t('project.designRefreshed', { name: screen.name }))
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      retryAborts.current.delete(`design:${screen.id}`)
      setDerivingDesignId(null)
    }
  }

  /**
   * Write DESIGN.md from a screen the user points at.
   *
   * The document had to exist BEFORE there was anything to describe, which is
   * the wrong way round for how people actually work: they generate a few
   * screens, like one, and want the others to match it. Same document, written
   * afterwards and from evidence.
   *
   * It overwrites this PROJECT's direction — the global DESIGN.md is left alone,
   * since lifting a look off one screen is not a statement about every other
   * project on the machine. A direction already in force is confirmed first; the
   * one being replaced survives on the screens generated under it, which "Reprendre
   * ce DESIGN.md" reads back.
   */
  async function deriveDesignFrom(screen: Screen) {
    if (derivingDesignId) return
    if (!screen.code.trim()) {
      setError(t('project.deriveDesignEmpty'))
      return
    }
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }
    const before = activeDirection()?.trim()
    if (before && !confirm(t('project.deriveDesignConfirm', { name: screen.name }))) return

    setDerivingDesignId(screen.id)
    setError(null)
    const ac = new AbortController()
    retryAborts.current.set(`design:${screen.id}`, ac)
    try {
      const markdown = await deriveDesignSystem(settings, screen.code, ac.signal)
      if (!markdown.trim()) {
        setError(t('project.deriveDesignEmptyResult'))
        return
      }
      onSetDesign(markdown)
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      retryAborts.current.delete(`design:${screen.id}`)
      setDerivingDesignId(null)
    }
  }
  const screens = project.screens

  const removeSelectionRef = useRef<() => void>(() => {})
  removeSelectionRef.current = () => {
    if (pickedElements) void removeElements(pickedElements.screenId, pickedElements.items)
  }
  // The chains of what is outlined, read by the document showing it now.
  const onMarksInfo = useCallback((screenId: string, items: { selector: string; source?: PickedSource[] }[]) => {
    setPickedElements((prev) => {
      if (!prev || prev.screenId !== screenId) return prev
      let changed = false
      const next = prev.items.map((i) => {
        const fresh = items.find((f) => f.selector === i.selector)
        if (!fresh || JSON.stringify(fresh.source) === JSON.stringify(i.source)) return i
        changed = true
        return { ...i, source: fresh.source }
      })
      return changed ? { ...prev, items: next } : prev
    })
  }, [])
  const onPickKey = useCallback((key: string) => {
    if (key === 'Escape') setPickedElements(null)
    else removeSelectionRef.current()
  }, [])
  // A selection belongs to the tool that made it. Its keys also work when the
  // focus is outside the frame, which it is as soon as the bar has been used.
  useEffect(() => {
    if (!modifyMode) setPickedElements(null)
  }, [modifyMode])
  useEffect(() => {
    if (!pickedElements) return
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return
      if (e.key === 'Escape' || e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        onPickKey(e.key)
      }
      // Alt+Left is also the browser's Back: prevented even when there is nothing to move.
      if (e.altKey && /^Arrow(Up|Down|Left|Right)$/.test(e.key)) {
        e.preventDefault()
        if (pickedElements.items.length === 1) {
          const delta = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1
          setPickStep({ screenId: pickedElements.screenId, delta, nonce: Date.now() })
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pickedElements, onPickKey])

  /**
   * Photograph screens for the home page — here, not there.
   *
   * A capture mounts a short-lived iframe and runs the generated code in it.
   * Doing that on the home page meant every visit re-ran model code for every
   * project — and back then the capture frame was same-origin, so that was a
   * security problem as well as a cost. The frame is sandboxed now (see
   * capture.ts), but doing it here still costs the same work once, at the moment
   * the user has just asked Mocky to run that code anyway — and the home page
   * stays pure image display.
   *
   * Declarative on purpose: watching the settled screens covers new screens,
   * edits, regenerate, modify, animations and auto-repair without hooking each
   * of the six places a generation can finish. `busy` keeps it out of the way
   * while code is still streaming in.
   */
  useEffect(() => {
    if (busy) return
    const timer = window.setTimeout(() => queueThumbs(screens), 1200)
    return () => window.clearTimeout(timer)
  }, [screens, busy])
  const selectedScreens = screens.filter((s) => selectedIds.includes(s.id))
  /*
   * What the Style panel shows: the project's direction, or — when there is
   * none — the design a screen was built from, the selected one first, then the
   * newest that recorded one. Never an empty panel while a screen on the board
   * says which design made it.
   */
  const styleScreen = selectedScreens.length === 1 ? selectedScreens[0] : null
  const styleFromScreen = directionMd
    ? null
    : styleScreen?.design?.trim()
      ? styleScreen
      : ([...screens].filter((x) => x.design?.trim()).sort((x, y) => y.createdAt - x.createdAt)[0] ?? null)
  const styleMd = directionMd || styleFromScreen?.design || ''
  // Looked up rather than captured, so the dialog re-renders from the rewritten
  // source after each swap — and closes on its own if the screen is deleted
  // from under it.
  const imageSwapScreen = imagesForScreen ? screens.find((s) => s.id === imagesForScreen) ?? null : null
  const framesScreen = framesForScreen ? screens.find((s) => s.id === framesForScreen) ?? null : null
  const visualScreen = visualForScreen ? screens.find((s) => s.id === visualForScreen) ?? null : null

  // Revert a screen to its previousCode (saved before the last edit).
  function onRevertScreen(screenId: string) {
    const screen = screens.find((s) => s.id === screenId)
    if (!screen || !screen.previousCode) return
    const back = screen.previousCode
    noteChange(screenId, t('versions.note.revert'))
    followDesign(screenId, screen.code, back)
    // Swap: current code becomes the new previousCode, old code becomes current
    onUpdateScreen(screenId, {
      code: back,
      previousCode: undefined,
      componentName: detectComponentName(back),
      /*
       * The sequence record follows the code back, or it stops claiming anything.
       *
       * `swapScreenImages` moves `videoHash`/`videoFrames` when a hero swap
       * re-points the very clip they name — the pair moves as one. Revert put the
       * source back and left them where they were, which splits the pair the
       * other way round: the screen draws clip A while the record says B. That is
       * the same defect this whole path exists to prevent, arrived at through the
       * button sitting next to it.
       *
       * The restored source is the arbiter, and it only has to answer one
       * question: does it still contain that content address? A 64-hex hash is
       * looked for literally, with no pattern and no name discovery — this is not
       * reading structure out of generated source (I1), it is asking whether a
       * string Mocky itself wrote is still in the file, and the answer is only
       * ever used to DROP a claim.
       *
       * Dropped rather than re-derived: what the old source pointed at cannot be
       * known without a parse, and absent means "not recorded", which is what
       * almost every screen says. A guess would mean something else.
       */
      ...(screen.videoHash && !back.includes(screen.videoHash)
        ? { videoHash: undefined, videoFrames: undefined }
        : {}),
    })
  }

  // Auto-retry when a preview reports a compile/runtime error. We send the
  // broken code + the error message back to the model for a targeted fix.
  // Up to MAX_FIX_ATTEMPTS per screen, and we bail early if the model made no
  // progress (the new error is identical to the last) — both guards prevent an
  // infinite loop while giving deterministic syntax slips a second chance.
  // IMPORTANT: do NOT retry while a generation is in progress (busy=true) —
  // the code is still streaming and incomplete errors are expected.
  const onScreenError = useCallback(async (screenId: string, errorMessage: string) => {
    if (busy) return
    // The frame could not load its own runtime — nothing in the screen's code
    // can fix that. See isEnvironmentError.
    if (isEnvironmentError(errorMessage)) return
    const state = retryRefs.current[screenId] || { count: 0, lastError: '' }
    const fallback = state.count === 0 ? screensRef.current.find((s) => s.id === screenId)?.previousCode : state.fallback
    /*
     * The repairs are spent, or the last one changed nothing: put the screen
     * back to the version it had before the change that broke it, rather than
     * leave an error where a screen was.
     *
     * Only HERE — once the model has finished trying, never while a repair is
     * in flight (an error only arrives after its result has been written). It
     * costs nothing: the previous version is already stored, no call is made.
     * And it is SAID, because a change the user asked for has just been undone;
     * the broken version stays one "Revert" away if they want to work from it.
     * A screen with no previous version — a first generation — keeps its error.
     */
    if (state.count >= MAX_FIX_ATTEMPTS || (state.count > 0 && errorMessage === state.lastError)) {
      if (state.reverted) return
      retryRefs.current[screenId] = { ...state, reverted: true }
      const now = screensRef.current.find((s) => s.id === screenId)
      if (!now) return
      // Kept broken or put back, the change the user waited for did not land:
      // the end-of-work chime must not call that a success (useWorkChime).
      noteWorkFailure()
      if (!fallback || fallback === now.code) return
      noteChange(screenId, t('versions.note.autoRevert'))
      onUpdateScreen(screenId, { code: fallback, componentName: detectComponentName(fallback), previousCode: now.code })
      setNotice(t('project.autoReverted', { name: now.name }))
      return
    }
    retryRefs.current[screenId] = { count: state.count + 1, lastError: errorMessage, fallback }
    const screen = screens.find((s) => s.id === screenId)
    if (!screen || !screen.code.trim()) return
    const settings = loadSettings()
    if (!settings.model.trim()) return
    const ac = new AbortController()
    // Keyed per screen. A single ref meant two screens failing at once shared
    // one controller, so cancelling either cancelled neither reliably.
    retryAborts.current.set(screenId, ac)
    // What the screen held when the repair started. Applying the result over a
    // screen that has since changed is how a repair of the OLD broken code
    // silently replaced a fresh regeneration — and buried the revert target
    // under the broken version at the same time.
    const codeAtStart = screen.code
    // Mark this screen as "repairing" so the preview shows a calm state instead
    // of flashing the red error banner while the fix is in flight.
    setFixingIds((prev) => new Set(prev).add(screenId))
    try {
      // Pass the screen's capabilities so the fixer knows which globals/icons
      // actually exist — essential for repairing React #130 (undefined element).
      const caps = resolveCapabilities(
        screen.caps && screen.caps.length > 0 ? screen.caps : selectCapabilities(screen.prompt),
      )
      const res = await fixComponent(settings, screen.code, errorMessage, ac.signal, caps)
      // Someone else won while we were away — a regeneration, an edit, another
      // repair. Their result is newer than ours; drop ours rather than replace
      // working code with a patched-up copy of what it used to be.
      const now = screensRef.current.find((s) => s.id === screenId)
      if (!now || now.code !== codeAtStart) return
      // Keep the pre-repair code so "Revert" works after an auto-fix too. Every
      // other write path (edit, regenerate, animations, modify) already records
      // it; this one silently overwrote the last version that the user could
      // still fall back to.
      noteChange(screenId, t('versions.note.repair', { error: errorMessage.slice(0, 160) }))
      onUpdateScreen(screenId, { code: res.code, componentName: res.componentName, previousCode: screen.code })
    } catch {
      // Retry failed — leave the error visible to the user, and let the chime
      // say so (a Stop is the user's own doing, not a failure to announce).
      if (!ac.signal.aborted) noteWorkFailure()
    } finally {
      retryAborts.current.delete(screenId)
      setFixingIds((prev) => {
        const next = new Set(prev)
        next.delete(screenId)
        return next
      })
    }
  }, [screens, onUpdateScreen, busy, t, noteWorkFailure])

  function addHotspot(screenId: string, target: string) {
    const screen = screens.find((s) => s.id === screenId)
    if (!screen || !pendingLink) return
    const { selector, label, rect } = pendingLink.info
    const hotspot: Hotspot = { id: newId(), ...rect, target, selector, label }
    onUpdateScreen(screenId, { links: [...screen.links, hotspot] })
    setPendingLink(null)
  }

  /** Ask a screen's preview what it holds that could be linked. */
  function startAutoLink(screenId: string) {
    setProposals(null)
    setSweeping(true)
    setSweepReq({ screenId, nonce: Date.now() })
  }

  /**
   * The sweep came back. Score it, drop what is already wired, and show it.
   *
   * `withoutExisting` is not politeness: `addHotspot` appends without checking
   * anything, so re-proposing a wired element is how a second pass silently
   * doubles every link — the canvas stacks the overlays and the demo honours
   * only the first match.
   */
  function onSwept(screenId: string, elements: SweptElement[]) {
    setSweeping(false)
    setSweepReq(null)
    const from = screens.find((s) => s.id === screenId)
    if (!from) return
    setProposals({ screenId, items: withoutExisting(proposeLinks(elements, from, screens), from) })
  }

  /**
   * Write the accepted proposals — all of them, in ONE update.
   *
   * Not a loop over `addHotspot`: that function reads `screen.links` from the
   * render it was called in, so the second call would spread a list that does
   * not contain the first, and every hotspot but the last would vanish. The same
   * shape of bug the batch delete on the home page had to avoid.
   */
  function applyProposals(screenId: string, accepted: LinkCandidate[]) {
    const screen = screens.find((s) => s.id === screenId)
    if (!screen || accepted.length === 0) return setProposals(null)
    const added: Hotspot[] = accepted.map((c) => ({
      id: newId(),
      ...(c.rect ?? { x: 0, y: 0, w: 0, h: 0 }),
      target: c.target,
      selector: c.selector,
      label: c.label,
    }))
    onUpdateScreen(screenId, { links: [...screen.links, ...added] })
    setProposals(null)
  }

  function removeHotspot(screenId: string, hotspotId: string) {
    const screen = screens.find((s) => s.id === screenId)
    if (!screen) return
    onUpdateScreen(screenId, { links: screen.links.filter((h) => h.id !== hotspotId) })
  }

  /** A cable dragged onto another screen: same hotspot, same element, new target. */
  function retargetHotspot(screenId: string, hotspotId: string, target: string) {
    const screen = screens.find((s) => s.id === screenId)
    if (!screen || target === screenId) return
    onUpdateScreen(screenId, { links: screen.links.map((h) => (h.id === hotspotId ? { ...h, target } : h)) })
  }

  const generate = useCallback(async () => {
    const targets = screens.filter((s) => selectedIds.includes(s.id))
    /**
     * The site screenshots of this run. On a new screen they come with an
     * intent (lib/siteReference.ts) and a prompt is optional — the screenshots
     * ARE the request, and a default sentence names the screen. On an edit they
     * are plain references, like the annotations, and the words say what to do
     * with them.
     */
    const siteDoc = siteShots.find((s) => s.doc)?.doc
    const site = siteShots.length
      ? {
          mode: siteMode,
          groups: siteShots.map((s) => s.parts.length),
          parts: siteShots.flatMap((s) => s.parts),
          ...(siteDoc ? { doc: siteDoc } : {}),
        }
      : null
    const siteNew = !!site && targets.length === 0
    /** A reproduction takes the look from the screenshots, so nothing else may supply one. */
    const reproducing = siteNew && site.mode === 'reproduce'
    const text =
      prompt.trim() ||
      (siteNew
        ? t(
            siteDoc
              ? reproducing
                ? 'project.docDefaultReproduce'
                : 'project.docDefaultRedesign'
              : reproducing
                ? 'project.siteDefaultReproduce'
                : 'project.siteDefaultRedesign',
          )
        : '')
    if (!text) return
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }
    // Annotations first: their numbers in the composer are the numbers the
    // model reads, and the site section counts its own from after them.
    const images = [...annotations.map((a) => a.dataUrl), ...(site ? site.parts : [])]
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    setNotice(null) // a verdict about the previous screen does not survive a new one
    setMuseReads([])
    retryRefs.current = {} // reset retry counters for new generation
    /**
     * A redesign only means anything when creating a screen.
     *
     * An edit reworks what an existing direction produced; letting it rewrite
     * that direction would reattribute every OTHER screen in the project to a
     * document written for a change to one of them. The toggle is hidden in edit
     * mode for the same reason — see the composer.
     */
    const redesigning = redesign && targets.length === 0
    try {
      /*
       * Screenshots to a model that cannot see them would be dropped in silence
       * by some gateways and refused by others, and either way the screen would
       * be invented from the default sentence. Refused only on a definite answer
       * — a probe that timed out is not one — since the generation's own error
       * is clearer than a guess.
       */
      if (site) {
        let blind = museVision === false
        if (museVision === null) {
          const probe = await checkVision(ac.signal)
          blind = !probe.vision && /^HTTP 4\d\d/.test(probe.error ?? '')
        }
        if (blind) throw new Error(t('project.siteNoVision'))
      }
      // Read fresh, not from the render-scope memo: this callback outlives the
      // render that created it, and DESIGN.md is edited in an overlay that
      // leaves this view mounted underneath.
      const globalDesign = loadDesign()
      const globalMd = isDesignActive(globalDesign) ? globalDesign.markdown : undefined

      if (targets.length > 0) {
        // Edit mode: apply the instruction to each selected screen in place,
        // keeping each screen in its existing form factor. Stream partial code
        // so the preview updates live as the model writes.
        // Save the current code as previousCode so the user can revert.
        // Use existing caps from the screen (or re-select from prompt).
        const ids = new Set(targets.map((sc) => sc.id))
        setGeneratingIds(ids)
        // "Un thème complètement différent, couleurs comprises": the direction
        // in force would win over the request (lib/redirection.ts), so a new
        // one is written FIRST, once for every selected screen, and each is
        // restyled under it. Before any screen is touched, so a failure here
        // leaves them all as they were.
        const rawDirection = designForProject(project, globalMd)
        if (restyleIntent(text) === 'new') setNotice(t('project.redirectWriting'))
        const plan = await resolveEditDirection({
          settings,
          instruction: text,
          direction: rawDirection,
          code: targets[0].code,
          wrap: withBrand,
          signal: ac.signal,
        })
        // Said with the direction's own notice at the end, which would replace it.
        const visualNotes: string[] = []
        for (const sc of targets) {
          // Snapshot the old code before overwriting.
          const oldCode = sc.code
          // And the revert target it already had, so cancelling can put the
          // screen back exactly as found — including its history. Overwriting
          // previousCode below is only correct if the edit actually lands.
          const oldPreviousCode = sc.previousCode
          // previousCode is recorded BEFORE the first chunk lands, not after the
          // last one. This is the only path that streams into the live screen,
          // so an interruption — "Stop", a dropped connection, a provider error
          // on the second of three selected screens — used to leave the screen
          // holding JSX cut off mid-tag while "Revert" stayed hidden, because
          // previousCode was still whatever it had been before. The original
          // design was gone with no way back.
          onUpdateScreen(sc.id, { previousCode: oldCode })
          try {
            // The edit itself is lib/pipeline/screenPasses.ts, shared with the
            // MCP runner; the streaming and the write-back are this view's.
            const res = await editScreen({
              settings,
              instruction: text,
              screen: sc,
              designMd: plan.designMd,
              restyle: plan.restyle,
              images,
              signal: ac.signal,
              onPartial: (partial) => onUpdateScreen(sc.id, { code: partial }),
            })
            noteChange(sc.id, text)
            onUpdateScreen(sc.id, {
              code: res.code,
              componentName: res.componentName,
              previousCode: oldCode,
              caps: res.caps,
              // The screen's own record is the direction it was restyled under.
              ...(plan.newDirection ? { design: plan.newDirection } : {}),
            })
            // A restyle IS the direction's change: following its colours one by
            // one into the old document would write the old one back half-moved.
            if (!plan.restyle) followDesign(sc.id, oldCode, res.code)
            // A Motion Ultra screen can lose its pictures or its kit to an edit
            // about one line. Said, not undone: Revert is one click away.
            const loss = res.loss
            if (loss) {
              const what = [
                loss.images.length ? t('project.ultraLossImages', { count: loss.images.length }) : '',
                loss.kit ? t('project.ultraLossKit') : '',
              ].filter(Boolean).join(t('project.ultraLossAnd'))
              setNotice(t('project.ultraEditLoss', { what, name: sc.name }))
            }
            if (res.locksRestored?.length) setNotice(t('lock.restored', { names: res.locksRestored.join(', '), name: sc.name }))
            if (res.playDropped) visualNotes.push(t('visuals.playDropped', { reason: t(`visuals.playIssue.${res.playDropped}`) }))
            // Asked of a document, and a web page's: drawn still, and said (lib/visuals/usage.ts).
            if (res.stillAsked?.length) setNotice(stillDocumentNotice(t, res.stillAsked))
            if (res.visualsRestored) {
              visualNotes.push(t('visuals.restoredOnRestyle', { count: res.visualsRestored, name: sc.name }))
              setNotice(visualNotes.join(' '))
            }
            if (res.interactLost) setNotice(interactLossNotice(t, sc.name, res.interactLost))
            if (res.libreLost) setNotice(t('libre.editLoss', { what: describeLibreLoss(res.libreLost), name: sc.name }))
          } catch (err) {
            // Put the screen back the way we found it. A half-written component
            // is worse than no change at all.
            //
            // previousCode goes back too. Leaving it at oldCode — which is what
            // the screen now holds again — offered a "Revert" that swapped the
            // code for an identical copy of itself: a menu entry that looks like
            // a way out and does nothing. Restoring the screen IS the undo; the
            // history it had before the cancelled edit is what should survive.
            onUpdateScreen(sc.id, { code: oldCode, previousCode: oldPreviousCode })
            throw err
          }
        }
        setGeneratingIds(new Set())
        if (plan.newDirection) {
          // The project's direction from now on: the next screens follow it,
          // and the token offer (lastDirectionRef) proposes the screens still
          // in the old one. The Design System panel can put the old one back.
          setDesignUndo({ screenId: targets[0].id, markdown: project.design ?? null })
          onSetDesign(plan.newDirection)
          setNotice([t(plan.left ? 'project.redirectDone' : 'project.redirectClose', { count: targets.length }), ...visualNotes].join(' '))
        }
        setPrompt('')
        setAnnotations([])
        setSiteShots([])
        // A request for a new look is not a rule to keep for every next screen.
        if (!plan.restyle) offerRule(text)
      } else {
        /*
         * The options this run uses. Manual's, unless the composer is on Auto:
         * then the decision model reads the request first, and its answers
         * replace Manual's for THIS run only (lib/composerAuto.ts). A decision
         * that fails costs the run nothing but the notice — Manual's values
         * stand in (Q1's rule: degrade, never fail).
         */
        const manual = manualRun(redesigning)
        let run = manual
        /** Auto's answer for the hero video, once the person confirmed a paid one. */
        let runVideo: AutoVideo | null = null
        // The type this run is made as: the composer's, or the one Auto read
        // the request as when the composer had none (and no screenshots, which
        // decide the shape themselves). For THIS run only, like every Auto answer.
        let runThemeId = themeId
        /** Auto reads the request as one to be drawn — kept even when the type it would apply to is not known. */
        let autoWantsDrawing = false
        if (autoMode) {
          setPhase('auto')
          try {
            const kept = enhancedAuto.current
            const { decision, themeId: type, offered } =
              !siteNew && kept && kept.text === text && kept.key === autoKey
                ? kept.answer
                : await askAuto(text, settings, siteNew ? site.mode : null, ac.signal, siteNew ? siteDoc : undefined)
            runThemeId = type
            run = runOptionsFor(decision, offered, manual)
            autoWantsDrawing = decision.options.diagrams?.on === true
            setAutoLast({ decision, offered })
            if (decision.video) {
              let choice = decision.video.value
              if (choice === 'ai') {
                setPhase(null)
                const answer = await askAiVideo()
                choice = answer === 'motion' && !autoVideoChoices.includes('motion') ? 'none' : answer
                setPhase('auto')
              }
              runVideo = choice
            }
            const on = offered.filter((o) => run[o]).map((o) => t(AUTO_OPTION_LABEL[o]))
            if (runThemeId !== themeId && runThemeId) on.unshift(t('composer.autoType', { type: t(`composer.themes.${runThemeId}`) }))
            if (runVideo && runVideo !== 'none') on.push(t(`project.autoVideo.${runVideo}`))
            setNotice(
              [
                on.length ? t('project.autoChose', { list: on.join(', ') }) : t('project.autoChoseNone'),
                !decision.engines.includes('jev') && decision.engines.includes('llm') ? t('project.autoByText') : '',
              ].filter(Boolean).join(' '),
            )
          } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') throw err
            setAutoLast({ decision: null, offered: autoQuestion(siteNew).asked })
            setNotice(t('project.autoFailed', { error: err instanceof Error ? err.message : String(err) }))
          }
        }
        /*
         * A run that draws a diagram — the Schéma type, or a document with
         * "Schémas" on (ticked, or turned on by Auto) — asks the PERSON which
         * one first (G6). Not on site screenshots: the screenshot is the shape.
         */
        let runFamily: VisualFamily | null = null
        /** What the person chose in the picker: the run's one drawing (lib/visuals/drawings.ts). */
        let runDrawing: DrawingChoice | null = null
        /*
         * On EVERY type of screen since 2026-12-13, and what the window offers
         * follows where the screen goes: a still drawing for a document, one to
         * handle for a web page. No type at all — the person chose none and Auto
         * was not sure of one — and the window ASKS, paper or web, rather than
         * guess: a guess is how a flyer was offered a pop-up card.
         */
        if (!siteNew && (runThemeId === VISUAL_THEME || run.diagrams || (autoWantsDrawing && !runThemeId))) {
          setPhase('diagram')
          const support: Support | null = runThemeId ? (composerPageFormat(runThemeId, pageFormatId) ? 'print' : 'web') : null
          // Chosen ahead with "Choisir", and still right for this screen: not asked twice.
          const ahead = !autoMode && pickFits(preDrawing, support) ? preDrawing : null
          const pick = ahead ?? (await askDiagram({ text, screenType: runThemeId, support }, settings, ac.signal))
          if (!pick) throw new DOMException('diagram not chosen', 'AbortError')
          runDrawing = pick.choice
          if (pick.choice.kind === 'family') runFamily = pick.choice.family
          // "Paper" with no type: a page whose subject is the drawing (the window says so).
          if (!runThemeId && pick.support === 'print') runThemeId = VISUAL_THEME
          const name = pick.choice.kind === 'family' ? t(`visuals.family.${pick.choice.family}`) : t(`visuals.usage.subject.${pick.choice.kind}`)
          setNotice((prev) => [prev, t('visuals.picker.chosen', { name })].filter(Boolean).join(' '))
        }
        // Motion Ultra switched on by Auto in a project that never set it up:
        // the run gets the first series size allowed, and the PROJECT is not
        // changed — the storyboard reads `project.ultra`, so the request does.
        // Always on, unless the request turns it off (lib/ultra/refusal.ts). Auto
        // is not asked: it is no longer an option.
        const runUltra = ultraActive && !promptRefusesUltra(text)
        const runProject = runUltra && !project.ultra ? { ...project, ultra: { count: ultraCount as 3 | 6 } } : project
        // Auto's pictures are the composer's own choice, free libraries first;
        // "Aucune" yields to Motion Ultra as it does in Manual.
        const runImages = autoMode
          ? {
              effectiveImageSource: autoImageShown === 'none' ? effectiveImageSource : autoImageShown,
              picturesOff: autoImageShown === 'none' && !runUltra,
              docPictureSource: documentPictureSource(autoDocImageShown, docImageDoors),
              docImageChoice: autoDocImageShown,
            }
          : { effectiveImageSource, picturesOff: runPicturesOff, docPictureSource, docImageChoice }
        // A new screen: the whole pipeline is lib/pipeline/newScreen.ts, so a
        // caller with no composer (the MCP runner) runs the same stages.
        const request: NewScreenRequest = {
            text,
            settings,
            project: runProject,
            screens,
            images,
            annotationCount: annotations.length,
            site,
            globalMd,
            presetId,
            themeId: runThemeId,
            pageFormatId,
            redesign: run.redesign,
            museConfig: (() => {
              const base = run.muse === museConfig.enabled ? museConfig : { ...museConfig, enabled: run.muse }
              return runVideo ? museVideoFor(base, runVideo) : base
            })(),
            museAvail,
            museVision,
            pinnedImages,
            pinnedVideo,
            videoAvail,
            motionAvail,
            ultraActive: runUltra,
            ultraCount,
            ...runImages,
            imageGenOk,
            stockImagesUsable,
            // Absent rather than false when off, so the request is the one it
            // always was (snippets/Flow.ts).
            ...(run.flows ? { flows: true } : {}),
            // "The facts drawn as diagrams" is a document's sentence, and only
            // when the person chose a diagram of the catalogue: a figure, a
            // plan or a pop-up card is the page's subject, not its facts.
            ...(runDrawing ? (runDrawing.kind === 'family' ? { diagrams: true } : {}) : run.diagrams ? { diagrams: true } : {}),
            ...(runFamily ? { visualFamily: runFamily } : {}),
            ...(runDrawing ? { drawing: runDrawing } : {}),
            ...(composerFold ? { foldId: composerFold } : {}),
            ...(projectBrand() ? { brand: projectBrand() } : {}),
            ...(run.creative ? { creative: true } : {}),
            ...(run.creations ? { creations: true } : {}),
            // Absent when off, so an account without access sends the request
            // it always sent (L1).
            ...(libreOn ? { libre: true } : {}),
          }
        const hooks: NewScreenHooks = {
            signal: ac.signal,
            t,
            setPhase,
            setMuseStage,
            setUltraStage,
            replaceNotice: (line) => setNotice(line),
            notice: (line) => setNotice((prev) => (prev ? `${prev} ${line}` : line)),
            setMuseResult,
            setMuseReads,
            setMuseImages,
            setMuseImageError: reportMuseImage,
            setImageGenOk,
            addScreen: addScreenAndShow,
            updateScreen: onUpdateScreen,
            removeScreen: onRemoveScreen,
            currentScreens: () => screensRef.current,
            renameProject: onRenameProject,
            setDesign: onSetDesign,
            rememberSiteRef: (screenId, ref) => siteRefsByScreen.current.set(screenId, ref),
            screenStarted: (screenId) => {
              setGeneratingIds(new Set([screenId]))
              setSelectedIds([screenId])
              setPrompt('')
              setAnnotations([])
              setSiteShots([])
            },
            screenWritten: () => setGeneratingIds(new Set()),
            motionStage,
            motionStageDone,
            deferFilm,
            filmPending: setFilmPendingFor,
          }
        /*
         * A magazine or a book is not one screen but a PUBLICATION: a plan of
         * sheets, the first of which writes the publication's own direction,
         * and every later one is generated under it (lib/publication.ts). Not
         * on site screenshots, whose intent is one page of that site.
         */
        const publicationKind: PublicationKind | null =
          composerPage && !site && themePublication(themeId) ? (themeId as PublicationKind) : null
        /*
         * A publication starts as four sheets and grows one page at a time:
         * with one of this kind already in the project, generating again ADDS
         * an inside page to it, before its back cover, under its direction.
         */
        const growing = publicationKind ? latestPublication(projectRef.current.publications, publicationKind) : undefined
        if (publicationKind && growing) {
          setNotice(t('publication.adding', { title: growing.title }))
          await addPublicationPage(request, hooks, growing, text, {
            getProject: () => projectRef.current,
            onPublication: (pub) => onSetPublicationRef.current?.(pub),
            title: deriveName(text),
          })
          setNotice(t('publication.added', { title: growing.title }))
          return
        }
        if (publicationKind && composerPage) {
          setPhase('planning')
          setNotice(t('publication.planning'))
          let pub: Publication = await planPublication(settings, publicationKind, text, composerPage, {
            lang: getLang() === 'en' ? 'en' : 'fr',
            fallbackTitle: t(`composer.themes.${publicationKind}`),
            signal: ac.signal,
          })
          onSetPublicationRef.current?.(pub)
          const made = await runPublication(request, hooks, pub, {
            getProject: () => projectRef.current,
            onDirection: (direction) => {
              pub = { ...pub, direction }
              onSetPublicationRef.current?.(pub)
            },
            onSheet: (title, n, total) => setNotice(t('publication.making', { n, total, name: title })),
          })
          setNotice(t('publication.made', { count: made.length, title: pub.title }))
          return
        }
        const outcome = await runNewScreen(request, hooks)
        if (outcome.slop) setSlopAdvisory(outcome.slop)
        if (outcome.error) setError(outcome.error)
        // The drawing chosen ahead was for THIS screen: the next request is another subject.
        else setPreDrawing(null)
        /*
         * The pages the new screen leads to and nobody asked for by name — a
         * sign-in's account page, a shop's cart (lib/pipeline/flowCompanions.ts).
         * Not for a document, and not when the run left an error to read: a
         * screen that came back broken has no flow worth following yet.
         */
        if (run.flows && !outcome.error && !composerPage) {
          try {
            const made = await runFlowCompanions(request, hooks, outcome.screenId, outcome.code ?? '', {
              getProject: () => projectRef.current,
              nameFor: (route) => flowScreenName(route, t),
            })
            if (made.length) {
              setNotice(t('flows.created', { count: made.length, names: made.map((m) => flowScreenName(m.route, t)).join(', ') }))
            }
          } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') throw err
            // The screen asked for is made and stays; the pages it leads to are
            // a bonus, and their failure is said rather than raised (Q1's rule).
            setNotice(t('flows.failed', { error: err instanceof Error ? err.message : String(err) }))
          }
        }
      }
    } catch (err) {
      // A new screen that never received a character has already been removed
      // by runNewScreen, before it threw.
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      abortRef.current = null
      setBusy(false)
      setPhase(null)
      motionStageDone()
      setGeneratingIds(new Set())
      // The toggle is for ONE generation — the user's own words. It clears here
      // rather than on success so that a failed or cancelled run does not leave
      // a primed redesign waiting to fire on the next, unrelated prompt.
      if (redesigning) setRedesign(false)
    }
    // animationMode, museVision and videoAvail are read in the body and belong
    // here. Without them the closure was only rebuilt when something else in the
    // list changed — so clicking "No animation" after typing the prompt left the
    // stale 'auto' in the captured closure, and the button did nothing the
    // generation could see.
    /*
     * `diagramsOn` and `preDrawing` are in this list since 2026-12-14. Neither
     * was: "Choisir", a drawing picked, "Générer" — with no word typed in
     * between, nothing in the list had moved, so this function was still the
     * one made before the pick, and it asked the person to choose a second
     * time. The Schémas switch had the same hole and was never caught, because
     * typing the request re-makes the function on every key. A state the run
     * reads goes here; tests/composer-run-deps.test.js reads this file for it.
     */
  }, [prompt, screens, selectedIds, presetId, themeId, pageFormatId, annotations, addScreenAndShow, onUpdateScreen, onRemoveScreen, onRenameProject, onSetDesign, museConfig, museAvail, project, pinnedImages, t, museVision, videoAvail, motionAvail, redesign, ultraActive, ultraCount, effectiveImageSource, runPicturesOff, docPictureSource, docImageChoice, imageGenOk, stockImagesUsable, siteShots, siteMode, flowsOn, autoMode, autoImageShown, autoDocImageShown, ultraCounts, onSetCreative, onSetCreations, libreOn, diagramsOn, preDrawing])

  /**
   * Cancel: everything this view has in flight for a generation stops, and
   * with it everything it was paying for. Aborting the browser's requests is
   * what hangs up on the model — the server cuts its own call to the provider
   * when the request under it closes (server/provider-proxy.js, where that was
   * found NOT to happen until 2026-12-18; `hangUpSignal` for the server's own
   * model routes).
   */
  function cancelGenerate() {
    abortRef.current?.abort()
    abortRef.current = null
    // Auto-repairs were unreachable from here: "Stop" stopped the generation and
    // left a repair running, free to overwrite the screen a moment later.
    for (const ac of retryAborts.current.values()) ac.abort()
    retryAborts.current.clear()
    // And the film a Motion Ultra page makes AFTER it is given back: a
    // composition and minutes of render nobody could stop but by leaving the
    // project. The task clears its own "film coming" mark (newScreen.ts).
    for (const ac of filmTasks.current) ac.abort()
    setBusy(false)
  }

  /** What an export of the project's code is made with, saved or sent. */
  const zipOptions = (stack: StackTarget) => ({
    stack,
    designMarkdown: activeDirection(),
    projectName: project.name,
    // The interface language, which is the language the project was briefed
    // and written in. `lang` is what tells a screen reader how to pronounce
    // the page, so a hardcoded "en" made every French export unreadable
    // aloud — it is not a cosmetic default.
    lang: getLang(),
    description: project.productName ? `${project.productName} — ${project.name}` : undefined,
  })

  async function handleExport(stack: StackTarget) {
    setExportMenu(false)
    // Below md the export dropdown is reached through "Plus", which stays open
    // behind it otherwise — two stacked menus over a download that has started.
    setPlusMenu(false)
    if (!screens.length) {
      setError(t('project.exportEmpty'))
      return
    }
    /*
     * Documents stay out of the React project. A page kit whose `<Page>` is a
     * fixed 794 × 1123 px box is not a route of an app, and exporting it as one
     * would ship the kit's globals into a codebase that has no use for them.
     * A document has its own download, beside its frame.
     */
    const appScreens = screens.filter((s) => !s.page)
    if (!appScreens.length) {
      setError(t('project.exportDocsOnly'))
      return
    }
    if (appScreens.length < screens.length) setNotice(t('project.exportDocsSkipped'))
    try {
      await downloadZip(appScreens, zipOptions(stack))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  /**
   * A document's page kit reported its pages: the frame is resized to hold
   * exactly them, and a page whose words run past its edge is NAMED — once per
   * distinct answer — as a soft notice. Never the repair loop: nothing failed
   * to render, and FIX_PROMPT ("fix only the error, do not restyle") has no
   * error to fix. Shortening copy is an edit, and the person's to ask for.
   */
  /*
   * A crop of a picture sheet the screen could not draw (interact pack,
   * <SheetCrop>): said once per screen and crop, by name — the preview only
   * shows a striped box, which reads as a design choice.
   */
  const cropProblemsSaid = useRef(new Set<string>())
  function onCropProblem(screenId: string, p: { name: string; problem: string; box: string }) {
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen) return
    const key = `${screenId}|${p.name}|${p.problem}|${p.box}`
    if (cropProblemsSaid.current.has(key)) return
    cropProblemsSaid.current.add(key)
    setNotice(t('project.cropProblem', { screen: screen.name, crop: p.name || p.box, problem: p.problem }))
  }

  function onDocPages(screenId: string, count: unknown, overflow: unknown, format: unknown, fold?: unknown) {
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen) return
    const update = docFrameUpdate(screen, count, overflow, format, fold)
    if (!update) return
    // The format and the fold follow the code (an edit asked for landscape, or
    // unfolded the leaflet): see docFrameUpdate.
    if (update.page || update.size || update.fold !== undefined) {
      onUpdateScreen(screenId, {
        ...(update.page ? { page: update.page } : {}),
        ...(update.fold !== undefined ? { fold: update.fold ?? undefined } : {}),
        ...(update.size ?? {}),
      })
    }
    if (docOverflowSaid.current[screenId] === update.overflowKey) return
    docOverflowSaid.current[screenId] = update.overflowKey
    if (update.overflow.length) {
      const pages = update.overflow.join(', ')
      setNotice(t(update.overflow.length > 1 ? 'project.docOverflowMany' : 'project.docOverflow', { name: screen.name, pages }))
    }
  }

  /**
   * An ordinary screen exported as a PNG of the whole page or a PowerPoint cut
   * into slides (lib/docExport/web.ts). Same conventions as any long task: one
   * at a time, an AbortController the Stop button reaches, progress and the
   * outcome said in the notice line.
   */
  async function exportWeb(screenId: string, kind: WebExportKind) {
    if (busy) return
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen || !screen.code.trim()) return
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    setNotice(t('project.webExporting', { name: screen.name }))
    try {
      const { exportWebScreen } = await import('../lib/docExport/web')
      const res = await exportWebScreen(screen, kind, {
        signal: ac.signal,
        lang: getLang() === 'en' ? 'en' : 'fr',
        onProgress: (p) => {
          if (p.phase === 'page') setNotice(t('project.webExportingSlide', { n: p.page, total: p.total }))
        },
      })
      downloadBlob(res.blob, res.filename)
      setNotice(t(kind === 'png' ? 'project.webExportedPng' : 'project.webExportedPptx', { file: res.filename, count: res.pages }))
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setNotice(null)
        return
      }
      setError(t('project.webExportFailed', { error: err instanceof Error ? err.message : String(err) }))
    } finally {
      abortRef.current = null
      setBusy(false)
    }
  }

  /**
   * "Ajuster à la page": measure what a document loses at the trim, ask the
   * model to win it back, measure the answer, and keep it only if it is better
   * (lib/docExport/fit.ts says why each step is there). Offered in a document's
   * right-click menu and on the download dialog's overflow notice — not in the
   * composer, which is for making screens. One model call per click: a page
   * still over is said, never retried behind the person's back. Same write-back conventions as every
   * other screen mutation: an AbortController, `codeAtStart` re-checked, and
   * `previousCode` so "Revert" undoes it.
   */
  async function fitDocument(screenId: string) {
    if (busy) return
    const screen = screens.find((s) => s.id === screenId)
    if (!screen || !screen.code.trim() || !screen.page) return
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    setNotice(null)
    setRegenLabel(t('project.docFitMeasuring'))
    setRegeneratingIds(new Set([screenId]))
    retryRefs.current[screenId] = { count: 0, lastError: '' }
    const name = screen.name
    try {
      const capIds = documentPipeline(screen.page).caps(
        screen.caps && screen.caps.length > 0 ? screen.caps : selectCapabilities(screen.prompt, activeDirection()),
      )
      const caps = resolveCapabilities(capIds)
      const format = getPageFormat(screen.page)
      const codeAtStart = screen.code
      let before: FitReport
      try {
        before = await measureFit(codeAtStart, caps, format, ac.signal)
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return
        setNotice(t('project.docFitFailed', { name }))
        return
      }
      if (!before.over.length) {
        setNotice(t('project.docFitNothing', { name }))
        return
      }

      setRegenLabel(t('project.docFitting'))
      const res = await fitComponent(settings, codeAtStart, fitFindings(before, format), ac.signal, caps)
      let verdict: FitVerdict = 'rejected'
      let after: FitReport | null = null
      if (res.code.trim() && res.code.trim() !== codeAtStart.trim()) {
        setRegenLabel(t('project.docFitMeasuring'))
        try {
          after = await measureFit(res.code, caps, format, ac.signal)
          verdict = fitVerdict(before, after)
        } catch (err) {
          // A rewrite that does not render is not a page that fits.
          if (err instanceof Error && err.name === 'AbortError') return
        }
      }

      // Someone else rewrote this screen meanwhile: theirs stands.
      const now = screensRef.current.find((s) => s.id === screenId)
      if (!now || now.code !== codeAtStart) return

      if (verdict === 'rejected' || !after) {
        setNotice(t('project.docFitRejected', { name }))
        return
      }
      // The kit re-reports the new pages by itself; the verdict below is the
      // sentence that answers the click, so its report is not said twice.
      noteChange(screenId, t('versions.note.fit'))
      docOverflowSaid.current[screenId] = after.over.map((p) => p.page).join(',')
      onUpdateScreen(screenId, {
        code: res.code,
        componentName: detectComponentName(res.code),
        previousCode: codeAtStart,
        caps: capabilitiesFor(capIds, res.code),
      })
      if (verdict === 'fits') {
        setNotice(t('project.docFitDone', { name }))
      } else {
        const px = Math.max(...after.over.map(pageExcessPx))
        setNotice(t('project.docFitCloser', { name, px, pages: after.over.map((p) => p.page).join(', ') }))
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      abortRef.current = null
      setBusy(false)
      setRegeneratingIds(new Set())
    }
  }

  /**
   * The size comparison's correction (ResponsiveCompare): one model call, its
   * answer handed back to the dialog, which renders it at the three widths and
   * measures it before `applyResponsive` writes anything. The call holds the
   * screen like any pass — `busy`, the screen marked as being worked on — and
   * refuses an answer that undid a Motion Ultra screen (U5) or a locked element.
   */
  async function correctResponsive(screenId: string, code: string, findings: string, signal: AbortSignal): Promise<CorrectResult> {
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen) return { refused: t('responsive.moved') }
    const settings = loadSettings()
    if (!settings.model.trim()) return { refused: t('project.noModel') }
    setBusy(true)
    setRegeneratingIds(new Set([screenId]))
    try {
      const { caps } = screenCapabilities(screen, screen.prompt, activeDirection())
      const res = await responsiveComponent(settings, code, findings, signal, caps)
      if (screen.ultra && ultraLoss(code, res.code, screen.ultra)) return { refused: t('responsive.ultraLoss') }
      return { code: res.code }
    } catch (err) {
      if (err instanceof Error && (err.name === 'LockedElementError' || err.name === 'LibreLossError')) return { refused: err.message }
      throw err
    } finally {
      setBusy(false)
      setRegeneratingIds(new Set())
    }
  }

  /** Write a measured correction back, unless the screen moved meanwhile: theirs stands. */
  function applyResponsive(screenId: string, codeAtStart: string, code: string): boolean {
    const now = screensRef.current.find((s) => s.id === screenId)
    if (!now || now.code !== codeAtStart) return false
    const { capIds } = screenCapabilities(now, now.prompt, activeDirection())
    noteChange(screenId, t('responsive.note'))
    onUpdateScreen(screenId, {
      code,
      componentName: detectComponentName(code),
      previousCode: codeAtStart,
      caps: capabilitiesFor(capIds, code),
    })
    return true
  }

  /**
   * The publication pack's words (lib/publicationPack.ts): one model call over
   * the campaign's pieces as they are now. The text alternatives land on the
   * pieces here — each with the digest of the code it describes — and the
   * captions go back to the panel, whose draft saves them.
   */
  async function writePackForCampaign(campaign: Campaign): Promise<Partial<Record<PackNetwork, PackCaption>>> {
    const settings = loadSettings()
    if (!settings.model.trim()) throw new Error(t('project.noModel'))
    const pieces = screensRef.current
      .filter((s): s is Screen & { campaign: NonNullable<Screen['campaign']> } => !!s.campaign && !!s.code.trim())
      .sort((a, b) => CAMPAIGN_FORMAT_IDS.indexOf(a.campaign.format) - CAMPAIGN_FORMAT_IDS.indexOf(b.campaign.format) || a.createdAt - b.createdAt)
    const res = await writePublicationPack(
      settings,
      campaign,
      pieces.map((p) => ({ id: p.id, code: p.code, format: p.campaign.format, formatLabel: t(`campaign.format.${p.campaign.format}`) })),
      project.name,
    )
    if (!Object.keys(res.captions).length) throw new Error(t('campaign.pack.empty'))
    for (const [id, text] of Object.entries(res.alts)) {
      const s = screensRef.current.find((x) => x.id === id)
      if (!s?.campaign) continue
      onUpdateScreen(id, { campaign: { ...s.campaign, alt: { text, of: res.digests[id] } } })
    }
    return res.captions
  }

  /**
   * A PDF's pictures, kept in its review (PdfImportDialog): into the library,
   * then chosen like a pin — a picture to place, or a page as a style reference
   * — so the campaign's next pieces are made with them. One failed upload
   * does not stop the others.
   */
  async function importPdfPictures(r: PdfImportResult): Promise<{ added: number; failed: number; error?: string }> {
    const base = r.name.replace(/\.pdf$/i, '').slice(0, 40) || 'pdf'
    const pins: PinnedImage[] = []
    let failed = 0
    let error: string | undefined
    for (const [i, { picture, use }] of r.pictures.entries()) {
      try {
        const file = new File([picture.blob], `${base}-p${picture.page}-${i + 1}.jpg`, { type: picture.blob.type || 'image/jpeg' })
        const img = await uploadImage(file, { project: project.id })
        pins.push({ hash: img.hash, url: imageUrl(img.hash), label: `${base} p.${picture.page}`, insert: use === 'insert', inspire: use === 'inspire' })
      } catch (err) {
        failed++
        error = err instanceof Error ? err.message : String(err)
      }
    }
    setPinnedImages((arr) => [...arr.filter((p) => !pins.some((n) => n.hash === p.hash)), ...pins])
    return { added: pins.length, failed, error }
  }

  /** Read the brief's key facts: one small model call (lib/pipeline/campaign.ts). */
  async function readFactsForCampaign(brief: string) {
    const settings = loadSettings()
    if (!settings.model.trim()) throw new Error(t('project.noModel'))
    return readCampaignFacts(settings, brief)
  }

  /**
   * Make the campaign's missing pieces (lib/pipeline/campaign.ts): one
   * generation each, through the same pipeline as any new screen. One run, one
   * abort — "Stop" ends the campaign where it is, and what is made stays.
   *
   * The request is the composer's settings (Muse, the document's picture
   * choice, which the panel shows and sets), with no typed request of its own:
   * the brief is the words, each format brings its type.
   */
  /**
   * "Illustrate a text": one visual per block, in order, each an ordinary new
   * screen of the Visual type (`runNewScreen`), carrying the digest of its
   * block so the panel can show it as made. The composer's settings, like a
   * campaign's — Muse does not run for a visual anyway (see newScreen.ts).
   * Stops at the first failure and says how many were made; an abort stops
   * quietly, keeping the ones already made.
   */
  async function illustrateBlocks(blocks: TextBlock[], page: PageFormatId) {
    if (busy || !blocks.length) return
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    setNotice(null)
    const globalDesign = loadDesign()
    const hooks: NewScreenHooks = {
      signal: ac.signal,
      t,
      setPhase,
      setMuseStage,
      setUltraStage,
      replaceNotice: (line) => setNotice(line),
      notice: (line) => setNotice((prev) => (prev ? `${prev} ${line}` : line)),
      setMuseResult,
      setMuseReads,
      setMuseImages,
      setMuseImageError: reportMuseImage,
      setImageGenOk,
      addScreen: addScreenAndShow,
      updateScreen: onUpdateScreen,
      removeScreen: onRemoveScreen,
      currentScreens: () => screensRef.current,
      renameProject: onRenameProject,
      setDesign: onSetDesign,
      rememberSiteRef: () => {},
      screenStarted: (screenId) => {
        setGeneratingIds(new Set([screenId]))
        setSelectedIds([screenId])
      },
      screenWritten: () => setGeneratingIds(new Set()),
      motionStage,
      motionStageDone,
    }
    let made = 0
    try {
      for (const [i, block] of blocks.entries()) {
        if (ac.signal.aborted) break
        setIllustrateProgress(t('visuals.illustrate.making', { n: i + 1, total: blocks.length }))
        const outcome = await runNewScreen(
          {
            text: block.text,
            name: blockName(block),
            illustrates: block.digest,
            settings,
            project: projectRef.current,
            screens: screensRef.current,
            images: [],
            annotationCount: 0,
            site: null,
            globalMd: isDesignActive(globalDesign) ? globalDesign.markdown : undefined,
            presetId,
            themeId: VISUAL_THEME,
            pageFormatId: page,
            redesign: false,
            museConfig,
            museAvail,
            museVision,
            pinnedImages: [],
            pinnedVideo: undefined,
            videoAvail,
            motionAvail,
            ultraActive: false,
            ultraCount,
            effectiveImageSource,
            picturesOff: true,
            docPictureSource: null,
            docImageChoice: 'none',
            imageGenOk,
            stockImagesUsable,
            ...(libreOn ? { libre: true } : {}),
          },
          hooks,
        )
        if (outcome.error) {
          setError(outcome.error)
          break
        }
        made++
      }
      if (made) setNotice((prev) => [prev, t('visuals.illustrate.made', { count: made })].filter(Boolean).join(' '))
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(t('visuals.illustrate.failed', { count: made, error: err instanceof Error ? err.message : String(err) }))
    } finally {
      abortRef.current = null
      setBusy(false)
      setPhase(null)
      motionStageDone()
      setGeneratingIds(new Set())
      setIllustrateProgress(null)
    }
  }

  async function createCampaign(campaign: Campaign, formats: CampaignFormatId[]) {
    if (busy || !formats.length || !campaign.brief.trim()) return
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    setNotice(null)
    setCampaignResults({})
    const globalDesign = loadDesign()
    const base: NewScreenRequest = {
      text: campaign.brief,
      settings,
      project: projectRef.current,
      screens: screensRef.current,
      images: [],
      annotationCount: 0,
      site: null,
      globalMd: isDesignActive(globalDesign) ? globalDesign.markdown : undefined,
      presetId,
      themeId: null,
      pageFormatId: null,
      redesign: false,
      museConfig,
      museAvail,
      museVision,
      pinnedImages,
      pinnedVideo,
      videoAvail,
      motionAvail,
      ultraActive: false,
      ultraCount,
      effectiveImageSource,
      picturesOff: runPicturesOff,
      docPictureSource,
      docImageChoice,
      imageGenOk,
      stockImagesUsable,
      ...(libreOn ? { libre: true } : {}),
    }
    const hooks: NewScreenHooks = {
      signal: ac.signal,
      t,
      setPhase,
      setMuseStage,
      setUltraStage,
      replaceNotice: (line) => setNotice(line),
      notice: (line) => setNotice((prev) => (prev ? `${prev} ${line}` : line)),
      setMuseResult,
      setMuseReads,
      setMuseImages,
      setMuseImageError: reportMuseImage,
      setImageGenOk,
      addScreen: addScreenAndShow,
      updateScreen: onUpdateScreen,
      removeScreen: onRemoveScreen,
      currentScreens: () => screensRef.current,
      renameProject: onRenameProject,
      setDesign: onSetDesign,
      rememberSiteRef: () => {},
      // The composer's own request is not this run's: it stays as typed.
      screenStarted: (screenId) => {
        setGeneratingIds(new Set([screenId]))
        setSelectedIds([screenId])
      },
      screenWritten: () => setGeneratingIds(new Set()),
      motionStage,
      motionStageDone,
    }
    let started = 0
    try {
      const made = await runCampaign(base, hooks, campaign, formats, {
        getProject: () => projectRef.current,
        nameFor: (f) => t(`campaign.format.${f}`),
        all: campaign.formats,
        onPiece: (f, n, total) => {
          started = n
          setCampaignProgress(t('campaign.making', { n, total, name: t(`campaign.format.${f}`) }))
        },
      })
      setNotice(t('campaign.madeNotice', { count: made.length }))
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(t('campaign.failed', { count: Math.max(0, started - 1), error: err instanceof Error ? err.message : String(err) }))
    } finally {
      abortRef.current = null
      setBusy(false)
      setPhase(null)
      motionStageDone()
      setGeneratingIds(new Set())
      setCampaignProgress(null)
    }
  }

  /**
   * Bring the chosen pieces up to the brief's facts (lib/pipeline/campaignUpdate.ts):
   * a direct write where the piece says the old value plainly, one targeted
   * edit otherwise. Each piece follows the write-back conventions — its code at
   * the start re-checked before writing, `previousCode` set so Revert undoes
   * it — and a document is measured afterwards, because a longer date can push
   * a line past the trim, and "Fit to page" is the answer to that.
   */
  async function updateCampaign(campaign: Campaign, ids: string[]) {
    if (busy || !ids.length) return
    const settings = loadSettings()
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    setNotice(null)
    const designMd = activeDirection()
    const results: Record<string, PieceResult> = {}
    setCampaignResults({})
    try {
      for (const [i, id] of ids.entries()) {
        const screen = screensRef.current.find((s) => s.id === id)
        if (!screen?.campaign) continue
        setCampaignProgress(t('campaign.updating', { n: i + 1, total: ids.length, name: screen.name }))
        setRegenLabel(t('campaign.updatingLabel'))
        setRegeneratingIds(new Set([id]))
        const codeAtStart = screen.code
        try {
          const res = await updateCampaignPiece({ settings, screen, facts: campaign.facts, designMd, signal: ac.signal })
          if (!res) continue
          const now = screensRef.current.find((s) => s.id === id)
          // Someone else rewrote this piece meanwhile: theirs stands.
          if (!now || now.code !== codeAtStart) {
            results[id] = { how: 'failed', error: t('campaign.changedMeanwhile') }
            continue
          }
          let overflow: number[] | undefined
          if (screen.page) {
            try {
              const capIds = documentPipeline(screen.page).caps(res.caps ?? screen.caps ?? [])
              const report = await measureFit(res.code, resolveCapabilities(capIds), getPageFormat(screen.page), ac.signal)
              if (report.over.length) overflow = report.over.map((p) => p.page)
              // Said here, beside the piece, with its button: not a second time
              // by the page kit once the new code renders.
              docOverflowSaid.current[id] = report.over.map((p) => p.page).join(',')
            } catch (err) {
              if (err instanceof Error && err.name === 'AbortError') throw err
              // A measure that failed is not a page that overflows (Q1).
            }
          }
          noteChange(id, t('versions.note.campaign'))
          onUpdateScreen(id, {
            code: res.code,
            componentName: res.componentName,
            previousCode: codeAtStart,
            campaign: res.campaign,
            ...(res.caps ? { caps: res.caps } : {}),
          })
          results[id] = { how: res.how, ...(overflow ? { overflow } : {}) }
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') throw err
          results[id] = { how: 'failed', error: err instanceof Error ? err.message : String(err) }
        } finally {
          setCampaignResults({ ...results })
          setRegeneratingIds(new Set())
        }
      }
      // Only what happened is said: "0 failed" is a word nobody needed.
      const all = Object.values(results)
      const counts = {
        direct: all.filter((r) => r.how === 'direct').length,
        model: all.filter((r) => r.how === 'model').length,
        failed: all.filter((r) => r.how === 'failed').length,
        overflow: all.filter((r) => r.overflow?.length).length,
      }
      const parts = (Object.keys(counts) as (keyof typeof counts)[])
        .filter((k) => counts[k] > 0)
        .map((k) => t(`campaign.part.${k}`, { count: counts[k] }))
      if (parts.length) setNotice(t('campaign.updatedNotice', { parts: parts.join(', ') }))
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      abortRef.current = null
      setBusy(false)
      setRegeneratingIds(new Set())
      setCampaignProgress(null)
    }
  }

  /** Resize a screen to a fixed viewport format, or to fit its content ('full'). */
  function setFormat(screenId: string, fmt: ViewportFormat) {
    if (fmt === 'full') {
      const screen = screens.find((s) => s.id === screenId)
      const measured = contentHeights.current[screenId]
      if (screen) onUpdateScreen(screenId, { h: Math.max(400, Math.round(measured || screen.h)) })
      return
    }
    onUpdateScreen(screenId, VIEWPORTS[fmt])
  }

  /** Re-run generation with the screen's own prompt to get a different variant. */
  async function regenerate(screenId: string) {
    if (busy) return
    const screen = screens.find((s) => s.id === screenId)
    if (!screen || !screen.prompt.trim()) return
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }
    // A screen built from site screenshots is only a variant of itself WITH
    // them; without, it would be a page invented from "Reproduis ce site".
    const siteRun = screen.siteRef ? siteRefsByScreen.current.get(screenId) : undefined
    if (screen.siteRef && !siteRun) {
      setError(t('project.siteRegenGone'))
      return
    }
    const reproducing = siteRun?.mode === 'reproduce'
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    // Keep the current iframe rendered — no streaming, no spinner overlay.
    setRegenLabel(t('canvas.regenerating'))
    setRegeneratingIds(new Set([screenId]))
    retryRefs.current[screenId] = { count: 0, lastError: '' }
    try {
      // The same choices as the run that made it — see `generate`.
      const designMd = reproducing ? undefined : activeDirection()
      const designPreamble = designMd ? buildDesignPreamble(designMd) : undefined
      const referencePreamble = !siteRun
        ? identityOrLayoutReference(screenId, documentPipeline(screen.page).document)
        : !reproducing && project.referenceScreenId
          ? identityOrLayoutReference(screenId, documentPipeline(screen.page).document)
          : undefined
      // The type it was made as, too (`Screen.theme`) — never on a reproduction.
      const extraSystem = joinSystem([designPreamble, referencePreamble, withScreenTheme(hintForScreen(screen), reproducing ? null : screen.theme)])
      // Identity off a document; on one, only what paper can hold is offered.
      const capIds = documentPipeline(screen.page).caps(
        screen.caps && screen.caps.length > 0 ? screen.caps : selectCapabilities(screen.prompt, designMd),
      )
      const caps = resolveCapabilities(capIds)
      const oldCode = screen.code
      // No onChunk: the new code is generated fully in the background, then
      // swapped in at once, so the old design never disappears mid-stream.
      const result = await generateComponent(
        settings, screen.prompt, extraSystem, siteRun?.parts, ac.signal,
        undefined,
        caps,
        // The pictures already found are reused: a variant of the page, not a new shopping trip.
        // A document's own picture too — its section rebuilt from the stored
        // hash, so the variant keeps the hero instead of paying for another
        // or losing it (documentPictureSectionFor).
        siteRun
          ? [
              siteRun.doc
                ? buildDocumentReferenceSection(siteRun.mode, siteRun.doc, siteRun.groups, 1, siteRun.content)
                : buildSiteReferenceSection(siteRun.mode, siteRun.groups, 1, siteRun.content),
              siteRun.pictures,
            ]
              .filter(Boolean)
              .join('\n\n')
          : documentPictureSectionFor(screen) || undefined,
      )
      // Regenerating rebuilds the screen from the design system as it stands
      // now, so the recorded copy moves with it. Editing a screen does not: an
      // edit reworks what the original design produced, and overwriting the
      // record there would quietly reattribute the screen to a document that
      // never made it.
      noteChange(screenId, t('versions.note.regenerate'))
      onUpdateScreen(screenId, { code: result.code, componentName: result.componentName, previousCode: oldCode, caps: capabilitiesFor(capIds, result.code), design: designMd })
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      abortRef.current = null
      setBusy(false)
      setRegeneratingIds(new Set())
    }
  }

  /**
   * Check a screen against the quality rules and correct what they find.
   *
   * On demand, never automatic. The check costs a server round trip and the
   * judged half costs a model call, so running it after every generation would
   * tax every screen for the benefit of the few that need it — and it would
   * break the promise that with Muse off the generation path is unchanged
   * (invariant M1). The user asks for a polish when they want one.
   *
   * The loop itself lives in lib/polish.ts, with its stopping conditions and
   * their tests. This function is the wiring: credentials, capabilities, the
   * busy state, and writing the result back under the same stale-write and
   * revert conventions every other screen mutation uses.
   */
  async function polishScreen(screenId: string) {
    if (busy) return
    const screen = screens.find((s) => s.id === screenId)
    if (!screen || !screen.code.trim()) return
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    setNotice(null)
    // Keep the current render on screen; the corrected code swaps in at once.
    setRegenLabel(t('project.polishing'))
    setRegeneratingIds(new Set([screenId]))
    retryRefs.current[screenId] = { count: 0, lastError: '' }
    try {
      const codeAtStart = screen.code
      // The pass itself is lib/pipeline/screenPasses.ts, shared with the MCP
      // runner; the progress label and the write-back are this view's.
      const { outcome, record, caps, seen } = await polishScreenCode({
        settings,
        screen,
        designMd: activeDirection(),
        signal: ac.signal,
        onPass: (iteration, remaining) => setRegenLabel(t('project.polishingPass', { i: iteration, n: remaining })),
      })

      // Someone else may have rewritten this screen while the loop ran — the
      // same race fixComponent guards against, and the same answer: drop ours.
      const now = screensRef.current.find((s) => s.id === screenId)
      if (!now || now.code !== codeAtStart) return

      // `record` is undefined when the check never completed: `quality:
      // undefined` — "never checked" — is the honest state for that.
      if (outcome.code !== codeAtStart) {
        noteChange(screenId, t('versions.note.polish'))
        onUpdateScreen(screenId, {
          code: outcome.code,
          componentName: detectComponentName(outcome.code),
          // "Revert to previous" undoes a polish, exactly as it undoes an edit.
          previousCode: codeAtStart,
          caps,
          ...(record ? { quality: record } : {}),
        })
      } else if (record) {
        onUpdateScreen(screenId, { quality: record })
      }

      // Say what happened. A polish that changed nothing is a result, not a
      // silent no-op, and the reason it stopped is the useful part.
      // Naming what changed is the whole point of the report. "Clean, 20/20"
      // was indistinguishable from "nothing to do" even when the pass had
      // rewritten half a dozen things, which is exactly how a working feature
      // reads as a broken one.
      // A name is a sentence, or the key of one (the visual findings).
      const named = (list: typeof outcome.fixed) => list.map((f) => t(f.name as TranslationKey)).join(', ')
      const fixedList = named(outcome.fixed)
      const look = seen.notSeen
        ? t(`project.polishNotSeen.${seen.notSeen}`)
        : t(seen.mode === 'still' ? 'project.polishSeenStill' : 'project.polishSeen', { n: seen.captures })
      const say = (line: string) => setNotice(`${line} ${look}`)
      if (ac.signal.aborted) return
      if (outcome.stopped === 'error' || !record) {
        setError(t('project.polishFailed'))
      } else if (outcome.residual.length) {
        say(t('project.polishResidual', { list: named(outcome.residual), score: record.score }))
      } else if (outcome.fixed.length) {
        say(t('project.polishFixed', { list: fixedList, score: record.score }))
      } else {
        say(t('project.polishClean', { score: record.score }))
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      abortRef.current = null
      setBusy(false)
      setRegeneratingIds(new Set())
    }
  }

  /**
   * Layer animations/transitions into a screen at a chosen intensity (Lot B).
   * Runs an edit pass (EDIT_RULES preserve everything but motion) with the
   * animation vocabulary unioned in, streams the result live, and saves the
   * pre-animation code as previousCode so "Revert to previous" undoes it.
   */
  async function addAnimations(screenId: string, level: AnimationLevel) {
    if (busy) return
    const screen = screens.find((s) => s.id === screenId)
    if (!screen || !screen.code.trim()) return
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    // Keep the current render visible; generate fully, then swap once.
    setRegenLabel(t('project.addingMotion'))
    setRegeneratingIds(new Set([screenId]))
    retryRefs.current[screenId] = { count: 0, lastError: '' }
    try {
      const designPreamble = (() => {
        const md = activeDirection()
        return md ? buildDesignPreamble(md) : undefined
      })()
      const extraSystem = joinSystem([designPreamble, hintForScreen(screen)])
      // The vocabulary a new screen gets, on top of whatever this one already
      // uses. Not the retired 'motion' pack: it is injected but never documented,
      // so asking for it left the model guessing the props of its components.
      const capIds = withAnimations(screen.caps ?? [])
      const caps = resolveCapabilities(capIds)
      const oldCode = screen.code
      const res = await editComponent(
        settings, buildAnimationInstruction(level), screen.code, extraSystem, undefined, ac.signal,
        undefined,
        caps,
      )
      noteChange(screenId, t('versions.note.animations'))
      onUpdateScreen(screenId, { code: res.code, componentName: res.componentName, previousCode: oldCode, caps: capabilitiesFor(capIds, res.code) })
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      abortRef.current = null
      setBusy(false)
      setRegeneratingIds(new Set())
    }
  }

  /**
   * "Ajouter" in the Motion panel's creative film: the rendered film goes INTO
   * the screen, and a model decides where and what it replaces
   * (lib/video/filmPlacement.ts) — the person's words were "le LLM s'en charge
   * en remplaçant ce qui doit être remplacé ou supprimé par cette vidéo".
   *
   * The same edit pass as a typed change (`editScreen`), with the film's
   * component forced in scope since no word selects it, the code-at-start
   * check and `previousCode`, so Revert takes the film back out. The panel
   * closes first: what the person waits on now is the screen, not the dialog.
   * A scroll sequence is also recorded on the screen as its hero's sequence
   * (`videoHash`/`videoFrames`), the pair Muse's own opening film writes.
   */
  async function addFilmToScreen(screenId: string, placement: FilmPlacement) {
    if (busy) return
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen || !screen.code.trim()) return
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }
    setShowVideoExport(false)
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    setNotice(null)
    setRegenLabel(t('video.free.placing'))
    setRegeneratingIds(new Set([screenId]))
    try {
      const res = await editScreen({
        settings,
        instruction: filmPlacementInstruction(placement),
        screen,
        designMd: activeDirection(),
        forceCaps: [placementCapability(placement)],
        signal: ac.signal,
      })
      const now = screensRef.current.find((s) => s.id === screenId)
      if (!now || now.code !== screen.code) {
        setNotice(t('video.free.placeChanged'))
        return
      }
      // The film is in the code, or the pass failed at its one job: a page that
      // came back without it is not written over the one that was there.
      const placed = placement.mode === 'scroll' ? res.code.includes(placement.base) : res.code.includes(placement.src)
      if (!placed) {
        setNotice(t('video.free.placeMissed'))
        return
      }
      noteChange(screenId, t('video.free.placedNote'))
      onUpdateScreen(screenId, {
        code: res.code,
        componentName: res.componentName,
        previousCode: screen.code,
        caps: res.caps,
        ...(placement.mode === 'scroll'
          ? { videoHash: placement.hash, videoFrames: placement.frames }
          : {}),
      })
      if (res.locksRestored?.length) setNotice(t('lock.restored', { names: res.locksRestored.join(', '), name: screen.name }))
      else setNotice(t('video.free.placed', { name: screen.name }))
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : String(err))
      noteWorkFailure()
    } finally {
      abortRef.current = null
      setBusy(false)
      setRegeneratingIds(new Set())
    }
  }

  /**
   * "Générer le parcours…" on a screen that already exists: the pages it leads
   * to, made the way Parcours makes them after a new screen.
   *
   * Two steps, the first only when needed. A screen generated with Parcours off
   * opens no route, so the companions would have nothing to follow: one edit
   * (`flowFromScreenInstruction`, the flow kit in scope) wires what a visitor
   * clicks and changes nothing else, written back with `previousCode` so Revert
   * undoes it. A screen that already opens routes nobody answers skips it. Then
   * `runFlowCompanions` — the same function, the same bounds, Muse and Motion
   * Ultra off — so the pages are the ones the composer would have made.
   */
  async function generateFlowFrom(screenId: string, count: number) {
    if (busy) return
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen || screen.page || !screen.code.trim()) return
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const designMd = activeDirection()
      let code = screen.code
      if (!missingRoutes(screensRef.current, await readFlow(code)).length) {
        setRegenLabel(t('flows.fromScreenWiring'))
        setRegeneratingIds(new Set([screenId]))
        const instruction = flowFromScreenInstruction(knownRoutes(screensRef.current), count)
        const { capIds } = screenCapabilities(screen, instruction, designMd)
        const res = await editScreen({
          settings,
          instruction,
          screen: { ...screen, caps: capIds.includes('flow') ? capIds : [...capIds, 'flow'] },
          designMd,
          signal: ac.signal,
        })
        // Written meanwhile (a direct edit, a revert): this pass read the old one.
        const now = screensRef.current.find((s) => s.id === screenId)
        if (!now || now.code !== screen.code) {
          setNotice(t('flows.fromScreenChanged'))
          return
        }
        noteChange(screenId, t('versions.note.flow'))
        onUpdateScreen(screenId, { code: res.code, componentName: res.componentName, previousCode: screen.code, caps: res.caps })
        setRegeneratingIds(new Set())
        code = res.code
      }
      const globalDesign = loadDesign()
      const request: NewScreenRequest = {
        text: screen.prompt || screen.name,
        settings,
        project: projectRef.current,
        screens: screensRef.current,
        images: [],
        annotationCount: 0,
        site: null,
        globalMd: isDesignActive(globalDesign) ? globalDesign.markdown : undefined,
        presetId,
        themeId: null,
        pageFormatId: null,
        redesign: false,
        museConfig: { ...museConfig, enabled: false },
        museAvail,
        museVision,
        pinnedImages: [],
        pinnedVideo: undefined,
        videoAvail,
        motionAvail,
        ultraActive: false,
        ultraCount,
        effectiveImageSource,
        picturesOff: runPicturesOff,
        docPictureSource,
        docImageChoice,
        imageGenOk,
        stockImagesUsable,
        flows: true,
        ...(projectBrand() ? { brand: projectBrand() } : {}),
        ...(libreOn ? { libre: true } : {}),
      }
      // The composer's hooks, minus what belongs to a TYPED request: the prompt,
      // its annotations and screenshots are the person's, and stay.
      const hooks: NewScreenHooks = {
        signal: ac.signal,
        t,
        setPhase,
        setMuseStage,
        setUltraStage,
        replaceNotice: (line) => setNotice(line),
        notice: (line) => setNotice(line),
        setMuseResult,
        setMuseReads,
        setMuseImages,
        setMuseImageError: reportMuseImage,
        setImageGenOk,
        addScreen: addScreenAndShow,
        updateScreen: onUpdateScreen,
        removeScreen: onRemoveScreen,
        currentScreens: () => screensRef.current,
        renameProject: onRenameProject,
        setDesign: onSetDesign,
        rememberSiteRef: (id, ref) => siteRefsByScreen.current.set(id, ref),
        screenStarted: (id) => {
          setGeneratingIds(new Set([id]))
          setSelectedIds([id])
        },
        screenWritten: () => setGeneratingIds(new Set()),
        motionStage,
        motionStageDone,
      }
      const made = await runFlowCompanions(request, hooks, screenId, code, {
        getProject: () => projectRef.current,
        nameFor: (route) => flowScreenName(route, t),
        count,
      })
      setNotice(
        made.length
          ? t('flows.created', { count: made.length, names: made.map((m) => flowScreenName(m.route, t)).join(', ') })
          : t('flows.fromScreenNone'),
      )
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(t('flows.failedFrom', { error: err instanceof Error ? err.message : String(err) }))
    } finally {
      abortRef.current = null
      setBusy(false)
      setPhase(null)
      setRegeneratingIds(new Set())
      setGeneratingIds(new Set())
    }
  }

  /**
   * A Motion failure, said where it can actually be read.
   *
   * All three of them used to go to `setMuseImageError` alone, which draws
   * inside the Muse panel of the composer — and by the time Motion runs, the
   * screen exists and that panel is behind a collapsed control the user has
   * every reason to have closed. So a film that cost a model call could fail
   * with a full explanation nobody ever saw: the reported symptom was "j'ai
   * demandé un héro et il n'y est pas", twice, with the reason on screen the
   * whole time, one click away.
   *
   * The composer's banner only, now. The panel copy it also went to is drawn
   * under "Image non générée — …", so a film that failed read as an IMAGE that
   * failed; and the banner is the one that cannot be missed — which is the
   * standard this module already set for itself: an image failure degrades in
   * silence, a Motion failure is REPORTED, because it spent a call and minutes
   * of a render. The banner shows the whole message and can be dismissed.
   */
  function reportMotionFailure(message: string) {
    setError(message)
  }

  /**
   * Where Motion says what it is doing — on the SCREEN, not only in the panel.
   *
   * The three stages went to `setMuseStage` alone, which draws a spinner inside
   * the composer's Muse panel. By the time Motion runs the screen exists, the
   * composer has collapsed, and that panel is behind a control the user has
   * every reason to have closed. So the honest report of the situation — a film
   * being composed, rendered, then written into the page, two to three minutes
   * after the screen looked finished — was invisible: "je ne l'aurais jamais
   * deviné si tu ne me l'avais pas précisé".
   *
   * `regeneratingIds` + `regenLabel` are the mechanism the canvas already has
   * for exactly this, and `addMotion` already uses them: the frame is badged
   * with what is happening to it, where the user is looking. Both, because
   * somebody watching the Muse panel should still see its own progress.
   *
   * Cleared by `motionStageDone`, which must run on every exit — success,
   * failure and abort — or a screen keeps a badge for a job that ended.
   */
  function motionStage(screenId: string, label: string) {
    setMuseStage(label)
    setRegenLabel(label)
    setRegeneratingIds(new Set([screenId]))
    if (!motionHeld.current) {
      motionHeld.current = true
      claimNavigation()
    }
  }

  /**
   * The one claimant of the navigation hold, counted: a Motion stage and a film
   * made after its screen can run at once, and the first to end must not
   * release the hold the other still needs (tests/navigation-guard.test.js).
   */
  const navHolders = useRef(0)
  const motionHeld = useRef(false)
  function claimNavigation() {
    navHolders.current += 1
    if (navHolders.current === 1) holdNavigation('project.motionLeaveConfirm')
  }
  function dropNavigation() {
    navHolders.current = Math.max(0, navHolders.current - 1)
    if (navHolders.current === 0) releaseNavigation()
  }

  /**
   * Motion Ultra's film, made AFTER the screen is given back (`deferFilm` in
   * lib/pipeline/newScreen.ts). A film is a composition and minutes of render,
   * and the page it belongs to is finished before it starts: holding the whole
   * composer for it made every Ultra screen feel minutes slower than it was.
   * The section shows the film coming, inside the frame (`filmPending`), and
   * leaving the project still asks first — the render would be lost.
   */
  const filmTasks = useRef(new Set<AbortController>())
  const [filmPending, setFilmPending] = useState<Map<string, string>>(() => new Map())
  // Leaving the project stops them; the view's own unmount releases the hold.
  useEffect(() => {
    const tasks = filmTasks.current
    return () => {
      for (const c of tasks) c.abort()
    }
  }, [])
  function deferFilm(task: (signal: AbortSignal) => Promise<void>) {
    const ac = new AbortController()
    filmTasks.current.add(ac)
    claimNavigation()
    void task(ac.signal)
      .catch(() => {})
      .finally(() => {
        filmTasks.current.delete(ac)
        dropNavigation()
      })
  }
  function setFilmPendingFor(screenId: string, label: string | null) {
    setFilmPending((prev) => {
      const next = new Map(prev)
      if (label) next.set(screenId, label)
      else next.delete(screenId)
      return next
    })
  }

  function motionStageDone() {
    setMuseStage(null)
    setRegeneratingIds(new Set())
    setRegenLabel(t('canvas.regenerating'))
    if (motionHeld.current) {
      motionHeld.current = false
      dropNavigation()
    }
  }

  /**
   * Change the film that is already IN a screen, from that screen.
   *
   * ── Why this exists ─────────────────────────────────────────────────────────
   *
   * A film made at the first prompt lands in the page with no panel left open
   * and no text box to edit, so "la même chose mais avec un fond bleu" had
   * nowhere to be said — and asking again from scratch now deliberately
   * composes something DIFFERENT (server/video/variety.js). The screen holds
   * the film's hash and nothing else; the server reads the document and its
   * brief back from this account's render history and revises that film.
   *
   * ── What changes in the page, and what does not ──────────────────────────
   *
   * The film's address, and nothing else. The page already has the film where
   * it belongs — sized, placed, with its words kept out of the way — so the
   * new hash replaces the old one wherever the source names it. Replacing a
   * 64-character content hash is not parsing the source (I1): no structure is
   * read, and the string cannot occur by accident. A page that no longer names
   * the old film — rewritten by hand since — keeps its code, and the new film is
   * attached to the screen and SAID to be, rather than inserted somewhere new.
   *
   * `previousCode` is set, so Revert brings the old film back.
   */
  async function reviseScreenFilm(screenId: string, request: string) {
    if (busy) return
    const screen = screensRef.current.find((s) => s.id === screenId)
    const oldHash = screen?.attachedMedia?.kind === 'film' ? screen.attachedMedia.hash : null
    if (!screen || !oldHash) return
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }

    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      motionStage(screenId, t('project.motionStageRevise'))
      const proposal = await proposeVideoTimeline(request, [], {
        settings,
        // Only what THIS sentence declares ("fond bleu"). The film keeps its own
        // look underneath — the server lays this over it, token by token.
        theme: themeFromBrief(request),
        direction: directionBriefFrom(activeDirection()),
        previousHash: oldHash,
        // The same screen still has its own 3D: a revision must not answer it
        // with a second world either.
        scenery: await pageScenesIn(screen.code),
        signal: ac.signal,
      })
      if (proposal.unchanged) {
        setNotice(t('project.motionReviseUnchanged'))
        return
      }
      if (!proposal.timeline) {
        reportMotionFailure(t('project.motionFailed', { detail: motionNotices(proposal.notices) }))
        return
      }

      motionStage(screenId, t('project.motionStageRender'))
      const renderable = toRenderInputFrom(proposal.timeline, proposal.timeline.outputFormat, proposal.timeline.aspectRatio)
      // The next revision reads this, so it is the whole story so far rather
      // than the last sentence alone — and the newest words win the bound.
      const brief = (proposal.previousBrief ? `${proposal.previousBrief}\n${request}` : request).slice(-BRIEF_MAX_LENGTH)
      const queued = await startVideoRender(renderable, {
        project: project.id,
        theme: proposal.timeline.theme ?? null,
        brief,
        signal: ac.signal,
      })
      const finished = await awaitVideoJob(queued.id, ac.signal)
      if (finished.status !== 'done' || !finished.videoHash) {
        reportMotionFailure(t('project.motionFailed', { detail: finished.error || '' }))
        return
      }

      const now = screensRef.current.find((s) => s.id === screenId)
      if (!now) return
      const oldSrc = videoStreamUrl(oldHash)
      const newSrc = videoStreamUrl(finished.videoHash)
      if (now.code.includes(oldSrc)) {
        noteChange(screenId, t('versions.note.film', { request }))
        onUpdateScreen(screenId, {
          code: now.code.split(oldSrc).join(newSrc),
          previousCode: now.code,
          attachedMedia: filmMedia(finished.videoHash),
        })
      } else {
        onUpdateScreen(screenId, { attachedMedia: filmMedia(finished.videoHash) })
        setNotice(t('project.motionReviseDetached'))
      }
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) {
        reportMotionFailure(t('project.motionFailed', { detail: err instanceof Error ? err.message : String(err) }))
      }
    } finally {
      motionStageDone()
      setBusy(false)
      if (abortRef.current === ac) abortRef.current = null
    }
  }


  /**
   * Take elements out of a screen by writing the source, with no model call
   * (lib/screenElements.ts). Same write-back as any edit: `previousCode` for
   * Revert, and nothing is written over code that moved in the meantime.
   */
  /**
   * Move an element by writing the source, with no model call either
   * (lib/screenElements.ts, planMove / planGridPlacement). The frame decided
   * where; this resolves both ends on the stored code and writes with the
   * removal's conventions. A selection of that one element follows it, by the
   * selector the frame predicted and with NO chain until the new document
   * reports one (`onMarksInfo`): the old chain names the place it left.
   */
  async function moveElement(screenId: string, move: MoveRequest) {
    if (busy) return
    const code = screensRef.current.find((s) => s.id === screenId)?.code
    if (!code?.trim()) return
    const plan = move.grid
      ? await planGridPlacement(code, move.from, move.grid)
      : await planMove(code, move.from, move.to, move.before ? 'before' : 'after')
    if (plan.kind === 'refused') {
      if (plan.reason !== 'same') setNotice(t(MOVE_REFUSALS[plan.reason]))
      return
    }
    const out = await applyCuts(code, plan.cuts)
    const live = screensRef.current.find((s) => s.id === screenId)
    if (!out || !live || live.code !== code) {
      setNotice(t('project.moveFailed'))
      return
    }
    noteChange(screenId, t('project.moveNote'))
    onUpdateScreen(screenId, { code: out, componentName: detectComponentName(out), previousCode: code })
    setPickedElements((prev) => {
      if (!prev || prev.screenId !== screenId) return prev
      const only = prev.items.length === 1 && prev.items[0].selector === move.selector && move.after
      return only ? { screenId, items: [{ ...prev.items[0], selector: move.after, source: undefined }] } : null
    })
  }

  async function commitCuts(screenId: string, code: string, cuts: Cut[]) {
    const out = await applyCuts(code, cuts)
    const live = screensRef.current.find((s) => s.id === screenId)
    if (!out || !live || live.code !== code) {
      setNotice(t('project.removeFailed'))
      return false
    }
    noteChange(screenId, t('project.removeNote'))
    onUpdateScreen(screenId, { code: out, componentName: detectComponentName(out), previousCode: code })
    setPickedElements(null)
    setPendingModify(null)
    setPendingRemoval(null)
    return true
  }

  /**
   * Lock or unlock picked elements: one attribute written at parser offsets,
   * no model. A plain write with Revert, like a removal.
   */
  async function toggleLocks(screenId: string, items: PickInfo[], on: boolean) {
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen) return
    const code = screen.code
    const next = await setLocks(code, items.map((i) => i.source), on)
    if (next === null) {
      setError(t('lock.failed'))
      return
    }
    const now = screensRef.current.find((s) => s.id === screenId)
    if (!now || now.code !== code) return
    if (next !== code) {
      noteChange(screenId, t(on ? 'versions.note.lock' : 'versions.note.unlock'))
      onUpdateScreen(screenId, { code: next, componentName: detectComponentName(next), previousCode: code })
    }
    setNotice(t(on ? 'lock.done' : 'lock.undone', { n: items.length }))
    setPendingModify(null)
    setPickedElements(null)
  }

  /**
   * The screens holding copies of these blocks that the library has moved
   * past: this project's, and with `everywhere` every other project's. `fresh`
   * is a write this render has not seen yet — the copy just saved into the
   * block, which must not be offered its own update.
   */
  async function planBlockOffer(
    list: Block[],
    everywhere: boolean,
    fresh?: { screenId: string; code: string },
  ): Promise<Omit<BlockOffer, 'reason' | 'name'> | null> {
    const revs = new Map(list.map((b) => [b.id, b.rev]))
    const others = everywhere ? (allProjectsRef.current ?? []).filter((p) => p.id !== project.id) : []
    const sources = [
      { projectId: project.id, screens: screensRef.current },
      ...others.map((p) => ({ projectId: p.id, screens: p.screens })),
    ]
    const targets: BlockOffer['targets'] = []
    let edited = 0
    let elsewhere = 0
    for (const src of sources) {
      for (const s of src.screens) {
        const code = fresh && src.projectId === project.id && s.id === fresh.screenId ? fresh.code : s.code
        if (!code.includes(BLOCK_ATTR)) continue
        const late = ((await blockInstances(code)) ?? []).filter((i) => revs.has(i.blockId) && revs.get(i.blockId) !== i.rev)
        if (!late.length) continue
        targets.push({ projectId: src.projectId, screenId: s.id })
        edited += late.filter((i) => i.edited).length
        if (src.projectId !== project.id) elsewhere++
      }
    }
    return targets.length ? { blocks: list, targets, elsewhere, edited } : null
  }

  function screenIn(projectId: string, screenId: string): Screen | undefined {
    if (projectId === project.id) return screensRef.current.find((s) => s.id === screenId)
    return allProjectsRef.current?.find((p) => p.id === projectId)?.screens.find((s) => s.id === screenId)
  }

  /**
   * Bring the offered copies up to date — no model, one screen at a time, with
   * the conventions of every other write here: the code re-read just before
   * writing, `previousCode` so Revert undoes it, a note for this project's
   * history. A screen a pass is working on is skipped rather than raced.
   */
  async function applyBlockOffer() {
    const offer = blockOffer
    if (!offer || applyingBlocks) return
    setApplyingBlocks(true)
    let done = 0
    let skipped = 0
    try {
      for (const target of offer.targets) {
        const here = target.projectId === project.id
        const id = target.screenId
        const screen = screenIn(target.projectId, id)
        if (!screen || (here && (generatingIds.has(id) || regeneratingIds.has(id) || fixingIds.has(id))) || (!here && !onUpdateScreenIn)) {
          skipped++
          continue
        }
        const codeAtStart = screen.code
        let code: string | null = codeAtStart
        let updated = 0
        for (const b of offer.blocks) {
          if (code === null) break
          const r: Awaited<ReturnType<typeof refreshInstances>> = await refreshInstances(code, b)
          code = r ? r.code : null
          updated += r?.updated ?? 0
        }
        const now = screenIn(target.projectId, id)
        if (!code || !updated || !now || now.code !== codeAtStart) {
          skipped++
          continue
        }
        const patch = { code, previousCode: codeAtStart, componentName: detectComponentName(code), caps: capabilitiesFor(screen.caps ?? [], code) }
        if (here) {
          noteChange(id, t('blocks.note.refresh', { name: offer.blocks.map((b) => b.name).join(', ') }))
          onUpdateScreen(id, patch)
        } else onUpdateScreenIn?.(target.projectId, id, patch)
        done++
      }
    } finally {
      setApplyingBlocks(false)
      setBlockOffer(null)
    }
    setNotice(skipped ? t('blocks.appliedSome', { n: done, skipped }) : t('blocks.applied', { n: done }))
  }

  async function startSaveBlock(screenId: string, info: PickInfo) {
    const code = screensRef.current.find((s) => s.id === screenId)?.code
    if (!code?.trim()) return
    const ex = await extractBlock(code, info.source)
    if (ex.kind === 'refused') {
      setNotice(t(`blocks.refused.${ex.reason}`, { names: (ex.names ?? []).join(', ') }))
      return
    }
    setPendingModify(null)
    setBlockSaveError(null)
    setBlockSave({ screenId, code, ex, name: ex.label && !ex.label.startsWith('<') ? ex.label : t(`blocks.kind.${ex.guess}`), kind: ex.guess })
  }

  /** The block goes to the library, and the element it was read from becomes its first copy. */
  async function confirmSaveBlock(name: string, kind: BlockKind) {
    const pending = blockSave
    if (!pending || blockSaving) return
    setBlockSaving(true)
    setBlockSaveError(null)
    try {
      const screen = screensRef.current.find((s) => s.id === pending.screenId)
      const b = await createBlock({
        name,
        kind,
        jsx: pending.ex.content.jsx,
        decls: pending.ex.content.decls,
        rev: pending.ex.rev,
        from: { project: project.name, screen: screen?.name },
      })
      setBlocks((prev) => [b, ...(prev ?? [])])
      if (screen && screen.code === pending.code) {
        const marked = await markInstance(pending.code, pending.ex, b.id, b.rev)
        const again = screensRef.current.find((s) => s.id === pending.screenId)
        if (marked && again?.code === pending.code) {
          noteChange(pending.screenId, t('blocks.note.mark', { name: b.name }))
          onUpdateScreen(pending.screenId, { code: marked, previousCode: pending.code })
        }
      }
      setBlockSave(null)
      setNotice(t('blocks.saved', { name: b.name }))
    } catch (err) {
      setBlockSaveError(t('blocks.failed', { error: err instanceof Error ? err.message : String(err) }))
    } finally {
      setBlockSaving(false)
    }
  }

  /** A copy changed here becomes the block's new version; the other copies are offered it. */
  async function saveIntoBlock(screenId: string, info: PickInfo) {
    const code = screensRef.current.find((s) => s.id === screenId)?.code
    if (!code?.trim()) return
    const ex = await extractBlock(code, info.source, { instance: true })
    if (ex.kind === 'refused') {
      setNotice(t(`blocks.refused.${ex.reason}`, { names: (ex.names ?? []).join(', ') }))
      return
    }
    const block = blocks?.find((b) => b.id === ex.instance?.blockId)
    setPendingModify(null)
    if (!block) {
      setNotice(t('blocks.missing'))
      return
    }
    if (ex.rev === block.rev) {
      setNotice(t('blocks.unchanged'))
      return
    }
    try {
      const next = await updateBlock(block.id, { jsx: ex.content.jsx, decls: ex.content.decls, rev: ex.rev })
      setBlocks((prev) => (prev ?? []).map((b) => (b.id === next.id ? next : b)))
      const marked = await markInstance(code, ex, next.id, next.rev)
      const live = screensRef.current.find((s) => s.id === screenId)
      let fresh: { screenId: string; code: string } | undefined
      if (marked && live?.code === code) {
        noteChange(screenId, t('blocks.note.refresh', { name: next.name }))
        onUpdateScreen(screenId, { code: marked, previousCode: code })
        fresh = { screenId, code: marked }
      }
      const offer = await planBlockOffer([next], true, fresh)
      if (offer) setBlockOffer({ ...offer, reason: 'updated', name: next.name })
      else setNotice(t('blocks.updated', { name: next.name }))
    } catch (err) {
      setError(t('blocks.failed', { error: err instanceof Error ? err.message : String(err) }))
    }
  }

  /** The library's version, on this screen's copies of that block. */
  async function refreshHere(screenId: string, instance: BlockInstance) {
    const block = blocks?.find((b) => b.id === instance.blockId)
    setPendingModify(null)
    if (!block) {
      setNotice(t('blocks.missing'))
      return
    }
    if (instance.locked) {
      setNotice(t('blocks.refreshLocked'))
      return
    }
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen) return
    const code = screen.code
    const r = await refreshInstances(code, block)
    const live = screensRef.current.find((s) => s.id === screenId)
    if (!r?.updated || !live || live.code !== code) {
      setNotice(t('blocks.insertFailed'))
      return
    }
    noteChange(screenId, t('blocks.note.refresh', { name: block.name }))
    onUpdateScreen(screenId, { code: r.code, previousCode: code, componentName: detectComponentName(r.code), caps: capabilitiesFor(screen.caps ?? [], r.code) })
    setNotice(t('blocks.refreshed'))
  }

  async function insertChosenBlock(block: Block) {
    const target = blockInsert
    if (!target || busy) return
    const screen = screensRef.current.find((s) => s.id === target.screenId)
    if (!screen?.code.trim()) return
    const code = screen.code
    const res = await insertBlock(code, block, target.chain)
    const live = screensRef.current.find((s) => s.id === target.screenId)
    if ('refused' in res || !live || live.code !== code) {
      setNotice(t('blocks.insertFailed'))
      return
    }
    noteChange(target.screenId, t('blocks.note.insert', { name: block.name }))
    onUpdateScreen(target.screenId, {
      code: res.code,
      previousCode: code,
      componentName: detectComponentName(res.code),
      caps: capabilitiesFor(screen.caps ?? [], res.code),
    })
    setBlockInsert(null)
    setNotice(t('blocks.inserted', { name: block.name }))
  }

  async function renameLibraryBlock(block: Block, name: string) {
    try {
      const next = await updateBlock(block.id, { name })
      setBlocks((prev) => (prev ?? []).map((b) => (b.id === next.id ? next : b)))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  async function removeLibraryBlock(block: Block) {
    try {
      await deleteBlock(block.id)
      setBlocks((prev) => (prev ?? []).filter((b) => b.id !== block.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  /** How many copies of each block this project holds, for the library's list. */
  const blockUses = useMemo(() => {
    const out: Record<string, number> = {}
    if (!blockInsert) return out
    for (const s of screens) {
      for (const m of s.code.matchAll(/data-mocky-block="(b[a-f0-9]{24}):/g)) out[m[1]] = (out[m[1]] ?? 0) + 1
    }
    return out
  }, [blockInsert, screens])

  async function removeElements(screenId: string, items: PickInfo[]) {
    if (busy) return
    const code = screensRef.current.find((s) => s.id === screenId)?.code
    if (!code?.trim() || items.length === 0) return
    const plans = await planRemovals(code, items.map((i) => i.source))
    if (plans.length === 1) {
      const plan = plans[0]
      if (plan.kind === 'refused') {
        setNotice(t(plan.reason === 'root' ? 'project.removeRoot' : 'project.removeUnknown'))
        return
      }
      if (plan.kind === 'repeated') {
        setPendingModify(null)
        setPendingRemoval({ screenId, code, count: plan.count, cuts: plan.cuts, item: plan.item })
        return
      }
    }
    const repeated = plans.filter((p) => p.kind === 'repeated').length
    if (repeated > 0 && !confirm(t('project.removeRepeatedConfirm', { n: repeated }))) return
    const cuts = plans.flatMap((p) => (p.kind === 'refused' ? [] : p.cuts))
    const refused = plans.filter((p) => p.kind === 'refused').length
    if (cuts.length === 0) {
      setNotice(t('project.removeUnknown'))
      return
    }
    const done = await commitCuts(screenId, code, cuts)
    if (done && refused > 0) setNotice(t('project.removeSome', { n: refused }))
  }

  /**
   * Apply a no-code, targeted change to a single clicked element (Lot C).
   * Runs an edit pass anchored on the picked element's text/selector, keeping
   * everything else intact, streaming live, and saving previousCode for revert.
   */
  async function applyModify(screenId: string, info: PickInfo, change: string) {
    if (busy || !change.trim()) return
    // Only the words typed in the card become a rule offer, not a swatch.
    const typed = change.trim() === modifyText.trim()
    const screen = screens.find((s) => s.id === screenId)
    if (!screen || !screen.code.trim()) return
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }
    const group = pendingModify?.group
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    // Keep the current render visible; generate fully, then swap once (no
    // streaming, so half-written code never flashes a broken/error preview).
    setRegenLabel(t('project.updating'))
    setRegeneratingIds(new Set([screenId]))
    setPendingModify(null)
    setModifyText('')
    retryRefs.current[screenId] = { count: 0, lastError: '' }
    try {
      const designMd = activeDirection()
      const designPreamble = designMd ? buildDesignPreamble(designMd) : undefined
      const extraSystem = joinSystem([designPreamble, hintForScreen(screen), characterSection(change) || undefined])
      // Identity off a document; on one, only what paper can hold is offered.
      const pipeEl = documentPipeline(screen.page)
      let capIds = pipeEl.caps(
        screen.caps && screen.caps.length > 0 ? screen.caps : selectCapabilities(screen.prompt, designMd),
      )
      // "Turn this block into a diagram" on a document: the kit, as in screenCapabilities.
      if (pipeEl.document && requestAsksForVisual(change) && !capIds.includes(VISUALS_CAP)) capIds = [...capIds, VISUALS_CAP]
      // "Turn this block into a technical figure": the kit, as in screenCapabilities.
      if (requestAsksForFigure(change) && !capIds.includes(FIGURE_CAP)) capIds = [...capIds, FIGURE_CAP]
      // "Make this diagram playable" on the element itself (lib/visuals/play.ts):
      // the section that says how, as editScreen gives it — on a screen that has
      // a diagram the play word is enough, elsewhere the change names one too.
      // Never on a document, which is a still (lib/visuals/usage.ts): the change
      // is then answered with what to draw instead, and the person is told.
      const hasVisual = /<Visual[\s/>]/.test(screen.code) && capIds.includes(VISUALS_CAP)
      const playAsked = !pipeEl.document && requestAsksForPlay(change, hasVisual)
      if (playAsked && !capIds.includes(VISUALS_CAP)) capIds = [...capIds, VISUALS_CAP]
      const stillAsked = pipeEl.document ? webOnlyAsked(change, hasVisual) : []
      const elementSystem = playAsked ? joinSystem([extraSystem, VISUAL_PLAY_SECTION]) : stillAsked.length ? joinSystem([extraSystem, stillDocumentSection(stillAsked)]) : extraSystem
      const caps = resolveCapabilities(capIds)
      const oldCode = screen.code
      const instruction = group && group.length > 1
        ? buildElementsEditInstruction(group, change)
        : buildElementEditInstruction(
            { label: info.label, selector: info.selector, tag: info.tag, className: info.className },
            change,
          )
      const res = await editComponent(
        settings, instruction, screen.code, elementSystem, undefined, ac.signal,
        undefined,
        caps,
      )
      // A machine this edit wrote is held to the reading a new screen's is: one
      // that does not hold together goes whole, and the notice names why.
      let playIssue: string | null = null
      if (playAsked && !res.truncated) {
        try {
          const played = await checkVisualPlay(res.code)
          if (played.removed.length) {
            res.code = played.code
            playIssue = played.removed[0]
          }
        } catch {
          // Q1: the component reads the machine tolerantly when it draws it.
        }
      }
      noteChange(screenId, info.label ? t('versions.note.modify', { element: info.label.slice(0, 60), change }) : change)
      onUpdateScreen(screenId, { code: res.code, componentName: res.componentName, previousCode: oldCode, caps: capabilitiesFor(capIds, res.code) })
      followDesign(screenId, oldCode, res.code)
      if (res.locksRestored?.length) setNotice(t('lock.restored', { names: res.locksRestored.join(', '), name: screen.name }))
      else if (playIssue) setNotice(t('visuals.playDropped', { reason: t(`visuals.playIssue.${playIssue}`) }))
      else if (stillAsked.length) setNotice(stillDocumentNotice(t, stillAsked))
      if (typed) offerRule(change)
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      abortRef.current = null
      setBusy(false)
      setRegeneratingIds(new Set())
    }
  }

  /**
   * Correct named SEO / accessibility findings on one screen.
   *
   * Reuses `runPolishLoop` — its four stop conditions are the hard part and are
   * worth having once — but not the quality pass's check or its prompt. The
   * check is the browser-side audit, and the prompt is `AUDIT_FIX_PROMPT`,
   * which says the screen must look identical afterwards. POLISH_PROMPT says
   * roughly the opposite, on purpose, and using it here would return a
   * redesigned screen with good markup: two changes where one was asked for.
   *
   * Deliberately does NOT write `Screen.quality`. That field records the /20
   * design audit, and putting an accessibility score in it would make two
   * different measurements share one number.
   *
   * @returns how many findings were resolved, or null when nothing could run.
   */
  async function fixAuditFindings(screenId: string, findings: QualityFinding[]): Promise<number | null> {
    /*
     * The same guard as regenerate, polishScreen, addAnimations and applyModify,
     * and the only one of the five that was missing it.
     *
     * `busy`, `abortRef.current`, `regenLabel` and `regeneratingIds` are one set
     * of state shared by every model-backed mutation, so a second one starting
     * mid-flight does not run beside the first — it overwrites it. Started
     * during a regeneration, this took over `abortRef`, so Stop cancelled the
     * audit fix and left the regeneration running with nothing pointing at it;
     * moved the progress overlay onto its own screen; and then cleared all four
     * in its `finally` while the regeneration was still going, which is how a
     * screen finishes generating with no sign it ever started.
     *
     * Returning null rather than throwing: AuditPanel already treats null as
     * "the pass could not run", and the panel's buttons are disabled on `busy`
     * anyway, so this is the backstop for a click that slipped through.
     */
    if (busy) return null
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen) return null
    // Read at call time, like every other model-backed path here, so an admin
    // changing the instance provider applies without a reload.
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return null
    }
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    // Cleared like every other flow clears it. Left up, a second failure with
    // the same provider message is not a NEW error, and the end-of-work chime
    // would call that failed run a success.
    setError(null)
    setRegenLabel(t('audit.fixing'))
    setRegeneratingIds(new Set([screenId]))
    // Every path that hands a screen wholesale to the model resets this first,
    // and this one did not. `retryRefs` is the auto-repair budget — two attempts
    // per screen, spent on render errors — and it is keyed by screen id, not by
    // version of the code. A screen that had already burned MAX_FIX_ATTEMPTS on
    // its previous source would get no repair at all if the markup correction
    // came back broken, which is the moment it is most likely to.
    retryRefs.current[screenId] = { count: 0, lastError: '' }
    try {
      const codeAtStart = screen.code
      // The report the user is looking at, so the first pass corrects what
      // they actually pressed the button about rather than re-deriving a
      // possibly different list a second later — and the same list as the
      // yardstick (lib/pipeline/screenPasses.ts, shared with the MCP runner).
      const outcome = await fixScreenAudit({ settings, screen, designMd: activeDirection(), findings, signal: ac.signal })

      // Someone else may have rewritten this screen while the loop ran — the
      // same race polishScreen guards against, and the same answer: drop ours.
      const now = screensRef.current.find((s) => s.id === screenId)
      if (!now || now.code !== codeAtStart) return null

      if (outcome.code !== codeAtStart) {
        noteChange(screenId, t('versions.note.auditFix', { count: findings.length }))
        onUpdateScreen(screenId, {
          code: outcome.code,
          componentName: detectComponentName(outcome.code),
          previousCode: codeAtStart,
        })
      }
      return outcome.fixed.length
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return null
      setError(e instanceof Error ? e.message : String(e))
      return null
    } finally {
      setBusy(false)
      setRegenLabel('')
      setRegeneratingIds(new Set())
      abortRef.current = null
    }
  }

  /**
   * Write back a screen whose media URLs were swapped in the source.
   *
   * No AbortController and no `codeAtStart` re-check, unlike every model-backed
   * mutation here: the substitution is synchronous and was computed from the
   * source this very render handed the dialog, so there is no window in which
   * the screen could have moved underneath it. What it does share is
   * `previousCode`, which is what makes "Revert" undo a swap the same way it
   * undoes an edit.
   *
   * `componentName` is re-detected out of habit rather than need — a media URL
   * cannot rename a component — but every other write-back here does it, and a
   * path that skips it is a path someone has to reason about later.
   *
   * `sequence` arrives only when the swap re-pointed the very clip
   * `videoHash`/`videoFrames` records. Those two are written at generation time
   * to say which sequence Muse paid for; left behind after a hero swap they
   * describe a clip the screen no longer shows. They move as a pair or not at
   * all, here as everywhere — half a sequence draws its last frame for the rest
   * of the scroll.
   */
  function swapScreenImages(
    screenId: string,
    nextCode: string,
    sequence?: { hash: string; frames: number },
    swap?: { from: string; to: string },
  ) {
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen || screen.code === nextCode) return
    /*
     * A Motion Ultra screen records which pictures its series is made of, and
     * the checks read that record: a swapped picture must move in it, or the
     * next edit reports the OLD one as lost. `imageHash` is left alone: it
     * says what the screen was BUILT from, which a later swap does not change.
     */
    noteChange(screenId, t('versions.note.images'))
    const follows = (hash: string) => (swap && hash === swap.from ? swap.to : hash)
    onUpdateScreen(screenId, {
      code: nextCode,
      componentName: detectComponentName(nextCode),
      previousCode: screen.code,
      ...(sequence ? { videoHash: sequence.hash, videoFrames: sequence.frames } : {}),
      ...(swap && screen.ultra ? { ultra: { ...screen.ultra, images: screen.ultra.images.map(follows) } } : {}),
    })
  }

  /**
   * A frame changed in the frames dialog: the source rewritten at parser-vouched
   * offsets, never by a model. Like `swapScreenImages` it keeps `previousCode`
   * for Revert — and unlike it, it re-reads the capabilities, because putting a
   * picture in a frame is the first `<ShapeFrame>` a screen may ever name, and a
   * screen that names a component its prelude does not define crashes.
   */
  /**
   * "Traduire…": a translated COPY beside the screen (lib/translate.ts). The
   * original is never written, so there is no `codeAtStart` to re-check — the
   * copy is made from the code as it was when the click happened, and says so
   * by being a new screen. The usual AbortController, so Stop stops it. A
   * document's copy reports its own overflowing pages, like any document, and
   * "Ajuster à la page" is one right-click away: nothing automatic here.
   */
  async function translateScreen(screenId: string, lang: TranslateLang) {
    if (busy) return
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen || !screen.code.trim()) return
    const settings = loadSettings()
    if (!settings.model.trim()) {
      setError(t('project.noModel'))
      return
    }
    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)
    setError(null)
    setNotice(t('translate.working', { name: screen.name, lang: LANG_NAMES[lang] }))
    try {
      const res = await translateCode(settings, screen.code, lang, ac.signal)
      if (!res.total) {
        setNotice(t('translate.nothing', { name: screen.name }))
        return
      }
      // Everything the screen IS travels; what was said ABOUT it stays: its
      // links and route drive the original's demo, its notes and quality report
      // were written about other words, and a campaign piece's facts are in the
      // original language — a copy that claimed them would read as out of date.
      const {
        id: _id,
        x: _x,
        y: _y,
        links: _links,
        userNotes: _notes,
        route: _route,
        quality: _quality,
        campaign: _campaign,
        previousCode: _prev,
        ...rest
      } = screen
      addScreenAndShow(
        {
          ...rest,
          id: newId(),
          name: t('translate.copyName', { name: screen.name, code: lang.toUpperCase() }),
          code: res.code,
          createdAt: Date.now(),
          links: [],
        },
        { beside: screen.id },
      )
      setNotice(
        res.kept
          ? t('translate.donePartial', { name: screen.name, lang: LANG_NAMES[lang], n: res.written, total: res.total, kept: res.kept })
          : t('translate.done', { name: screen.name, lang: LANG_NAMES[lang], n: res.written }),
      )
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setNotice(null)
        return
      }
      const msg = err instanceof Error && /^unparsable/.test(err.message) ? t('translate.unparsable') : err instanceof Error ? err.message : String(err)
      setNotice(null)
      setError(t('translate.failed', { name: screen.name, error: msg }))
    } finally {
      abortRef.current = null
      setBusy(false)
    }
  }

  /**
   * After a correction the person typed, offer to keep it as a rule — once,
   * dismissible, and never after a swatch or a removal (those are not words a
   * rule is made of). Into the project by default: the narrower home.
   */
  function offerRule(instruction: string) {
    const text = suggestRule(instruction)
    if (!text || !ruleOfferOn()) return
    setRuleOffer({ text, target: 'project' })
  }

  function keepRule() {
    if (!ruleOffer?.text.trim()) return
    const brand = projectBrand()
    if (ruleOffer.target === 'brand' && brand) {
      if (!saveBrand({ ...brand, rules: appendRule(brand.rules, ruleOffer.text) })) {
        setError(t('brand.saveFailed'))
        return
      }
      setNotice(t('rules.keptBrand', { name: brand.name || brand.id }))
    } else {
      onSetRules?.(appendRule(project.rules, ruleOffer.text))
      setNotice(t('rules.keptProject'))
    }
    setRuleOffer(null)
  }

  /**
   * "Remplir…" (lib/fillFields.ts). Choosing the fields writes only
   * `Screen.fill`; filling writes the code at parser-vouched offsets, no model.
   * Into the screen itself it follows the conventions of every write (the code
   * re-checked against the snapshot, `previousCode` for Revert, a version
   * note); into a COPY it is the translation's path: the original is never
   * written, and the copy carries the filled fields so it fills from its own
   * words next time.
   */
  function saveFillFields(screenId: string, fields: FillField[] | undefined) {
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen) return
    onUpdateScreen(screenId, { fill: fields })
    setNotice(fields ? t('fill.fieldsSaved', { n: fields.length, name: screen.name }) : t('fill.fieldsCleared', { name: screen.name }))
  }

  async function fillScreen(screenId: string, values: Record<string, string>, into: 'copy' | 'here') {
    if (busy) return
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen?.fill?.length) return
    const codeAtStart = screen.code
    setError(null)
    try {
      const res = await applyFill(codeAtStart, screen.fill, values, window.location.origin)
      const reasons: Record<FillRefusal, string> = {
        missing: t('fill.reason.missing'),
        empty: t('fill.reason.empty'),
        unsafe: t('fill.reason.unsafe'),
        notImage: t('fill.reason.notImage'),
      }
      const labelOf = (id: string) => screen.fill?.find((f) => f.id === id)?.label ?? id
      const refused = res.refused.length
        ? ` ${t('fill.refused', { names: res.refused.map((r) => `${labelOf(r.id)} (${reasons[r.reason]})`).join(', ') })}`
        : ''
      if (!res.written.length) {
        setNotice(`${t('fill.nothing')}${refused}`)
        return
      }
      if (into === 'here') {
        const now = screensRef.current.find((s) => s.id === screenId)
        if (!now || now.code !== codeAtStart) return
        noteChange(screenId, t('versions.note.fill'))
        onUpdateScreen(screenId, {
          code: res.code,
          componentName: detectComponentName(res.code),
          previousCode: now.code,
          fill: res.fields,
        })
        setNotice(`${t('fill.done', { name: screen.name, n: res.written.length })}${refused}`)
        return
      }
      const first = res.fields.find((f) => f.kind === 'text' && res.written.includes(f.id))
      addScreenAndShow(filledCopy(screen, res, first ? first.value : t('fill.picture')), { beside: screen.id })
      setNotice(`${t('fill.doneCopy', { name: screen.name, n: res.written.length })}${refused}`)
    } catch (err) {
      const msg = err instanceof Error && /^unparsable/.test(err.message) ? t('fill.unparsable') : err instanceof Error ? err.message : String(err)
      setError(t('fill.failed', { name: screen.name, error: msg }))
    }
  }

  /**
   * A filled copy of a screen. What the screen IS travels; what was said ABOUT
   * it stays, as for a translated copy — and a campaign or publication place is
   * the original's, not the copy's. The copy carries its own filled fields, so
   * it fills from its own words next time.
   */
  function filledCopy(screen: Screen, res: { code: string; fields: FillField[] }, label: string): Omit<Screen, 'x' | 'y'> {
    const {
      id: _id,
      x: _x,
      y: _y,
      links: _links,
      userNotes: _notes,
      route: _route,
      quality: _quality,
      campaign: _campaign,
      publication: _publication,
      previousCode: _prev,
      ...rest
    } = screen
    const value = label.length > 32 ? `${label.slice(0, 31)}…` : label
    return {
      ...rest,
      id: newId(),
      name: t('fill.copyName', { name: screen.name, value }),
      code: res.code,
      createdAt: Date.now(),
      links: [],
      fill: res.fields,
    }
  }

  /**
   * A series (lib/fillSeries.ts): one filled copy per row of a table, each
   * from the ORIGINAL's code — never from the previous copy, or a row that left
   * a cell empty would inherit the row before it instead of the screen's value.
   * Each copy lands right of the one before, so the series reads as a row. A
   * row that writes nothing makes nothing; refusals are reported by row.
   */
  async function fillSeries(screenId: string, rows: { label: string; values: Record<string, string> }[]) {
    if (busy) return
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen?.fill?.length || !rows.length) return
    const fields = screen.fill
    setError(null)
    const reasons: Record<FillRefusal, string> = {
      missing: t('fill.reason.missing'),
      empty: t('fill.reason.empty'),
      unsafe: t('fill.reason.unsafe'),
      notImage: t('fill.reason.notImage'),
    }
    const labelOf = (id: string) => fields.find((f) => f.id === id)?.label ?? id
    const copies: Omit<Screen, 'x' | 'y'>[] = []
    const problems: string[] = []
    try {
      for (const row of rows) {
        const res = await applyFill(screen.code, fields, row.values, window.location.origin)
        if (res.refused.length) problems.push(`${row.label} : ${res.refused.map((r) => `${labelOf(r.id)} (${reasons[r.reason]})`).join(', ')}`)
        if (res.written.length) copies.push(filledCopy(screen, res, row.label))
      }
    } catch (err) {
      const msg = err instanceof Error && /^unparsable/.test(err.message) ? t('fill.unparsable') : err instanceof Error ? err.message : String(err)
      setError(t('fill.failed', { name: screen.name, error: msg }))
      return
    }
    let anchor = screen.id
    for (const copy of copies) {
      onAddScreen(copy, { beside: anchor })
      anchor = copy.id
    }
    if (copies.length) setFocus({ screenId: copies[0].id, nonce: Date.now() })
    const refused = problems.length ? ` ${t('fill.refused', { names: problems.slice(0, 5).join(' ; ') + (problems.length > 5 ? '…' : '') })}` : ''
    setNotice(copies.length ? `${t('fill.series.done', { n: copies.length, name: screen.name })}${refused}` : `${t('fill.nothing')}${refused}`)
  }

  function writeScreenFrames(screenId: string, nextCode: string, note: TranslationKey = 'versions.note.frames') {
    const screen = screensRef.current.find((s) => s.id === screenId)
    if (!screen || screen.code === nextCode) return
    noteChange(screenId, t(note))
    onUpdateScreen(screenId, {
      code: nextCode,
      componentName: detectComponentName(nextCode),
      previousCode: screen.code,
      caps: capabilitiesFor(screen.caps ?? [], nextCode),
    })
  }

  /**
   * Attach a film or a sequence to a screen, or detach it with null.
   *
   * The other relation between a screen and a media, and it is deliberately not
   * `swapScreenImages` with a flag: nothing here reads or writes `code`, so
   * there is no `previousCode` to keep and no component name to re-detect. Those
   * belong to a source rewrite, and carrying them on a metadata write would
   * make "Revert" offer to undo an attachment by restoring an old source.
   *
   * Every caller goes through here — the export panel's picker and the media
   * dialog's second section — so a field that has to survive `normalizeScreen`
   * has one writer to check.
   */
  function attachScreenMedia(screenId: string, media: AttachedMedia | null) {
    onUpdateScreen(screenId, { attachedMedia: media ?? undefined })
  }

  /**
   * Change only the visible text of the picked element (Lot C.2). Tries a
   * deterministic in-place swap first (instant, free, no model) and falls back
   * to a targeted LLM edit when the text isn't a unique verbatim match.
   *
   * No `busy` guard of its own: the direct swap is synchronous and costs
   * nothing, and the fallback is `applyModify`, which already refuses while
   * another mutation is running. Adding a second check here would be a second
   * place to keep in step with a rule that has one owner.
   */
  async function applyTextChange(screenId: string, info: PickInfo, newText: string) {
    const screen = screens.find((s) => s.id === screenId)
    if (!screen) return
    if (!newText.trim() || newText === info.label) {
      setPendingModify(null)
      return
    }
    const direct = tryDirectTextReplace(screen.code, info.label, newText)
    if (direct) {
      noteChange(screenId, t('versions.note.text', { text: newText.slice(0, 120) }))
      onUpdateScreen(screenId, { code: direct, componentName: detectComponentName(direct), previousCode: screen.code })
      setPendingModify(null)
      setModifyLabelDraft('')
      return
    }
    // Ambiguous or non-verbatim → targeted edit through the model.
    await applyModify(screenId, info, `Change the visible text of this element to exactly: "${newText}". Do not change anything else.`)
  }

  function onComposerKey(e: React.KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      // Not on half a brief: the shortcut obeys what the disabled button says.
      if (!enhancer.running) generate()
    }
  }

  /*
   * Every state a screen goes through becomes a version, automatically.
   *
   * Versions used to be taken by hand, so after a few generations the panel
   * held what the person had remembered to save and nothing else. Now each
   * screen is watched: once its code differs from the last state kept and has
   * stopped changing (AUTO_VERSION_SETTLE_MS — a generation streams, and no
   * half-written screen is worth keeping) and no pass is running on it, the
   * new state is saved as an automatic screen version. The server keeps the
   * newest MAX_AUTO_SCREEN_VERSIONS of each screen and answers "unchanged" to a
   * state it already has (server/versions.js).
   *
   * A screen already there when the project opens is NOT saved on sight —
   * opening a project must not cost a request per screen — but the first time
   * it changes, the state it had is kept first, so the original is never the
   * one state missing. A screen that appears later (a generation) is new, and
   * its first state is its first version.
   */
  const AUTO_VERSION_SETTLE_MS = 2000
  const autoVersions = useRef<{ ready: boolean; known: Map<string, { code: string; kept: boolean }> }>({
    ready: false,
    known: new Map(),
  })
  const autoTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const autoSaveScreen = versions.autoSaveScreen
  useEffect(() => {
    const state = autoVersions.current
    const first = !state.ready
    state.ready = true
    for (const s of screens) {
      if (!s.code.trim()) continue
      const known = state.known.get(s.id)
      if (!known) {
        // Already there when the project opened: remembered, not saved.
        if (first) {
          state.known.set(s.id, { code: s.code, kept: false })
          continue
        }
      } else if (known.code === s.code) {
        continue
      }
      if (generatingIds.has(s.id) || regeneratingIds.has(s.id) || fixingIds.has(s.id)) continue
      const id = s.id
      const timers = autoTimers.current
      const pending = timers.get(id)
      if (pending) clearTimeout(pending)
      timers.set(
        id,
        setTimeout(() => {
          timers.delete(id)
          const now = screensRef.current.find((x) => x.id === id)
          if (!now || !now.code.trim()) return
          const before = state.known.get(id)
          if (before && before.code === now.code) return
          // The state it had when the project opened, kept before it is lost.
          if (before && !before.kept) void autoSaveScreen(id, t('versions.autoOriginal'), before.code)
          state.known.set(id, { code: now.code, kept: true })
          const note = changeNotes.current.get(id)
          changeNotes.current.delete(id)
          // A new screen's note is the request it was made from: its name is
          // that request cut short, and the list shows the name.
          void autoSaveScreen(id, before ? t('versions.autoChanged') : t('versions.autoCreated'), undefined, note ?? (before ? undefined : now.prompt))
        }, AUTO_VERSION_SETTLE_MS),
      )
    }
  }, [screens, generatingIds, regeneratingIds, fixingIds, autoSaveScreen, t])
  // Pending saves are dropped with the project; the next visit starts afresh.
  useEffect(() => {
    const timers = autoTimers.current
    return () => timers.forEach((h) => clearTimeout(h))
  }, [])

  const editing = selectedScreens.length > 0
  /** The options Auto would be asked about right now: the rows the composer draws for it. */
  const autoOffered = offeredOptions({
    document: !!composerPage,
    hasDirection: !!directionMd?.trim(),
    ultraAllowed: false,
    creative: !!onSetCreative,
    creations: false,
    diagrams: diagramsOffered,
  })

  // A rewrite is a NEW-screen brief. Selecting a screen mid-stream turns the
  // field into an edit instruction and unmounts the only Stop, so the stream
  // used to land 200 words of redesign in an edit field nobody could cancel.
  // Stopping restores the typed text through the enhancer's own abort path.
  const stopEnhance = enhancer.stop
  useEffect(() => {
    if (editing) stopEnhance()
  }, [editing, stopEnhance])

  // Captures arriving mid-stream (a paste into the read-only field, a drop, the
  // image button) would land the rewrite beside them — the very pairing
  // `enhanceBlocked` refuses up front, since an invented brief then argues
  // with the screenshots. Both composers read siteShots from here, so one
  // effect covers them.
  useEffect(() => {
    if (siteShots.length) stopEnhance()
  }, [siteShots.length, stopEnhance])

  /** Site captures describe the screen themselves; see PromptEnhanceButton's `disabledReason`. */
  const enhanceBlocked = siteShots.length ? t('composer.enhanceCaptures') : undefined
  /** In Reproduce mode the captures are the brief and the type is dropped — the chip says so. */
  const themeIgnored = siteShots.length > 0 && siteMode === 'reproduce'

  /**
   * Whether the iPhone bezel has anything to draw around in this project.
   *
   * Derived per render rather than stored: a screen's device is not fixed at
   * creation — the format switcher rewrites it — so a cached flag would go
   * stale the moment someone turns a desktop screen into a mobile one.
   */
  const hasPhoneScreen = screens.some((s) => s.device === 'iphone')

  function toggleFrame() {
    setShowFrame((v) => {
      const next = !v
      localStorage.setItem(FRAME_PREF_KEY, next ? '1' : '0')
      return next
    })
  }

  function toggleBrief() {
    setBriefOpen((v) => {
      const next = !v
      localStorage.setItem(BRIEF_PREF_KEY, next ? '1' : '0')
      return next
    })
  }

  /** Ce que fabrique Mocky en ce moment — sert de libelle ET de nom accessible. */
  const busyLabel = phase === 'ultra' && ultraStage ? ultraStage : t(
    phase === 'auto'
      ? 'project.busyAuto'
      : phase === 'diagram'
      ? 'project.busyDiagram'
      : phase === 'site'
      ? 'project.busySite'
      : phase === 'sitePictures'
      ? 'project.busySitePictures'
      : phase === 'docPicture'
      ? 'project.busyDocPicture'
      : phase === 'muse'
      ? 'project.busyMuse'
      : phase === 'planning'
        ? 'project.busyPlanning'
        : phase === 'design'
          ? 'project.busyDesign'
          : 'composer.generating',
  )

  /**
   * The media the brief names by address (lib/briefMedia.ts), read as it is
   * typed: pictures win over Muse's and Ultra's (S1), one correction pass at
   * most may follow (S2), and what the preview cannot play is said now rather
   * than after a paid run.
   */
  const briefMediaHint = useMemo(() => {
    if (!prompt.includes('http')) return ''
    const media = extractBriefMedia(prompt)
    const pictures = briefImageCount(media)
    const blocked = media.filter((m) => m.kind === 'video' || m.kind === 'script').length
    const parts = [
      pictures ? t('project.briefMediaHint', { count: pictures }) : '',
      blocked ? t('project.briefMediaBlocked', { count: blocked }) : '',
    ].filter(Boolean)
    return parts.join(' ')
  }, [prompt, t])

  /** What the brief says in one line when it is folded. */
  const briefSummary =
    museStage ||
    (museImageError ? t(museImageKind === 'stock' ? 'project.briefStockMissed' : 'project.briefImageFailed', { reason: museImageError }) : '') ||
    museResult?.dossier?.concept ||
    (museAvail === false
      ? t('project.briefBackend')
      : pinnedImages.length
        ? t(pinnedImages.length === 1 ? 'project.briefPinned_one' : 'project.briefPinned_other', {
            count: pinnedImages.length,
          })
        : t('project.briefDefault'))

  const libraryModal = (
    <>
      {savingTemplate && <SaveTemplateDialog project={project} onClose={() => setSavingTemplate(false)} />}
      {showLibrary && (
        <Bibliotheque
          projectId={project.id}
          initialTab={libraryTab}
          pinned={pinnedImages}
          onTogglePin={togglePin}
          onPinUse={setPinUse}
          pinnedVideo={pinnedVideo}
          onPinVideo={(v) =>
            setPinnedVideo(
              v
                ? { hash: v.hash, frames: v.frames, poster: videoPosterUrl(v.hash), label: v.prompt.slice(0, 60) }
                : null,
            )
          }
          onClose={() => setShowLibrary(false)}
          onOpenImage={setLightboxHash}
          currentDirection={directionMd}
          onApplyDirection={(markdown) => onSetDesign(markdown)}
        />
      )}
      {lightboxHash && (
        <ImageLightbox
          hash={lightboxHash}
          series={lightboxSeries}
          project={project.id}
          onClose={() => {
            setLightboxHash(null)
            setLightboxSeries(undefined)
          }}
        />
      )}
      {playingFilm && <FilmLightbox hash={playingFilm} onClose={() => setPlayingFilm(null)} />}
      {imageSwapScreen && (
        <ScreenImagesDialog
          screenName={imageSwapScreen.name}
          code={imageSwapScreen.code}
          projectId={project.id}
          attached={imageSwapScreen.attachedMedia}
          videoHash={imageSwapScreen.videoHash}
          onReplace={(code, sequence, swap) => swapScreenImages(imageSwapScreen.id, code, sequence, swap)}
          onAttach={(media) => attachScreenMedia(imageSwapScreen.id, media)}
          onClose={() => setImagesForScreen(null)}
        />
      )}
      {diagramAsk && (
        <DiagramPicker ranking={diagramAsk.ranking} support={diagramAsk.support} text={diagramAsk.text} places={diagramAsk.places} onPick={(pick) => diagramAsk.answer(pick)} onCancel={() => diagramAsk.answer(null)} />
      )}
      {aiVideoAsk && (
        <Modal
          title={t('project.aiVideoTitle')}
          onClose={() => aiVideoAsk('none')}
          size="sm"
          footer={
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="ghost" onClick={() => aiVideoAsk('none')}>
                {t('project.aiVideoNo')}
              </Button>
              {autoVideoChoices.includes('motion') && (
                <Button variant="ghost" onClick={() => aiVideoAsk('motion')}>
                  {t('project.aiVideoMotion')}
                </Button>
              )}
              <Button variant="primary" onClick={() => aiVideoAsk('ai')}>
                <Icon name="film" size={16} />
                {t('project.aiVideoYes')}
              </Button>
            </div>
          }
        >
          <div className="flex gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muse/15 text-muse-ink" aria-hidden>
              <Icon name="film" size={20} />
            </span>
            <div className="space-y-2">
              <p className="text-body text-ink">{t('project.aiVideoBody')}</p>
              <p className="text-caption text-ink-faint">{t('project.aiVideoCost')}</p>
            </div>
          </div>
        </Modal>
      )}
      {directionsOpen && (
        <DirectionsDialog
          brief={prompt}
          projects={allProjects ?? [project]}
          projectId={project.id}
          hasDirection={!!project.design?.trim()}
          creative={!!project.creative}
          onChoose={(d) => {
            onSetDesign(d.markdown)
            // A primed "new direction" would replace the one just chosen with
            // Muse's on the next screen.
            setRedesign(false)
            setDirectionsOpen(false)
            setNotice(t('directions.chosen', { name: d.name }))
          }}
          onClose={() => setDirectionsOpen(false)}
        />
      )}
      {rulesOpen && (
        <RulesDialog
          rules={project.rules}
          brandName={projectBrand()?.name || projectBrand()?.id}
          brandRules={projectBrand()?.rules}
          onSave={(rules) => onSetRules?.(rules)}
          onClose={() => setRulesOpen(false)}
        />
      )}
      {ruleOffer && !busy && (
        <div
          role="dialog"
          aria-label={t('rules.offerTitle')}
          className="absolute left-1/2 top-16 z-30 w-[min(34rem,calc(100%-2rem))] -translate-x-1/2 rounded-xl border border-line bg-raised p-3 shadow-2xl"
        >
          <p className="mb-2 text-body-sm font-medium text-ink">{t('rules.offerTitle')}</p>
          <input
            className="input w-full text-body-sm"
            value={ruleOffer.text}
            aria-label={t('rules.offerRule')}
            onChange={(e) => setRuleOffer({ ...ruleOffer, text: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                keepRule()
              }
            }}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {projectBrand() ? (
              <Select
                className="text-body-sm"
                aria-label={t('rules.offerWhere')}
                value={ruleOffer.target}
                onChange={(e) => setRuleOffer({ ...ruleOffer, target: (e.target as HTMLSelectElement).value === 'brand' ? 'brand' : 'project' })}
              >
                <option value="project">{t('rules.forProject')}</option>
                <option value="brand">{t('rules.forBrand', { name: projectBrand()?.name || '' })}</option>
              </Select>
            ) : (
              <span className="text-caption text-ink-faint">{t('rules.forProject')}</span>
            )}
            <span className="flex-1" />
            <button
              type="button"
              className="btn-ghost text-caption"
              onClick={() => {
                setRuleOfferOn(false)
                setRuleOffer(null)
              }}
            >
              {t('rules.offerNever')}
            </button>
            <button type="button" className="btn-ghost text-body-sm" onClick={() => setRuleOffer(null)}>
              {t('rules.offerNo')}
            </button>
            <button type="button" className="btn-primary text-body-sm" disabled={!ruleOffer.text.trim()} onClick={keepRule}>
              {t('rules.offerKeep')}
            </button>
          </div>
        </div>
      )}
      {fillFor && screens.some((x) => x.id === fillFor) && (
        <FillDialog
          screenName={screens.find((x) => x.id === fillFor)?.name ?? ''}
          code={screens.find((x) => x.id === fillFor)?.code ?? ''}
          fields={screens.find((x) => x.id === fillFor)?.fill ?? []}
          projectId={project.id}
          onSaveFields={(fields) => saveFillFields(fillFor, fields)}
          onFill={(values, into) => void fillScreen(fillFor, values, into)}
          onSeries={(rows) => void fillSeries(fillFor, rows)}
          onClose={() => setFillFor(null)}
        />
      )}
      {blockSave && (
        <BlockSaveDialog
          initialName={blockSave.name}
          initialKind={blockSave.kind}
          saving={blockSaving}
          error={blockSaveError}
          onSave={(name, kind) => void confirmSaveBlock(name, kind)}
          onClose={() => setBlockSave(null)}
        />
      )}
      {blockInsert && screens.some((x) => x.id === blockInsert.screenId) && (
        <BlockLibraryDialog
          blocks={blocks}
          failed={blocksFailed}
          uses={blockUses}
          after={!!blockInsert.chain?.length}
          onInsert={(b) => void insertChosenBlock(b)}
          onRename={(b, name) => void renameLibraryBlock(b, name)}
          onDelete={(b) => void removeLibraryBlock(b)}
          onClose={() => setBlockInsert(null)}
        />
      )}
      {translateFor && screens.some((x) => x.id === translateFor) && (
        <TranslateDialog
          screenName={screens.find((x) => x.id === translateFor)?.name ?? ''}
          onTranslate={(lang) => void translateScreen(translateFor, lang)}
          onClose={() => setTranslateFor(null)}
        />
      )}
      {framesScreen && (
        <ScreenFramesDialog
          screenName={framesScreen.name}
          code={framesScreen.code}
          projectId={project.id}
          onChange={(code) => writeScreenFrames(framesScreen.id, code)}
          onClose={() => setFramesForScreen(null)}
        />
      )}
      {visualScreen && (
        <ScreenVisualDialog
          screenName={visualScreen.name}
          code={visualScreen.code}
          // The same write as a frame: an attribute at parser offsets, previousCode for Revert.
          page={visualScreen.page}
          caps={visualScreen.caps}
          request={visualScreen.prompt}
          size={visualScreen.page ? { width: getPageFormat(visualScreen.page).w, height: getPageFormat(visualScreen.page).h } : { width: 1280, height: 800 }}
          onChange={(code) => writeScreenFrames(visualScreen.id, code, 'versions.note.visual')}
          onDecline={(page) => void declineVisual(visualScreen.id, page)}
          onClose={() => setVisualForScreen(null)}
        />
      )}
      {reviseFilmScreenId && (
        <MotionReviseDialog
          onClose={() => setReviseFilmScreenId(null)}
          onSubmit={(request) => {
            const id = reviseFilmScreenId
            setReviseFilmScreenId(null)
            void reviseScreenFilm(id, request)
          }}
        />
      )}
      {showVideoExport && (
        <VideoExportDialog
          projectId={project.id}
          /* The same direction the next generation will read, not the global
             file: a film cut in a project with its own DESIGN.md must come out
             in that project's colours, and `directionMd` is the one resolution
             of that question the rest of this view already draws from. */
          direction={directionMd}
          /* Read-only, and only what the picker draws — see AttachTarget. The
             thumbnail cache is keyed on the code, so it travels with the name. */
          screens={screens.map((s) => ({
            id: s.id,
            name: s.name,
            code: s.code,
            prompt: s.prompt,
            attachedHash: s.attachedMedia?.kind === 'film' ? s.attachedMedia.hash : undefined,
          }))}
          defaultScreenId={selectedIds[0]}
          onAttachFilm={(screenId, hash) => attachScreenMedia(screenId, filmMedia(hash))}
          onAddFilm={(screenId, placement) => void addFilmToScreen(screenId, placement)}
          onRenderActivity={(state) => {
            setFilmRendering(state === 'active')
            if (state === 'failed') noteWorkFailure()
          }}
          jobId={videoJobId}
          onJobId={setVideoJobId}
          /*
           * Closes this panel and opens the library on the cut. Both, in that
           * order: leaving the export panel underneath would stack two modals
           * over each other, and the render it was watching is finished — the
           * job id survives in `videoJobId`, so reopening the panel still finds
           * it.
           */
          onOpenMedia={() => {
            setShowVideoExport(false)
            setLibraryTab('films')
            setShowLibrary(true)
          }}
          onClose={() => setShowVideoExport(false)}
        />
      )}
    </>
  )

  /*
   * The campaign panel, drawn over the canvas — or, on an empty project, over
   * the welcome screen, which has no toolbar to open it from (Welcome's own
   * "Campaign" button does). Its draft is saved before the first piece is made,
   * so the remount when the canvas appears loses nothing.
   */
  /* "Illustrate a text", in the same slot and on the same two surfaces as the campaign. */
  const illustratePanel = showIllustrate ? (
    <IllustratePanel
      key={project.id}
      project={project}
      screens={screens}
      busy={busy || generatingIds.size > 0 || regeneratingIds.size > 0 || fixingIds.size > 0}
      progress={illustrateProgress}
      onSave={saveIllustration}
      onMake={(blocks, page) => void illustrateBlocks(blocks, page)}
      onFocus={(id) => {
        setSelectedIds([id])
        setFocus({ screenId: id, nonce: Date.now() })
      }}
      onClose={() => setRightSlot((sl) => closeSlot(sl, 'illustrate'))}
    />
  ) : null

  const campaignPanel = showCampaign ? (
    <CampaignPanel
      key={project.id}
      project={project}
      busy={busy || generatingIds.size > 0 || regeneratingIds.size > 0 || fixingIds.size > 0}
      progress={campaignProgress}
      results={campaignResults}
      pictureChoice={docImageShown}
      pictureChoices={docImageChoicesNow}
      onPictureChoice={setDocImageChoice}
      onSave={saveCampaign}
      onReadFacts={readFactsForCampaign}
      onCreate={(c, formats) => void createCampaign(c, formats)}
      onUpdate={(c, ids) => void updateCampaign(c, ids)}
      onFocus={(id) => {
        setSelectedIds([id])
        setFocus({ screenId: id, nonce: Date.now() })
      }}
      onFit={(id) => void fitDocument(id)}
      onPublish={(id, publish) => {
        // Only the piece's record moves: no code, so no previousCode and no
        // note — a date is not a version of the design.
        const s = screensRef.current.find((x) => x.id === id)
        if (!s?.campaign) return
        const { publish: _was, ...rest } = s.campaign
        onUpdateScreen(id, { campaign: publish ? { ...rest, publish } : rest })
      }}
      onWritePack={writePackForCampaign}
      onImportPictures={importPdfPictures}
      onAlt={(id, alt) => {
        // The piece's record only, like a date: no code moves.
        const s = screensRef.current.find((x) => x.id === id)
        if (!s?.campaign) return
        const { alt: _was, ...rest } = s.campaign
        onUpdateScreen(id, { campaign: alt ? { ...rest, alt } : rest })
      }}
      screenOf={(id) => screensRef.current.find((x) => x.id === id)}
      onClose={() => setRightSlot((sl) => closeSlot(sl, 'campaign'))}
    />
  ) : null

  /** The first composer's one line about the last Auto run, or null before one. */
  const autoSummary = (() => {
    if (!autoLast) return null
    const on = autoLast.offered.filter((o) => autoLast.decision?.options[o]?.on).map((o) => t(AUTO_OPTION_LABEL[o]))
    return on.length ? t('workspace.autoTileDone', { list: on.join(', ') }) : t('workspace.autoTileNone')
  })()

  if (screens.length === 0) {
    return (
      <>
      <Welcome
        prompt={prompt}
        setPrompt={setPrompt}
        onGenerate={generate}
        onCancel={cancelGenerate}
        busy={busy}
        error={error}
        designActive={!!directionMd}
        examples={EXAMPLE_KEYS.map((k) => t(k))}
        presetId={presetId}
        onPresetChange={setPresetId}
        pageFormat={composerPage}
        onPageFormatChange={setPageFormatId}
        fold={composerFold}
        folds={composerFolds}
        onFoldChange={setFoldId}
        onOpenSettings={onOpenSettings}
        onOpenDesign={onOpenDesign}
        onApplyStyle={applyStyleMarkdown}
        onApplyTemplate={applyTemplate}
        museConfig={museConfig}
        onMuseChange={updateMuse}
        flowsOn={flowsOn}
        onToggleFlows={toggleFlows}
        onToggleDiagrams={toggleDiagrams}
        diagramsOn={diagramsOffered ? diagramsOn : diagramsIncluded}
        diagramsUnavailable={diagramsUnavailable}
        diagramsHint={diagramsHint}
        diagramsAction={diagramsAction}
        brandOn={!!project.useBrand}
        onToggleBrand={brandAvailable && onSetUseBrand ? toggleBrand : undefined}
        brandChoices={brands.length > 1 ? brands.map((b) => ({ id: b.id, name: b.name || b.id })) : undefined}
        brandId={chosenBrandId}
        onPickBrand={pickBrand}
        creativeOn={!!project.creative}
        onToggleCreative={onSetCreative ? () => onSetCreative(!project.creative) : undefined}
        onOpenCampaign={() => setRightSlot('campaign')}
        onOpenDirections={() => setDirectionsOpen(true)}
        museAvail={museAvail}
        museResult={museResult}
        museImages={museImages}
        museStage={museStage}
        museReads={museReads}
        textModels={textModels}
        onPickModel={textModels.pick}
        onOpenLibrary={(tab) => {
                      // Back to images unless a tab was asked for. `libraryTab`
                      // is sticky so that "see it in Media" can land on the cut;
                      // leaving it there would make the ordinary Media button
                      // open on Motion ever after.
                      setLibraryTab(tab ?? 'images')
                      setShowLibrary(true)
                    }}
        pinned={pinnedImages}
        onUnpin={(hash) => setPinnedImages((arr) => arr.filter((p) => p.hash !== hash))}
        onPinChange={setPinUse}
        musePlateOn={musePlateOn}
        museImageError={museImageError}
        museImageKind={museImageKind}
        museVision={museVision}
        museVideo={videoAvail}
        ultra={project.ultra}
        ultraPaused={ultraPaused}
        onSetUltra={onSetUltra}
        onToggleUltraPause={() => setUltraPaused((v) => !v)}
        creativeFilmAvailable={creativeFilmAvailable}
        ultraCounts={ultraCounts}
        imageChoice={imagePick.value}
        imageChoices={imagePick.choices}
        onImageChoice={imagePick.onChange}
        imageChoiceAvailable={imagePick.available}
        documentImage={docImagePick}
        auto={autoAvail ? { mode: composerMode, onMode: setComposerMode, summary: autoSummary } : undefined}
        busyLabel={
          phase === 'auto'
            ? t('project.busyAuto')
            : phase === 'diagram'
            ? t('project.busyDiagram')
            : phase === 'ultra'
            ? ultraStage
            : phase === 'site'
              ? t('project.busySite')
              : phase === 'sitePictures'
                ? t('project.busySitePictures')
                : phase === 'docPicture'
                  ? t('project.busyDocPicture')
                  : null
        }
        siteShots={siteShots}
        siteReading={siteReading}
        siteMode={siteMode}
        onSiteMode={setSiteMode}
        onRemoveSiteShot={removeSiteShot}
        onAddSiteFiles={(files) => void addSiteFiles(files)}
        onComposerPaste={onComposerPaste}
        themeId={themeId}
        onThemeChange={chooseTheme}
        enhancer={enhancer}
        onEnhance={startEnhance}
      />
      {campaignPanel && <div className="fixed inset-0 z-30 bg-black/10">{campaignPanel}</div>}
      {illustratePanel && <div className="fixed inset-0 z-30 bg-black/10">{illustratePanel}</div>}
      {libraryModal}
      </>
    )
  }

  /**
   * Everything on the toolbar past "Modifier". Rendered as buttons on the bar
   * at md and above, as rows in the "Plus" menu below it — from this one list,
   * so the two can never drift apart.
   */
  const allTools: FoldedTool[] = [
    {
      id: 'interact',
      icon: 'hand',
      label: t('mode.interact'),
      title: t('project.interactTitle'),
      active: interactAll,
      onClick: () => setInteractAll((v) => !v),
    },
    {
      id: 'annotate',
      icon: 'crop',
      label: t('mode.annotate'),
      title: t('project.annotateTitle'),
      active: annotateMode,
      onClick: () => {
        setAnnotateMode((v) => !v)
        // Only Link mode: annotating has no panel in the right-hand slot, so
        // closing the Design System inspector or the audit report here would be
        // taking away a reference the user opened on purpose.
        setRightSlot((s) => closeSlot(s, 'links'))
        setModifyMode(false)
        setPendingModify(null)
      },
    },
    {
      id: 'frame',
      icon: 'phone',
      label: t('mode.frame'),
      // Hidden without a phone screen (the filter at the end of this list):
      // Canvas only draws the bezel on `device === 'iphone'`, so the button
      // answered nothing, and greyed out it was still one more control on a
      // bar that had too many — asked for by the user.
      //
      // `showFrame` itself is deliberately NOT cleared by `toggleFrame`. It
      // lives in one global localStorage key shared by every project, so
      // resetting it because THIS project has no phone would silently un-frame
      // all the others. Gate the control, leave the preference.
      title: hasPhoneScreen ? t('project.frameTitle') : t('project.frameNeedsMobile'),
      active: showFrame && hasPhoneScreen,
      disabled: !hasPhoneScreen,
      onClick: toggleFrame,
    },
    {
      id: 'system',
      icon: 'image',
      label: t('mode.system'),
      title: t('project.systemTitle'),
      active: showSystem,
      onClick: () => setRightSlot((s) => toggleSlot(s, 'system')),
    },
    {
      id: 'audit',
      icon: 'shield',
      label: t('mode.audit'),
      title: t('audit.open'),
      active: showAudit,
      // Exclusive with the design system panel AND with the Links list, which
      // this used to forget: all three want `right-4 top-11`, and it only ever
      // cleared the one whose name was in the same paragraph. See lib/rightSlot.
      onClick: () => setRightSlot((s) => toggleSlot(s, 'audit')),
    },
    {
      id: 'review',
      icon: 'comment',
      // The count of what the client wrote since the owner last looked: the one
      // number on the toolbar that comes from someone else.
      label: reviewState?.unread ? `${t('review.toolbar')} (${reviewState.unread})` : t('review.toolbar'),
      title: t('review.toolbarTitle'),
      active: showReview,
      onClick: () => setRightSlot((s) => toggleSlot(s, 'review')),
    },
    {
      id: 'campaign',
      icon: 'formats',
      label: t('campaign.toolbar'),
      title: t('campaign.toolbarTitle'),
      active: showCampaign,
      onClick: () => setRightSlot((sl) => toggleSlot(sl, 'campaign')),
    },
    {
      id: 'illustrate',
      icon: 'branch',
      label: t('visuals.illustrate.toolbar'),
      title: t('visuals.illustrate.toolbarTitle'),
      active: showIllustrate,
      onClick: () => setRightSlot((sl) => toggleSlot(sl, 'illustrate')),
    },
    {
      id: 'versions',
      icon: 'history',
      label: t('versions.toolbar'),
      title: t('versions.toolbarTitle'),
      active: showVersions,
      onClick: () => setRightSlot((s) => toggleSlot(s, 'versions')),
    },
    /*
     * Last of the first group — the panels and modes — and not with Démo and
     * Export past the rule.
     *
     * That second group is what LEAVES the project: a demo of screens that
     * exist, an archive of code that exists. Motion makes something that did not
     * exist a minute ago, out of the media library, and it opens a panel exactly
     * as Design System and Audit do. Sitting beside Export it read as a fourth
     * output format, which is the one thing it is not.
     *
     * Still deliberately NOT in a screen's context menu: a cut is made from the
     * media library, it does not read a screen and cannot be derived from one.
     * Hanging it off a screen would promise a relationship the pipeline does not
     * have, and the first thing the panel does — ask which pictures to use —
     * would contradict it.
     */
    {
      id: 'video',
      icon: 'film',
      label: t('video.toolbarLabel'),
      title: t('video.toolbarTitle'),
      active: showVideoExport,
      onClick: () => setShowVideoExport((v) => !v),
    },
    {
      id: 'demo',
      icon: 'play',
      iconSize: 14,
      label: t('mode.demo'),
      title: t('project.demoTitle'),
      startsGroup: true,
      onClick: () => setDemoStartId(selectedScreens[0]?.id ?? screens[0]?.id ?? null),
    },
    {
      id: 'export',
      icon: 'download',
      label: t('mode.export'),
      title: t('project.exportTitle'),
      active: exportMenu,
      onClick: () => setExportMenu((v) => !v),
    },
  ]
  const foldedTools = allTools.filter((tool) => tool.id !== 'frame' || hasPhoneScreen)

  /** Link mode: the Links list in the inspector, and every frame pickable. */
  function toggleLinkMode() {
    setRightSlot((s) => toggleSlot(s, 'links'))
    setModifyMode(false)
    setAnnotateMode(false)
  }

  /** Modify mode, shared by the top bar and the floating toolbar. */
  const modifyTool = {
    label: t('mode.modify'),
    title: t('project.modifyTitle'),
    icon: 'pencil' as IconName,
    active: modifyMode,
    onClick: () => {
      setModifyMode((v) => !v)
      // See the Annotate button: Link mode only, because Modify has no
      // panel of its own in that slot to make room for.
      setRightSlot((s) => closeSlot(s, 'links'))
      setAnnotateMode(false)
      setPendingModify(null)
    },
  }

  /**
   * Every way something leaves Mocky — the top bar's Export menu, and the same
   * rows in the floating toolbar's Export below md, so a narrow window loses no
   * export the wide one has.
   */
  const exportItems = (close: () => void) => {
                const one = selectedScreens.length === 1 ? selectedScreens[0] : null
                const unexportable =
                  !one || busy || !one.code.trim() || generatingIds.has(one.id) || regeneratingIds.has(one.id)
                return (
                  <>
                    <BarMenuLabel>{t('workspace.exportProject')}</BarMenuLabel>
                    {EXPORT_TARGETS.map(([stack, labelKey, hintKey]) => (
                      <BarMenuItem
                        key={stack}
                        icon="code"
                        label={`${t(labelKey)} (.zip)`}
                        hint={t(hintKey)}
                        onClick={() => {
                          close()
                          void handleExport(stack)
                        }}
                      />
                    ))}
                    <BarMenuItem
                      icon="upload"
                      label={t('send.menu')}
                      hint={t('send.menuHintProject')}
                      disabled={!screens.some((s) => !s.page)}
                      onClick={() => {
                        close()
                        setSendFor(SEND_PROJECT)
                      }}
                    />
                    <BarMenuItem
                      icon="template"
                      label={t('templates.saveAs')}
                      hint={t('templates.templatesHint')}
                      onClick={() => {
                        close()
                        setSavingTemplate(true)
                      }}
                    />
                    <BarMenuRule />
                    <BarMenuLabel>{t('workspace.exportScreen')}</BarMenuLabel>
                    {!one ? (
                      <BarMenuItem icon="image" label={t('workspace.exportScreenNeeds')} disabled onClick={() => {}} />
                    ) : one.page ? (
                      <BarMenuItem
                        icon="download"
                        label={t('project.docDownload')}
                        hint={one.name}
                        disabled={unexportable}
                        onClick={() => {
                          close()
                          setDownloadDocId(one.id)
                        }}
                      />
                    ) : (
                      <>
                        <BarMenuItem
                          icon="image"
                          label={t('project.webExportPng')}
                          hint={one.name}
                          disabled={unexportable}
                          onClick={() => {
                            close()
                            void exportWeb(one.id, 'png')
                          }}
                        />
                        <BarMenuItem
                          icon="download"
                          label={t('project.webExportPptx')}
                          disabled={unexportable}
                          onClick={() => {
                            close()
                            void exportWeb(one.id, 'pptx')
                          }}
                        />
                      </>
                    )}
                    {one && (
                      <BarMenuItem
                        icon="upload"
                        label={t('send.menu')}
                        hint={one.name}
                        disabled={unexportable}
                        onClick={() => {
                          close()
                          setSendFor(one.id)
                        }}
                      />
                    )}
                    {one && (
                      <BarMenuItem
                        icon="code"
                        label={t('canvas.download')}
                        onClick={() => {
                          close()
                          downloadTsx(one)
                        }}
                      />
                    )}
                    <BarMenuRule />
                    <BarMenuLabel>{t('workspace.exportMedia')}</BarMenuLabel>
                    <BarMenuItem
                      icon="library"
                      label={t('workspace.mediaLibrary')}
                      onClick={() => {
                        close()
                        setLibraryTab('images')
                        setShowLibrary(true)
                      }}
                    />
                  </>
                )
  }

  /** The column's recent history: the last screens made, newest first. */
  const recentScreens = [...screens].sort((x, y) => y.createdAt - x.createdAt).slice(0, 3)

  return (
    // Three columns from md — the creation column, the canvas, the inspector —
    // ordered with `order-*` so each block stays where its state lives in this
    // file. Below md the composer and the inspector float over the canvas.
    <div className="relative flex h-full">
      {libraryModal}
      {/*
        The project's tools, in the app's top bar from md — the reference's
        layout. ProjectView owns every one of these handlers, so it renders them
        and the App bar only keeps a slot for them (`#mocky-project-bar`): one
        bar across the window instead of a second toolbar floating over the
        canvas. Below md the floating toolbar further down is still the one.
      */}
      {wide &&
        barEl &&
        createPortal(
          <div className="flex items-center gap-2">
            {/* The canvas modes. "Select" is no mode at all: it switches off
                whichever one is on, the way the reference's arrow does. */}
            <div
              role="toolbar"
              aria-label={t('workspace.tools')}
              className="flex items-center gap-0.5 rounded-lg border border-line-soft bg-raised p-0.5"
            >
              <IconButton
                label={t('workspace.select')}
                title={t('workspace.selectTitle')}
                variant="toolbar"
                active={!linkMode && !modifyMode && !annotateMode && !interactAll}
                onClick={() => {
                  setRightSlot((s) => closeSlot(s, 'links'))
                  setModifyMode(false)
                  setPendingModify(null)
                  setAnnotateMode(false)
                  setInteractAll(false)
                }}
              >
                <Icon name="target" size={16} />
              </IconButton>
              <IconButton label={t('mode.link')} title={t('project.linkTitle')} variant="toolbar" active={linkMode} onClick={toggleLinkMode}>
                <Icon name="link" size={16} />
              </IconButton>
              {(['interact', 'modify', 'annotate'] as const).map((id) => {
                const tool = id === 'modify' ? modifyTool : foldedTools.find((x) => x.id === id)
                if (!tool) return null
                return (
                  <IconButton key={id} label={tool.label} title={tool.title} variant="toolbar" active={tool.active} onClick={tool.onClick}>
                    <Icon name={tool.icon} size={16} />
                  </IconButton>
                )
              })}
            </div>
            {/* The selected screen's actions, HERE and not over the frame. They
                were a second bar floating over the canvas plus a row of icons on
                the frame's label, beside this one: three places for one
                screen's tools, and which held what was a matter of history.
                Only the download stays on the frame (Canvas). */}
            {selectedScreens.length === 1 &&
              (() => {
                const s = selectedScreens[0]
                return (
                  <>
                    <span aria-hidden className="mx-1 h-5 w-px bg-line-soft" />
                    <div
                      role="toolbar"
                      aria-label={t('workspace.screenTools')}
                      className="flex min-w-0 items-center gap-0.5 rounded-lg border border-line-soft bg-raised p-0.5"
                    >
                      <span className="hidden max-w-[10rem] truncate px-2 text-body-sm text-ink-muted xl:inline" title={s.name}>
                        {s.name}
                      </span>
                      <IconButton
                        label={t('project.menuEditMessage')}
                        variant="toolbar"
                        disabled={busy}
                        onClick={() => composerField.current?.focus()}
                      >
                        <Icon name="comment" size={16} />
                      </IconButton>
                      <IconButton label={t('project.polish')} variant="toolbar" disabled={busy} onClick={() => polishScreen(s.id)}>
                        <Icon name="sparkle" size={16} />
                      </IconButton>
                      <IconButton label={t('project.regenerate')} variant="toolbar" disabled={busy} onClick={() => regenerate(s.id)}>
                        <Icon name="refresh" size={16} />
                      </IconButton>
                      <IconButton
                        label={s.userNotes?.length ? t('notes.menuCount', { count: s.userNotes.length }) : t('notes.open')}
                        variant="toolbar"
                        active={!!s.userNotes?.length}
                        onClick={() => setNotesScreenId(s.id)}
                      >
                        <Icon name="note" size={16} />
                      </IconButton>
                      {!s.page && (
                        <IconButton
                          label={t(s.animations === false ? 'canvas.animOff' : 'canvas.animOn')}
                          variant="toolbar"
                          aria-pressed={s.animations !== false}
                          onClick={() => cycleScreenAnimations(s.id)}
                        >
                          <span className={s.animations === false ? 'opacity-50' : undefined}>
                            <Icon name={s.animations === false ? 'pause' : 'play'} size={16} />
                          </span>
                        </IconButton>
                      )}
                      <IconButton
                        label={t('canvas.delete')}
                        variant="toolbar"
                        onClick={() => {
                          if (confirm(t('project.deleteScreenConfirm'))) {
                            onRemoveScreen(s.id)
                            setSelectedIds((ids) => ids.filter((i) => i !== s.id))
                          }
                        }}
                      >
                        <Icon name="trash" size={16} />
                      </IconButton>
                      <IconButton
                        label={t('workspace.screenMore')}
                        variant="toolbar"
                        onClick={(e) => {
                          const r = e.currentTarget.getBoundingClientRect()
                          setMenu({ screenId: s.id, x: r.left, y: r.bottom + 6 })
                        }}
                      >
                        <Icon name="more" size={16} />
                      </IconButton>
                    </div>
                  </>
                )
              })()}
            <span aria-hidden className="mx-1 h-5 w-px bg-line-soft" />
            <Button
              variant="quiet"
              size="sm"
              className="!border-accent"
              aria-label={t('mode.demo')}
              title={t('project.demoTitle')}
              onClick={() => setDemoStartId(selectedScreens[0]?.id ?? screens[0]?.id ?? null)}
            >
              <Icon name="play" size={14} />
              <span className="hidden lg:inline">{t('mode.demo')}</span>
            </Button>

            {/* Sharing and approval, together: a link to one screen, or the
                whole project sent to a client. */}
            <BarMenu
              label={t('workspace.share')}
              icon="link"
              badge={
                reviewState?.unread ? (
                  <span className="font-mono text-caption text-accent-ink">{reviewState.unread}</span>
                ) : undefined
              }
            >
              {(close) => (
                <>
                  <BarMenuItem
                    icon="link"
                    label={t('workspace.shareScreen')}
                    hint={selectedScreens.length === 1 ? selectedScreens[0].name : t('workspace.shareScreenNeeds')}
                    disabled={selectedScreens.length !== 1}
                    onClick={() => {
                      close()
                      setShareScreenId(selectedScreens[0].id)
                    }}
                  />
                  <BarMenuItem
                    icon="comment"
                    label={
                      reviewState?.unread
                        ? `${t('workspace.shareReview')} (${reviewState.unread})`
                        : t('workspace.shareReview')
                    }
                    hint={t('workspace.shareReviewHint')}
                    onClick={() => {
                      close()
                      setRightSlot('review')
                    }}
                  />
                </>
              )}
            </BarMenu>

            {/* Every way something leaves Mocky, in one menu. */}
            <BarMenu label={t('mode.export')} icon="download" variant="primary" title={t('project.exportTitle')}>
              {exportItems}
            </BarMenu>
            <IconButton
              label={rightSlot ? t('workspace.inspectorClose') : t('workspace.inspectorOpen')}
              variant="toolbar"
              active={!!rightSlot}
              onClick={() => setRightSlot((s) => (s ? null : 'system'))}
            >
              <Icon name="list" size={16} />
            </IconButton>
          </div>,
          barEl,
        )}

      {/*
        The viewport, and only the viewport.
        On a phone the infinite canvas is replaced — see MobileProject for why
        it is arithmetic rather than taste. Everything above and below this
        line is unchanged: the composer, the toolbar, the generation callbacks
        and their AbortController/codeAtStart/previousCode conventions all stay
        in this component, so there is exactly one mutation path on every
        device.
      */}
      {/* 54px = the phone bar: a 44px touch target inside p-1 and its rule. */}
      {/* 60px under it on a phone: the folded composer sheet's handle. */}
      <main className={`relative order-2 min-w-0 flex-1 ${phone ? 'pb-[60px] pt-[54px]' : ''}`}>
      {phone ? (
        <MobileProject
          screens={screens}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          generatingIds={generatingIds}
          regeneratingIds={regeneratingIds}
          fixingIds={fixingIds}
          regenLabel={regenLabel}
          onError={onScreenError}
          onOpenScreenMenu={(s, x, y) => setMenu({ screenId: s.id, x, y })}
        />
      ) : (
      <Canvas
        screens={screens}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        onMoveScreens={(updates) => updates.forEach((u) => onUpdateScreen(u.id, { x: u.x, y: u.y }))}
        // A document's size is its pages: a dragged corner would crop the
        // sheet on the canvas while the export still printed all of it.
        onResizeScreen={(id, box) => {
          if (!screensRef.current.find((s) => s.id === id)?.page) onUpdateScreen(id, box)
        }}
        onRenameScreen={(id, name) => onUpdateScreen(id, { name })}
        onOpenImage={(hash, series) => {
          setLightboxSeries(series)
          setLightboxHash(hash)
        }}
        /*
         * A film plays here; a sequence goes to Média.
         *
         * Not an omission. A scroll sequence is played by scrubbing
         * `/f/1.jpg … /f/N.jpg`, which `VideoPlayer` already does properly in
         * the Vidéos tab — writing a second scrubber for one card is two
         * players that drift, and the first thing to drift would be the
         * cache-busting `?v=` a re-cut depends on.
         */
        onOpenScreenMedia={(media) => {
          if (media.kind === 'film') return setPlayingFilm(media.hash)
          setLibraryTab('videos')
          setShowLibrary(true)
        }}
        referenceScreenId={project.referenceScreenId}
        onScreenContextMenu={(id, x, y) => setMenu({ screenId: id, x, y })}
        onOpenScreenNotes={setNotesScreenId}
        onContentHeight={(id, h) => {
          contentHeights.current[id] = h
        }}
        onDocPages={onDocPages}
        onCropProblem={onCropProblem}
        onDownloadDocument={setDownloadDocId}
        // Every screen animates unless its own menu says otherwise.
        animations
        onDownloadScreen={(id, x, y) => setMenu({ screenId: id, x, y, only: 'export' })}
        linkMode={linkMode}
        modifyMode={modifyMode}
        interactAll={interactAll}
        showFrame={showFrame}
        onPickElement={(screenId, info) => {
          if (modifyMode && info.additive) {
            setPickedElements((prev) => {
              const items = prev?.screenId === screenId ? prev.items : []
              const next = items.some((i) => i.selector === info.selector)
                ? items.filter((i) => i.selector !== info.selector)
                : [...items, info]
              return next.length ? { screenId, items: next } : null
            })
          } else if (modifyMode) {
            setPickedElements(null)
            setPendingModify({ screenId, info })
            setModifyText('')
            setModifyLabelDraft(info.label)
            setModifyHex('')
          } else {
            setPendingLink({ screenId, info })
          }
        }}
        onPickKey={onPickKey}
        onMoveElement={(screenId, move) => void moveElement(screenId, move)}
        onMarksInfo={onMarksInfo}
        pickStep={pickStep}
        pickMarks={pickedElements && { screenId: pickedElements.screenId, selectors: pickedElements.items.map((i) => i.selector) }}
        onRemoveHotspot={removeHotspot}
        highlightedHotspotId={highlightHotspot}
        pendingLink={
          pendingLink && !pendingLink.list
            ? { screenId: pendingLink.screenId, rect: pendingLink.info.rect, label: pendingLink.info.label }
            : null
        }
        onConnectLink={(target) => pendingLink && addHotspot(pendingLink.screenId, target)}
        onCancelLink={() => setPendingLink(null)}
        onChooseLinkTarget={() => setPendingLink((p) => p && { ...p, list: true })}
        onRetargetHotspot={retargetHotspot}
        focusScreenId={focus?.screenId ?? null}
        focusNonce={focus?.nonce}
        annotateMode={annotateMode}
        onCaptureRegion={onCaptureRegion}
        captureReq={captureReq}
        sweepReq={sweepReq}
        onSwept={onSwept}
        onCaptureRect={onCaptureRect}
        onError={onScreenError}
        generatingIds={generatingIds}
        regeneratingIds={regeneratingIds}
        filmPending={filmPending}
        fixingIds={fixingIds}
        regenLabel={regenLabel}
        // Under the tabs bar, which covers the top 44px from md.
        chromeTop={wide ? 44 : 0}
      />
      )}

      {/* The bar over the canvas — the reference's tabs. "Toile" is where you
          are; "Code" opens the selected screen's source. (The versions are the
          inspector's, on its rail: a second door here was one too many.) The
          right end says whether the work has reached the server, which the top
          bar only says when it has NOT. */}
      {wide && (
        <div className="absolute inset-x-0 top-0 z-panel flex h-11 items-center gap-1 border-b border-line-soft bg-sunken/80 px-3 backdrop-blur-sm">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-raised px-2 py-1 text-body-sm text-ink">
            <Icon name="grid" size={14} />
            {t('workspace.tabCanvas')}
          </span>
          <button
            type="button"
            disabled={selectedScreens.length !== 1}
            title={selectedScreens.length === 1 ? t('project.showCode') : t('workspace.tabCodeNeeds')}
            onClick={() => selectedScreens.length === 1 && setCodeScreen(selectedScreens[0])}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-body-sm text-ink-muted transition hover:bg-ink/5 hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
          >
            <Icon name="code" size={14} />
            {t('workspace.tabCode')}
          </button>
          {/* The iPhone bezel — and only when there is a phone screen to put
              it on. */}
          {hasPhoneScreen && (
            <button
              type="button"
              aria-pressed={showFrame}
              title={t('project.frameTitle')}
              onClick={toggleFrame}
              className={`ml-auto inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-body-sm transition ${
                showFrame ? 'bg-selected text-on-selected' : 'text-ink-muted hover:bg-ink/5 hover:text-ink'
              }`}
            >
              <Icon name="phone" size={14} />
              {t('mode.frame')}
            </button>
          )}
          <span
            className={`${hasPhoneScreen ? 'ml-3' : 'ml-auto'} inline-flex items-center gap-1.5 text-caption ${
              syncState === 'failed' ? 'text-danger' : syncState === 'syncing' ? 'text-accent-ink' : 'text-ink-faint'
            }`}
          >
            <span
              aria-hidden
              className={`h-1.5 w-1.5 rounded-full ${
                syncState === 'failed'
                  ? 'bg-danger'
                  : syncState === 'syncing'
                    ? 'animate-pulse bg-accent'
                    : syncState === 'paused'
                      ? 'bg-ink-muted'
                      : 'bg-ok'
              }`}
            />
            {t(
              syncState === 'failed'
                ? 'workspace.saveFailed'
                : syncState === 'syncing'
                  ? 'workspace.saving'
                  : syncState === 'paused'
                    ? 'workspace.savePaused'
                    : 'workspace.saved',
            )}
          </span>
        </div>
      )}

      </main>

      {/* The inspector — see Inspector.tsx: a rail of the seven panels that is
          always there from md, and the one panel that is open. Which one is
          still the single RightSlot value (lib/rightSlot.ts); null folds the
          panel back into the rail. */}
      {(
        <Inspector<NonNullable<RightSlot>>
          tabs={[
            { id: 'system', label: t('workspace.style'), icon: 'image' },
            { id: 'versions', label: t('versions.toolbar'), icon: 'history' },
            { id: 'audit', label: t('mode.audit'), icon: 'shield' },
            { id: 'review', label: t('review.toolbar'), icon: 'comment', badge: reviewState?.unread },
            { id: 'campaign', label: t('campaign.toolbar'), icon: 'formats' },
            { id: 'illustrate', label: t('visuals.illustrate.toolbar'), icon: 'branch' },
            { id: 'links', label: t('project.links'), icon: 'link' },
          ]}
          active={rightSlot}
          onSelect={(id) => {
            // Opening Links is entering Link mode, exactly as the tool does.
            if (id === 'links') toggleLinkMode()
            else setRightSlot((s) => toggleSlot(s, id))
          }}
          onClose={() => setRightSlot(null)}
          docked={docked}
          status={
            <>
              <span className={`inline-flex items-center gap-1.5 ${busy ? 'text-accent-ink' : 'text-ok'}`}>
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
                <span className="max-w-[10rem] truncate">{busy ? busyLabel : t('workspace.ready')}</span>
              </span>
              <span>{t('workspace.stack')}</span>
              <span className="ml-auto font-mono">{screens.length}</span>
            </>
          }
        >
          {showSystem && (
            <DesignSystemPanel
              markdown={styleMd}
              fromScreen={styleFromScreen?.name ?? null}
              screen={
                styleScreen && {
                  name: styleScreen.name,
                  recorded: !!styleScreen.design?.trim(),
                  differs: (styleScreen.design?.trim() || '') !== (directionMd?.trim() || ''),
                  deriving: derivingDesignId === styleScreen.id,
                  onInspect: () => setInspectDesignId(styleScreen.id),
                  onApply: () => applyScreenDesign(styleScreen.id),
                  onDerive: () => deriveDesignFrom(styleScreen),
                  fresh: isDesignFresh(project.designSync, styleScreen, directionMd),
                  onRefresh: () => refreshDesignFrom(styleScreen),
                  onUndoRefresh:
                    designUndo?.screenId === styleScreen.id
                      ? () => {
                          onSetDesign(designUndo.markdown)
                          setDesignUndo(null)
                        }
                      : undefined,
                }
              }
              onRecolor={(token, hex) =>
                // A screen's record shown for want of a direction: recolouring it
                // is adopting it, in its new colour.
                styleFromScreen ? onSetDesign(replaceTokenHex(styleMd, token, hex)) : recolorToken(token, hex)
              }
              onClose={() => setRightSlot((s) => closeSlot(s, 'system'))}
              onEdit={onOpenDesign}
            />
          )}

          {showReview && (
            <ReviewPanel
              getProject={() => projectRef.current}
              busy={busy || generatingIds.size > 0 || regeneratingIds.size > 0 || fixingIds.size > 0}
              onChanged={() => onReviewChanged?.()}
              onClose={() => setRightSlot((s) => closeSlot(s, 'review'))}
            />
          )}

          {campaignPanel}
          {illustratePanel}

          {showVersions && (
            <VersionsPanel
              api={versions}
              branch={currentBranch(project)}
              busy={busy || generatingIds.size > 0 || regeneratingIds.size > 0 || fixingIds.size > 0}
              screenName={(id) => screens.find((x) => x.id === id)?.name ?? null}
              onCompare={(a, b) =>
                setCompare(b ? { left: { kind: 'version', id: b }, right: { kind: 'version', id: a } } : { left: { kind: 'current' }, right: { kind: 'version', id: a } })
              }
              onClose={() => setRightSlot((s) => closeSlot(s, 'versions'))}
            />
          )}

          {showAudit && (
            <AuditPanel
              screens={screens}
              projectName={project.name}
              productName={project.productName}
              selectedId={selectedIds[0] ?? null}
              // Selecting from the panel also frames the screen on the canvas: the
              // report names elements, and a report about a screen you cannot see
              // is a list of assertions you have to take on trust.
              onSelect={(id) => {
                setSelectedIds([id])
                setFocus({ screenId: id, nonce: Date.now() })
              }}
              onFix={fixAuditFindings}
              // Gated on the project being idle, not just on the panel's own state:
              // `fixAuditFindings` refuses while another screen mutation runs, and a
              // button whose only feedback would be "the correction failed" is worse
              // than one that says it is unavailable.
              busy={busy}
              onClose={() => setRightSlot((s) => closeSlot(s, 'audit'))}
              project={project}
              direction={directionMd || undefined}
              onSaveAnalysis={onSetAnalysis}
            />
          )}

          {/* Links panel (link mode) */}
      {linkMode && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between border-b border-line-soft px-3 py-2">
            <span className="kicker">
              {t('project.links')} ·{' '}
              <span className="font-mono">{screens.reduce((a, s) => a + s.links.length, 0)}</span>
            </span>
            <button
              type="button"
              className="text-body-sm text-ink-muted hover:text-ink"
              onClick={() => setRightSlot((s) => closeSlot(s, 'links'))}
              title={t('project.closeLinkMode')}
            >
              {t('project.done')}
            </button>
          </div>

          {/* The whole point of the feature: stop making the user wire what the
              model already said. Scoped to one screen at a time — a proposal
              covering six screens at once is a list nobody reads. */}
          {/* The screen is chosen HERE, not on the canvas.
              Link mode makes every frame pickable, so a click inside one
              designates an ELEMENT, not the frame — asking the user to "select a
              screen" while this panel is open was asking for something the mode
              itself prevents. The dropdown honours a selection made before
              entering the mode, and otherwise starts on the first screen. */}
          <div className="border-b border-line-soft px-3 py-2">
            {screens.length < 2 ? (
              <p className="text-caption text-ink-faint">{t('project.autoLinkNeedsScreens')}</p>
            ) : (
              <>
                <label className="block">
                  <span className="mb-1 block font-mono text-caption text-ink-faint">
                    {t('project.autoLinkFrom')}
                  </span>
                  <Select
                    value={autoLinkFrom}
                    onChange={(e) => setAutoLinkFrom(e.target.value)}
                    className="w-full !py-1.5"
                  >
                    {screens
                      .filter((s) => s.code && s.code.trim())
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {headline(s.name)}
                        </option>
                      ))}
                  </Select>
                </label>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 w-full justify-center"
                  disabled={sweeping || !autoLinkFrom}
                  onClick={() => autoLinkFrom && startAutoLink(autoLinkFrom)}
                >
                  <Icon name="wand" size={15} />
                  {sweeping ? t('project.autoLinkWorking') : t('project.autoLink')}
                </Button>
              </>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-2">
            {screens.every((s) => s.links.length === 0) ? (
              <p className="p-3 text-center text-body-sm text-ink-faint">{t('project.noLinks')}</p>
            ) : (
              <ul className="space-y-1">
                {screens.flatMap((s) =>
                  s.links.map((h) => {
                    const target = screens.find((sc) => sc.id === h.target)
                    return (
                      <li
                        key={h.id}
                        onMouseEnter={() => setHighlightHotspot(h.id)}
                        onMouseLeave={() => setHighlightHotspot((cur) => (cur === h.id ? null : cur))}
                        className="group flex items-center gap-2 rounded-lg border border-line-soft bg-ink/5 px-2 py-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => setFocus({ screenId: s.id, nonce: Date.now() })}
                          className="min-w-0 flex-1 text-left"
                          title={t('project.centerOnLink')}
                        >
                          <div className="truncate text-body-sm text-ink-muted">
                            {h.label ? (
                              <span className="text-accent-ink">{t('project.linkElement', { label: h.label })}</span>
                            ) : (
                              t('project.elementWord')
                            )}{' '}
                            → <span className="text-ink">{target?.name ?? t('project.missingTarget')}</span>
                          </div>
                          <div className="truncate text-caption text-ink-faint">
                            {t('project.onScreen', { name: s.name })}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeHotspot(s.id, h.id)}
                          className="shrink-0 rounded px-1 py-1 text-danger hover:bg-danger/10"
                          aria-label={t('project.deleteLinkOn', { name: s.name })}
                          title={t('project.deleteLink')}
                        >
                          <Icon name="close" size={14} />
                        </button>
                      </li>
                    )
                  }),
                )}
              </ul>
            )}
          </div>
        </div>
      )}

        </Inspector>
      )}

      {/*
        Top-left toolbar.

        It was one row of nine labelled buttons whose natural width is ~850px,
        so on anything narrower than about 880px — a phone, but a half-width
        desktop window just as much — it pushed the document sideways and left
        six of the nine modes off-screen with no way to reach them.

        Three defences, because dropping the labels is not enough on its own:
         1. the labels fold away below md, leaving the icons and their titles;
         2. everything past "Modifier" folds into "Plus". Stripped to icons the
            nine buttons still come to roughly 408px — 38 each (a 16px glyph
            inside px-2.5), plus two group rules and ten gaps — against the
            358px a 390px screen leaves after the composer's gutters. The count
            is the problem, not the labels. `tap-target` in index.css raises the
            floor by height only, so this arithmetic holds on touch as well;
         3. max-w + overflow-x-auto, so whatever the labels end up doing the bar
            scrolls itself instead of scrolling the page. That is what carries
            the 768–880px band, where the labels are back but the window is
            still too narrow for them.

        The two dropdowns hang off this wrapper rather than off the row: defence
        3 makes the row a scroll container, and a scroll container clips a menu
        anchored inside it.
      */}
      {/* On a phone the bar is a real bar, full width, and MobileProject starts
          under it (the `pt-` on <main>): floating at top-left it covered the
          strip of screens, the one control that view has. */}
      <div className={`${phone ? 'absolute inset-x-0 top-0' : 'absolute left-4 top-3 max-w-[calc(100vw-2rem)]'} z-panel md:hidden`}>
        <div
          className={`flex items-center gap-1 overflow-x-auto border-line bg-surface p-1 ${
            phone ? 'border-b' : 'rounded-lg border shadow-lg'
          }`}
        >
          <Button variant="toolbar" size="sm" onClick={leaveProject} title={t('error.backToProjects')}>
            <Icon name="chevronLeft" size={16} />
            {/* Every label on the bar is wrapped, including the ones inside the
                folded group where the group already hides them. Uniform, so
                moving a tool in or out of the group cannot bring a label back
                at 390px by accident. The `title` is what remains at that width,
                and the icon-only buttons keep their accessible name from it. */}
            <span className="hidden md:inline">{t('project.back')}</span>
          </Button>
          <div className="mx-1 h-5 w-px bg-line-soft" />
          <Button variant="toolbar" size="sm" active={linkMode} onClick={toggleLinkMode} title={t('project.linkTitle')}>
            <Icon name="link" size={16} />
            <span className="hidden md:inline">{t('mode.link')}</span>
          </Button>
          <Button variant="toolbar" size="sm" active={modifyMode} onClick={modifyTool.onClick} title={modifyTool.title}>
            <Icon name="pencil" size={16} />
            <span className="hidden md:inline">{t('mode.modify')}</span>
          </Button>

          {/* `contents` and not `flex`: at md and above this wrapper must add no
              box of its own, or the folded buttons would space as one item
              against the three before them. */}
          <div className="hidden md:contents">
            {foldedTools.map((tool) => (
              <Fragment key={tool.id}>
                {tool.startsGroup && <div className="mx-1 h-5 w-px bg-line-soft" />}
                <Button
                  variant="toolbar"
                  size="sm"
                  active={tool.active}
                  disabled={tool.disabled}
                  onClick={tool.onClick}
                  title={tool.title}
                >
                  <Icon name={tool.icon} size={tool.iconSize ?? 16} />
                  <span className="hidden md:inline">{tool.label}</span>
                </Button>
              </Fragment>
            ))}
          </div>

          <Button
            variant="toolbar"
            size="sm"
            className="md:hidden"
            active={plusMenu}
            aria-expanded={plusMenu}
            onClick={() => setPlusMenu((v) => !v)}
            title={t('project.moreToolsTitle')}
          >
            <Icon name="more" size={16} />
            {t('project.moreTools')}
          </Button>
        </div>

        {/* Both menus carry a backdrop rather than relying on Escape: opened by
            a finger, they have no keyboard to close them, and "click outside"
            only exists if something outside is listening for it. */}
        {plusMenu && (
          <>
            <div className="fixed inset-0 z-menu md:hidden" onClick={() => setPlusMenu(false)} />
            <div className="absolute left-0 top-full z-menu mt-1 w-64 max-w-[calc(100vw-2rem)] border border-line bg-raised py-1 md:hidden">
              {foldedTools.map((tool) => (
                <Fragment key={tool.id}>
                  {tool.startsGroup && <div className="my-1 border-t border-line-soft" />}
                  <button
                    type="button"
                    disabled={tool.disabled}
                    aria-pressed={tool.active || undefined}
                    onClick={() => {
                      setPlusMenu(false)
                      tool.onClick()
                    }}
                    title={tool.title}
                    className={`flex min-h-11 w-full items-center gap-2.5 px-3 py-2 text-left text-body transition disabled:opacity-40 ${
                      // Inverted, not tinted — the same way an active toolbar
                      // button reads, and legible in both themes.
                      tool.active ? 'bg-selected text-on-selected' : 'text-ink hover:bg-ink/5'
                    }`}
                  >
                    <Icon name={tool.icon} size={tool.iconSize ?? 16} />
                    {tool.label}
                  </button>
                </Fragment>
              ))}
            </div>
          </>
        )}

        {exportMenu && (
          <>
            <div className="fixed inset-0 z-menu" onClick={() => setExportMenu(false)} />
            {/* left-0 below md, right-0 above it. Anchored right at every width,
                the panel opened at x 657–881 on a 390px screen — entirely past
                the edge, because the button it hangs from is itself pushed to
                the right of the bar. */}
            <div className="absolute left-0 top-full z-menu mt-1 w-max min-w-[16rem] max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-raised p-1 shadow-xl">
              {exportItems(() => setExportMenu(false))}
            </div>
          </>
        )}
      </div>

      {/* The creation column — the reference's "Atelier de création". From md
          the composer is a column beside the canvas instead of a bar floating
          over it: the canvas keeps its whole height, and the composer stops
          covering the bottom of every screen it is asked to change. Below md
          it is the floating bar it always was.
          From md the column scrolls as ONE piece. The options had a scroll area
          of their own between the buttons and a fixed foot ("Also make", the
          history) that kept 45% of the height, so on a 900px window they were a
          strip a row and a half tall, cut in the middle of Muse. */}
      <aside className="pointer-events-none absolute inset-x-0 bottom-0 z-panel flex justify-center md:pointer-events-auto md:static md:order-1 md:w-[300px] md:shrink-0 md:flex-col md:justify-start md:overflow-y-auto md:border-r md:border-line-soft md:bg-surface md:px-0">
        <header className="hidden shrink-0 border-b border-line-soft px-4 pb-3 pt-4 md:block">
          <p className="kicker">{t('workspace.atelier')}</p>
          <h2 className="mt-1.5 text-lead font-semibold text-ink">
            {!editing
              ? t('workspace.newScreen')
              : selectedScreens.length === 1
                ? t('workspace.editOne')
                : t('workspace.editMany', { count: selectedScreens.length })}
          </h2>
          <p className="mt-0.5 text-caption text-ink-muted">
            {editing
              ? t('workspace.editHint')
              : t(screens.length === 1 ? 'workspace.screens_one' : 'workspace.screens_other', { count: screens.length })}
          </p>
        </header>
        {/* The whole bar takes a dropped screenshot, not only the field: a drop
            aimed at "the composer" lands wherever the pointer happens to be. */}
        <div
          className={`pointer-events-auto w-full max-w-2xl rounded-t-2xl border border-b-0 bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl transition max-md:max-h-[78dvh] max-md:overflow-y-auto md:grow md:shrink-0 md:border-b md:max-w-none md:rounded-none md:border-0 md:bg-transparent md:p-3 md:shadow-none ${
            siteDragOver ? 'border-accent ring-2 ring-accent/40' : 'border-line'
          } ${sheetOpen ? '' : 'max-md:[&>*:not([data-sheet-handle])]:hidden'}`}
          {...siteDropHandlers((files) => void addSiteFiles(files), setSiteDragOver)}
        >
          {/* The sheet's handle, below md: folds the composer away to show the
              project, and back. Folded, it says what is going on — the work in
              progress, or what a tap will do. */}
          <button
            type="button"
            data-sheet-handle
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen((v) => !v)}
            className={`tap-target flex w-full items-center gap-2 text-left text-body-sm md:hidden ${sheetOpen ? '-mt-1 mb-2' : ''}`}
          >
            <span aria-hidden className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-line" />
            <Icon name={busy ? 'pulse' : editing ? 'pencil' : 'plus'} size={16} className="shrink-0 text-accent-ink" />
            <span className="min-w-0 flex-1 truncate text-ink">
              {busy
                ? busyLabel || t('composer.generating')
                : sheetOpen
                  ? t('composer.sheetFold')
                  : editing
                    ? t('workspace.editOne')
                    : t('workspace.newScreen')}
            </span>
            <Icon name="chevronDown" size={16} className={`shrink-0 text-ink-faint transition-transform ${sheetOpen ? '' : 'rotate-180'}`} />
          </button>
          {/*
            The whole message, wrapped — never `truncate`. A one-line ellipsis cut
            "…refused at scenes.0.layers" off exactly before the part that said
            WHY ("Array must contain at least 1 element"), which is the only part
            anybody can act on. Long messages scroll inside the banner rather than
            pushing the composer off the screen, and the banner can be dismissed.
          */}
          {project.templateId && onSetTemplateLink && (
            <TemplateEditBar project={project} onDetach={() => onSetTemplateLink(null)} />
          )}

          {error && (
            <div className="mb-2 flex items-start justify-between gap-3 rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-body-sm text-danger">
              <span className="flex min-w-0 items-start gap-2">
                <Icon name="warning" size={16} className="mt-0.5 shrink-0" />
                <span className="max-h-40 overflow-y-auto whitespace-pre-line break-words">{error}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <button type="button" className="btn-ghost px-2 py-1 text-body-sm" onClick={onOpenSettings}>
                  {t('nav.settings')}
                </button>
                <button
                  type="button"
                  className="btn-ghost px-1.5 py-1"
                  aria-label={t('common.close')}
                  title={t('common.close')}
                  onClick={() => setError(null)}
                >
                  <Icon name="close" size={14} />
                </button>
              </span>
            </div>
          )}

          {/*
           * Neutral counterpart to the error banner.
           *
           * The red banner is the only text channel the composer had, and a
           * quality pass that finds nothing has something worth saying that is
           * not a failure. Without this, asking for a polish on an already-clean
           * screen produced no visible change and no message — indistinguishable
           * from the action never having run.
           */}
          {notice && !error && (
            /* Whole, like the error above: one line of a 300 px column cut "Sites
               d’inspiration lus : la…" before the one thing it had to say. */
            <div className="mb-2 flex items-start justify-between gap-3 rounded-lg border border-line bg-raised px-3 py-2 text-body-sm text-ink-muted">
              <span className="flex min-w-0 items-start gap-2">
                <Icon name="sparkle" size={16} className="mt-0.5 shrink-0" />
                <span className="max-h-40 overflow-y-auto break-words">{notice}</span>
              </span>
              <button
                type="button"
                className="btn-ghost shrink-0 px-2 py-1 text-body-sm"
                onClick={() => setNotice(null)}
              >
                {t('common.close')}
              </button>
            </div>
          )}

          {tokenOffer && !error && (
            <div className="mb-2 rounded-lg border border-line bg-raised px-3 py-2 text-body-sm text-ink-muted" role="status">
              <div className="flex items-start gap-2">
                <Icon name="refresh" size={16} className="mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-ink">{tokenOfferText(tokenOffer.plan)}</p>
                  {tokenOffer.plan.near > 0 && (
                    <p className="mt-0.5 text-caption text-ink-faint">{t('project.tokens.near', { n: tokenOffer.plan.near })}</p>
                  )}
                </div>
              </div>
              <div className="mt-2 flex justify-end gap-2">
                <button type="button" className="btn-ghost px-2 py-1 text-body-sm" onClick={() => setTokenOffer(null)}>
                  {t('project.tokens.dismiss')}
                </button>
                <Button variant="primary" size="sm" disabled={applyingTokens} onClick={() => void applyTokenOffer()}>
                  {applyingTokens ? t('project.tokens.applying') : t('project.tokens.apply')}
                </Button>
              </div>
            </div>
          )}

          {blockOffer && !error && (
            <div className="mb-2 rounded-lg border border-line bg-raised px-3 py-2 text-body-sm text-ink-muted" role="status">
              <div className="flex items-start gap-2">
                <Icon name="template" size={16} className="mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-ink">
                    {blockOffer.reason === 'updated'
                      ? t('blocks.offer.updated', {
                          name: blockOffer.name ?? '',
                          n: blockOffer.targets.length,
                          elsewhere: blockOffer.elsewhere ? t('blocks.offer.elsewhere', { n: blockOffer.elsewhere }) : '',
                        })
                      : t('blocks.offer.open', { n: blockOffer.targets.length })}
                  </p>
                  {blockOffer.edited > 0 && (
                    <p className="mt-0.5 text-caption text-ink-faint">{t('blocks.offer.edited', { n: blockOffer.edited })}</p>
                  )}
                </div>
              </div>
              <div className="mt-2 flex justify-end gap-2">
                <button type="button" className="btn-ghost px-2 py-1 text-body-sm" onClick={() => setBlockOffer(null)}>
                  {t('blocks.offer.dismiss')}
                </button>
                <Button variant="primary" size="sm" disabled={applyingBlocks} onClick={() => void applyBlockOffer()}>
                  {applyingBlocks ? t('blocks.offer.applying') : t('blocks.offer.apply')}
                </Button>
              </div>
            </div>
          )}

          {/* Annotation thumbnails */}
          {(annotations.length > 0 || capturing) && (
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {annotations.map((a, i) => (
                <div
                  key={a.id}
                  className="group relative h-14 w-14 overflow-hidden rounded-lg border border-warn/60 bg-surface"
                  title={t('project.refAttached', { n: i + 1 })}
                >
                  <img src={a.dataUrl} alt={t('project.refAlt', { n: i + 1 })} className="h-full w-full object-cover" />
                  <span className="absolute left-0 top-0 rounded-br bg-warn px-1 font-mono text-caption font-bold text-surface">
                    {i + 1}
                  </span>
                  {/* opacity-60, not opacity-0. The same bug PanelRow already
                      carries a note about: hidden-until-hover has no trigger on
                      a touch screen, so "remove this reference" was permanently
                      invisible on a phone — not merely hard to see, unreachable.
                      Visible by default, full strength on hover and on focus. */}
                  <button
                    type="button"
                    onClick={() => setAnnotations((arr) => arr.filter((x) => x.id !== a.id))}
                    className="absolute right-0 top-0 rounded-bl bg-black/60 p-0.5 text-white opacity-60 transition group-hover:opacity-100 focus-visible:opacity-100"
                    aria-label={t('project.removeRefN', { n: i + 1 })}
                    title={t('project.removeRef')}
                  >
                    <Icon name="close" size={12} />
                  </button>
                </div>
              ))}
              {capturing && (
                <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-warn/60">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-warn/40 border-t-warn" />
                </div>
              )}
            </div>
          )}

          {/* Site screenshots — what they are, and on a new screen what they are FOR */}
          <SiteShotsRow
            className="mb-2"
            shots={siteShots}
            reading={siteReading}
            mode={siteMode}
            onMode={setSiteMode}
            onRemove={removeSiteShot}
            editing={editing}
          />

          {/* Selected-screen chips */}
          {editing && (
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              {selectedScreens.map((s) => (
                <span
                  key={s.id}
                  className="flex max-w-[200px] items-center gap-1 rounded-md border border-accent/40 bg-selected py-0.5 pl-2 pr-1 text-body-sm font-medium text-on-selected"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Icon name="grid" size={12} />
                    <span className="truncate">{s.name}</span>
                  </span>
                  <button
                    type="button"
                    className="rounded p-0.5 text-on-selected/70 transition hover:bg-on-selected/20 hover:text-on-selected"
                    onClick={() => setSelectedIds((ids) => ids.filter((i) => i !== s.id))}
                    aria-label={t('project.removeFromSelectionOf', { name: s.name })}
                    title={t('project.removeFromSelection')}
                  >
                    <Icon name="close" size={12} />
                  </button>
                </span>
              ))}
              <button
                type="button"
                className="ml-1 text-body-sm font-medium text-ink-muted underline-offset-2 hover:text-ink hover:underline"
                onClick={() => setSelectedIds([])}
              >
                {t('project.clearSelection')}
              </button>
            </div>
          )}

          {/* The brief — inspiration + moodboard, only when creating a new screen.
              Folded, it is one standing line; open, the whole dossier. */}
          {/* On a phone the brief is one of the options: open by itself above the
              field, it filled the sheet before the field was reached. */}
          {museConfig.enabled && !editing && (
            <div className={`mb-2 ${narrowOptions ? '' : 'max-md:hidden'}`}>
              <button
                type="button"
                onClick={toggleBrief}
                aria-expanded={briefOpen}
                aria-label={t(briefOpen ? 'composer.briefCollapse' : 'composer.briefExpand')}
                // A button that looks like one, like `Options` beside the field:
                // folded, it was a kicker over a rule, and nothing said it opened.
                className={`tap-target flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-left transition hover:border-ink/25 ${
                  briefOpen ? 'border-muse/40 bg-muse/5' : 'border-line bg-raised/60'
                }`}
              >
                <Icon name="muse" size={16} className="shrink-0 text-muse-ink" />
                <span className="shrink-0 text-body-sm font-medium text-ink">{t('muse.title')}</span>
                {museStage && (
                  /* Le dossier s'ecrit : meme signal que le bouton, en plus petit.
                     Purement decoratif ici — le bouton du composer porte deja
                     l'annonce, un second role="status" la dirait deux fois. */
                  <span aria-hidden className="flex shrink-0 items-center text-muse">
                    <MockyLoader size={52} />
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-caption text-ink-muted">{briefSummary}</span>
                <span className="shrink-0 text-caption text-ink-faint">{t(briefOpen ? 'composer.briefHide' : 'composer.briefShow')}</span>
                <Icon
                  name="chevronDown"
                  size={16}
                  className={`shrink-0 text-ink-faint transition-transform ${briefOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {briefOpen && (
                <div className="mt-2 text-body-sm">
                  <MusePanel
                    config={museConfig}
                    onChange={updateMuse}
                    available={museAvail}
                    result={museResult}
                    images={museImages}
                    stage={museStage}
                    reads={museReads}
                    busy={busy}
                    onOpenLibrary={(tab) => {
                      // Back to images unless a tab was asked for. `libraryTab`
                      // is sticky so that "see it in Media" can land on the cut;
                      // leaving it there would make the ordinary Media button
                      // open on Motion ever after.
                      setLibraryTab(tab ?? 'images')
                      setShowLibrary(true)
                    }}
                    pinned={pinnedImages}
                    onUnpin={(hash) => setPinnedImages((arr) => arr.filter((p) => p.hash !== hash))}
                    onPinChange={setPinUse}
                    plateOn={musePlateOn}
                    imageError={museImageError}
                    imageErrorKind={museImageKind}
                    vision={museVision}
                    video={videoAvail}
                    motion={creativeFilmAvailable}
                    creative={ultraFilmAvailable}
                  />
                </div>
              )}
            </div>
          )}

          {/* The same order as the first composer (Welcome): WHAT is made, the
              request, HOW it is made, then the buttons. The options used to sit
              ABOVE the field as a row of bare capitalised words, and the
              buttons beside it squeezed the field on a narrow window. */}
          {!editing && (
            <div className={`mb-2 flex-wrap items-center gap-2 md:flex ${narrowOptions ? 'flex' : 'hidden'}`}>
              <span className="kicker">{t('project.format')}</span>
              <PresetPicker
                value={presetId}
                onChange={setPresetId}
                pageFormat={composerPage}
                onPageFormatChange={setPageFormatId}
                themeId={themeId}
                disabled={enhancer.running}
              />
              <ScreenThemePicker
                value={themeId}
                onChange={chooseTheme}
                // Down in the column, which starts under the top bar; up from
                // the floating bar, which sits at the bottom of the screen.
                placement={wide ? 'down' : 'up'}
                disabled={busy || enhancer.running}
                ignored={themeIgnored}
              />
              {/* Flat sheet or folded leaflet, for a type that folds and a size
                  that can take it (lib/folds.ts): a property of the format. */}
              {composerFolds.length > 0 && (
                <FoldControl
                  value={composerFold}
                  folds={composerFolds}
                  onChange={setFoldId}
                  className="composer-chip"
                />
              )}
            </div>
          )}

          <EnhanceNotice enhancer={enhancer} className="mb-2" />
          {/* What a brief that brings its own media changes, said BEFORE the
              run (decided with the user: the cost is shown before launch). */}
          {!editing && briefMediaHint && (
            <p className="mb-2 border border-line bg-raised px-3 py-2 text-body-sm text-ink-muted" role="status">
              {briefMediaHint}
            </p>
          )}
          {/* min-w-0: a textarea's automatic minimum size comes from `cols`
              (20 by default), which is wider than a 390px row. */}
          <textarea
            ref={composerField}
            rows={2}
            className="input min-w-0 resize-none md:min-h-[7.5rem]"
            placeholder={
              editing
                ? t(
                    selectedScreens.length === 1 ? 'project.composerEdit_one' : 'project.composerEdit_other',
                    { count: selectedScreens.length },
                  )
                : siteShots.length
                  ? t('project.sitePlaceholder')
                  : t('composer.placeholder')
            }
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={onComposerKey}
            onPaste={onComposerPaste}
            // The brief is being written INTO the field: a keystroke now would
            // be overwritten by the next chunk, or overwrite it.
            readOnly={enhancer.running}
            aria-busy={enhancer.running || undefined}
          />

          {/* The buttons, right under the field, as a message box has them: in
              the column the options below can scroll, and Generate must not
              scroll away with them. */}
          {/* Wraps rather than overflows: while a screen is written, Stop and a
              label like "Image du document…" joined Generate on a row the
              narrow column cannot hold, and the sheet cut them off. The right
              group then takes a line of its own (`flex-auto`: its basis is its
              content, so it wraps instead of squeezing), and the label shortens
              last, with the whole of it in the tooltip. */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
            {/* The fold of the sheet, below md only. */}
            <button
              type="button"
              aria-expanded={narrowOptions}
              onClick={() => setNarrowOptions((v) => !v)}
              className="composer-chip md:hidden"
            >
              <Icon name="settings" size={14} />
              {t('workspace.options')}
              <Icon name="chevronDown" size={12} className={`transition-transform ${narrowOptions ? 'rotate-180' : ''}`} />
            </button>
            {/* New screens only. An edit instruction must stay narrow — EDIT_RULES
                change only what is asked — and a 200-word brief would read as a
                redesign of the selected screens. */}
            {!editing ? (
              <PromptEnhanceButton
                enhancer={enhancer}
                onStart={startEnhance}
                disabled={busy || !prompt.trim()}
                disabledReason={enhanceBlocked}
                // While a screen is written, Stop and the loader's label join
                // Generate on this row, and the labelled sparkle no longer fits
                // the sheet's width: it slid under Stop. Disabled anyway then, so
                // its icon alone says enough.
                compact={busy}
              />
            ) : (
              <span />
            )}
            </div>
            <div className="flex min-w-0 flex-auto items-center justify-end gap-2">
              {/* While a screen is written — and while the film of a page already
                  given back is still being made, which is work in flight too. */}
              {(busy || filmPending.size > 0) && (
                <button
                  type="button"
                  className="btn-ghost flex shrink-0 items-center gap-1.5"
                  onClick={cancelGenerate}
                  title={t(busy ? 'project.stopTitle' : 'project.stopFilmTitle')}
                >
                  <Icon name="close" size={14} />
                  {t('composer.stop')}
                </button>
              )}
              <button
                type="button"
                className="btn-primary flex min-w-0 items-center gap-2"
                title={busy && busyLabel ? busyLabel : undefined}
                onClick={() => {
                  // On a phone the sheet folds so the screen being written shows.
                  if (phone) setSheetOpen(false)
                  void generate()
                }}
                // Screenshots are a request on their own for a new screen; an
                // edit still needs the words saying what to change.
                disabled={busy || enhancer.running || siteReading > 0 || (!prompt.trim() && (editing || !siteShots.length))}
              >
                {busy ? (
                  <>
                    {/* MockyLoader porte deja role="status" + aria-label : le texte
                        visible est masque aux lecteurs d'ecran pour que l'etat ne
                        soit pas annonce deux fois. Le libelle disparait sous sm. */}
                    <MockyLoader size={32} label={busyLabel} className="shrink-0" />
                    <span aria-hidden className="hidden min-w-0 truncate sm:inline">
                      {busyLabel}
                    </span>
                  </>
                ) : editing ? (
                  t('composer.update', { count: selectedScreens.length })
                ) : (
                  `${t('composer.generate')} ↵`
                )}
              </button>
            </div>
          </div>
          {busy && <MuseReads reads={museReads} className="mt-3" />}
          {/* HOW the screen is made, in three named groups of rows — what it
              follows, what helps write it, where its pictures come from. They
              were chips, and the column's line breaks decided where a group
              ended (see ComposerOptions). While EDITING only Muse and the
              screenshots remain: the rest decide what a new screen is. */}
          <div className={`mt-3 flex-col gap-3 border-t border-line-soft pt-3 md:flex ${narrowOptions ? 'flex' : 'hidden'}`}>
            {/* One direction per project, and this is the only way to change it
                from the composer: tick it, and THIS prompt writes the design
                every following screen will follow. Hidden while editing — an
                edit reworks what a direction produced, and letting it rewrite
                that direction would reattribute every other screen in the
                project to a document written for a change to one of them. */}
            {/* Which model writes, among those the administrator offers. For an
                edit as much as for a new screen. */}
            <ModelPicker models={textModels} onPick={textModels.pick} disabled={busy || enhancer.running} />
            {textModels.error && <p className="px-1 text-caption text-danger">{textModels.error}</p>}
            {/* Manual or Auto (lib/composerAuto.ts): only where a decision
                model is, and only for new screens; an edit keeps its own. */}
            {!editing && autoAvail && (
              <ComposerModeSwitch
                mode={composerMode}
                onChange={setComposerMode}
                labels={{
                  group: t('workspace.mode'),
                  manual: t('workspace.modeManual'),
                  auto: t('workspace.modeAuto'),
                  hint: t(autoMode ? 'workspace.modeAutoHint' : 'workspace.modeManualHint'),
                  manualTitle: t('workspace.modeManualTitle'),
                  autoTitle: t('workspace.modeAutoTitle'),
                }}
              />
            )}
            {/* What Auto decides, as rows that SAY what was decided. The
                switches they stand in for are Manual's and stay as they were. */}
            {!editing && autoMode && (
              <OptionGroup label={t('workspace.autoTile')}>
                {autoOffered.map((o) => {
                  const st = autoOptionStatus(autoLast, o, t)
                  return <OptionDecided key={o} icon={AUTO_OPTION_ICON[o]} label={t(AUTO_OPTION_LABEL[o])} status={st.status} on={st.on} title={st.title} />
                })}
              </OptionGroup>
            )}
            {!editing && (!autoMode || brandAvailable) && (
              <OptionGroup label={t('workspace.groupStyle')}>
                {!autoMode && (
                  <OptionToggle
                    icon="wand"
                    label={t('project.redesignChip')}
                    hint={t('workspace.hintRedesign')}
                    on={redesign}
                    onClick={() => setRedesign((v) => !v)}
                    title={t(redesign ? 'project.redesignOnTitle' : 'project.redesignTitle')}
                  />
                )}
                {/* Three directions side by side, before a screen: choosing one
                    writes the project's direction, nothing is generated. */}
                {!autoMode && (
                  <OptionAction icon="sparkle" label={t('directions.option')} hint={t('directions.optionHint')} onClick={() => setDirectionsOpen(true)} />
                )}
                {/* The account's brand, for this project (lib/brand.ts): offered
                    once a brand exists, remembered on the project. */}
                {brandAvailable && (
                  <OptionToggle
                    icon="star"
                    label={t('brand.toggle')}
                    hint={t('workspace.hintBrand')}
                    on={!!project.useBrand}
                    onClick={toggleBrand}
                    title={t(project.useBrand ? 'brand.toggleOnTitle' : 'brand.toggleOffTitle')}
                  />
                )}
                {/* Several brands: which one this project is in. */}
                {brandAvailable && project.useBrand && brands.length > 1 && (
                  <BrandPicker brands={brands.map((b) => ({ id: b.id, name: b.name || b.id }))} value={chosenBrandId} onChange={pickBrand} />
                )}
              </OptionGroup>
            )}
            <OptionGroup label={t('workspace.groupHelp')}>
              {/* "Schémas": a document's facts drawn as diagrams, on a type that
                  draws them only when asked. Auto decides it for itself. */}
              {!editing && !autoMode && (
                <OptionToggle
                  icon="grid"
                  label={t('composer.diagrams')}
                  hint={diagramsHint}
                  on={diagramsOffered ? diagramsOn : diagramsIncluded}
                  disabled={!diagramsOffered}
                  onClick={toggleDiagrams}
                  title={diagramsUnavailable || t(diagramsOn ? 'composer.diagramsOnTitle' : 'composer.diagramsOffTitle')}
                  action={diagramsAction}
                />
              )}
              {/* The project's rules (lib/rules.ts): for edits as much as for new screens. */}
              {onSetRules && (
                <OptionAction
                  icon="list"
                  label={t('rules.option')}
                  hint={t('rules.optionHint')}
                  status={ruleList(project.rules).length ? String(ruleList(project.rules).length) : undefined}
                  lit={ruleList(project.rules).length > 0}
                  onClick={() => setRulesOpen(true)}
                />
              )}
              {/* New screens only, like Motion Ultra: an edit keeps its screen's look. */}
              {!editing && !autoMode && onSetCreative && (
                <OptionToggle
                  icon="sparkle"
                  label={t('workspace.creative.toggle')}
                  hint={t('workspace.creative.hint')}
                  on={!!project.creative}
                  onClick={() => onSetCreative(!project.creative)}
                  title={t(project.creative ? 'workspace.creative.onTitle' : 'workspace.creative.offTitle')}
                />
              )}
              {/* No Libre switch since 2026-11-29: the model may always go
                  beyond the kits, if it wants (server/libre.js). */}
              {(editing || !autoMode) && (
                <OptionToggle
                  icon="muse"
                  label={t('muse.title')}
                  hint={t('workspace.hintMuse')}
                  on={museConfig.enabled}
                  onClick={toggleMuse}
                  sweep={museHint}
                  title={museHint ? t('project.museHint') : t('project.museToggle')}
                />
              )}
              {/* New screens only: an edit keeps the flow its screen already has. */}
              {!editing && !autoMode && (
                <OptionToggle
                  icon="cable"
                  label={t('flows.toggle')}
                  hint={t('workspace.hintFlows')}
                  on={flowsOn}
                  onClick={toggleFlows}
                  title={t(flowsOn ? 'flows.toggleOnTitle' : 'flows.toggleOffTitle')}
                />
              )}
            </OptionGroup>
            <OptionGroup label={t('workspace.groupPictures')}>
              {/* A document has a choice of its own, "Sans image" first, drawn
                  whenever a page format is active: it is where a paid picture is
                  decided, so no other condition may hide it
                  (lib/documentPictures.ts). */}
              {!editing && composerPage ? (
                <DocumentImageControl
                  value={docImagePick.value}
                  choices={docImagePick.choices}
                  onChange={docImagePick.onChange}
                  className="flex w-full justify-between px-2 py-1.5 text-body-sm"
                />
              ) : (
                !editing &&
                imagePick.available && (
                  <ImageSourceControl
                    value={imagePick.value}
                    choices={imagePick.choices}
                    onChange={imagePick.onChange}
                    className="flex w-full justify-between px-2 py-1.5 text-body-sm"
                  />
                )
              )}
              {/* Screenshots of an existing site. The same files also arrive by
                  paste into the field and by a drop anywhere on the composer;
                  the button is the one of the three a phone has. Shown while
                  editing too: there they are references, like the annotations. */}
              <SiteAttachButton
                onFiles={(files) => void addSiteFiles(files)}
                disabled={busy}
                size={16}
                labelled
                className={`${OPTION_ROW} text-body-sm font-medium ${siteShots.length ? 'text-ink [&>svg]:text-accent-ink' : 'text-ink-muted [&>svg]:text-ink-faint'}`}
              />
            </OptionGroup>
          </div>

        </div>
        {/* The foot of the column: the other things this workshop makes, and
            what was made last. Column only — on a phone the composer is a
            floating bar again and has no room for either. */}
        <div className="hidden shrink-0 border-t border-line-soft px-4 py-3 md:block">
          {!editing && (
            <>
              <OptionGroup label={t('workspace.alsoMake')}>
                <OptionAction
                  icon="formats"
                  label={t('workspace.alsoCampaign')}
                  hint={t('workspace.alsoCampaignHint')}
                  lit={showCampaign}
                  title={t('campaign.toolbarTitle')}
                  onClick={() => setRightSlot((sl) => toggleSlot(sl, 'campaign'))}
                />
                <OptionAction
                  icon="branch"
                  label={t('visuals.illustrate.also')}
                  hint={t('visuals.illustrate.alsoHint')}
                  lit={showIllustrate}
                  title={t('visuals.illustrate.toolbarTitle')}
                  onClick={() => setRightSlot((sl) => toggleSlot(sl, 'illustrate'))}
                />
                {/* A film is made from the media library, not from a screen —
                    which is why it lives here, with what this column makes, and
                    not in a screen's menu. "A film", because "Motion Ultra" is
                    also the name of the option above. */}
                <OptionAction
                  icon="film"
                  label={t('workspace.alsoFilm')}
                  hint={t('workspace.alsoFilmHint')}
                  lit={showVideoExport}
                  title={t('video.toolbarTitle')}
                  onClick={() => setShowVideoExport((v) => !v)}
                />
              </OptionGroup>
              <div className="mb-3" />
            </>
          )}
          <p className="kicker mb-1.5">{t('workspace.history')}</p>
          <ul className="space-y-0.5">
            {recentScreens.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  title={t('workspace.historyTitle')}
                  onClick={() => {
                    setSelectedIds([s.id])
                    setFocus({ screenId: s.id, nonce: Date.now() })
                  }}
                  className="flex w-full items-start gap-2 rounded-md px-1.5 py-1 text-left transition hover:bg-ink/5"
                >
                  <Icon name="history" size={14} className="mt-0.5 shrink-0 text-ink-faint" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body-sm text-ink">{s.name}</span>
                    <span className="block text-caption text-ink-faint">{timeAgo(s.createdAt)}</span>
                  </span>
                  {selectedIds.includes(s.id) && (
                    <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Target picker — the list behind the cable's "Choose from the list" */}
      {pendingLink?.list && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setPendingLink(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="link-target-title"
            className="w-full max-w-sm rounded-2xl border border-line bg-raised p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="kicker mb-1">{t('project.linkKicker')}</div>
            <h3 id="link-target-title" className="mb-1 text-lead text-ink">
              {pendingLink.info.label
                ? t('project.linkElement', { label: pendingLink.info.label })
                : t('project.thisElement')}{' '}
              → {t('project.linkQuestion')}
            </h3>
            <p className="measure mb-3 text-body-sm text-ink-muted">{t('project.linkHelp')}</p>
            <div className="max-h-72 space-y-1 overflow-auto">
              {/* The first screen takes the focus: the list is opened from the
                  cable's bar, which unmounts as it opens, and the focus fell
                  to <body> — a keyboard user then had to Tab through the whole
                  toolbar and every frame to reach a screen. */}
              {screens
                .filter((s) => s.id !== pendingLink.screenId)
                .map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    autoFocus={i === 0}
                    onClick={() => addHotspot(pendingLink.screenId, s.id)}
                    className="block w-full truncate rounded-lg border border-line-soft px-3 py-2 text-left text-body text-ink transition hover:border-accent hover:bg-ink/5 hover:text-accent-ink"
                  >
                    {s.name}
                  </button>
                ))}
              {screens.filter((s) => s.id !== pendingLink.screenId).length === 0 && (
                <p className="text-body-sm text-ink-faint">{t('project.linkNoOther')}</p>
              )}
            </div>
            <button
              type="button"
              autoFocus={screens.every((s) => s.id === pendingLink.screenId)}
              className="btn-ghost mt-3 w-full text-body-sm"
              onClick={() => setPendingLink(null)}
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}

      {/* What Shift or Ctrl has gathered in Modify mode. */}
      {pickedElements && !pendingModify && (
        <div className="absolute left-1/2 top-16 z-30 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-line bg-raised px-3 py-2 shadow-2xl">
          <span className="whitespace-nowrap text-body-sm text-ink">
            {t('project.selectionCount', { n: pickedElements.items.length })}
          </span>
          <span className="whitespace-nowrap text-body-sm text-ink-muted">{t('project.selectionMoveHint')}</span>
          <button
            type="button"
            className="btn-ghost text-body-sm"
            disabled={busy}
            onClick={() => {
              setPendingModify({
                screenId: pickedElements.screenId,
                info: { ...pickedElements.items[0], label: '' },
                group: pickedElements.items,
              })
              setModifyText('')
              setModifyLabelDraft('')
              setModifyHex('')
            }}
          >
            {t('project.selectionModify')}
          </button>
          <button
            type="button"
            className="btn-ghost text-body-sm text-danger"
            disabled={busy}
            onClick={() => removeElements(pickedElements.screenId, pickedElements.items)}
          >
            {t('project.removeElement')}
          </button>
          <button type="button" className="btn-ghost text-body-sm" onClick={() => setPickedElements(null)}>
            {t('common.cancel')}
          </button>
        </div>
      )}

      {pendingRemoval && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setPendingRemoval(null)}
        >
          <div className="w-full max-w-md rounded-2xl border border-line bg-raised p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-1 text-lead text-ink">{t('project.removeRepeatedTitle')}</h3>
            <p className="measure mb-3 text-body-sm text-ink-muted">
              {pendingRemoval.count
                ? t('project.removeRepeatedCount', { n: pendingRemoval.count })
                : t('project.removeRepeatedUnknown')}
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button type="button" className="btn-ghost text-body-sm" onClick={() => setPendingRemoval(null)}>
                {t('common.cancel')}
              </button>
              <button
                type="button"
                className="btn-ghost text-body-sm text-danger"
                onClick={() => commitCuts(pendingRemoval.screenId, pendingRemoval.code, pendingRemoval.cuts)}
              >
                {t('project.removeEverywhere')}
              </button>
              {pendingRemoval.item && (
                <button
                  type="button"
                  className="btn-primary text-body-sm"
                  onClick={() => commitCuts(pendingRemoval.screenId, pendingRemoval.code, pendingRemoval.item!)}
                >
                  {t('project.removeThisOne')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* No-code element editor (Modify mode) */}
      {pendingModify && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setPendingModify(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-line bg-raised p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="kicker mb-1 flex items-center gap-1.5">
              <Icon name="pencil" size={14} />
              {t('mode.modify')}
            </div>
            <h3 className="mb-1 text-lead text-ink">{t('project.element')}</h3>
            <div className="mb-3 text-body-sm text-ink-muted">
              <span>{t('project.selectedWord')} </span>
              <span className="rounded bg-accent/10 px-1.5 py-0.5 font-mono text-caption text-accent-ink">
                {pendingModify.group
                  ? t('project.selectionCount', { n: pendingModify.group.length })
                  : pendingModify.info.tag
                    ? `<${pendingModify.info.tag}>`
                    : t('project.elementWord')}
              </span>
              {pendingModify.info.label && (
                <span className="ml-1">
                  “<span className="text-ink">{pendingModify.info.label}</span>”
                </span>
              )}
              {pendingModify.info.className && !pendingModify.group && (
                <div
                  className="mt-1 truncate font-mono text-caption text-ink-faint"
                  title={pendingModify.info.className}
                >
                  .{pendingModify.info.className.split(' ').filter(Boolean).join(' .')}
                </div>
              )}
            </div>
            {pendingLocked ? (
              <>
                <Banner tone="info">{t('lock.lockedHere')}</Banner>
                <div className="mt-3 flex items-center justify-end gap-2">
                  <button type="button" className="btn-ghost text-body-sm" onClick={() => setPendingModify(null)}>
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    className="btn-primary text-body-sm"
                    disabled={busy}
                    onClick={() => void toggleLocks(pendingModify.screenId, pendingModify.group ?? [pendingModify.info], false)}
                  >
                    {t('lock.unlock')}
                  </button>
                </div>
              </>
            ) : (
            <>
            {/* Quick text edit — deterministic in-place swap when unambiguous */}
            {pendingModify.info.label && (
              <div className="mb-3">
                <label className="kicker mb-1 block">{t('project.text')}</label>
                <div className="flex gap-2">
                  <input
                    autoFocus
                    className="input flex-1"
                    value={modifyLabelDraft}
                    onChange={(e) => setModifyLabelDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        applyTextChange(pendingModify.screenId, pendingModify.info, modifyLabelDraft)
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn-primary shrink-0 text-body-sm"
                    disabled={busy || !modifyLabelDraft.trim() || modifyLabelDraft === pendingModify.info.label}
                    onClick={() => applyTextChange(pendingModify.screenId, pendingModify.info, modifyLabelDraft)}
                  >
                    {t('project.textUpdate')}
                  </button>
                </div>
              </div>
            )}

            {/* One-tap recolor */}
            <div className="mb-3">
              <label className="kicker mb-1 block">{t('project.recolor')}</label>

              {designColors.length > 0 && (
                <>
                  <div className="mb-1 text-caption text-ink-faint">{t('project.fromYourDesign')}</div>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {designColors.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        disabled={busy}
                        aria-label={t('project.recolorToHex', { name: c.label, hex: c.hex })}
                        title={`${c.label} · ${c.hex}`}
                        onClick={() => applyModify(pendingModify.screenId, pendingModify.info, recolorChange(c.hex))}
                        className="h-7 w-7 rounded-full border border-line-soft shadow-sm transition hover:scale-110 disabled:opacity-40"
                        style={{ background: c.hex }}
                      />
                    ))}
                  </div>
                  <div className="mb-1 text-caption text-ink-faint">{t('project.basics')}</div>
                </>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                {MODIFY_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    disabled={busy}
                    aria-label={t('project.recolorTo', { name: t(sw.nameKey) })}
                    title={t(sw.nameKey)}
                    onClick={() => applyModify(pendingModify.screenId, pendingModify.info, recolorChange(sw.hex))}
                    className="h-7 w-7 rounded-full border border-line-soft shadow-sm transition hover:scale-110 disabled:opacity-40"
                    style={{ background: sw.hex }}
                  />
                ))}
                {/* Custom hex */}
                <span className="mx-0.5 h-5 w-px bg-line-soft" />
                <span
                  className="h-7 w-7 shrink-0 rounded-full border border-line-soft shadow-sm"
                  style={{ background: HEX_RE.test(modifyHex.trim()) ? modifyHex.trim() : 'transparent' }}
                />
                <input
                  className="input h-7 w-[74px] px-2 font-mono text-body-sm"
                  aria-label={t('project.customHex')}
                  placeholder="#hex"
                  value={modifyHex}
                  onChange={(e) => setModifyHex(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && HEX_RE.test(modifyHex.trim())) {
                      e.preventDefault()
                      applyModify(pendingModify.screenId, pendingModify.info, recolorChange(modifyHex.trim()))
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={busy || !HEX_RE.test(modifyHex.trim())}
                  title={t('project.applyHex')}
                  onClick={() => applyModify(pendingModify.screenId, pendingModify.info, recolorChange(modifyHex.trim()))}
                  className="rounded-md border border-line-soft px-2 py-1 text-body-sm text-ink transition hover:border-line disabled:opacity-40"
                >
                  {t('project.go')}
                </button>
              </div>
            </div>

            {/* A reusable block: this element saved on its own, or another one put after it. */}
            {!(pendingModify.group && pendingModify.group.length > 1) && (
              <div className="mb-3">
                <label className="kicker mb-1 block">{t('blocks.title')}</label>
                {pendingInstance && (() => {
                  const b = blocks?.find((x) => x.id === pendingInstance.blockId)
                  return (
                    <p className="mb-1 text-caption text-ink-muted">
                      {b ? t('blocks.instanceOf', { name: b.name }) : t('blocks.instanceMissing')}
                      {b && b.rev !== pendingInstance.rev ? ` ${t('blocks.instanceBehind')}` : ''}
                    </p>
                  )
                })()}
                <div className="flex flex-wrap gap-1.5">
                  {pendingInstance && blocks?.some((b) => b.id === pendingInstance.blockId) ? (
                    <>
                      <button
                        type="button"
                        className="rounded-md border border-line-soft px-2 py-1 text-body-sm text-ink transition hover:border-line disabled:opacity-40"
                        disabled={busy}
                        onClick={() => void saveIntoBlock(pendingModify.screenId, pendingModify.info)}
                      >
                        {t('blocks.saveInto')}
                      </button>
                      {blocks.find((b) => b.id === pendingInstance.blockId)?.rev !== pendingInstance.rev && (
                        <button
                          type="button"
                          className="rounded-md border border-line-soft px-2 py-1 text-body-sm text-ink transition hover:border-line disabled:opacity-40"
                          disabled={busy}
                          onClick={() => void refreshHere(pendingModify.screenId, pendingInstance)}
                        >
                          {t('blocks.refreshHere')}
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      className="rounded-md border border-line-soft px-2 py-1 text-body-sm text-ink transition hover:border-line disabled:opacity-40"
                      disabled={busy}
                      onClick={() => void startSaveBlock(pendingModify.screenId, pendingModify.info)}
                    >
                      {t('blocks.save')}
                    </button>
                  )}
                  <button
                    type="button"
                    className="rounded-md border border-line-soft px-2 py-1 text-body-sm text-ink transition hover:border-line disabled:opacity-40"
                    disabled={busy}
                    onClick={() => {
                      setBlockInsert({ screenId: pendingModify.screenId, chain: pendingModify.info.source })
                      setPendingModify(null)
                    }}
                  >
                    {t('blocks.insertHere')}
                  </button>
                </div>
              </div>
            )}

            {/* Free-form change */}
            <label className="kicker mb-1 block">{t('project.orDescribe')}</label>
            <textarea
              rows={2}
              className="input min-h-[52px] resize-none"
              placeholder={t('project.modifyPlaceholder')}
              value={modifyText}
              onChange={(e) => setModifyText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault()
                  applyModify(pendingModify.screenId, pendingModify.info, modifyText)
                }
              }}
            />
            <div className="mt-3 flex items-center justify-end gap-2">
              {/* The one change here that needs no model at all. */}
              <button
                type="button"
                className="btn-ghost mr-auto text-body-sm text-danger"
                disabled={busy}
                onClick={() => removeElements(pendingModify.screenId, pendingModify.group ?? [pendingModify.info])}
              >
                {t('project.removeElement')}
              </button>
              <button
                type="button"
                className="btn-ghost text-body-sm"
                disabled={busy || pendingLocked === null}
                title={t('lock.lockHint')}
                onClick={() => void toggleLocks(pendingModify.screenId, pendingModify.group ?? [pendingModify.info], true)}
              >
                {t('lock.lock')}
              </button>
              <button type="button" className="btn-ghost text-body-sm" onClick={() => setPendingModify(null)}>
                {t('common.cancel')}
              </button>
              <button
                type="button"
                className="btn-primary text-body-sm"
                disabled={busy || !modifyText.trim()}
                onClick={() => applyModify(pendingModify.screenId, pendingModify.info, modifyText)}
              >
                {t('project.applyChange')}
              </button>
            </div>
            <p className="measure mt-2 text-caption text-ink-faint">{t('project.modifyNote')}</p>
            </>
            )}
          </div>
        </div>
      )}

      {proposals && (
        <ProposedLinks
          items={proposals.items}
          screens={screens}
          onApply={(accepted) => applyProposals(proposals.screenId, accepted)}
          onClose={() => setProposals(null)}
        />
      )}

      {demoStartId && (
        <DemoPlayer
          screens={screens}
          startId={demoStartId}
          onExit={() => setDemoStartId(null)}
          scenarios={project.scenarios}
          onSaveScenarios={onSetScenarios}
        />
      )}

      {/* A document's download: PDF with fillable fields, slides, pictures. */}
      {(() => {
        const doc = downloadDocId ? screens.find((x) => x.id === downloadDocId && x.page) : undefined
        return doc ? (
          <DocumentDownloadDialog
            screen={doc}
            onClose={() => setDownloadDocId(null)}
            onSend={() => {
              setDownloadDocId(null)
              setSendFor(doc.id)
            }}
            onFit={
              busy
                ? undefined
                : () => {
                    setDownloadDocId(null)
                    void fitDocument(doc.id)
                  }
            }
          />
        ) : null
      })()}

      {/* An export sent to another application instead of downloaded. */}
      {sendFor &&
        (() => {
          if (sendFor === SEND_PROJECT) {
            const appScreens = screens.filter((s) => !s.page)
            return (
              <SendDialog
                name={project.name}
                projectName={project.name}
                formats={EXPORT_TARGETS.map(([stack, labelKey]) => ({
                  id: stack,
                  label: `${t(labelKey)} (.zip)`,
                  make: () => buildZip(appScreens, zipOptions(stack)),
                }))}
                onClose={() => setSendFor(null)}
              />
            )
          }
          const s = screens.find((x) => x.id === sendFor)
          return s ? (
            <SendDialog
              key={s.id}
              name={s.name}
              projectName={project.name}
              formats={sendFormatsFor(s, t)}
              pictures={(signal) => sendPictures(s, signal)}
              network={networkFor(s)}
              onClose={() => setSendFor(null)}
            />
          ) : null
        })()}

      {responsiveFor &&
        (() => {
          const s = screens.find((x) => x.id === responsiveFor)
          if (!s) return null
          return (
            <ResponsiveCompare
              screen={s}
              busy={busy}
              onCorrect={(code, findings, signal) => correctResponsive(s.id, code, findings, signal)}
              onApply={(codeAtStart, code) => applyResponsive(s.id, codeAtStart, code)}
              onClose={() => setResponsiveFor(null)}
            />
          )
        })()}

      {/* Per-screen context menu (right-click or ⋯) */}
      {menu &&
        (() => {
          const s = screens.find((x) => x.id === menu.screenId)
          if (!s) return null
          const close = () => setMenu(null)
          const isRef = project.referenceScreenId === s.id
          return (
            <>
              <div
                className="fixed inset-0 z-50"
                onClick={close}
                onContextMenu={(e) => {
                  e.preventDefault()
                  close()
                }}
              />
              <ContextMenuShell x={menu.x} y={menu.y}>
                {/* Three groups, in the order a person reaches for them: what
                    CHANGES the screen, then what LEAVES with it, then
                    housekeeping. It was one flat list of twenty-odd entries in
                    the order they were added, with three exports scattered
                    among renaming and pinning. The groups carry no title — the
                    rule between them is enough, as in the reference menu. */}
                {(() => {
                  const writing = generatingIds.has(s.id) || regeneratingIds.has(s.id)
                  const unexportable = busy || !s.code.trim() || writing
                  // The pill on the frame: the export rows alone.
                  if (menu.only === 'export')
                    return (
                      <>
                        <MenuItem icon="image" label={t('project.webExportPng')} disabled={unexportable} onClick={() => { close(); void exportWeb(s.id, 'png') }} />
                        <MenuItem icon="download" label={t('project.webExportPptx')} disabled={unexportable} onClick={() => { close(); void exportWeb(s.id, 'pptx') }} />
                        <MenuItem icon="code" label={t('canvas.download')} onClick={() => { close(); downloadTsx(s) }} />
                        <MenuItem icon="upload" label={t('send.menu')} disabled={unexportable} onClick={() => { close(); setSendFor(s.id) }} />
                      </>
                    )
                  return (
                    <>
                      {/* Editing a screen is selecting it: the composer turns to it. */}
                      <MenuItem
                        icon="comment"
                        label={t('project.menuEditMessage')}
                        hint="↵"
                        disabled={busy}
                        onClick={() => {
                          close()
                          setSelectedIds([s.id])
                          requestAnimationFrame(() => composerField.current?.focus())
                        }}
                      />
                      <MenuItem icon="sparkle" label={t('project.polish')} disabled={busy} onClick={() => { close(); polishScreen(s.id) }} />
                      <MenuItem icon="refresh" label={t('project.regenerate')} disabled={busy} onClick={() => { close(); regenerate(s.id) }} />
                      <MenuItem icon="library" label={t('project.changeImages')} onClick={() => { close(); setImagesForScreen(s.id) }} />
                      <MenuItem icon="crop" label={t('frames.menu')} onClick={() => { close(); setFramesForScreen(s.id) }} />
                      {/* Only where there is a visual to switch: the menu is long enough. */}
                      {s.code.includes('<Visual') && (
                        <MenuItem icon="branch" label={t('visuals.menu')} disabled={busy} onClick={() => { close(); setVisualForScreen(s.id) }} />
                      )}
                      <MenuItem icon="translate" label={t('translate.menu')} disabled={busy || !s.code.trim()} onClick={() => { close(); setTranslateFor(s.id) }} />
                      <MenuItem icon="list" label={t('fill.menu')} disabled={busy || !s.code.trim()} onClick={() => { close(); setFillFor(s.id) }} />
                      <MenuItem icon="template" label={t('blocks.insertMenu')} disabled={busy || !s.code.trim()} onClick={() => { close(); setBlockInsert({ screenId: s.id }) }} />
                      {/* A web screen only: a document's width is its paper's. */}
                      {!s.page && (
                        <MenuItem icon="phone" label={t('responsive.menu')} disabled={busy || !s.code.trim() || writing} onClick={() => { close(); setResponsiveFor(s.id) }} />
                      )}
                      {/* A page does not move: animations mean nothing on a document. */}
                      {!s.page && (
                        <SubMenu icon="pulse" label={t('project.menuAnimations')}>
                          <MenuLabel>{t('project.addAnimations')}</MenuLabel>
                          {ANIMATION_LEVELS.map((lvl) => (
                            <MenuItem
                              key={lvl}
                              icon="plus"
                              label={t(ANIMATION_LEVEL_KEYS[lvl])}
                              disabled={busy || !s.code.trim()}
                              onClick={() => { close(); addAnimations(s.id, lvl) }}
                            />
                          ))}
                          <MenuRule />
                          {/* Whether this screen PLAYS its animations — distinct
                              from adding them, which rewrites the code. Both
                              states are listed and the current one is checked: a
                              single item that changed wording never showed which
                              state you were on. */}
                          <MenuLabel>{t('project.playAnimations')}</MenuLabel>
                          {(
                            [
                              [undefined, 'project.playOn'],
                              [false, 'project.playOff'],
                            ] as const
                          ).map(([value, labelKey]) => (
                            <MenuItem
                              key={String(value)}
                              icon="play"
                              label={t(labelKey)}
                              checked={value === false ? s.animations === false : s.animations !== false}
                              onClick={() => { close(); onUpdateScreen(s.id, { animations: value }) }}
                            />
                          ))}
                        </SubMenu>
                      )}
                      {/* A web screen only: a document's Parcours is its
                          sequence of pages, chosen when it is made. */}
                      {!s.page && (
                        <MenuItem
                          icon="branch"
                          label={t('flows.fromScreenMenu')}
                          disabled={busy || !s.code.trim() || writing}
                          onClick={() => { close(); setFlowCountFor(s.id) }}
                        />
                      )}
                      {/* Only on a screen that carries a film: the one place a
                          film made at the first prompt can still be changed rather
                          than replaced. Making a NEW film stays in the toolbar: a
                          cut is made from the media library and reads no screen. */}
                      {s.attachedMedia?.kind === 'film' && (
                        <MenuItem icon="film" label={t('project.motionRevise')} disabled={busy} onClick={() => { close(); setReviseFilmScreenId(s.id) }} />
                      )}
                      {/* A document only: pages are what a fit is measured against. */}
                      {s.page && (
                        <MenuItem
                          icon="fit"
                          label={t('project.docFit')}
                          disabled={busy || !s.code.trim() || writing}
                          onClick={() => { close(); void fitDocument(s.id) }}
                        />
                      )}
                      {s.previousCode && (
                        <MenuItem icon="undo" label={t('common.revert')} onClick={() => { close(); onRevertScreen(s.id) }} />
                      )}

                      <MenuRule />
                      {/* Every way a screen leaves Mocky, in one place. */}
                      <SubMenu icon="download" label={t('project.menuExport')}>
                        {s.page ? (
                          <MenuItem
                            icon="download"
                            label={t('project.docDownload')}
                            // As the pill on the frame: a document still being
                            // written would export half a page.
                            disabled={!s.code.trim() || writing}
                            onClick={() => { close(); setDownloadDocId(s.id) }}
                          />
                        ) : (
                          <>
                            {/* The whole page as a picture, or cut into slides
                                (lib/docExport/web.ts). */}
                            <MenuItem
                              icon="image"
                              label={t('project.webExportPng')}
                              disabled={unexportable}
                              onClick={() => { close(); void exportWeb(s.id, 'png') }}
                            />
                            <MenuItem
                              icon="download"
                              label={t('project.webExportPptx')}
                              disabled={unexportable}
                              onClick={() => { close(); void exportWeb(s.id, 'pptx') }}
                            />
                          </>
                        )}
                        <MenuItem icon="code" label={t('canvas.download')} onClick={() => { close(); downloadTsx(s) }} />
                        <MenuItem icon="upload" label={t('send.menu')} disabled={unexportable} onClick={() => { close(); setSendFor(s.id) }} />
                      </SubMenu>
                      <MenuItem icon="link" label={t('share.menu')} onClick={() => { close(); setShareScreenId(s.id) }} />

                      <MenuRule />
                      <MenuItem
                        icon="pencil"
                        label={t('canvas.rename')}
                        onClick={() => {
                          close()
                          const n = window.prompt(t('project.screenNamePrompt'), s.name)
                          if (n && n.trim()) onUpdateScreen(s.id, { name: n.trim() })
                        }}
                      />
                      <MenuItem icon="copy" label={t('canvas.duplicate')} onClick={() => { close(); duplicateScreen(s) }} />
                      <MenuItem
                        icon="note"
                        label={s.userNotes?.length ? t('notes.menuCount', { count: s.userNotes.length }) : t('notes.menu')}
                        onClick={() => { close(); setNotesScreenId(s.id) }}
                      />
                      <MenuItem icon="history" label={t('versions.screenMenu')} onClick={() => { close(); setHistoryScreenId(s.id) }} />
                      {/* A document's size is its page format: the viewport
                          formats mean nothing for it. */}
                      {!s.page && (
                        <SubMenu icon="phone" label={t('project.displayFormat')}>
                          {([
                            ['mobile', 'project.formatMobile'],
                            ['tablet', 'project.formatTablet'],
                            ['desktop', 'project.formatDesktop'],
                            ['full', 'project.formatFull'],
                          ] as [ViewportFormat, string][]).map(([f, labelKey]) => (
                            <MenuItem
                              key={f}
                              icon={f === 'full' ? 'fit' : 'phone'}
                              label={f === 'full' ? t('project.formatFullTitle') : t(labelKey)}
                              onClick={() => { close(); setFormat(s.id, f) }}
                            />
                          ))}
                        </SubMenu>
                      )}
                      <SubMenu icon="wand" label={t('project.menuDesign')}>
                        <MenuItem
                          icon="refresh"
                          label={t(derivingDesignId === s.id ? 'project.deriveDesignBusy' : 'project.refreshDesign')}
                          onClick={() => { close(); refreshDesignFrom(s) }}
                        />
                        <MenuItem
                          icon="wand"
                          label={t(derivingDesignId === s.id ? 'project.deriveDesignBusy' : 'project.deriveDesign')}
                          onClick={() => { close(); deriveDesignFrom(s) }}
                        />
                        <MenuItem icon="pencil" label={t('project.editDesign')} onClick={() => { close(); onOpenDesign() }} />
                        {/* Not offered on a document: its chrome is <Doc>/<Page>,
                            which an app screen has no kit for, and `pickReference`
                            passes a pinned document over anyway. Still there to
                            UNPIN one. */}
                        {(!s.page || isRef) && (
                          <MenuItem
                            icon="pin"
                            label={t(isRef ? 'project.unpinReference' : 'project.pinReference')}
                            onClick={() => { close(); onSetReference(isRef ? null : s.id) }}
                          />
                        )}
                      </SubMenu>
                      <MenuItem icon="code" label={t('project.showCode')} onClick={() => { close(); setCodeScreen(s) }} />
                      {/* The request that made it: a popover on the frame's label
                          before the label lost its buttons. */}
                      <MenuItem icon="comment" label={t('canvas.showPrompt')} onClick={() => { close(); setPromptScreenId(s.id) }} />

                      <MenuRule />
                      <MenuItem
                        icon="trash"
                        label={t('canvas.delete')}
                        danger
                        onClick={() => {
                          close()
                          if (confirm(t('project.deleteScreenConfirm'))) {
                            onRemoveScreen(s.id)
                            setSelectedIds((ids) => ids.filter((i) => i !== s.id))
                          }
                        }}
                      />
                    </>
                  )
                })()}
              </ContextMenuShell>
            </>
          )
        })()}

      {flowCountFor && (() => {
        const sc = screens.find((x) => x.id === flowCountFor)
        if (!sc) return null
        return (
          <FlowCountDialog
            screenName={sc.name}
            onClose={() => setFlowCountFor(null)}
            onGenerate={(count) => {
              setFlowCountFor(null)
              void generateFlowFrom(sc.id, count)
            }}
          />
        )
      })()}

      {/* Code viewer modal */}
      {/* The recorded design, full size. At canvas zoom the card beside a frame
          is a postage stamp; this is where you actually judge it — and decide
          whether it is worth keeping under a name. */}
      {inspectDesignId &&
        (() => {
          const sc = screens.find((x) => x.id === inspectDesignId)
          const md = sc?.design?.trim()
          if (!sc || !md) return null
          const designTitle =
            extractProductName(md) || project.productName || (/^#\s*Design Dossier/im.test(md) ? t('muse.dossier') : 'DESIGN.md')
          // Wide, because this window is a document rather than a dialog. At
          // `lg` (768px) six sections in two columns produced ribbons of text
          // four words across and a page that scrolled forever; the Forbidden
          // list alone runs to twenty-odd entries.
          return (
            <Modal title={sc.name || 'DESIGN.md'} size="full" onClose={() => setInspectDesignId(null)}>
              {/* The document, read as a specification rather than glanced at
                  as a thumbnail. The canvas card keeps the thumbnail — it is
                  128px wide at the default zoom and a six-section sheet would
                  be illegible there — and this window, which that card already
                  opens on click, is where the document is actually judged.

                  The modal HEADER keeps the screen's name: "the design recorded
                  for this screen" is what this window is about. The wordmark
                  inside the sheet is a different claim — what the product is
                  called — so it must not be the sentence someone typed to get
                  one screen of it. */}
              <DesignViews
                markdown={md}
                title={designTitle}
                spec={
                  <DesignSpecSheet
                    markdown={md}
                    title={designTitle}
                    density="full"
                    columns={3}
                    saveLabel={t('design.spec.saveAndApply')}
                    // Saving does BOTH, and the label says so.
                    //
                    // Writing only to `screen.design` would be the tidy answer —
                    // that field is the record of what this screen was generated
                    // from — but it would also be a button that appears to do
                    // nothing: the next generation reads the project's direction,
                    // not a screen's record, so an edit saved there would sit
                    // unused until someone found "Reprendre ce design". Editing a
                    // design system is something you do in order to use it.
                    onSave={(next: string) => {
                      onUpdateScreen(sc.id, { design: next })
                      onSetDesign(next)
                      setInspectDesignId(null)
                    }}
                  />
                }
              />
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="primary" onClick={() => { applyScreenDesign(sc.id); setInspectDesignId(null) }}>
                  <Icon name="check" size={16} />
                  {t('canvas.applyDesign')}
                </Button>
                <Button variant="ghost" onClick={() => { setSaveDesignFrom(sc); setInspectDesignId(null) }}>
                  <Icon name="plus" size={16} />
                  {t('design.saveAs')}
                </Button>
              </div>
              {/* The document itself, because a palette is not a design system
                  and the difference is in the words. */}
              <pre className="mt-4 max-h-72 overflow-auto border border-line-soft bg-ink/5 p-3 text-body-sm text-ink-muted">
                {md}
              </pre>
            </Modal>
          )
        })()}

      {saveDesignFrom && (
        <SaveDesignDialog
          markdown={saveDesignFrom.design || ''}
          suggestedName={saveDesignFrom.name}
          origin={/^#\s*Design Dossier/im.test(saveDesignFrom.design || '') ? 'muse' : 'screen'}
          onClose={() => setSaveDesignFrom(null)}
          onSaved={() => setSaveDesignFrom(null)}
        />
      )}

      {/* Resolved by id, like the code viewer: a screen deleted while the
          dialog is open closes it rather than leaving a ghost. */}
      {/* Resolved by id for the same reason: the dialog always edits the
          screen as it is now, not a snapshot taken when it opened. */}
      {notesScreenId &&
        (() => {
          const sc = screens.find((x) => x.id === notesScreenId)
          if (!sc) return null
          return (
            <ScreenNotesDialog
              screen={sc}
              onChange={(userNotes) => onUpdateScreen(sc.id, { userNotes })}
              onClose={() => setNotesScreenId(null)}
            />
          )
        })()}

      {historyScreenId &&
        (() => {
          const sc = screens.find((x) => x.id === historyScreenId)
          if (!sc) return null
          return (
            <ScreenHistoryDialog
              api={versions}
              screen={sc}
              busy={busy || generatingIds.has(sc.id) || regeneratingIds.has(sc.id) || fixingIds.has(sc.id)}
              onCompare={(versionId) => {
                setHistoryScreenId(null)
                setCompare({ left: { kind: 'current' }, right: { kind: 'version', id: versionId }, screenId: sc.id })
              }}
              onClose={() => setHistoryScreenId(null)}
            />
          )
        })()}

      {compare && (
        <VersionCompare
          api={versions}
          project={project}
          left={compare.left}
          right={compare.right}
          initialScreenId={compare.screenId}
          busy={busy || generatingIds.size > 0 || regeneratingIds.size > 0 || fixingIds.size > 0}
          onClose={() => setCompare(null)}
        />
      )}

      {promptScreenId &&
        (() => {
          const sc = screens.find((x) => x.id === promptScreenId)
          if (!sc) return null
          return (
            <Modal title={t('canvas.originalPrompt')} onClose={() => setPromptScreenId(null)}>
              <p className="kicker mb-2 truncate">{sc.name}</p>
              <p className="whitespace-pre-wrap break-words text-body text-ink-muted">{sc.prompt || t('canvas.noPrompt')}</p>
              {sc.prompt && (
                <div className="mt-4">
                  <Button variant="ghost" size="sm" onClick={() => navigator.clipboard?.writeText(sc.prompt)}>
                    <Icon name="copy" size={15} />
                    {t('canvas.copyPrompt')}
                  </Button>
                </div>
              )}
            </Modal>
          )
        })()}

      {shareScreenId &&
        (() => {
          const sc = screens.find((x) => x.id === shareScreenId)
          if (!sc) return null
          return <ShareDialog screen={sc} onClose={() => setShareScreenId(null)} />
        })()}

      {codeScreen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setCodeScreen(null)}
        >
          <div
            className="flex h-[80vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-line bg-raised shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <span className="min-w-0">
                <span className="kicker block">{t('project.codeKicker')}</span>
                <span className="block truncate text-body text-ink">{codeScreen.name}</span>
              </span>
              <IconButton label={t('project.closeCode')} variant="quiet" onClick={() => setCodeScreen(null)}>
                <Icon name="close" size={18} />
              </IconButton>
            </div>
            <div className="min-h-0 flex-1">
              <CodeView code={codeScreen.code} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * The screen context menu's frame: as wide as its longest item, and always on
 * screen.
 *
 * It was a fixed `w-60` (240px) with `truncate` on every label, so the longer
 * entries — "Voir la demande qui a créé cet écran", "Faire de cet écran mon
 * DESIGN.md" — were cut off mid-word and you had to guess what they did. The
 * width now follows the content between a floor and a ceiling.
 *
 * The position used to be clamped against two hard-coded numbers (250 and 400)
 * that matched neither the real width nor the real height, so the menu could
 * still open partly off the bottom of the window. It is measured after mount
 * instead — the only way to know, since the height depends on which items the
 * screen actually offers.
 */
function ContextMenuShell({ x, y, children }: { x: number; y: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ left: x, top: y })
  /** Which way it grew, so the animation grows the same way. */
  const [flipped, setFlipped] = useState(false)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const { width, height } = el.getBoundingClientRect()
    const M = 8 // keep a hair of breathing room against the window edge
    // Flip above the pointer when there is more room there than below — what a
    // menu near the bottom edge is expected to do.
    const goesUp = y + height + M > window.innerHeight && y - height - M > 0
    setFlipped(goesUp)
    setPos({
      left: Math.max(M, Math.min(x, window.innerWidth - width - M)),
      top: goesUp ? Math.max(M, y - height) : Math.max(M, Math.min(y, window.innerHeight - height - M)),
    })
  }, [x, y])

  return (
    <div
      ref={ref}
      className="menu-in fixed z-50 w-max min-w-[15rem] max-w-[min(24rem,calc(100vw-1rem))] rounded-lg border border-line bg-raised p-1 text-body-sm text-ink shadow-2xl"
      style={{
        left: pos.left,
        top: pos.top,
        // Grow from the corner nearest the cursor. A menu that opened upward
        // but animated downward would point away from the click that summoned
        // it, which reads worse than no animation.
        transformOrigin: flipped ? 'bottom left' : 'top left',
      }}
    >
      {children}
    </div>
  )
}

/** One row of a menu: the reference's 31px row, rounded inside the shell. */
const MENU_ROW =
  'flex min-h-8 w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left transition disabled:opacity-40'

/** Copies of blocks the library has moved past, offered an update in one click. */
interface BlockOffer {
  /** `open`: found when the project opened; `updated`: a block was just changed from here. */
  reason: 'open' | 'updated'
  name?: string
  blocks: Block[]
  targets: { projectId: string; screenId: string }[]
  /** How many of the targets are in other projects. */
  elsewhere: number
  /** Copies changed by hand, whose changes the update replaces. */
  edited: number
}

function MenuItem({
  icon,
  label,
  onClick,
  danger,
  disabled,
  hint,
  checked,
}: {
  icon: IconName
  label: string
  onClick: () => void
  danger?: boolean
  disabled?: boolean
  /** A shortcut or a symbol, set faint at the end of the row. */
  hint?: string
  /** Marks the current state among siblings (a radio-like choice). */
  checked?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      role={checked === undefined ? undefined : 'menuitemradio'}
      aria-checked={checked}
      className={`${MENU_ROW} ${
        danger ? 'text-danger hover:bg-danger/10' : checked ? 'bg-selected text-on-selected' : 'hover:bg-ink/5'
      }`}
    >
      {/* shrink-0 so a long label never squeezes the icon into a sliver. */}
      <Icon name={icon} size={15} className={`shrink-0 ${checked || danger ? '' : 'text-ink-muted'}`} />
      {/* No `truncate`: the frame sizes to the content, so cutting the label
          was hiding text that had room to be read. */}
      <span className="whitespace-nowrap">{label}</span>
      {checked && <Icon name="check" size={14} className="ml-auto shrink-0" />}
      {hint && !checked && <span className="ml-auto pl-3 text-caption text-ink-faint">{hint}</span>}
    </button>
  )
}

/** A rule between two groups of a menu. */
function MenuRule() {
  return <div className="mx-1 my-1 border-t border-line-soft" />
}

/** A small label above the rows it names, inside a submenu. */
function MenuLabel({ children }: { children: React.ReactNode }) {
  return <div className="kicker px-2.5 pb-1 pt-1.5">{children}</div>
}

/**
 * A row that opens a second panel beside the menu — "Animations ›",
 * "Exporter ›". Hover opens it, the way every desktop menu works; so do a click
 * and → for a keyboard or a touch screen, where there is no hover.
 *
 * The panel opens to the right unless that would cross the window, then to the
 * left, and it is lifted when it would run off the bottom. Both are measured
 * after it mounts — its height depends on what the screen offers. It sits in a
 * transparent gutter rather than behind a margin, so the pointer crossing from
 * the row to the panel never leaves the submenu and closes it.
 */
function SubMenu({
  icon,
  label,
  children,
  disabled,
}: {
  icon: IconName
  label: string
  children: React.ReactNode
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [side, setSide] = useState<'right' | 'left'>('right')
  const [lift, setLift] = useState(0)
  const row = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!open || !row.current || !panel.current) return
    const r = row.current.getBoundingClientRect()
    const p = panel.current.getBoundingClientRect()
    const M = 8
    setSide(r.right + p.width + M > window.innerWidth && r.left - p.width - M > 0 ? 'left' : 'right')
    setLift(Math.max(0, r.top + p.height + M - window.innerHeight))
  }, [open])

  return (
    <div
      ref={row}
      className="relative"
      onMouseEnter={() => !disabled && setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') setOpen(true)
          if (e.key === 'ArrowLeft') setOpen(false)
        }}
        className={`${MENU_ROW} ${open ? 'bg-ink/5' : 'hover:bg-ink/5'}`}
      >
        <Icon name={icon} size={15} className="shrink-0 text-ink-muted" />
        <span className="whitespace-nowrap">{label}</span>
        <Icon name="chevronRight" size={14} className="ml-auto shrink-0 text-ink-faint" />
      </button>
      {open && (
        <div
          className={`absolute z-50 ${side === 'right' ? 'left-full pl-1.5' : 'right-full pr-1.5'}`}
          style={{ top: -5 - lift }}
        >
          <div
            ref={panel}
            role="menu"
            className="w-max min-w-[12rem] rounded-lg border border-line bg-raised p-1 shadow-2xl"
          >
            {children}
          </div>
        </div>
      )}
    </div>
  )
}
