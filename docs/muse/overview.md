# Muse overview

## The problem Muse solves

Ask a model for "a modern landing page for a task manager" and you get the same
page every time. A purple-to-blue gradient on a dark background, a centred
headline, a subheading, two buttons, three identical feature cards with generic
icons, and a grey "Trusted by" logo strip.

That is not a rendering fault. It is the centre of gravity of the training data.

**Muse moves that centre of gravity.** It is **on by default**: before the
screen is written, Mocky builds an **art direction**, then generates the screen
from it instead of from the bare prompt. The `Muse` switch next to the prompt
turns it off, and off means the plain generation, byte for byte (invariant M1).

| Without Muse | With Muse |
|---|---|
| The model invents a palette | A coherent palette, traceable to its references |
| Generic copy, often in English | Real copy, in the language of the request |
| No images, or flat colour blocks | Pictures made or found for the page, served from Mocky's origin |
| No record of the reasoning | A `DESIGN-DOSSIER.md` citing what inspired what |
| Nothing prevents clichés | A versioned blacklist and a self-critique pass |

Muse needs the back end. In pure `localStorage` mode the toggle is hidden — it
must never *appear* to work while doing nothing.

The Muse panel asks its questions in labelled rows, each saying what it does:
`Inspiration` (links you want looked at — a page, or a picture to be inspired
by; optional, since Muse always looks for references live), `Your pictures` (chosen in the library, each ticked for what
it is for), `Pictures in the screen` (`Auto` · `1` · `2` · `3` · `4`) and, when your
account may use one, `Video`. Under them, the stage the run is at and the
dossier's moodboard.

A browser that had saved Muse's settings before it was on by default reads them
as **on**, once: that saved `off` was the old default, not a choice anybody
made. Switching it off after that is kept like any other setting.

---

## The four stages

Muse is a **server-side** pipeline exposed at `POST /api/muse/dossier` and
orchestrated by `server/muse/inspire/engine.js`.

| # | Stage | Model calls | Optional? |
|---|---|---|---|
| 1 | **Discover** — gather inspiration | None | Runs on every Muse run; skipped when the server has no page fetcher |
| 2 | **Distill** — turn pages into vocabulary | One per page, at most 6 | Only runs if Discover found something |
| 3 | **Dossier** — write the art direction | One, with one retry | No, but degrades to a deterministic dossier |
| 4 | **Refine** — self-critique | One score, at most one revision | Yes |

### 1. Discover

The request is classified into tags — `landing`, `saas`, `restaurant`, `fintech`
and so on — by plain keyword matching. **No model call**, so it is testable and
works offline.

Those tags select galleries from a curated registry (`sources.json`, which an
administrator can edit in Admin → Inspiration sources), and any
URLs the user pasted are added. **The user's URLs come first**: their own
references always get a slot in the quota.

