# Architecture overview

## 1. Where things live

The single most structural fact about the project:

> **The generation pipeline runs in the browser.**

| Concern | Runs in | Files |
|---|---|---|
| Capability selection (deterministic) | Browser | `src/lib/capabilities/select.ts` |
| Planner (optional, structured output) | Browser | `src/lib/plan.ts` |
| Generation, editing, repair (streamed) | Browser | `src/lib/generate.ts` |
| Quality pass: check a screen, look at it rendered, then correct it | Browser; detection and the scrolled visit on the server | `src/lib/quality.ts`, `polish.ts`, `visualCheck.ts`, `visit.ts`, `server/muse/quality/`, `server/mcp/visit.js` |
| SEO / accessibility audit: markup rules, then correct it | Browser; the judged half on the server | `src/lib/audit/`, `server/muse/quality/audit-judge.js` |
| Pipeline orchestration and phases | Browser | `src/lib/pipeline/newScreen.ts` for a new screen; edits and repairs in `src/components/ProjectView.tsx` |
| `DESIGN.md` bridge (preamble, tokens, spec, export) | Browser | `src/lib/design.ts`, `designTokens.ts`, `designSpec.ts`, `export/` |
| A direction read as a specification sheet, and edited as one | Browser | `src/lib/designSpec.ts`, `src/components/DesignSpecSheet.tsx` |
| Which direction governs a generation | Browser | `src/lib/direction.ts` |
| Sandboxed render | Browser | `src/components/Preview.tsx`, `lib/capabilities/prelude.ts` |
| Persistence | On the server (`PUT /api/data`, merged); the browser holds the projects in memory only, within the allowance an administrator sets per account (I11) | `src/lib/project.ts`, `sync.ts`, `merge.ts`, `server/account-storage.js` |
| Accounts, SSO, JSON sync, model proxy | Server | `server/index.js`, `server/provider-proxy.js` |
| Per-account usage: projects, screens, disk | Server | `server/usage.js` |
| Framing the infinite canvas (fit, focus, latest) | Browser | `src/lib/framing.ts` |
| Finding and swapping the images inside a screen (AST, no model) | Browser | `src/lib/screenImages.ts`, `src/components/ScreenImagesDialog.tsx` |
| Finding and swapping the scroll sequences inside a screen (AST, no model) | Browser | `src/lib/screenSequences.ts` — a pair, `base` **and** `frames`, rewritten together |
| Muse: MCP, fetching, distillation, dossier | Server | `server/muse/` |
| Mocky as an MCP server: OAuth, tools, what leaves | Server | `server/mcp/` |
| A design an assistant asked for | A Chromium the server drives, running the browser pipeline | `server/mcp/runner.js`, `src/runner/main.tsx` (`runner.html`) |
| Images, videos, libraries | Server | `server/images/`, `server/videos/` |
| Video export: schema, the one model call, queue, store | Server | `server/video/` — note the **singular**; `server/videos/` is the clip library |
| Video export: the actual render | A separate, opt-in Docker service | `worker/video/` — HyperFrames, with Remotion as the fallback (`engine.js`), plus `three` for the 3D blocks and the continuous world, `lottie-web` for the animated icons and sixty bundled typefaces. Absent unless `--profile video-export` was built |

The back end is deliberately small: JSON files under `server/data/`, no database,
no native dependencies. The runtime dependencies are `express`, `cookie-parser`,
`@modelcontextprotocol/sdk` and `zod` for Muse and the MCP server, `impeccable`
for the quality pass, and `playwright-core` — a driver, with no browser inside —
for the MCP runner.

Writes are atomic — write to a temporary file, then rename. A crash mid-write
never leaves a half-written file.

This "no database, no native dependencies" posture is a de facto invariant, and
the `node:22-slim` image depends on it holding. `impeccable` does not weaken it:
its six runtime dependencies are all pure JavaScript, and the Puppeteer it
declares is **optional**, for a URL-scanning engine Mocky never calls. See
[invariants](invariants.md) for why that flag lives in the Dockerfile and not in
an `.npmrc`.

### The exception with no tab: the MCP runner

When Claude or ChatGPT asks for a design ([Connecting an assistant](../mcp.md)),
nobody has Mocky open, and the pipeline above still lives in the browser. A
second pipeline on the server would drift from the first on the next change,
so the server brings the browser instead: `server/mcp/runner.js` drives a
Chromium (`playwright-core`) to `runner.html`, which calls the same
`runNewScreen` the composer calls, saves the screen through `PUT /api/data` like
a tab, and shows its preview; Chromium then photographs that preview itself.

The page lives at the PUBLIC origin and every request to it is answered by
`context.route` over loopback, carrying a token for that one job that opens only
the routes a generation needs (`server/mcp/runner-auth.js`). The public origin
is what keeps a screen's picture addresses loadable by a person's browser (M6).
Everything else the generated page asks for goes through the SSRF guard: this
is model-written code running on the server (X6).

---

## 2. The capability registry

A **capability** is something Mocky injects into the preview so a generated
component can use code it did not write itself. There are three kinds, declared
in `src/lib/capabilities/types.ts`:

```ts
export type CapabilityKind = 'cdn-script' | 'cdn-css' | 'snippet-pack'
```

- **`snippet-pack`** — plain JSX, held as a string, prepended to the generated
  code *before* `Babel.transform`. This is the dominant kind.
- **`cdn-css`** — a `<link>` tag.
- **`cdn-script`** — a `<script>` tag that exposes a global.

The `cdn-*` names are historical. **No capability points at a third party.**
`daisyui` loads `/vendor/daisyui.min.css` and `motion-lib` loads
`/vendor/motion.js`, both served by the same server that served the page. That is
[invariant I3](invariants.md), and it is about the *dependency*, not
about the shape of the tag.

### What ships

| id | Kind | Triggers | Provides |
|---|---|---|---|
| `icons` | snippet-pack | baseline, always selected | `Icon.*` — 42 inline SVG icons, plus 3 aliases (`GitHub`, `LinkedIn`, `YouTube`) |
| `daisyui` | cdn-css | `daisy`, `semantic`, `btn`, `card component`… | A vendored stylesheet of semantic classes |
| `charts` | snippet-pack | `chart`, `graph`, `dashboard`, `analytics`, `sparkline`… | `BarChart`, `LineChart`, `DonutChart`, `Sparkline`, `ProgressRing` |
| `motion` | snippet-pack | none — `retired: true` | `FadeIn`, `Stagger`, `Marquee`, `Counter`, `Reveal`, `ShimmerButton`, `BentoGrid`, `BentoCard`, `BorderBeam`, `TextReveal`, `Meteors`, `AnimatedBeam` |
| `motion-lib` | cdn-script | none — pulled in by `requires` | `window.Motion`, from `/vendor/motion.js` |
| `animate` | snippet-pack | `animation`, `motion`, `hero`, `landing`, `parallax`… | `Animated`, `AnimatedText`, `Ticker`, `CountUp`, `AnimatedWord`, `AnimatedScrollText`, `AnimatedProgress`, `AnimatedCollapse`, `AnimatedFlip`, `AnimatedCursorGlow`. Declares `requires: ['motion-lib']` |
| `three-lib` | cdn-script | none — pulled in by `requires` | `window.THREE`, from `/vendor/three.js` |
| `scene3d` | snippet-pack | `3d`, `webgl`, `particules`, `immersif`, `profondeur`… | `Scene3D` — ten procedural scenes. Declares `requires: ['three-lib']` |
| `scrollvideo` | snippet-pack | none — added explicitly | `ScrollSequence`, `PointerSequence` |
| `frames` | snippet-pack | `cadre photo`, `blob`, `polaroid`, `collage`, `post instagram`…, and every social page format | `ShapeFrame` — a picture cut into one of the 42 shapes of `lib/frameShapes.ts`, by a CSS mask |


### 3D in a page, and the budget that governs it

`<Scene3D preset="orb" color="#6366f1" />` is the whole 3D surface the model
sees: ten procedural scenes — a lit sphere, a turning knot, a faceted crystal,
a torus, a globe of dots with an orbit ring, three cards floating in depth, a
cluster of bubbles, a field of points, a tunnel travelling towards the viewer, a
rippling surface — named out of a closed list, like `<Animated preset>` beside it
and like Motion Ultra's blocks one feature over. It never writes three.js, and
`stripForbiddenMotion` removes an `import … from 'three'` the way it already
removes one from `motion`.

The first six were six variations on one idea: a single body, centred, in a
single ink. The four that followed are the shapes a page actually asks for, and
they arrived with a second hue — `accent`, optional, used by the scenes made of
several parts (the globe's ring, one card in two, half the bubbles, the tunnel's
ceiling), falling back to `color` rather than to the house ink so that a model
which only knew one hex still gets a coherent object. `globe` carries the name
Motion Ultra's own block carries, deliberately: a film and the page it came from
should say the same word for the same object.

