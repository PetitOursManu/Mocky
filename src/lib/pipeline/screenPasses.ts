/**
 * The passes on a screen that already exists — an edit, a polish, an
 * accessibility correction — as functions, so the composer and the MCP runner
 * run the same code (X5), the way `runNewScreen` is shared for a new screen.
 *
 * Only the model-facing core lives here: which capabilities a pass may use,
 * which system turn it gets, which loop steers it, what it hands back. The
 * write-back stays with the caller, because the conventions around it differ
 * by caller and are the caller's to keep — ProjectView streams an edit into the
 * live screen and re-checks `codeAtStart` against concurrent writers; the
 * runner holds a working copy and writes it once.
 *
 * The three passes stay three (CLAUDE.md, "four independent correction
 * passes"): each function calls one prompt, never a mix of them.
 */
import { auditFixComponent, editComponent, polishComponent, writeNewDirection, type GeneratedComponent } from '../generate'
import { capabilitiesFor, resolveCapabilities, selectCapabilities } from '../capabilities/select'
import { documentPipeline, hintForScreen, thumbFrame } from '../documentMode'
import { renderedFindings } from '../renderedChecks'
import { lookAtScreen, videosLost, type Look, type NotSeen } from '../visualCheck'
import { characterSection } from '../characters'
import { VISUALS_CAP, VISUAL_EDIT_SECTION, VISUAL_PLAY_ON_PAGE_SECTION, VISUAL_PLAY_SECTION, VISUAL_RESTYLE_SECTION, requestAsksForPlay, requestAsksForVisual } from '../visuals/families'
import { checkVisualPlay } from '../visuals/check'
import type { PlayIssue } from '../visuals/play'
import { stillDocumentSection, webOnlyAsked, type UsageSubject } from '../visuals/usage'
import { FIGURE_CAP, drawsFigure, figureSection, requestAsksForFigure } from '../figures'
import { keepVisualsOnRestyle } from '../visuals/read'
import { buildDesignPreamble } from '../design'
import { checkQuality, enforceableFindings, type QualityFinding } from '../quality'
import { auditScreen } from '../audit'
import { runPolishLoop, type PolishOutcome, type PolishReport } from '../polish'
import { ultraLoss } from '../ultra/check'
import { isLibre, libreLoss, type LibreLoss } from '../libre'
import type { ScreenQuality, Screen } from '../project'
import type { Settings } from '../settings'
import { joinSystem } from './newScreen'
import { interactLoss, type InteractLoss } from '../briefCheck'
import { restyleIntent } from '../redirection'

/**
 * The capabilities a pass on this screen may use: the ones it already has, or —
 * for a screen saved before they were recorded — a fresh selection from `text`.
 * A document is offered only what can live on paper.
 */
export function screenCapabilities(screen: Pick<Screen, 'caps' | 'page'>, text: string, designMd: string | undefined, forced: string[] = []) {
  const pipe = documentPipeline(screen.page)
  let capIds = pipe.caps(
    screen.caps && screen.caps.length > 0 ? screen.caps : selectCapabilities(text, designMd),
  )
  // "Add a diagram" on a flyer made before: the screen's own caps never had
  // the kit, and an edit that cannot name `<Visual>` draws the boxes by hand.
  if (pipe.document && requestAsksForVisual(text) && !capIds.includes(VISUALS_CAP)) capIds = [...capIds, VISUALS_CAP]
  // "Add a playable diagram" on a page that never had the kit: same reason, on
  // any screen — a diagram somebody operates is a web page's (lib/visuals/play.ts).
  if (requestAsksForPlay(text) && !capIds.includes(VISUALS_CAP)) capIds = [...capIds, VISUALS_CAP]
  // "Add a technical figure of the pump": the kit, on a web page or a document
  // alike — a figure is at home on both (lib/figures.ts).
  if (requestAsksForFigure(text) && !capIds.includes(FIGURE_CAP)) capIds = [...capIds, FIGURE_CAP]
  // A component the edit is handed values for (a rendered film's
  // `<ScrollSequence>` or `<MotionFilm>`, lib/video/filmPlacement.ts): those
  // capabilities are never inferred from words, so the caller names them.
  for (const id of forced) if (!capIds.includes(id)) capIds = [...capIds, id]
  return { capIds, caps: resolveCapabilities(capIds) }
}

