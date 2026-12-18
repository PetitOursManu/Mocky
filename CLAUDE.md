# CLAUDE.md

> **Keep replies short.** Answer, then stop. No preamble, no restating the
> request, no recap of what you just did when the diff already says it, no table
> for two facts. Long replies cost tokens on every turn and bury the one sentence
> that mattered.

Notes for an agent working in this repository. Short on purpose: the real
documentation is in `docs/`, and this file's job is to point at it and to name
the handful of things that are easy to break without noticing.

## What Mocky is

A self-hosted chat-to-UI generator. You describe a screen, a model writes a
React + Tailwind component, and it renders in a sandboxed iframe on an infinite
canvas. **Muse** is the design-intelligence layer on top: a web-inspiration
scraper, an art-direction dossier, and now a quality pass.

Stack: React 18 + Vite + TypeScript on the front, Node + Express on the back.
**Node 22.12+** (`.nvmrc`, `package.json` engines, `node:22-slim` in the
Dockerfile).

## Read these before changing anything

| Document | Why |
|---|---|
| `docs/architecture/invariants.md` | The rules the code refuses to break. Fourteen series: I1–I11 (core), M1–M8 (Muse), Q1–Q5 (quality), U1–U5 (Motion Ultra), D1–D6 (admin dashboard), X1–X9 (MCP server, assistant keys), F1–F6 (plans, personal keys, spending limits, cancelling), V1–V8 (versions, review, prototypes), C1–C3 (campaigns), P1–P3 (folds, publications), A1–A5 (what a model makes for itself), S1–S5 (interactive sites), G1–G7 (visuals), L1–L5 (Libre mode). Each exists because a specific bug happened. |
| `docs/architecture/overview.md` | How the pieces fit. |
| `docs/adr/001-muse.md` | Why Muse is shaped the way it is. A historical record — do not "correct" it when the code moves on. |
| `docs/DESIGN-SYSTEM.md` | Mocky's own visual language. |

Every document under `docs/` has a French mirror under `docs/fr/`, and the two
READMEs are mirrors as well. **If you change one, change the other.** The UI
strings in `src/i18n/parts/` are also bilingual, and a test fails when the FR
and EN key sets diverge.

## The documentation site

Built by [Lumy](https://github.com/PetitOursManu/Lumy) from `docs/`; its
configuration, Mocky's two widgets and their data are in `docs-site/`.
`npm run docs` previews it with live reload, `npm run docs:check` fails on a
broken link or an unknown block (CI runs it).

- Blocks (`:::why`, `:::steps`, `:::tabs`, `:::widget presets`…) are listed in
  Lumy's own docs, page "Writing". A section's reason goes in a `:::why` block
  directly under the heading; `tests/docs-parity.test.js` demands one under every
  heading of the design system, the ADR and the audit.
- Links are relative to the file, as on GitHub: `[x](../deployment.md)` from
  `docs/fr/muse/`, never Docsify's root-relative `fr/deployment.md`.
- A French page records the English version it translates (`source_hash`).
  After updating a French page to match its English one, run
  `npx lumy translations --root docs-site --stamp fr/<page>`; otherwise readers
  see it flagged as outdated. The changelog is exempt (`generated: true`).
- The site is built, not fetched live: `docs-site/Dockerfile` serves it, and a
  pushed page reaches readers when that resource redeploys
  (`docs/deployment.md`, "The documentation").
- The annotated screenshots (`docs/assets/ui/**`, `:::hotspots` blocks) are
  made by `scripts/capture-docs.mjs`, run from the manual workflow
  `docs-captures` (a scripted browser may not start on Windows): it seeds an
  account from `scripts/capture-docs/fixtures.mjs`, photographs both languages
  at 2880 px and rewrites every block's `x,y`. A block's lines follow its
  capture's `spots` list, in order — change one, change the other. Elements are
  found by their accessible name; the few without one carry `data-doc` /
  `data-screen`, which nothing else reads.

## The generation pipeline

Generation runs **in the browser**. The server only proxies the provider call
(`/__provider`), because the API key may live in the user's browser and because
providers do not send permissive CORS headers.

```
prompt → [direction] → [Muse dossier] → [planner] → generateComponent()
       → extractCode + sanitize + guardMotion → screen → Preview iframe
```

- `src/lib/generate.ts` — prompts, `chat()`, extraction. The complete generated
  source first exists at `guardMotion(extractCode(content))`, which appears in
  **seven** places: `generateComponent`, `editComponent`, `fixComponent`,
  `polishComponent`, `auditFixComponent`, `fitComponent`,
  `responsiveComponent`. A post-generation
  check that only hooks the first one misses edits, repairs, polishes,
  accessibility corrections, page fits and size fixes. In `generateComponent` it is now
  `finishGeneratedCode`, which the MCP "client" engine also calls on code an
  assistant's model wrote — an eighth entry, through the first. This note said "three" for an hour
  after `polishComponent` was added — by the person who had just written the
  note — "four" until `auditFixComponent` arrived and "five" until
  `fitComponent`, "six" until `responsiveComponent`. Count them with grep
  before trusting the number.
- `src/lib/plan.ts` — the optional planner. Runs only when `usePlanner` is on
  **and** Muse did not run. Also decides the screen's *mode*.
- `src/components/Preview.tsx` — builds the sandboxed `srcDoc`. Invariant-dense;
  read I2, I3 and I5 before touching it.
- `src/lib/pipeline/newScreen.ts` — every stage of a NEW screen (site reading,
  Muse, direction, Motion Ultra, planner, pictures, generation, checks, film),
  as `runNewScreen(request, hooks)`. Moved out of ProjectView so a caller with
  no composer — the MCP runner (`plans/mcp-serveur.md`) — runs the same stages
  instead of a second pipeline. The move was checked by recording the provider
  requests of the same scenarios before and after: byte-identical. Keep it
  that way: a stage reaches the screen through `hooks`, never through React.
- `src/components/ProjectView.tsx` — the orchestrator for everything else, and
  the hooks behind `runNewScreen`. Large. Every screen mutation follows the
  same conventions: an `AbortController`, a `codeAtStart` snapshot re-checked
  before writing back, and `previousCode` so "Revert" works.

**Screenshots of an existing site** (`src/lib/siteReference.ts`, composer's
image button, paste or drop) come with an intent, and the intent decides which
stages run: `reproduce` skips Muse, the planner, Motion Ultra and the direction
(the screenshot is all four); `redesign` keeps the direction and skips only the
planner and Ultra. Three things: the annotations stay FIRST in the image list so
their visible numbers remain the model's; a tall capture is cut into parts in
the browser, never shrunk whole; and the pictures are never stored or uploaded
(M2) — `Screen.siteRef` records only the mode, `tests/site-reference.test.js`
holds both. What the site's pictures SHOW is read with its content and replaced
(`lib/sitePictures.ts`, free photos or generated, per the `Images` choice) —
except on a redesign Muse ran for, whose dossier already made its pictures.

**A PowerPoint, Word or PDF file goes through the same button** (`Site or
document`, `lib/documentSource.ts`, `lib/documentSourceRender.ts`,
`lib/officeDoc.ts`): it becomes the pictures of its pages and nothing after
that knows it was a file — except three things the run reads off `SiteRun.doc`.
The new screen is a DOCUMENT in the file's page format (`documentPageFormat`,
the file's format wins over the composer's); the file's exact text travels as
data and wins over what a picture reads; and the prompt is
`buildDocumentReferenceSection`, never the site's. A .pptx/.docx is converted to
HTML with no DOMParser (`lib/officeXml.ts`, tested in Node) and photographed in
the STILL frame (`stillDocument`, no `allow-scripts`); a PDF is drawn by
pdf.js. The Office reader is Mocky's own and approximate: a chart, a SmartArt
or a special shape is counted (`missed`) and the composer advises a PDF export,
the faithful path. A document is alone in its request (`project.docAlone`). Look at a
change in `scripts/kit-lab/documents.html`. In Auto, `attachedDocument` (kind,
pages, format — no content) lets a REDESIGN choose its type.

**A picture LINK in Muse's `Inspiration` field is NOT a screenshot.** It is the
dossier's visual REFERENCE (`lib/linkedImage.ts`, `POST /api/muse/linked-image`,
`buildReferenceSection` in `server/muse/inspire/dossier.js`): the look to be
inspired by, never placed, never the hero, and the screen type stays the
person's. Turning it into a site capture was shipped once and refused by the
user — it switched the composer to Reproduce / Redesign and locked the type.
And it LEADS, which took a second pass: read as one input among others it was
drowned. Its dossier replaces the project's direction (`resolveDirection`'s
`reference`), the cards and patterns are labelled secondary, the distinctiveness
pass is skipped (it never sees the picture), and the generation is told the
picture is the user's (`buildMusePreamble`'s `userReference`). A THIRD pass, from
a real model: the dossier call failed (no vision → 400, retried with the same
picture) and the pattern fallback made a cream card black and green. Now a call
that fails with the picture is retried without it, the fallback under a
reference is its measured colours, the palette is `extractReferencePalette`
(backdrop out, ink kept), and on the LOOK the picture outranks the dossier.

**Three directions** (`server/muse/inspire/directions.js`, `lib/directions.ts`,
`DirectionsDialog.tsx`, `POST /api/muse/directions`) proposes three art
directions before a screen exists; the pick is written as the project's
direction through `onSetDesign`, in the dossier's markdown, and nothing else
knows it was chosen. Contrast is MEASURED (`directionDistance`), never trusted to
the prompt: asked for "three different directions" a model returns three beiges.
The account's other projects travel as data (`avoidFrom`, read off their
directions, never stored), and with no model the pattern library answers (M3).

**An .html or .zip of the site becomes a screenshot** (`lib/siteSource.ts`,
`lib/siteSourceRender.ts`, `lib/zipRead.ts`) and nothing downstream knows it was
a file. Two frames, and do not merge them: the page's scripts run in an
OPAQUE-origin frame (`allow-scripts`, no `allow-same-origin`, `LIVE_CSP` sends
nothing) that hands back its DOM and CSSOM; html2canvas runs from Mocky's realm
over a copy with no script and no address but `data:` (`scrubCss`, `STILL_CSP`)
in a frame WITHOUT `allow-scripts`. That copy is scrubbed because html2canvas
loads pictures from Mocky's window, where no CSP applies. `capture.ts` does the
same for Mocky's own screens, through the same copy (`lib/stillCopy.ts`): the live
frame is `allow-scripts`, the frame the exports walk is `allow-same-origin`, and
no frame is ever both.

**An edit that asks for a whole new look** (`lib/redirection.ts`, read with no
model) does not run EDIT_RULES: the direction in force ("authoritative") and
"keep every colour byte-for-byte" both beat the request, and the screen came
back in the same palette. `resolveEditDirection` (screenPasses.ts) writes a new
direction first (`writeNewDirection`, palette departure MEASURED by
`paletteLeft`), once for every selected screen, then the edit runs
`RESTYLE_RULES` under it and the caller stores it as the project's direction —
ProjectView and the MCP runner alike. Diagrams: `VISUAL_EDIT_SECTION` rides on every
edit of a screen that has a `<Visual>`, and after a restyle `keepVisualsOnRestyle`
writes back each one's `family` and `doc`, gives it the new direction's colours,
radius and face, and refuses the pass if one was removed (`VisualLostError`).

**Locked elements** (`lib/locks.ts`): a lock is the attribute
`data-mocky-lock` IN the code, so copies, versions, templates and direct
writes carry it with no bookkeeping. `keepLocks` in `generate.ts` runs in the
six passes that rewrite an existing screen (edit, fix, polish, audit fix, fit,
responsive):
a locked element the pass changed is written back, one it removed refuses the
pass (`LockedElementError`). A new pass that rewrites a screen calls it too.
Enforced after the model, never trusted to it.

There are five independent correction passes, and they are not interchangeable:

| | Trigger | Prompt | Budget |
|---|---|---|---|
| **Repair** | The iframe reports a render/compile error | `FIX_PROMPT` — "fix ONLY the error, do not restyle" | `MAX_FIX_ATTEMPTS = 2` |
| **Polish** | The user asks for it | `POLISH_PROMPT` — "fix these named findings, change nothing else" | `DEFAULT_MAX_ITERATIONS = 2` |
| **Audit fix** | The user asks for it, from the SEO/a11y panel | `AUDIT_FIX_PROMPT` — "fix the markup, the screen must look identical" | `DEFAULT_MAX_ITERATIONS = 2` |
| **Fit** | The user asks for it, from a document's right-click menu (or the download dialog's overflow notice) | `FIT_PROMPT` — "win back the measured pixels, same design, same pages" | one call per click, measured before AND after (`lib/docExport/fit.ts`) |
| **Responsive** | The user asks for it, from the size comparison (`Compare phone, tablet, desktop…`) | `RESPONSIVE_PROMPT` — "hold at these three measured widths with breakpoints, desktop unchanged" | one call per click, measured at three widths before AND after (`lib/responsive.ts`) |

They share the transport, `runPolishLoop` and the write-back conventions, and
nothing else (Fit does not use `runPolishLoop`: its progress is pixels, not rule
ids). Do not merge them. Each one's instruction breaks the others: a
slop finding *is* a styling problem, so a model told not to restyle hands the
screen back unchanged — while an accessibility pass that restyles has failed
even with every finding gone, because a semantics fix came back as a redesign.

`runPolishLoop` is generic over its report type for exactly this reason: the
four stop conditions are worth having once, and the checks that feed them are
not the same check.

## The quality pass

Checks a generated screen and optionally corrects it. **On demand only** —
right-click a screen → "Polish". Never automatic, so with Muse off the
generation path is byte-identical to what it was (invariant M1).

```
src/lib/quality.ts   checkQuality()  → POST /api/muse/quality, merged with lintSlop
src/lib/polish.ts    runPolishLoop() → check → correct → check, with 4 stop conditions
server/muse/quality/
  detect.js    deterministic rules, via the `impeccable` package
  critique.js  one model call for the rules a regex cannot settle
  catalog.js   those rules, as questions phrased so "true" means clean
  policy.js    what Mocky does with each rule — read this first
  audit.js     5 dimensions × 0–4, health score /20, findings tagged P0–P3
```

Detection runs **server-side** for two reasons: the detector reads `node:fs` at
import so it cannot be bundled for the browser at all, and a megabyte of rule
engine has no business in a bundle whose previews are the product.

Three things that will bite you:

1. **`policy.js` is not optional.** Some detector rules contradict Mocky's own
   generation prompt — `overused-font` fires on Inter, which Mocky's default
   DESIGN.md specifies, and `generate.ts` tells the model that a supplied art
   direction overrides every stylistic rule. Enforcing everything blindly makes
   the correction loop fight the generation prompt and lose. See Q2.
   It governs the **judged** rules too: an id set to `ignore` there is never
   even asked, which is where you go to keep a treatment the judge dislikes.
2. **Progress is measured on rule ids, never line numbers** (Q3). A rewrite that
   fixes nothing still shifts every line.
3. **The score reports its own confidence** (Q4). Source-only analysis cannot
   measure rendered contrast or geometry, and the report says so instead of
   awarding 4/4 for accessibility to a screen nobody checked.
4. **Report what was fixed, not only what is left.** A converged run and a run
   that found nothing both leave `residual` empty, so `PolishOutcome.fixed`
   carries the difference. Reporting only the residue once made a pass that had
   rewritten six things read as a pass that did nothing.

**Polish also LOOKS at the screen** (`lib/visualCheck.ts`, `lib/visit.ts`,
`server/mcp/visit.js`, `POST /api/capture/visit`; user doc `docs/quality.md`,
"The look"): the runner's Chromium opens the page live and scrolls it, and a
vision model names what is visibly broken. Four things. It is a visit, never a
full-page screenshot: a `<ScrollSequence>` only moves under the scroll, so
`planStops` stops at the start, middle and end of every pinned stretch. The rule
ids are closed (`VISUAL_RULES`, Q3), and only "broken" is enforced. A re-look that
failed carries the previous findings forward — dropping them reported every defect
as fixed. And a correction that lost a video address is refused (`videosLost`):
deleting the video is a model's favourite fix for text over a video. Playwright's
Chromium has no H.264, so a film is served to the visit as WebM (`filmAsWebm`).

### Attribution

Deterministic detection is built on **[`impeccable`](https://github.com/pbakaus/impeccable)**
by Paul Bakaus, Apache-2.0 — an open-source catalogue of anti-patterns for
machine-written UI, with detectors for 59 of them. Mocky uses the npm package
(one engine, `detectText`) and the public rule catalogue. It does **not** use or
reimplement the project's agentic layer — no skills, no slash-commands, no Live
Mode — and contains none of that code.

The judged rules in `catalog.js` are Mocky's own questions, written for this
pipeline. The audit rubric follows the structure Impeccable documents publicly
(five dimensions, 0–4, P0–P3); the scoring and the confidence model are ours.

## The project audit and the decision model

The Audit panel's "Le projet" tab, and the MCP tool `audit_project` (read).
User doc `docs/decision-model.md`.

```
server/decision/config.js    the admin's decision model: Jev from TypeSafe, OpenRouter, Vercel,
                             Opper or a gateway typed by hand — one record (key) each
server/decision/jev.js       POST /v1/systemone: score / noul / choice, answers checked
server/decision/decide.js    one door: Jev when set up, else Muse's text model, same answer shape
server/decision/grid.js      six criteria with FIXED ids, wording tailored by Muse
server/decision/audit.js     grid → one decision per page + one for the project → synthesis
src/lib/projectAnalysis.ts   what the project keeps: the grid once, the last eight runs
```

Three things that will bite you:

1. **A decision model is not a text profile.** Its API is its own, so it has a
   store of its own and `museChat` cannot reach it. "If one is available, use
   it" (the user's rule) is `makeDecider`: Jev first, the text model on failure
   or absence, and two failures in a row set Jev aside for the run.
2. **The fallback's confidence is `null`, never a number.** A text model has no
   calibrated certainty; a figure it writes is one more guess. The report says
   "not measured". Do not fill it in.
3. **Criterion ids never change** (`CRITERIA_IDS`): they are what makes a second
   run comparable (`gridKey`, `compareRuns`). Muse tailors the WORDS; `cleanGrid`
   throws away a renamed or re-scoped criterion. Not for the free plan nor an
   account on its own key (`decisionTargetFor`, F1/F4): their text model answers.

The two judged passes use it too (`server/decision/verdicts.js`): Polish's
`critique.js` and the SEO deep pass `audit-judge.js` get their yes/no verdicts
from Jev, and the text model writes a sentence for the FAILED ones only. Jev
writes no text, and a finding that repeats its question is the defect
audit-judge.js already records. Jev down → the old text-model pass, unchanged.

**Filing projects** (`server/decision/folders.js`, `src/lib/projectFolders.ts`,
`POST /api/muse/project-folders`): one `choice` per project among the folders
and `none`, which wins under `FILING_THRESHOLD`. A new project created at the top
files itself once it has a screen — `auto: true`, decision model ONLY (403
without one: nobody asked, so no text model is spent); `File automatically` on
the projects page asks on every account. The three default folders
(`FOLDER_PRESETS`: social, work, personal) have FIXED ids (`df-<preset>`), a
`preset` that makes their name follow the reader's language until renamed
(`localizeFolders`), and a tombstone the merge never forgets — or a deleted one
comes back. The server mirrors the list (`FOLDER_PRESET_USES`, test holds both).

**The composer's Auto mode** (`server/decision/composer.js`,
`src/lib/composerAuto.ts`, `POST /api/muse/composer-auto`): shown only where
`decisionTargetFor` answers, Manual by default. Jev answers one yes/no per
option the composer could switch on, for ONE new screen; nothing it decides is
written back to a preference or the project (`runOptionsFor`, and Motion Ultra
reaches the run through a copy of the project). The pictures are never asked:
Auto starts on the free libraries and the person may still pick "AI" — the
user's rule. In Manual the request is byte-identical to what it was. Auto also
answers `diagrams` (a document's facts drawn as diagrams, the composer's
"Schémas" in Manual) and, when the composer has NO type, the screen type itself:
one `choice` over `SCREEN_TYPES` plus `none`, taken from `AUTO_TYPE_THRESHOLD` —
with the type open, every option either shape could use is asked and the
shape's own `offeredOptions` filters the answers.