**Everything is procedural because the preview's CSP says so.** `connect-src
'none'` means a glTF, an HDRI or a texture file could not be fetched at all; the
library is vendored (`/vendor/three.js`, 522 KB raw, 133 KB gzipped, built from
a hand-written entry point that re-exports only what these scenes draw with) and
loaded solely by a screen whose capabilities asked for it.

**The hard part is the context budget.** A browser keeps about sixteen live
WebGL contexts per renderer process and silently kills the OLDEST when a
seventeenth is asked for — measured in this repository: twenty-four probe
iframes produced eight losses. Every screen on the canvas is its own iframe, so
left alone they take the budget from each other and a scene somebody is looking
at goes blank because something off-view woke up. A frame cannot arbitrate that,
since its own IntersectionObserver sees its own viewport and believes a screen
parked far off-canvas is perfectly visible.

So the CANVAS decides. `glGranted` in `Canvas.tsx` ranks the screens whose box
meets the viewport by distance from its middle, grants `GL_BUDGET` of them (four
— the rest of the tab needs contexts too), and `Preview` posts
`{__mockyCmd:'gl', on}` to each frame. `<Scene3D>` does three things with the
answer: it renders only while granted and visible, it captures the last frame as
an image BEFORE giving the context up — so what replaces a live scene is that
scene, held still — and it listens for `webglcontextlost`, because the browser
can take the context anyway. With no grant, no WebGL or `prefers-reduced-motion`,
the element is a quiet gradient of its own colour: a page that loses its 3D looks
plainer, never broken.

**A scene answers the cursor and the scroll, in three ways at once.** The
first ten turned at a constant rate and noticed nothing else, which is what a
screensaver does. The pointer is read from `window` rather than from the element
— the usual shape is a scene behind a headline, so the cursor is over the text
nine times out of ten — and the element's box is cached, re-measured on scroll
and on resize, so no frame reads layout. Why three answers and not one: a SPHERE
rotated ten degrees is the same sphere, and `orb` is the preset a page reaches
for first. So the body turns, the camera slides (a real parallax, which every
body shows, the fields included) and the key light travels, sweeping the
highlight across a surface that has no features to turn. The slide is spent out
of the framing margin — 0.046 of the half-angle against about 0.074 of slack —
so an object that fits still fits while it answers, and a scene that must hold
still attaches none of it.

**And a backdrop stays behind.** The card teaches two shapes and they are not
equally safe: a sized box beside the text has nothing over it, while a scene at
`absolute inset-0` has the headline standing ON it. Nothing in a page measures
the contrast of a moving pixel — that is the work Motion Ultra does with
`composedPalette` and a page cannot — so the backdrop shape is drawn at 0.62 and
takes no pointer events, being decorative and `aria-hidden` both. Only
`absolute` and `fixed`: `relative` and `sticky` are still in the flow, a subject
with a size rather than a surface under something else, and dimming those would
punish the ordinary case. An opacity class in the className wins, for the reason
the position does.

**And a frame rations ITSELF, because the grant is per screen.** `Canvas` posts
to an iframe and cannot see inside it, so a page drawing three scenes spends
three of the browser's sixteen contexts while the arbiter counts one — four such
screens are twelve, and the seventeenth kills the oldest. The capability card
asked for one per screen; the page's own arbiter (`mockySceneJoin`, below) is
what makes it true — exactly one scene is live, and the first to mount holds
the slot until the reader scrolls to another. The still paths (a capture,
`prefers-reduced-motion`) ration nothing because a scene there holds its context
for one frame inside one task. Verified with three scenes on one page: three
elements, one canvas.

What a refused scene loses is MOVEMENT, not the object. It drew the no-WebGL
gradient for one release — right about the budget, wrong about the page: a model
writes two or three scenes about as readily as one (two of the six generated
screens here that carry a scene at all), so what a reader met under the hero was
a flat fade where an object had been asked for. A still costs no budget, being
one render and the context back inside the same task, so the refused scene takes
that path and stands as a photograph of ITSELF. Measured on the same page of
three scenes, before and after: one live canvas either way, and zero posters
against two (24 KB and 45 KB, 61 and 159 distinct colours). Re-rendered, still
one canvas and two posters.

**And the slot follows the reader.** First to mount held it for the life of the
page — the scene at the top. Scroll to the second one and it stayed a photograph
while the hero, off screen, kept the only context. So the page keeps an arbiter
of its own on `window` (`mockySceneJoin`): every rationed scene joins it,
reports how much of itself is on screen, and the one live slot goes to the scene
with the most. Four rules:

1. the first to join holds it **at once** — on load the top of the page is what
   is on screen, and waiting for a ranking would hold the hero still;
2. a change waits until the scroll has held still for `MOCKY_SCENE_SETTLE_MS`,
   the canvas's own 300 ms for the canvas's own reason: every change is a
   context torn down, a still encoded and another context built;
3. a challenger must show `MOCKY_SCENE_STICKY` (1.25) times the holder's area,
   or two scenes half on screen each trade the slot on every settle;
4. the holder lets go **before** the winner starts, in the same task.

It ranks by AREA on the real viewport, not by ratio and not on the observer's
120 px margin: a hero half on screen is more of what the reader sees than a card
wholly on it, and a scene inside the margin has not arrived. A scene that has
not reported yet keeps the slot it holds, because a re-render joins again and
would otherwise lose it in the milliseconds before its observer answers. Leaving
hands the slot on later, never during the commit that leaves.

What could be proved and what could not: the arbiter is pure, lifted out of the
shipped source and run with a hand-moved clock (ten cases). The hand-over was
checked in a browser with real contexts — hero, then grid, then bubbles live in
turn, the one letting go showing its last frame, one canvas throughout, and two
scenes shown about equally keeping the holder. The observer that FEEDS it could
not be: a hidden preview pane paints no frames, so it delivers no callbacks, and
that last link is judged on screen.

That last clause was prose for one release. `stillOnly` was declared fifteen
lines BELOW the only line that reads it, `var` hoisting made it `undefined`
there, and every path was rationed after all — so a thumbnail of a page with two
scenes came back with the object in the first and a gradient in the second,
which is precisely what the sentence promises cannot happen. The line was right
the whole time, which is why the test now reads the ORDER of the two
declarations rather than the text of one.

**A grant is handed over only once the view has SETTLED.** The ranking is
recomputed on every frame of a pan, so a trip across a project changed hands
half a dozen times, and every change is a context torn down and another built —
with a still captured in between, which is a PNG encode on the main thread: 35
ms at hero size, measured. A grant is worth nothing to a screen going past, so
nothing moves until the view has held still for `GL_SETTLE_MS`, and a still is
encoded at 640 px on its long side rather than at the buffer's own size.

**An object fits its box; a field bleeds.** The catalogue shipped with the
camera at a fixed distance, framed for a wide box: on a probe sheet of the six
presets at three aspect ratios, four came back cut — the sphere in a narrow
column sliced by two straight vertical lines, which is the one defect a viewer
reads as broken software rather than as a plain scene. `mockySceneReach` dollies
the camera to the bounding sphere's tangency in the NARROWER of the two
half-angles (horizontally, tan h = tan v × aspect), and the radius is taken from
the geometry, so a spin cannot change it. `particles` and `wave` are textures
rather than objects: they are meant to run past the edges, exactly as a
background does, and framing one whole would shrink it to a motif floating in
the middle of its box.

**And a scene stops being a scene in three places, by one path.** A capture
frame, a screen held still from its own menu, and `prefers-reduced-motion` each get
one frame, kept as an image, and the context back. The capture frame is the
interesting one: html2canvas clones the document and copies each canvas, and a
live WebGL canvas copies BLANK — its drawing buffer is gone by then, and keeping
one alive is memory every scene on the canvas would pay. So `capture.ts` sets
`__mockyStill`, loads the bundles that DRAW rather than the ones that only move
(`drawsContent`: three.js is the picture, Motion animates markup that is already
there), and waits on `__mockyStillPending` — a scene has no real box until
Tailwind's runtime has applied its classes, and a still taken before that is a
1×1 canvas. Thumbnails and annotation snips of a 3D screen used to be the
fallback gradient; they are the object now.
**Depth that costs nothing sits elsewhere on purpose.** The `tilt-3d` preset in
the `animate` pack turns an element towards the cursor inside its own
perspective — no renderer, no context, no rationing, and it captures correctly in
a screenshot. A grid of cards may all use it; a screen should hold at most one
`Scene3D`.

### Selection

`selectCapabilities()` is deterministic and calls no model.

It concatenates the user prompt and the design direction in force (`DESIGN.md`,
or the project's own — whichever `resolveDirection` returned), lowercases the
result, and selects a capability if **any** of its keywords or intents appears as
a substring. Then:

1. baseline capabilities are always added;
2. `requires` is resolved transitively, so `animate` pulls in `motion-lib`;
3. `conflictsWith` removes conflicting entries.

This is deliberately coarse. Refinement, when it happens, comes from the planner.
The planner can only **choose from this list**, never extend it.

### Two capabilities with no triggers, for opposite reasons

**`motion` is retired.** `<Animated>` replaced it.

Deleting the entry from the registry would have been the obvious move and would
have been a bug. Capability ids are **persisted on every screen** in
`Screen.caps`, so a screen generated last week still asks for `motion` at render
time. Without the entry its prelude is no longer injected, `FadeIn` and `Marquee`
become undefined, and every one of those screens throws.

So it keeps no triggers, which means the shortlist can never pick it, plus
`retired: true`, which removes it from the capability documentation the model
reads. Old screens keep rendering exactly as before; new screens only ever see
`<Animated>`.

**`scrollvideo` is never guessed.** The component is useless without a `base` URL
and a frame count, and those exist only once Muse has actually paid for a clip.
It is added at generation time when a sequence was produced, and only then. A
screen offered `<ScrollSequence>` with nothing to draw would render a black box
three viewports tall.

### The Ultra kit

`ultra` is the third capability with no triggers, and for the reason
`scrollvideo` has none: it is only worth its prompt space on a screen a Motion Ultra
Ultra storyboard planned. It is force-added then, and persisted in
`Screen.caps`, so every later edit, repair, polish or audit fix of that screen
reads the same vocabulary.

It is also the one pack that STYLES rather than only renders: a stylesheet of
`u-*` classes injected when the prelude runs, plus `<Backdrop>`. A screen can use
the classes without naming a single component, so the capability declares them
(`Capability.classes`) and both `capabilitiesUsedBy` and the export's import
rewriting look for them. See [Motion Ultra](../motion-ultra.md) and invariants
U1–U5.

### Validation at module load

```js
validatePack(id, components, snippets)
```

This runs for every `snippet-pack` when the registry is imported, and it throws
in both directions: a documented component that no snippet exports, or an export
with no component metadata.

The `exports` list is written by hand, never derived from the source. That is
[invariant I1](invariants.md) applied to the prelude itself.

### The prelude

`buildPrelude(caps)` concatenates the `cn()` helper, then **all** the sources of
every selected snippet-pack.

Packs are **atomic**: never a subset, never filtered per component. Every source
passes through `sanitizeSource()`.

---

## 3. The planner

`src/lib/plan.ts` is a cheap, non-streamed model call that decides the screen's
structure, its mode, and which capabilities it actually needs, before generation
runs.

```ts
options: { temperature: 0.2, num_ctx: 8192, num_predict: 1024 }
format: PLAN_SCHEMA     // Ollama structured output
stream: false
```

The default timeout is 3 000 ms.

**The planner must never block or break a generation.** A network error, a
timeout, a non-JSON reply, a wrong shape: all of them resolve to `null`, and the
caller silently falls back to the deterministic shortlist. That is why this
module does its own `fetch` instead of reusing `chat()`, which throws.

`validatePlan()` filters the returned capability ids. Only ids that exist in the
registry **and** appear in the shortlist survive, so hallucinated ids disappear.
Baseline capabilities are always re-added, so the planner cannot drop them.

The validated plan becomes a plain-text section appended to the system message.
Structured output is safe here because the call is small and not streamed. It is
**never** used for code generation, which would break both the live preview and
the sentinel protocol.

The planner is **skipped when Muse ran**, because the dossier already supplies
the structure.

### The mode

`PLAN_SCHEMA` carries a fifth property, `mode`, constrained to four values:

```ts
export type ScreenMode = 'persuade' | 'operate' | 'read' | 'experience'
```

It records what success looks like for the visitor of *this* screen, and the
distinction is about the surface, not the product: one project routinely holds
all four — a landing page persuades, its dashboard operates, its docs are read,
its gallery is experienced. Naming it lets the generation prompt ask for the
right thing, because the right thing is not the same in each. A landing page that
is merely scannable has failed, and so has a settings page that is expressive.

`mode` is the one property deliberately **left out of `required`**. The prompt
asks for it and the schema constrains it, but a model that cannot satisfy the
enum should still return a usable plan rather than fail structured output and
lose the capability choice along with it. `validatePlan()` holds the same line
from the other side: an invented fifth mode becomes `undefined` instead of
sinking the whole plan over a label.

Which leaves the question of where the mode comes from on the runs that have no
plan — and that is nearly all of them, since the planner is skipped on every Muse
run and switched off entirely by a setting. Hence the order in the generate
pipeline of `lib/pipeline/newScreen.ts`, between the deterministic shortlist and the
generation call:

1. `inferMode(text)` — a keyword guess, deliberately crude and deliberately
   biased towards `operate`: app UI is the common case, and wrongly guessing
   `persuade` costs an expressive settings page, which is worse than the reverse.
2. The planner, on the rare runs where it does execute, replaces that guess with
   its own `mode` — but only when it actually returned one.
3. `if (!planSection) planSection = modeToPromptSection(mode)`

The third line is the load-bearing one. The mode is appended as a prompt section
of its own rather than folded into the plan, which is what makes it reach
generation on **every** path — including the paths where no plan was ever
produced.

---

## 4. Generation

![A generated screen, rendered at full size](../assets/11-screen-hero.png)

*What comes out: a single self-contained React + Tailwind component, compiled inside the sandbox and rendered live.*

### The sentinel protocol

The model is asked to wrap its output:

```
<<<MOCKY>>>
…the complete component…
<<<END>>>
```

Not Markdown fences. The reason is streaming: partial code can be extracted as
soon as it arrives, without waiting for a closing fence.

`extractCode()` tries three things in order: sentinels, a legacy fenced code
block for backward compatibility, then the raw content.

#### Why the closing sentinel is matched loosely

The closing sentinel is accepted **as it arrives**, not as it was requested. One
real screen ended like this:

```
const __mockyDefault = App
<<<END>>ablytyped
```

One `>` short, with a fragment of prose welded on. `indexOf('<<<END>>>')` found
nothing, so the tail was kept **as code**, and every later compile of that screen
died on "Unterminated JSX contents".

`<<<` is not valid JavaScript anywhere outside a string. The moment it appears at
the start of a would-be sentinel, the code is over. `stripTrailingSentinel()`
cuts there, both at extraction and at render, so screens already stored with a
corrupted tail heal on their next load instead of failing forever.

### Parameters

```ts
options: { temperature: 0.4, num_ctx: 32768, num_predict: 16384 }
```

A full screen easily exceeds 8 000 tokens. When the cap is hit the code is cut
mid-string and the preview shows an incomprehensible syntax error, so the budget
is generous. `num_predict` must stay strictly positive — see
[invariant I8](invariants.md).

Truncation is detected through `done_reason` or `finish_reason` being `length`,
including via `choices[0]`, and reported to the user in plain words.

### Streaming

The response body is read as NDJSON: one JSON object per line. A partial line is
kept in a buffer and completed by the next chunk.

Each content fragment calls `onChunk(extractCode(full, { streaming: true }))`, so
the preview rebuilds live.

In streaming mode `extractCode` does **not** cut on an approximate closing
sentinel. A half-written sentinel is just the next few characters arriving, and
cutting on it would truncate the preview on every chunk. Once the response is
complete, a malformed sentinel is all there will ever be, so it does cut.

### The six call sites

| Function | Used for | Additional rules |
|---|---|---|
| `generateComponent()` | A new screen | `extraSystem` carries the project's design direction (`resolveDirection` — the established one, this run's Muse dossier, or `DESIGN.md`), the earliest screen as an identity reference, plus capabilities and the plan |
| `editComponent()` | Editing selected screens | `EDIT_RULES`: preserve everything the user did not ask to change, byte for byte. The complete component is returned, not a diff |
| `fixComponent()` | Auto-repair after a render error | Not streamed. Receives the **same** capability prompt — without the list of existing globals the model cannot tell which component is undefined, and swaps one React #130 error for another |
| `polishComponent()` | Correcting named quality findings | Not streamed either: the caller re-checks the result, and a partial screen cannot be checked. Receives the capability prompt as well, and `POLISH_PROMPT` in place of `FIX_PROMPT` |
| `auditFixComponent()` | Correcting named SEO / accessibility findings | Not streamed either. Receives `AUDIT_FIX_PROMPT`, whose central instruction — *the screen must look exactly the same afterwards* — is the inverse of `POLISH_PROMPT`'s |
| `fitComponent()` | Making a document's pages fit ("Fit to page") | Not streamed. Receives `FIT_PROMPT` and the overflow MEASURED by the export's own reading (`lib/docExport/fit.ts`): pixels per edge and the words outside. Spacing is exactly what it spends, which `AUDIT_FIX_PROMPT` forbids; the answer is measured again and kept only if it fits or comes closer on the same number of pages |

`polishComponent` and `auditFixComponent` are deliberately **siblings** of
`fixComponent`, never variants of it. All three share the transport, the
extraction tail and the caller's write-back conventions, and nothing else,
because each one's central instruction is fatal to the other two. `FIX_PROMPT`
says "fix ONLY the error, do not restyle": right for a crash, and exactly wrong
for a slop finding, which *is* a styling problem — a model told not to restyle
hands the screen back unchanged and burns an iteration. `POLISH_PROMPT` invites
visual change, which is right there and wrong for an accessibility pass, where a
semantics correction returned as a redesign has failed even with every finding
gone. See [SEO and accessibility](../seo-accessibility.md) for the third one's
own loop. In each case the findings are filtered by the caller to those the
policy marks enforceable, so a pass is never spent on a rule Mocky has decided
not to insist on.

All six end on the same expression — `guardMotion(extractCode(content))` — which
is where the complete generated source first exists. That is why the count in
this heading is worth keeping accurate, and why it is worth grepping rather than
trusting: it read "three" until `polishComponent` arrived, "four" until
`auditFixComponent` did, and "five" until `fitComponent`. A post-generation
check hooked onto `generateComponent` alone sees neither an edit, nor a repair,
nor a polish, nor an accessibility correction, nor a fit.

### A screen that behaves

The base prompt's **WORKING PROTOTYPE** section asks for a screen that works
in memory, not only one that looks right: the data lives in React state, every
list and chart is rendered from it, and every number that summarises it — a
count badge, a tab counter, a total, a progress bar — is derived from it rather
than typed. Adding a test ticket therefore appends it to the list *and* moves
the "open tickets" badge; ticking a task moves the progress. The controls the
screen already shows are wired to that state (add, delete, toggle, filter,
sort), and nothing touches the network or browser storage — the preview's
sandbox has an opaque origin, where `localStorage` throws.

Two limits keep it honest. It invents no control the request did not imply, and
read-only surfaces (an article, a marketing hero) stay static; a document's own
rules say paper has one state and win over this one. And an edit that adds
something which changes the data counts wiring the counters to it as part of
the change (`EDIT_RULES`), where "keep everything else identical" would
otherwise have left a hand-written badge behind.

### Editing without a model call

`tryDirectTextReplace()` handles the common case. If the clicked element's
visible text appears **exactly once** verbatim in the source, it is replaced in
place: instant and free.

Zero or several occurrences return `null`, and the caller falls back to a
targeted model edit. This is not name discovery, so it does not violate invariant
I1: it swaps a literal the user is directly looking at.

When a model call is needed, anchoring is **text-first**. The rendered DOM path
(`nth-of-type`) cannot be reliably mapped back to JSX, whereas the element's
exact class string appears verbatim in the JSX and is the strongest anchor. The
selector is passed only as a last-resort hint.

A campaign update is the same idea at the scale of a project
(`src/lib/campaignFacts.ts`): a changed fact is written wherever a piece states
the old value as a plain run of text — found with Babel, never inside a class
name, a key or an import — and only what that cannot reach goes to one targeted
edit (C3).

### Screens the pipeline makes on its own

Two features make screens nobody typed a request for, and both go through
`runNewScreen` rather than a pipeline of their own, so every stage — direction,
pictures, checks — is the one a typed screen gets:

- **Working prototypes** (`pipeline/flowCompanions.ts`): after a generation, the
  new screen's code is read (`readFlow`, Babel) and each route it opens that no
  screen answers becomes a screen, two levels deep at most, Muse and Motion Ultra
  off (V7).
- **Campaigns** (`pipeline/campaign.ts`): one brief, one generation per format,
  each with its own document type and page, told its place in the campaign
  (`campaignSection`). Only the first piece may make a picture; the others reuse
  the project's (C1, C2).

### The Motion guard

`guardMotion()` runs every output through `stripForbiddenMotion()`, a real Babel
AST walk rather than a regular expression. See
[Animations](../muse/animations.md).

---

## 5. Framing the canvas

Before the sandbox, what surrounds it. `src/lib/framing.ts` decides what the
infinite canvas shows, and it lives apart from `Canvas.tsx` because it is
arithmetic — and because the arithmetic was wrong.

**The bug it was extracted to fix.** "Fit all" computed an `{x, y, scale}` once
and left it there, so it framed the project for whatever the container measured
at the instant the button was pressed. Resize the window, open a side panel,
rotate a tablet, and the numbers still described a container that no longer
existed. The button looked like it worked and then quietly stopped agreeing with
the screen, with nothing to click to find out why.

### Keeping the intent, never the result

The fix is a type:

```ts
export type Framing = { kind: 'all' } | { kind: 'screen'; id: string } | null
```

What the view is framed **on**, not the numbers that framing produced. The
numbers can then be recomputed from scratch every time the container changes
size, which is the only thing that makes the answer stay true.

`null` is the third value and the most important one. Any manual pan or zoom
clears the framing, because re-imposing ours on the next resize would be the
very same bug, aimed this time at the person who had just corrected it by hand.

### The observer watches the container, not the contents

`Canvas.tsx` observes the **container** element with a `ResizeObserver`, and
`screens` is deliberately not a trigger. Dragging a frame changes the bounding
box, and re-fitting mid-drag would pull the board out from under the pointer.
Only the question's container is allowed to invalidate the answer — which
catches more than the window: a side panel opening, browser chrome appearing on
a tablet, the phone/desktop switch.

The observer's first callback is ignored on purpose. `ResizeObserver` fires once
on `observe()`, before anything has actually resized, and re-framing there would
override the caller's own first framing.

### Two ceilings, and why they differ

| Constant | Value | Why |
|---|---|---|
| `FIT_MAX_SCALE` | 1 | A board blown up past life size is no longer showing you an arrangement |
| `FOCUS_MAX_SCALE` | 0.9 | One framed screen keeps a visible edge instead of bleeding off the container |
| `MAX_SCALE` | 1.5 | Neither of the above: this is the ceiling the wheel and the +/− buttons obey |

### `contentBox()` — the column that hangs off the side

The card column beside a frame — the Muse picture, the attached media — is drawn
**outside** the frame's box, so bounding the project on `x + w` framed it with
every card sliced down the middle. (A DESIGN.md card sat in that column too until
2026-10; the design now shows in the Style panel.) Only screens that actually
draw a card (`imageHash`, `attachedMedia`) are widened; adding the
column's width unconditionally would loosen the fit of a project that has no
cards at all, which is most of them.

`CARD_W = 320` and `CARD_GUTTER = 40` are in **world** units, not screen pixels.
Anything sized against the zoom occupies a footprint that changes with it, and a
neighbour that moves when you zoom out is the one thing an infinite canvas must
not do.

### `latestScreenOf()` sorts on `createdAt`

Not the selection, which moves every time the user clicks anywhere. Not the tail
of the array either: `addScreen` only appends, but nothing promises the order
survives an import or a merge from another device. `createdAt` is the one of the
three that still answers "the last one generated" in all of those cases.

Two controls in the zoom bar expose all of this — `Fit all` and `Zoom to the
latest screen`. Their labels, their icons and what they cost are in
[The interface](../interface.md#the-zoom-bar).

---

## 6. The sandbox

:::hotspots src=../assets/ui/toolbar.webp alt="The project’s tools, in the top bar"
- 2.9,50 **Select**: No mode: a click selects a screen. Switches off whichever mode was on.
- 6.8,50 **Link**: Pick an element in a screen and draw a cable to the screen it should open.
- 10.8,50 **Interact**: Every preview becomes clickable at once.
- 14.7,50 **Modify**: Click an element and describe a change, or edit its text directly.
- 18.7,50 **Annotate**: Snip a region of a screen into the composer as a numbered reference.
- 65.4,50 **Demo**: Plays the prototype, in a device frame. See [Demo mode](../interface.md#demo-mode).
- 76.4,50 **Share**: A link to the selected screen, or the project sent for approval.
- 88.8,50 **Export**: The runnable project as a `.zip`, the selected screen, the media.
- 97.4,50 **Inspector**: Shows or hides the column of panels on the right.
:::

*The ten verbs of a project, in bar order: Link, Modify, Interact, Annotate, Frame, System, Audit, Demo, Export, Video. The first four act through the sandboxed preview; the last six act around it. The screenshot predates two of them — Audit, which sits between System and Demo, and Video, which closes the row — so eight verbs are visible here, not ten.*

`Link`, `System` and `Audit` are **mutually exclusive**, because all three open a
panel into the one slot at `right-4 top-11`. It used to be enforced in the click
handlers, and that is exactly how it broke: each button turned off the ones its
author had in mind, `Audit` cleared `System` and neither cleared `Link` mode, so
the audit report and the Links list were painted on top of each other with no
z-index to settle which won and the controls underneath stopped being clickable.
`src/lib/rightSlot.ts` now holds a **single value** naming the occupant — two
open panels is a state the type cannot express — and a fourth panel arriving
cannot forget a clear nobody wrote. It is the kind of detail a legend should
carry, because nothing on screen explains why turning one on turns another off.
Every control in that toolbar is documented, with its exact label and what it
costs, in [The interface](../interface.md#the-project-toolbar).

`src/components/Preview.tsx` builds a self-contained HTML document and injects it
as `srcDoc`.

### The iframe

```html
<iframe sandbox="allow-scripts" srcDoc={srcDoc} />
```

`allow-scripts` and nothing else. Without `allow-same-origin` the origin is
opaque: no `localStorage`, no cookies, no access to the parent DOM. Blob URLs are
same-origin relative to that opaque origin, so the compiled module runs without
CORS. This is [invariant I2](invariants.md).

A test reads the source file and requires **exact equality** of the attribute,
not a substring match. `"allow-scripts allow-same-origin"` contains
`"allow-scripts"`, so an `includes` check would have passed while the frame ran
model-generated code with Mocky's own origin.

### The Content-Security-Policy

`allow-scripts` alone restricts nothing outbound. A generated component could
call `fetch()`, `sendBeacon()` or `new Image().src = …` against any host, from
the user's IP, on every render.

```
default-src 'none'
script-src  <parent origin> 'unsafe-inline' 'unsafe-eval' blob:
style-src   <parent origin> 'unsafe-inline'
img-src     * data: blob:
font-src    * data:
connect-src 'none'
form-action 'none'
frame-src   'none'
object-src  'none'
base-uri    'none'
```

`'self'` would be a trap. The document has no origin of its own, so `'self'`
serialises to `"null"` and would block React, Babel and Tailwind. The parent's
origin is named explicitly instead.

`img-src` stays permissive on purpose. A remote image is a weak tracking vector,
but it is also how a mockup shows a photo, and models legitimately emit picture
URLs.

`'unsafe-inline'` and `'unsafe-eval'` are unavoidable: the whole point of the
document is to run code compiled at runtime.

### What the document loads

React, ReactDOM and Tailwind first, then the capability tags, then Babel — all
from `/vendor/`.

Every file is hash-pinned in `public/vendor/VENDOR.md` and verified by
`npm run check:vendor`, which runs in CI. Previews therefore work **offline**,
and a CDN compromise cannot reach them.

No tag carries `crossorigin`. Since the origin is null, that attribute would turn
every script into a CORS request with `Origin: null`, which the server does not
handle, so the script would fail to load.

### The compilation path

1. The source is base64-encoded into a `<script type="text/plain">`. This removes
   every character that could break the HTML or the template: backticks, `${`,
   quotes, newlines, `</script>`.
2. The prelude is encoded the same way, when there is one.
3. `Babel.transform(prelude + '\n' + source, { presets: [['react', { runtime: 'classic' }]] })`
   runs **inside the iframe**.
4. The result executes through a `blob:` URL, which gives real error positions.
5. The component mounts inside a React error boundary.

The boundary is necessary because `createRoot` renders **asynchronously**. A
render error is thrown after the synchronous `try/catch` has already returned, so
it would escape to `window.onerror` as an opaque "Script error." — the module
comes from a `blob:null` origin.

The boundary catches it with the real message and the component stack, and posts
it to the parent. That feeds both the error box and `fixComponent`. It only ever
fires on real errors, which is
[invariant I5](invariants.md).

React error #130 is rewritten before being reported, because its minified message
teaches nothing:

> Element type is invalid (React #130): a component or icon you rendered is
> undefined — likely a missing or misspelled name.

### The interaction bridge

A small script inside the frame talks to the parent over `postMessage`.

| Message | Direction | Purpose |
|---|---|---|
| `pick` mode | Parent → frame | Highlight the hovered element. On click, report a CSS selector, the visible text, the tag and the class string |
| `demo` mode | Parent → frame | Given a list of `{selector, target}` pairs, a click asks the parent to navigate |
| `ok` | Frame → parent | The component mounted successfully |
| `error` | Frame → parent | A compile or runtime error, with its real message |
| `size` | Frame → parent | The rendered content height |

In pick mode the selection is exact for *Modify*, and walks up to the nearest
interactive ancestor for *Link*.

Identity comes from **the sending window**, never from a field inside the
message. `frameId` is written in clear into every `srcDoc`, so one preview could
read another's id out of the DOM and forge messages on its behalf. And `e.origin`
is the useless string `"null"` for every sandboxed frame.

```js
if (e.source !== iframeRef.current?.contentWindow) return   // in the parent
if (e.source !== window.parent) return                      // in the frame
```

Symmetrically, a frame may only report a pick while pick mode is actually on, and
may only request navigation while it has demo links. Without those checks a
rendered component could drive the parent's UI at will.

### Keeping the mockup inside its own document

A sandboxed frame is always allowed to navigate **itself**. An `<a href="/">`, a
submitted form, a `location.assign()` — any of them make the frame drop the
`srcDoc` and load Mocky's own `index.html`. Because its origin is opaque, every
module script of the app then fails CORS: a white screen, a console full of
errors, and the screen the user just generated is gone.

Four guards, in depth:

1. **`window.open` is neutralised** before any generated code runs.
   `window.location` is deliberately untouched: it is a non-configurable
   accessor, so redefining it throws and would take the whole bridge down.
2. **A capturing click handler cancels every `<a href>` and `<area href>`**,
   fragments included. A `srcdoc` document inherits the *parent's* URL as its
   base, so `#pricing` resolves to `http://localhost:8787/#pricing` — a different
   document. The scroll a fragment was meant to perform is done by hand with
   `scrollIntoView`, so in-page anchors still behave like anchors.
3. **Form submissions are cancelled.** A `<form>` with no `action` posts to the
   document URL, which is Mocky's own page.
4. **The parent counts the frame's `load` events.** The first load is the
   `srcDoc`; any later one means the frame went elsewhere. The parent then
   re-assigns `srcdoc`, an attribute it owns whatever the frame's origin, and
   shows a "links are inert" notice for three seconds.

### Timing

The `srcDoc` is rebuilt with a **500 ms debounce**, so a token stream does not
rebuild the iframe on every character.

A **20 second timeout** prevents waiting forever if no message arrives.

During generation, errors are ignored because the code is incomplete by
construction. An error whose source code has changed since the `srcDoc` was built
is discarded as stale.

### Capture: the exception that no longer is

`src/lib/capture.ts` used to run the model's code in a **same-origin** iframe for
as long as a thumbnail or an export took, and thumbnails are automatic. That code
could read the provider key out of `localStorage` and reach into
`window.parent`. It no longer can.

The reason was html2canvas: it has to read the document it photographs, and it
clones that document into an iframe of its own, so a sandbox without
`allow-same-origin` gave every descendant a **fresh** opaque origin and the frame
could not read its own clone. It failed with "Blocked a frame with origin null
from accessing a cross-origin frame", on the default path and with
`foreignObjectRendering` alike. snapdom, which needs no such access, was shipped
once and reverted: it scales far worse with node count (4× html2canvas at 6,400
nodes, and widening), and a capture holds the tab's main thread.

So the capture is two frames, and neither has both flags:

| Frame | `sandbox` | What happens in it |
|---|---|---|
| Live | `allow-scripts` | The model's code runs, as in a preview: opaque origin, no storage, no cookies, no parent. Once settled it posts its DOM and CSSOM, and is destroyed |
| Still | `allow-same-origin` | That serialised page, scrubbed (`lib/stillCopy.ts`). Nothing can run in it. html2canvas reads it from Mocky's own window, and the exports walk it page by page |

Three consequences worth knowing:

- **What the live frame sends is treated as hostile.** Scripts, event handlers,
  frames and `<base>` are dropped, and an address survives only if it is a `data:`
  picture, an in-page fragment, a link, or one of Mocky's own files. "Same origin"
  is not enough, because html2canvas loads pictures from Mocky's realm with the
  session cookie and no CSP: `<img src="/api/…">` would otherwise be a
  credentialed GET on any route a model cares to name.
- **A picture from another site stays named, and does not load.** The export
  reports those by host. The copy's CSP refuses them, html2canvas is called with
  `useCORS: false, allowTaint: false` so it skips them, and the native rasteriser
  does not fetch them (`inlinePolicy`).
- **No second origin is involved**, which is what the code comment here used to
  plan. A second port would not have kept cookies apart, since cookies are not
  scoped by port, and the exports reach the frame's DOM from the parent, which any
  cross-origin frame forbids. A single-port deployment therefore needs nothing.

The flags are pinned by `tests/preview-sandbox.test.js`. What they actually do is
`tests/capture-isolation-e2e.test.js`: a screen that tries to steal, captured in a
real browser by the real `capture.ts`.

---

## 7. One dialect for every model

Mocky always speaks the Ollama dialect internally: `POST /api/chat`, with
`options`, `num_ctx`, `num_predict`, `format`, and NDJSON streaming.

`server/text/dialect.js` translates to and from OpenAI-compatible APIs: request
shape, `response_format`, vision attachments as `image_url`, and SSE to NDJSON.
Generation, the planner and Muse are therefore vendor-agnostic, with no second
code path.

### A model that thinks instead of answering

Switching to a reasoning model produced generation after generation with
nothing in them, and one message: "the model returned an empty response". Three
different things hide behind that sentence, and the translator used to drop the
evidence for all three — it read `content` and nothing else.

A reasoning model answers on two channels, `reasoning` (or `reasoning_content`,
or a structured `reasoning_details`, depending on the vendor) and `content`.
Mocky wants the second and must never mistake the first for it: a component
extracted from a chain of thought is not a component. So the thinking is
COUNTED and never forwarded, a refusal the provider put in the body of a 200
(no credit for that model, a rate limit, an upstream that declined) is quoted
rather than swallowed, and the browser turns the fact into a sentence someone
can act on — `emptyAnswer` in `generate.ts`.

Then the cause itself. One real run spent **110 220 characters on thinking** and
wrote no code, while `max_tokens: 16384` bounded nothing: that vendor does not
count reasoning against it. `reasoning` is OpenRouter's own parameter for
exactly this — it normalises a thinking budget across the vendors behind it and
ignores it for models that cannot reason — so `buildUpstream` adds
`reasoning: { effort: 'low' }` **when the target host is OpenRouter, and
nowhere else**: `api.openai.com` answers 400 to a body key it does not know, and
a blind parameter would break every OpenAI, Groq and Together user to fix one
OpenRouter user. "low" rather than "none", because the models worth using do
think — what is refused is thinking without end.

The proxy lives in two places that share the same module: a Vite middleware in
development, and `app.use('/__provider', …)` in Express for production.

Three protections apply.

**An allowlist of subpaths.** `/api/chat` and `/api/tags`, nothing else.

**An SSRF guard.** `assertSafeTargetResolved()` accepts http and https only,
rejects `localhost`, private ranges, link-local addresses and
`169.254.169.254` — then **resolves the hostname in DNS and re-checks every
returned address**. Without that second step, a hostname the caller controls
(`evil.test` → A 127.0.0.1) walked past the string tests untouched. IPv4-mapped
IPv6 forms are covered explicitly, in both spellings: `::ffff:127.0.0.1` and its
hexadecimal twin `::ffff:7f00:1`.

**A bounded body.** `readRawBody()` stops at 25 MB. Unbounded, it accumulated
whatever the client sent and then called `Buffer.concat` inside the `end`
listener. A body past `buffer.constants.MAX_LENGTH` threw outside any promise
chain and, with no `uncaughtException` handler, took the whole server down.

An **administrator-configured** target deliberately bypasses the SSRF guard.
Pointing at a local model — Ollama, LM Studio or vLLM on `127.0.0.1` — is a
supported setup, and only an administrator can set it. The guard stays fully in
force for any URL that came from a browser.

When an instance provider is configured, `/__provider` **requires a session**.
The request spends the host's credits, so it must belong to someone. With no
instance provider, the caller supplies its own key and the "your key never leaves
your browser" mode is preserved.

### A schema refused, an answer too slow

Two failures sent a generation back to the composer with nothing on the canvas,
on a provider nobody had changed.

**A structured call refused.** The planner, the photo judge, Muse and the Motion
Ultra storyboard ask for JSON with a schema (`format`, translated to
`response_format`). Anthropic's OpenAI-compatible layer documents
`response_format` as ignored, yet on a real instance these calls, and only
these, answered 400. So `closedSchema` sends `api.anthropic.com` the shape
Claude's structured outputs accept (every object closed with
`additionalProperties: false`, no numeric, length or array-size bound), and for
any OpenAI-dialect provider that still answers 400 to a body carrying a schema,
the proxy (and `museChat`) asks **once** more without it: the answer then comes
in prose or a fence, which every reader of those calls already salvages by its
outermost braces.

