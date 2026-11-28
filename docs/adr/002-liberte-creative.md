# ADR 002 — Creative freedom: the wall and the net

:::why
Mocky kept the model inside closed catalogues for good reasons — every one of them a bug that happened — and the same catalogues are now what makes its pages look alike and age. This record says which of those rules protect the account, the keys and the server, and stay; which only protect quality, and may be replaced by guarantees that hold at run time; and in what order that happens. Written before any code, so the trade is decided once and not rediscovered screen by screen.
:::

- **Status:** Accepted — not yet implemented (phases in §6, tracked in `plans/liberte-creative.md`)
- **Date:** 2026-11-28
- **Relates to:** invariants I2, I3, U2, A1–A4, G1, G5; `src/lib/stripMotion.ts`; `snippets/Scene3D.ts`; `lib/creations`; `docs/video-export.md`
- **Driver:** the user, 2026-11-28: Mocky "always hits the same creativity problem", because the internal objects kept "for code safety" are also "what limits it too much and keeps it from being up to date".

## 1. Context

:::why
The ceilings have to be named one by one, because each of them was added for a separate reason and each will be lifted, kept or replaced on its own terms.
:::

Everything a screen can do that moves, is 3D or is drawn passes through a closed catalogue the model **names** and never **describes**:

| Ceiling | Where | Rule that sets it |
|---|---|---|
| Animation | `<Animated preset>`, the `animate` pack | the generation prompt |
| 3D | `<Scene3D preset>` (ten scenes); `stripForbiddenMotion` removes `import … from 'three'` and `motion` | CLAUDE.md, "3D in a generated page" |
| Motion Ultra effects | the `u-*` classes, `<Backdrop>`, no free `<style>` | U2 |
| Diagrams | `<Visual family>`, the model never draws (save the decor) | G1, G5 |
| Picture shapes | `<ShapeFrame>`, 73 shapes | CLAUDE.md, "Pictures in a shape" |
| Films | a validated JSON document, closed blocks, never Remotion code | `docs/video-export.md`, the founding rule |
| What a model adds | creations: deny-by-default check, isolated review | A1–A4 |
| Libraries | only `public/vendor/`, pinned by hash, added by hand | I3 |

What the user saw: pages that look generated, effects that could not be asked for, "PowerPoint" diagrams (since addressed by the visuals plan), films that are poor or covered in text.

## 2. The wall and the net

:::why
A4 already said it for creations — "rules are a net, the sandbox is the wall". Extending it to the whole product is what lets most rules move without moving the ones that keep a stranger out.
:::

**The wall — unchanged.** These rules do not limit creativity; they limit what hostile code can reach.

- **I2**: the preview is an iframe with `allow-scripts` and never `allow-same-origin`; no frame holds both flags, captures included.
- **The srcDoc's CSP**: `connect-src 'none'` (nothing leaves), scripts only from Mocky's origin.
- **I3, its integrity half**: no script from a CDN at render time. Every library is a local file, pinned.
- **M4 / Q5 / A2**: fetched or judged content is data, never an instruction.
- The SSRF guard, X1–X9, D1–D6, F1–F4, I9, I10, M2, V4–V5: accounts, secrets, billing, privacy.
- **No model-written code runs with the server's rights.** This replaces "the model never writes Remotion code": the user chose to reopen films (§4, D6), and they reopen inside a dedicated sandbox in the render worker, under the same wall as the preview, or not at all.

**The net — negotiable, in Libre mode.** Quality and consistency rules. Each exists because of a real bug, so each is **replaced by what protected the same thing**, never just removed:

| Rule | What it protected | What replaces it in Libre |
|---|---|---|
| U2, no `<style>` / `@keyframes` | the three still paths (reduced motion, "Sans animation", the capture shell) | an injected still contract (D2) |
| `<Scene3D>` presets, `stripForbiddenMotion` | the WebGL context budget (~16 per process, the oldest dies silently) | an arbiter inside the frame (D3) |
| html2canvas-only capture | thumbnails and exports | accepted as less faithful first, then native capture (D4) |
| Catalogues of shapes, effects, scenes | consistency, export readers | kept as **suggestions**: the model may use them or write its own |
| I3, its "short catalogue" half | the cost of adding a library by hand | a generated, pinned, licence-checked set behind an import map (D5) |
| A1–A3 for one screen's own code | reuse on nobody's word | the review stays for what is REUSED; a screen's own code runs under I2 like any screen |