## Motion Ultra

Since 2026-11-29 it runs on EVERY new screen of an account that has a size (the
user's decision: the composer's control is gone, `ultraActive` in ProjectView),
unless the prompt refuses it in words (`promptRefusesUltra`,
`src/lib/ultra/refusal.ts`, no model — only an explicit refusal, never a style
word). `Project.ultra` still carries a size a project was saved at. It
storyboards each new screen, generates ×3 or ×6 pictures as one series, and
writes the page with the Ultra kit. Invariants U1–U5; user doc
`docs/motion-ultra.md`.

```
src/lib/ultra/recipes.ts     the closed catalogue a storyboard picks from
src/lib/ultra/storyboard.ts  one model call: mode, sections, pictures, style
src/lib/ultra/images.ts      the series, two at a time, one shared style
src/lib/ultra/preamble.ts    the generation section — replaces the planner's
src/lib/ultra/check.ts       unused pictures after generation, losses after an edit
src/lib/capabilities/snippets/Ultra.ts  the `u-*` stylesheet + <Backdrop>
```

Four things that will bite you:

1. **The kit is a class vocabulary, so `Capability.classes` exists.**
   `capabilitiesUsedBy` looks for component names; a screen of `u-glass` alone
   names none. Same reason `rewriteScreenToEsm` adds a side-effect import.
2. **The storyboard decides the mode, not `inferMode`.** The keyword guess is
   biased to `operate`, and on `operate` only app recipes are allowed — a
   product page came back as an app shell before this.
3. **Four passes must not undo a Motion Ultra screen** (U5): the size fix
   (`correctResponsive` REFUSES an answer with an `ultraLoss`), Polish
   (`ULTRA_TREATMENTS` in `policy.js`), a film (there is no automatic film any
   more; the video background folds a full-bleed picture of its section UNDER
   the film, `filmSlot.ts`), and an edit (`ultraLoss`). A new pass that rewrites screens joins this list.
4. **No free `<style>` from the model.** Decided with the user: a missing effect
   goes into the kit, tested against reduced motion, "Sans animation" and the
   capture shell (html2canvas throws on computed colours).

**The video background's film is made AFTER its screen** (`deferFilm` /
`filmPending` in `NewScreenHooks`): the composer is given back when the page is
written, the slot shows the film coming (Preview's `film-pending` command,
never in the code), and the navigation hold is ONE counted claimant
(`claimNavigation`). The MCP runner passes neither hook and still waits.

**The video background (v2) is a film PLANNED for, not placed.** The storyboard
picks one section (`filmSectionOf`), the page writes `<Backdrop slot="film">`
there, and `plugFilmIntoSlot` sets its `video` attribute once the local worker
has rendered a `background` film — an AST offset, no model call. Do not route it
through `placeFilmInScreen`: that is the model-driven placement for films
nobody planned.

**A project's pictures are offered to its next screen** (`lib/projectPictures.ts`):
every library picture a screen's code embeds, plus a Motion Ultra series, and the
model is asked to REUSE them unless the request says otherwise. Read off the
code, not off `imageHash` — that names an art-direction plate in "inspiration"
mode. The composer's `Images · None` (`picturesOff`) stops every NEW picture
outside Motion Ultra and keeps that offer — and with Muse on, puts them in the
dossier's slots like a pin: merely offered, they lost to the dossier, which is
authoritative and describes the pictures it planned.

**Free stock photos** (`Images · Free` in the composer) replace Muse's and
Ultra's generated pictures with Pexels/Pixabay photos — `server/images/stock.js`,
`src/lib/stockImages.ts`. The planner writes the search (`query`,
`searchQuery`), a vision model picks among thumbnails or refuses them all, and
the chosen thumbnails are shown to the page's author. Choosing on words alone
was tried first and put a gas mask on a space page: do not remove the judge to
save a call. The keys are the footage keys (`video.stock`); only the access list
is separate (`stockImages.access`).

**`<ScrollSequence>` pins with `position: sticky`**, and generated pages wrap
themselves in `overflow-hidden`, which silently cancels it — the clip scrolls
away over a black section. `mockySeqKeepSticky` switches hidden ancestors to
`overflow: clip`, and keeps re-checking because Tailwind's runtime writes the
class's CSS a task AFTER mount (a single check at mount shipped and fixed
nothing).

Related, found while testing it: a preview error that is about the ENVIRONMENT
(React/Babel failed to load) is never sent to the repair loop —
`src/lib/previewErrors.ts`.

## Interface packs from motion.dev's examples

`src/lib/capabilities/packs/` — nine snippet packs (tabs, modals, toasts,
sheets, carousel, 3D gallery, cursors, scroll effects, curtains), listed once in
`MOTION_EXAMPLE_PACKS` and spread into `CAPABILITIES`; the export ships each as
`src/components/ui/<id>.jsx` off that same list. User doc
`docs/muse/animations.md`, "Interface components". Four things:

1. **One shared scope, so `var` and a private prefix** (`mockyUl…`, `mockyCa…`).
   A duplicate `const` is a blank frame; a duplicate `var` between two packs is
   worse — it silently swaps one pack's helper for the other's.
2. **No `requires`, no `cn`, no Motion**: Web Animations API and React only, so a
   pack runs in the capture shell and as an exported module unchanged.
3. **Studied, never copied.** Motion+ examples are proprietary; look at what
   they DO, write it ourselves.
4. **Look at it before trusting it**: `scripts/kit-lab/` (README there) renders a
   demo in the real preview document and its thumbnail capture, with
   animations on, off and reduced. Most defects these packs had were only
   visible in a shot.

## Video export — the feature is called **Motion Ultra**

Every string a user reads says Motion Ultra — since 2026-09 the films and the
project setting below share that one name, at the user's request; before, the
films were "Motion". Every identifier still says `video`. That
split is deliberate and documented in `docs/video-export.md`: renaming the keys,
the routes and the directories would change nothing anybody reads. Do not "finish"
the rename.

Turns a list of image ids into an .mp4. **The model never writes Remotion code**
— it writes one JSON object validated by `src/lib/video/timeline.ts`, and
hand-written compositions consume it. That is the founding rule, not a phase.
The ONE exception is the **free scene** (ADR 002 D6, L5,
`worker/video/freeScene.js`, `server/video/free.js`) — every account with films
since 2026-11-29, in the panel: never a VideoTimeline,
its own routes (`/api/video/free/*`, the worker's `/render-free`), HyperFrames
only, in a sandboxed iframe that talks over a private `MessageChannel` (the
runtime swallows window messages) and is looked up through capture-phase
`load` (the runtime replaces the iframe). Do not route it through the
compositions.

**A page's VIDEO BACKGROUND is neither** (`server/video/cinema.js`,
`cinema-kit.js`, `src/lib/video/cinema.ts`): the Ultra video background is the
page's own pictures in its own colours, drawn by a hand-written WebGL scene that
travels as a free scene. The model only DIRECTS (which picture, which of six
moves, where to crop). Three things: it is made AFTER Motion Ultra's series
(before it, there is no picture — that gave a pricing page a chart and a violet
cube); every shot goes from one picture filling the frame to another, so no move
needs a cut; and the kit is inlined with `.toString()`, so it stays
self-contained. A change to it is LOOKED at: render it with the worker's engine,
the pictures in `MOCKY_PICTURES`. It made the page's OPENING too (Vidéo ·
Motion) until 2026-12-15: the user asked that it not be kept beside the written
film, not even as a fallback — `opening` is not one of `CINEMA_USES`, do not
bring it back.