**A call longer than the reverse proxy waits.** Cloudflare closes a request whose
origin has sent nothing for 100 s (a 524), and a long generation behind it was
cut while the provider was still working. After `LATE_COMMIT_MS` (45 s) with no
answer, the proxy commits a 200 and writes a filler — a blank line for NDJSON,
a space for JSON, both of which the readers skip — every `KEEPALIVE_MS` of
silence. An error that arrives after that commit can no longer be a status, so
it travels in the body as `{error, done: true}`, which `chat()` already reads.

**A screen cut by its own thinking.** From the Claude 5 generation on, a Claude
model thinks by default (Sonnet 5.5 at effort `high`), the compatible layer
ignores `reasoning_effort`, and the thinking counts against `max_tokens`. The
16 384 tokens a generation asks for were sized for the code, so a page with Muse
and Motion Ultra came back "incomplete: the model reached its token limit". The
Anthropic row now ADDS 48 000 tokens of room for thinking to every call's own
budget (`thinkingRoom`), bounded by the 128K every current Claude model accepts.
A higher ceiling costs nothing unused: the effort decides how long the model
thinks, the ceiling only where it is stopped. Models up to 4.6 are left alone:
they do not think unless asked, and some refuse more than 64K.

---

## 8. Persistence

### In the browser

