# kit-lab — the visual bench for snippet packs

A demo screen, rendered in the **real** preview document (`previewDocument` from
`src/components/Preview.tsx`, same CSP, same `sandbox="allow-scripts"`, same
bridge), photographed by a headless Chromium at chosen instants and after
chosen gestures. Needs the Vite dev server already running on :5173
(`npm run dev`); nothing here starts or stops it.

```
scripts/kit-lab/
  index.html + lab.ts   the page: ?demo=<pack-id>/<name>&anim=1&w=1280&h=800[&caps=a,b]
  shoot.mjs             the runner (playwright-core, one browser per call)
  demos/<pack-id>/<name>.jsx   a screen exactly as a model writes it
  demos/_selftest/      animated.jsx, gestures.jsx (every step kind), broken.jsx (must FAIL)
```

## Usage

```bash
# entrances: four instants after the frame said "ok"
node scripts/kit-lab/shoot.mjs animate/hero --out "$OUT" --times 0,200,600,1500
# every 50 ms for a second (ranges: start-end/step)
node scripts/kit-lab/shoot.mjs animate/hero --out "$OUT" --times 0-1000/50
# animations on / "Sans animation" / prefers-reduced-motion, plus the thumbnail still
node scripts/kit-lab/shoot.mjs animate/hero --out "$OUT" --matrix --capture both
# a gesture script (file or inline JSON)
node scripts/kit-lab/shoot.mjs _selftest/animated --out "$OUT" \
  --steps '[{"hover":"#flip"},{"wait":250},{"shot":"mid"},{"wait":700},{"shot":"done"}]'
# a reference: motion.dev example, only the live example, scrolled to it
node scripts/kit-lab/shoot.mjs --url https://motion.dev/examples/react-smooth-tabs --out "$OUT" \
  --clip iframe --settle 2500 --steps '[{"scrollTo":"iframe"},{"wait":500},{"shot":"a"},{"wait":700},{"shot":"b"}]'
```

A human can open the same page: `http://localhost:5173/scripts/kit-lab/index.html?demo=_selftest/animated`.
Exit code: 0 ok, 1 the frame reported an error (compile, render, after a step) or a
step/capture failed, 2 bad arguments or no dev server. Every frame error and
console error/warning is printed (stacks clipped to 8 lines; `--verbose` for all).

## Flags