## 3. Who gets it

:::why
"On by default" and "an administrator first" pull in two directions; the access list is what reconciles them without a second switch.
:::

- **Libre mode is a project setting, on by default** for the accounts that have access — the user's choice.
- **Access is an administrator's list** (`scopeAllows`, which fails closed): at first, the user's own account only. An administrator is not on it by their role; they add themselves, like any feature in `server/access.js`.
- **An account without access, or a project switched off, takes exactly the path it takes today** — prompt, checks, kit, byte for byte (the promise M1, U1 and V7 already make).

## 4. Decisions

:::why
Each decision names the bug the old rule prevented and the mechanism that prevents it now; a decision that cannot name both is not ready.
:::

### D1 — What the model may write in Libre

:::why
The point of the mode is to stop forbidding the obvious tools; the list says which ones, so a pass downstream knows what to expect.
:::

In a Libre screen the model may write a `<style>` block, `@keyframes`, inline SVG, `<canvas>` drawing, and import by bare name the libraries of D5 (`three`, `motion`, `d3`, `lottie-web`, `roughjs`, `ogl`, `lenis`). `stripForbiddenMotion` does not run on a Libre screen. The kits (`<Animated>`, `<Scene3D>`, `<Visual>`, `<ShapeFrame>`, Ultra's classes) stay available and are presented as shortcuts, not as the only way.

### D2 — The still contract is injected by Mocky

:::why
U2 existed because a hand-written animation honours none of the three still paths; the guarantee moves from the source to the frame, where Mocky — not the model — writes it.
:::

Every Libre frame receives, from Mocky, a stylesheet scoped to `[data-mocky-still]` and to `prefers-reduced-motion` that runs every animation and transition to its end state, a `requestAnimationFrame` that stops on the still paths, paused videos and lotties, and a flag a library can read. The capture and "Sans animation" set the attribute. Tested the way U2's kit is: a page of free keyframes rests at its final frame on all three paths.

### D3 — A WebGL arbiter inside the frame

:::why
The presets were safe because each one asked the canvas for a context; a model-written scene asks nobody, and the browser kills the oldest context in silence.
:::

Mocky wraps `HTMLCanvasElement.prototype.getContext` in every Libre frame: a `webgl`/`webgl2` context is granted only while the parent's grant (`GL_BUDGET`, unchanged) says this screen may hold one, at most one per page, and is released — with a still taken first — when the grant goes, exactly as `<Scene3D>` does today. Code that ignores the arbiter cannot get a context it was not given.

### D4 — Capture: less faithful first, native next

:::why
The user accepted a less faithful thumbnail at first; saying so in the product is what keeps that from reading as a bug.
:::

Phase 1 keeps html2canvas for Libre screens and marks their thumbnails and exports "approximate" when the page uses what it cannot draw (WebGL, filters, blend modes). A later phase takes the picture with a real browser — the MCP runner's Chromium (`screenshot`) — for Libre screens, measured for cost and latency before it becomes the default.

### D5 — Libraries: local, pinned, kept up to date by a weekly job

:::why
I3's integrity half is the wall and stays; its "added by hand" half is what kept the catalogue old, and a script plus a scheduled job is what removes the hand.
:::

- An **import map** in the Libre frame maps bare names to ESM bundles under `/vendor/esm/`, built from exact-version npm packages by `npm run vendor:update`, which recalculates every SHA-256 in `public/vendor/VENDOR.md` (`npm run check:vendor` keeps failing on any mismatch).
- First set, the user's choice: **d3** (ISC), **lottie-web** (MIT), **rough.js** (MIT), **ogl** (Unlicense), **lenis** (MIT), beside three and motion. Each licence is read from the package when it is vendored; anything not GPLv3-compatible is refused by the script, not by review. **GSAP is excluded** (its licence is not free).
- **Kept up to date automatically**, the user's choice: a weekly CI workflow runs `vendor:update`, the tests and the build, and opens a pull request. It never merges; a person does.

### D6 — Films: free scenes, in the worker's sandbox

:::why
The founding rule of films was a security rule as much as a quality one — the render runs on the server. The user chose to reopen it; it reopens where the preview's wall can be rebuilt, and nowhere else.
:::

A film may carry a **free scene**: an HTML page with a `render(t)` the model writes, drawn frame by frame by the HyperFrames engine. It runs only inside an opaque-origin iframe within the worker's page, with `connect-src 'none'`, every request intercepted and refused except the worker's own assets, no secret in that page, and a time budget per frame and per scene. It is never offered to Remotion compositions, never sees the theme as anything but data, and is the last phase.

### D7 — The passes that rewrite a screen

:::why
Polish, Audit fix, Fit, Responsive, `keepLocks` and the edit were written against code that never had a `<style>`; on a Libre screen they must not undo what the mode is for.
:::

On a Libre screen, `quality/policy.js` demotes to advice the rules that flag hand-written motion and effects (as `ULTRA_TREATMENTS` does for Motion Ultra), the fix and fit passes are told the page's own styles are part of its design, and a pass that removes a `<style>` block or an import the screen had is refused like an `ultraLoss`.

## 5. New invariants (series L)

:::why
Each rule below is the replacement for one rule of the net; written as invariants so a later change has to argue with them.
:::

- **L1 — Libre off is byte-identical.** No access, or the setting off: the request, the checks and the kit are the ones of today.
- **L2 — The still contract is Mocky's.** Injected by the frame on every Libre screen, never asked of the model; a free animation rests at its end on the three still paths.
- **L3 — Every library is local, pinned and licence-checked.** I3's integrity half, unchanged; the import map names only `/vendor/esm/` files listed in `VENDOR.md`.
- **L4 — No WebGL context outside the arbiter.**
- **L5 — Model code never runs with the server's rights.** A free film scene runs only in the worker's sandbox (D6).

## 6. Phases

:::why
The first phase has to be small enough to measure: the same briefs generated before and after, compared on screenshots.
:::

| Phase | Content | Done when |
|---|---|---|
| 1 | The Libre setting and its access list; the still contract (D2); free `<style>`, keyframes, SVG, canvas; `stripForbiddenMotion` off on Libre; the passes (D7); "approximate" thumbnails | The briefs of `bench/briefs/` generated with Libre on and off, compared; the still contract tested on three paths |
| 2 | The WebGL arbiter (D3); `three` and `motion` by bare name | A page with a hand-written three.js scene on a canvas of twelve screens loses no context |
| 3 | `vendor:update`, the import map, d3, lottie-web, rough.js, ogl, lenis; the weekly workflow | `check:vendor` green; a weekly PR opens on a version bump |
| 4 | Native capture for Libre screens; post-render measures (overflow, overlap, contrast on pixels) fed to Polish | Thumbnails of WebGL and filter pages match the preview |
| 5 | Creations: one screen's own code without review; reuse keeps A1–A3 | `creations.test.ts` holds both paths |
| 6 | Free film scenes (D6) | A free scene renders with both engines' isolation tested end to end |

## 7. Risks

:::why
Naming the failure modes now is cheaper than discovering them in a thumbnail.
:::

- **Pages less consistent with each other.** The direction still leads (palette, typefaces); Polish becomes the visible net.
- **Thumbnails and exports less faithful** until phase 4 — said in the product.
- **A pass breaks free code it does not recognise** — D7, and a test per pass.
- **A library update breaks pages** — the weekly PR runs the suite; nothing merges unread.
- **A free film scene escapes its sandbox** — the same isolation as the preview, tested end to end before it ships; admin-only.

## 8. Decision log — 2026-11-28

:::why
What was asked and answered, so nobody has to reconstruct it from a conversation.
:::

- The wall/net split: accepted, **with films reopened** — inside a dedicated server sandbox (D6).
- Libre mode: **on by default**, for the accounts on an administrator's list — the user's own account first.
- Capture: **less faithful accepted at first**, native capture in a later phase.
- Libraries first: **d3, lottie-web, rough.js, ogl, lenis**; GSAP excluded.
- Updates: **automatic, weekly**, as a pull request a person merges.