| `localStorage` key | Contents |
|---|---|
| `mocky.projects.v1` | Nothing any more: the projects live on the server (I11). A copy an older Mocky left is read once at sign-in, merged, and removed once the server holds it |
| `mocky.design.v1` | The global `DESIGN.md` and its toggle — the fallback for a project that has no direction of its own |
| `mocky.settings.v1` | Provider, base URL, **API key**, planner on or off |
| `mocky.muse.v1` | Muse configuration: on/off (on by default; `rev` reads a config saved before that as on, once), inspiration URLs, how many pictures to create, video, the chosen clip |
| `mocky.folders.v1` | The project folders, synced with the projects |

### On the server

One file per user, `server/data/data-<uuid>.json`, holding serialised `projects`
and `design` plus an `updatedAt` timestamp. Two routes: `GET /api/data` and
`PUT /api/data`.

Syncing is **deferred and observable**. `scheduleSync()` marks state dirty, and a
`idle | syncing | failed` state is broadcast to subscribers so a failure is
visible in the UI. Previously a sync that gave up after thirty seconds of retries
was visible to nobody, not even the console.

Reconciliation compares `updatedAt` on both sides instead of assuming the server
is fresher, which used to overwrite local work. The merge in `src/lib/merge.ts`
uses tombstones with a TTL, so a deletion on one device does not come back from
another.