export interface EditedScreen {
  code: string
  componentName: GeneratedComponent['componentName']
  /** What the new source uses, for `Screen.caps`. */
  caps: string[]
  /** What a Motion Ultra screen lost to the edit (U5) — said, never undone. */
  loss: ReturnType<typeof ultraLoss> | null
  /** Locked elements the edit had changed, written back as they were (lib/locks.ts). */
  locksRestored?: string[]
  /** What an interactive screen lost to the edit (lib/briefCheck.ts) — said, never undone. */
  interactLost?: InteractLoss | null
  /**
   * What a Libre screen lost to the edit: its <style> or its keyframes
   * (lib/libre.ts). Said, never undone — an edit may be ASKED to drop an
   * animation, which is why it is the one pass that is not refused for it.
   */
  libreLost?: LibreLoss | null
  /** Diagram contents a restyle had changed, written back as they were (lib/visuals/read.ts). */
  visualsRestored?: number
  /** A playable diagram's machine the edit wrote and that did not hold together: taken off, and why (lib/visuals/play.ts). */
  playDropped?: PlayIssue
  /**
   * What the instruction asked of a DOCUMENT that only a web page carries (lib/visuals/usage.ts):
   * drawn still, and the caller says so — an edit that quietly does half of what was asked is the
   * silence the table was written against.
   */
  stillAsked?: UsageSubject[]
}

/**
 * One edit of one screen, from an instruction. `designMd` is the direction in
 * force (the project's, else the global one); `onPartial` streams the source as
 * the model writes it, for a caller that shows it live.
 */
export async function editScreen(req: {
  settings: Settings
  instruction: string
  screen: Screen
  designMd: string | undefined
  images?: string[]
  signal?: AbortSignal
  onPartial?: (partial: string) => void
  /**
   * The request changes the look (lib/redirection.ts): `designMd` is then the
   * direction to restyle the screen UNDER, and the edit runs RESTYLE_RULES.
   */
  restyle?: boolean
  /** Capabilities the instruction hands values for and words cannot select. */
  forceCaps?: string[]
}): Promise<EditedScreen> {
  const { screen, designMd } = req
  const { capIds, caps } = screenCapabilities(screen, req.instruction, designMd, req.forceCaps)
  // The kit AND the tag: `Visual` is a name a model gives its own components,
  // and the kit's declaration would collide with that one.
  const hasVisuals = capIds.includes(VISUALS_CAP) && /<Visual[\s/>]/.test(screen.code)
  // A document is a still: what the instruction asks of it that is a web
  // page's is drawn as its still, and reported.
  const stillAsked = screen.page ? webOnlyAsked(req.instruction, hasVisuals) : []
  // `hintForScreen`: a document keeps its page hint on every edit.
  // "Add a little baker waving" is an edit too (lib/characters.ts). The
  // diagrams' rules ride only on a screen that has one.
  const extraSystem = joinSystem([
    designMd ? buildDesignPreamble(designMd) : undefined,
    hintForScreen(screen),
    characterSection(req.instruction) || undefined,
    hasVisuals ? VISUAL_EDIT_SECTION : undefined,
    hasVisuals && req.restyle ? VISUAL_RESTYLE_SECTION : undefined,
    // "Make this diagram playable": on a screen that has one the play word is
    // enough; on any other the request has to ask for a diagram too. Never on
    // a document, which gets the sentence that says what to draw instead.
    !screen.page && capIds.includes(VISUALS_CAP) && requestAsksForPlay(req.instruction, hasVisuals) ? VISUAL_PLAY_SECTION : undefined,
    // On a web page with no diagram yet, the edit is also told the diagram is
    // the kit's to draw, once — or it draws one by hand beside whatever the
    // page already has (lib/visuals/families.ts).
    !screen.page && !hasVisuals && capIds.includes(VISUALS_CAP) && requestAsksForPlay(req.instruction, false) ? VISUAL_PLAY_ON_PAGE_SECTION : undefined,
    stillDocumentSection(stillAsked) || undefined,
    // A figure asked for on a screen that has none: how to build one. A screen
    // that has one already carries the card, and the edit says what to change.
    requestAsksForFigure(req.instruction) && !drawsFigure(screen.code) ? figureSection({ document: !!screen.page }) : undefined,
  ])
  const res = await editComponent(req.settings, req.instruction, screen.code, extraSystem, req.images, req.signal, req.onPartial, caps, 'edit', !!req.restyle)
  // A restyle keeps what each diagram SAYS and gives it the new direction's
  // look — enforced here, not asked (lib/visuals/read.ts). A lost diagram throws.
  let code = res.code
  let visualsRestored = 0
  if (hasVisuals && req.restyle && designMd && !res.truncated) {
    const kept = await keepVisualsOnRestyle(screen.code, code, designMd)
    code = kept.code
    visualsRestored = kept.restored
  }
  // A machine the edit wrote is held to the same reading as a new screen's:
  // one that does not hold together goes whole, and the caller says why.
  let playDropped: PlayIssue | undefined
  if (!res.truncated && /<Visual[\s/>]/.test(code)) {
    try {
      const played = await checkVisualPlay(code)
      if (played.removed.length) {
        code = played.code
        playDropped = played.removed[0]
      }
    } catch {
      // Q1: the component reads the machine tolerantly when it draws it.
    }
  }
  return {
    code,
    componentName: res.componentName,
    visualsRestored,
    playDropped,
    ...(stillAsked.length ? { stillAsked } : {}),
    caps: capabilitiesFor(capIds, code),
    loss: screen.ultra ? ultraLoss(screen.code, code, screen.ultra) : null,
    locksRestored: res.locksRestored,
    interactLost: interactLoss(screen.code, code),
    libreLost: isLibre(capIds) ? await libreLoss(screen.code, code) : null,
  }
}