| flag | meaning |
|---|---|
| `<pack-id>/<name>` … | demo(s) under `demos/`; several → one sub-folder each under `--out` |
| `--out <dir>` | required; created if missing |
| `--w 1280 --h 800` | viewport = frame size (the frame sits at 0,0: PNG pixel = frame pixel) |
| `--dpr 1` | device pixel ratio (2 for crisp references) |
| `--anim 0\|1` | `0` = Preview's "Sans animation" (`stillCss` + `__mockyAnimations=false`) |
| `--reduced` | emulates `prefers-reduced-motion: reduce` (page and frame) |
| `--matrix` | runs the whole script three times: `anim-`, `still-`, `reduced-` prefixes |
| `--times a,b,c` | ms after the frame's "ok" (`0-1000/100` ranges). Default `0,300,1500`, none when `--steps` is given |
| `--steps <file\|json>` | gesture script, run after `--times` (see below) |
| `--capture [full\|thumb\|both]` | the still the app makes: `capture.png` (whole viewport, scale 1), `capture-thumb.png` (the home-page band `THUMB_REGION`, at `captureThumb`'s scale, before its JPEG shrink) |
| `--caps a,b` | capability ids added to `capabilitiesFor([], code)` (forcedOnly packs: `libre`, `visual`…) |
| `--clip <selector>` | each shot is that element only (in the frame, or the page with `--url`) |
| `--prefix p-` | prefix for every file name |
| `--url <url>` | screenshot an external page instead of a demo; `--settle 800` ms after `load` is t=0 |
| `--base http://localhost:5173` | where Vite is |
| `--browser <exe>` / `KIT_LAB_BROWSER` | override the browser (default: headless shell 1243 → chromium-1243 → Edge) |
| `--timeout 30000` | how long to wait for the frame's "ok" |
| `--verbose` | full stacks, every console line, the lab URL |

Files: `t<ms>.png` for `--times`, `<name>.png` for `{"shot"}`, `error.png` when the
frame never became ready. The log prints when each shot really started.

## Steps

A JSON array, one action per object. A **target** is `[x, y]` in frame pixels, a
selector (CSS or Playwright, e.g. `"text=Pricing"`) resolved **inside the frame**
(its centre), or `{"sel": "...", "at": [fx, fy]}` (a point as fractions of its box).
With `--url`, selectors resolve in the page; add `"frame": "<iframe selector>"` to
resolve inside one.

| step | does |
|---|---|
| `{"hover": T}` / `{"move": T, "ms": 300}` | pointer glides there in real time (one event per 16 ms) |
| `{"click": T}` `{"dblclick": T}` | glide, then click (`"button": "right"`) |
| `{"pointerdown": T\|true}` `{"pointerup": T\|true}` | press / release, optionally after gliding to T |
| `{"drag": {"from": T, "to": T, "ms": 400, "hold": 0}}` | press, glide in real time, `hold` ms still (kills fling velocity), release |
| `{"wheel": 600, "at": T, "dx": 0, "ms": 200}` | wheel in ≤100 px notches spread over `ms` |
| `{"scroll": y, "smooth": false}` | `window.scrollTo` in the frame |
| `{"scrollTo": selector}` | element to the middle of the viewport |
| `{"key": "ArrowRight"}` (alias `press`) `{"type": "abc"}` | keyboard, to the focused frame |
| `{"wait": ms}` `{"waitFor": selector}` | |
| `{"shot": "name"}` | screenshot now |
| `{"eval": "js expression"}` | evaluated in the frame, result printed |

## Gotchas

- **Timing is wall-clock, not virtual.** t=0 is the frame's `ok` (first commit;
  an entrance has already started by then). A shot takes 30–90 ms, so a 400 ms
  entrance gives you ~4 distinct frames; use ranges and compare neighbours.
- **The capture is html2canvas over an inert copy** (`captureRegion`, the path
  `captureThumb` takes for every non-Libre screen). It does not honour
  `backface-visibility` or most 3D, draws Tailwind's stacked `box-shadow`s
  badly, and serialises JS-driven styles as they were ~400 ms after mount. The
  self-test already shows it: `AnimatedFlip`'s thumbnail is its BACK face,
  mirrored. Always look at `--capture` for a new component.
- **Caps come from the code**: only components the demo names load their pack
  (`capabilitiesUsedBy`). A `forcedOnly` pack never loads by name: `--caps`.
- **Keyboard needs focus**: click into the frame before `key`/`type`.
- **Selectors are not scrolled to**: a target below the fold has a box outside
  the viewport; `scrollTo` it first.
- **No Local Network Access**: launched with `server/mcp/runner.js`'s
  `--disable-features=LocalNetworkAccessChecks,…`; without it the opaque frame
  cannot load `/vendor` and every demo dies with "React failed to load".
- **Vite may reload the lab once** the first time it pre-bundles a dependency;
  the runner waits through it.
- **Headless is a visible page**: `document.hidden` is false, so entrances run
  (unlike the desktop app's hidden browser pane, where they freeze).
- **Inline JSON in a shell**: single-quote it; anything with regex backslashes
  belongs in a file.
- **motion.dev references**: Motion+ examples are a looping **video** (no
  interaction possible) and the bare `examples.motion.dev/...` URL grows a
  paywall card after ~2 s; shoot the example page with `--clip iframe` and a
  `scrollTo`. Free examples are live React: drive them with steps and `"frame":
  "iframe"`. External console output is hidden unless `--verbose`.

## A document attached to reproduce or redesign

`documents.html` (under `npm run dev`: `/scripts/kit-lab/documents.html`) runs a
.pptx, .docx or .pdf through `readDocumentFile` (lib/documentSourceRender.ts),
the composer's own path, and shows the pages as the pictures a run would send,
with the page format and the text that travel beside them. A script can drive
it through `window.__readDocument(name, base64)`, which answers the same record
with the parts as data URLs. A change to lib/officeDoc.ts is LOOKED at here: the
unit tests say the title is in its box, only a picture says it reads.