The server applies the same merge on every `PUT /api/data` instead of replacing
the file (`server/merge.js`, a hand-kept mirror held to the browser's by a
corpus test). It used to overwrite, which was safe while the browser was the
only writer; with a second device open, or the MCP runner writing a screen, a
push from a tab that had never heard of a project erased it. The answer carries
`merged: true` when the server kept something the sender lacked, and the tab
reads it back.

The account's other tabs hear about a write as it happens: `GET /api/data/events`
is a Server-Sent Events stream per tab (`server/data-events.js`) that carries
the name `data-changed` and never any content. A tab then reads `GET /api/data`
itself and merges the result into its state, so a screen it is generating survives a copy that has not heard
of it yet. The writing tab is not told about its own write (`x-mocky-tab`).

Screens are united, not only projects: the newer copy of a project wins, and
keeps every screen of the other copy it has never heard of — unless either copy
says that screen was deleted (`removedScreens`, tombstones with the same TTL).
Before, the merge was per project, and the runner adding a screen to a project
a tab was editing lost one of the two screens. Every other field is still the
newer copy's.

### The server store

| Path under `server/data/` | Contents |
|---|---|
| `users.json` | Accounts: scrypt salt and hash, role, `dashySub` |
| `sessions.json` | Token → `{ u: userId, t: timestamp, c: opened, ua: "Firefox 131 · Windows", ip }` — the device is a summary, never the header. Only a hash of the token ever reaches the admin dashboard (D2) |
| `config.json` | `{ allowRegistration, maintenance, announcement }` — the second is `{ on, message, since }`, and it travels with a migration, which is why an imported instance boots read-only; the third is the administrator's banner, `{ id, message, tone, createdAt, startsAt, expiresAt }` — its dates in the text are `{{datetime:ISO}}` instants, written out by each browser in its own zone |
| `destinations.json` | The applications each account sends its exports to: WebDAV folders and webhooks, **passwords and tokens included** |
| `calendy.json`, `sprixy.json` | Each account's link to Calendy and to Sprixy, **tokens included** — Sprixy's is read-only |
| `decision-config.json` | The decision model's providers, secrets included |
| `templates/`, `blocks/`, `creations/`, `thumbs/` | Per account: the saved templates and blocks, what a model made and a review kept, the screens' small pictures |
| `audit.jsonl` | Admin → Audit log: one JSON object per line, the last 2,000. Sign-ins, accounts, sessions, settings (field NAMES only), maintenance, announcements, migrations. The one dashboard store on disk (D4) |
| `sso-jti.json` | Consumed SSO token ids, pruned after 10 minutes |
| `data-<uuid>.json` | One user's projects and design — a campaign's brief and facts included (`Project.campaign`) |
| `versions/<account>/index.json`, `…/blobs/<hash>` | Saved versions of projects and screens: the index per account, code and designs content-addressed so a version that changed one screen costs one screen. Counted by the disk budget, never in the projects blob (V3) |
| `reviews.json` | Approval rounds: the link's token, the version it shows, the client's comments and decisions. A round reads a VERSION, never the live project (V4) |
| `avatars/<userId>` | One file per account that uploaded a picture. Counted as `bytes.avatar` in the usage report |
| `text-config.json` | Administrator-configured text providers, including secrets |
| `images-config.json` | Image providers and scroll-sequence video settings, including secrets |
| `video-config.json` | Video **export** settings: the master switch, the access mode and its allowlist, the worker URL, and the Remotion licence key in clear — hence mode `0600`, and hence `publicView()` turning it into a `hasLicenseKey` boolean before anything leaves the server |
| `muse-cache.json` | Distillations, 7-day TTL, text only |
| `image-library.json` | Image library metadata — including `owners`, the account ids that put each file there, **capped at 20** |
| `image-library/<hash>` | The image bytes |
| `video-library/` | Scroll sequences: clip, frames and poster. Its metadata carries `owners` under the same cap |
| `video-exports.json` | Exported films: bytes, container, scene count, duration — and `owners` under the same cap. Never the timeline, which carries somebody's overlay text |
| `video-exports/<hash>.mp4\|.webm` | The finished film, whole. A different directory from `video-library/` on purpose: that one holds *scroll sequences*, cut into stills by ffmpeg, and every consumer of its `list()` expects frames a film does not have |
| `video-jobs.json` | The render queue's journal: the newest 50 finished jobs, plus whatever is live. A job found mid-flight at boot is marked failed, never resumed |
| `mcp-config.json` | Admin → Assistants (MCP): the switch, who may connect, accepted clients, token lifetimes, the daily quota, whether assistant keys are allowed |
| `mcp-prefs.json` | Each person's default engine for designs asked for by an assistant (phase 4) |
| `mcp-oauth.json` | Registered clients and connections, tokens stored **by hash** (X3), mode `0600`. Never travels with a migration |
| `mcp-keys.json` | Assistant keys: account, name, level, dates, and the key **by hash** only (X8), mode `0600`. Never travels with a migration |
| `mcp-jobs.json`, `mcp-shots/` | The runner's recent jobs and the pictures it took: the last 200, a week at most |
| `.migration/` | A migration's own state on the NEW server: `staging/` (the files pulled so far), `staged.json` (their hashes, so a pass resumes), `report.json` (the last import, for *Check integrity*) and `previous-<time>/` (what the data directory held before the swap — moved, never deleted). Never listed by a manifest itself |