**TWO films are WRITTEN by a model, and they are told apart by what they are
MADE of** (2026-12-15, `FREE_SCENE_LOOKS`, `look` on `/api/video/free/compose`,
`filmBriefSystem`, `makeWrittenFilm`). **Motion** (Muse's Vidéo · Motion,
`videoMotion`) is the page's photographs with animation drawn over and between
them. **Motion Ultra** (`videoCreative` — "Film créatif" until that day, hence
every `creative` identifier) is entirely DRAWN: the object in relief and colour,
its plan, its exploded view with the parts named, a dive into one part. Three
real pages asked for a creative film and got two photographs with rectangles on
them, because the pictures were offered and the prompt said to build with them;
the user kept that film as Motion and wanted the other. So a Motion Ultra scene
is never offered a picture — dropped on the SERVER (`composeFreeScene`), not
trusted to the caller — and its brief stages a request for footage ("a team
round a desk") with OBJECTS: a hand drawn in code is a pictogram. Do not merge
the two prompts, and do not offer Motion Ultra a picture "as material".

```
src/lib/video/timeline.ts   the zod schema (browser): a six-template union, and
                            the block catalogue the sixth one is made of
src/lib/video/theme.ts      the project's direction → the theme a film carries
server/video/timeline.js    the same schema, mirrored for Node — see below
server/video/compose.js     the one model call: it COMPOSES a scene out of the
                            block catalogue. It never picks the pictures
server/video/config.js      admin settings; the licence key never leaves the server
server/video/queue.js       in-memory queue + atomic JSON journal. No Redis, ever
server/video/worker.js      HTTP client for the render worker
server/video/store.js       the finished file, kept whole. NOT server/videos/
server/video/text-budget.js how much a page film may SAY, counted off the schema
worker/video/               the render worker: separate sub-project, separate image
worker/video/engine.js      HyperFrames first, Remotion as the fallback — never after an abort
worker/video/qc.js          the finished file looked at, 1 fps grey: blank, faint, frozen —
                            a warning on the job, never a failed render
worker/video/remotion/clock.js, clockCanvas.js   the ONLY doors from a composition
                            to an engine; remotion/hyperframes/ is HyperFrames' side
worker/video/remotion/blocks/   one component per block kind, plus the registry
worker/video/remotion/world.js  the continuous 3D world as arithmetic; the GL
                            scene that reads it is WorldGround.jsx beside it
worker/video/remotion/lottieIcons.js  the animated icons, by the name a film
                            writes; LottieIcon.jsx is the player they reach
                            through React context, never an import in blocks/
```

**Two engines draw the same compositions** (since 2026-11, `docs/video-export.md`,
"Two engines"): HyperFrames (Apache-2.0) by default, Remotion as the fallback,
and `WITH_REMOTION=false` builds an image without Remotion at all. A composition
imports `./clock.js` and `./clockCanvas.js`, never `remotion` —
`tests/video-engine-clock.test.js` refuses anything else, and a name added to one
side of a door must be added to `remotion/hyperframes/` too. Three things the
corpus comparison taught, each easy to undo: the HyperFrames page needs Remotion's
`* { box-sizing: border-box }`; a GL canvas is `createRoot` at its given size,
never a `<Canvas>` waiting for a ResizeObserver that cannot fire while the capture
holds the frame; and it redraws on every RENDER, not every frame, or a texture
decoded on frame 0 leaves frame 0 black. One browser serves both
(`PRODUCER_HEADLESS_SHELL_PATH`, the build HyperFrames checks by digest), and
HyperFrames gets `encoding.js`'s rate cap — except on WebM, which it refuses. A
change to a composition is checked by rendering the corpus with BOTH engines.

Ten things, and the first one is not negotiable.

1. **Remotion must never enter Mocky's `package.json`, `Dockerfile`, or default
   compose file.** Its licence is free for individuals, non-profits and companies
   up to three employees, and it does not address redistribution inside a
   self-hosted product. Keeping it in `worker/video/` behind
   `profiles: ["video-export"]` is what makes that question *not exist* for
   everyone who never turns the feature on. `tests/video-worker-separation.test.js`
   is what enforces it — the four documents that explain it cannot fail a build.
2. **`server/video/timeline.js` mirrors the TypeScript schema by hand**, because
   `node server/index.js` cannot import a `.ts` file at the 22.12 floor. Same
   deliberate duplication as `server/images/zip.js`. `timeline.test.js` runs a
   corpus through both and requires identical answers, defaults included — edit
   one side alone and the suite fails. There is now a **second** such mirror:
   `worker/video/remotion/contrast.js` copies the WCAG half of
   `src/lib/audit/colors.ts` because a Remotion bundle cannot import TypeScript
   either, and `contrast.test.js` is its corpus.

   And a **third**, in three copies rather than two: the render deadline, in
   `server/video/queue.js`, `worker/video/server.js` and
   `src/lib/video/timeline.ts`, held together by
   `tests/video-render-budget.test.js`. It is duration-scaled and not flat
   because rendering 1080p in a headless browser costs about four times real
   time — a flat 120 s refused every film over ~28 s, which the schema accepts
   and the panel queues. The worker's copy sits 10 s lower so it gives up first
   and its message names the machine.
3. **The worker URL is the third administrator-only bypass of the SSRF guard.**
   Written down in `invariants.md` with the other two. Guarded, the feature had
   no working configuration at all: the worker sits on an internal compose bridge
   and its only address is a private one.
4. **`.strict()` everywhere in the schema.** An unknown key is how a field
   nothing renders gets accepted in silence and the export is reported as a
   success. There is no audio, and a schema that strips unknown keys cannot say
   so.
5. **A finished render lands in `server/video/store.js`, never in the clip
   library.** `server/videos/` cuts *scroll sequences*: `ingest` runs ffmpeg to
   produce up to 150 stills, and everything downstream of its `list()` — the
   Media tab, `VideoPlayer.tsx`, `usage.js` — expects them. A film has none, so
   filing it there would pay for the cutting and then lie to every one of those
   callers. The export store is content-addressed and atomic like its neighbours,
   shares the same `diskBudget`, and refuses **before** writing: a full volume
   fails writes silently everywhere in this repository.

   The ONE door the other way is `POST /api/videos/from-film` (Muse's Vidéo ·
   Motion): a film this account rendered, cut into a scroll sequence ON PURPOSE —
   it then has stills, and it stays in its own store besides. Owner only. Muse's
   hero video has five sources (none, AI, free, Motion, Motion Ultra); Auto may choose none,
   Motion Ultra (`drawn` in `VIDEO_CHOICES`, told from Motion by what the subject
   IS, the two weighed together against the threshold, `WRITTEN_FILMS`),
   free — Mocky then searches, a vision model picks among the thumbnails
   (`/api/videos/stock/candidates`) or refuses — or Motion, and only SUGGESTS
   AI: the person confirms a paid clip in a dialog (`askAiVideo`).

   The corollary, learned the hard way: **a separate store still has to be
   findable.** The hash says what a file contains and nothing about who wanted
   it, so a film carries `projects` — a list, for the reason `owners` is a set —
   plumbed from `POST /render` through the job to `store.put`, and
   `GET /api/video/exports` lists what an account owns. Media has a **third** tab
   for them; do not merge it into the clip tab, and never route a film through
   `VideoPlayer.tsx`.
6. **The schema is a catalogue: a union discriminated on `template`.** Six of
   them, each with its own scene kind and its own bounds. That is how variety
   arrives without the model ever describing its own rendering — a new look is
   a hand-written composition and a normal review. A document with **no**
   `template` is a slideshow, because saved drafts and the queue's journal are
   full of them; the test that proves it is the one to keep. The worker refuses
   a template it has no composition for, by name — and it has one per template,
   in `worker/video/remotion/`. Their shared arithmetic lives in
   `composition.js` with no React and no Remotion import, because that is the
   only part of a video a test can check; `cueFrames` and `frameBase` are there
   for the same reason as `planTimeline`. The worker bundles sixty-odd OFL
   families from `@fontsource` (`remotion/fonts/`): a declared typeface resolves
   to one of them by name, is registered with a `size-adjust` that shrinks a face
   wider than Liberation Sans back onto the width the layout estimated with, and
   falls back to Liberation of its own class when the catalogue lacks it. The
   declared string is checked against the charset BEFORE the lookup — a hostile
   value containing "Inter" is dropped, not matched.

   The same rule governs how things MOVE. One easing (`easeOutCubic` — linear was
   what made the first version read as generated), one cue rhythm, one kicker,
   one texture, all in `composition.js`: five compositions with five notions of
   "an element arrives" is four of them drifting. A kicker says `sceneLabel`, the
   film's own structure, and **not** a schema field — a surtitle a model writes
   about a film it cannot see is the guessed token `theme.ts` refuses.

   **A film in which nothing moves must not be producible by accident**, and one
   was: `kenBurns` defaulted to `static`, an optional field is one a model omits,
   the compose prompt called `static` "the calm choice", and `overlay` had no
   movement field at all. So the defaults are moves (`DEFAULT_KEN_BURNS`,
   `DEFAULT_OVERLAY_MOVE`), `static` stays in the enum as something a document
   ASKS for, and the whole motion of all five templates is `sceneMotion` in
   `composition.js` — the `.jsx` files read it, which is what lets
   `tests/video-motion.test.js` prove by arithmetic that no scene's last frame
   equals its first on a document with nothing optional filled in. A term is
   reported only when the composition draws it: a `caption` progress on a scene
   with no caption is a number that moves while the frame does not. The kicker is
   the case that catches people — it exists only when the FILM has several scenes,
   so `planTimeline` puts `sceneLabel` on the entry and both the motion and the
   composition read that one value.

   `overlay` is the case worth understanding, because "no camera move here" was
   read as "nothing moves". The rule is about AMPLITUDE. A pan spends 4% of travel
   on a 12% overscale — an eighth of the interface cropped, a twentieth sliding
   past; `move` spends 1.2% on 3%, which stays inside the margin, so every pixel
   visible at rest is visible on every frame. That is why it has no `still`.
7. **The model composes from that catalogue, and naming is not describing.** What
   comes back is a name out of a closed enum — a ground, a block, an anchor — so
   the variety costs nothing the founding rule was protecting. `compose.js` no
   longer offers a menu of layouts: the ordinary call offers `composed` alone and
   the prompt is the manual for the blocks, three sentences per block of which the
   third says how it FAILS, because a model shown twenty-seven blocks uses
   twenty-seven of them. The five stay reachable by NAME, one card and no blocks,
   for a caller that has a form for one.
   Every bound in that prompt is READ from the schema — `signature()` walks the
   zod object and prints `≤70`, `display|title|subtitle = title` — and the same
   walk builds the decoder hint, so the two cannot disagree. A floor retyped in a
   prompt drifts from the validator and the call is already spent when it does,
   which is why the suite checks both directions: the printed bounds are
   `BLOCK_LIMITS`'s own, and no line of prose in the catalogue contains a digit.
   The **selection** decides what is offered: three blocks and one ground need a
   picture (how many is read off `min()`), so an empty one leaves twenty-one
   blocks — and a picture-bearing film proposed anyway is refused **by naming what
   is still possible**, never with a bare no. That is why `/compose` accepts an
   empty selection at all.
8. **No text in a film is illegible, and arithmetic is what says so.** Two real
   exports shipped a dark green headline on a near-black frame: `theme.ts` emits
   only the tokens a direction *stated*, the rest were filled from a fallback,
   and an ink written for paper met a ground written for a cinema inside an mp4.
   So `resolveTheme` resolves background/ink/surface as a **pair** — a stated
   dark ink gets paper, not the dark default — and then every run of text is
   measured against the surface it is really painted on (`legibleOn`) and
   corrected. Derivation respects the design; measurement makes it safe. The
   floors are the audit's own 4.5/3, the repair tries the theme's own colours
   before black or white, and a run that cannot clear the bar degrades rather
   than failing the export (Q1). `composition.test.js` sweeps all five palettes
   across a dozen real themes.

   The list **ends at `INK_FLOOR`, pure black**, not at the `#101014` the
   compositions prefer. Black and white cross at 4.58:1, so an opaque surface
   always has an answer; a near-black moves that crossing to 4.36:1 and opens a
   band of mid-tone grounds where the search stops a tenth of a point short of an
   ink that was right there. Preferred first, reachable last.

   Decorations are in the sweep too, and they are the two ways this guarantee
   gets undone by accident. An accent run (`accentFirst`) is resolved with the
   veil **locked**: darkening a photograph so a kicker can keep its colour is a
   trade an ornament does not get to make. A background is a **`tint` on the
   surface**, not a layer over it — a glyph on a field of hairlines sits on one of
   two known colours, and the palette measures both, which is why the composition
   paints the texture by reading that same object back. And measuring it is only
   half: the texture is the one layer that cannot be raised, so `texturedGround`
   **drops it** when the bare ground carries every run and the tinted one does
   not. A decoration yields to a word; it never yields for nothing.
9. **The `theme` is attached by the server, never written by the model.** It is
   not in `VideoTimelineSchema` at all, so a model that invents one is refused
   like an `audio` key; `attachTheme` puts it on `RenderTimelineSchema`, on both
   `/compose` and `/render`, and always **after** the model's document has been
   validated. Nothing of it reaches the prompt. It carries only what somebody
   **declared** — a guessed colour burnt into a film cannot be seen through —
   and nothing in it can become CSS: hex only, ONE font family name, an integer
   radius.

   **And "declared" has two sources, in that order: the BRIEF, then the
   dossier.** The distinction the rule was always making is *the user stated it*
   versus *the model guessed it*, not brief versus direction — a brief that says
   "fond noir" is a statement by the same person the DESIGN.md came from, made
   more recently and about this film, so it wins **token by token**
   (`mergeFilmTheme`): asking for one colour must not cost the project's
   typefaces. `briefTheme.ts` turns the prose into the `- Label: #hex` grammar
   `designTokens.ts` was written for and hands it to `themeFromDesign`, so role
   resolution, the hex charset and `parseDesignSpec.stated` stay one
   implementation. Three things keep it a reading rather than a guess: a colour
   is taken only when the brief also says what it is FOR (a role word within
   three words, or the `X sur Y` idiom) — "en rouge et noir" yields **nothing**,
   because which of the two is the ground is exactly the unseeable guess; the
   named-colour table is closed and its hexes are chosen once in code, like
   `THEME_FALLBACK`'s; and the panel PRINTS which roles it understood, because a
   reading nobody is shown cannot be told apart from a request that was ignored.
   A brief's ground meeting a dossier's ink is safe rather than lucky — every run
   is still measured by rule 8 and degraded until it can be read.
10. **The sixth template is not a sixth look: `composed` is a stack of BLOCKS.**
    A scene is a background plus one to eight typed layers, the model picks the
    blocks, their order, their zone and their parameters, and the variety becomes
    combinatorial instead of a choice among five. It does not reopen rule 1 and it
    is worth checking that it does not: every `kind` is a name out of a closed
    enum of twenty-seven, every one is a component in
    `worker/video/remotion/blocks/`, and every field is a bounded integer, a
    closed enum or a `line(n)` — no colour, no font, no CSS unit, no coordinate.

    Four things to know before touching it:

    - **`VIDEO_TEMPLATES` and `EDITABLE_TEMPLATES` are no longer the same list.**
      The schema, the worker, `PALETTES` and `MOTIONS` are keyed on the first
      (six); the panel's selector, `draft.ts`'s flat record and the compose
      catalogue on the second (five). `composed` has no row shape, deliberately —
      it is the entry whose whole purpose is that nobody chooses a layout.
    - **`anchor` is a zone and `enter` is a rank**, not a pixel and not a delay.
      Blocks sharing a zone stack; blocks sharing a rank arrive together; an
      absent rank means the position it was written in, because zero would make
      every silent document a pile (rule 6's lesson, again).
    - **The zone becomes a box in `composedLayout`, never in the `.jsx`** — the
      same reason the motion is there. A `padding: '6%'` draws a plausible frame
      and cannot be asked whether anything crossed it, and it was wrong twice: a
      CSS percentage resolves against the WIDTH on all four sides, and 6% is a
      broadcast margin on the one ratio that exists to be posted (9:16 keeps the
      feed's own bands, `VERTICAL_SAFE_*`). A row is split among the columns that
      are USED and a band among the rows that are, because `anchor` defaults to
      `center` and a fixed third of a 16:9 frame is five characters of display
      type on a line and 295 px of height for the whole scene.

      **And the margin includes the DRIFT.** The boxes tiled the safe area
      exactly while the whole stack translates by `±COMPOSED_BLOCK_DRIFT/2 × base`
      across a scene, so the top band crossed the safe top on the last frame of
      every one of them — 8.6 px, found by measuring the ink of a rendered corpus
      rather than by reading. `composedLayout` lays out in `composedFrame`, the
      safe area less `driftRoom(base)` on each of those two edges;
      `composedSafeArea` stays the PROMISE, so "the boxes are inside the frame"
      and "the frame plus the drift is inside the promise" are two sentences a
      test can say separately. Same trade `overlay` makes with its amplitude.

      **And the drift is not the whole movement.** The same defect one amplitude
      over, on a witness with no 3D block in it: `imageFrame` over `dateStamp` on
      9:16, and the stamp's ink under the safe bottom on every frame it was still
      arriving on — every entrance in this catalogue comes from BELOW, 26 px there
      against the drift's 9. `BLOCK_ENTER_TRAVEL` is the amplitude as a table,
      because five families measure an arrival against different things (a body
      line, the run's own size, the card's own box), and it is a MIRROR of
      constants under `blocks/` — `composition.js` cannot import a block, since
      `blocks/media.js` imports it — held row by row by `composition.test.js`. The
      room comes off the GRID and not off one band: taken out of the bottom band
      alone a 105 px band paid a quarter of itself, taken off the grid it is 2% of
      the frame. Only the last used band is measured (the only one ending on the
      frame's bottom) and only with no foot reserved; a `full` zone pays its own,
      off its own box. `funTitle` is deliberately absent: it travels UP and bought
      the room in its own appetite, which is the better fix and the block's.
    - **A block inhabits the box it is given, and that box is its OWN.** The rule
      is at the top of `composition.js`; six real exports are why. A block drew a
      fixed fraction of the FRAME — `base * 0.18` for an `equalizer` whether it
      was anchored `center` or `full` — so every scene was a small element
      floating in a large void, which is the "rudimentary" the user kept naming.
      Three pieces, and none of them is optional: `composedLayout` publishes one
      box per block (`zone.layers[i].box`), divided by `BLOCK_APPETITE` — the one
      weight table, in units of the body type size, because a title wants height
      and a rule wants almost none; `TYPE_ROLES` + `solveTypeUnit` are the one
      type scale, solved per STACK against its zone, which is what stops a
      `counter` from crushing the `heading` beside it (four fractions of `base`
      decided by four authors is what did); and `blockExtent` is what a block
      draws in a box, pure, so `composition.test.js` can prove that doubling a box
      doubles the drawing and that the content fills `BOX_FILL_FLOOR` of it.
      The only reads of the frame left are the three `CONSTANT_METRICS` — a
      hairline, a radius, the grid's gutters — each bounded at a quarter of its
      box, by ONE `constantMetric` in `composition.js`: it was three, written in
      parallel from one paragraph, and the three disagreed on the degenerate box
      with a test pinning one of the answers. `MEAN_GLYPH_EM` is not a new number:
      it is the constant `verticalCaptionSize` was calibrated on, now written down
      once and tested.

      **A role is a notion of the SCENE, and a field is part of the scene.** Per
      stack was the right denominator and the wrong scope: a `kicker` alone in its
      column was sized against a column nothing else was in and came out three
      times the `heading` beside it. `harmoniseUnits` bounds a stack by the scene's
      own order of roles — an INEQUALITY, never a shared unit, because a narrow
      column must still be allowed to compose smaller, and a scene-wide unit is the
      smallest zone's answer imposed on the frame. It compares a stack with other
      stacks only: inside one, "as large as its zone allows" is the guarantee the
      boxes were written to give. And the collapse that hands a lone block the
      whole safe area may only drop a track that is EMPTY, which a block anchored
      `full` is exactly what stops being true — so a field claims every band (and
      no column: a height sets a type size, a width sets a measure). A field alone
      on a scene still takes the frame.

      **Bounding the drawn SIZE was half of it**, and the next ten exports showed
      the other half. Two runs of one role were never compared, so a `logoType` in
      a corner came back at 140 px beside a 41 px `heading`; and an inferior role
      was allowed to be exactly as large as a superior one, so a surtitle matched
      its headline's cap height — `TYPE_ROLES`'s own sentence says why that is not
      the order but the collapse of it. There are two bounds now: the ORDER, on the
      drawn size, for a strictly superior role (a superior run held back by its own
      measure still draws what it draws), and the SCALE, on the UNIT, for a role at
      least as high. Two clauses hang off it — a **field's unit is the ceiling for
      everything laid on it**, because a `full` block belongs to no band and leaves
      a cell zone with nothing to be compared with; and the lowering stops at
      `BOLD_LARGE_PX`, because past that bar `palette.accent`'s 3:1 floor is not
      licensed and a cap that crosses it has taken away the ink's licence rather
      than made a scene quieter.

      **The bands are divided by appetite too**, which is `stackIn`'s rule one
      level up and what makes the above a tidy-up rather than a rescue: every zone
      then reads the same unit by construction. And the field tier of
      `BLOCK_APPETITE` is what a field is worth when it IS the scene — twenty-two
      units, not nine. The floors ("below what height does a chart stop being a
      chart") were being read as an exchange rate between a box and a type size, so
      a full-frame `barChart` declared a body line to be 130 px and set its own axis
      labels at 85.

      **A WORD IS NOT CUT IN HALF, and the size is what says so.** `textLines`
      packs characters, which is the only wrapping an estimate with no browser can
      predict, and for two passes `word-break: break-word` was read as the model
      that made it true. It is not: CSS puts an over-long word on a line of its OWN
      and breaks inside it only when it still does not fit. A rendered frame is
      what settled it — `NEUF SEIZIEMES` in display type came back `NEUF S` /
      `EIZIEME` / `S`, the one defect here a viewer reads as broken software rather
      than as a small heading. So the type is BOUNDED by its longest word
      (`wordCeiling`, folded into `shapeCeiling`, one bound for the whole
      catalogue), and the declaration stays as the last resort it always was —
      `blocks.test.js` still requires it of every kind with a wrapping run, and the
      panel family still asks the same bound about the width its padding leaves.

      **A band is bounded by what its stack can DRAW, and the rest of an empty
      frame is the DOCUMENT's.** An appetite is a want and `shapeCeiling` is where
      a run stops growing, and for one pass they were read as one number: a
      measure-bound stack asked for a band on its appetite and drew a fifth of it,
      and the four fifths came out of the blocks beside it. `waterFill` caps a
      band at what can be drawn in it and hands the surplus to the bands that can
      spend it. When none can — `extrudedType` with the word RELIEF alone on 9:16,
      7% of the frame's height — there is no arrangement of boxes that fills it: a
      line of type has an aspect ratio and a portrait safe area has another, and
      the only two things that would are cutting the word (`wordCeiling` refuses,
      and a rendered frame is why) or crossing the feed's own margin. What the
      layout owes there is that nobody is CHARGED for the air, which is the box
      being the block's own extent and the band being bounded.

      Three consequences, and none of them is optional. `runAdvanceEm` measures
      every run on its OWN glyphs: the flat sentence average is 0.52 against the
      0.73 capitals really set at, so a bound computed on it would have changed
      nothing — and `meanAdvanceEm`'s floor is what makes that a correction of the
      runs the average was wrong about rather than a new scale. There is a FLOOR,
      `WORD_FIT_FLOOR_PX` = `BOLD_LARGE_PX`, because a URL or a German compound is
      longer than a narrow cell at every legible size and the answer cannot be a
      unit tending to zero; under it the run is not bounded **at all** and the
      break is the decided lesser evil, which is `texturedGround`'s rule one level
      up — the type yields to a word and never yields for nothing. And
      `BOX_FILL_FLOOR` is restated rather than dropped: a bounded block fills its
      MEASURE exactly and gives back HEIGHT, so a `fills: 'both'` kind whose text
      is one long word leaves a box under three quarters full. That is honest, and
      it is checked on a degenerate corpus of its own rather than left as prose.

      **A SUBJECT takes the scene; a piece of FURNITURE takes its part.** "A lone
      block is the scene" is right about a picture, a chart and a headline and wrong
      about seven kinds — a `lowerThird` alone over a photograph came back as a
      full-frame card hiding three fifths of it. The test is not how much text a
      kind carries but where its SIZE comes from: a subject is dimensioned by what
      is around it, a piece of furniture by the FORMAT, and a lower third that fills
      the frame is not a bigger lower third but a card. `BLOCK_FURNITURE` names the
      seven and argues each; `furnitureCeiling` is the whole cost — the safe height
      over `SCENE_UNITS`, which is `BLOCK_APPETITE`'s own field tier and not a
      second density. Three things keep it small: it bounds the UNIT and never the
      box (so `stackIn` still hands the block a box it fills), it measures against
      the SAFE AREA and never the zone, and it applies to a stack that holds nothing
      else — lowering a unit for a `kicker` over a `heading` would set the headline
      at a surtitle's scale, and a mixed zone was already right because `stackIn`
      divides it by appetite. Two clauses, both the same sentence — a block sized by
      the format sets no scale for anything else: furniture anchored `full` is **not**
      a field, and a furniture stack is skipped by `harmoniseUnits`'s SCALE bound,
      or a `barChart` beside a `kicker` composes at 43 px instead of 56 and draws
      three quarters of a frame it has all of. The ORDER bound still applies to it,
      because an inversion is what an eye reads whatever made the band small.

      **And a field is not a uniform surface: it says where it sets type.** A
      `kicker` anchored `bottom-center` over a `barChart` anchored `full` landed
      exactly on the chart's row of labels — both at the right size, so the conflict
      was positional and no scale rule could see it. The field DECLARES
      (`FIELD_FOOT`) and the cell does not move, because moving it would relocate
      the one composition decision a document makes and because only the block knows
      where its own caption goes. The bands are then split over the safe area LESS
      that foot. Three things make it exact: the LAST block of the `full` stack is
      what is measured, the unit is the field's own from before `harmoniseUnits`
      (which only lowers), and the field is PINNED to the edge it declared — centred,
      a shrunken field would draw its caption above the band the cells were kept out
      of. The entry condition is `fills: 'both'` and `clock` is why it is written
      down: a dial floats in its box, so its label is not at the foot of it. A field
      with no text declares nothing and forbids nothing, which is the case the
      repair must not break, and `composition.test.js` checks the guarantee against
      `barChartLayout` and its two neighbours rather than against the reservation.
    - **Legibility runs through `composedPalette` and nothing else.** Three
      surfaces — the ground, a panel, the accent fill — and a block reads a run
      rather than choosing a colour. The ground is a RANGE: a gradient is sampled
      along its ramp (two ends clearing 3:1 does not prove an ink is outside the
      band between them), an animated texture is measured at its maximum and
      fades only downwards, and the tint yields whole when it is what makes a line
      illegible.

      **A block anchored `full` is a second ground**, and that sentence was
      missing until an export showed eighteen accent bars meeting an accent word
      at 1:1 in the middle of a frame. A scene that stacks anything on a `full`
      block (`stackedField`) resolves its own palette: the field enters the
      measurement as the colour it PAINTS — `FIELD_PAINTS` is that table, and it
      exists because "the accent" was true of five blocks out of six. The sixth
      is `solidScene`, painted at two brightnesses in an ink of its own, and a
      second export showed both halves of the omission: the solid was
      `palette.display.color`, the same ink as the heading standing on it, and the
      field it made never entered the measurement at all. So a solid is measured as
      the two ends of its Lambert segment (`solidShading`'s own proof, one layer
      out), its material is the ORNAMENT's run resolved on the BARE ground — the
      fixpoint argument the accent run already makes — and `fieldPaints` answers a
      SET, which is also the palette cache's key. Whatever the paint, the field is
      a tint sampled along its own density, and it cedes DENSITY
      down `FIELD_ALPHAS` — which starts at 1, so the common case pays nothing —
      before the texture is given up. Two consequences: the accent run stays
      measured on the BARE ground when the field READS that run — `globe`, the
      two flat charts and the rest of the accent family paint `palette.accent`
      itself, so republishing it in a fallback ink repaints the field in it and
      the surface measured stops being the surface painted. That is ONE case and
      the code had it as the general one: a `kicker` over a `gallery` measured
      1.03:1 at the pixel, over a `waveMesh` 1.36:1, against a floor of 3. The
      ornament a scene publishes is resolved a second time on the surface that
      WON — never inside the ladder, which would fade a photograph so a surtitle
      could keep its colour. And the density
      is an opacity on the ZONE, so the twenty-eighth block cannot forget it.
      `palette.groundTint` is what gets painted, `palette.ground.tint` is what got
      measured, and they differ by exactly the field.

      Three corollaries, and the third is the one to read first. **A floor is
      chosen by type ROLE, never by the run a surface happens to offer** — a
      `codeBlock`'s `plain` lines are the bulk of a panel and are running text, so
      the panel carries a FOURTH run, `panelText`, at 4.5 and full strength;
      before it, twenty lines of 21 px monospace shipped on `panelDisplay`'s 3:1.
      **A `ground` progress follows the PAINT and not the kind**: the three
      animated grounds move by moving a tint that yields, so `ComposedSceneVideo`
      passes `groundPainted(palette)` into `sceneMotion` instead of the motion
      guessing. And **the sentence that hid all of this is still in the tree, as
      history**: "it carries no text, so the only thing it can get wrong is
      spending contrast something else needed". Every block that is a surface now
      says why that is false of it.

      **A PHOTOGRAPH is the fourth paint, and it is BOUNDED rather than measured.**
      `gallery`, `carousel`, `imageFrame`, `photoStage` and `photoRing` anchored
      `full` are a field of pictures nobody in this process has opened, and the
      gap was named in `gallery.jsx` for two passes before an export made it
      urgent: a `heading` over a `photoStage` — the plainest scene there is —
      measured the panel's BODY and shipped white on pale wood at 1.68:1. So
      `picture` enters as the two ends any picture lies between, black and white,
      as two tint LAYERS at the field's density and never as an alpha on the
      ground (a stage paints a lit body BESIDE its photograph, so an alpha is a
      product where a union was wanted), with no `FIELD_RAMP` (one opacity, not a
      range) and with the veil LOCKED (a picture block is painted over the ground's
      veil, so raising it buys a run on the picture nothing). What cedes is the
      density, and the rung it lands on is measured: 0.4, which is MORE of the
      picture than the same theme keeps on an `image` ground.
    - **One block costs a dependency, and it was measured before it was taken.**
      `solidScene` needs `three`, `@react-three/fiber` and `@remotion/three` —
      MIT, no native binary, +32 MB on a 1.57 GB image, +4 s on an 83 s build,
      and +0.9 s of render per second of film against the 1.7 s/s the deadline
      leaves spare. In `worker/video/package.json` only, which is what keeps that
      a non-question for anyone who never builds the image. A wireframe was in
      the enum until it measured 2.7 s/s and 16× the bitrate; Skia was refused at
      +461 MB of prebuilt binaries for four platforms this container cannot run;
      a syntax highlighter was refused because its output is thirty unmeasured
      hex values and the palette offers four measured runs. `funTitle` and
      `codeBlock` are what those two became without a package. The numbers and
      the reasoning are in `docs/video-export.md`.
      Half of what `setPiece` means is now **bounded by the layout rather than by
      the prompt**: a solid's canvas is a share of its own BOX, so a scene naming
      eight of them draws what one frame draws, and
      `tests/video-composed-frame.test.js` proves it. "At most one in the whole
      film" is therefore about attention, and the card says the true cost — a set
      piece in a crowded stack does not get expensive, it gets small.
    - **Two ornaments only a rendered frame catches.** A full-measure rule follows
      the edge the DOCUMENT chose: `heading`, `kicker` and `textHighlight` reveal
      theirs with a `scaleX` whose origin is `--mocky-rule-origin`, the zone's own
      `textAlign` inherited (one table, and the three keywords coincide), because
      hard-coded `left` under a centred stack sat flush against a margin the type
      does not use — beside a `separator` the flex row had centred. `quote` keeps
      `left` and says why: its rule grows out of the quotation mark. And a `stack`
      shadow is drawn only when the accent is a different colour from the ink:
      a direction stating one green for `text` AND `accent` resolves both runs to
      white, and `MOTION` came back struck twice. `STACK_SEPARATION` is just past
      "the same colour" on purpose — the copy carries no glyph, so a 3:1 bar would
      delete the treatment on the themes that render it correctly.
    - **A GL canvas is sized for what a block DRAWS, not for the object it is a
      picture of.** Two exports came back with the globe's right half stopping on a
      straight vertical line — the defect a viewer reads as broken software — and
      the sphere was innocent. `GLOBE_RADIUS` is `SOLID_BOUND`, "the exact radius at
      which a ball touches the edge of its canvas and never crosses it", and the
      block hangs four things off that ball that are not on it: a connection bowed
      by `GLOBE_ARC_LIFT` (`1.16 R`, 64 px outside at full frame), a marker sphere
      centred ON the surface, a ripple ring in the tangent plane, and the dot
      SPRITES, which are pixels around their own point. Against 2% of rounding.
      `globeShell` is the closed-form bound and it reads the BLOCK, so a globe with
      no ornament pays nothing; `blockExtent`'s claim is untouched, since a globe
      still draws to the minor side of its box — what changed is which part of the
      drawing touches the edge. The other eight were measured the same way, by the
      ink of a rendered corpus, and none of them crosses.

      The COLLISION is a different question and `FIELD_FOOT` does not extend to it:
      a foot is at an edge and leaves one contiguous run, a `fills: 'minor'` subject
      is in the middle and leaves two disjoint ones — a stack cannot be laid out in a
      hole, and on 16:9 the reservation would leave the cells nothing at all. So the
      SUBJECT is what moves (`clearOf`), because `full` is the one anchor that names
      no position: it takes the grid rows no cell holds, when those are CONTIGUOUS,
      and keeps the whole frame when they are not — a `center` cell is exactly what
      makes them two runs, and a circle cannot be in both. Two clauses hang off it: a
      scene with no cell at all keeps the frame (there is nothing to be out of the
      way of), and a subject that moved stops being the scene's SCALE — nothing
      stands on it any more, and leaving the flag on would cap every heading at the
      unit of a block solved against a third of a frame.
    - **Nothing in `blocks/` imports `remotion`, writes a colour, or eases.** The
      frame arrives as `progress` and `life`; that is what lets `blocks.test.js`
      load the registry in Mocky's own suite and prove it matches the schema in
      both directions. `blocks/index.js` is a map and nothing else, so
      twenty-seven people can each own one file without touching the same line.
11. **A Motion Ultra KIND is a doorway into that catalogue, never a sixth template.**
    `server/video/kinds.js` — ten of them (`hero`, `background`, `opening`,
    `banner`, `showcase`, `figure`, `exploded`, `globe`, `mark`, `story`; `opening` is Muse's
    Vidéo · Motion: rich and wordless, scrubbed at the top of a page), and each resolves to nothing
    but a subset of `BLOCK_KINDS`, a subset of `BACKGROUND_KINDS`, one
    `ASPECT_RATIOS` value and a window inside `TEMPLATE_LIMITS.composed`. What
    comes out is an ordinary `composed` document: the worker never learns a kind
    existed and a draft saved before this parses unchanged. It NARROWS and never
    argues — the blocks it does not offer are absent from the catalogue and from
    the decoder hint, which is `availableBlocks`'s own lesson a third time — and
    it may never add back what the selection or the 3D permission withheld.
    Three things to know. A narrowing can STARVE a kind without emptying it:
    `globe` with no 3D still has `map`, `heading` and `kicker`, so the question is
    asked of `signature` and the refusal names the door to knock on. `background`
    is the proof of the mechanism (no block that sets type, no `image` ground) and
    of the degradation (`soundWave` and `equalizer` keep it alive on an account
    without 3D). And the enum is **published on `/status`, not mirrored** — a
    sixth hand-kept mirror in a feature bitten by four is the one thing this could
    not afford, so the panel reads ids and bounds off the server and the prose a
    person reads is `muse.motionKind.<id>` in both dictionaries.

    The **direction** now reaches the model and the **theme** still does not.
    `directionBriefFrom` reads the same markdown `theme.ts` reads, for the WORDS:
    they travel in the USER turn as data (Q5) and decide what gets COMPOSED, while
    the colours keep travelling as `theme`, attached after validation, never in a
    prompt. Every hex triplet is dropped from the extract — the colours are
    already exact elsewhere, and repeating them only invites the one refusal that
    costs a whole paid call.

    **A film cannot enter the preview iframe, and that is a boundary rather than a
    gap.** The srcDoc's CSP has no `media-src`, so it falls back to
    `default-src 'none'` and a `<video>` is refused; and `GET /api/video/:hash` is
    session-guarded while the frame's origin is opaque, so a `SameSite=Lax` cookie
    is not sent and the route answers 403. Either alone is decisive. A scroll
    sequence works because it is JPEGs under `img-src *` from a deliberately
    unauthenticated route; a film is one private `.mp4` and there is no ffmpeg on
    the export path. So the film is attached to the SCREEN (`AttachedMedia`) and
    drawn on the canvas, and `muse.motionCost` says so before the box is ticked.
    Do not "fix" this by adding `media-src` or by opening the route.
12. **The heavy set is the `full` tier's, and it is gated in two places.** The
    continuous 3D world (`background: {kind: "world"}`), the swarm that draws a
    title (`letters: "particles"`) and the two transitions that move both scenes
    (`cube`, `dive`) need the account's 3D permission AND a server an
    administrator set to `full`. `FULL_TIER_*` and `fullTierFeaturesIn` in
    `server/video/three-d.js` are the one list; `/compose` leaves them out of the
    prompt and the decoder hint elsewhere, `/render` refuses them by name.
    `iris` and `liquid` are masks like `pixel` and are offered everywhere.
    The world is ONE place per film — the camera is a function of the FILM's
    frame, not the scene's — and it is legible by construction: every surface is
    the ground mixed with the accent at a share of one reach, measured like a
    mesh, with fog carrying it back to the ground.
13. **A film in a page says almost nothing, and the words are COUNTED.** The
    brief such a film is composed from is the page's own request, so a model
    asked for a film "about" it retells the products and the plans — into an mp4
    nobody re-renders when they change. `placement` (the dossier's section and
    why) turns the brief into "the page this film is part of", the system turn
    gains "A FILM IN A PAGE", and each kind carries a word budget
    (`MOTION_KIND_SPECS[kind].words`) that `text-budget.js` counts against by
    walking the SCHEMA — an enum value is not a word. Over budget, the MODEL is
    asked again, once; a second answer still over is kept with a notice (Q1).
    Nothing here truncates a document.

14. **Historical since 2026-09: no film is made on its own.** The composer's
    animation switch is gone (page animations are always on, `withAnimations`),
    and with it `decideFilm`, `dossierMotionRequest`, `placeFilmInScreen` and its
    readers (`filmSectionIn`, `filmCovers`, `filmTextRuns`, `lib/screenSections.ts`). A
    generation makes a film only as Motion Ultra's video background. What follows
    describes the automatic path as it was; `pageScenesIn` still feeds the video
    background and the Motion Ultra panel.

    **A film composed for a page is TOLD what that page already draws in 3D.**
    A screen came back with `<Scene3D preset="grid">` full-bleed behind its
    content and a film whose ground was `world` with a `particleField` over it:
    two unrelated three-dimensional things on one screen, neither aware of the
    other. The composer cannot see the page — it reads the page's own prompt —
    so `pageScenesIn` (Babel, I1) reads the presets off the generated source and
    they travel as DATA in the user turn: the object in plain words, whether it
    is a surface or a box, and the names in this catalogue that draw the same
    thing (`PAGE_SCENES`, held to `SCENE3D_PRESETS` by
    `tests/video-page-scenery.test.js`). Names only — no hex, for rule 11's
    reason. Three things hang off it: the echo is filtered by what the request
    actually OFFERS (a name the selection withheld is a name the schema would
    refuse), `world` is narrowed away when the page's own scene is a surface
    (that ground is a second world, and the advice about it goes with it), and
    the edit that PLACES the film deletes the scene in the section it lands in —
    the film cost a render, the scene is one line, and a `<Scene3D>` under a
    video is a WebGL context nobody can see.

    **And the film is never the SECOND animated background.** A brief asking for
    "un fond animé en 3D" is answered by the page itself, so `decideFilm` takes
    `pageAnimatesBackground` — a `<Scene3D>` laid out as a surface, or a
    full-bleed layer with an `animate-` class — and turns a `background` film
    into another kind, dropping the section and the reason with it (they were
    chosen FOR a background, and anything else put there is a film over a moving
    backdrop). `INSTEAD_OF_BACKGROUND` is that order; nothing on offer means no
    film, which beats a second background.

    **And it lands INSIDE a section the page already had.** One placement came
    back with the film in a band of its own at the top — the site began below the
    fold and the first screen was a video with nothing on it. The instruction
    says not to, and an instruction is not a guarantee: `filmSectionIn` reads the
    result, and a film outside every id the screen already had is not written
    back. The screen keeps its code and the film stays ATTACHED, which is where a
    film with no placement lives anyway. The same pass no longer empties the
    section it lands in: it deletes the `<h1>` the film's own title would collide
    with and keeps the eyebrow, the subheadline and the buttons.

    **And the film is not a CONTAINER.** The next placement landed in the right
    section and was wrong anyway: the hero's whole grid came back INSIDE the
    `<MotionFilm>` — an interactive map, its photograph, its pins — in an
    `aspect-video` box over a film that had already burnt its own title. Nothing
    there was invented. The component lays its children ON the video, the
    catalogue recommends exactly that for a hero, and the instruction for a
    `hero` film was still offering the page's headline two paragraphs above
    telling the model to DELETE that headline; a model handed a contradiction
    resolves it by inventing. So the hero sentence is now read off the film (one
    that carries its own title asks for nothing over it), a paragraph names what
    may STAND on a film — type, buttons, a badge, never a picture of the page's
    own and never a section, a column or a grid — and `filmCovers` reads the
    result: a placement with an `<img>`, another moving surface or a painted
    background among the film's OWN children is not written back, the same
    degradation as a film outside every section. Refused rather than repaired,
    because unwrapping would move a column of the page to a place nobody chose
    and asking again is another paid call for a layout the instruction now
    describes twice.
15. **A film that LOOPS hides its seam in one of two ways, and the model picks.**
    `loop` is a root field: `mirror` plays forward then backward — an exact loop,
    twice the frames, and only for a film with NO WORDS (`loopIssues` refuses the
    rest at both doors) — and `blend` dissolves the end into the beginning, which
    works with words and costs `LOOP_BLEND_MS`. The arithmetic is in
    `composition.js`; `Looped.jsx` applies it around all six compositions with
    Remotion's `<Freeze>`, so no composition knows a loop exists. It is counted in
    `totalDurationMs` on all three sides, or a mirrored film dies on its own
    deadline halfway through.

16. **Mocky's own DRAWINGS come into films as the `drawing` family**, first
    `isoFigure` (2026-12-14): the page's technical figure, exploded. Three
    things. Its geometry is COPIED from `snippets/Figure.ts` into
    `blocks/iso.js` and held by `iso.test.js`, which evaluates the page's own
    source — a next derived drawing (plan, pop-up card) does the same, never a
    second drawing of the same thing. Its numbers are coordinates in the
    OBJECT's grid, the one exception to "no coordinate". And **the look decides
    the place**: a `plate` wants the frame, a `mark` a corner, so
    `BLOCK_APPETITE.fixed` may be a function of the block (`blockShape`) and
    every card in the compose prompt ends with `place it` (`BLOCK_NOTES.where`,
    the user's rule: the model must know where a style renders well before it
    anchors it). A new block writes its `where` too. The drawing carries the
    page's WHOLE vocabulary (rod, slope, face details) plus a finish computed
    from the solids alone (`isoFinish`: shadows, shaded walls, catch-lights,
    seams) — "moche" was the verdict on the version without; detail must not
    depend on the model.

17. **A block that TRAVELS: `key`** (2026-12-14). A block of the same kind and
    key in the next scene is one element (`carriedLayers`): it starts on the
    last scene's `drawnRect`, is drawn in its new box and moved there by a
    transform, the other blocks wait (`CARRY_LEAD`), and a block whose layout
    changed shape hands over to its old copy (`ghostTransform`, `carryFade`).
    The prompt teaches it as STAGING; the user's complaint was every film being
    words-left, picture-right. `drawnRect` must stay what the wrapper really
    draws: a block that draws OUTSIDE its extent breaks the cut (the plate's
    legend did, until it was set around the square).

18. **A free scene has a KIT: `window.Mocky`** (`worker/video/freeKit.js`,
    2026-12-14), loaded before the model's code — curves and springs, a camera,
    Mocky's technical figure as lines that draw themselves and parts that come
    apart, masked words, grain and light. One plain script: the worker reads it
    as text into the scene's sandboxed document, the browser preview imports the
    SAME file `?raw` — never a second copy. Pure functions only (no clock, no
    die), backtick-free, its figure held to `blocks/iso.js` by
    `tests/free-kit.test.js`. The prompt teaches DIRECTING (shots, a moving
    camera, transformations, one hero moment, contrasting tempos) because the
    user's verdict on every film before it was "PowerPoint 2010". The worked
    example is `worker/video/freeExamples/espresso.html`; a change to the kit is
    LOOKED at by rendering it. A shot is framed with `fig.box`, `Mocky.shot`
    and the camera's `keep`, never by aiming at `fig.point` — a part's TOP: a
    café film aimed there sank the grinder and cut its base off on every
    push-in. The Motion panel OPENS on this free scene (the **Motion Ultra**
    tab, then **Motion**) wherever the account may write one; the block montage
    is the last tab. Four things the second film made by hand taught
    (`freeExamples/atelier.html`, 2026-12-15, the opening of a page about
    sticky notes): a solid's `tone` may be a HEX colour, because the four tones
    are greys of the ground and the ink and the desk came back grey;
    `Mocky.between` is the camera between two shots, zoom by ratio; `fig.draw`
    multiplies the alpha it is given instead of writing over it (a streak was
    five opaque copies); and a point the kit returns reads as `[x, y]` AND
    `.x`/`.y` — a model read `fig.point` as an object, every coordinate after
    it was NaN, a canvas ignores NaN in silence, and its film lost its plan and
    its labels with no error.

19. **A written film is WRITTEN by Muse and ADDED to a screen** (2026-12-14).
    `lib/video/filmBrief.ts`: one call (purpose `film-brief`) writes the brief,
    the length and the format from the request and the direction — "Écrire
    avec Muse" in the panel, and Muse's Vidéo · **Motion** and **Motion Ultra**
    for a new screen (`makeWrittenFilm`, made after the pictures: Motion needs
    them, Motion Ultra gets none). A
    failed call is the request itself and is SAID (`fromMuse: false`). The
    panel's button is **Ajouter**: render, then `addFilmToScreen` runs
    `editScreen` with `filmPlacementInstruction` and `forceCaps` (the film's
    component is never selected by words). The sequence's overlay takes no
    clicks, so the hero's buttons go AFTER it — a weak model put them inside
    and put the film above the nav until the instruction said both. An OPENING has
    no title (a Motion Ultra film's part names are its only words) and the
    page's words go on the film's lower left in one full-size block
    (`GeneratedVideo.shows` for a new page): a sequence centres its children,
    and a rendered test had the page's headline on the film's subject AND the
    film's own title under it. And an opening OPENS FULL (`opening` on
    `/api/video/free/compose`, and `filmBrief.ts`'s rule): a sequence shows its
    first frame until the scroll, and two films that opened on an empty ground
    read to their author as pages with no film at all. It ENDS full too: the
    third ended on a bare grey ground, the still that stays as the page scrolls on.
    And **the PLACE decides the length** (2026-12-16, `lib/video/filmLength.ts`,
    the user: "un film en héro doit être plus court"): Muse picks 5–8 s for an
    opening and 8–14 for a section; under `FREE_SCENE_SHORT_MS` a film has FEWER
    shots (three for Motion Ultra: whole, exploded on its plan's ground, home —
    no dive), never the long film played fast; and `scrollTravelFor` shortens
    `<ScrollSequence height>` with it — at a fixed 300 a shorter film cost the
    visitor the same three screens. Change one of the three, change the others.

20. **A Motion Ultra film draws ONE of three things, and a town or a landscape
    is a MODEL ON ITS BLOCK** (2026-12-16, `Mocky.diorama` in the kit). The
    user asked for the city views, the landscapes and the diagrams; a town on a
    grid (`Mocky.iso.town`) and a landscape of ridges (`Mocky.land`) were
    written, rendered, and refused the same day — "ce n'est pas à ça que je
    pensais": they meant the miniature of a place that the skills they had
    installed make, a block of land a camera turns round. Both are gone; do
    not bring them back. Six places (`bay`, `city`, `island`, `falls`,
    `mountain`, `canyon`), Muse picks one from the page (`filmBriefSystem`),
    the model NAMES it and DIRECTS a view (`yaw`, `rise`, `fill`, `grow`,
    `lift`, `night`) and draws none of it. The steps a page tells are the
    STOPS of a way across the place (`dio.route`, `dio.label`) — boxes
    joined by arrows left the catalogue on 2026-12-13 and do not come back
    through a film. Four things. Those skills are under NON-COMMERCIAL
    licences: they were looked at as pictures, none of their files was read
    for this, and nothing of them may be copied in. It is canvas 2D and
    orthographic ON PURPOSE: with the camera's ground direction
    (sin yaw, cos yaw) a cell is only ever hidden by a cell further along both
    axes, so walking the grid in that order is an exact painter's order with
    no sort — a perspective camera breaks it. A thing standing on several
    cells is drawn with the LAST of them (its far corner in that order), and a
    row's houses are placed without checking each other (`'row'`), or half of
    them are refused. And a way that is not listed in the view's `routes`
    leaves nothing on the ground, not even its first step. And a TOWN IS
    QUARTERS (same day, the user's verdict on the first ones: "les bâtiments et
    les couleurs surtout manquent de diversité"): a paint table per town
    (`TOWN`), named cuts of houses (`CUT`), and what makes a quarter set down
    once — a market, a works, towers, a fort, mills. A wall is lit by the
    FRAME (its left is the light), never by the block's sun: both walls a
    camera could see were in shade for half of the turn, and the towns were
    brown. A round thing is a `c`, a small one a `p`, a storey set back is a
    house `on` another, drawn right after it. Look at a town from four sides
    before keeping a change to it. And a WAY IS ROUTED (same day,
    "les trajets doivent se faire via les routes et les chemins… plutôt que
    de traverser les bâtiments"): `dio.route` walks a cost grid between its
    stops (`wayGrid`, `walk`, `STEP`: street 1, open ground 3.4, water 13, a
    wall 42) and a house goes only when no road leads round it. Never put the
    straight line back, and never trust the model to place stops on streets.
    Three things hang off it: a street under a way paints the way back inside
    its own outline (`sg.ways` in `drawRibbon`) — bucketed later instead, the
    band paints over the houses in front of it; slope counts on WATER too, or
    the way up a mountain is its torrent; and in a town the camera follows a
    way from pitch 58 or more, said in the prompt, because at 40 the houses
    hide the street. A place with no street has only houses to cross: the
    island's port got its lanes for that. A new place is a
    recipe in `PLACES` (a height function, its water, its houses) that is
    LOOKED at before it is offered — and written in the prompt's sentence
    with its place ids, which `tests/free-kit.test.js` holds to the kit both
    ways. Worked examples, rendered by the worker's engine:
    `freeExamples/cascade.html`, `port.html`, `tournee.html` (a way by the
    streets). Not done: a REAL neighbourhood
    (`<PlaceScene>`'s map) in a film, the page catalogue's diagram families,
    a camera that goes down into the streets.

## 3D in a generated page

`<Scene3D preset="…">` is the only 3D a model may write, the same way
`<Animated preset>` is the only animation: ten procedural scenes out of a closed
list, drawn by a hand-written component, painted in `color` and an optional
`accent` that falls back to it. `stripForbiddenMotion` now removes an `import …
from 'three'` too. `globe` is named after Motion Ultra's own block on purpose — a film
and the page it came from say the same word. Seven things are easy to break
here:

1. **The context budget is the feature.** A browser keeps ~16 live WebGL
   contexts per renderer process and silently kills the OLDEST past that
   (measured: 24 probe iframes → 8 losses). An iframe cannot arbitrate it — its
   IntersectionObserver sees its own viewport, so a screen parked off-canvas
   believes it is visible — so `Canvas.tsx` does: `glGranted` ranks the screens
   meeting the viewport, grants `GL_BUDGET` (4), and `Preview` posts
   `{__mockyCmd:'gl', on}`. `<Scene3D>` captures its last frame with `toDataURL`
   BEFORE releasing, so a revoked scene is that scene held still rather than a
   hole, and it also listens for `webglcontextlost`. Two numbers make that
   affordable: the grant only changes once the view has held still for
   `GL_SETTLE_MS` (a pan re-ranks on every frame, and each change costs a
   context), and a still is encoded at 640 px — `toDataURL` on a hero-sized
   buffer is 35 ms of the main thread, measured. A capture frame is the one
   place that pays full price. And the frame RATIONS ITSELF: the grant is per
   SCREEN, so a page drawing three scenes spends three contexts while the
   arbiter counts one — so the page keeps an arbiter of its OWN
   (`mockySceneJoin`, `window.__mockySceneHub`) and exactly one scene is live.
   It is the scene with the most AREA on the real viewport (not the observer's
   120 px margin), handed over only once the scroll has held still for
   `MOCKY_SCENE_SETTLE_MS` (the canvas's own 300 ms, for its own reason), only
   to a challenger showing `MOCKY_SCENE_STICKY` × the holder's area (two scenes
   half on screen would trade it forever), and the holder lets go BEFORE the
   winner starts. First to mount held it for the life of the page until then,
   so scrolling to the second scene met a photograph while the hero, off
   screen, kept the context. The arbiter is pure and lifted out of the shipped
   source by the tests; the hand-over was checked with real contexts in a
   browser, the observer that feeds it could not be — a hidden pane paints no
   frames, so it delivers no callbacks. What the others lose is MOVEMENT and
   not the object: a scene with no slot
   takes one frame and gives the context straight back, so it stands as a
   photograph of itself. It drew a GRADIENT for one release, which is right
   about the budget and wrong about the page — two of the six generated screens
   that carry a scene at all carry two or three, and what a reader met under the
   hero was a flat fade where an object had been asked for. Measured on a page
   of three scenes, before and after: one live canvas either way, zero posters
   then two. Leaving is by id, so a refused scene cannot hand away a slot it
   never held. Not on the still paths, where a scene holds its context for one
   frame inside one task.
2. **Everything is procedural, and that is the CSP's doing.** `connect-src
   'none'` means no glTF, no HDRI and no texture file — ever. `/vendor/three.js`
   is built by `npm run vendor:three` from a hand-written entry point that
   re-exports only the classes the scenes use (522 KB raw, 133 KB gzipped), and
   hash-pinned in `public/vendor/VENDOR.md` like every other bundle the sandbox
   runs.
3. **Depth that costs no context lives with the flat presets.** `tilt-3d` in the
   `animate` pack is a CSS perspective following the cursor: no renderer, no
   rationing, correct in a screenshot. A grid may use it everywhere; a screen
   should hold at most one `Scene3D`.
4. **An object FITS its box; a field bleeds.** `mockySceneReach` dollies the
   camera to the bounding sphere's tangency in the NARROWER of the two
   half-angles, and the reach is taken from the whole GROUP — a globe's ring is
   wider than its dots. Before it, a probe sheet of the six presets at three
   aspect ratios had four of them cut: a sphere in a column sliced by two
   straight vertical lines, which is the defect a viewer reads as broken
   software. `particles`, `grid` and `wave` are textures and are MEANT to run
   past the edges — which is also why `grid` has a ceiling as well as a floor: a
   plane seen edge-on cannot fill a tall box, and a field that leaves most of
   its box empty is the same failure the other way up.
5. **A scene ANSWERS, and it answers in three ways because one of them is
   invisible.** The cursor (read from `window`, since a hero scene has the
   headline over it) and the page's scroll move the body, slide the camera and
   travel the key light — a sphere rotated ten degrees is the same sphere, so a
   turn alone would do nothing on the preset a page reaches for first. The slide
   is spent out of the framing margin (0.046 of the half-angle against 0.074 of
   slack), so an object that fits still fits while it answers. Nothing is
   attached in the still paths, and the box is measured on scroll and resize so
   no frame reads layout.
6. **A backdrop stays behind.** `absolute`/`fixed` means the scene is a surface
   with words ON it, and nothing in a page measures the contrast of a moving
   pixel — so that shape is drawn at 0.62 and takes no pointer events, while
   `relative`/`sticky` (a subject with a size) keeps full strength. An opacity
   class overrules it, for the reason the position does.
7. **A scene stops being a scene in three places, by one path.** A capture
   frame, a screen with "Sans animation" on, and `prefers-reduced-motion` all
   get one frame, kept as an image, and the context back. html2canvas copies a
   live WebGL canvas BLANK — it clones the document, and the drawing buffer is
   gone by then — so `capture.ts` sets `__mockyStill`, loads the bundles that
   DRAW (`drawsContent` on the capability; Motion only moves things, three.js IS
   the picture) and waits on `__mockyStillPending`, because a scene has no real
   box until Tailwind's runtime has applied its classes.

## Pictures in a shape

`<ShapeFrame shape="…" src="…">` cuts a picture into one of 73 shapes, like a
clipping mask: `src/lib/frameShapes.ts` is the closed catalogue (paths in a
0–100 box, stretched to the frame, each with the `ratio` it was drawn for), and
`snippets/ShapeFrame.ts` draws one with a CSS `mask-image` whose image is a
data: URL of the path. Three things:

1. **The catalogue is the one source.** The preview gets it as JSON inside the
   snippet, the model's card lists it, and the exports read the same paths off
   `data-mocky-frame`. A shape added elsewhere is a shape the exports cannot
   draw.
2. **The component is not called `Frame`.** `capabilitiesUsedBy` loads a pack
   when the code names one of its components, and `Frame` is what a model calls
   its own phone mock-up — the pack's `var` would collide with the screen's
   `const`.
3. **A mask, not `clip-path: url(#id)`.** It needs no `<defs>` and no unique id,
   and the native document rasteriser keeps data: URLs as they are.
4. **Changing a frame is a write, not a generation.** The `Frames…` dialog
   (`lib/screenFrames.ts`) rewrites attributes at parser offsets, renames an
   `<img>` to frame it, and re-reads `caps` because that may be the screen's
   first `<ShapeFrame>`. It never writes a literal over a computed `src`: inside
   a `.map()` that would put one picture on every card.
5. **The PSD and the SVG are the page in LAYERS** (`docExport/layers.ts`,
   render purpose `layers`): the page drawn without what each frame draws, then
   every frame back above it from the same `carryFrames` reading as the .pptx —
   its picture in its shape (a layer, a mask group), its outline, tape and
   shadow. Each frame is measured with its centre off the bounding box, its size
   off `offsetWidth` and its turn off the computed transform; shapes are placed
   through `frameGeometry.ts`, which rewrites arcs as cubics first — an arc does
   not survive a stretch followed by a turn. PSD is `ag-psd` (MIT), imported
   only when that button is clicked, like `pdf-lib`. They replaced a "template
   with empty frames" (a PNG with holes, an SVG, a PDF for Canva, a PSD), at the
   user's request: once the .pptx carried frames Canva refills, an empty frame
   had nothing to offer that a full one does not. The text stays in the page's
   picture in both — the .pptx is the file that edits words.
6. **The .pptx carries each frame as a SHAPE FILLED WITH ITS PICTURE**
   (`carryFrames` in `docExport/frames.ts`), never as a picture cropped to a
   shape: Canva's import kept the picture and dropped the crop — square frames —
   on both a free-form and a preset oval, and turned the filled shape into a
   frame of that shape. The picture is cut to what the frame shows before it is
   written (`coverCrop`), so the slide needs no crop of its own; the outline and
   the tape are redrawn as shapes of their own (`data-mocky-frame-layer`),
   because left in the page they would sit UNDER the photograph. Nothing goes
   OVER the frame's middle (`frameStackXml`): Canva drops a photo on what is on
   top, and a frame with its outline over it took none. The outline goes under,
   twice as wide; the tape stays over, one shape per strip, each in a box of its
   OWN (`ownBox`) — to an editor an element is its box, and a strip written in
   the frame's whole box covered the frame all the same. And on a page WITH
   frames the page is the slide's BACKGROUND (`<p:bg>`), never a full-slide
   picture: as an element, Canva replaced it with the photo meant for a frame a
   few pixels away. On a page with NO frame it is the reverse: Canva refused the
   `<p:bg>` blipFill outright ("Impossible d'appliquer votre design") and took
   the same picture as a full-slide `<p:pic>`, first in the tree, over a plain
   ground (`slideXml` has the bisection). Do not unify the two. The second
   .pptx, the page TAKEN APART for Canva (`decompose.ts`: shapes, small
   pictures, frames in paint order), keeps both answers for a page whose own
   paint is a picture, and grounds a plain page in a `solidFill` — not yet
   imported into Canva when it shipped, so a refusal there is the first thing
   to suspect. In both files a text box's slack stops at a frame's edge
   (`avoidAround`): written above the frames, a caption's margin lying over the
   photo beside it is what a dropped photo meets first.

## Visuals (a text as a diagram)

The screen type `visual` and `<Visual family doc>` (user doc `docs/visuals.md`,
invariants G1–G7, roadmap `plans/visuels.md`). The model names one of the
families of `lib/visuals/families.ts` and writes the CONTENT; the layout in
`snippets/Visual.ts` draws it. Three things:

1. **One catalogue, read everywhere.** `VISUAL_BOUNDS` is injected into the
   snippet as JSON, the model's card is built from it, the dialog's refusals come
   from it. A bound retyped elsewhere drifts; `Visual.test.ts` holds the copy.
2. **Boxes in HTML, connectors in SVG.** The .pptx decomposition turns a box
   into a shape and an `<svg>` into a picture: drawn in HTML, a visual stays
   editable in PowerPoint. Do not move a box into the SVG layer.
3. **The figures check runs in `runNewScreen` on a VISUAL screen only**
   (`lib/visuals/check.ts`), the assistant's code included: a value not found in
   the request is removed at parser offsets, never guessed. Not on the host
   types (`VISUAL_HOST_THEMES`: report, documentation, article, posts), which
   also get the kit but are asked to invent sample figures. The pack is
   `forcedOnly` (the word is a model's own component name half the time) and
   forced by `themeDrawsVisuals`, then kept by `Screen.caps`. Any OTHER document
   (flyer, poster, menu…) gets it only when the request ASKS
   (`requestAsksForVisual`, plus `VISUAL_ASKED_SECTION` in the prompt) — in
   `runNewScreen`, `screenCapabilities` and the element edit: a flyer asked for
   "des schémas" came back without one because only the host types had the kit.

**The PERSON chooses the diagram (G6, 2026-12-02).** A run that draws one — the
Visual type, or a document with "Schémas" on (ticked or by Auto) — first ranks
the catalogue for the request (`server/decision/diagrams.js`,
`POST /api/muse/visual-families`: one Jev `choice`, whose probabilities ARE the
ranking; a text model is asked three choices), then waits on `DiagramPicker.tsx`
(first six drawn with the gallery's samples, the first selected, Cancel aborts
the run). The run carries `visualFamily`; `chosenFamilySection` tells the model,
and `enforceChosenFamily` (check.ts) writes the family back after it, drops a
`custom` and a `scene` — the model may ADAPT an item's object (`motifs`, now also
the conveyor's piece through `itemArt`), never invent a diagram. `custom` is
retired (rendering kept for old screens) and `m0` is ignored outside it. MCP:
`suggest_visual_families` (read) and `diagram_family`; the guide says to ASK the
person. New diagrams come by drawing families into the catalogue, by hand.
**The window is for every screen, and it offers the worked drawings first**
(2026-12-13, `lib/visuals/drawings.ts`, `DiagramPicker.tsx`). The user, after
their first real page: "Schémas" on every type; the four worked drawings — a
diagram to operate, a technical figure, a pop-up card, a neighbourhood plan —
before the catalogue; what is offered follows where the screen goes (the usage
table, G7); and when nothing says where it goes, the window ASKS, paper or web.
Five things: the choice travels as `NewScreenRequest.drawing` and is the run's
ONE drawing — with it, `runNewScreen` reads no word of the request for another
(`chosen`); the first selected is the most RELEVANT, never the most worked
(`defaultDrawing` — a festival's programme is a timeline, not a technical
figure of a festival); the worked drawings are ranked by the same decision call
as the families, one more `choice` whose "none" is the usual answer
(`server/decision/diagrams.js`, mirrored by hand, `tests/drawings-mirror.test.js`);
"Paper" with no type makes a Visual, and the window says so; and the window is
LOOKED at in `scripts/kit-lab/picker.html` (`?support=print|web|ask`), which
mounts it alone with a ranking of its own. In Auto the toggle is hidden and the
decision's `diagrams` answer is still a document's — except when Auto is not
sure of the type, where a yes opens the window on its question
(`autoWantsDrawing`). **"Choisir"** on the option opens the same window NOW:
the pick waits in `preDrawing` and the run takes it without asking again, as
long as `pickFits` — a drawing chosen for a web page is not carried onto a
flyer. The run (`generate`) is a `useCallback` with a hand-kept dependency list
and no lint rule behind it: `preDrawing` was missing from it, so "Choisir" then
"Générer" with no word typed in between asked a second time — and `diagramsOn`
had been missing all along, hidden because typing re-makes the function. A
state the run reads goes in that list; `tests/composer-run-deps.test.js` reads
the file for it. Its button is `OptionActionPill` (ComposerOptions.tsx), and three things
about it were only found by MEASURING it in a browser
(`scripts/kit-lab/options.html`): it is a SIBLING of the switch's button, never
inside it; the caller gives it ONE position (`relative` in a row, `absolute` in
a tile's head — both, and it was laid out in the flow, the width of the tile);
and its label is cut by a span inside it, because `overflow: hidden` on the
button clips the 44 px `before` box a finger meets. MCP: `suggest_visual_families` returns `ask` and
`drawings`, and `drawing` / `place` on `create_design` and `add_screen`.

**No frame** either (`VISUAL_FRAMELESS`): the layout paints no sheet, the map
families lose their neat line, and the landscapes fade at their edges
(`fadeEdges`) — a diagram in a box read as a picture pasted on the page.
**Propose other diagrams** in Visual… (`lib/visuals/ideas.ts`, purpose
`visual-ideas`) is one call on click, ideas previewed as the page, written by
`applyVisualIdea` without touching the words.

"Illustrate a text" (`IllustratePanel.tsx`, `lib/visuals/textBlocks.ts`) cuts a
text into blocks with no model and runs `runNewScreen` once per block; a screen
remembers its block by DIGEST (`Screen.illustrates`), never by position.
"Make it in another size" (`setDocFormat`) is a copy whose `<Doc format>` changed
— no model, because the layout measures its box. Straight connectors are thin
HTML boxes (shapes in the .pptx); only curves and arrow tips are SVG. MCP:
`create_visual` (writer) and `list_visual_families` (in `READ_TOOLS`), the
families mirrored in `server/mcp/visual-families.js`. There is ONE rendering
since 2026-11-30, the atlas plate (`VISUAL_LOOKS = ['atlas']`): the fourteen
others were removed at the user's request (one finish drawn in detail rather
than many drawn thinly), and a `look` an older screen names is drawn as the
atlas — the attribute is read by nothing. A plate is a composition, so the
layout lays the families that are a place out again (`atl`, always true; `scene`
→ the plate drawn under everything; `over` leaders and dots drawn after the
boxes) and mutes the palette. Every OTHER family gets a plate in the renderer
(`PLATE_LAND`, `PLATE_ROUND`, `PLATE_MAP`: a landscape, dunes, orbits, a map's
neat line, compass rose, scale bar and relief), clipped to the sheet and masked
around every word; words set straight on a landscape become paper cards
(`plate`). The plate's tints are a map's, not the palette's, and carry no word —
words on the sea are measured on the sea (`under: 'water'`). The model may draw
too, under the decor's allow-list (`cleanVisualDecor` with `ART_LIMITS`):
`motifs` (one `<g id="mN">` per item, the objects of `train`, `metamorphosis`,
`growth` and the whole of `custom`) and `scene` (its own plate); a drawing
under `MOCKY_VISUAL_MOTIF_FLOOR` / `MOCKY_VISUAL_SCENE_FLOOR` shapes is ignored
and the family's own is drawn, and `checkVisualDecor` removes a refused one
whole.

A visual follows its PAGE and its DIRECTION without the model's help: inside a
`<Doc>` it reads the format from `MockyDocContext` and never sets type under
`typeFloorFor` (pageFormats.ts — the same numbers the document prompt states),
and `runNewScreen` writes the direction's `radius` and `headingFont` on every
`<Visual>` that lacks them (`setVisualDirection`) — and the direction's strong
colours over a `colors` of which none can be seen (`isStrongVisualColor`: a
poster's diagram came back grey, drawn in the page's ivory and sand). A festival flyer is why: a
diagram of rounded boxes under `rounded-none`, details at 9 px on paper, and the
flyer's own slogans drawn again — `VISUAL_ASKED_SECTION` now says the facts ARE
the diagram's content and a diagram never repeats the page. In Créatif the model also
gets `VISUAL_CREATIVE_SECTION` (an expressive family, a decor, room).

`motion` (`reveal`, `flow`) is the one movement a visual has, for a web page:
an entrance in the order of the content (`mockyVisualTimeline`, pure), then for
`flow` a pulse along the connectors. It animates `opacity`, `translate` and
`scale`, never `transform` (pins and 3D faces use it); every still path renders
the markup with no motion at all, and once the entrance has played the markup
goes BACK to that one — a finished animation left Edge drawing the type and the
bars a shade apart from the still visual, 5,000 pixels of a slide.

**A diagram may be PLAYED** (`doc.play`, `lib/visuals/play.ts`, user doc
"A playable diagram"): its items are the states of a small machine, the model
writes the events and the sentences, and `<Visual>` draws a frame round the
current state, the buttons and a status line. Four things: it is written only
when the request asks (`requestAsksForPlay`, which also forces the kit on a
site screen — `VISUAL_PLAY_SECTION`); a machine that does not hold together is
taken off WHOLE by `checkVisualPlay`, after a new screen and after an edit,
never repaired; the band is taken off the box BEFORE the layout runs, so no
family knows a diagram can be played, and `__mockyStill` or a `<Doc>` around it
switches it off (a capture and a document are the diagram, in the whole box —
reduced motion still plays); and
`mockyVisualPlayClean` in the snippet is the hand-written twin of `normalPlay`,
held by one corpus in `play.test.ts`. A change to the frame is LOOKED at: its
anchor is read off the nodes (`mockyVisualPlayAnchors`), and the first bench
framed a cycle's title instead of its first step.

**Print, web, or both** (`lib/visuals/usage.ts`, G7, user doc `docs/visuals.md`,
"Print, web, or both"). A document is a still: `SUBJECT_USAGE` says where each
drawing is at home — `print` the plate of a diagram, `web` its animation, a
playable diagram and a pop-up card, `both` a neighbourhood plan and a technical
figure — and the picker,
"Visual…", the run's notice and the pre-export check's `live` line all read it.
An A4 flyer asked for a pop-up card is why: `DOCUMENT_EXCLUDED_CAPS` took the
kit away and nothing was said. Three things: a `web` drawing asked of a document
is ANSWERED (`webOnlyAsked` → `stillDocumentSection` for the model,
`stillDocumentNotice` for the person) in `runNewScreen`, `editScreen` and the
element edit — a new pass that edits a document does the same; the card's
phrases are `POPUP_PHRASES`, spread into the interaction kit's triggers, so the
words that offer it to a web page are the words a document answers; and a new
drawing that needs a hand goes in the table as `web`, or it is asked of a flyer
in silence again. The Visual type is a document, so a playable diagram is asked
for on a web page.

## Fonts in a generated page

~200 self-hosted families (`src/lib/fonts`, user doc `docs/fonts.md`), Latin
subsets only — except Noto Sans JP and Noto Serif SC (`CJK_IDS` in the script),
which also ship their CJK chunks, each declared with its own unicode-range
(`FontFamily.ranges`) and `font-display: swap`. Four
things that will bite you:

1. **The files are generated, the catalogue is committed.** `public/fonts/` is
   git-ignored and filled by `npm run vendor:fonts` (predev, prebuild, pretest)
   from exact-version `@fontsource` devDependencies; `src/lib/fonts/catalogue.json`
   and its server projection `server/fonts/families.json` are committed because
   `tsc` and the runtime image need them. Add a family in `FAMILIES`
   (`scripts/vendor-fonts.mjs`), never by editing the JSON.
2. **A document declares only the faces its code NAMES** (`fontFaceCssFor`):
   the preview srcDoc and the capture shell. A screen that names none gets the
   document it always got. The scan errs towards declaring — an unused
   `@font-face` downloads nothing.
3. **`/fonts` needs `Access-Control-Allow-Origin: *`** (server/index.js and the
   Vite plugin): a font is a CORS fetch and a preview's origin is opaque.
   Without it every face falls back in silence.
4. **The list reaches generate, edit and polish — not fix, audit-fix or fit**
   (`FONTS_PROMPT`). Mocky's own document registers faces under
   `specimenFamily` aliases, or the interface (which asks for `Inter`) would
   switch to the webfont. Muse's dossier picks from the list and
   `settleTypography` (server/fonts) maps anything else onto it.

**Handwriting is a pack, not a font** (`snippets/Handwriting.ts`, user doc
`docs/fonts.md#handwriting`): `<Handwriting text font>` asks Tegaki (MIT,
`public/vendor/tegaki.js`, built by `npm run vendor:tegaki`) for a self-drawing
SVG. Four things: each font is a vendor file of its OWN, loaded on first use
(five in one file was a megabyte); three fonts are ASCII-only, so a text one of
them cannot write whole is written in `HANDWRITING_FALLBACK` (EMS Allure) —
never with a hole; every `tk-` name in the SVG is renamed per instance, because
inline SVG shares the page's namespace and two signatures animated each other;
and the still paths (capture, "Sans animation", reduced motion) get the
finished words, the capture waiting on `__mockyStillPending`. The loader's
"Mocky" is the same library run at BUILD time (`npm run build:loader-word` →
`src/ui/mockyLoaderWord.ts`, a lazily loaded chunk): the app ships the drawing,
and under reduced motion the static word, since the app's rule collapses a loop
onto its last keyframe — the word faded out.

## The pre-export check

`lib/docExport/preflight.ts`, at the top of the download dialog
(`DocumentPreflight.tsx`): the document opened by `openSettledDocument`, like
the fit, and measured — photo resolution, safe zone, bleed, cut text, QR codes,
what the Canva .pptx flattens, and what the file shows still (`live`, read off
the code by `liveIn`, never measured). Two rules: the walk (`inspectPage`) only REPORTS
numbers and every threshold is in `preflightChecks`, the pure half the tests
reach; and it never makes a file or calls a model. In the in-app browser of
the desktop app the offscreen document does not render (Local Network Access
refuses `/vendor` to the opaque frame), so check the walk by calling
`inspectPage` on a same-origin frame, as the export's own walks were.

## Folded leaflets, document Parcours, publications

User doc: `docs/documents.md` ("Flyers: sizes and folds", "Several pages in a
row", "Magazines and books"); invariants P1–P3.

```
src/lib/folds.ts            five folds, panel shares, the panel order AS THE PAPER FOLDS
src/lib/docSequence.ts      Parcours on a document: recto/verso, carousel, stories
src/lib/publication.ts      a magazine or a book: plan, bounds, a sheet's prompt section
src/lib/pipeline/publication.ts  planPublication + runPublication (one dossier per volume)
```

Three things that will bite you:

1. **The panel order is not a reading order.** A roll fold's front cover is the
   RIGHT panel of the outside face; a gate fold's cover is split across both
   ends. `<Panel>` widths in the kit and in the prompt come from the same shares
   (`panelWidths` / `mockyFoldWidths`), and `folds.test.ts` runs both (P1).
2. **A folded sheet is stored flat**: `Screen.page` is the landscape sheet,
   `Screen.fold` the fold; the composer's chip shows the portrait size
   (`projectScreenType`, `portraitOf`). Both follow the code's `<Doc>` like the
   format does (`docFrameUpdate`).
3. **A publication's direction is its own** (P2): `NewScreenRequest.publication`
   replaces the project's direction for a sheet, and the outcome carries the
   first sheet's direction back. Never route a sheet through `setDesign`.

## Libre mode

The model writes its own `<style>`, keyframes, SVG and canvas (ADR 002,
`plans/liberte-creative.md`, invariants L1–L5, user doc `docs/libre.md`).
`src/lib/libre.ts` holds all of it. Since 2026-11-29 it is EVERY account's,
always (the user's rule: every feature a model drives lets it create what it
wants, if it wants): `libreAllowed` answers yes to any signed-in account, there
is no Admin list and no composer switch, and the kits are shortcuts
(`LIBRE_SECTION`). Motion Ultra's "no free `<style>`" sentence is dropped by
that section, as before. Three things:

1. **Libre is a CAPABILITY, `LIBRE_CAP`**, with no snippet: forced by
   `runNewScreen` when `req.libre`, kept by `Screen.caps`, never inferred
   (`forcedOnly`). That is how all seven passes print `LIBRE_SECTION` without
   a new parameter, and how Preview and the capture know a frame owes the still
   contract. Do not add a `Screen.libre` beside it.
2. **The still contract is injected, never asked** (L2): `mockyLibreStill` runs
   right after `__mockyAnimations` is set, before the prelude, and is
   `.toString()`-inlined — keep it self-contained and backtick-free.
3. **Imports by name are a rewrite, not a module system**: the libraries of
   `src/lib/libreLibraries.json` (three, Motion, d3, lottie-web, rough.js,
   OGL, Lenis) are bound to globals at render (`bindLibreImports` in
   `toPreviewModule`), their bundles loaded off the code's imports
   (`renderCapabilities`); three and Motion's full bundles supersede the
   partial twins. A library is added in the JSON and built by
   `npm run vendor:update` (licences checked, VENDOR.md rewritten), never by
   hand. The weekly workflow bumps all but three and Motion and only opens a PR. The source keeps real imports. The four "change nothing
   else" passes REFUSE an answer that lost a `<style>` or a keyframe
   (`keepLibre`); edit and repair only report it.
4. **A Libre frame wraps `getContext`** (`mockyLibreGL`, L4): one live WebGL
   scene per page, sharing `<Scene3D>`'s hub; `<Scene3D>` marks its own
   renderer with `__mockySceneMaking` so it is not counted twice. A frozen
   scene's picture is painted by the canvas's PARENT: Chrome draws a lost
   context as a white box with a sad face over the canvas's own background.
5. **Native capture and rendered measures (phase 4).** A Libre screen's
   thumbnail is taken by the MCP runner's Chromium when the instance has one
   (`POST /api/capture/native`, `lib/nativeCapture.ts`, html2canvas otherwise);
   Polish on a Libre screen adds `render-overflow`, `render-overlap` and
   `render-contrast`, measured on a render (`lib/renderedChecks.ts`).

## What a model makes for itself

The one exception to "closed catalogues": a new screen may first make a
missing frame, animation, transition or element — ALWAYS since 2026-11-29 (the
user's decision: no switch; `creations !== false` in `runNewScreen`, the
composer sends `true`, Auto mode no longer asks). User
doc `docs/creations.md`; invariants A1–A5.

```
src/lib/creations/check.ts      the rules, no model: deny-by-default, on the AST (I1)
src/lib/creations/templates.ts  the code around the three kinds that are only data
src/lib/creations/stage.ts      propose → build → render → review → keep; inlineCreations
src/lib/creations/browser.ts    the store's calls, and the hidden sandbox render
server/creations.js             per account, and only ever offered back to that account
```

Four things that will bite you:

1. **The review fails closed, the generation does not** (A1). Do not "degrade" a
   review that errored into keeping the creation. The one exception is a Libre
   screen (`runCreationStage(…, { libre })`): an unavailable or unsound review
   still lets THAT screen use it (`screenOnly`), never the library; "malicious"
   is never overridden.
2. **The review call is alone on purpose** (A2): fixed prompt, comments stripped,
   none of the request. Do not pass it context to make it smarter.
3. **A creation is copied INTO each screen, after its code.** That is what keeps
   previews, exports, versions and review links unaware of all this, and why
   `element` must be a hoisted function declaration: the root of a screen is found
   by looking for its first component.
4. **A creation is never a drawing a catalogue owns** (A5). The proposer's list
   of what the kit has predated `<Visual>`, so a pricing page asked for "un
   schéma interactif" got a `CustomMountainPlanner` made in slate and white, a
   second mountain drawn by hand beside it, and no playable diagram at all.
   `KIT_DRAWS` is that list now, one line per subject of `lib/visuals/usage.ts`
   (the test holds them together); `isKitDrawing` refuses an `element` that says
   it is a diagram, with no model; and `runCreationStage(…, { drawn })` makes
   and offers NO element on a screen whose request asks for a kit drawing. A new
   drawing kit adds its line to `KIT_DRAWS` and its condition to `drawn` in
   `runNewScreen`. The page is told the same from the other side:
   `VISUAL_PLAY_ON_PAGE_SECTION`.

## Interactive sites

A page the visitor handles — a shelf to drag, a product that travels down the
page, a gallery to walk through. User doc `docs/interactive-sites.md`; invariants
S1–S5; roadmap `plans/sites-interactifs.md`; reference briefs `bench/briefs/`.

```
src/lib/capabilities/snippets/Interact.ts    crops, the glide track, masks, cursor, morphs
src/lib/capabilities/snippets/Interact3D.ts  Box3D, Space3D/Place3D/Ring3D, AnchorTravel, tweens
src/lib/briefMedia.ts     the addresses a brief imposes, read with no model
src/lib/briefCheck.ts     what the code left out, the one correction pass, what an edit lost
server/admin/runs.js      one generation as a trace (x-mocky-run → GET /api/runs/:id)
```

Four things that will bite you:

1. **Depth is CSS, not WebGL** (S3). A click is the element under the pointer and
   a detail view grows from its getBoundingClientRect; nothing here may create a
   WebGL context. The `.jsx` scenes were checked against the reference frames;
   the browser pane, hidden, freezes animation frames — check motion in the
   headless shell Playwright installed (`ms-playwright/chromium_headless_shell-*`).
2. **The brief's pictures win** (S1): `briefImposesPictures` switches off Muse's
   and Ultra's pictures. A new stage that makes pictures reads it too.
3. **One correction pass, kept only if better** (S2), purpose `brief-fix`. Do not
   turn it into a loop.
4. **`AnchorTravel` is one element** (S4). A second copy at a stop is the bug it
   exists to prevent.
5. **A pop-up card is ONE angle, and its capture is the CLOSED card.**
   `<PopUp3D>` turns the card back about its bottom edge and each `<PopLayer>`
   forward by the same about its own foot (`mockyPopPose`, pure), so a standing
   layer faces the visitor as it did lying down — which is why the closed card
   can be designed as one finished picture. Three things: the card may not
   clip (`overflow: hidden` flattens a 3D context; the printed `base` has a box
   of its own for that); a layer is never taller than the card left above its
   foot, which is what keeps the open card inside the closed one's box with no
   measuring; and `__mockyStill` alone draws it closed, with no transform at
   all — "Sans animation" and reduced motion still open it, at once (S3).
   Demo: `scripts/kit-lab/demos/interact/popup.jsx`. It is a web page's: a
   document never gets the kit, and a request that asks one for a card is told
   so (`lib/visuals/usage.ts`, G7).

## Neighbourhood plans

A real neighbourhood drawn in relief from OpenStreetMap: `<PlaceScene place="<hash>">`.
User doc `docs/places.md`; roadmap `plans/plans-de-quartier.md`.

```
server/places/osm.js      pure: the Overpass question, and its answer made into a compact SCENE
server/places/index.js    the service: settings, geocode (queued 1/s, cached), read, store by hash
server/places/routes.js   /status, /resolve, /<hash> (JSON, the app's) and /<hash>.js (the FRAME's)
src/lib/places.ts         the place a request names, read with no model; the run's section
src/lib/capabilities/snippets/Place.ts   the component: view, painter, palette, loader
```

Six things that will bite you:

1. **The code carries the HASH, never the map.** A scene is 30–60 KB of
   coordinates; in the screen's code a model would rewrite it at every edit.
   The frame cannot fetch (`connect-src 'none'`), so it is handed the scene as
   a SCRIPT from Mocky's origin, like the Phosphor icons — and holds
   `__mockyStillPending` while it travels.
2. **`GET /api/places/<64 hex>.js` is open, and it is the only path that is**
   (`PUBLIC_PLACE_PATH`, mounted in front of `requireUser`): a preview's origin
   is opaque and carries no session. The hash is the capability, as for
   `/api/images/<hash>` — do not shorten it.
3. **Off until an administrator switches it on**, because of what leaves: the
   address somebody typed. The two service addresses are settings and NOT an
   SSRF bypass — every call goes through the guard, `redirect: 'manual'`.
   Nominatim is asked through a queue spaced a second apart and never twice
   for the same words in a day; a plot is not read again within thirty days.
4. **The place is read off the request narrowly, with no model**
   (`placeQueryIn`): a phrase that announces a plan, then where. Loosen it and
   every brief that mentions a street is sent to a volunteers' geocoder.
5. **A failure is said and the page is generated without the plan** (Q1): the
   main Overpass instance answered 502 on the day this was written, which is
   why `overpass` is a LIST tried in order. And the credit is drawn by the
   component from the scene — no prop takes it off (ODbL).
6. **On paper it has no buttons.** A plan is the one drawing at home in print
   AND on the web (`lib/visuals/usage.ts`): inside a `<Doc>` and under
   `__mockyStill` the control bar is not drawn and the town takes the box.

An export carries the scenes its screens name (`scenesFor` → `placeJsx` in
`lib/export/snippets.ts`, the way `visualsJsx` carries the icons). Not done yet,
and said in the user doc: an edit does not read the map, and the MCP runner's
token does not open `/api/places`.

## Technical figures

A real object in isometric relief, in a framed card: `<IsoFigure solids={…}>`.
User doc `docs/figures.md`; roadmap `plans/figures-techniques.md`. The idea is
that of the "anatomy" skill (MIT, © 2026 Ryan), asked for by name by the user as
"the blueprint style"; none of its code is here — its kit is for an agent that
draws, looks and corrects over several turns, and a generation is one call that
never sees what it drew.

```
src/lib/figures.ts                        the vocabulary and its bounds (one object, FIGURE), the words
                                          that ask for one, the run's section
src/lib/capabilities/snippets/Figure.ts   the component: projection, four tones, order, fit, card
scripts/kit-lab/demos/figure/             espresso (web, dark), paper (A4), bare (no size)
```

Six things that will bite you:

1. **The model names solids, the component does the arithmetic** (G1's rule,
   for an object): box, cylinder, ball, rod, and what is drawn on a box's face.
   A new shape is a kind in `FIGURE_KINDS` and a branch in `mockyIsoShapes`,
   never a path the model writes.
2. **`mockyIsoOrder` is a topological sort, not a sort by depth.** A centre's
   depth puts a long low part before the tall thin one behind it — every
   machine on a base plate. Pairs separated along an axis give the order; two
   solids that run through each other have none, and the section tells the model
   so.
3. **It follows the page, and reads it LATE.** A ground and an ink it is not
   given are read off the page with `getComputedStyle` — three times after
   mount, because Tailwind's runtime writes a class a task later (the first
   render was a white card on a black page), and a capture is held until the
   second reading (`__mockyStillPending`).
4. **Its height is a flex BASIS, never a height.** An inline `height: 100%` beat
   the page's own `h-[640px]`, and a "no height given" test made at mount was
   wrong at 390 px, where the legend alone passed the threshold. Both were only
   visible in the kit lab.
5. **Every word is flat** — the reason isometric was turned down for the
   diagrams (2026-11-28) does not arise: numbers and legend are HTML, above the
   drawing. A part's number stands over ONE of its solids, not their middle.
6. **Its words are taken out of what the diagram readers see**
   (`withoutFigureWords` in `runNewScreen`): "an exploded diagram of the pump"
   asks for one drawing, and read twice it got the figure's section and the
   catalogue's. It is `both` in the usage table: on paper no control, no hint.

## Removing an element without a model

`lib/screenElements.ts`. The preview tags each JSX element with its RANK in the
source (a Babel plugin run in the frame, `PICK_SOURCE_PLUGIN`) and a pick reads
those up React's fibers, so one click can tell "the third card" from "the Card
component". A rank and not an offset: the frame compiles `toPreviewModule(code)`
behind the prelude. The two walks must count alike, and the test runs the plugin's
own text against the resolver.

Moving one (drag, Alt+arrows, a grid cell) is the same file: `planMove` puts the
container's slots in a new order and leaves the text BETWEEN them where it was,
which is what keeps the margins without re-indenting. Two rules, both about the
moment between a write and the rebuilt frame: `Preview` drops a `move` or `marks` report from a document that no
longer shows the current code (for the half second before a moved screen is
rebuilt its ranks name the code BEFORE the move, and a second Alt+arrow would
move a neighbour), and a selection that follows a move keeps the predicted
selector with NO chain until the new document reports one (`onMarksInfo`).

## Maintenance mode and server migration

Admin → Maintenance et migration. User doc: `docs/migration.md`.

```
server/maintenance.js          read-only rule: default-deny on the METHOD, admins pass
server/migration/crypto.js     pairing code → HKDF → id, request HMAC, response AES-GCM
server/migration/manifest.js   what travels ("everything minus"), safe paths
server/migration/source.js     the OLD server: two signed GET routes, nothing else
server/migration/destination.js the NEW server: pull, verify, stage, swap, restart
server/migration/preflight.js  pure comparison, four blocking checks
```

Four things that will bite you:

1. **Maintenance is read-only, not "no create/delete".** `PUT /api/data` is one
   blob; an edit and a deletion look the same, and an edit after the final pass
   is lost anyway. A new write route is covered by the method rule — do not add
   an allowlist of routes to block. The one GET that writes (SSO account
   creation) is guarded by hand.
2. **The new server pulls; the old one only reads.** Do not add a push route: the
   receiving side would expose "write every account and key" to the network.
3. **Sessions never travel** (`EXCLUDED_FILES`), and neither the code nor its
   keys ever touch a disk. A restart of the old server revokes the code.
4. **The old server's address is the fourth admin-only SSRF bypass**
   (`invariants.md`). It stays safe because every answer must open under the
   pairing key — keep `redirect: 'manual'` and never parse an unsealed body.
   `tests/migration-e2e.test.js` runs the whole thing between two processes.

## The admin dashboard

Admin is one page with a left menu, fed by one live stream. User doc:
`docs/admin-dashboard.md`; invariants D1–D6.

```
server/admin/presence.js   who is here: heartbeats + requests, in memory, 150 s window
server/admin/activity.js   the work: classify, time, end as a WORD; health is derived from it
server/admin/system.js     CPU/RAM/event loop every 5 s, cgroup-aware, one hour in memory
server/admin/gpu.js        nvidia-smi → sysfs → ioreg → registry+typeperf; "absent" ≠ "unmeasurable"
server/admin/audit.js      the one store on disk: audit.jsonl, 2,000 entries, no secret values
server/admin/sessions.js   sessions by HASH of their token, device as a UA summary
server/admin/spend.js      the spending ledger: tokens and price per day × account × project × model (D6)
server/admin/routes.js     /api/admin/dashboard/*, Server-Sent Events every 2 s
src/components/admin/      the page; charts.tsx is hand-drawn SVG, one series each
```

Six things that will bite you:

1. **Never record content.** An event is who/kind/provider/duration/outcome.
   A provider's error text is reduced to `outcomeOf`'s word because it can quote
   the prompt it refused (D1). `x-mocky-purpose` is read from `PURPOSES`, a closed
   list; `chat()` in `generate.ts` takes it as its last argument, and a new model
   call that should be told apart needs a purpose there AND in `PURPOSES` AND in
   `dashboard.action.*`.
2. **`currentUser` counts as activity; `sessionUser` does not.** The heartbeat
   and the live stream's re-check use the second (D5). A new route that must not
   make someone look busy uses it too.
3. **The tracker runs before `express.json()`** — it has to, the provider proxy
   reads a raw body. So `providerOf` is asked twice: at the start (no body yet)
   and at `close` (body parsed). Do not "simplify" it to one call.
4. **An audit `detail` key containing "pass", "key", "token"… is dropped**, by
   design (D4). Name a yes/no `mustChange`, not `mustChangePassword`. Config
   changes pass `changedFields(req.body)`, never the body.
5. **In `npm run dev`, Vite serves `/__provider` itself**, so generations never
   reach Express and are not tracked; the Activity screen says so under
   `import.meta.env.DEV`. Check the dashboard against a production build.
6. **A model call the server makes reports its tokens, or Spending under-counts.**
   The proxy meters `/__provider` itself (`opts.onUsage`); a route that builds
   credentials for `museChat` sets `creds.onUsage = meter(req, profile)`, as the
   Muse and video routes do. The project comes from `x-mocky-project`, which
   `proxyHeaders` adds while a project is open (`setUsageProject`): a new client
   call that builds its own headers instead of using it is filed "outside a
   project" — `museDossier` was one such hand-built call, for a different bug.

**One subject per section, one card per setting.** `sections.ts` is the menu and
its groups; a section's name there is also its title (`SectionHead`). A setting is
a `SettingCard` (folded, with what it is set to NOW on the right) or a
`SettingSwitch`, from `parts.tsx` — never a frame of its own: the page this
replaced had a 6,000 px "Providers" with fifteen Save buttons, all open.

**The search bar is a hand-kept index** (`src/components/admin/settingsIndex.ts`):
a new settings block gets `data-admin-setting="<id>"` on its element AND an
entry there, or `settingsIndex.test.ts` fails — both directions, one element
per id.

The heartbeat (`POST /api/presence`) is in maintenance's `ALWAYS_ALLOWED`: it
writes nothing. `docker-compose.gpu.yml` is the NVIDIA override; it is its own
file because a GPU reservation makes Compose refuse to start on a host without the
toolkit.

## The plans: Free, Standard, Plus

An account is `free`, `standard` or `plus` (`server/plan.js`, user doc
`docs/free-plan.md`, invariants F1–F6). Free accounts reach the `free` text
profile, the free picture libraries, and nothing that bills. **No `plan` field
is Plus** — what every account was before plans, so the accounts that were
"Standard" became Plus without a file rewritten; write a plan with `setPlanOn`
(Plus deletes the field). A saved `newAccounts: "standard"` is read as Plus
(`newcomerPlanOf`); new saves go to `newcomers`. A PUBLIC sign-up is always free
(`/api/register`), whatever that setting says — it is for the accounts an
administrator or a trusted identity provider vouched for.

```
server/plan.js        planOf, the newcomers' default, the daily FreeQuota (free-quota.json)
server/text/config.js the third profile, 'free' — it falls back on NOTHING
server/index.js       textTargetFor(user, profile), and the gates in front of the paid routes
```

Eight things that will bite you:

1. **Resolve a text model through `textTargetFor(user, profile)`, never
   `textConfig.target(profile)`**, in any route that serves an account. The
   second one is the paid model for everybody, which is exactly the leak F1 is
   about. A router that needs it takes `resolveTarget(profile, req)`. It also
   answers null for an account on its own key (`server/own-text.js`, F4) — the
   quota gates ask it for that reason; `instanceTextTarget` is what the instance
   WOULD answer, for Settings' way back and nothing else.
2. **A new route that spends money is gated in `server/index.js`**, next to
   `/api/images/generate`, before its router: one list, so it cannot be forgotten
   per route. A new model call that should count as a generation goes in
   `COUNTED_PURPOSES` as well as in `PURPOSES`.
3. **`npm run dev` does not apply the plan** — Vite serves `/__provider` itself,
   with no account. Check the free plan against a production build.
4. **An administrator is free only through their own `testPlan`**, never through
   `plan` (Admin → Access and plans → Test with my account). `planOf` reads it, so every
   gate follows without knowing. A route that acts on SOMEONE ELSE's plan never
   touches it, and a new audited action goes in `AUDIT_ACTIONS` —
   `tests/audit-actions.test.js` — or `record()` drops it in silence.
5. **Spending limits** (`spendLimitSettings`, `spendLimitsFor`, F5): a day,
   a week (from Monday), a month, per plan and per account, counted on the
   spending ledger (`spend.spentBy`, the Spending page's own `costOf`) — so an
   unpriced model counts for nothing, and a person's own key is never counted.
   Reached: `429 code: "spend-limit"` at the proxy (before the free quota), in
   front of the paid generators, and in front of the model routes when the
   instance answers. A new route that bills joins those lists in `server/index.js`.
6. **A model offered to a plan** (`plans` on a choice, `choiceOfferedTo`): the
   free plan is opened by ITS tick only — never by an account list or `all`
   (F1). Each choice and each profile has a short `note` shown beside its name
   (`modelEntries` in `lib/textModels.ts`).
7. **A cancelled call stops at the provider** (F6): listen for `close` on the
   RESPONSE (`hangUpSignal`, `res.writableFinished`), never on `req`, which
   closes once its body is read — the proxy did that and cut nothing for its
   whole life. `makeLlm(creds, { signal })` gives the signal to every call of a
   stage. `server/provider-proxy-abort.test.js` is the proof.
8. **Of the two films a model writes, the free plan has Motion and not Motion
   Ultra** (the user's decision, 2026-12-16). The gate is the COMPOSITION,
   `/api/video/free/compose` with `look: "ultra"` — the one call told which
   film to write; a scene already written does not say what it was asked to
   be, so `/free/render` cannot tell and is not asked. `/api/video/status`
   answers `ultraFilm` for the panels (Muse's Video choice, the Motion panel's
   tabs, Auto's choices), and a run reads it too: a `videoCreative` kept from
   before the plan changed makes no film rather than one the server refuses.

## The projects page

An EMPTY project (`isEmptyProject`: no screen, no campaign, no illustration, no
publication) is never shown, and is deleted by App: at once when this tab opened
it and left it, after `EMPTY_PROJECT_GRACE_MS` when it came from elsewhere — an
MCP job's project reaches the server before its screen. The plan is a label
beside the title and in the top bar (`PlanBadge`); a free account reads the
free plan's welcome once (`freeNotice` on the account, POST
`/api/account/free-notice`).

## Mocky as an MCP server

Claude, ChatGPT or another MCP client acts in Mocky on behalf of one account.
Plan: `plans/mcp-serveur.md` (phases 1a to 6, all done; 6 is the assistant
keys). User doc `docs/mcp.md`; invariants X1–X9.

```
server/mcp/routes.js       every route, and the per-request switch (X1)
server/mcp/provider.js     the OAuth decisions: session, access (X2), resource
server/mcp/oauth-store.js  clients, connections, tokens BY HASH (X3)
server/mcp/keys.js         assistant keys: made by their own account, shown once, BY HASH (X8)
server/mcp/key-auth.js     /mcp with a key: chosen on the `mocky_ak_` prefix, before the SDK's bearer
server/mcp/levels.js       read / write, and READ_TOOLS — a CLOSED list (X9)
server/mcp/https.js        when it may exist at all: an HTTPS origin
server/mcp/tools.js        the tools (create_design…) and what leaves — a whitelist (X4)
server/mcp/runner.js       the headless runner: queue, Chromium, network rule (X6)
                           + exportCode: a screen as a file (export_screen), the Download
                           dialog's own exporters run in the page, kept a day in mcp-exports/
server/mcp/runner-auth.js  the per-job token, and the few routes it opens
server/mcp/images.js       pictures an assistant brings: free photos, files, addresses (SSRF-guarded)
server/mcp/prefs.js        each person's engine: Mocky's model, or the assistant's ("client", phase 4 —
                           the page waits on __mockyRunnerAwaitCode, submit_screen resolves it)
server/mcp/guide.js        the guide FOR THE ASSISTANT (mocky_guide, mocky://guide): when a real
                           test shows a model doing the wrong thing, the fix goes here too
server/mcp/prompts.js      the prompts a person picks in their client's menu — starting messages
                           that name tools; `prompts.test.js` holds them to the real tool list
server/mcp/skill.js        the downloadable Claude skill: the guide + the prompts as one SKILL.md
server/mcp/codex-plugin.js the Codex / ChatGPT plugin: that skill + the connector, as a local
                           marketplace; both OpenAI manifests from one set of values, no secret
src/runner/main.tsx        runner.html: runNewScreen (from a template when the job carries one), or one
                           pass on an existing screen, + the preview (X5) and exportScreen
server/mcp/project-edits.js what an assistant changes with no model: a project's name, direction and
                           rules, a screen renamed/copied/deleted, a template opened and written back
                           (`writeProject` in index.js: the same merge as PUT /api/data)
server/mcp/view.js         the live view (MCP Apps): a frame around /mcp-view/<hash>.html, served
                           under `sandbox allow-scripts` (X7) — never the screen inlined in the view
bridge/mocky-mcp.js        the LAN bridge: stdio for a local client, HTTPS to /mcp; its own package
src/lib/pipeline/screenPasses.ts  edit / polish / accessibility fix, shared with ProjectView: a
                           new tool that works on a screen calls one of these, never a copy
src/components/ConnectConsent.tsx   /connect/<id>, the consent page
```

The runner's page lives at the PUBLIC origin and every request to it is
answered over loopback by `context.route` — so the screen's image URLs are the
ones a person's browser can load (M6). Do not "simplify" it to open
`http://127.0.0.1`: the screens would carry addresses nobody else can reach.
Its browser runs model-written code ON THE SERVER: every non-Mocky request goes
through `assertSafeTargetResolved`, and that rule replaces Chromium's own Local
Network Access checks (switched off at launch, because they refused the
preview's `/vendor` scripts on loopback origins).

Six things that will bite you:

0. **The runner's `route.fetch` has `timeout: 0`.** Playwright's default is
   30 s, shorter than a model call: every edit and polish by Mocky's own model
   died as "Network error: Failed to fetch" while creations, written by the
   assistant ("client" engine), worked. The job's budget is the only limit.
1. **Off is absent.** Unless switched on AND `MOCKY_ORIGIN` is `https://`, every
   MCP path is 404, discovery included. `MOCKY_MCP_INSECURE_LOOPBACK=1` accepts
   `http://localhost` for tests and Claude Code, nothing else.
2. **The SDK does the protocol, `provider.js` does Mocky.** Registration, PKCE,
   the token grammar are `@modelcontextprotocol/sdk`'s (its own express 5, mounted
   as middleware). Who the person is comes from `mocky_sess` on the consent page;
   never ask for a password in an OAuth flow.
3. **Access is read on every call**, through `scopeAllows` — the scope that fails
   CLOSED (`server/access.js`). Not `onList` with an open mode: a garbage mode
   must not open the door to a model.
4. **`/mcp` is in maintenance's `ALWAYS_ALLOWED`** because JSON-RPC is POST for
   reads too. Every tool that WRITES checks `maintenance()` itself.
5. **A new tool is a WRITER until it is in `READ_TOOLS`** (`levels.js`, X9). A
   read key never sees it, which is the point; add it there only once it
   changes nothing in the account, and keep `readOnlyHint` in step (the test
   holds the two together). Register tools with `server.registerTool` after
   `gateTools`, never another way. And the key path is chosen on the PREFIX,
   before the SDK's bearer: the OAuth path must not change for a value without
   it, and nothing outside `/mcp` may read a key — it is never a session (X8).
6. **The rewrites without a layout reach the runner as job kinds**
   (`translate`, `fill`, `pack` in `src/runner/main.tsx`), and the check as a
   page call like the export (`checkDocument`, `runner.checkCode`). A
   translation and a fill write COPIES (`copyOf`, placed with `placeBeside`),
   never the original unless `into: "here"`; a fill calls no model, so it skips
   the provider checks and the daily quota (`FREE_KINDS`). `TRANSLATE_LANGS` in
   `tools.js` mirrors `lib/translate.ts`, held by `rewrites.test.js`.

## Versions and branches

Save a project or a screen, compare two states side by side, restore one, and
try another art direction on a branch. User doc `docs/versions.md`; invariants
V1–V3.

```
server/versions.js            the store: per account, code and designs content-addressed
src/lib/versions.ts           the calls, and restoreProject / restoreScreenPatch (pure, tested)
src/lib/useVersions.ts        save, restore, branch, switch — each replacement saved first
src/components/VersionsPanel.tsx / VersionCompare.tsx / ScreenHistoryDialog.tsx
```

Three things that will bite you:

1. **A version never goes in the projects blob** (V3). The blob lives in a
   localStorage budget the working copy already fills; versions are on the
   server, counted by the disk budget. The working copy only knows its branch
   (`Project.branch`, absent = main).
2. **Restore and switch save first, and stop if that save fails** (V1) — the
   one place where Mocky does not degrade. Do not add a replacement path that
   skips `safetyCopy`.
3. **A restore tombstones the screens it leaves out** (`removedScreens`): the
   sync merges by union, and a screen merely dropped comes back from the
   server's copy. The project's NAME is not restored; a screen restore keeps the
   screen's place and its notes, and sets `previousCode` so Revert undoes it.
   "Keep beside" (`keepBeside`) restores nothing: it adds the version as a COPY
   right of the screen (`placeBeside`), without links, notes or route.

## Sending a project for approval

An account-free link (`/r/<token>`) where a client pins comments on the screens
and approves or asks for changes. User doc `docs/review.md`; invariants V4–V6.

```
server/reviews.js              rounds, comments, decisions; publicScreen — the whitelist
src/lib/review.ts              both sides' calls, projectStatusOf, threads and pins (pure)
src/components/ReviewBoard.tsx the board BOTH sides use: screens, pins, threads
src/components/ReviewPage.tsx  the client's page, mounted before the account gate
src/components/ReviewPanel.tsx the owner's panel: send, link, decisions, rounds
```

Three things that will bite you:

1. **A round shows a VERSION, never the live project** (V4): "Send for approval"
   saves a `review` version first. A version a live link shows cannot be
   deleted; `removeBranch` is handed the locked set.
2. **`publicScreen` is a whitelist** (V5). A field added to `Screen` does not
   reach a client unless it is added there, on purpose.
3. **The status is read, not stored** (V6): `Project` has no status field, and
   must not grow one.

## Working prototypes ("Parcours")

Forms, a simulated sign-in, filters and a cart that work in the demo, and the
screens a flow leads to created automatically. User doc `docs/flows.md`;
invariants V7–V8.

```
src/lib/capabilities/snippets/Flow.ts   useFlowState, MockyFlow.go(route), <FlowLink>; FLOW_RULES
src/lib/flows.ts                         readFlow (Babel, I1), resolveRoute, companionSection, scenarios
src/lib/pipeline/flowCompanions.ts       the screens a new screen's routes need, through runNewScreen
src/components/DemoPlayer.tsx            the store between screens, routes, scenarios, Data panel
```

Four things that will bite you:

1. **The store lives in the HOLDER, not the frame.** Each screen is its own
   sandboxed document; a page opened next is born with the state in its srcDoc
   (`window.__mockyFlowInit`), and writes are posted up (`flow-set`). Restarting
   remounts the frame (`key`) — there is no push into a live frame.
2. **Read the new screen's code from `NewScreenOutcome.code`**, never from the
   caller's screens: those are a render behind when `runNewScreen` returns, and
   the first version of the companions read an empty screen there.
3. **Companions are bounded** (`MAX_COMPANIONS`, two levels) and run with Muse
   and Motion Ultra off; each is a full generation.
4. **Forms submit in the preview because the frame fires `submit` by hand**
   (V8): the sandbox refuses a submission before the event. Do not "fix" it by
   adding `allow-forms`.

## Campaign Studio

One brief made into several documents — A3 poster, A4 flyer, Instagram post and
story, LinkedIn and Facebook visuals — each composed for its own format, sharing
the facts, the direction and the pictures. User doc `docs/campaign.md`;
invariants C1–C3. Decided with the user: a project IS a campaign.

```
src/lib/campaign.ts                the formats, the brief's record, campaignSection, factChanges
src/lib/campaignFacts.ts           replaceFacts: a changed fact written at parser offsets (I1)
src/lib/pipeline/campaign.ts       readCampaignFacts ('campaign-facts'), runCampaign → runNewScreen
src/lib/pipeline/campaignUpdate.ts direct first, then ONE edit for what is left
src/components/CampaignPanel.tsx   the right-slot panel; ProjectView owns the runs
```

Three things that will bite you:

1. **Out of date is read, never stored.** `Screen.campaign` holds the values a
   piece was WRITTEN with; a piece is behind when a fact's value moved. On the
   screen, so a revert or a restored version carries its own answer.
2. **Only the first piece makes a picture** (C2): later pieces run with Muse off
   and no picture source, and get the project's pictures through the reuse
   section. A new stage that makes pictures must respect `first` in `runCampaign`.
3. **The facts are asked for verbatim, in one run of text, case left to CSS** —
   that is what lets `replaceFacts` work. Loosen that sentence in
   `campaignSection` and every update becomes a model call.

### Importing a PDF

`lib/pdfImport.ts`, `PdfImportDialog.tsx`, the `Import a PDF…` button over the
campaign brief; user doc `docs/campaign.md`, "Starting from a PDF". Read in the
BROWSER with pdf.js (`pdfjs-dist`, a devDependency: Vite bundles it, so the
runtime image never installs it nor its optional native canvas), imported on
first use with its worker as a `?url` asset; `isEvalSupported: false`, no XFA.
Nothing leaves the browser before the review: the text becomes the brief (then
read for facts as usual), embedded pictures are uploaded and PINNED like a
composer pick (`insert`), and a ticked page goes as a style reference
(`inspire`), never placed. `pageText` rebuilds paragraphs from the vertical gap
— pdf.js closes every line with an empty flagged run, so trusting the flag put
a blank line between every dish.

### The publication pack

`lib/publicationPack.ts` (pure), `lib/publicationPackExport.ts` (the .zip),
`CampaignPack.tsx`; user doc `docs/campaign.md`, "Publication pack". Three rules:
the captions are the CAMPAIGN's (`Campaign.pack`, with the facts they were
written with) and travel through the panel's DRAFT — the view hands them back,
it never writes `project.campaign` itself, or the panel's next autosave puts the
old ones back; a text alternative is the PIECE's (`ScreenCampaign.alt`, with
`codeDigest` of the code it describes), so stale is read, never stored; and
Calendy gets a caption only on a NEW idea (`server/calendy.js`), never over the
text of one that exists.

## Rewrites without a model: translation, tokens, vision

Four features share one rule: what a model laid out is not laid out again to
change a language, a colour, a way of looking or this week's dishes.

```
src/lib/sourceText.ts      the parser's reading of a screen's words (I1), shared
src/lib/translate.ts       "Traduire…": words out as numbered DATA, answers written at offsets
src/lib/tokenPropagate.ts  a direction token changed → the screens still painting it
src/lib/vision.ts          the canvas seen with a dichromacy, achromatopsia or blur
src/lib/fillFields.ts      "Remplir…": fields the person picks, filled at parser offsets
src/lib/fillSeries.ts      the "Série" tab: a CSV in, one filled copy per row out
```

1. **Translation makes a COPY beside the screen** (decided with the user) and
   the model never sees the code. A string the code COMPARES against
   (`tab === 'Mensuel'`) or keys data by is translated nowhere — `textRuns`'
   `logic` set — or the copy's tabs die while every word reads right.
2. **A JSX attribute's string takes entities, not backslashes.** `title='l'x'`
   does not parse; `escapeFor` has an `attr` kind for it (`&apos;`).
3. **Token propagation is OFFERED, never automatic, and exact only.** The offer
   watches the direction itself (`lastDirectionRef` in ProjectView), so every
   path that moves it is covered; a Tailwind shade or a near hex is counted,
   never rewritten. `UTILITY_RE` matches `950|[1-9]00|50` in that order — the
   other order read `bg-lime-500` as `lime-50`.
4. **The vision filter is on the `<iframe>` ELEMENT, from outside** — never in
   the srcDoc: no rebuild (I5), nothing the generated code can undo, and no
   capture or export sees it. Per browser, never on `Screen`.
5. **A field to fill is ONE place, found again by what it says** (`lib/fillFields.ts`,
   "Remplir…"): kind + value + `nth` occurrence, never an offset (an edit
   shifts them all) and never matched everywhere (that is a campaign FACT).
   A field an edit rewrote is reported missing, never guessed. The UI says
   "champs à remplir": a document's "Champs" are its PDF form fields.
6. **A series fills every copy from the ORIGINAL** (`fillSeries` in
   ProjectView), never from the copy before: an empty cell means "the
   screen's value", and chaining would turn it into "the previous row's". A
   picture cell names a picture already in the library (hash, address, or the
   imported file's name); a cell is never fetched as a URL.

## The size comparison

`Compare phone, tablet, desktop…` (`ResponsiveCompare.tsx`, `lib/responsive.ts`,
user doc `docs/interface.md`, "The size comparison"): the screen in three live
previews at the presets' widths, what overflows outlined, one correction
measured before it is kept. Three things:

1. **The measurement runs IN the preview frame**, because the outlines
   (`pickMarks`) are drawn there with the same `cssPath`. Preview inlines
   `measureOverflowIn.toString()` into the frame script, so that function stays
   self-contained (no import, no module constant) and backtick-free; the test
   runs it from its own source.
2. **A measurement is asked only of a document built from the CURRENT code**
   (`readyFor` in Preview). When the code changes, `ready` stays true for a
   commit and the srcDoc is rebuilt half a second later: the first version asked
   in between, the previous document answered, and every correction was judged
   on the screen it replaced — "rejected", always. Same reason the dialog derives
   its round DURING render, not in an effect.
3. **Scrolling follows an element, not a pixel**: the frame under a line 30% down
   the viewport, by `cssPath`, which names the same element at every width
   because it is the same code.

## Muse reads sites with Mocky's own Chromium

`server/muse/fetch/`: `site-reader.js` (one visit: text, MEASURED colours and
fonts, a screenshot), `guard-proxy.js`, `fetcher.js` (`onRead`, `probe`). User doc
`docs/muse/inspiration-engine.md`. Three things:

1. **`fetcher-mcp` is the fallback, not the reader.** Its Playwright is the newest
   one, the image's Chromium is 1.49.1's: every page failed, silently, and the
   dossier was written from the request alone.
2. **The browser goes out through `guard-proxy.js`**, because Playwright's
   `route` is not offered a redirect's hops: the SSRF guard there alone would let
   a public page walk the reader into a private address.
3. **The screenshot is never kept** (M2) and never precedes `robots.txt` (M7).
   What is cached is the card, as text (`cardKey`). `POST /api/muse/dossier`
   answers NDJSON when asked (`accept: application/x-ndjson`) — that is how the
   panel says which site is being read.

## Models to choose from, background removal, sending an export

- **`choices` in `server/text/config.js`** — up to four models with an access
  list that fails CLOSED. The pick is `user.textModel`, read by
  `chosenTextTarget` in index.js, inside `textTargetFor`: nothing else knows.
  Never on the free plan (F1). A borrowed key goes to the same address only.
- **`server/images/cutout.js`** — a matting model (fal, rembg), else the image
  model asked for a flat key colour that `src/lib/cutout.ts` turns into
  transparency in the browser (the server cannot decode a picture). Bytes come
  back; the browser files them as an upload.
- **`server/destinations.js`** (`SendDialog.tsx`) — a WebDAV folder or a webhook
  per account; Calendy keeps its own link. NOT an SSRF bypass, no redirect, and a
  file is never written over one that is there.
- **`src/lib/characters.ts`** — the drawing guide, sent only when the request asks
  for a figure. The rig in it was rendered and looked at; change its numbers only
  the same way.
- **`Améliorer` asks Auto's question first** (`askAuto` in ProjectView, shared with
  Générer), and generating the untouched brief reuses that answer (`enhancedAuto`).
  `enhanceContextFor` is the one reading of the buttons.

## Template sections and pictures

`lib/templates.ts` (`templateSections`, `mergeTemplates`), `lib/templateThumbs.ts`,
`server/templates.js`; user doc `docs/templates.md`, "Sections". Two rules. A
section is a NAME on the template (`section`), never a record of its own: renaming
one is `renameSection` over the files, and it ends with its last template. And a
template's pictures live BESIDE its file (`<id>.thumbs/<screen>.jpg`, JPEG only,
four at most), never in the JSON — the list parses every template file to show
names. They are taken in the browser (`captureThumb`) on save, and backfilled
once per page load for templates saved before; a section picked in the composer
is `mergeTemplates`: ids prefixed per template (two templates saved from copies
share screen ids), laid side by side, the first template's direction.

## Reusable blocks

`lib/blocks.ts`, `server/blocks.js` (per account, like templates), user doc
`docs/templates.md` ("Reusable blocks"). A block is an element's SOURCE plus
the top-level declarations it reads, gathered with the parser's scopes; a local
`const` of plain data is lifted, anything bound to state (a hook, a prop, a
loop's item) refuses the save by name. A copy is the attribute
`data-mocky-block="<id>:<jsxHash>.<declsHash>"` — like a lock, no bookkeeping.
Three rules: the hash is taken on collapsed whitespace without lock or block
attributes, or re-indenting a copy reads as a hand edit; an update replaces
each copy at its offsets and drops top-level declarations only the old copies
read, renaming the block's names that the screen already uses; and an update
is OFFERED (this project, other projects through `onUpdateScreenIn`, and again
when a project opens), never applied unasked, and never over a lock.

## Several brands

`DesignConfig.brands` (lib/brand.ts), in the synced design blob; the single
`brand` of before is read as the first, id `main`, and never written again.
`Project.brandId` names a project's brand; absent means `main`. Two rules:
a project whose brand was deleted gets NONE (`brandOfProject`) — never "the
first one", which would move a client's project into another client's identity
— and switching the brand on WRITES the id (`defaultBrandId`), so adding or
removing a brand later moves nothing. An assistant names one with `brand`
(MCP); an unknown name fails with the list, in the runner (`brandIdFor`).

## Rules kept from corrections

`lib/rules.ts`: `Project.rules` and `BrandIdentity.rules`, one rule per line.
After a composer edit or a typed Modify change, ProjectView offers "Retenir
comme règle ?" prefilled with the person's own words (`suggestRule`, no
model). `projectRulesSection` reaches new screens (newScreen.ts), every pass on
an existing screen (`withBrand` in ProjectView, the runner's edits) and Muse.
A request wins over a rule — say so in any new section that carries them.

## The editorial calendar and Calendy

`ScreenCampaign.publish` (`date`, `time`, `calendyId`) is on the PIECE, like
its facts. `updateCampaignPiece` spreads the record — rebuilding it erased the
date on every fact update. `server/calendy.js` makes every call to Calendy:
Calendy refuses a foreign `Origin` (403), so a browser cannot, and the token is
per account in `calendy.json` and never sent back. It is NOT an SSRF bypass —
Calendy is a public site — and no redirect is followed. Everything sent is an
idea (`statut: "idee"`): never validate, schedule or publish for the person.
One post per piece: Calendy's Instagram + Facebook visual is ONE shared
carousel, and a campaign's 4:5 post and 1.91:1 Facebook visual are two pictures.

## Sprixy (the person's game assets)

`server/sprixy.js`: shaped like Calendy — a per-account link in `sprixy.json`,
the token never sent back, every call through the SSRF guard, no redirect.
Only a READ-ONLY catalog token is kept: connecting checks against Sprixy that
`/api/v1/projects` is refused, because a full token can spend the person's
provider credit and would sit in a plain file. What may be used is decided in
Sprixy ("Share with apps", per project), not here. Assets arrive as PNGs Sprixy
already enlarged by a whole number (`ingestSprixy`, tags `sprixy` + `pixel-art`);
the MCP job marks them `pixelArt` and `providedPictures.ts` asks for
`object-contain [image-rendering:pixelated]` and no crop — `object-cover` cut the
edges off sprites. `search_sprixy_assets` is a READ tool; the import is
`add_image` with `sprixy_asset_id`. Doc: `docs/sprixy.md`.

## Conventions

- **Comments explain why, not what.** The house style is unusually discursive:
  a comment names the bug that made the rule necessary. Match it. A comment that
  restates the code is worse than no comment.
- **The projects live on the server, not in the browser** (I11, since
  2026-11-29). Nothing writes `mocky.projects.v1` any more: the store hands each
  change to `setProjectsForSync` and the push sends that, never localStorage.
  An old local copy is merged and removed at sign-in once the server holds it.
  The ceiling is the admin's `storage.perAccountMb` (`server/account-storage.js`,
  413 `account-storage-full`, a shrinking write always passes), and
  `PUT /api/data` has its own body parser sized from it, before the 25 MB one.
- **`PUT /api/data` merges, it does not overwrite.** `server/merge.js` mirrors
  `src/lib/merge.ts` by hand (`server/merge.test.js` runs one corpus through
  both), and `GET /api/data/events` tells an account's other tabs that it
  changed — a name, never content. A new writer of projects (the MCP runner)
  goes through the same merge, or it erases what a tab did not know about.
- **Tests are co-located** (`foo.ts` + `foo.test.ts`), except the cross-cutting
  ones in `tests/`. `npm test` runs everything; `npx tsc --noEmit` typechecks.
- **No native dependencies.** The entire server store is JSON files written
  atomically. This decided real things — it is why SQLite was rejected for
  Muse's persistence. Puppeteer arrives as an *optional* dependency of
  `impeccable`; `.puppeteerrc.cjs` stops the Chrome download and the Docker
  runtime stage passes `--omit=optional`. Do **not** put `omit=optional` in an
  `.npmrc`: optional dependencies are how npm ships per-platform native
  binaries, so it also strips the platform builds of Rollup, esbuild,
  `@tailwindcss/oxide` and `lightningcss`, and breaks the build.
- **Nothing in `public/vendor/` is fetched from a CDN**, and every file there is
  pinned by SHA-256 in `public/vendor/VENDOR.md`. `npm run check:vendor`
  verifies it.
- **Two Tailwinds, on purpose.** The shell is built with Tailwind 4
  (`@tailwindcss/vite`, `tailwind.config.js` through `@config`); generated
  screens run the vendored Tailwind 3 runtime, and the prompts, quality rules
  and exports speak v3. Do not "finish" the upgrade on the preview side. The
  top of `src/index.css` restores what v4 changed in silence — the focus ring
  of `.input` among them — so read it before deleting a line there.
- **Degrade, never fail.** The pattern is everywhere: catch, add a soft notice,
  continue without that contribution. M3 for Muse, Q1 for quality.
- **Mocky is `AGPL-3.0-or-later`** (`LICENSE`, `NOTICE`). A new dependency must
  be GPLv3-compatible; Remotion is the one exception, granted in `NOTICE` under
  section 7 and confined to `worker/video/`. A second incompatible package needs
  its own permission there, decided by the copyright holder — not added in code.
  `NOTICE` also frees everything Mocky PRODUCES (exports, downloads), because an
  export copies the snippet packs into the user's project: a snippet must stay
  Mocky's own code or carry its own permissive header. `docs/license.md`.

## Before you finish

```bash
npx tsc --noEmit && npm test && npm run build
```
