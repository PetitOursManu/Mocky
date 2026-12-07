<p align="center">
  <img src="public/favicon.svg" width="96" alt="Mocky logo" />
</p>

<h1 align="center">Mocky</h1>

<p align="center">A self-hosted, chat-to-UI generator — describe a screen in natural language and get a real React + Tailwind component, live, on an infinite canvas.</p>

<p align="center">
  <a href="https://github.com/PetitOursManu/Mocky/actions/workflows/ci.yml"><img src="https://github.com/PetitOursManu/Mocky/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
</p>

<p align="center">
  <img src="docs/assets/ui/readme-welcome.webp" width="900" alt="Mocky's first composer: the format, the prompt, the options as tiles (DESIGN.md, Three directions, Creative, Muse, Diagrams, Flows, screenshots of a site) and the Muse panel below." />
</p>

<p align="center"><sub>Describe a screen, pick a format, and let ✨ Muse build the art direction. — <a href="docs/DESIGN-SYSTEM.en.md">design system</a></sub></p>

<p align="center">
  <img src="docs/assets/ui/readme-project.webp" width="900" alt="An open project: the creation workshop on the left, the screens and a flyer on the canvas, the inspector on the right with the project's palette." />
</p>

<p align="center"><sub>A project: the creation workshop, the canvas and its screens, and the inspector.</sub></p>

<p align="center"><strong>English</strong> · <a href="README.fr.md">Français</a></p>

---

> **Why it works this way —** Chat-to-UI tools normally run on someone else's servers with someone else's model, which means your prompts, your screens and your brand rules all leave your machine, and your access can be withdrawn without notice. Mocky inverts that arrangement: the model endpoint is a URL and a key you supply, the art direction is a Markdown file you keep, and the whole application runs from a container you start yourself.

Mocky is a self-hosted alternative to tools like Google Stitch / openStitch, built around two ideas:

- **Your model, your key** — Ollama Cloud first, and fourteen others to pick from in Settings (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, xAI, Moonshot, OpenRouter, Groq, Together, Fireworks, Cerebras, Hugging Face, or any OpenAI-compatible endpoint): a base URL and an API key sent from your browser, so you own your model access. Each model has a **thinking level** (Auto, Off, Low, Medium, High): set by the administrator on the instance's models, by each person on their own key — see [Thinking level](docs/getting-started.md#thinking-level).
- **A portable design system (`DESIGN.md`)** — plain Markdown (color tokens, typography, spacing, component patterns) that Mocky prepends to every generation so screens stay on-brand across sessions. Each project also keeps a **direction of its own**, set once and left alone, so its screens look like one product; `DESIGN.md` is what a project falls back on until it has one.
- **Generation tuned for real UIs** — the system prompt forbids wireframes, gray placeholders, and "Lorem ipsum"; it asks for finished, interactive components with real copy, hover/focus states, and modern Tailwind styling.
- **Optional "Sign in with Dashy" SSO** — let users authenticate through a [Dashy](https://github.com/PetitOursManu/Dashy) instance and find their Mocky projects without another password.
- **Optional "Sign in with Kosmy Board"** — OpenID Connect with your Kosmy Board: one click from the sign-in page or from the Board's "Open" button, accounts linked by their owner.

## Features

> **Why it works this way —** Every entry below closes the same gap: a model can write JSX in seconds, but a screen only becomes useful once it has real copy, real colours, real interaction and somewhere to live. So this is not a catalogue of independent toys — the canvas, the runtime capabilities, Muse, the interaction links and the export are the successive steps that carry one sentence of description all the way to something you can click, show and hand over.

- 🧠 **Chat-to-UI generation** — describe a screen, get a self-contained React + Tailwind component.
- 🧩 **Screen types** — tell Mocky what kind of screen it is making (dashboard, planning, kanban, data table, landing page, pricing, product page, checkout, sign-in, onboarding, settings, messaging, booking, blog article, portfolio) and it knows the sections, components and data that kind of screen expects. The type chosen stays armed for the next screen of the project.
- ✍️ **Improve my prompt** — one button rewrites a few words into a complete brief (sections, realistic content, states), in the form factor and type you picked; your own text comes back with one click.
- 📄 **Documents, not only screens** — flyer, poster, report, documentation, résumé, invoice or quote, certificate, restaurant menu, business card: fixed pages in A4, A3 or US Letter, portrait or landscape, or 16:9 slides, composed page by page. **Download** gives a PDF at 500 dpi whose blanks are real fillable fields, a `.pptx` whose text stays editable in PowerPoint or Google Slides — or a second `.pptx` for **Canva** in which backgrounds, shapes, outlines and pictures are separate elements you can move, recolour or delete — or PNG images. When content runs past the page, **right-click → Fit to page** asks the model to win back the measured pixels, and keeps the result only if it fits. Before downloading, **Check** measures the real file: picture resolution, safe area, bleed, cut text, QR codes, and what the Canva `.pptx` flattens.
- 📊 **Visuals — a text as a diagram** — paste a text and get its structure drawn: a flowchart, a cycle, a winding road, an iceberg, a pyramid, a Venn, a radar… 119 hand-drawn families, 90 of them for a theme (health, education…), in your project's look. Mocky proposes the ones that fit, you pick; the model writes the content and Mocky's own layout draws it, so switching a cycle to a pyramid, or making a square copy of a 16:9 visual, costs no model call. A figure your text never gave is taken out. **Illustrate a text** cuts an article (pasted, `.md` or `.docx`) into blocks and makes one visual per block. Exports as PNG, PDF, SVG, or a PowerPoint whose boxes and straight connectors are shapes; Claude or ChatGPT can make one with `create_visual`. See [Visuals](docs/visuals.md).
- 🗞️ **Flyers, leaflets, magazines and books** — a flyer from A6 to A3, in DL or a 21 cm square, flat or **folded** (bi-fold, roll and Z tri-folds, gate fold, four-panel accordion) with each panel placed where the paper really folds. With **Flows** on, a flyer gets its recto and verso and a post becomes a carousel. A **magazine** or a **book** starts as four pages — covers and two inside pages — under one art direction of its own, then grows one page at a time. See [Documents](docs/documents.md).
- 🔤 **About 200 typefaces**, served by Mocky itself, that any screen can name — sans, serif, display, slab, script, handwriting, mono, retro… See [Fonts](docs/fonts.md).
- 🏷️ **My brand** — your logo, colours, typefaces and tone kept once in your account, and applied to a project with one button. Any web screen also exports as a **whole-page PNG** or a **PowerPoint** with editable text. See [My brand](docs/brand.md). Several brands per account (Elisa30, Chez Elisa30…), each with its logo, palette, pictures and rules; a project picks one.
- 📏 **Rules kept from your corrections** — after an edit, Mocky offers to keep what you asked as a rule ("plate fully visible", "no faces"), for the project or for the brand; every later screen and touch-up follows it, and a request still wins over a rule. See [My brand](docs/brand.md).
- 🎯 **Campaign Studio** — one brief becomes an A3 poster, an A4 flyer, an Instagram post and story, a LinkedIn and a Facebook visual, each **composed for its own format** rather than resized, sharing the key facts, the art direction and one key visual. Change the date in the brief, then pick which pieces to update: where a piece writes the old value as it is, the text is replaced in place with no model call; otherwise one targeted touch-up. See [Campaign Studio](docs/campaign.md).
- 📥 **Start a campaign from a PDF** — import the weekly menu or a programme: it is read in your browser, and you check the text (which becomes the brief), the pictures found and the pages before anything is sent; the key facts are then read from it and the pictures are chosen for the pieces. See [Starting from a PDF](docs/campaign.md#starting-from-a-pdf).
- 📦 **Publication pack** — a caption written for Instagram, Facebook and LinkedIn and a text alternative for every visual, editable and copyable, then one `.zip` with the visuals (print PDF, PNG per page), the captions, the text alternatives and a summary table. See [Publication pack](docs/campaign.md#publication-pack).
- 📅 **Editorial calendar and Calendy** — date each piece, see the month, export `.ics` and `.csv`, and send the posts to [Calendy](docs/campaign.md#editorial-calendar) as ideas to validate, with their pictures and captions. Mocky never validates or publishes for you.
- 📣 **Social media posts** — Instagram, Facebook and LinkedIn visuals in the sizes the platforms ask for (1:1, 4:5, a 9:16 story, 1.91:1), one image or a carousel of several; exported as PNG at exactly those pixels, or as a PDF for a LinkedIn document post.
- ✨ **Muse — design intelligence** — on by default, it turns a prompt into a distinctive art direction with real copy, a coherent palette, and real pictures for the page (see [✨ Muse](#-muse--design-intelligence) below). Grounded in live award-winning references via local MCP servers; zero keys required.
- 🎨 **Production-ready output** — the prompt enforces real colors, spacing, rounded corners, shadows, interactive states, and realistic content (no wireframes).
- 🔎 **Quality pass, on demand** — right-click a screen and Mocky checks what it generated against 59 deterministic rules plus a judged pass, opens it and scrolls it to look for visible defects, scores it out of 20, and can correct what it found (see [Quality pass](#quality-pass) below). Never automatic.
- 🎞️ **Motion Ultra** — on every new screen, for the accounts given it: it storyboards the screen, generates a series of ×3 or ×6 pictures for it in one shared style, and writes it as a motion-led page: living backgrounds, glass, display type, scroll reveals. See [docs/motion-ultra.md](docs/motion-ultra.md).
- 🎲 **Normal or Creative** — a project setting. Creative asks new screens (and Muse's dossier) for bolder, less expected layouts inside the same art direction; palette, typefaces and accessibility stay put, the corrections never change, and a faithful reproduction ignores it. Off by default: Normal sends exactly the requests it always did. See [The options under the field](docs/interface.md#the-options-under-the-field).
- 🖼️ **Infinite canvas** — a Stitch-like dotted board; pan/zoom, real-size resizable frames, Windows-style multi-select (click / Ctrl-click / marquee), arrange-to-grid, **Fit all** and **Zoom to the latest screen**. The framing is kept as an intention rather than as coordinates, so it recomputes itself when the window or a side panel changes size — and releases the view the moment you pan or zoom by hand.
- ▶️ **Interact mode** — click buttons, hover states and animations run live, right in the grid.
- ✦ **Real motion, safely** — eleven animation presets and three components behind a single `<Animated preset="…">` wrapper, powered by [Motion](https://motion.dev). The generating model never writes animation code: it picks a name from a closed list (see [Animations](#animations) below). One switch in a screen's menu holds it still.
- 🎞️ **Scroll-driven video** — Muse can generate (or you can import) a clip and let the visitor scrub through it with the scroll wheel, pinned full-height.
- 🎬 **Motion Ultra** — an `.mp4` composed for a screen: a model builds each scene out of a closed catalogue of typed blocks — type, charts, pictures, animated icons, 3D set pieces — over a ground that can move, and a hand-written renderer draws it. It never writes a frame of rendering code (see [Motion Ultra](#motion) below). It can be decided by your prompt alone, and a film meant to sit under a page can loop with an invisible seam. Off by default, and its renderer is a separate opt-in container.
- 🎛️ **Libre — the model may write its own effects** — its own CSS, keyframes, SVG, canvas and WebGL when Mocky's catalogues cannot say it, in the same isolated preview. Always on. See [Libre mode](docs/libre.md).
- 🧊 **Real 3D, rationed** — a screen can carry a WebGL object (a lit sphere, a turning knot, a crystal, a torus, a globe of dots, cards floating in depth, a cluster of bubbles, a field of points, a tunnel, a rippling surface) through one closed component, in your palette's two colours. The model never writes three.js, the library is vendored and hash-pinned, every scene is procedural — the preview's CSP forbids fetching a model — and the canvas hands out the browser's sixteen WebGL contexts itself, so a scene off-view holds its last frame instead of blanking one you are looking at. Depth that costs no context (a card tilting towards the cursor) is a preset beside the flat ones.
- 🖼️ **Media library** — every generated image and sequence in one place, plus **your own** images and clips. Muse builds its art direction *from* what you select. **Cut out** removes a picture's background.
- 📷 **Free stock photos instead of generated ones** — with a free Pexels or Pixabay key, the composer's `Images · AI / Free` switch makes Muse and Motion Ultra use real photos: the model writes the search, a vision model looks at the thumbnails and picks one — or none — and the page is then written looking at the photos it embeds. Searchable by hand in Media too; who may use it is an Admin list. See [Free stock photos](#free-stock-photos).
- 🕰️ **Versions and branches** — save the project or one screen, compare two states side by side screen by screen, and go back to any of them (the current state is saved first, so going back costs nothing) — or keep an older screen beside the current one, so both stay on the canvas. A branch tries another art direction on the same project without risking the first one. Kept on your server, never a model call. See [Versions and branches](docs/versions.md).
- ✅ **Send for approval** — a link that needs no account: your client browses the screens, pins numbered comments on them, and approves the project or asks for changes; once approved, the button greys out and reads Approved. The project's status — Draft, In review, Changes requested, Approved — shows on its card, and you answer on the same board. What they approve is frozen. See [Sending a project for approval](docs/review.md).
- 🧭 **Working prototypes** — with `Flows` on, forms check what is typed and act on it, sign-in is simulated, filters really filter and the cart is shared between screens in the demo; the screens a flow leads to (an account page after a sign-in, a cart, a confirmation) are created automatically. Record demo scenarios — "signed-in customer, two items in the cart" — and start the demo from them. See [Working prototypes](docs/flows.md).
- ✋ **Move an element without a model** — in Modify mode, drag a selected element to reorder it among its neighbours, or drop it on a cell of a CSS grid; Alt+arrows do the same from the keyboard. The screen's code is rewritten in place, and Revert undoes it. See [In Modify mode](docs/interface.md#in-modify-mode).
- 🗒️ **Private notes on a screen** — jot what works and what to try next on each frame; the notes are yours alone and never reach a model (invariant I9).
- 🔒 **Lock an element** — in Modify mode, lock a logo, a photo or a headline: no AI touch-up can change it, and one that removes it is refused. "Redo the background but keep the title and the plate exactly." See [In Modify mode](docs/interface.md#in-modify-mode).
- 🧩 **Reusable blocks** — save a header, a partners band, a card or a footer, insert it into other screens, and carry a change to every copy, in this project and others — offered, never applied unasked. No model call. See [Reusable blocks](docs/templates.md#reusable-blocks).
- 📱 **Phone, tablet and desktop side by side** — right-click → Compare: the same screen at 390, 820 and 1440 px, scrolling together, with what overflows outlined at each width; one correction for all three, measured again before it is kept. See [The size comparison](docs/interface.md#the-size-comparison).
- 🌐 **Translate a screen** — a translated copy beside the original, in eleven languages: only the words go to the model, and the layout stays exactly as it was.
- 👁️ **See it as others do** — the canvas shown with protanopia, deuteranopia, tritanopia, achromatopsia or blurred vision, from the zoom bar; nothing is rebuilt and nothing exported changes.
- 🎨 **Change a colour once** — change a colour or a typeface of the direction, and Mocky offers to apply it to the screens that still use the old one, exact values only.
- 🔗 **Interaction links + Demo mode** — bind a real element of one screen to another, drawn on the canvas as cables between the screens, like a mind map (one button hides them all); then play the clickable prototype, and switch screens from the demo's own bar.
- 📱 **Format presets & device frames** — Mobile (iPhone) / Desktop / Tablet. In Demo mode each screen is shown inside a line-drawn laptop, tablet or phone; a printed document is held in a drawn hand, and a social post is seen on a phone, in its feed — or full screen for a story.
- 🔔 **A chime when it is done** — if Mocky is not the tab you are looking at, a short sound tells you a generation has finished (Settings → Notification).
- 🎨 **Design system + style presets** — load/paste a `DESIGN.md` or pick a built-in visual style (17 presets); it drives every generation.
- 🧭 **One direction per project** — a project's screens share a single design direction, plus the same product name and logo, instead of re-inventing all three on every generation. **New direction** in the composer is the one-shot override: the next prompt rewrites the direction, then the switch clears itself.
- ✂️ **Screenshot annotations** — snip a region of a screen into the chat as numbered references, attached to (vision) generations.
- 🔁 **Reproduce or redesign an existing site** — attach screenshots of a site in the composer (button, paste or drop) and choose **Reproduce** (same layout, copy and colours) or **Redesign** (same content, new design from the project's direction or Muse). A vision call reads the site's content first, long pages are cut into legible parts, and the site's pictures are replaced by free or generated ones in the same places. The screenshots are never stored. See [the composer](docs/interface.md#screenshots-of-an-existing-site).
- 📦 **Projects & export** — multiple projects in nested folders, with a folder tree on the left: drag projects and folders into one another, rename or create in place, a menu on right-click; per-screen `.tsx` download, and a runnable Vite project as `.zip`. Or [send the file](docs/documents.md#sending-to-an-application) to Calendy, an online folder (WebDAV) or an automation (n8n, Make, Zapier).
- 🧱 **Start from a model** — keep a design direction, or a whole project (direction, settings and screens), and start a new project from it: from Media → Design, or from the first composer's **From my designs** row. Templates show pictures of their screens, and can be grouped into named **sections**; a whole section fills a new project in one click. See [Templates](docs/templates.md).
- 📝 **Fields to fill, and a series from a CSV** — mark what changes from one week to the next (title, date, dish, price, photo) and fill it in a form, written in place with no model call; or import a CSV and get one filled copy per row — product sheets, named invitations, menus. See [Templates](docs/templates.md).
- 🎚️ **Several models to choose from** — an administrator offers up to four text models, each to everyone or to chosen accounts, and each person picks theirs in the composer. See [Models to choose from](docs/admin-dashboard.md#models-to-choose-from).
- 🆓 **A free plan for open sign-ups** — accounts on it write with a model that costs nothing (an OpenRouter `:free` model, a free-tier key, or one running on the server), take their pictures and footage from the free libraries, and never reach the paid generators; a daily limit shares the free key fairly. New accounts start on it by default, and an admin moves anyone to standard in one click. See [The free plan](docs/free-plan.md).
- 👤 **Optional accounts + SSO** — sign in to a Mocky instance and your projects + DESIGN.md sync across devices (self-hosted backend, no cloud). With a [Dashy](https://github.com/PetitOursManu/Dashy) instance, users can also **"Sign in with Dashy"** and reuse their projects. Without an account everything stays in your browser's `localStorage`.
- 🚚 **Maintenance mode and server migration** — an admin can make the instance read-only for everyone else, and move the whole instance — accounts, projects, keys, images, clips, films — to another server piece by piece: the new server pulls, end-to-end encrypted with a one-time code, checks itself first (Node, version, disk, ffmpeg, render worker, SSO…) and replaces nothing until you confirm. Sessions are never transferred. See [Maintenance and migration](docs/migration.md).
- 📊 **Admin dashboard** — Admin is one page with a menu on the left: who is connected and what each person is doing right now (the type of action, never the prompt), the machine's processor, memory and graphics card live, how each provider has been answering, every signed-in device with a way to close it, an audit log of sign-ins and admin actions, and an announcement shown to everybody. A search bar finds any setting by a word you remember ("Pexels", "sign-ups", "Jev"), in either language. See [The admin dashboard](docs/admin-dashboard.md).
- ⚖️ **Project audit and decision model** — audit a whole project against a six-criterion grid that Muse words for its goal: a score per page and for the project, the expected elements found or missing, and a synthesis of strengths, problems and actions. Run it again and each criterion shows how it moved. When an administrator sets up a decision model — [Jev](https://typesafe.ai/blog/introducing-system-one-models-and-jev) from TypeSafe, OpenRouter, Vercel or Opper — it answers the short scored questions (the audit, Polish's judged pass, the deep SEO pass) far faster than a text model, with a measured confidence; without one, the text model answers and the confidence reads "not measured". See [The decision model](docs/decision-model.md).
- 🤖 **Design from Claude or ChatGPT (MCP)** — an administrator can let chosen accounts connect an assistant. You ask Claude or ChatGPT for a screen, it asks what it needs to know, Mocky makes the design with its own pipeline — screen types, Muse, pictures — in your account, and the assistant hands back a picture of it and a link to the project. Off by default, HTTPS only, OAuth with consent given in Mocky — or, for an assistant configured by hand, an assistant key the account makes for itself, read-only or read and write. See [Connect Claude or ChatGPT](#connect-claude-or-chatgpt-mcp).
- 🌗 **Two themes** — Papier and Encre, both first-class: same tokens, neither patched on top of the other. Every pairing is checked against WCAG AA by a test that reads the real token file.

## Tech stack

> **Why it works this way —** Anything a self-hoster must install separately — a database, a native module, a background worker — is one more thing that can be missing, mismatched or left unpatched on their machine, and Mocky is meant to start with a single command. So its state is plain files on disk, its backend is a small process, and the only program it expects to find outside itself is the one that handles video; when that is absent, a single feature reports itself unavailable and nothing else notices.

React 18 · TypeScript · Vite · Tailwind CSS 4 on the front, and a tiny **Node + Express** backend (JSON file store, no database) for accounts, project sync, the media library, Muse, scroll sequences and the model proxy. The previews compile each generated screen with a vendored Tailwind CSS 3 — kept on purpose, so screens already made keep rendering the same — and [Motion](https://motion.dev) is vendored for them too; `ffmpeg` is the one external binary — it cuts a video into the frames a scroll sequence scrubs through, and everything else works without it.

## Quick start

> **Why it works this way —** Several of Mocky's routes spend real money — model calls, image generation, video frames — and its store holds work that belongs to named people, so the instance identifies its callers before it does anything at all, and the very first person to arrive is the one it hands the keys to. The two prerequisites below are alternatives rather than a list: the container image arrives with every optional part already inside it, while a source checkout expects you to supply the runtime yourself.

**Prerequisites:** Docker, *or* Node 22.12+ (see `.nvmrc`). Nothing else — no database, no native modules. That floor is set by the anti-pattern detector behind the [quality pass](#quality-pass), and Node 20 left support in April 2026 anyway.

**Mocky requires an account.** The first one you create becomes the instance admin, and only an admin can add other users or configure an instance-wide model. There is no anonymous mode: projects, the image library and Muse all live behind a session.

### Docker (recommended)

> **Why it works this way —** The image is the recommended path because every optional part is already inside it — the video tool, and the headless browser Muse uses to look at live references — so nothing quietly degrades on a machine that happens to lack them. Its port binding is the more interesting default: a container published on every interface is reachable by anything else on the network, and this is an application whose buttons cost money to press, so the mapping starts on the loopback address and widening it has to be typed out on purpose.

```bash
git clone https://github.com/PetitOursManu/Mocky.git
cd Mocky
docker compose up -d --build
```

Mocky is live on **http://localhost:8787**. Data (accounts, projects, sessions, generated images) persists in the `mocky-data` Docker volume.

> The port is published on `127.0.0.1` only, so the instance is not reachable from your network. Several routes spend your model credits, so that is the safe default. To expose it deliberately, set `MOCKY_BIND=0.0.0.0` in `.env` — and read [Reverse proxy / HTTPS](#reverse-proxy--https) first.

| Command | Description |
|---|---|
| `docker compose up -d --build` | Build image and start in background |
| `docker compose logs -f` | Follow logs |
| `docker compose ps` | Status, including the health check |
| `docker compose down` | Stop and remove container (data preserved in the volume) |
| `docker compose down -v` | Stop and **delete all data** (volume removed) |

### Local development

> **Why it works this way —** Two processes exist because they do unrelated jobs: one compiles and hot-reloads the interface as you edit it, the other owns everything that has state. Running only the first therefore produces an application that renders perfectly and can never let you in, which is why the combined command is the recommendation rather than a convenience.

```bash
npm install
npm run dev:all        # Vite + backend together — this is the one you want
```

Then open **http://localhost:5173**.

> `npm run dev` starts the **web server only**, with no backend. Since Mocky needs an account and accounts live on the backend, the sign-in box will tell you it cannot reach it. Use `dev:all` unless you specifically want the frontend alone.

**Production build:**

```bash
npm run build          # builds the frontend to dist/
npm start              # backend serves dist/ + API + model proxy on :8787
```

### First run

> **Why it works this way —** An instance with no accounts has nobody who could grant the first administrator its rights, so the rule is positional — whoever registers first receives them — and nothing downstream can undo that, which is why the warning about the credentials is not decorative. Only one of the two model configurations can be in force at a time, and the reason is accounting: an admin-configured key is spent by the server on everyone's behalf, so a per-browser key still active beside it would make it impossible to say whose credits a generation just consumed.

1. Open Mocky. The sign-in box appears and **cannot be dismissed** — that is by design.
2. Create the first account. **It becomes the admin.** Keep the credentials; there is no password-reset flow, and promoting another account means editing `server/data/users.json` by hand.
3. Configure a model — two ways, and they are mutually exclusive:

   - **Per browser** (default) — **Settings** → provider `Ollama Cloud`, base URL `https://ollama.com`, your API key, then pick a model from the list and hit **Test connection**. The key is kept in that browser's `localStorage` and never reaches the server.
   - **Instance-wide** (admin) — **Admin** → *Modèle de texte*. The key is stored server-side and used for everyone; each user's own Settings are then greyed out. Pick this if you would rather not paste a key into every browser.

4. Describe a screen and generate. ✨ **Muse** is on by default and builds a full art direction with real copy and pictures first; switch it off in the composer for the plain generation — see [✨ Muse](#-muse--design-intelligence).

### Housekeeping

> **Why it works this way —** Each of these replaces something that used to be a documented one-liner and did not survive contact with reality: a shell backup recipe whose syntax has no equivalent on Windows, and a "trust the vendored bundles" policy with nothing actually checking them. Turning the first into a dependency-free script makes it behave the same on every operating system, and the second re-hashes each file against a recorded manifest — those bundles are minified, they execute beside model-generated code, and a few altered bytes in one would pass any human review.

```bash
npm run backup         # → backups/mocky-YYYY-MM-DD-HHmm.zip
npm run check:vendor   # verify the vendored browser bundles against their hashes
npm test               # the full suite
```

`npm run backup` is plain Node and works identically on Windows, macOS and Linux. For a Dockerised instance, copy the data out of the volume first:

```bash
docker compose cp mocky:/app/server/data/. ./server/data
npm run backup
```

## Docker deployment

> **Why it works this way —** A self-hosted instance is only as recoverable as its state is easy to find, so Mocky keeps all of it in one writable directory and treats the container itself as disposable: rebuild the image whenever you like, re-attach the same directory, and nothing is lost. Everything in this chapter follows from that single split between an image you can throw away and a directory you cannot.

### Architecture

> **Why it works this way —** The tools that turn typed source into a browser bundle are large, numerous, and needed exactly once. A two-stage build lets the first stage hold all of them while the second inherits only their output, so what ends up on the running machine is the compiled interface plus the handful of packages the server genuinely calls — a smaller image to move around, and less code sitting on something you have exposed to a network.

The Docker image is a **multi-stage build** based on `node:22-slim`:

- **Stage 1 (builder)**: installs all dependencies, runs `npm run build` → produces `dist/`
- **Stage 2 (runtime)**: installs only production dependencies, copies `dist/`, `server/`, and `public/` from the builder. Runs `node server/index.js`.

The Express server serves the built frontend, the `/api` endpoints (auth, data sync), and the `/__provider` proxy (SSRF-guarded reverse proxy to the model provider).

### Environment variables

> **Why it works this way —** A self-hosted tool that demands configuration before it will start is a tool most people never see running, so every setting here has a working default and the important choices are made in the interface instead. What is left in the table are the assumptions those defaults quietly encode — where the state is kept, whose address a request appears to come from, what Mocky's public URL is — and each of them stays correct right up until you put something else in front of the server.

All environment variables are **optional**. Mocky runs out of the box: accounts are created from the sign-in screen and the model provider is configured in the UI.

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8787` | Port the Express server listens on. **Source installs only** — under Docker the compose file pins it, and the host-side port is the left-hand number in `ports:` |
| `MOCKY_PORT` | _(unset)_ | Overrides `PORT` for the backend. Useful in dev: a tool that injects `PORT` to configure Vite won't push the backend onto Vite's port. Leave unset in production and use `PORT` |
| `MOCKY_HOST` | `127.0.0.1` | **Source installs** — which interface the server itself listens on. Loopback by default, so `npm start` does not put an instance with open sign-ups on your network. Set `0.0.0.0` to reach it from another machine. The Docker image sets `0.0.0.0` and you should leave it alone: a container listening on loopback cannot be reached through its published port |
| `MOCKY_BIND` | `127.0.0.1` | **Docker only** — the host interface the container publishes on. `0.0.0.0` exposes Mocky to your network; do that only on a network you trust, or behind a reverse proxy |
| `MOCKY_DATA_DIR` | `server/data` | Where the JSON store lives. Point it at a mounted volume to keep state outside the app directory. **Do not set it under Docker** — the volume is already mounted at `/app/server/data`, and changing the path moves your state back out of it |
| `TRUST_PROXY` | _(unset)_ | Set to `1` (or a hop count, or an Express `trust proxy` value) **when Mocky sits behind a reverse proxy**. Without it every request looks like it comes from `127.0.0.1`, so the login rate limit becomes a single instance-wide bucket — nine failed attempts a minute and nobody can sign in. Also required for the fail2ban jail in `deploy/fail2ban/` to ban real clients rather than your proxy |
| `MOCKY_MAX_STORAGE_MB` | `10240` | Ceiling on the media libraries (images, scroll sequences, and exported films). Past it, uploads and generations answer `507` with a clear message. Without a ceiling one account can write ~4 GB/min through video uploads, and a full volume also stops accounts, sessions and projects from being saved — silently, because the stores swallow their write errors. `0` disables the limit |
| `NODE_ENV` | `production` | Enables optimised serving. Cookie security is derived from the actual connection, not from this |
| `SSO_SHARED_SECRET` | _(unset)_ | HS256 secret shared with Dashy for SSO. Must match Dashy's `SSO_SHARED_SECRET`. Together with `SSO_DASHY_URL`, enables "Sign in with Dashy" |
| `SSO_DASHY_URL` | _(unset)_ | Public origin of your Dashy instance (e.g. `https://dashy.example.com`) |
| `MOCKY_ORIGIN` | _(unset)_ | Mocky's own public origin (e.g. `https://mocky.example.com`), used as the SSO token's `aud` claim and to build the callback URL. **Required for SSO** — without it SSO stays off and says so at boot. There is no fallback: the previous one read the caller's own `Host`/`Origin` header, which let the caller choose the audience it was checked against. **Required for [assistants (MCP)](#connect-claude-or-chatgpt-mcp) too, as an `https://` origin** |
| `MOCKY_RUNNER_CHROMIUM` | _(auto)_ | The Chromium the MCP runner drives. The Docker image installs one; set it on a source install that should serve assistants |
| `MOCKY_RUNNER_SWIFTSHADER` | _(on)_ | `0` stops that Chromium from falling back to software WebGL on a machine with no GPU (Libre screens' 3D thumbnails then come out without the scene) |
| `MOCKY_MCP_INSECURE_LOOPBACK` | _(unset)_ | `1` accepts an `http://localhost` origin for the MCP server — development and tests only, never on a server |

**Setting env vars in Docker.** `docker-compose.yml` reads a local `.env`:

```bash
cp .env.example .env
# edit .env, then:
docker compose up -d --build
```

The server also logs whether SSO came up at boot, so a typo in a variable name shows immediately:

```
Mocky backend on http://localhost:8787
SSO: disabled (set SSO_SHARED_SECRET and SSO_DASHY_URL in .env to enable)
```

You can equally hard-code values under `environment:` in `docker-compose.yml`.

### Volumes

> **Why it works this way —** Anything written inside a container disappears the moment that container is replaced, and replacing it is precisely what rebuilding does on every update. A named volume is a directory living outside the image that gets re-attached to each new container, so everything a user would grieve over survives an upgrade untouched — and disk planning should start from the video entry rather than from the JSON, since one sequence stores a clip together with the whole run of stills extracted from it.

| Volume | Mount point | Description |
|---|---|---|
| `mocky-data` | `/app/server/data` | JSON file store: accounts, sessions, per-user projects, the image library, the scroll sequences (`video-library/`, which is by far the heaviest — a clip plus up to 150 frames each) and the exported films (`video-exports/`, whole `.mp4`/`.webm` files, nothing prunes them). Named volume in docker-compose — persists across container rebuilds |

**Backing up data.** Copy the volume out, then use the bundled script — it is plain Node, so it behaves the same on Windows, macOS and Linux:

```bash
docker compose cp mocky:/app/server/data/. ./server/data
npm run backup
```

To restore: stop Mocky, unzip the archive over `server/data`, copy it back and start again.

```bash
docker compose stop
```

```bash
docker compose cp ./server/data/. mocky:/app/server/data
```

```bash
docker compose start
```

> **The trailing `/.` is the whole command.** `docker cp` copies a source
> *directory* **into** an existing destination directory. Both ends exist here —
> the Dockerfile creates `/app/server/data` and the volume mounts over it, and
> `server/data` appears on your machine the first time you run Mocky from
> source. So without the `/.` you get `server/data/data/users.json`: the copy
> reports success, Mocky starts with no accounts and no projects, and nothing
> anywhere says why. With `/.` you copy the *contents*, which is what you meant.
>
> Use `docker compose stop`, not `down`. `down` deletes the container, and
> `docker compose cp` then fails with "no container found".

> The previous `docker run -v $(pwd):/backup alpine tar …` recipe does not work on Windows: `$(pwd)` is not `cmd.exe` syntax, and under PowerShell it expands to a path that may contain spaces, which breaks the `-v` argument.

The archive contains password hashes and session tokens — `backups/` is git-ignored, keep it that way.

**Moving to another server?** Use **Admin → Maintenance and migration** rather than carrying a backup: the new server fetches everything itself, verified file by file, while the old one keeps serving users until a short final pass in maintenance. See [Maintenance and migration](docs/migration.md).

### Ports

> **Why it works this way —** Everything the browser needs arrives from one listener, which is less about tidiness than about origins: a page and the endpoints it calls that share a single address need no cross-origin negotiation, no preflight, and no second hole in a firewall. Which host port you map it to is therefore free to change — inside the container the number stays where it is.

| Port | Protocol | Description |
|---|---|---|
| `8787` | HTTP | Express server (frontend + API + provider proxy) |

To change the exposed port, edit `ports` in `docker-compose.yml`:

```yaml
ports:
  - "3000:8787"    # expose on host port 3000
```

### Health check

> **Why it works this way —** A health check is only worth having if it is capable of failing. The container used to poll a configuration endpoint that answers out of memory, so an instance whose disk had turned read-only, or which had been started without ever being built, reported itself in perfect health while being entirely unusable. Probing the two conditions directly — and naming which one gave way — is what makes the status line worth reading at all.

`GET /api/health` reports on the two things that actually break a running instance:

```json
{ "ok": true, "checks": { "dataWritable": true, "frontendBuilt": true } }
```

It answers `503` with a `detail` string when either fails — a read-only data directory, or `npm start` without `npm run build`. The container health check polls it every 30 seconds.

```bash
docker compose ps     # shows health status
curl -s localhost:8787/api/health
```

### Reverse proxy / HTTPS

> **Why it works this way —** A reverse proxy is the last hop before the application, so unless told otherwise the server reads the proxy's own address as the caller's — and a limiter that counts failed logins per address then counts every visitor as the same person. `TRUST_PROXY` makes it read the forwarded address instead; `MOCKY_ORIGIN` supplies the public URL the server can no longer work out for itself once it is no longer the thing browsers connect to; and TLS terminates at the proxy because there is no certificate handling in the server at all.

Behind Nginx, Caddy or Traefik:

- **Set `TRUST_PROXY=1`.** Otherwise every request appears to originate from the proxy, and the login rate limit collapses into one bucket shared by everyone.
- **Set `MOCKY_ORIGIN`** to your public HTTPS URL — required if SSO is enabled.
- Keep `MOCKY_BIND=127.0.0.1` (the default) and let the proxy reach Mocky over the loopback interface.
- Terminate TLS at the proxy. The Express server does not handle it.

Generate the SSO shared secret without needing `openssl` (which is not on a standard Windows `PATH`):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

Example Caddyfile:

```
mocky.example.com {
    reverse_proxy localhost:8787
}
```

Example Nginx:

```nginx
server {
    listen 443 ssl;
    server_name mocky.example.com;

    location / {
        proxy_pass http://localhost:8787;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## How generation works

> **Why it works this way —** Putting a hop of Mocky's own between the page and the model buys three things at once: the request leaves the browser same-origin, the destination can be examined before anything is dialled, and a single code path serves both a key that lives in your browser and a key configured for the whole instance. The two request shapes below differ only in what they carry, because an edit instruction that omits the component as it stands today is an open invitation for the model to rebuild the screen from memory.

All traffic goes to the provider's `POST /api/chat` through a reverse proxy:

- **New screen** — system prompt (output rules + the project's design direction + format hint) + your description. Once the project has a screen, the earliest one rides along too, so the product keeps its name and its logo; pin a screen as a layout reference and the whole shared chrome comes with it instead.
- **Edit a selected screen** — the same rules **plus the full current component code** and a strict "change only what's asked, preserve everything else" instruction. The model returns the complete updated component.

The model's response uses a **sentinel protocol** (`<<<MOCKY>>> ... <<<END>>>`) instead of markdown fences, so partial code can be extracted during streaming without waiting for a closing fence. The request uses `num_ctx: 32768` to avoid truncation on large components.

### Runtime capabilities

> **Why it works this way —** A model asked to hand-write an icon set or a chart in raw SVG spends hundreds of tokens on geometry that can be cut off mid-attribute, so it is given named components instead and their source is pasted into the preview ahead of whatever it wrote. Those files sit on Mocky's own server rather than on a public one, and a test keeps them there: a mockup that must reach a stranger's host before it can draw anything is a mockup that stops working whenever that host does, however sound the generated code was.

Mocky auto-detects what the prompt needs and injects capabilities into the sandboxed preview iframe:

- **Icons** (baseline, always loaded): 26 inline SVG icons under the `Icon.*` namespace. The prompt bans hand-written `<svg><path d="...">` to prevent truncation.
- **Charts** (conditional): 5 inline-SVG chart components (BarChart, LineChart, DonutChart, Sparkline, ProgressRing). No external chart library.
- **Animate** (conditional): the `<Animated>` wrapper plus `Ticker` and `CountUp`, backed by Motion — see [Animations](#animations).
- **ScrollVideo** (only when a sequence exists): `<ScrollSequence>`, the scroll-scrubbed hero, and `<PointerSequence>`, the same clip steered by the cursor wherever the prompt places it.
- **DaisyUI** (conditional): a vendored stylesheet for semantic component classes.

Capabilities are snippet-packs (vendored plain-JS source prepended to the generated code), stylesheets, or scripts. **Nothing is loaded from another origin.** That is the rule, and it is enforced by a test: the point was never the shape of the tag but the dependency — an unreliable third-party fetch would gate an otherwise-valid preview behind someone else's uptime. A file under `public/vendor/` is served by the same server as the page, is hash-pinned, and cannot fail independently of it.

> A retired capability is still *injected* for screens that were generated with it, but never *documented* to the model. That is how the old CSS-only animation pack (FadeIn, Marquee, BentoGrid…) keeps rendering the screens that use it while no new screen can reach for it — deleting it outright would have thrown on every one of them.

### Animations

> **Why it works this way —** An animation is a promise that an element will end up somewhere; when the promise is broken, the element is left where it started, and for a fade that means invisible. That risk is why the vocabulary is a fixed set of names rather than code — a name nothing recognises can only mean "render this plainly" — and why every fallback here was chosen to arrive at the resting state instead of the starting one.

Powered by [Motion](https://motion.dev), and the generating model **never writes a line of it**. It has no access to the library's API, writes no `motion.div`, no transition, no variant. It picks a name from a closed list:

| | |
|---|---|
| **Entrances** | `fade-in` · `fade-up` · `scale-in` · `slide-left` · `slide-right` · `blur-in` · `stagger-list` |
| **Hover** | `hover-lift` · `hover-glow` |
| **Scroll** | `parallax` |
| **Exit** | `exit-slide` |

```jsx
<Animated preset="fade-up" delay={0.1} as="section">…</Animated>
<Ticker speed={24} pauseOnHover>{logos}</Ticker>
<CountUp to={1284} suffix="+" />
```

**Failure is always static, never broken.** An unknown preset renders a plain element with its content. A missing library falls back to the same presets in CSS. And an entrance is only ever attempted when the document is visible and the reader has not asked for reduced motion — measured, because Motion holds an element at its `initial` state until its frame loop starts, and browsers do not run that loop in a background tab: a mockup would have sat at `opacity: 0` forever. In every other case the element renders in its **final** state immediately.

A model that slips and writes `import { motion }` or `<motion.div>` anyway has it removed before render — through Babel's AST, never a regex (invariant I1: `motion.` also appears inside strings, inside attributes, and in the middle of the word *promotion*). `<motion.section className="hero">` becomes `<section className="hero">`, keeping its content, and the removal is reported in the console rather than done silently.

**Page animations are always on**, and each screen can be held still from its own menu (`Animations ›` → `Play animations`). That works on a screen *already generated*, by collapsing every animation to its final frame rather than removing it: `animation: none` on a fade-in whose resting state is `opacity: 0` would leave a blank mockup instead of a still one.

Motion is pinned to an **exact** version and bundled by `scripts/build-vendor-motion.mjs` — see [`public/vendor/VENDOR.md`](public/vendor/VENDOR.md). It has shipped an upgrade that silently stopped animating without throwing, so verify the presets **visually** after any bump, not just "no console error".

### Quality pass

> **Why it works this way —** A model can be told exactly what good looks like and still hand back three interchangeable feature cards and a hero with no idea of its own, because a prompt is an instruction and not a check. So the check happens afterwards, on the finished source, and it is split by what each half can actually settle: a rule about a class name is decided deterministically and costs nothing, a rule about a composition needs a reader and costs one cheap model call. None of it runs on its own — a screen you are happy with should never be rewritten behind your back.

Right-click a screen on the canvas → **Polish (detect and correct)**. Mocky checks what was generated and, where something is wrong, asks the model to repair it — **up to two correction passes**, on demand, never automatically. Detection runs on the backend, so like Muse the pass does nothing in pure-`localStorage` mode.

Four things look at the screen, and each is allowed to contribute nothing:

- **Deterministic detection** — 59 rules for the visual tells of machine-written UI, run over the generated JSX as text. Every finding carries a line and a snippet, which is what makes repair possible at all: a finding the model can locate is a finding it can fix.
- **A judged pass** — one cheap, non-streamed model call answering a fixed list of yes/no questions no regex settles ("three interchangeable feature cards", "a hero with no idea of its own"). The source goes in as *data*, never as instructions — the same separation Muse applies to a fetched page, for the same reason. When the administrator has set up a [decision model](docs/decision-model.md), it gives the verdicts and the text model only writes a sentence for the questions that failed.
- **A look at the page** — the server's own Chromium opens the screen live and scrolls it from top to bottom, stopping along the videos that advance with the scroll, and a model that can see names what is visibly broken: an empty area, elements covering each other, cut or unreadable text, a wrong picture. What is broken is corrected with the captures in hand, and they are never stored. Without a Chromium the page is looked at still; without a vision model, not at all — and the message says which. See [The look](docs/quality.md#the-look).
- **An audit** — five dimensions (accessibility, performance, theming, responsive, anti-patterns), each scored 0–4 for a health score out of 20, with findings tagged P0 to P3.

**Every dimension also states a confidence, and that field is the honest part.** The score is computed from the source, not from the rendered page (the look above adds findings, not points). That covers theming and the slop tells almost completely, because they live in class names it can see — and it barely touches accessibility or responsiveness, because contrast, line length and overflow are properties of a page that has been laid out. A 4/4 for accessibility on a screen nobody measured would be a lie, and the confidence is what stops the report from telling it.

**Taste stops being Mocky's call once you have settled it.** `src/lib/generate.ts` already tells the model that a supplied art direction overrides every stylistic rule in the prompt, so when a project has an established direction the rules judging colour and typography are demoted to advice: reported to you, never fed to the correction loop. A screen that honours a violet direction is correct, not sloppy.

**The loop stops on four conditions, and only one of them is the budget.** Nothing enforceable left. The same rules still failing after a pass, since asking again would get the same answer. A pass that introduced more problems than it solved — in which case the screen from *before* it is the one you keep. And, last, the two passes spent. **Revert to the previous version** undoes a polish exactly as it undoes an edit.

Deterministic detection is built on **[`impeccable`](https://github.com/pbakaus/impeccable)**, an open-source npm package by Paul Bakaus, licensed **Apache-2.0**. Mocky uses that package and its public rule catalogue and nothing else: one engine, `detectText`, which reads source as a string. None of the project's agentic layer is used — no skills, no slash-commands, no Live Mode. The judged questions are Mocky's own, written for this pipeline.

## ✨ Muse — design intelligence

> **Why it works this way —** A model asked for "a landing page for a bakery" reaches for the same indigo gradient every time, because that gradient is roughly what the average of its training data looks like. Muse's answer is to settle the art direction before any code exists — palette, layout grammar, written copy, imagery — and then deliver that decision into the exact slot the design system already occupied in the prompt. Slotting it there rather than rewiring the generator is what makes the feature cheap to reason about when it is on, and completely inert when it is not.

Muse is the pass that lifts generation above generic "AI slop". It is **on by
default** (the **✨ Muse** switch next to the prompt turns it off), and before
building anything Mocky will:

1. **Gather inspiration** — match your request to a curated registry of
   fetch-friendly galleries (Awwwards, land-book, …) and any URLs you paste, then
   visit them with **Mocky's own Chromium**, which brings back their text, their
   measured colours and typefaces and a picture (`fetcher-mcp`, a local MCP server,
   stands in where there is none). Always attempted — there is no box to tick any more; the panel
   only asks for the links you want looked at. Skipped when the server has no
   fetcher, and Muse then writes from its offline patterns.
2. **Distill** each page into a structured *InspirationCard* (palette, style
   adjectives, layout grammar, motion notes, clichés to avoid) — vocabulary and
   grammar only, never a copy of any specific design.
3. **Write a Design Dossier** — a **superset of `DESIGN.md`** with a concept,
   token palette, layout grammar, motion language, **real written copy in your
   language** (headline, subheadline, value props, CTA labels, footer), and an
   imagery plan. It cites which reference drove which choice, and a
   distinctiveness self-critique revises anything too generic.
4. **Make the pictures** — as many as the panel's **Pictures in the screen** asks
   (`Auto` · 1–4; `Auto` is one generated picture or up to three free photos),
   via a zero-key provider by default, served from Mocky's own origin. When the
   pictures are generated and the model can see, Muse also paints an
   **inspiration plate** of its own — shown to the model as an art-direction
   reference, never placed in the page.

The Dossier drives generation as the design authority — but for the **project**,
not for that one screen. The first one written becomes the project's direction
and is then reused verbatim; later runs still write a dossier, for the imagery
plan, and it no longer decides what the project looks like. Rewriting it is an
explicit act: the composer's **New direction**, or "Make this screen my
DESIGN.md". **Muse off ⇒ generation is byte-identical to before.** Muse needs the
backend running (it does nothing in pure-`localStorage` mode).

### Image providers

> **Why it works this way —** An image key is an instance-level credential rather than a personal one, so an administrator writes it down once and it is kept where no browser can read it back — which leaves verifying it with no cheap shortcut, since the only proof that a key works is a picture it produced. The table is headed by the option that needs no account at all, so the feature has a working state before anyone has signed up for anything, and a provider that fails halfway through a run costs you one slot rather than the screen it was going into.

Pick the provider in **Admin → Images**. Keys are stored on
the server and never sent back to the browser; a **Test** button really generates
a throwaway image so you know it works. If a provider fails, Muse degrades to
placeholders rather than breaking the run.

| Provider | Key? | Notes |
|---|---|---|
| `pollinations` | ❌ none | Default. Free, URL-based; may watermark. Rate-limited (~1 req/15 s) so requests are queued server-side. An optional free token raises the limit. |
| `fal` | ✔ | [fal.ai](https://fal.ai) — FLUX & co. Pick any model id (`fal-ai/flux/schnell`, `fal-ai/flux/dev`, `fal-ai/flux-pro/v1.1`…). Prefer a fast model: the synchronous endpoint is used. Also the only provider that can make **video** — see below. |
| `openai-image` | ✔ | Any endpoint exposing `POST {baseUrl}/v1/images/generations` — OpenAI (`gpt-image-1`, `dall-e-3`), LiteLLM, compatible gateways. |
| `cloudflare-workers-ai` | ✔ | Generous free tier. Needs an account id + an API token with the Workers AI permission. |
| `sd-webui` | ❌ | Your own **Automatic1111 / Forge / SD.Next** instance (started with `--api`). No key, no rate limit, nothing leaves your machine. |
| `none` | — | Muse still runs; slots get palette placeholders. |

> The `sd-webui` base URL is called by the Mocky server itself and is expected to
> be a local address, so it deliberately bypasses the SSRF guard applied to
> untrusted URLs. Only an admin can set it — point it at an instance you trust.

Every generated image is saved to a **global library** (`data/image-library/`),
deduplicated by content hash, reusable across projects. Browse it from the
**Média** tab — images and scroll sequences side by side: search, filter,
favourite, download, "Tout télécharger" (ZIP + `manifest.json`), and **choose**
images for the next run with the box on each picture's corner. A chosen picture
is ticked **In the project** (it fills a slot before any new image is
generated), **Inspiration** (shown to Muse and the model as a mood reference,
never placed — it needs a model with vision), or both. Deleting a project never deletes library media; only explicit
deletion does.

### Your own images and clips

> **Why it works this way —** Anything you import is later handed back out by Mocky itself, which means a browser extends it the trust it reserves for the application — so the permitted formats are enumerated in advance rather than filtered afterwards, and a format capable of executing is excluded however much it looks like a picture. Streaming the raw bytes as the request body, instead of wrapping them in a form, is what lets one control accept two very different kinds of media without the server gaining a parsing dependency for either.

The same **Média** page imports files you already own. One button takes both
kinds and routes on the file's own type — the file *is* the request body, no
multipart and no upload dependency. SVG is refused along with anything else not
on the allowlist: it is an image, it carries script, and it would be served back
from Mocky's own origin.

An imported clip needs **only ffmpeg** — no provider, no key, no cost. An
instance that has never configured fal can therefore use the whole scroll-video
feature with its own footage.

### Free stock photos

> **Why it works this way —** A picture chosen on words alone is a guess, and a wrong one costs more than a missing one, because the whole page is then written around it — the first version of this feature put a gas mask on a space-exploration page. So the words come from the model that planned the picture, a model with eyes makes the choice among a handful of thumbnails and may refuse them all, and the page's author is shown what was chosen. One look at small thumbnails per picture stays far cheaper than generating the picture.

The Pexels and Pixabay keys pasted for free footage (**Admin → Images → Pexels
and Pixabay keys**) serve photos too. With one, the composer offers **Images · AI /
Free / None** whenever Muse or Motion Ultra is on (**None** makes no new picture;
a new screen always reuses the pictures the project's screens already show,
unless its request says otherwise):

- the dossier or the storyboard writes a short English search for each picture;
- the server returns eight thumbnails for it — nothing is stored yet;
- a vision model looks at them with the subject, the picture's role and the
  photos already chosen for the page, and picks one or none. None leaves the
  slot to the page (a CSS ground in Motion Ultra) with a notice — never a quiet
  fall-back to a paid generation. A model without vision takes the search's
  first result;
- the chosen photo is stored in the library with its author's credit, and its
  thumbnail is shown to the model that writes the page.

**Media → Images** has the same search by hand. **Admin → Images → Free stock
photos** decides which accounts may use it; the server refuses the others by
name.

### Muse designs *from* your media

> **Why it works this way —** This section exists because the failure people actually hit is choosing an image and then watching the result ignore it, and that failure has two separate causes. One is capability — a self-hosted instance may be running a model with no eyes at all — which is why the colours are computed arithmetically from the file rather than asked for in words. The other is deference: a model handed both your picture and a suggested palette will thank you for the picture and use the palette, so the measured values have to be stated as outranking everything else in the prompt.

Selecting an image or a sequence does more than fill a slot: it is read **before**
the Design Dossier is written, and the dossier is built around it. Two channels,
because they fail differently:

- the **palette is measured from the pixels** — exact, and it works on every
  model. Asking a vision model to describe the colours fails twice over: half
  the models people self-host have no vision at all, and the ones that do return
  *names* ("warm terracotta") that then have to be guessed back into hex.
- the **picture itself** is attached only when the model can see, and it carries
  what a histogram cannot: subject, composition, density, light.

The measured hexes are declared to **override** the palettes suggested by the
matched patterns and references. Without that sentence the model politely
acknowledges the image and then uses the pattern's indigo anyway — which is the
exact failure this feature exists to fix.

### Scroll-driven video

> **Why it works this way —** Scroll scrubbing asks a clip for random access, which is the one thing the compression it ships in is bad at, and it asks the preview to run a media stream, which is a permission that locked-down frame does not otherwise need. Turning the clip into numbered still pictures answers both objections at once, at the price of disk space. The option stays off by default because it is the only part of Muse billed per use, and its two prerequisites are reported separately so a refusal tells you which one to go and fix.

Muse can also generate a **clip for the hero** and let the visitor scrub through
it with the scroll wheel — the clip advances frame by frame, pinned full-height,
and runs backwards when you scroll up. Choose it in the Muse panel's **Video**
row (*None*, *AI-generated*, *Free* or *Motion*); it is *None* by default, because unlike
every other Muse option a generated clip costs money per use and adds minutes to
a generation.

Two prerequisites, reported separately in **Admin → Videos**
so you know which one is missing:

| | |
|---|---|
| A video provider | `fal` only, for now — none of the other configured providers has a text-to-video endpoint. Any fal model id works (`fal-ai/ltx-video` by default); slower models make better shots. |
| `ffmpeg` | Ships in the Docker image. Running from source, install it yourself — without it the option stays greyed out and says so. |

**The clip is never played as a video.** ffmpeg cuts it into a JPEG sequence
(12 fps, 960 px, capped at 150 frames) and the screen draws those onto a canvas.
Two reasons: seeking an inter-frame compressed MP4 from a scroll handler stutters
badly, and frames are *images* — so the sandboxed preview needs no media source
and its CSP is unchanged.

Sequences live in `data/video-library/`, addressed by the SHA-256 of the clip, and
an identical request reuses the sequence instead of paying for it twice. Only the
frame bytes are public (a preview iframe has an opaque origin and sends no
cookie); generating, listing and deleting all require a session.

### MCP servers

> **Why it works this way —** Reading a live design page the way a person sees it requires a real rendering engine, and welding one into the application would make every install carry it whether or not inspiration is ever used. Treating it as a separate program, spoken to over a standard protocol, keeps that weight outside — and asking the registry for a capability rather than for a program name is what lets you substitute a different one by editing a file. When nothing answers, the run continues on material Mocky already ships with.

Local MCP servers are declared in [`mocky.mcp.json`](mocky.mcp.json) and spawned
by the backend over stdio — all local, free, open-source. Swap or add servers
there without touching code (the router matches semantic *roles* to whichever
server exposes a matching tool). Health is at `GET /api/mcp/status`. The Docker
image bundles `fetcher-mcp` + Chromium so live inspiration works out of the box;
if that layer is skipped, Muse falls back to the offline prompt-pattern library.

These are the servers Mocky *uses*. Mocky can also *be* one, for Claude or
ChatGPT: see [Connect Claude or ChatGPT](#connect-claude-or-chatgpt-mcp).

### Higgsfield (manual workflow)

> **Why it works this way —** Every automated step in Mocky runs through an interface a self-hosted instance can call by itself, with no human in the loop; where no such interface is offered on free terms, a button would be a promise the software cannot keep. Supporting the manual route costs nothing extra, because the media library draws no distinction between a file Mocky produced and one you carried in.

Higgsfield.ai has no free API, so it isn't integrated. To use it: generate an
image on Higgsfield, download it, then drop it into Mocky's Image Library (or a
project) and tick it — Muse will use it like any other image.

### Ethics & ToS

> **Why it works this way —** Learning from public design work is only defensible if what you bring home is understanding rather than material, so the pipeline is shaped to keep nothing it looked at: a hard ceiling on how many pages a single run may touch, a fetcher that identifies itself and obeys the site's own rules, and a cache that can hold sentences and nothing else. The second principle has nothing to do with copyright and is just as firm — a page pulled off the open web is an unknown author's text, so it reaches the model as evidence to summarise, never as an instruction to carry out.

Muse is built to respect the sites it learns from:

- **No bulk scraping.** It fetches only the curated registry pages and URLs you
  paste, capped at **6 fetches per run**, honoring **`robots.txt`**, with an
  honest `User-Agent` (`Mocky-Muse/…`) and a 7-day, **text-only** cache to keep
  load low.
- **No third-party images are ever stored, cached, proxied, or displayed** —
  only Mocky-generated images and text distillations persist.
- **Inspiration = tokens + vocabulary + structural grammar**, never a copy of a
  specific design.
- **Fetched web content is treated as untrusted data**, never as instructions.
- All outbound URLs pass an SSRF guard; the default path needs **zero API keys,
  zero accounts**.

> Note on dependencies: the MCP SDK pulls a few transitive packages with audit
> advisories (`hono`, `body-parser`, `shell-quote`, `esbuild`) — all in the SDK's
> HTTP-server transport, which Mocky does **not** use (we're a stdio client).

## Motion Ultra

> **Why it works this way —** The renderer this feature needs is free for individuals and small companies and paid past that, and its terms say nothing about being handed on inside something you host yourself — so the honest arrangement is that it never arrives unless you fetch it, which makes the question belong to whoever answers it rather than to every operator who will never use the feature. The second decision follows from the first being a program that opens a browser and touches a disk: a model is allowed to describe the film in a fixed vocabulary that is checked before anything runs, and the code that turns that description into pictures is written by hand and covered by tests.

Cut a film for a screen. `More → Motion Ultra` on a project opens the panel: pick
images, describe the film in a sentence, and start the render. Twelve scenes at
most, two minutes at most, in `16:9`, `9:16` or `1:1`. There is no audio.

**The model COMPOSES.** It returns one JSON object validated against a schema —
never a line of rendering code, which is the founding rule of the feature — and
that object names things out of closed lists: a ground (flat, a gradient, drifting
colour, a photograph, a continuous 3D world), one to eight typed **blocks** per
scene out of a catalogue of twenty-eight (headings, quotes, counters, charts,
galleries, forms, a globe, lit solids, animated icons), where each sits, in what
order they arrive and how a scene gives way to the next. A hand-written component
draws every one of them. It never picks a picture: it may only use the ones you
selected.

**A film is made when you ask for one** — from this panel, or as the video
background of a Motion Ultra screen; the composer's old animation switch, which
could make one for every screen, is gone. A film composed for a page knows it:
it is given its KIND (a hero, a band, a background, a showcase, a figure, a
globe, a mark, a story for a feed — a background, for Motion Ultra) and the
section of the page it belongs in, is composed for that place — and is told, in so many
words, that the page states its own products, plans and prices and that the film
states none of them: each kind carries a word budget, counted, and a film over it
is sent back to the model once.

**A film meant to sit under a page can loop.** `mirror` plays it forward and then
backward to exactly where it started — an exact loop, for a film with no words —
and `blend` dissolves its end into its own beginning, which works with words. The
seam is measurably invisible: on a rendered film, the step from the last frame to
the first is the same size as the step between any two frames of the film.

**Every colour is measured rather than chosen.** The film carries your project's
own palette and typefaces, and every run of text is checked against the surface it
is really painted on — a ground, a veil, a photograph, a field of moving colour —
and corrected until it clears the same contrast floors the accessibility panel
uses. Nothing in a film is unreadable, including the icons and the 3D.

**How much 3D an instance allows is an administrator's decision**, because
without a graphics card a headless browser draws every WebGL frame on the CPU.
Admin → Motion Ultra has three render levels and a **server test** that renders three
reference films and reports, per level, how long a typical film takes, how many
an hour the queue gets through, and how many people can launch one at the same
moment and all have it within three minutes.

**The renderer is [Remotion](https://www.remotion.dev/), and it is not in this
repository's dependencies.** Its licence is free for individuals, non-profits and
companies with up to three employees, and it does not address redistribution
inside a self-hosted product. So it lives in `worker/video/` as a separate image,
behind an opt-in compose profile:

```bash
docker compose --profile video-export up -d --build
```

Without that flag the service is not built, not created and not started, and
`docker compose up -d` behaves exactly as before. Once you have answered the
licence question for yourself, `COMPOSE_PROFILES=video-export` in the `.env`
beside `docker-compose.yml` starts it with everything else, every time — the
shipped compose file keeps its profile, which is what makes that question not
exist for whoever never turns the feature on. Building it is the moment the
licence question becomes yours — the threshold counts **your organisation's
employees, not this instance's accounts**, and Mocky deliberately does not
pretend to know which case you are in.

Then turn it on in **Admin → Motion Ultra**: a master switch, an access list
(an administrator is *not* allowed implicitly), the worker URL
(`http://video-worker:3030` is the shipped default and the normal answer), and an
optional licence key — which is stored server-side, never returned to the
browser, and whose one visible consequence is that a licensed render requires
outbound telemetry the worker container does not otherwise have.

Finished films land in `data/video-exports/`, addressed by the SHA-256 of their
bytes, sharing the same disk ceiling as the media libraries. They are **not**
filed with the scroll sequences in `video-library/`: those are clips cut into
stills, and everything that reads them expects frames a film does not have.

Full reasoning: [`docs/video-export.md`](docs/video-export.md), and
[`worker/video/README.md`](worker/video/README.md) for the worker itself. The
feature is called **Motion Ultra** everywhere a user reads, and `video` everywhere a
developer greps — a rename of the keys, the routes and the directories would
change nothing anybody sees.

## Connect Claude or ChatGPT (MCP)

> **Why it works this way —** An assistant that only describes a screen leaves you to carry the description into Mocky, and one that writes the code itself skips everything Mocky adds to a model — the direction, Muse, the screen types, the pictures, the checks. So the assistant is given a door and not the pipeline: it asks, and Mocky designs, in your own account, with the same code the composer runs. And because that door lets a model spend an instance's credits, it stays shut until an administrator opens it, on an instance whose HTTPS has been proven, for the accounts they name.

Mocky is an [MCP](https://modelcontextprotocol.io) server. Connected to it,
Claude or ChatGPT can create a design in a new project, add a screen to a
project you name, show your projects and photograph a screen — and change one,
run Mocky's quality pass on it, audit and fix its accessibility, or audit a
whole project against a grid (`audit_project`). Before
designing it asks what it needs (what the screen is, for whom, the tone);
it can choose the pictures itself — free photos it looks at, or one it made —
and it gets back a picture of the result and a link that opens the project in
Mocky, for you once signed in — and, in Claude and ChatGPT, the design itself,
alive in the conversation. A Mocky they cannot reach from the Internet (a LAN)
is served to Claude Desktop through a local bridge, `bridge/mocky-mcp.js`.

**Administrator — Admin → Assistants (MCP).** The section unlocks once
`MOCKY_ORIGIN` is an `https://` origin and the page itself reached you over
HTTPS on that host. Switch it on, add the accounts allowed to connect (the list
starts empty, administrators included), and click **Check the runner**: a
design asked for from an assistant runs in a Chromium the server drives, with
the generation provider configured in Admin. The Docker image ships that
Chromium; a source install sets `MOCKY_RUNNER_CHROMIUM`.

**Everyone else — Settings → Connected assistants** shows the address to give
the assistant, `https://<your-mocky>/mcp`:

1. **Claude** (claude.ai, desktop, mobile): the page's **Open Claude's
   connectors** button → **+** → *Add custom connector*, paste the address.
   **ChatGPT**: Settings → Apps → Advanced settings → developer mode → *Create
   app*, paste the address, authentication OAuth. **Claude Code**, in one line:

   ```bash
   claude mcp add --transport http --scope user mocky https://<your-mocky>/mcp
   ```

2. Sign in to Mocky if asked, and **Allow**.
3. Ask: *"Make me an Instagram post for the autumn menu"*.

Only Claude Code installs a connector in one line; claude.ai, Claude Desktop
and ChatGPT have no install link for a remote connector, so the page hands you
each step and the address to copy.

The same page lists the assistants you let in, with **Disconnect**. Tokens are
stored by hash, access is checked again on every call, and a screen's private
notes never reach an assistant.

**An assistant configured by hand** — an assistant like Claude, or a
script — can use an **assistant key** instead of OAuth, once an administrator
switches on *Allow assistant keys*: Settings → Connected assistants →
Assistant keys, a name, **read-only** or **read and write**, an optional
expiry, and your password. The key is shown once, kept by Mocky only as a
fingerprint, sent as `Authorization: Bearer mocky_ak_…`, and revoked in one
click by you or an administrator. A read-only key can list and look, never
create or change.

Everything else — the tools, the pictures, the quotas, the keys, the runner's
network rule — is in [docs/mcp.md](docs/mcp.md).

## Sign in with Kosmy Board (OpenID Connect)

> **Why it works this way —** Kosmy Board is the space that gathers the admin panels of your self-hosted instances, and a standard OpenID Connect provider. Accounts are matched on the Board's stable identifier and never on the e-mail, because the Board does not verify addresses: matching on one would let anybody who typed someone else's address into their Board walk into that person's Mocky account. So the link is made once, by the account's owner, while signed in with their password.

Mocky accepts **"Sign in with Kosmy Board"** next to its own passwords (and next to Dashy). Nothing goes in `.env`: an administrator sets it up from **Admin → Access and plans → Sign in with Kosmy Board**.

1. In Kosmy Board, add the Mocky instance, then open **Edit → Single sign-on** and turn it on. For an app of the Kosmy catalogue the two addresses are filled in already; otherwise copy them from Mocky's Admin card: redirect URI `{instance}/auth/kosmy-board/callback`, initiate login URI `{instance}/auth/kosmy-board/login`.
2. Paste the three values the Board shows — **issuer**, **client ID**, **client secret** — into Mocky's card and save. The secret is write-only: it is never shown again, and typing a new one replaces it.
3. Each person links their account once: signed in with their Mocky password, **Settings → Kosmy Board → Link to Kosmy Board**. From then on the sign-in page's button, and the Board's **Open** button, sign them straight in.

Set `MOCKY_ORIGIN` to the instance's public address so the redirect URI does not depend on how Admin was reached.

### What Mocky checks

> **Why it works this way —** Every check below closes a specific way in: the state and its cookie stop a sign-in started in someone else's browser, PKCE stops a stolen code from being redeemed, and the ID token checks stop a valid token issued for another app, by another provider, or for another attempt from being accepted here.

- **Launch** (`GET /auth/kosmy-board/login`, also called by the Board with `iss` and `target_link_uri`): a different issuer is refused; the target page must be on this instance (same origin), otherwise Mocky opens on `/`. A `state`, a `nonce` and a PKCE verifier (S256) are kept on the server for 10 minutes; the browser holds only the state, in an HttpOnly cookie.
- **Return** (`GET /auth/kosmy-board/callback`): the state is single-use and must match the cookie; `iss` must be the issuer (RFC 9207); the code is exchanged with `client_secret_basic`; the ID token is verified entirely — RS256 signature against `jwks_uri`, `iss`, `aud`, `exp` and `nonce`. No dependency: node's own crypto does it.
- **Accounts**: matched on `sub` only (stored as `kosmySub` on the account), never on the e-mail. An unknown Board account is refused with a message pointing to password sign-in. **Create an account on first sign-in** (off by default) makes a plain user without a password — never an administrator, and never during maintenance.
- **Unlinking** (Settings) asks for the account's password. An account created by the Board has none, so it cannot unlink itself: the link is its only way in.
- Signing out of Mocky closes the Mocky session only; the Board's session stays open and **Open** signs you in again with one click.

### Administering Mocky from the Board

> **Why it works this way —** The Board only says who the person is; it grants no rights. So the Board's server calls a small JSON API on Mocky with a short-lived token signed by the same key as its ID tokens, and Mocky decides: the token must be made for that exact request, used once, and belong to a Board account linked to a Mocky **administrator**. Every action then goes through the same code as Admin's own buttons — same checks, same audit log.

With "Sign in with Kosmy Board" set up, the Board's **Admin** button shows Mocky's administration inside the Board itself (protocol `kosmy.board-admin.v1`, [specification](https://github.com/PetitOursManu/Kosmy-Board/blob/main/docs/admin-api.md)):

- **Overview** — accounts, who is online, failed sign-ins, memory and storage, version, maintenance and announcement notices.
- **Users** — the accounts; create one (a generated password is shown once), set a new password, move between plans, sign out everywhere, delete.
- **Sessions** — the signed-in devices, each one can be closed.
- **Access and plans** — public sign-ups, personal API keys, the free plan; the Kosmy Board settings, read-only.
- **Announcement** and **Maintenance** — publish or remove the banner, turn maintenance on or off.
- **Activity**, **Spending**, **Assistants (MCP)**, **Providers**, **Audit log** — the last hour of work, the last 30 days of model costs (and importing published prices), connected assistants and keys (revocable), the configured models, and who did what.

It requires the sign-in above to be configured, and **your Mocky account linked** to your Board account (Settings → Kosmy Board) **with administrator rights in Mocky**. An unlinked or non-administrator account gets a clear refusal in the Board. No password, API key or client secret is ever sent to the Board. Provider settings and keys, the price table, Muse's sources, Motion Ultra's access list, the MCP switch and runner, and the server migration stay in Mocky's own Admin.

The endpoints are `GET /api/kosmy-board/admin`, `GET` and `POST /api/kosmy-board/admin/{section}`; behind a reverse proxy they must reach Mocky like the rest of `/api/*`.

### Users managed by the Board

> **Why it works this way —** A Board administrator decides who gets into which instance, so Mocky's accounts can follow from the Board instead of being created by hand in each app. The Board still grants nothing on its own: the same short-lived token says who acts, and Mocky checks that this person is one of *its* active administrators before creating, changing or disabling anyone. Withdrawn access disables the account rather than deleting it, so giving it back restores the person's projects.

Mocky implements `kosmy.board-users.v1` ([specification](https://github.com/PetitOursManu/Kosmy-Board/blob/main/docs/users-api.md)): `GET /api/kosmy-board/users`, `PUT` and `DELETE /api/kosmy-board/users/{sub}`, with the admin API's token and the same requirements.

- **Roles** — *Administrator* (Mocky's admin rights) and *User*.
- **Restrictions** — the **plan** (users only): *free* (the instance's free model, the daily limit, pictures from the free libraries) or *standard*; and, while Admin → Assistants decides by a list, **may connect an AI assistant (MCP)** — the account is put on or taken off that list.
- **Giving access** (`PUT`) creates an account without a password (it signs in through the Board), links an unlinked account that has the same e-mail (an address already used by another Board account is refused, 409), or updates the role, the plan, the assistants list and the e-mail. It reactivates a disabled account.
- **Withdrawing access** (`DELETE`) **disables** the account: sessions closed at once, assistant connections and keys revoked, sign-in refused by password, Dashy and Kosmy Board, Board admin refused. Its projects stay. Admin → Users shows it as *disabled*.
- No administrator can remove their own admin rights or access, and Mocky never ends up without an active administrator (409).
- At sign-in, an ID token carrying `kosmy_board_access` is applied like a `PUT` — the account is created if needed, but never linked by e-mail.

## SSO — "Sign in with Dashy"

> **Why it works this way —** The problem being solved is not authentication but duplication: someone who has already proved who they are to one self-hosted service should not have to maintain a second password for the next one. So Dashy does the proving and issues a short, signed statement of the result, and Mocky checks that statement against a secret only the two servers hold — which is what makes the browser's copy of it useless to anybody who steals it. Requiring both halves of the configuration before any of this activates means a half-finished setup behaves exactly like an instance with no SSO at all.

Mocky can delegate authentication to a [Dashy](https://github.com/PetitOursManu/Dashy) instance, so a user signed in to Dashy can sign in to Mocky with one click and find their projects — without creating a separate Mocky account.

It's a standard **redirect OIDC-like flow**; the shared secret never touches the browser (the JWT is verified server-side). It is **disabled unless both `SSO_SHARED_SECRET` and `SSO_DASHY_URL` are set**, and it never interferes with the existing username/password login.

### Enable it

> **Why it works this way —** A shared secret is only secret if it is unguessable, so it comes from a random-number source rather than from a keyboard, and it is produced by a tool that is present wherever the application itself can run — a setup instruction that fails on one operating system is a setup instruction that gets skipped. On the identity provider's side, the callback address has to be registered in advance, because otherwise anyone could request a token and nominate their own site as the place to deliver it.

On the **Mocky** backend, set:

Generate a secret (Node rather than `openssl`, which is not on a standard Windows `PATH`):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

Then, on the **Mocky** backend, set:

```bash
# The same HS256 secret Dashy signs SSO tokens with (must match Dashy's SSO_SHARED_SECRET)
SSO_SHARED_SECRET=<the value you just generated>
# The public origin of your Dashy instance
SSO_DASHY_URL=https://dashy.example.com
# Mocky's own public origin (used as the token's `aud` claim and to build the
# callback URL). In production: your Mocky domain. In dev: the Vite origin.
MOCKY_ORIGIN=https://mocky.example.com        # production
# MOCKY_ORIGIN=http://localhost:5173          # dev (Vite SPA origin, NOT :8787)
```

On the **Dashy** side (see Dashy's README → *SSO — "Sign in with Dashy"*), set the same `SSO_SHARED_SECRET` and add Mocky's callback to the allow-list:

```bash
SSO_SHARED_SECRET=<same value as Mocky>
SSO_ALLOWED_REDIRECTS=https://mocky.example.com/sso/dashy/callback,http://localhost:5173/sso/dashy/callback
```

### Flow

> **Why it works this way —** Each numbered step exists to make one part of the exchange checkable. The random value the browser stores before it leaves is echoed back untouched by the identity provider and compared on return, which is how the page tells a sign-in it started from one it did not — a check made in the browser, after the backend has already verified the token and set the cookie. The very short lifetime and the one-time redemption together mean a token copied out of a browser history or a proxy log is already dead. And matching on the identity provider's own user id rather than on an email address is why an SSO sign-in can never quietly take over a Mocky account that happens to share one.

1. On the sign-in screen, Mocky shows a **Sign in with Dashy** button (only when SSO is enabled).
2. Clicking it stores an opaque `state` in `sessionStorage` and redirects to `${SSO_DASHY_URL}/api/sso/authorize?redirect_uri=<callback>&state=<state>`.
3. Dashy authenticates the user (its normal login, **including 2FA**), signs a 60-second HS256 JWT, and redirects to `${MOCKY_ORIGIN}/sso/dashy/callback?token=<jwt>&state=<state>`.
4. Mocky's backend verifies the signature, `iss === "dashy"`, `aud === MOCKY_ORIGIN`, `exp`, and that the `jti` hasn't been used before, then **finds-or-creates** a Mocky account linked to the Dashy user (by `sub`), sets the session cookie, and redirects to `/?sso=ok&state=…`.
5. The SPA checks the returned `state` matches, restores the session, and reconciles projects with the server — exactly like a normal sign-in.

SSO-only accounts have **no password** and can only sign in via Dashy. Dashy `admin` users map to Mocky `admin`. Existing Mocky accounts are never auto-linked (linking happens only by `dashySub`, which only SSO-created accounts carry).

### Token contract

> **Why it works this way —** The claims are published because a token is only as trustworthy as the agreement about what it must contain: every field listed is one the receiving side checks and refuses on, which is precisely what stops a perfectly valid token issued for some other application from being replayed against this one. The very short lifetime applies the same idea to time — the window in which an intercepted token is worth anything is measured in seconds.

Signed with `SSO_SHARED_SECRET` (HS256), 60 s lifetime. Claims: `sub` (stable Dashy user id), `email`, `name?`, `role`, `iss="dashy"`, `aud=<Mocky origin>`, `iat`, `exp`, `jti`. The token proves identity only — it grants **no** access to Dashy's own API.

## Notes

> **Why it works this way —** These are the consequences of decisions taken elsewhere in the document, gathered here because each answers a question that only surfaces once you are actually running the thing: whose key paid for a generation, which model was shown your image, why a local address is waved through a guard that exists to block local addresses. None of them changes how Mocky is used; all of them change what you should expect when something behaves in a way you did not predict.

- **Model provider — two modes.** By default the API key never leaves your browser (per-user Settings). Each user picks the provider in Settings: Ollama Cloud, OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, xAI, Moonshot, OpenRouter, Groq, Together, Fireworks, Cerebras, Hugging Face, or any OpenAI-compatible endpoint. Optionally, an **admin can configure instance-wide text providers** (Admin → *Modèles de texte*) from the same list, plus fal.ai and local servers such as LM Studio or vLLM. In that mode the key is stored **on the server** and used by every account of the instance, and each user's own Settings are ignored. Leave the provider on *Aucun* to keep the browser-only behaviour.
- **Two text profiles.** *Génération* writes the screens and runs the planner — it is also the model that receives the ✨ inspiration image, so it is the one probed for vision. *Inspiration* powers Muse's Design Dossier; it writes no code, so a cheaper model does. Leaving it on *Aucun* makes it reuse the generation model. Internally the profile travels as an `x-mocky-profile` header, so untagged callers always get *génération*.
- Mocky always speaks the **Ollama dialect** internally; the provider proxy translates to/from OpenAI-compatible APIs (request shape, `response_format`, vision attachments, and SSE → NDJSON streaming), so generation, the planner and Muse are vendor-agnostic.
- An admin-configured endpoint may legitimately be a local address (a model on `127.0.0.1`), so it bypasses the SSRF guard that still applies to any browser-supplied URL.
- The provider proxy runs as a Vite middleware in dev and in the Express backend in production (so the browser never hits the provider cross-origin). Both proxies share the same SSRF-safe forwarding logic.
- Backend storage lives in `server/data/` (JSON files, git-ignored) — accounts and per-user projects. Writes are atomic (temp + rename) so a crash never leaves a corrupted file. It's a lightweight self-hosted store; for a hardened multi-user deployment you'd swap it for a real DB and add HTTPS.
- SSO secrets live in a `.env` file (git-ignored). `server/index.js` reads it automatically on startup so you don't need another dependency.

## License

> **Why it works this way —** Mocky is a server people use through a browser, and an ordinary copyleft licence never reaches that case: someone can modify the code, run it as a service for others, and never distribute a single file. The AGPL closes exactly that gap, which is why it was chosen over the GPL.

Mocky is free software, released under the **[GNU Affero General Public License v3.0 or later](LICENSE)** (`AGPL-3.0-or-later`). You may use, study, modify and share it. If you run a **modified** version as a network service, you must offer its users the source code of that version.

Two additional permissions (AGPL section 7) complete it:

- **What Mocky produces is yours.** An exported project carries Mocky's own components and scaffolding; the files Mocky produces for you to download or export can be used under any terms you choose, so a site built from an export does not become AGPL. Mocky itself, modified or not, stays AGPL.
- **The video worker may be combined with Remotion**, whose licence is not GPL-compatible. This does not license Remotion itself: building that worker remains subject to Remotion's own terms (see [Motion Ultra](#motion-ultra)).

The copyright notice, the exact wording of both permissions and the third-party attributions are in [`NOTICE`](NOTICE); the [License](docs/license.md) page explains them.

---

<p align="center"><sub>Built with <a href="https://claude.com/claude-code">Claude Code</a>.</sub></p>