Files holding secrets are written with mode `0600`. The default `0644` left them
readable by every other account on the machine.

The cap on `owners` is the same one `tags` and `projects` carry beside it, for
the same reason: these indexes are re-serialised **whole** on every write, so
nothing inside them may grow without a ceiling.

---

## 9. HTTP surface

| Method and route | Auth | Purpose |
|---|---|---|
| `GET /api/health` | — | `dataWritable` and `frontendBuilt`; `503` with a `detail` naming what is wrong |
| `GET /api/config` | — | Registration open?, setup mode, SSO, instance model (no secrets) |
| `POST /api/register`, `/api/login` | rate-limited | The first account becomes administrator |
| `POST /api/logout`, `GET /api/me` | cookie | `/api/me` answers `200 { user: null }`, not `401` |
| `POST /api/presence` | session | A tab's heartbeat — or its goodbye, as a beacon. `204`; not counted as activity, allowed during maintenance (D5) |
| `POST /api/account/password` | session, rate-limited | Revokes every session and issues a fresh one |
| `GET /sso/dashy/callback` | rate-limited | Verifies the HS256 token, finds or creates the account |
| `GET`/`PUT` `/api/admin/config`, `/users`, `…/password`, `DELETE /users/:id` | admin | Instance and user management |
| `GET /api/admin/usage` | admin | Projects and disk per account. Its own route because it parses every projects blob and walks a directory per scroll sequence; answers `200` with an `error` field rather than a status, so a failed report never breaks the Admin screen |
| `GET`/`PUT` `/api/admin/text/config`, `POST /api/admin/text/test` | admin | The test sends a real request |
| `GET`/`PUT` `/api/admin/images/config`, `POST /api/admin/images/test` | admin | The test generates a real image, not stored |
| `POST /api/text/vision` | session | Probes the model's vision support. **Goes through the SSRF guard** |
| `GET`/`PUT` `/api/data` | session | The user's projects and design |
| `GET`/`POST` `/api/versions`, `GET`/`PATCH`/`DELETE` `/api/versions/:id`, `DELETE /api/versions?projectId&branch` | session | Versions and branches. An id from another account is `404` like an unknown one (V2); a version a live approval link shows cannot be deleted (`409`) |
| `POST /api/reviews`, `GET /api/reviews`, `/status`, `POST …/:token/comments`, `/seen`, `/close`, `PATCH …/comments/:id`, `DELETE …/:token` | session | The owner's side of an approval round |
| `GET /api/review/:token`, `POST …/comments` (30/min), `…/decision` (10/min) | **the link**, no account | The client's side: one round, its version's screens through the `publicScreen` whitelist (V5) |
| `GET /api/mcp/status` | session | State of every declared MCP server |
| `POST /api/muse/dossier` | session | Discover → Distill → Dossier |
| `POST /mcp` | bearer: an OAuth token, or an assistant key (`mocky_ak_…`, X8) | The MCP server: JSON-RPC, stateless. **404 while it is off**, like the OAuth routes and `/mcp-shot` (X1). A read key reaches only the read tools (X9) |
| `/.well-known/oauth-*`, `/register`, `/authorize`, `/token`, `/revoke` | — | OAuth 2.1 for assistants, from `@modelcontextprotocol/sdk` |
| `GET`/`POST /api/connect/:id` | session | The consent page's question and its answer |
| `GET`/`DELETE /api/account/mcp-connections` | session | Settings → Connected assistants: connections, and the account's keys without their value |
| `POST /api/account/mcp-keys`, `DELETE /api/account/mcp-keys/:id` | session (+ password to create) | A person makes and revokes their own assistant keys. The `201` of a creation is the only answer that carries a key |
| `PUT /api/account/mcp-prefs` | session | Who writes this account's designs: `409` for an engine the administrator did not allow |
| `GET /mcp-shot/:file` | signed link | A runner picture, for an assistant that shows no tool image. Valid a day, and not after a restart |
| `/api/admin/mcp/*` | admin | Settings, connections, assistant keys (to see and revoke, never to create), *Check the runner*, *Run the try* |
| `POST /api/muse/audit` | session | The judged half of the SEO/accessibility report. `400` only when `code` is missing; **`200` with an empty list and a notice when there is no model** |
| `POST /api/muse/quality` | session | `{ code, hasDirection, critique }` in, one report out. `400` only when `code` is missing; **`200` even with no model configured** — see below |
| `POST /api/capture/native`, `/api/capture/visit` | session, one at a time per account | The runner's Chromium on a screen: the thumbnail of a Libre screen, and the scrolled visit Polish looks at. `503` without a Chromium, and the browser does without |
| `GET`/`POST` `/api/destinations`, `DELETE …/:id`, `POST …/:id/send` | session; `POST` 20/min | The applications an export is sent to, and the sending. Through the SSRF guard, no redirect |
| `PUT /api/account/text-model` | session | The model picked among those an administrator offers |
| `GET /api/images/cutout/status`, `POST /api/images/cutout` | session, the generated-images list | A picture cut out of its background. The bytes come back; the browser files them as an upload |
| `POST /api/images/generate`, `/upload` | session, 30/min | Generation is the expensive verb |
| `GET /api/images/library`, `/library.zip`, `POST /:hash/favorite`, `DELETE /:hash` | session | Library management |
| `POST /api/images/:hash/confirm` | session, owner | Clears the `pending` mark on an image the multi-step variant flow produced. One-way and idempotent: there is no un-confirm, because "nobody has looked at this yet" is a fact about the past |
| `GET /api/images/:hash` | **public** | See below |
| `POST /api/videos/generate` (6/min), `/upload` (20/min) | session | Different ceilings: generating costs money, uploading costs disk |
| `GET /api/videos/library`, `/:hash/meta`, `DELETE /:hash` | session | Sequence management |
| `GET /api/videos/:hash/poster.jpg`, `/:hash/f/:n.jpg` | **public** | See below |
| `GET /api/video/status` | session | Video **export** — note the singular. Access, worker health, and the schema bounds the panel quotes |
| `POST /api/video/compose` (12/min) | session | The one model call in the feature. It COMPOSES a film — a ground and one to eight typed blocks per scene, out of closed enums — or fills in one of the five ready-made compositions when a caller names one, over images **the user has already selected**: it chooses the film, it never chooses the pictures. An `imageId` from outside the selection is refused, never substituted; a document the schema rejects is refused whole rather than repaired; a composition that needs a picture, asked for with nothing selected, is refused with a notice naming `titles`. An empty selection is therefore a request rather than a mistake. The `theme` travels in the body and is attached **after** the model's document has been validated — a model that wrote its own is refused. Answers **`200` with `timeline: null` and notices** when nothing usable came back — a proposal that did not happen is not a request that failed (Q1). `409` when the selection still holds an image nobody confirmed: the same guard as `/render`, checked here too so a discard cannot become scene four |
| `POST /api/video/free/compose`, `/free/render`, `/cinema/compose` | session | A free scene — a film a model writes, Motion or Motion Ultra — and a page's video background (its pictures in its colours): neither is a timeline |
| `POST /api/video/variants` (6/min) | session | Two to six takes on one library image. Metered like `/api/videos/generate` rather than like `/compose`, because each variant is a provider call. Answers `derived`: with an `edit` image profile the pictures come out of the user's own, without one they are siblings born of the same text — and an interface that showed the two identically would be lying |
| `POST /api/video/render` (6/min) | session | Validates the timeline, then queues. `400` with the issue list, `404` naming absent images, `409` when the selection still holds an image nobody confirmed, `507` when the volume is already full |
| `GET /api/video/jobs/:id` | session | `403`, not `404`, on someone else's job: a job carries the timeline, and a timeline carries their overlay text |
| `GET /api/video/:hash` | session | The finished film. **Never public** — ownership is checked before existence, so an unknown hash and a stranger's answer alike |
| `GET`/`PUT` `/api/admin/video/config`, `GET /api/admin/video/health` | admin | The licence key leaves as `hasLicenseKey`, a boolean |
| `GET /api/admin/dashboard/overview`, `/live` | admin | The dashboard: an hour of samples and events, then Server-Sent Events every 2 s. The stream re-checks the admin on every tick and ends with `event: bye` when that stops being true |
| `GET /api/admin/dashboard/sessions`, `DELETE …/sessions/:id`, `POST …/users/:id/signout` | admin | Sessions by hash of their token (D2). Your own session is refused (`400`) — sign out instead |
| `GET /api/admin/dashboard/audit`, `PUT`/`DELETE …/announcement` | admin | The audit log, newest first, by group; the announcement, published through `GET /api/config` once its `startsAt` has passed — the dashboard sees it `scheduled` before that |
| `GET`/`PUT` `/api/admin/maintenance` | admin | Read-only mode. While on, every non-`GET` from a non-admin answers `503 { code: 'maintenance' }`, sign-in and sign-out excepted — see `server/maintenance.js` |
| `GET`/`POST`/`DELETE` `/api/admin/migration/source` | admin; `POST` re-asks the password | The pairing code of the OLD server. Shown once, held in memory only, 24 h |
| `GET /api/admin/migration/import`, `POST …/connect`, `…/pass`, `…/cancel`, `…/disconnect`, `…/verify`, `…/finalize` | admin; `finalize` re-asks the password | The NEW server's side: check, pull, swap, restart. `connect` fetches an admin-typed URL — the fourth SSRF bypass |
| `GET /api/migration/manifest`, `/api/migration/file` | **pairing signature**, no session | The only two routes the old server exposes to the new one. `401` whenever no code is active; every body is sealed with AES-256-GCM under the code |
| `POST /api/admin/video/benchmark` | admin | Renders three reference films through the worker, inside the queue's exclusive slot, and reports what each render level costs on this machine. `409` while a user's render holds the slot |
| `ALL /__provider/api/chat`, `/api/tags` | session **if** an instance model is configured | Proxy and dialect translation |