export interface PolishedScreen {
  outcome: PolishOutcome
  /**
   * What `Screen.quality` should become. Only a run that actually produced a
   * report leaves one: a record from a run whose check never completed would
   * store a 20/20 for a screen nobody looked at.
   */
  record: ScreenQuality | undefined
  /** For `Screen.caps`, when the code changed. */
  caps: string[]
  /** What the model was shown of the rendered page, or why it saw nothing (lib/visualCheck.ts). */
  seen: { captures: number; mode: Look['mode']; notSeen?: NotSeen }
}

/**
 * The eyes of one Polish run: each state of the screen, visited and judged.
 *
 * Two answers it must not give. A run whose first look could not happen never
 * looks again — the model has not grown eyes meanwhile. And a SECOND look that
 * fails keeps the first one's findings: "could not check" is not "fixed", and
 * the loop would have reported every defect as corrected.
 */
function screenEyes(req: { settings: Settings; screen: Screen; signal?: AbortSignal; look: typeof lookAtScreen }) {
  let first: Look | null = null
  let last: { code: string; look: Look } | null = null
  return {
    seen: () => ({ captures: first?.captures ?? 0, mode: first?.mode ?? null, ...(first?.notSeen ? { notSeen: first.notSeen } : {}) }),
    async findings(code: string): Promise<QualityFinding[]> {
      if (first?.notSeen) return []
      const look = await req.look({
        settings: req.settings,
        screen: req.screen,
        code,
        signal: req.signal,
        ...(last ? { previous: enforceableFindings(last.look.findings) } : {}),
      })
      first ??= look
      if (!look.notSeen) last = { code, look }
      return last?.look.findings ?? []
    },
    /** The captures of `code` that show what is to be corrected. */
    pictures: (code: string): string[] | undefined => (last?.code === code && last.look.pictures.length ? last.look.pictures : undefined),
  }
}

