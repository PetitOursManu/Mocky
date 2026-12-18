---
description: Install Mocky, create the first account, and connect a text model.
---

# Getting started

## Requirements

Docker, **or** Node ≥ 22.12. The `.nvmrc` file pins 22.12, which is what the
`node:22-slim` image uses. The floor moved up from 20 when the quality pass
landed: its detector requires Node 22.12+, and Node 20 left support in April
2026.

There is no database and no native module to compile.

`ffmpeg` is the only external binary, and it is used only for scroll-driven
video. Without it everything else works, and that one feature reports itself as
unavailable rather than failing.

---

## Install

:::tabs group=install
@tab Docker
```bash
git clone https://github.com/PetitOursManu/Mocky.git
cd Mocky
docker compose up -d --build
```

Mocky listens on **http://localhost:8787**. Accounts, projects, images and video
sequences persist in the `mocky-data` volume.

The port is published on `127.0.0.1` only. Several routes spend your model
credits, so the instance is not reachable from the network until you say so. See
[Deployment](deployment.md).
@tab Local development {#dev}
```bash
npm install
npm run dev:all
```

Then open **http://localhost:5173**.

:::warning
Use `dev:all`, not `dev`. `npm run dev` starts the web server alone, with no back
end. Mocky requires an account and accounts live on the back end, so the sign-in
box will report that it cannot reach it. Muse, the media library and syncing are
unavailable in that mode too.
:::

In development, Vite proxies `/api` and `/sso` to `http://localhost:8787`, and
serves `/__provider` itself through a middleware that imports the back end's own
module (`server/provider-proxy.js`). Both environments therefore apply the same
SSRF guard and the same allowed-subpath list.
@tab Production build {#prod}
```bash
npm run build          # tsc && vite build  →  dist/
npm start              # Express serves dist/, the API and the proxy on :8787
```

`npm start` without `npm run build` starts successfully but every page is a bare
404. The server prints a warning, and `/api/health` answers `503` with
`frontendBuilt: false`. That is what the container health check reads.
:::

---

## First run

The masthead is the same on every screen:

:::hotspots src=assets/ui/header.webp alt="The masthead: the product, the project, the navigation, the theme and the account"
- 12.8,49.1 **Mocky**: Back to your projects from anywhere.
- 28.3,49.1 **The open project**: The project you are in. Its name is also the title of its lead card on the projects page.
- 61.3,49.1 **Home**: Your projects, their folders, and `New project`.
- 66.5,49.1 **DESIGN.md**: The design system every generation starts from, as Markdown you can edit or load.
- 72,49.1 **Media**: Every generated or uploaded picture, clip and film.
- 77.3,49.1 **Settings**: Your model, brands, account and connected apps, then what applies to this browser only (language, end-of-generation chime).
- 82.5,49.1 **Admin**: The instance dashboard. Shown to administrators only.
- 87.2,49.1 **Docs**: This documentation, in a new tab.
- 91.2,49.1 **Theme**: Papier or Encre. The icon shows where you are going, not where you are.
- 95.6,49.1 **Account**: Your picture and name; the menu signs you out.
:::

:::steps id=first-run
1. **Open Mocky.** The sign-in box appears and **cannot be dismissed**. There is no
   anonymous mode.
2. **Create the first account.** **It becomes the instance administrator.** There is
   no password-reset flow, and promoting another account means editing
   `server/data/users.json` by hand.
3. **Configure a text model.** See the next section.
4. **Describe a screen and generate it.**
:::

:::quiz
Who becomes the instance administrator?
- The account that configures the first text model
- [x] The first account created
- Any account that opens `Admin`
> The first account created on an empty instance is the administrator. There is no reset flow, so create it yourself, right after installing.
:::

The [[composer|composer]], where a screen is described:

:::hotspots src=assets/ui/composer.webp alt="The creation workshop: format, screen type, the prompt, the options, Improve, Generate, Also make and the recent history"
- 11.9,13 **Format**: Mobile, Desktop or Tablet for a screen. For a document, the same chips become page formats.
- 25.7,16.3 **Screen type**: The kind of screen or document; its structure guides the generation. It stays armed until you remove it.
- 49.8,23 **The prompt**: Describe the screen. `Ctrl/⌘ + Enter` sends it.
- 49.8,37.3 **New direction**: This prompt rewrites the project’s art direction. It unticks itself after the screen.
- 49.8,59.4 **Muse**: Inspiration, an art direction, real copy and pictures for the next screen.
- 49.8,69.1 **Screenshots of a site**: Attach screenshots of an existing site to reproduce it or redesign it. They are never stored.
- 19.6,30.4 **Improve**: Rewrites your few words into a complete brief for the chosen format and type. `Back to your text` undoes it.
- 77.7,30.4 **Generate**: Creates the screen — or `Update` when screens are selected.
- 49.8,73.1 **Also make**: A campaign (one brief, several formats) or a Motion Ultra film.
- 49.8,87.4 **Recent history**: The screens made last; click one to frame it on the canvas.
:::

[[Muse|muse]] is **on by default**: before the first screen is written it looks
up references live, writes an art direction with real copy, and makes the page's
pictures. Switch it off in the composer and a generation is the plain one, byte
for byte — nothing else changes.

A project keeps **one** [[design direction|direction]], so its screens look like one product
rather than five sketches. It is set by the first screen you generate and then
left alone. **New direction** is the exception: tick it and the prompt you are
about to send rewrites the direction for every screen after it. It unticks
itself once that screen is generated — it is a one-off, not a mode.

Two other things travel between screens without being asked for: the product's
**name** and its **logo**. A design direction describes a palette and a voice, so
nothing in it stops a second screen inventing a second brand — which is exactly
what happened until the first screen started being shown to the model as the
identity to match. The nav, the sections and the layout stay free; pin a screen
as a layout reference (right-click a screen) if you want those fixed too.

Two buttons in the zoom bar do the navigating for you. **Fit all** frames every
screen and — this is the part worth knowing — *keeps* doing so: open a panel,
resize the window, turn a tablet, and the board re-frames itself, until you pan
or zoom by hand, which hands the view back to you for good. **Zoom to the latest
screen** jumps to the one you generated most recently, which is not necessarily
the one you have selected. Both are in [The interface](interface.md#the-zoom-bar)
with the rest of the bar.

The home page after a first generation:

:::hotspots src=assets/ui/home.webp alt="The projects page: the last project, the project cards, New folder and New project"
- 61.3,2.9 **Navigation**: The same on every page.
- 91.2,2.9 **Theme**: Ink (dark, the default) or Paper, remembered by the browser.
- 95.6,2.9 **Account**: Signed in: your projects follow you from one device to another.
- 93.8,15.8 **New project**: An empty canvas, named after its first prompt.
- 84.3,15.8 **New folder**: Folders can nest and can be empty; drag a project onto one to file it.
- 29.5,36.3 **The last project**: The one touched last, as a wide card with its picture and its request. `Open` goes in.
- 33.1,87.5 **A project card**: Every other project, with its picture, its request, its screens and its age; file it or delete it from here.
:::

### Account rules

| Rule | Value |
|---|---|
| Minimum username length | 3 characters |
| Password at public sign-up | 8 characters (`MIN_NEW_PASSWORD`) |
| Password created or reset by an admin | 8 characters (`MIN_NEW_PASSWORD`) |
| Session lifetime | 90 days, sliding |
| Auth rate limit | 8 attempts per minute per IP |

All three paths now ask for the same length. Public sign-up accepted six
characters — and it is the one path an attacker can reach without a session,
where on a fresh instance the account they create is the administrator.

Public sign-ups also **close themselves** once the first account exists. An
administrator reopens them from the Admin screen to invite someone. The accounts
that sign up then start on the [free plan](free-plan.md) unless the administrator
chose otherwise: they generate with a model that costs nothing, never with the
instance's paid one.

Passwords are hashed with `scrypt` from `node:crypto` and compared in constant
time. Changing a password **revokes every session**, including the current one,
which immediately receives a fresh token.

---

## Configure a text model

There are two modes and they are mutually exclusive. The instance mode always
wins over the browser mode.

### Mode A — per browser (default)

Go to **Settings** → **Text model**, open **Provider connection**, choose a provider,
paste your API key, pick a model and press **Test connection**. The list is grouped — the model makers (OpenAI, Anthropic,
Google Gemini, Mistral, DeepSeek, xAI, Moonshot), the hosts that serve open models
(Ollama Cloud, OpenRouter, Groq, Together, Fireworks, Cerebras, Hugging Face), and
`Compatible OpenAI` for anything else — and each one fills in its own base URL and
a default model. Ollama Cloud, at `https://ollama.com`, is the default.

The key is stored in that browser's `localStorage` under `mocky.settings.v1` and
is never written server-side. It passes through `/__provider` as an
`Authorization` header for the duration of each request.

:::hotspots src=assets/ui/settings.webp alt="Settings: provider, base URL, API key, model and Test connection"
- 25.9,33.3 **Provider**: Sixteen, grouped: model makers, hosts of open models, and `Compatible OpenAI` for the rest.
- 25.9,42.1 **Base URL**: Filled in by the provider. Change it only for your own server.
- 23.2,53.5 **API key**: Kept in this browser only, sent as a Bearer token with each request.
- 24.5,64.7 **Model**: Listed from the provider once the key is set; you can also type a name.
- 56.3,48.3 **Test connection**: One small request that says whether the key and the model answer.
:::

*Settings. This is the per-browser mode: the key is stored in this browser only.*

This mode used to offer a single provider, Ollama Cloud — not because the others
could not work, but because the browser never told the server which dialect its
endpoint spoke. It does now (the `x-provider-kind` header), and
`src/lib/settings.ts` offers the same list as the Admin screen, minus fal, whose
`Key` authentication cannot ride the Bearer header a browser sends. The two lists
are held equal by `tests/text-providers-mirror.test.js`.

Under **This browser**, `Notification` decides whether Mocky tells you when a
generation finishes while you are in another tab:

:::hotspots src=assets/ui/chime.webp alt="Settings → Notification: the end-of-generation chime"
- 45.9,45 **Sound when a generation finishes**: A short chime when a generation ends while Mocky is not the tab on screen, a lower one if it failed, and ✓ or ⚠ in the tab’s title.
- 91.7,48 **Test**: Plays it now, so you can check your speakers.
:::

### Mode B — instance-wide (administrator)

Go to **Admin → Text models**. The key is stored on the server in
`server/data/text-config.json`, used by every account, and each user's personal
Settings are then ignored.

`server/text/config.js` declares sixteen providers.

:::hotspots src=assets/ui/admin.webp alt="Admin → Text models: the dashboard menu and the instance-wide text models"
- 10.1,52.5 **The dashboard**: The overview, then four groups: accounts, models and media, monitoring, instance. See [The admin dashboard](admin-dashboard.md).
- 47.4,29.3 **Screen generation**: A provider set here is used by every account, and personal Settings are ignored. `None` keeps each user on their own key.
- 48.1,37.6 **Inspiration (Muse)**: An optional second, cheaper model for Muse; `None` reuses the generation model.
:::

*Admin. A model set here is used by every account on the instance, and each user’s personal Settings are ignored.*

**Unless an account chooses its own key.** With an instance model set, Settings
opens on **Generation model**, a choice between *The instance’s model* and *My own
provider and key*. The second brings back the form of Mode A: the key stays in that
browser, the calls are not billed to the instance and do not count against the
[free plan](free-plan.md)'s daily limit, and the administrator sees the provider
and the model the account declared — the **API perso** badge in Admin → Users and
in the activity — never the key. **Admin → Access and plans → Personal API keys** closes the
option for everybody; an account that had chosen it is back on the instance's
model at its next call, and finds its choice again if the option reopens. An
account on its own key cannot use Mocky from an assistant (MCP): the server's
headless runner has no browser, so no key to call the model with.

| id | Dialect | Default base URL | Default model |
|---|---|---|---|
| `ollama-cloud` | Ollama | `https://ollama.com` | `gpt-oss:120b` |
| `openai` | OpenAI | `https://api.openai.com` | `gpt-4o-mini` |
| `anthropic` | OpenAI | `https://api.anthropic.com` | `claude-sonnet-4-5` |
| `gemini` | OpenAI | `https://generativelanguage.googleapis.com/v1beta/openai` | `gemini-3.8-flash` |
| `mistral` | OpenAI | `https://api.mistral.ai/v1` | `mistral-medium-latest` |
| `deepseek` | OpenAI | `https://api.deepseek.com` | `deepseek-flash` |
| `xai` | OpenAI | `https://api.x.ai/v1` | `grok-4.7` |
| `moonshot` | OpenAI | `https://api.moonshot.ai/v1` | `kimi-k3` |
| `openrouter` | OpenAI | `https://openrouter.ai/api` | `openai/gpt-4o-mini` |
| `groq` | OpenAI | `https://api.groq.com/openai/v1` | `openai/gpt-oss-120b` |
| `together` | OpenAI | `https://api.together.ai/v1` | `openai/gpt-oss-120b` |
| `fireworks` | OpenAI | `https://api.fireworks.ai/inference/v1` | `accounts/fireworks/models/gpt-oss-120b` |
| `cerebras` | OpenAI | `https://api.cerebras.ai/v1` | `gpt-oss-120b` |
| `huggingface` | OpenAI | `https://router.huggingface.co/v1` | `openai/gpt-oss-120b` |
| `fal` | OpenAI, `Key` auth | `https://fal.run/openrouter/router/openai` | `openai/gpt-4o-mini` |
| `openai-compatible` | OpenAI | *(you fill it in)* | *(you fill it in)* |

`openai-compatible` covers the rest — Qwen, Cohere, LM Studio, vLLM — anything
exposing the OpenAI chat API. A base URL that already ends in a version (`…/v1`,
or `…/v1beta/openai`) is used as it is; any other gets `/v1` added. That is why
the URL a vendor's documentation tells you to paste works as pasted.

### The Usage block on the same screen

Below the two model columns, full width, sits **Usage** — one row per account
with a bar. It is full width rather than tucked inside the account list because
a row with a bar needs the width to stay readable at the sizes the grid gives a
column.

Per account: three labelled counts — **Projects**, **Screens**, **Media** — and
the total on disk, right-aligned. The bar under the row carries the breakdown as
its tooltip: *"{data} of projects · {media} of media · {avatar} of avatar"*.

It is its own route, `GET /api/admin/usage`, and that is not an accident of
layering. Producing it means parsing every user's projects blob — the one thing
the server otherwise treats as an opaque string — and walking a directory per
scroll sequence. Folded into the account list, everyone who opened the Admin tab
would pay that cost whether or not they were looking.

Three readings are worth knowing before you act on the table:

- **`Unreadable data`** against an account, and an em dash where its project and
  screen counts would be. A blob that will not parse has not got zero projects,
  and a confident nought would send you hunting for a problem that is yours. The
  bytes are still counted; only the breakdown is missing.
- **"including {n} deleted, still waiting to sync"** under a project count.
  Tombstones stay in the blob so a deletion can travel to the user's other
  devices. They cost storage without being projects, which is exactly the kind
  of gap that makes a total look wrong.
- **`No owner`**, on its own line at the bottom. Media added before ownership
  was recorded, or belonging to a deleted account. Those bytes are real and
  their owner is unknown, so they are reported apart rather than guessed at or
  spread over everyone. Media is deduplicated, so a file two people uploaded is
  one file whose size is split between them — which is what keeps the column
  adding up to what the volume actually holds.

Top right of the section header, beside the word **Usage**, sits the instance
total against `MOCKY_MAX_STORAGE_MB` — or *"no ceiling"* when that variable is
set to `0`. See [Deployment](deployment.md#environment-variables).

### Setting up OpenRouter

1. **Admin → Text models → Generation profile → OpenRouter.**
2. Base URL: `https://openrouter.ai/api`. **Do not add `/v1`.** The dialect layer
   appends `/v1/chat/completions` itself, so an extra `/v1` produces a 404 on
   `/v1/v1/chat/completions`.
3. API key: your `sk-or-…` value, sent as `Authorization: Bearer …`.
4. Model: the full OpenRouter identifier, in `vendor/model` form. For example
   `openai/gpt-4o-mini`, `anthropic/claude-3.5-sonnet` or
   `google/gemini-2.5-flash`.
5. Press **Test**. It sends a real request through the same translation layer the
   app uses.

The test distinguishes three kinds of failure:

- a non-2xx HTTP response;
- an empty reply from a reasoning model that spent its token budget thinking;
- a reply cut short, reported as `finish_reason: length`.

**HTTP 200 with no visible text is not a success**, and the test says so. That
model would produce empty screens.

> **A common mistake.** Pasting an *image* model identifier into the text field.
> This is easy with fal, which sells both under one key. The provider answers
> "is not a valid model ID", which explains nothing. `looksLikeImageModel()`
> recognises the pattern — `text-to-image`, `flux`, `seedream`, `sdxl`, `dall-e`,
> `veo`, `kling` and similar — and shows a message that names the problem.

### The two text profiles

| Profile | Job | Receives the inspiration image |
|---|---|---|
| `generation` | Writes the screens and runs the planner | Yes. It is the profile probed for vision support |
| `inspiration` | Writes Muse's design dossier | Only when probed explicitly |

The profile travels as an `x-mocky-profile: inspiration` header. Anything else,
including no header at all, means `generation`.

Leaving the `inspiration` profile empty makes it fall back to `generation`, which
is the original single-model behaviour. The dossier writes no code, so a cheaper
model is usually enough.

Configuration files written before profiles existed are a single flat object.
`liftLegacy()` lifts them into `generation` on read, with keys intact.

### What the proxy accepts

`/__provider` forwards two subpaths and nothing else:

```js
export const ALLOWED_SUBPATHS = new Set(['/api/chat', '/api/tags'])
```

This is an allowlist, not a filter. Before it existed, a
`DELETE /__provider/api/delete` carrying `{"name":"llama3"}` reached the
configured Ollama and **deleted a model**. The body rewrite only ever replaces
`model`, so `name` passed through untouched.

Redirects are surfaced, not followed (`redirect: 'manual'`). A target that passes
the SSRF guard and then answers `302 → http://169.254.169.254/…` would otherwise
walk straight around it.

---


### Thinking level

Each text model has a **Thinking level**: `Auto`, `Off`, `Low`, `Medium` or
`High`. **Who decides follows who pays**: on the instance's model, the
administrator's level for that profile (Admin → Text models, one per model:
generation, Muse, free plan); on a person's own key, the level in their
Settings. A person cannot raise the level of a model an administrator pays for.

`Auto` is what Mocky did before the choice existed, and the default — except
on the **free plan** profile, which starts at `Off`: a model that costs nothing
is usually slow, and its thinking made every screen wait. It is only a starting
value: an instance that had already saved its free profile keeps the level it
saved, so choose `Off` there once. Any other
level replaces the model's default where the vendor documents a parameter for
it — Ollama (`think`), OpenRouter (`reasoning`), and `reasoning_effort` on
OpenAI's gpt-5 and o-series, Gemini, Kimi K3 and Groq's gpt-oss — and does
nothing elsewhere: a parameter a vendor does not know is a refused request on
several of them. Where thinking cannot be switched off (Gemini Pro, the
o-series), `Off` asks for the least the model accepts. **Anthropic is not
handled yet**: its compatible API ignores `reasoning_effort`, so Claude keeps its
own default. The translation is `applyReasoning` in `server/text/dialect.js`.

### Waiting time

Each profile also has a **Waiting time**: `×1`, `×2`, `×3`, `×5` or `×10`. It
stretches every deadline Mocky sets for that model before it gives a stage up
and falls back — Muse's dossier, the planner, the Motion Ultra storyboard, the
photo choice, the decision calls, the vision check. Those deadlines were set
for a paid model writing hundreds of tokens a second; a free one writes a few
dozen, and its answers arrived after the stage had already fallen back. The
**free plan** profile starts at `×3`, the others at `×1`; like the thinking
level, it is only a starting value. It does not touch the provider's own
limits, nor the five minutes Node's `fetch` allows between two bytes of an
answer. `PATIENCE_FACTORS` in `server/text/config.js`; the browser reads the
factor of the model that serves it from `/api/config` (`src/lib/patience.ts`).

## Configure image generation

Go to **Admin → Images**. Keys are stored on the server and
never sent back to the browser: `publicView()` replaces each one with a
`hasApiKey` or `hasToken` boolean.

The **Test** button really generates a throwaway image — a red apple on a white
background, 1024×1024 — and does not store it in the library.

Pictures are asked for at **2K**: 2048 pixels on the long side, in the shape
the page, the document or the film needs (`DEFAULT_IMAGE_SIZE` in
`server/images/library.js`). Pollinations and fal pass the size on as it is.
`openai-image` stops at 1536 on the long side and answers its largest size in
the right shape. `sd-webui` draws at its model's own size (about a megapixel)
and enlarges it with a second "hires fix" pass, because a Stable Diffusion
checkpoint asked for 2048 in one pass draws its subject twice; Cloudflare's
Stable Diffusion models stay at that size. A 2K picture takes up about four
times the disk space of a 1024 one, and costs more on a model billed by the
megapixel.

| Provider | Key | Notes |
|---|---|---|
| `pollinations` | No | The default. Free and URL-based; may watermark. Limited to roughly one request every 15 seconds, so requests are queued server-side. An optional free token raises the limit |
| `fal` | Yes | [fal.ai](https://fal.ai), FLUX and similar. The synchronous endpoint is used, so prefer a fast model. The only provider that can produce **video** |
| `openai-image` | Yes | Any endpoint exposing `POST {baseUrl}/v1/images/generations`: OpenAI, LiteLLM, compatible gateways |
| `cloudflare-workers-ai` | Yes | Generous free tier. Needs an account id and a token with the Workers AI permission |
| `sd-webui` | No | Your own Automatic1111, Forge or SD.Next instance started with `--api`. Nothing leaves your machine |
| `none` | — | Muse still runs. Image slots get palette-derived placeholders |

### Three image profiles

The three jobs are genuinely different, so they have separate settings.

**`content`** produces the pictures placed in the screen: hero images, products,
backgrounds. There can be several per screen, so it should be fast and cheap.
This is the original zero-configuration path, and Pollinations is its default.

**`inspiration`** produces the single art-direction reference shown to the model
— Muse's inspiration plate, made on every Muse run whose pictures are generated.
It has to be convincing, so it is worth a slower and more expensive model.
Leaving its provider empty makes it fall back to `content`.

**`edit`** does image-to-image: an existing picture goes in, a derivative comes
out. It is the profile behind Motion Ultra's variants. Optional like
`inspiration`, but optional **the other way round**: leaving it empty falls back
to nothing at all, and means image-to-image is off on this instance. A
text-to-image model handed a source image would return a picture drawn from the
prompt alone, presented as a derivative of the user's own — and nothing
downstream could tell the two apart. Borrowing the `content` profile's key would
therefore be exactly the lie this profile exists to prevent.

Its provider list is shorter than the others, and the panel says why: only `fal`,
`openai-image`, `cloudflare-workers-ai` and `sd-webui` accept an input image.
Pollinations cannot — its API takes a URL that **its** servers fetch, and Mocky's
images are served only by your own instance. The default models differ from the
text-to-image ones too (`fal-ai/flux/dev/image-to-image`,
`@cf/runwayml/stable-diffusion-v1-5-img2img`): inheriting the others would ship a
profile configured to fail. The "Test" button sends a real source image, because
a text-to-image test passes against a model that cannot edit at all.

> `sd-webui` is called by Mocky's own server and points at a local address by
> definition, so it **deliberately bypasses** the SSRF guard applied to untrusted
> URLs. Only an administrator can set it.

---

## Scroll-driven video

Two independent prerequisites. **Admin → Videos** reports them
separately, because they are fixed in completely different places.

| Prerequisite | Detail |
|---|---|
| A video provider | `fal` only. No other configured provider has a text-to-video endpoint. The default model is `fal-ai/ltx-video` |
| `ffmpeg` | Shipped in the Docker image. Running from source, install it yourself |

`GET /api/videos/availability` returns
`reason: 'no-provider' | 'no-key' | 'no-ffmpeg' | null`, ordered by what to fix
first.

**Importing your own clip needs only `ffmpeg`** — no provider, no key, no cost.
An instance that has never configured fal can therefore use the whole feature
with its own footage.

---

## Motion Ultra

A different feature from the one above, and the singular is how you tell them
apart in the code: `server/videos/` cuts scroll sequences, `server/video/` builds
films. This one turns images from the media library into an `.mp4`.

It is **off by default and its renderer is not installed by default**, which is a
licensing decision rather than a technical one. Remotion is free for individuals,
non-profits and companies with up to three employees, and its licence does not
address redistribution inside a self-hosted product — so it lives in a separate
image nobody builds by accident. Why the whole feature is shaped around that is
in [Motion Ultra](video-export.md).

Three steps, in this order.

**1. Build and start the worker.** From the repository root:

```bash
docker compose --profile video-export up -d --build
```

Without `--profile video-export` nothing here is built, created or started, and
`docker compose up -d` behaves exactly as it did before. Building this image is
the moment the licence question becomes yours: read
<https://www.remotion.dev/> first, and note that the threshold counts **your
organisation's employees, not this instance's accounts**.

**2. Turn it on in Admin → Motion Ultra.**

| Setting | Detail |
|---|---|
| Enable Motion Ultra | The master switch. Off, nobody exports, whatever the scope says |
| Scope | `Everyone`, or an allowlist. An administrator is **not** allowed implicitly — a render costs CPU and is counted per account, so access is granted explicitly, to yourself included |
| Render worker URL | `http://video-worker:3030` by default, which is the compose service name on an internal bridge. It looks like it should not work — it is the third administrator-only bypass of the SSRF guard, and the reasoning is in [the invariants](architecture/invariants.md) |
| Remotion licence key | Optional. Stored server-side, never returned to the browser. Entering one turns on the outbound telemetry a licensed render requires from Remotion 5.0 onwards; with no key the worker container has no network egress at all |

The panel probes the worker and reports `Available` with its version,
`Unreachable`, `Not configured`, or an address it refused before making any call.
That last one is worth reading carefully: nothing was contacted, so restarting
the worker changes nothing — only `http://` and `https://` are accepted.

**3. Use it.** `More → Motion Ultra` inside a project. Twenty scenes at most, two
minutes at most, and no audio.

Variants — "Start from an image" in that panel — are the one part that leans on
another setting. With an `edit` image profile configured they are real
derivations of your picture; without one they are siblings born of the same text,
and the panel says which before you spend the provider calls.

---

## MCP servers

Local MCP servers are declared in `mocky.mcp.json` at the repository root and
spawned by the back end over stdio. The shipped file declares one server:

```json
{
  "mcpServers": {
    "fetcher": {
      "command": "npx",
      "args": ["-y", "fetcher-mcp"],
      "autoStart": false,
      "role": "inspiration-fetch",
      "idleTimeoutMs": 300000
    }
  }
}
```

The router maps semantic **roles** to whichever server exposes a matching tool,
so you can swap servers without touching code. Health is reported at
`GET /api/mcp/status`. Details are in the
[inspiration engine](muse/inspiration-engine.md) page.

A missing or invalid file is never fatal. It produces an empty server list, and
Muse falls back to its offline pattern library.

These are the servers Mocky **uses**. Letting Claude or ChatGPT use Mocky is
the other direction, and another page: [Connecting an assistant](mcp.md).

---

## Maintenance commands

```bash
npm run backup           # → backups/mocky-YYYY-MM-DD-HHmm.zip
npm run backup -- <dir>  # write somewhere else
npm run check:vendor     # verify the vendored bundles against their hashes
npm test                 # vitest run, the full suite
npm run test:watch
```

`npm run backup` is plain Node and reuses the repository's own dependency-free
ZIP writer, so it behaves identically on Windows, macOS and Linux.

For a Docker instance, copy the data out of the volume first:

```bash
docker compose cp mocky:/app/server/data ./server/data
npm run backup
```

The archive contains password hashes and session tokens. `backups/` is
git-ignored; keep it that way.

---

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Every page is a 404 but the API answers | `npm start` without `npm run build`. `/api/health` reports `frontendBuilt: false` |
| Sign-in cannot reach the back end | You ran `npm run dev` instead of `npm run dev:all` |
| `EADDRINUSE` on startup | Another Mocky is on the port. Use `MOCKY_PORT=8788 npm start` |
| Nine failed logins lock out the whole instance | A reverse proxy without `TRUST_PROXY=1`. Every request appears to come from `127.0.0.1`, so the rate limit becomes one shared bucket |
| HTTP 401 or 403 from the provider | Missing or invalid key. In instance mode the browser's key is ignored; the administrator's key is the one that counts |
| A screen is cut off mid-string | The model hit its output cap. Mocky detects this through `done_reason` or `finish_reason` being `length` and says so, instead of leaving a cryptic syntax error |
| Blank preview, console full of `origin 'null'` CORS errors | The mockup tried to navigate away from itself. The parent reloads the `srcdoc` and shows a "links are inert" notice |
| Muse does nothing | Muse requires the back end. In pure `localStorage` mode the toggle is hidden |