### Why image and frame bytes are public

This is deliberate and load-bearing.

Preview iframes are sandboxed **without** `allow-same-origin`, so their origin is
opaque and their subresource requests carry **no SameSite cookie**. An
authenticated `/:hash` route would blank out every image in every mockup.

An exported ZIP also references these URLs from a machine with no session.

**The URL is the capability**: a 64-character hexadecimal SHA-256 of the content,
which cannot be guessed and is only ever handed out by an authenticated listing.
The pattern is exact — `PUBLIC_IMAGE_PATH = /^\/[a-f0-9]{64}$/` — so listing,
generating and deleting all stay behind a session.

The guard is attached to the **subpaths** the routers serve, not to the `/api`
mount. Mounted on `/api`, it ran for every later `/api/*` route too, which
silently put the public bytes behind authentication.

### Why `owners` never reaches a browser

The other half of the same question. `server/images/routes.js` and
`server/videos/routes.js` both strip `owners` from every listing before it
leaves the server, and that is a privacy decision rather than a tidiness one.

The media libraries are **instance-wide**: every signed-in user lists every
image. Left in the payload, an ordinary account learns its own id from the
`meta` of its first upload, subtracts its own images from the list, and now
holds the global library partitioned by author — who produced how much, and
which prompts belong together. That is exactly why `publicUser()` in
`server/index.js` omits `id`, and why only `GET /api/admin/users` ever
publishes one.

It costs the feature nothing: nothing under `src/` reads `owners`. The usage
report consumes it server-side, through `collectUsage`, which reads the library
object directly.

### Why the quality check answers 200 with no model

The route is session-gated like the rest of Muse — `app.use('/api/muse',
requireUser)` — and it refuses a request in exactly one case: no `code` to look
at, which is a `400`. An absent model is not that case.

A report has two halves. The deterministic rules need nothing but the source; the
judged pass needs a model. Credentials follow the dossier route exactly — an
administrator-configured provider wins, otherwise the browser's own headers, the
same ones `/__provider` reads. With no credentials the first half still runs and
the second reports itself unavailable, so there is a real answer to return: the
findings that were found, an audit that says which dimensions were actually
looked at, and a notice naming what did not run. A `4xx` would instead say "this
screen could not be checked", which is untrue, and the browser would raise it as
a failure over a screen that had generated perfectly well. Degrade, never fail —
[invariant Q1](invariants.md).