/** The quality pass on one screen: check, correct the named findings, check again. */
export async function polishScreenCode(req: {
  settings: Settings
  screen: Screen
  designMd: string | undefined
  signal?: AbortSignal
  onPass?: (iteration: number, remaining: number) => void
  /** For tests. */
  look?: typeof lookAtScreen
}): Promise<PolishedScreen> {
  const { screen, designMd, settings, signal } = req
  const eyes = screenEyes({ settings, screen, signal, look: req.look ?? lookAtScreen })
  const { capIds, caps } = screenCapabilities(screen, screen.prompt, designMd)
  const outcome = await runPolishLoop(
    screen.code,
    {
      check: async (code) => {
        // Read and looked at together: neither waits for the other.
        const reading = checkQuality(code, {
          // An established direction owns the palette and the typography,
          // so the rules about them become advice rather than corrections.
          hasDirection: Boolean(designMd && designMd.trim()),
          // Motion Ultra's glass, gradients and halos are what the user
          // switched it on for — reported, never "corrected" away.
          ultra: Boolean(screen.ultra) || capIds.includes('ultra'),
          // A Libre screen's own effects are its design (lib/libre.ts, D7).
          ...(isLibre(capIds) ? { libre: true } : {}),
          settings,
          signal,
        })
        const visual = await eyes.findings(code)
        const read = await reading
        const report = visual.length ? { ...read, findings: [...read.findings, ...visual] } : read
        // A Libre screen is also MEASURED on a render (lib/renderedChecks.ts):
        // overflow, overlapping text, contrast on pixels — what its own CSS can
        // break and its source cannot show. Every other screen: unchanged (L1).
        if (!isLibre(capIds)) return report
        const frame = thumbFrame(screen, { x: 0, y: 0, w: 1, h: 1 })
        const rendered = await renderedFindings(code, frame.w, frame.h, caps)
        return { ...report, findings: [...report.findings, ...rendered.findings], notices: [...report.notices, ...rendered.notes] }
      },
      polish: async (code, findingsBlock) => {
        const pictures = eyes.pictures(code)
        const res = await polishComponent(settings, code, findingsBlock, signal, caps, pictures)
        // A video that covers a headline is moved, never deleted: the pass that
        // dropped one is not kept (the loop reads unchanged code as no progress).
        if (pictures && videosLost(code, res.code).length) return code
        return res.code
      },
      onPass: req.onPass,
    },
    { signal },
  )
  const record: ScreenQuality | undefined = outcome.report
    ? {
        score: outcome.report.audit.score,
        band: outcome.report.audit.band,
        open: outcome.residual.map((f) => f.rule),
        fixed: outcome.fixed.map((f) => f.rule),
        iterations: outcome.iterations,
        judged: outcome.report.audit.coverage.judged === true,
        checkedAt: Date.now(),
      }
    : undefined
  return { outcome, record, caps: capabilitiesFor(capIds, outcome.code), seen: eyes.seen() }
}

/**
 * Correct named SEO / accessibility findings on one screen: `AUDIT_FIX_PROMPT`,
 * which says the screen must look identical afterwards — not the polish
 * prompt, which says roughly the opposite. `findings` is both the first pass's
 * list and the yardstick (`scope`): the check re-audits the WHOLE screen, and
 * measured against that a correction of one finding read as getting worse.
 */
export async function fixScreenAudit(req: {
  settings: Settings
  screen: Screen
  designMd: string | undefined
  findings: QualityFinding[]
  signal?: AbortSignal
}): Promise<PolishOutcome<PolishReport>> {
  const { screen, settings, signal } = req
  const { caps } = screenCapabilities(screen, screen.prompt, req.designMd)
  return runPolishLoop<PolishReport>(
    screen.code,
    {
      check: (code) => auditScreen(code, { settings, signal }),
      polish: async (code, findingsBlock) => {
        const res = await auditFixComponent(settings, code, findingsBlock, signal, caps)
        return res.code
      },
    },
    { signal, initialReport: { findings: req.findings }, scope: req.findings.map((f) => f.rule) },
  )
}

/**
 * What an edit request does to the art direction, resolved once for every
 * screen it targets (lib/redirection.ts): the direction to edit under, whether
 * the edit restyles, and the new document to write as the project's.
 *
 * Once, and before the screens: three selected screens restyled under three
 * directions written one per screen would be three projects. `direction` is the
 * raw document in force (no brand, no rules — those are `wrap`'s), because the
 * new one REPLACES it and is what gets stored. A direction the model failed to
 * write throws: a restyle with no direction is the old edit, which is the bug.
 */
export async function resolveEditDirection(req: {
  settings: Settings
  instruction: string
  /** The project's direction in force, without brand or rules. */
  direction: string | undefined
  /** The code of the first targeted screen: the look to leave when no document records it. */
  code: string
  /** Adds the brand and the rules to a direction, as every edit gets them. */
  wrap: (md: string | undefined) => string | undefined
  signal?: AbortSignal
}): Promise<{ designMd: string | undefined; restyle: boolean; newDirection: string | null; left: boolean }> {
  const intent = restyleIntent(req.instruction)
  if (intent === 'new') {
    const { markdown, left } = await writeNewDirection(req.settings, {
      request: req.instruction,
      current: req.direction,
      code: req.code,
      signal: req.signal,
    })
    return { designMd: req.wrap(markdown), restyle: true, newDirection: markdown, left }
  }
  // "Aligne cet écran sur la DA du projet" with no DA in force is an ordinary edit.
  const restyle = intent === 'follow' && !!req.direction?.trim()
  return { designMd: req.wrap(req.direction), restyle, newDirection: null, left: true }
}