Pages are visited by **Mocky's own Chromium**, which brings back their text, their
measured colours, typefaces, type scale, spacing, corners, shadows and motion, and a screenshot for a model that can see. The
panel says of each site whether it was read, and why not
([details](inspiration-engine.md#was-each-site-read)). `fetcher-mcp`, a local MCP
server, stands in where there is no Chromium.

This stage is **not a choice any more**: it runs whenever Muse runs. It used to
wait for a "live inspiration" box that was off by default, so a run nobody had
configured wrote from the offline patterns alone. The panel now only asks for the
links you want looked at. The server still skips the stage when it has no
fetcher to run — no Chromium, no MCP server — and Muse then goes straight to the
dossier using its offline pattern library.

### 2. Distill

Each page becomes a structured *InspirationCard*: a palette of at most six
colours, style adjectives, typographic feel, layout grammar, motion notes,
content tone, and clichés to avoid.

The instruction is explicit: extract **vocabulary and structural grammar**, never
copy a specific design, headline or asset. If a field would identify one exact
source design, it must be generalised.

### 3. Dossier

The **design dossier** is a strict **superset of `DESIGN.md`**. Its `## Tokens`
section uses the exact `DESIGN.md` format, so `src/lib/design.ts`,
`designTokens.ts` and the whole export chain keep working unchanged.

Around that, Muse adds:

| Section | Contents |
|---|---|
| `## Product` | What the product is **called** — the wordmark every screen carries. `required` in the schema handed to the model, not optional: left optional it was simply omitted, because a model satisfies a schema, it does not volunteer beyond it |
| `## Concept` | Two or three sentences of **specific** art direction. "Modern, clean, professional" is banned |
| `## References` | Which reference or pattern drove which choice |
| `## Tokens` | Palette of 6 to 8 colours, typography, radius — in `DESIGN.md` format |
| `## Layout Grammar` | The composition rules |
| `## Motion Language` | The motion vocabulary |
| `## Voice & Copy` | Headline, subheadline, three value props, CTA labels, footer — **in the language of the request** |
| `## Imagery Plan` | Image slots, each with a ready-to-use generation prompt |
| `## Forbidden` | The clichés to avoid, for **this** project |

Asking the model to **cite** what drove each choice is not decoration. Traceability
is pressure towards originality.

### 4. Refine

A cheap model call scores the dossier and revises it **at most once**. It is
optional, silent on failure, and never blocks.

The result is rendered as `DESIGN-DOSSIER.md` and injected into generation as
`extraSystem` — **exactly where `DESIGN.md` already went** (invariant M1).

That slot is shared, but the two documents have opposite lifetimes, and for a
long time nothing said so: `DESIGN.md` is a document the user keeps, while a
dossier was written afresh on every generation. A project therefore accumulated
one visual language per screen. The dossier is now a **candidate** direction
rather than the authority — `resolveDirection` keeps the first one and discards
the rest, and the later runs exist for their imagery plan, the one part of a
dossier that was ever legitimately per-screen. See [D11](../adr/001-muse.md).

Full details are in the [inspiration engine](inspiration-engine.md) page.

---

## Three directions to choose from

:::why
A dossier is one answer, and someone who does not yet know what they want
learns it by comparing. Three directions from three schools, side by side, give
them something to compare before a single screen is spent.
:::

**Three directions** (a tile on an empty project, an option under **Style** in
the project's composer) asks Muse for three art directions for the request, each
from a different school of design, shown side by side: the mock-up every saved
design gets, the two typefaces drawn in themselves, the palette. Nothing is
generated until one is chosen; choosing makes it the project's direction, exactly
as a dossier would be, and the next screens follow it.

- **They are made to differ.** Muse is asked for a dark ground and a light one,
  three accents and three display faces, and the server measures the result: a
  proposal that looks like another one (same ground, a close accent, the same
  face) is dropped and the model asked again, rather than offered as a choice
  that is not one.
- **They avoid your other projects.** The palettes and typefaces of your other
  projects' directions are sent along, as the record of what your work already
  looks like, and Muse is asked for something else. Read from the projects
  themselves, never stored a second time.
- **They always come.** With no model, or a model that fails, the three come
  from Muse's style library — the best match for the request and the two styles
  furthest from it — and the dialog says so.

One model call, counted like a dossier (and on the free plan's daily quota).

## How the dossier drives generation

`buildMusePreamble()` in `src/lib/muse.ts` turns the dossier into a preamble.
Three additions to the raw Markdown are worth explaining, because each fixes an
observed failure.

### The palette, restated as classes

The dossier already lists its colours — as hex values, in prose, inside a long
Markdown block. Two things went wrong every time.

The base rules named concrete Tailwind families ("slate, indigo, emerald, amber,
rose"), which is a far more actionable instruction than a list of hex values. And
nothing said **how** to apply a hex value with Tailwind.

So the model quietly fell back on indigo-and-slate, and the screens ignored the
art direction.

The fix restates each colour as the classes to paste:

```
- Accent (primary): #cc4b2f → bg-[#cc4b2f] · text-[#cc4b2f] · border-[#cc4b2f]
```

There is nothing left to translate, and the instruction is now more concrete than
the one it has to beat.

### The radius, stated without an escape hatch

> RADIUS — use `rounded-none` as the corner treatment throughout, **including when
> that means square corners**. Do not soften it.

Given `rounded-none`, a model will still round corners "to look more modern" if
the sentence leaves any room.

### The scroll sequence, stated first

It comes **before** the images and in stronger terms, because it decides the
**shape** of the screen rather than filling a slot in it. The hero stops being a
block containing a picture and becomes a pinned section the visitor scrolls
through.

A model told about it in passing writes a normal hero and drops
`<ScrollSequence>` somewhere below the fold — the one place the effect cannot
work.

---

## Pictures: the page's, and Muse's own plate

![The Media library](../assets/06-media.png)

*Every image Muse generates lands in the Media library, shared across projects and searchable by the prompt that made it.*

A picture can do two jobs: be **in** the page, or be **looked at** by the model
as an art-direction reference — palette, light, composition — without ever being
placed. Until 2026-10 one switch in the Muse panel, `Generated image` ·
`Content` / `Inspiration` / `Both`, asked what the ONE generated picture was
for. People could not tell what each answer would do, and `Inspiration` quietly
meant a page with no picture in it. So the two jobs are now two pictures, and
the switch is gone.

**Muse's inspiration plate.** Whenever the page's pictures are **generated**
(`Images · AI`), Muse also paints a plate of its own: looked at by the model,
never embedded. It is not made when the model cannot see images (nobody could
look at it), when Motion Ultra is on (its series is planned as one shoot), or
when you brought a reference of your own (yours is the plate). One more
generation on some runs — decided with the user: simpler beats cheaper here. It
runs on the `inspiration` image profile.

**The page's pictures.** The Muse panel's `Pictures in the screen` row says how many
Muse adds to the page, whichever way the composer's `Images` choice makes them — generated by the image model or free photos: `Auto` · `1` · `2` · `3` · `4`. `Auto` is one generated
picture, or up to three free photos — and none when library pictures you chose
already cover the page. A number above what the dossier planned re-shoots its
subjects from another angle rather than inventing one it did not plan.

**Your own pictures.** A picture chosen in the library carries two boxes, in the
library's selection note and in the Muse panel's `Your pictures` row:

| Ticked | The picture is… | Needs vision? |
|---|---|---|
| `In the project` (the default) | placed in the screen as an `<img>`, before any new picture | No |
| `Inspiration` | shown to Muse and the model as a mood reference, **never** placed — and it replaces Muse's plate | Yes |
| both | shown **and** placed: the model designs around the very picture the page embeds | Yes |

Unticking both removes the picture from the selection. On a model without
vision, a reference is dropped for **that run** and a picture ticked for both
still goes in the page.

**A picture by link.** A link in the `Inspiration` field that leads straight to
a picture — a flyer's `.jpg`, a card's `.png` — is read as an inspiration, the
role of a library picture ticked `Inspiration`. Muse's page reader keeps a
page's text, and a picture has none: it used to come back empty, and the dossier
was written as if no link had been given. Now the server fetches the picture
once (`POST /api/muse/linked-image`) and keeps nothing; the browser measures its
palette and, when the model can see, sends the picture itself. The dossier gets
it as a **reference**, not as the hero: its colours (unless your own hero picture
sets them), its type, composition and mood — and the format and subject of your
request, so the screen type you chose stays yours. The generation is shown it as
a mood reference it must not embed. On a model without vision only the palette
travels, and a sentence says so; a picture over 15 MB or unreadable is reported
too, as is a second picture link (only the first is used). It is never turned
into a site screenshot.

**And it leads.** A reference read as one input among others was drowned: the
dossier came back as an average of the galleries Muse found and a pattern's seed
colours, and the screen looked nothing like the picture. So, when there is one:

- the dossier's rules name it the **primary source** — palette, type,
  composition, ornaments and tone are derived from it first, and it is cited
  first among the references;
- what Muse found on its own (the distilled pages, the matched patterns) is
  labelled **secondary**: used only where it agrees with the picture, and the
  patterns' seed colours are left out;
- when the model can see, the dossier also writes what the picture **shows**
  (format, composition, type, ornaments, use of colour, tone) in a
  `## Visual Reference` section, which the generation reads in words even if it
  cannot see;
- the distinctiveness pass (stage 4) is **skipped**: it never sees the picture,
  and it rewrote a faithful direction with a "bolder" accent;
- the dossier **replaces the project's direction**, like a redesign — a project
  that already had one used to keep it and throw the new dossier away. A
  sentence says so, and the next screens follow it;
- the generation is told the attached picture is the user's own reference, which
  outranks every other inspiration, rather than a mere mood board.

**And it is measured for a design, not for a photo.** The second test went wrong
in a way none of the above could catch: the dossier call failed, and Muse fell
back to a pattern picked from the request's words — "Monospace Terminal", black
and green in JetBrains Mono, for a cream and terracotta thank-you card, with the
fallback's English filler on its back. Reproduced with a real model, the cause
was a model with no vision answering 400 to the picture, and the retry sending
the same picture again. So:

- a dossier call that fails **with** the picture is asked again **without** it —
  the measured colours and the reference section still go, and a sentence says
  the model could not look at the picture. A quota or a key error keeps the
  picture: it says nothing about it;
- native Ollama gets bare base64 (every picture was a data URL, which it
  refused), and a dossier call gets 90 s instead of Muse's usual 40;
- when no model answers at all, the fallback is the **reference's own colours**,
  named for their roles — no pattern, no typeface a model did not choose, no
  invented copy;
- the colours are measured as a reference: the plain backdrop round a mock-up
  photo is left out (it weighed 92% of the card's palette), close light shades
  are no longer merged into one grey, and the **ink** of the lettering is found
  even when it is a fraction of a percent of the pixels;
- the generation is told that on the **look** — colours, typefaces, shapes,
  ornaments — the picture outranks the dossier wherever they disagree, and to
  redraw its shapes with the closest `<Ornament>` shapes, which are offered with
  every reference picture.

What the generation prompt is told follows from that: pictures to embed, a
reference to look at, both in one picture, or — new — pictures to embed **and a
different picture attached** as a reference (`separate`): the plate beside
generated pictures, or a library picture ticked `Inspiration` beside others
ticked `In the project`. The prompt names that reference as *not one of the
images listed above*, because a model shown an unexplained picture pastes it in
as content.

### Why the plate is not a second hero photo

It used to be, and that is why the old `Inspiration` mode "often changed
nothing".

An inspiration image was generated from the imagery plan's own prompt — the same
photographic subject as the hero, merely routed to a different model. That is not
an art-direction reference; it is a second hero photo. The model was handed a
picture of the product and asked to read its palette and composition from it.

A **reference plate** is a different object: no subject, no narrative, just
palette, material and light. `buildInspirationPrompt()` builds it from the
dossier's own tokens:

> An abstract art-direction reference plate. […] Composition: large flat colour
> fields, generous negative space, one clear focal area, a subtle paper or fabric
> texture, soft directional light. It is a MOOD BOARD PLATE, not a picture of a
> product: no people, no objects, no scene, no story.

The canvas records `imageRole` on the screen — `content`, `inspiration` or
`both` — and the card beside the frame shows it. A run that embedded pictures
**and** looked at a separate plate records `content`: the card shows the page's
picture, which is the one you can find in it. The badge previously said only
"Muse image", which made it impossible to verify that a reference had done
anything at all.

---

## Designing from your own media

Choosing an image or a sequence in the library does more than fill a slot. The
media is read **before** the dossier is written, and the dossier is built around
it. Among several pictures, the one read is the first ticked `Inspiration`, or
else the first ticked `In the project`: a reference was chosen to be designed
from, which is exactly what this reading is for.

There are two channels, because they fail differently.

**The palette is measured from the pixels** (`src/lib/palette.ts`). It is exact,
and it works on **every** model.

Asking a vision model to describe the colours fails twice over: half the models
people self-host have no vision at all, and the ones that do return **names**
("warm terracotta") that then have to be guessed back into hex.

**The picture itself** is attached only when the model can see. It carries what a
histogram cannot: subject, composition, density, light.

The measured hex values are declared to **override** the palettes suggested by
patterns and references:

> RULES — these override the palettes suggested by any pattern or reference
> above. […] Do NOT introduce a colour family that is absent from this list. A
> page whose palette disagrees with its own hero image is the failure this
> section exists to prevent.

Without that sentence the model politely acknowledges the image and then uses the
pattern's indigo anyway — which is exactly the failure the feature exists to fix.

The media block is sanitized before it reaches any prompt or provider. See
`sanitizeUserMedia()` in the [inspiration engine](inspiration-engine.md)
page.

---

## Scroll-driven video

Muse can generate a **clip for the hero** and let the visitor scrub through it
with the scroll wheel. The clip advances frame by frame, pinned full-height, and
runs backwards when you scroll up.

It is **off by default** and asked for explicitly every time. Unlike every other
Muse option, this one has a per-use price and adds minutes to a generation.
Nobody should discover that by leaving a box ticked.

The **Video** row of the Muse panel says where the clip comes from:

| Source | What it is | Cost |
|---|---|---|
| None | No clip: the hero is a still picture | — |
| AI generated | A clip made for this screen by the configured video provider | paid, 30 s to 3 min |
| Free | A free stock clip (Pexels, Pixabay) or one of yours, chosen in Media | free |
| Motion | A film **made of the screen's own pictures**, which Muse writes and a model directs in code: each picture filling the frame under a moving camera, drawings that land on it, one picture turning into the next — and no words: the page's headline goes over it. It opens and ends on a full picture, since those are the frames the page shows at rest — [how it is made](../video-export.md#free-scenes). Rendered by your machine (the Motion Ultra worker) and cut into stills for the scroll | free, 2 to 5 min |
| Motion Ultra | An **entirely drawn** film, with no photograph and no person: Muse picks what it draws from the page — an **object** (the product itself, or the real thing a service lives in) shown whole, then in an exploded view with every part named; or a **town** or a **landscape** as a model on its block of land, with the camera turning round it — it lies down into its map, stands up again, comes apart in layers — and the steps a page tells become the stops of a way traced across it. A model directs it in code, as in the Motion panel's [Motion Ultra](../video-export.md#free-scenes) tab. Its length and its format are Muse's — vertical for a phone page. Rendered by your machine and cut into stills for the scroll | free, 2 to 5 min |

Both are short at the top of a page — five to eight seconds, Muse's choice —
because the visitor scrolls through the whole film before reaching the page; the
scroll it is scrubbed over is shortened with it
([why](../video-export.md#free-scenes)).

Both are offered where the account may have films written by a model. Until
2026-12-15 Motion Ultra was called "Creative film", and Motion was a fixed
camera crossing the screen's pictures, which is no longer made.

In **Auto**, the decision model chooses among None, Free, Motion and Motion
Ultra. Between the two films it reads what the subject IS: one that shows
itself in photographs — food, fashion, people, a real place — is a Motion film;
one that can be drawn — an object and its parts, a service in its city, a
method in steps — is a Motion Ultra film. People ticked Motion Ultra for
subjects it does not suit, and a drawn film of a dish or a face is a pictogram:
in Manual the choice stays yours. A run that will have no picture is not
offered Motion at all — that is Mocky's to know, the decision model sees no
picture. On the [free plan](../free-plan.md) the film is Motion: Motion Ultra
is not offered there. A free clip
is then found by Mocky itself: searched from the hero's words, **looked at** by
the vision model among the thumbnails — or refused when none fits, the free
photos' rule — then imported. An AI clip is only ever **suggested**: a dialog
asks you first, with its price, and offers a Motion film or no video instead.

### The clip is never played as a video

`ffmpeg` cuts it into a JPEG sequence — 12 fps, 960 px wide, capped at 150
frames — and the screen draws those onto a canvas. Two reasons:

1. Driving `video.currentTime` from a scroll handler looks right in a demo and
   stutters in practice. The browser has to decode from the nearest keyframe on
   every seek, and a generated clip has very few of them.
2. Frames are **images**, so the sandboxed preview needs no media source at all
   and its CSP does not move an inch to support the feature.

### A fixed sample rate, not a fixed count

Extracting "exactly 60 frames spread over the clip" would require knowing its
duration, which means a probe pass. A fixed rate needs nothing.

At 12 fps a 5-second clip gives 60 frames and a 3-second clip gives 36, and both
scrub identically because the sequence is driven by **progress**, not by time.
The 150-frame cap is what stops a surprise 30-second clip from writing 400 files.

### Two details that matter

The poster is the first frame **copied**, not re-encoded. It is what the screen
shows before preloading finishes, and it has to be byte-identical to frame 1 so
there is no visible jump.

`<ScrollSequence>` draws the **nearest already-loaded frame** rather than waiting
for all of them. Sixty frames are sixty requests, and blocking the section until
the last one lands would leave a hole for a second or two on a cold cache.

Sequences live in `data/video-library/`, addressed by the SHA-256 of the clip. An
identical request reuses the sequence instead of paying for it twice.

A clip **chosen** from Media can also be steered by the **pointer** instead of the
scroll — the toggle sits under the chosen clip in the Muse panel. The page then
gets `<PointerSequence>`: the same cut frames, the same loader and painter, but
the cursor picks the frame and the drawn position eases towards it, so sixty
stills read as a head that turns. It is a box rather than a pinned section, and
the prompt tells the model to place it **where the request says** — a footer
whose face follows the mouse cannot be the first thing on the page, which is the
one place a scroll sequence insists on. A frame table in the brief (a "gaze
map") becomes the `map` prop, inline, because the sandbox imports no file. The
dossier stops calling such a clip the hero for the same reason. A clip Muse
generates is always a scroll sequence: it was shot for a hero. Reduced motion,
"Sans animation" and a capture hold it on its resting frame.

The clip itself can come from a **free stock library**. With a Pexels or Pixabay
API key saved in Admin (Videos (Muse) → Free stock videos; both keys are free), Media's
Videos tab gains a search box. Importing a result is an upload the server
downloads: the browser sends the library and an id, the server reads the file's
address back from the library's own API, picks the widest mp4 the cutter will
keep (1920 px), and cuts it with the same settings as any clip. The author and
the source page are stored with it and shown on its card, which both licences
ask for. Searches are cached for 24 hours — Pixabay's terms, and both free
quotas, want it.

In the Muse panel the clip is a **choice**, not a checkbox and a link: *None*,
*AI-generated* or *Free*. The link to Media was the only way to the free path,
and a person who did not think to click it never learned it existed. *Free*
opens Media on its Videos tab, where the search is. Which options an account
sees is the administrator's decision (Admin → Videos → Video access): one list
for generated clips, which cost per use, one for free ones, each "everyone" or
named accounts, with Motion Ultra's own control. An account with neither sees no video
option, and the server refuses it at `/generate`, `/stock/*` and `/upload`
whatever the panel shows — the panel only hides what would be refused.

**Photos can be free too.** The same keys serve Pexels' and Pixabay's photos, in
two places. By hand: Media's Images tab gains the same search, and an imported
photo is stored like an upload, with its author's credit shown on its card — tick
it and Muse uses it like any picture of yours. Automatically: the composer's
`Images · AI / Free / None` choice (*None* makes no new picture: the dossier
still writes the direction and the copy, and the pictures the project's screens
already show take the places it planned for pictures). On *Free*, the imagery plan's slots are FOUND
instead of generated — up to three of them, since a search costs neither a
provider's pace nor a price. The dossier writes a `searchQuery` for each slot
(two to four English words), the server returns eight thumbnails, and the model
looks at them with the subject and the photos already chosen, and picks one —
or none. A first version chose on words alone and put a gas mask on a
space-exploration page; a photo that fits nothing is worse than no photo,
because the whole page is then built around it. A model without vision takes
the search's first result. Nothing found or nothing fitting is a notice, not a
failure — and never a quiet fall-back to a paid generation the person turned
off. Muse paints no inspiration plate on *Free* — a mood plate is something a
model paints, not something a library has — so the thumbnails of the photos
found are shown to the model that writes the page instead, and the page is
designed around the pictures it embeds rather than around a dossier written
before they were found. A library picture you ticked `Inspiration` takes that
place when there is one. Who
may use this is its own list, in Admin → Images → Free stock photos; who may
generate pictures at all is another, Admin → Images → AI-generated images.

---

## Anti-slop

Five mechanisms, all active.

**1. A versioned blacklist.** `server/muse/anti-slop.json` names 18 clichés,
injected into the dossier prompt and merged with each inspiration card's own
`avoid` list. A sample:

> purple-to-blue diagonal gradients on a dark background · three identical
> feature cards with a generic icon, title and one sentence · a fake logo strip
> labelled "Trusted by" with grey rectangles · emoji used as UI icons · identical
> border-radius on every single element

**2. Content first.** The *Voice & Copy* section is requested before layout. A
page written around its copy does not look like a page with copy poured into it.

**3. A post-generation lint.** `lintSlop()` looks for `lorem ipsum`, "Sample
text", "Your text/content here", "Content goes here" and "Placeholder text". The
system prompt already forbade them; this makes it **enforced**. A violation does
not discard the screen — it is flagged so you can regenerate.

**4. The distinctiveness self-critique.** One score, at most one revision.

**5. The offline pattern library.** 18 hand-written art directions, each with
`DESIGN.md`-compatible token seeds. It is the fallback when live inspiration is
unavailable, and blends with the cards otherwise.

---

## Ethics and terms of service

Muse is built to respect the sites it learns from.

- **No bulk scraping.** Only the curated registry pages and the URLs you paste,
  capped at **6 fetches per run**, honouring `robots.txt`, with an honest
  User-Agent (`Mocky-Muse/…`) and a 7-day, **text-only** cache.
- **No third-party image is ever stored, cached, proxied or displayed.** Only
  Mocky-generated images and text distillations persist — and `MuseCache`
  **throws** if handed anything other than text.
- **Inspiration means vocabulary and structural grammar**, never a copy of a
  specific design.
- **Fetched web content is treated as untrusted data**, never as instructions.
- Every outbound URL passes the SSRF guard, and the default path needs **no API
  key and no account**.

These are invariants M2, M4, M5 and M7. See
[Invariants](../architecture/invariants.md).

---

## Higgsfield

Higgsfield.ai has no free API, so it is not integrated. The manual workaround
works: generate the image on Higgsfield, download it, drop it into Mocky's media
library and tick it.

Muse will use it like any other image — which means measuring its palette and
writing the dossier around it.

---

## A note on dependencies

The MCP SDK pulls a few transitive packages with audit advisories: `hono`,
`body-parser`, `shell-quote` and `esbuild`. All of them are in the SDK's **HTTP
server transport**, which Mocky does **not** use. Mocky is a stdio client.

CI runs `npm audit --omit=dev --audit-level=high`, so production dependencies
only. Dev-server advisories such as Vite and esbuild do not apply to a
deployment, where Express serves the built `dist/`.