---

## 10. Export

`src/lib/export/project.ts` assembles a runnable **Vite + React + Tailwind**
project from the screens, with three targets.

| Target | Contents |
|---|---|
| `plain` | Tailwind plus Mocky's UI packs, vendored into the project |
| `shadcn` | The above, plus `components.json`, the standard `cn()` and the shadcn Tailwind theme, so `npx shadcn add …` inherits the brand through `globals.css` |
| `daisyui` | Tailwind plus the daisyUI plugin |

The JSX-to-ESM rewrite in `export/rewrite.ts` goes through Babel, never a regular
expression. It first transforms JSX into `React.createElement` so every component
reference becomes an ordinary identifier, then queries the scope.

`export/theme.ts` turns `DESIGN.md` into `globals.css`. Regular expressions are
allowed there because they scan **Markdown prose**, not code — the explicit
exemption in invariant I1.

The ZIP is written by `src/lib/zip.ts`, with no dependency: store method plus
CRC32. The same writer serves the image library's "Download all" and
`npm run backup`.

### Every pack a screen can import, and none it cannot use

`rewrite.ts` builds its import map from the REGISTRY — every snippet-pack export
becomes `@/components/ui/<capability id>` — while `uiFiles()` was a hand-written
list of three. Four packs were therefore imported and never shipped:
`animate`, `scene3d`, `scrollvideo`, `motionfilm`. `<Animated>` is on nearly
every generated screen, so nearly every export failed on a module that was not
there. The list is now DERIVED from `CAPABILITIES` in `project.test.ts`, which
is what stops the next pack repeating it — including a retired one, because a
screen generated before the retirement still imports it.

**The packs ship as the JavaScript they are.** They were written for a browser
with no compiler: `var Icon = {}` then `Icon.Home = …`, a variadic `cn` reading
`arguments`, `window.THREE`. Shipped as `.tsx` they were type-checked, and the
exported project's own `npm run build` — which is `tsc && vite build` — failed on
fifty errors in files nobody had asked TypeScript to read. So each pack is a
`.jsx` with a hand-written `.d.ts` beside it: every export is `React.FC<any>`,
`Icon` is a record of them, `cn` is variadic. TypeScript resolves the module
through the declaration, checks the SCREENS — the files worth checking — and
leaves the vendored JavaScript alone. An export was installed and built to find
this, which is the only way it is ever found.

**three.js follows the screens.** `<Scene3D>` reads `window.THREE`, so the
exported `scene3d.jsx` imports the library and assigns it — but only when a
screen names a scene (`capabilitiesUsedBy`, on the code rather than on
`screen.caps`). 600 KB in every export would be paying for the catalogue instead
of for the screens, and without it the component draws the calm gradient it draws
in a browser with no WebGL.

**Images and films are still Mocky's.** A generated `src="/api/images/…"` or
`"/api/video/…"` resolves only where that server is; the export's README says so
rather than pretending otherwise.

**This is not Motion Ultra**, which shares only the word. That one turns
images from the media library into an `.mp4` on a separate, opt-in Docker service
and never touches a screen — see [Motion Ultra](../video-export.md).

### Documents: PDF, `.pptx` and PNG

A DOCUMENT screen (`Screen.page` set) is exported through a separate path,
`src/lib/docExport/`, entirely in the browser. It starts from one contract,
`src/lib/pageFormats.ts`: the page sizes in CSS px **and** in PDF points, and the
DOM attributes the page kit writes (`data-mocky-doc`, `data-mocky-page`,
`data-mocky-field`). The kit (`capabilities/snippets/Document.ts`, the
`document` pack) gives each `<Page>` its exact size and reports the page count
and any overflow; the export reads the same attributes back, so an attribute
renamed on one side is renamed on both.

`render.ts` renders the document in the capture shell and keeps its inert copy
offscreen (`openSettledDocument`: pictures eager, fonts and images settled, laid out at the
canvas's height), then walks it page by page. `measure.ts` reads each page's
words, fields and links with their boxes — skipping what is visually hidden, and
reporting how far text runs past each edge and which words. Each page is then
rasterised by the browser's own engine through an SVG `foreignObject`
(`nativeRaster.ts`), with html2canvas as the fallback for a page it cannot draw
or a browser that will not read it back.

| Output | Built by | What it keeps |
|---|---|---|
| PDF | `pdf.ts`, with pdf-lib | The page picture — at 500 dpi on paper, twice what the other files use (`PDF_SCALE_FACTOR`), under a per-browser canvas ceiling (`rasterCeiling`: 50 MP, 12 MP on iPhone and iPad) — an invisible text layer so the text stays selectable, and a real AcroForm field for every `<Field>` |
| `.pptx` | `pptx.ts`, hand-written OOXML | The page picture with its text taken out, and every run of text as an editable text box over it |
| PNG | `raster.ts` + `zip.ts` | The page as drawn; a social format at exactly its pixels (scale 1) |

The same measurement drives **Fit to page** (`docExport/fit.ts`): the overflow
is measured before, turned into a findings block in the page's own pixels for
`fitComponent`, and measured again on the answer, which is written back only if
it fits or comes closer on the same number of pages (`fitVerdict`). A pass that
does not render is treated as one that does not fit.

---

## 11. Tests

`npm test` runs Vitest across the repository. Five suites are worth knowing
about, because they read **what actually ships** rather than an abstraction of
it.

**`tests/preview-sandbox.test.js`** locks the preview's security posture by
reading `Preview.tsx` and `capture.ts`: the exact `sandbox` value, the absence of
external tags, the CSP directives, the navigation guard, the behaviour of the
"no animation" mode, and the `postMessage` validation.

It exists because the only test enforcing invariant I3 looked at the
**registry**, and therefore never saw the `<script src="https://…">` tags written
directly into `buildSrcDoc`. Both had drifted to CDNs unnoticed.

**`tests/tokens-contrast.test.js`** reads `src/styles/tokens.css` and checks that
every text-on-background pair clears WCAG AA. Measured on the shipped values
before the fix: `text-slate-500` gave 2.09:1 on the beige theme, and the active
toolbar button measured 1.21:1 — its label was invisible.

**`tests/i18n-parity.test.js`** requires every key to exist in both French and
English, and no component to contain a hard-coded sentence. The interface used to
be bilingual **inside single components**: five components in French, twelve in
English, two mixed.

**`tests/docs-parity.test.js`** does the same for the documentation. Four pairs —
the two READMEs, the design system, ADR 001 and the July audit — must carry the
same number of headings, at the same levels, in the same order; each file points
at its twin with a language switch, and under every heading sits a one-line block
saying why the section is arranged the way it is, in that file's own language and
never the other's. Kept by hand, that convention decays where nobody looks: a
heading translated on one side and forgotten on the other, an ASCII hyphen where
the template has an em dash, an English block pasted into the French file. The
documents were going exactly where the interface had already been — a French
design system, an English ADR, a French audit, an English README, and no way to
tell which reader each was written for.

The same suite also holds the **other** mirror family, the one that carries most
of this documentation: `docs/` in English, `docs/fr/` in French, path for path.
Nothing checked it until it was needed — the four twins above sit side by side
with a language suffix, and the tests written for them never reached a tree
mirrored by directory. So every page here has to exist on both sides, with the
same headings at the same levels, in both directions. Existence is the cheap half
and the half that catches the real mistake: adding a page under `docs/` and
stopping there fails no build and leaves the French sidebar pointing at nothing.

**`tests/video-worker-separation.test.js`** keeps Remotion out of Mocky. It reads
`package.json` for a Remotion package in **any** dependency field — including
`peerDependencies`, the one that looks harmless because it installs nothing and
still puts Remotion in the tree of whoever resolves it — plus the source tree for
an import, `.dockerignore` for the `worker/` exclusion, and `docker-compose.yml`
for the `video-export` profile and the internal network.

It exists because the separation was argued for in four documents and guarded by
none of them, and prose does not fail a build. One `npm install remotion` at the
repository root to "just try the composition locally" and the default image ships
Remotion to every operator who never asked for it — which is a licensing
regression, not a size one, and no later test can un-ship it. The same suite
refuses a queue server or a database driver, because a job runner is exactly the
feature somebody reaches for Redis to build. See
[Motion Ultra](../video-export.md).

Alongside those: `registry.test.ts` for registry invariants at load time,
`ssrf-guard.test.js`, `routes-auth.test.js`,
`server/muse/quality/quality.test.js` for detection, the policy, the judged
catalogue and the audit, `src/lib/quality.test.ts` for the merge of the local
placeholder lint with the server's findings and for the signature progress is
measured on, `src/lib/polish.test.ts` for the correction loop — its four stopping
conditions are exercised with the check and the correction injected, so neither a
provider nor a server is needed — `src/lib/designSpec.test.ts` for the two shapes
a direction can take and for the edits made through the sheet, and the Muse,
images and video suites.

### CI

`.github/workflows/ci.yml` runs `build`, `test`, `check:vendor` and
`npm audit --omit=dev` on Node 22 **and** 24. 22 matches the Dockerfile and the
`.nvmrc`; 24 is the next LTS, kept in the matrix because the two have diverged
before. Node 20 was dropped when the quality pass landed: `impeccable` requires
22.12 or later, and Node 20 left support in April 2026.

It then builds the Docker image, **starts it**, and waits for it to answer.
Building only proved that the Dockerfile parses; starting catches a missing
`COPY`, a broken `CMD`, or an unwritable data directory.

One step checks explicitly that `mocky.mcp.json` made it into the image. It had
gone missing once, and Muse started zero MCP servers while the image still paid
its 300 MB of Chromium.
