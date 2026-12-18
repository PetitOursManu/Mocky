---
description: What every control actually does, which ones get confused, and which ones spend tokens.
---

# The interface

Mocky puts a great many controls on screen, and hardly any of them are labelled
with a verb. That is deliberate — a canvas tool that spelled out what each
button did would be a wall of text — but it leaves a gap this page fills:
**what each control actually does, which pairs of controls get confused with
each other, and which ones spend tokens.**

It is not a tour of the product. It assumes you can see the button; it tells you
the part you cannot see.

---

## How to read this page

Every icon below is the real one, drawn from the same path data as the running
interface (`src/ui/Icon.tsx`). If a button in your window looks like the icon in
the table, it is that button.

Every label is quoted verbatim from `src/i18n/en.ts` and `src/i18n/parts/*.ts`.
The French interface is not a translation of the English one — both are written
— so if you run Mocky in French, read `fr/interface.md` instead of translating
back.

Cost is the last column of every table:

| Cost | Meaning |
|---|---|
| **free** | Nothing leaves the browser. A state toggle, a local computation, a file written from memory. |
| **server** | A round trip to the Mocky backend. No model, no tokens — but it needs the backend up. |
| **model** | Spends tokens. Every one of these is behind an explicit click; none of them ever fires on its own. |
| **image** | Calls the image provider. Slower and more expensive than a text call. |

There is a recap of every **model** control at the [end of this page](#everything-that-spends-tokens).

---

## The main navigation

The bar across the top of every route. Nothing here touches a project's
contents; it is all navigation, theme and account.

| | Control | What it does | Cost |
|---|---|---|---|
| | **Mocky** (wordmark) | `Mocky home` — back to the project list. | free |
| | Project name (breadcrumb) | **Two different controls wearing one label.** Away from a project, it is `Back to the project`. Inside the project, it turns into an input: `Rename project`. Enter or leaving the field commits, Escape cancels. | free |
| | `Home` | The project list. | free |
| | `DESIGN.md` | The full-page art-direction editor. | free |
| | `Media` | The image library as a page rather than as a modal. | free |
| | `Settings` | A menu on the left, like Admin's. **On your account** (found again in every browser): `Text model` (the provider connection, whose key alone stays in this browser), `My brands`, `My account`, `Connected apps` (Calendy, WebDAV folders and webhooks that receive an export, Sprixy) and `Connected assistants`. **In this browser**: `This browser` — the language and `Sound when a generation finishes`, a short chime when a generation ends while Mocky is not the tab on screen (a lower one if it failed), with ✓ or ⚠ in the tab's title until you come back. | free |
| | `Admin` | Only rendered when your account is an admin — and the route checks a second time, so a hand-typed URL lands on `Admins only.` rather than on the panel. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg> | `Docs` | The only entry that is a real link: it opens `https://mocky-docs.emanuelvigreux.fr` in a new tab. The small arrow is what says so. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg> <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg> | Theme | `Switch to the Paper theme` / `Switch to the Ink theme`. **The icon is the destination, not the current state**: a sun means "go light", and it is shown while you are in the dark theme. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0"/></svg> | Account | `Signed in — click to sign out`. It asks for confirmation first; your projects stay in your account and the browser forgets its copy, so the next person on a shared computer does not get them. | free |
| | `Sign in` | Opens the sign-in modal. `Sign in to keep your projects on every device`. | free |

**Leaving a project is not free of consequence, even though the button is.**
`Home`, `DESIGN.md`, `Media`, `Settings` and `Admin` all unmount the project
view, and its cleanup aborts the generation in flight and every repair attempt
with it. If Mocky is mid-generation, that click cancels it.

### The folded masthead

Below `md` the row collapses to three controls: the sync indicator, the theme
toggle, and <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M10.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M17.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0"/></svg> `Navigation menu`, which opens a sheet. The sheet replays
the same routes as 44-pixel rows, adds `Docs` as a link, and appends
`Sign out` to the account row — the one label the wide header does not show,
because there the account button *is* the sign-out button.

On a phone, `Settings` and `Admin` open with a `‹ Back` button at the top, and
the phone's own back gesture now moves **within** Mocky: every route (home, a
project, Media, Settings, Admin…) is an entry of the browser's history, so Back
from Settings returns to where you were instead of leaving Mocky for whatever
page came before it. The in-app button and the gesture are the same action. A
panel of Admin or a section of Settings is not an entry — eleven panels opened
in a row would otherwise be eleven backs to leave. In Admin, the panel list is a
dropdown that stays at the top of the window while you scroll: it names the open
panel, and a tap unfolds all eleven with their icons and badges.

---

## The projects page

### The header

| | Control | What it does | Cost |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3"/></svg> | `Search projects…` | Filters on the project name **and on every screen's name and prompt**. A project you cannot name is findable by what you asked for inside it. Not rendered at all with five projects or fewer. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6h10M10 12h10M10 18h10M4 5h2v2H4zM4 11h2v2H4zM4 17h2v2H4z"/></svg> | `Folders` / `Hide the folders` | Shows or hides the folder tree. Below 1024px it is a panel under the header, closed by default; from 1024px it is the sidebar, open by default. Each width remembers its own choice, in this browser. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h4v16H4zM10 4h4v16h-4zM17.5 4.6l3.3 15.1"/></svg> | `New folder` | Creates a folder inside the one you are looking at. It can stay empty. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/></svg> | `File automatically` | At the top level only, with projects still there and folders to put them in: the decision model files them ([how](decision-model.md#filing-projects)). A line under the header says how many moved. | model |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v16M4 12h16"/></svg> | `New project` | Creates the project and opens it immediately. A project at the top files itself once its first screen exists, on an account with a decision model. | free |

Beside the title, a label says **which plan the account is on** — Free,
Standard or Plus ([the plans](free-plan.md)) — with what it means in its
tooltip; the top bar carries it too, outside a project.

### The selection bar

Every project carries a tick box: faint at rest, it comes up when the card is
hovered and stays up once anything is ticked (always shown on a touch screen).
There is no selection mode to enter. The bar appears, sticky, as soon as one
project is ticked; `Escape` or its `✕` unticks everything. Its count —
`3 projects ticked` — is a handle: drag it onto a folder, a line of the tree or a
step of the path and every ticked project moves at once. Dragging any ticked
card does the same.

| | Control | What it does | Cost |
|---|---|---|---|
| | `Tick all` / `Untick all` | **Ticks what is visible, not what exists.** With a search active, the batch is the search result — which is how you delete "everything called draft" without ticking eleven boxes. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h4v16H4zM10 4h4v16h-4zM17.5 4.6l3.3 15.1"/></svg> | `File` | Opens the filing dialog for the ticked projects. Disabled with nothing ticked. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M9 6V4h6v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></svg> | `Delete` | Two-line confirmation: the count of projects, then the count of screens they hold, when they hold any. Disabled with nothing ticked. | free |

The tick boxes themselves are drawn, with a real `<input>` underneath. That is
not decoration for its own sake — a native checkbox paints the operating
system's accent colour, the one colour on the page the theme cannot reach.

### Lead, index, drafts

The project touched last opens the page as a wide card — its picture, its name,
the request that made its first screen, `Open`. The others follow as a grid of
cards (one to four columns with the window), each with its picture, its name,
that request, its screen count and age, and two buttons: file it, delete it.
Folders nest like folders on a computer. The tree (on the left, or under `Folders` on a narrow window) and the path above the grid always show where you are, and both accept a drop. The folders of the current level always come first, above the lead and the projects. Every account starts with three folders — **Social media**, **Work**, **Personal** — in the reader's language until one is renamed; a default folder deleted stays deleted. **An empty project is never shown**: one you open and leave without a screen is deleted at once, and one left empty elsewhere (another tab, an assistant) after an hour untouched — a project holding a campaign brief, a text to illustrate or a publication's plan is not empty. Deleting a folder deletes no project: what it held moves up one level.

| | Control | What it does | Cost |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg> | `Open` | Opens the project. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M9 6V4h6v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></svg> | `Delete project` | One confirmation, naming the project. | free |
| | Lead thumbnail | Clickable, but deliberately **not** a button: it is a `div`, marked `aria-hidden`, because it duplicates the `Open` control beside it. A focusable element hidden from assistive technology is a defect, not a shortcut. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L20 8a2.8 2.8 0 0 0-4-4L4 16v4ZM14 6l4 4"/></svg> | `Rename the folder` | On a folder's card or beside the path. `Move the folder` and `Delete the folder` sit next to it. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h4v16H4zM10 4h4v16h-4zM17.5 4.6l3.3 15.1"/></svg> | `File “{name}”` | Files that one project. | free |

### Sorting

`Sort`, at the right of the path, orders the projects of the folder you are in:
`Last change` (the default), `Date added`, `Name` or `Number of screens`; the
arrow beside it reverses the order. Each folder keeps its own choice, in this
browser — a client folder sorted by name and a work-in-progress folder sorted by
last change do not undo each other. Folders are not sorted with the projects:
they always come first, by name. The lead card is shown only in the default
order, since "the project touched last" printed above a list sorted by name
would read as a mistake.

### The folder tree

Each line shows the number of projects inside the folder, its subfolders
included. Folders are always sorted by name: there is no manual order to keep.

| Gesture | What it does |
|---|---|
| Click | Goes into the folder. The chevron opens or closes it without going in. |
| `+` (on hover, always shown on a touch screen) | Creates a subfolder there. On `All projects`, a folder at the top. |
| `⋯`, or a right-click | `New subfolder`, `Rename the folder`, `Move…`, `Delete folder`. |
| Double-click, or `F2` | Renames in place: `Enter` keeps the name, `Escape` drops it. |
| `↑` `↓`, `Home` `End` | Moves along the lines. The tree is a single stop for `Tab`. |
| `→` / `←` | Opens a folder, then enters it; closes it, then climbs to its parent. |
| `Enter` | Goes into the folder. |

### Moving things

Drag a project, the ticked projects, or a folder onto a folder, a line of the
tree or a step of the path. A line of the tree is draggable too, so a folder can be moved from the
tree into another or onto `All projects`. While you drag, the place under the
pointer says what a drop would do: lime and `Move here` when it would move,
red and `Not here` when a rule refuses it (a folder inside itself, or too deep),
nothing when it is already there. A dashed line shows, in an open folder, where
the dropped folder will sit in the name order. Resting on a closed folder for
a little over half a second opens it, which is how a folder three levels down
is reached in one drag.

A touch screen has no drag. `File` on every project card (the lead and the
), `Move folder` on every folder card, and `Move…` in a
tree line's `⋯` menu open the same tree as a list: a click on a line is the
answer. A folder cannot be moved inside itself.

## The project workspace

From `md` (768px) a project is three columns under one bar, as the reference
the redesign was drawn from lays it out:

| Where | What |
|---|---|
| **The top bar** | The wordmark (back to the projects), `Projects / name` (click the name to rename), then the project's tools: the canvas modes — `Select`, `Link`, `Interact`, `Modify`, `Annotate` — then, with exactly one screen selected, that screen's tools (see [A selected screen's frame](#a-selected-screens-frame)), then `Demo`, `Share ▾`, `Export ▾` and the inspector's switch. The site navigation (DESIGN.md, Media, Settings) is one click away, on the wordmark. |
| **Left: the creation workshop** | The composer as a column instead of a floating bar: a title that says what the next message does (`New screen`, or `Edit the screen` when screens are selected), the composer itself, `Also make` (`Campaign`, `Illustrate a text`, `Motion Ultra` films), and the four screens made last — click one to frame it on the canvas. |
| **Centre: the canvas** | All of its height: nothing floats over the bottom of the screens any more. The zoom bar is bottom-left; `Frame` (the iPhone bezel) bottom-right, and only when the project has a phone screen. |
| **Right: the inspector** | A rail of seven icons that is always there — `Style`, `Versions`, `Audit`, `Approval`, `Campaign`, `Illustrate`, `Links` — and the panel the lit one opens beside it. Click an icon to open its panel, click it again (or `✕`) to fold the panel back into the rail. The panel is a column from `xl` (1280px), open on `Style` when a project opens; narrower, it floats over the canvas beside the rail. A status line at its foot says whether Mocky is working. |

**`Share ▾`** puts sharing and approval together: `Link to the screen (QR code)`
for the one selected screen, and `Send for approval…`, which opens the approval
panel in the inspector. The number beside it is the client's unread comments.

**`Export ▾`** is every way something leaves Mocky: the runnable project
(`Ready for shadcn`, `Tailwind only`, `daisyUI`, each a `.zip`), the selected
screen (PNG, PowerPoint, `.tsx` — or `Download…` for a document), the media
library, and `Send to an application…`, which hands the file to Calendy, an online
folder or an automation instead ([how](documents.md#sending-to-an-application)). A
screen's own menu keeps the same exports under `Export ›`.

**The bar over the canvas** — `Canvas` is where you are; `Code` opens the
selected screen's source (one screen selected). `Frame` (the iPhone bezel) sits here when the project has a
phone screen. The right end says whether your work has reached the server — `All
changes saved`, `Saving…`, or a failure — `Room full` when the account has used
the room an administrator gave its projects. The projects live on the server, not
in the browser, so a change that has not arrived is only in that tab, and closing
it asks first. The canvas' own hint (what a click does
in the current mode) moves to the bottom-right corner.

**The selected screen's tools** — with exactly one screen selected, a group
appears in the top bar, after the canvas modes, with what is done to a screen
most often. Nothing floats over the canvas for it any more: the screen's tools
used to be in three places — a bar over the canvas, a row of icons on the
frame's label, the menu — and which one held what was a matter of history.
They are listed under [A selected screen's frame](#a-selected-screens-frame).

Below `md` the workspace folds back: the floating toolbar described next (a
full-width bar on a phone, above the strip of screens), and the composer as a
sheet along the bottom of the canvas. The sheet folds to one line — its handle —
to show the project, and unfolds with a tap; it starts folded in a project that
has screens, and folds itself when a generation starts. Unfolded, it shows the
field and its buttons; `Options` unfolds the format, the chips and Muse's brief,
which otherwise took the whole of a small window. On a phone the screens are
shown one at a time: the arrows on either side (or a swipe beside the screen)
move to the previous or next one, and `2 / 5` says where you are. The toolbar's `Export` holds the same rows as the top bar's. There is no
top bar to hold a screen's tools there: its menu holds them all.

---

## The project toolbar

Below `md` only — from `md` its tools are in the top bar (above). Top-left of
the canvas, and the densest thing in the product. Three defences
keep it on screen: labels fold away below `md`, everything past `Modify` folds
into `More`, and the row scrolls itself rather than pushing the page sideways.

:::hotspots src=assets/ui/toolbar.webp alt="The project’s tools, in the top bar"
- 2.9,50 **Select**: No mode: a click selects a screen. Switches off whichever mode was on.
- 6.8,50 **Link**: Pick an element in a screen and draw a cable to the screen it should open.
- 10.8,50 **Interact**: Every preview becomes clickable at once.
- 14.7,50 **Modify**: Click an element to change or delete it; Shift or Ctrl + click to select several.
- 18.7,50 **Annotate**: Snip a region of a screen into the composer as a numbered reference.
- 65.4,50 **Demo**: Plays the prototype, in a device frame. See [Demo mode](interface.md#demo-mode).
- 76.4,50 **Share**: A link to the selected screen, or the project sent for approval.
- 88.8,50 **Export**: The runnable project as a `.zip`, the selected screen, the media.
- 97.4,50 **Inspector**: Shows or hides the column of panels on the right.
:::

### The three that never fold

| | Control | What it does | Cost |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg> | `Back` | Leaves the project. As above: this aborts a generation in flight. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg> | `Link` | `Draw links between screens`. Click an element inside a screen, then pick a destination. Turning it on turns `Modify` and `Annotate` off — and closes `System` or `Audit`, because the Links list it opens wants the same slot they do. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L20 8a2.8 2.8 0 0 0-4-4L4 16v4ZM14 6l4 4"/></svg> | `Modify` | `Click an element in a screen, then describe a change — no code needed`. Also mutually exclusive with the other two. | free |

The exclusivity is the point: all three modes make a click inside a screen mean
something different, and two of them at once would make a click mean nothing.

### The ten behind "More"

Rendered as buttons at `md` and above, as menu rows below it — from a single
list, so the two can never drift apart. <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M10.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M17.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0"/></svg> `More` itself only exists
below `md`.

| | Control | What it does | Cost |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-1.5V4a1.5 1.5 0 0 1 3 0v7m0-1.5a1.5 1.5 0 0 1 3 0V13m-9 0a1.5 1.5 0 0 0-3 0v2a7 7 0 0 0 7 7h1a7 7 0 0 0 7-7v-4"/></svg> | `Interact` | `Make all screens interactive (clickable buttons, animations)`. Hands the pointer to **every** preview at once. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/></svg> | `Annotate` | `Snip a region of a screen into the chat as a numbered reference`. The rectangle you drag becomes a thumbnail attached to the composer, and it travels with your next prompt. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 18h4"/></svg> | `Frame` | `Show or hide the iPhone frame on mobile screens`. **Disabled when the project has no mobile screen** — and the preference is not cleared with it, because it lives in one browser-wide key shared by every project. Disabling the control rather than resetting the setting is what keeps your other projects framed. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> | `System` | `Live design system — your DESIGN.md tokens, and a way to recolor them`. Closes `Audit`, or `Link` mode, if one was open. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5l8-3Z"/></svg> | `Audit` | `Evaluate SEO and accessibility`. Closes `System`, or `Link` mode, if one was open — all three want the same slot. **Opening the panel evaluates nothing.** | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"/></svg> | `Approval` | `Send the project to a client to comment on, approve, or ask for changes`. Opens the Approval panel in the same slot; the label carries the number of new answers, `Approval (2)`. See [Sending a project for approval](review.md). | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h7v16H3zM13 4h8v8h-8zM13 15h8v5h-8z"/></svg> | `Campaign` | `One brief, several consistent pieces: poster, flyer, post, story… Change a date, update the pieces that say it`. Opens the Campaign panel in the same slot. See [Campaign Studio](campaign.md). | each piece is one generation |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6M3 4v4.5h4.5M12 8v4.5l3 2"/></svg> | `Versions` | `Save, compare and restore versions of the project; try another direction on a branch`. Opens the Versions panel in the same slot as `System` and `Audit`. See [Versions and branches](versions.md). | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h12v12H3zM15 10l6-4v12l-6-4z"/></svg> | `Motion Ultra` | `Cut a video from the media library`. Opens the Motion Ultra panel — see below. | free to open |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l14 8-14 8V4Z"/></svg> | `Demo` | `Play the prototype — follows the links you placed`. Starts on the selected screen, or the first one if nothing is selected. See [Demo mode](#demo-mode) below. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/></svg> | `Export` | `Export a runnable Vite + React + Tailwind project`. Opens a menu of three stacks. | free |

The rule falls before `Demo`. The last two are the two ways to get something
**out** of a project: a demo of screens that already exist, an archive of code
that already exists. `Motion Ultra` is on the other side of it, with the modes and the
panels, because it is the opposite operation — it makes something that did not
exist a minute ago, out of the media library, and it opens a panel exactly as
`System` and `Audit` do. Beside `Export` it read as a fourth output format, which
is the one thing it is not.

It is still **deliberately not in a screen's context menu**. A cut is made from
the media library; it does not read a screen and cannot be derived from one.
Hanging it off a screen would promise a relationship the pipeline does not have,
and the first thing the panel does — ask which pictures to use — would contradict
it.

---

## The canvas

### The zoom bar

Bottom-left of the canvas from `md` up, where the composer is a column and no
longer covers that corner; below `md` it moves to the top and tucks under the
floating toolbar. Geometry, not taste — this was the reasoning when the composer
floated at every width: the bar is pinned to the left
margin and the composer is a centred 672px block, so seven controls only clear
it past roughly 1200px of window. Any narrower and the bottom-left corner sits
behind the composer, which is opaque — which is how the only zoom control in
the product came to be invisible on a laptop.

:::hotspots src=assets/ui/zoombar.webp alt="The zoom bar"
- 7.6,50 **Zoom out**: Around the centre of the view. `Ctrl/⌘ + wheel` does the same.
- 33.3,50 **Zoom in**: Around the centre of the view.
- 48.3,50 **Fit all**: Frames every screen, and keeps doing so until you move the view.
- 59.3,50 **Latest screen**: Frames the most recent screen.
- 70.3,50 **Arrange**: Repacks the board by each screen’s real size.
- 81.3,50 **Cables**: Shows or hides the cables between screens outside link mode.
:::

| | Control | What it does | Cost |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3M8 11h6"/></svg> | `Zoom out` | Steps out around the centre of the viewport. | free |
| | `100%` | The current scale. Not a control. | — |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3M11 8v6M8 11h6"/></svg> | `Zoom in` | Steps in around the centre of the viewport. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg> | `Fit all` | Frames every screen, and **keeps** doing so as screens are added, until you move the view yourself. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM12 2v3M12 19v3M2 12h3M19 12h3M13.4 12a1.4 1.4 0 1 0-2.8 0a1.4 1.4 0 1 0 2.8 0"/></svg> | `Zoom to the latest screen` | Frames the most recent screen. Disabled when there is none. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg> | `Arrange` | Repacks the board, respecting each screen's real size — a mobile screen does not get a desktop-sized cell — then fits the result. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 18c6 0 4-12 10-12"/></svg> | `Show the cables between screens` / `Hide the cables between screens` | The map of the prototype, outside link mode — see below. Remembered by the browser. In link mode the cables are always drawn. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/></svg> | `Vision` | Shows the canvas as seen with protanopia, deuteranopia, tritanopia or achromatopsia, or with blurred vision. A filter laid on the frames from outside: the screens, their thumbnails and every export are unchanged, and nothing is rebuilt. Remembered by the browser; from `md` up only. | free |

### What the mouse does

The hint in the top-right corner says it, and changes with the mode. Written out
once:

- **Drag on empty space** — marquee selection. Hold a modifier to add to it.
- **Space, or middle-click drag** — pan.
- **Wheel** — pans. **Ctrl or ⌘ + wheel** — zooms. A trackpad pinch arrives as
  the second, which is why it means zoom.
- **Double-click a screen** — that one screen becomes interactive, and says so
  with an `Interactive — click outside to leave` badge. This is not the same
  thing as the `Interact` toolbar button, which does it to all of them.
- **Right-click a screen** — the context menu.

When a screen is added — a generation, or **Duplicate** — the view glides to
it in about a third of a second, so the new frame is in sight while it is
written. A press, the wheel or a zoom button stops the move where it is; with
reduced motion the view cuts straight to it.

### In `Modify` mode

A click on an element opens the `Element` card (see [The modals](#the-modals)).
Three gestures never call a model: each one rewrites the screen's source,
lands at once, and `Revert to the previous version` undoes it.

- **Shift or Ctrl + click** gathers a selection, and a bar at the top offers
  `Change together`, `Delete` and `Cancel`. `Delete` — or the Delete key —
  takes the elements out of the code. An element a list draws several times
  asks first: this item only, or every one.
- **Press an element and drag it** to move it among its neighbours. A fuchsia
  line shows where it will land; the press must travel a few pixels, so a plain
  click still picks. Over an empty cell of a CSS grid, the cell lights up
  instead and the element is placed on it, by its `col-start-*` and
  `row-start-*` classes. **Esc** cancels the drag. A press inside the selected
  element moves that element; elsewhere, the element under the cursor — or its
  nearest container that has neighbours, since an only child has nowhere to go.
- **Alt + arrows**, with exactly one element selected, moves it one neighbour
  back or forward. The selection follows it, so the keys can be pressed again.

What Mocky will not move by itself, and says why: an element out of its own
block, an item of a list the code computes, something a list or a reused
component draws several times (it would move everywhere at once), and a grid
cell for an element whose classes the code computes. Describe those to the
model in the `Element` card.

**Locking an element.** `Lock`, in the `Element` card, protects a logo, a
photo or a whole block from the model's passes: an edit, a repair, a polish,
an accessibility fix and a page fit leave it exactly as it was. Mocky checks
after each pass instead of trusting the model: a locked element the pass
changed is written back as it was (the notice says so), and a pass that
removed one is refused. What is kept is the element itself — its content, its
own classes and what it holds; its place on the page also depends on the block
around it, which a pass may still change. A locked element opens on `Unlock`.
`Regenerate` starts over and keeps no lock. The lock is an attribute in the
code (`data-mocky-lock`), so it follows the screen into a copy, a version or a
template.

**Blocks.** The `Element` card's `Reusable block` row saves the clicked element
as a block (`Save as a block`) or puts a saved block right after it
(`Insert a block here`). On a copy of a block, it says which one and offers
`Save into the block`, and `Update this copy` when the library has a newer
version. See [Reusable blocks](templates.md#reusable-blocks).

### Cables between screens

Every link is drawn as a **[[cable|cable]]**, like a mind map: it leaves the element it
was placed on and lands on the edge of the screen it opens, with the element's
text written along it.

- **Outside link mode** the cables are a map: faint, behind the frames, deaf to
  the pointer, so they never steal a click from a screen. The zoom bar's
  `Show the cables between screens` / `Hide the cables between screens` turns
  that map on and off.
- **In link mode** they come to the front and become controls. Pick an element in
  a screen and a cable follows the pointer; the screen under it lights up, and a
  click — or letting go, if you dragged — plugs it in. `Choose from the list` is
  the keyboard way to the same choice, and Esc or a click on empty space cancels.
- **An existing cable** can be selected, removed (`Remove the link (Delete key)`)
  or reconnected: drag the socket at its end onto another screen.

The cables are routed around the frames rather than through them, and several
leaving one screen fan out instead of piling up.

---

## A selected screen's frame

Select exactly one screen and its tools appear in the app's top bar, after the
canvas modes. Select two and they disappear — every action in the group is about
one screen. The frame itself carries only its name, its badges and, while it is
selected, a `Download` pill above it.

| | Control | What it does | Cost |
|---|---|---|---|
| | The screen's name | Printed first in the group, from `xl` (1280px) up. | — |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"/></svg> | `Edit with a message` | Puts the cursor in the composer: what you type next is an edit of this screen. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg> | `Polish (detect and correct)` | The quality pass. See [Quality pass](quality.md). | model |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/></svg> | `Regenerate a variant` | The same prompt again, for a different design. | model |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v10l-6 6H4zM14 20v-6h6M8 9h8M8 13h4"/></svg> | `Notes on this screen` / `Notes (N)` | Opens the screen's private notes. See the context menu's `Notes` below. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l14 8-14 8V4Z"/></svg> | `This screen animates — click to hold it still` / `This screen is held still — click to animate it again` | Play or pause the motion already in this screen's code. Not on a document: a page does not move. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M9 6V4h6v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></svg> | `Delete screen` | One confirmation. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M10.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M17.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0"/></svg> | `All the screen’s actions` | The same context menu the right-click opens, under the button. | free |

Above the frame:

| | Control | What it does | Cost |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/></svg> | `Download` | A document: always there, selected or not, and opens `Download the document`. A web screen: only while it is selected, and opens a short menu — `Export as a PNG image (whole page)`, `Export as PowerPoint`, `Download .tsx`. Downloading stays beside the thing it downloads. | free |
| | The name | **Double-click it to rename** the screen in place (`Double-click to rename`). The menu's `Rename` does the same through a prompt. | free |

The request that created the screen is no longer a button on its label: it is
`Show the request that created this screen` in the context menu.

Drag any of the eight handles to resize; the pixel size is printed under the
frame while it is selected.

### The badges

They sit beside the name, and three of them show even when the screen is not
selected — a screen behaving unusually should say so without being clicked.

| | Badge | What it means |
|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M8 3h8l-1 6 3 3v2H6v-2l3-3-1-6Z"/></svg> | (pin, before the name) | `Reference screen for the layout of new screens`. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l14 8-14 8V4Z"/></svg> | `Still` | This screen never animates, whatever the composer says. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v10l-6 6H4zM14 20v-6h6M8 9h8M8 13h4"/></svg> | (a number) | This screen carries that many notes. Shown selected or not — a note you only see once you clicked the screen is one you will not think to look for. Clicking it opens them. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-1.5V4a1.5 1.5 0 0 1 3 0v7m0-1.5a1.5 1.5 0 0 1 3 0V13m-9 0a1.5 1.5 0 0 0-3 0v2a7 7 0 0 0 7 7h1a7 7 0 0 0 7-7v-4"/></svg> | `Interactive — click outside to leave` | You double-clicked this one. |

### The cards beside the frame

When a screen was built with a Muse image, that image sits in the grid to the
right of the frame — outside its bounds, so it never covers the design. Below a
certain zoom it is not drawn at all, on the grounds that an illegible card that
sweeps across its neighbours is worse than no card.

The badge under the picture names its **role**, which is the thing you cannot
see by looking at it:

- `Placed` — the image is in the screen, as a real `<img>`. When Muse also
  painted its own inspiration plate for that run, the card shows the page's
  picture: the plate was only looked at.
- `Inspiration` — the image is **not** in the screen. It was shown to the model
  as an art-direction reference: palette, light, composition. That is what the
  card shows when the page itself received no picture — Muse's plate, or a
  library picture you ticked `Inspiration` only.
- `Placed + ref.` — both: a library picture ticked `In the project` **and**
  `Inspiration`, looked at and embedded.
- `Muse image` — the role was never written down. Not a fourth role: it is what
  a screen generated before the distinction existed says instead of guessing.
- `Motion Ultra · N pictures` — the screen was built by Motion Ultra, and the
  card is the first picture of its series. With several, frames are stacked
  behind it; clicking opens the viewer on the whole series (arrows, ← →,
  thumbnails).

Under it, the media **attached** to the screen, when there is one — an exported
cut, or a scroll sequence. Attached, never *used*: none of it is in the screen's
code, which is the whole distinction `Change the media…` keeps in two sections.
The still is drawn by the browser out of the file itself, because no poster is
cut for a cut (that would mean ffmpeg, the one dependency Motion Ultra deliberately
does not have). Clicking it plays the cut; a sequence opens in `Media`, where
the frame-by-frame player already lives.

A media the library has lost keeps its card, and the card **says so**:
`Media not found`, and the caption tells you it is still attached until you
detach it. That state is reached by the file failing to load — a deletion, or a
hash belonging to another account — and it exists because the alternative was a
black rectangle under the ordinary caption, which is also what a cut opening on
a black frame looks like.

The design system the screen was generated from is **not** a card beside the
frame any more. It used to be — a DESIGN.md card under every frame — while the
Style panel stayed empty whenever the project had no direction of its own, which
is exactly when those cards were the only answer. It now lives in the Style
panel, for the selected screen: see [System](#system).

`View larger`, in that panel's `Selected screen` block, opens the design a
screen recorded full size, where `Use this design` sits beside `Save as…`. The
window opens on **Web preview**: a mock web page — a browser frame, a header,
a hero, three cards, a form, a footer — painted with the colours the document
resolves and set in the typefaces it declares. The headline is the document's
concept when it has one, the cards are its first layout rules, and under the page
a legend lists each colour role with its hex, marked *inferred* when the
document did not state it and Mocky filled it in. A typeface renders only if it
is installed on your machine (Mocky loads no webfont); the legend names the face
the document asks for. **Specification** switches to the numbered sheet, which
is where the document is edited and saved — a design system is judged on its
words too, not only on what a page looks like.

---

## The screen context menu

Right-click a screen, or use <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M10.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M17.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0"/></svg> `All the screen’s actions` at the end of the selected screen's tools, in the top bar.

The menu is in three groups, a rule between them: what **changes** the screen
(edit, polish, regenerate, media, frames, animations, revert), what **leaves**
with it (`Export ›`, `Share`), and **housekeeping** (rename, duplicate, notes,
versions, display format, DESIGN.md, code, the request that created it) — then `Delete screen`. An item with
`›` opens a second panel beside the menu, on hover, on a click, or with `→`.

The menu of a document, which opens on its own two items:

:::hotspots src=assets/ui/docmenu.webp alt="A document’s context menu"
- 50,3.5 **Edit with a message**: Selects the document and puts the cursor in the composer.
- 50,8.5 **Polish**: Checks the design against named rules and corrects what it finds.
- 50,13.4 **Regenerate a variant**: The same prompt again, for a different design.
- 50,43 **Fit to page**: A document only: when content runs past a page, measures it and asks the model to win the space back. Kept only if it fits better.
- 50,49.3 **Export ›**: `Download…` — PDF with fillable fields, PowerPoint / Google Slides, or PNG images — and the `.tsx`.
- 50,54.2 **Share**: A temporary public link and a QR code.
- 50,70.4 **Notes**: Private notes on this screen, never sent to a model.
- 50,96.5 **Delete screen**: One confirmation, and it is gone.
:::

| | Item | What it does | Cost |
|---|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4V5Z"/></svg> | `Edit with a message` | Selects the screen and puts the cursor in the composer: what you type next is an edit of this screen, sent with `Update`. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/></svg> | `Download…` | A document only: opens `Download the document` — PDF with fillable fields, PowerPoint / Google Slides, PNG images. See [Documents](documents.md#downloading). | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg> | `Fit to page` | A document only: measures what runs past the page, asks the model to win it back, measures the answer and keeps it only if it fits better, on the same number of pages. See [Documents](documents.md#when-content-runs-past-the-page). | model |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/></svg> | `Regenerate a variant` | Re-runs the screen's own original prompt for a different result. The previous code is kept, so `Revert to the previous version` undoes it. | model |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg> | `Polish (detect and correct)` | The quality pass: check, correct, check again. See [Quality pass](quality.md). | model |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L20 8a2.8 2.8 0 0 0-4-4L4 16v4ZM14 6l4 4"/></svg> | `Rename` | A browser prompt. Double-clicking the name on the frame does the same in place. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6M3 4v4.5h4.5M12 8v4.5l3 2"/></svg> | `Versions of this screen` | Every saved state of this screen — its own versions and every project version that held it — to compare with the current one or restore. See [Versions and branches](versions.md). | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 9h11v11H9zM5 15H4V4h11v1"/></svg> | `Duplicate` | Copies the screen, named `{name} (copy)`, placed by the same rule as any new screen rather than on top of the original. **The links are not copied** — a duplicate arrives inert, because a hotspot pointing where the original pointed is a flow nobody drew. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v10l-6 6H4zM14 20v-6h6M8 9h8M8 13h4"/></svg> | `Notes` / `Notes (N)` | Your notes on this screen: add, edit, delete, each dated. **Private: never sent to the model** (invariant I9) — to make a remark shape the next generation, copy it into the composer. Not carried over by `Duplicate`. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg> | `Share (QR code)` | Creates a temporary public link to this one screen, with a lifetime you choose. A snapshot: editing the screen afterwards does not change what the other person sees. | server |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l-6-6 6-6M15 6l6 6-6 6"/></svg> | `Show code` | The generated source, read-only. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"/></svg> | `Show the request that created this screen` | Opens `Original request`, with `Copy the request`. On a screen imported or made before requests were recorded, it says none was. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M8 3h8l-1 6 3 3v2H6v-2l3-3-1-6Z"/></svg> | `Pin as layout reference` / `Unpin as reference` | Makes this screen the layout the **next** generations imitate. It does not change this screen. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> | `Export as a PNG image (whole page)` | An ordinary screen only: the whole page as one picture, at 1.5× its size, laid out at the screen's own height so a full-screen hero stays the size you see. See [Exporting a screen as a picture or slides](brand.md#exporting-a-screen-as-a-picture-or-slides). | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/></svg> | `Export as PowerPoint` | An ordinary screen only: the page cut into 16:9 slides (9:16 for a phone), its text editable, a cut never going through a block of text. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16"/></svg> | `Download .tsx` | Writes the component to a file. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/></svg> | `Revert to the previous version` | Only present when there is a previous version. Every rewrite of the code records one — edit, automatic repair, polish, regenerate, add animations, audit fix, and the two free ones, an image swap and an instant text change. **One level, and it clears itself**: reverting drops the stored version, so the item disappears and there is no redo. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/></svg> | `Make this screen my DESIGN.md` | Reads the screen and writes the project's direction from it. Asks for confirmation when a direction already exists. | model |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> | `Edit DESIGN.md` | The full-page editor. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h4v16H4zM10 4h4v16h-4zM17.5 4.6l3.3 15.1"/></svg> | `Change the media…` | Lists the images actually present in the code and swaps them, one place or everywhere. Sources: the library, an upload, or a fresh generation. | free / image |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M6 8.5v7M8.5 6h7M18 8.5c0 5-6 4.5-9.5 8"/></svg> | `Visual…` | On a screen that draws a [visual](visuals.md): switches its family or its box style, or makes a copy in another size. Rewrites the source with no model call; `Revert` undoes it. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/></svg> | `Frames…` | Changes the shape, picture, framing or shadow of each picture in a shape on the screen, or puts one of its pictures in a frame. Rewrites the source with no model call; `Revert` undoes it. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h8M7 3v2M5 5c0 4 3 7 6 8M10 5c0 4-3 8-7 9M13 21l4-10 4 10M14.5 17.5h5"/></svg> | `Translate…` | Adds a translated **copy** to the right of the screen, in the language you pick; the original does not change. Only the words go to the model, as numbered data, and each answer is written back where its words were — the layout, the pictures and the code are identical. A value the code compares against (a tab's state) is never translated. On a document, the copy reports its own overflowing pages, and `Fit to page` is one right-click away. | model |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6h10M10 12h10M10 18h10M4 5h2v2H4zM4 11h2v2H4zM4 17h2v2H4z"/></svg> | `Fill in…` | The screen's **fields to fill**: tick once the texts and pictures that change (a dish, a date, a photo) and name them, then fill a copy beside the screen or the screen itself. Written in place, no model. See [Screens to fill in](templates.md#screens-to-fill-in). | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4V3ZM12 7v6M9 10h6"/></svg> | `Insert a block…` | Puts a saved **block** — a header, a band, a card, a footer — at the end of the screen, or on the last page of a document. Written in place, no model. See [Reusable blocks](templates.md#reusable-blocks). | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 18h4"/></svg> | `Compare phone, tablet, desktop…` | An ordinary screen only: opens it at 390, 820 and 1440 px side by side, scrolling together. What runs past the edge at each width is outlined in the preview and listed with its overshoot in pixels. `Fix for all three sizes` asks for one correction with breakpoints, kept only if it measures better. See [The size comparison](#the-size-comparison). | free; model for the fix |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M9 6V4h6v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></svg> | `Delete screen` | One confirmation. | free |

### The submenus

Four items open a second panel instead of acting at once.

**`Animations ›`** holds two things that look alike and are not.
`Add animations` — `Subtle` · `Moderate` · `Rich` — rewrites the code to add
motion, keeping content and layout: it costs **model**, and is revertable.
`Play animations` — `Yes` · `No`, the current one checked — only decides whether
the motion already in the code runs. Free. Both states are listed, because in a
menu a single item that changes wording never shows you what the other states
are. Not on a document: a page does not move.

**`Export ›`** is every way the screen leaves Mocky: `Download…` for a document,
`Export as a PNG image (whole page)` and `Export as PowerPoint` for a screen, and
`Download .tsx` and `Send to an application…` for both. Free.

**`Display format ›`** — `Mobile` · `Tablet` · `Desktop` · full height. Resizes
the frame and tells later passes what device this is. Free: no code is
rewritten. Not on a document, whose size is its page format.

**`DESIGN.md ›`** — `Make this screen my DESIGN.md` (model), `Edit DESIGN.md`,
and `Pin as layout reference`.

---

## The composer

The creation column on the left from `md` (see [the workspace](#the-project-workspace)); below it, the floating bar at the bottom. It is the only control in the product that
changes verb depending on what is selected.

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

`Screen type` opens this menu — a [[screen type|screen-type]] for a screen, or a [[document|document]]:

:::hotspots src=assets/ui/types.webp alt="The Screen type menu: documents, social media and screens"
- 50,1.5 **What a type does**: It gives the model the structure of that kind of screen. Your words still come first, and the style stays your direction’s.
- 50,7.8 **Documents to print or export**: Flyer, poster, report, documentation, résumé, invoice or quote, certificate, menu, business card — fixed pages. See [Documents](documents.md).
- 50,42.9 **Social media**: Instagram, Facebook and LinkedIn posts, in the platforms’ own sizes.
- 50,57.4 **Screens**: Dashboard, planning, kanban, table, landing page, pricing, product, checkout, sign-in, onboarding, settings, messaging, booking, article, portfolio.
:::

### The options under the field

The composer asks its questions in the order they come: **what** is made
(`Format`, `Screen type`, a fold — above the field), the request, then **how**
it is made — options in three named groups: **Style** (`New direction`,
`Three directions`, `Brand`), **Generation aids** (`Diagrams`, `Rules`, `Creative`, `Muse`, `Flows`) and
**Pictures** (where new pictures come from, and `Screenshots of a site`). Each
option is a row: its name, one line of what it does, and a switch that says
whether it is on. [Motion Ultra](motion-ultra.md) has no row: it runs on every
new screen of an account that has it. In the project's column the buttons
sit right under the field and the options below them, so `Generate` is in view
as soon as the column opens; the column scrolls as one piece, `Also make` and
the history after the options. The first composer, on an empty project, is wider and shows the
same options as equal tiles — icon and switch, name, and what the option does
in full — with `DESIGN.md` first and `Campaign` beside the format: two columns on
a phone, three on a tablet or an unfolded phone, two rows from 1024px.


| | Chip | What it does | Cost |
|---|---|---|---|
| | `Model` | Which model writes your screens, among those an administrator offers you; `Default` is the instance's. It applies to edits and corrections too, on every device. In a project it is the first option; on the first composer, a button beside `Generate`. Not shown when nothing is offered, on the free plan, or with your own key. See [Models to choose from](admin-dashboard.md#models-to-choose-from). | free |
| | `New direction` | This prompt writes the project's art direction, which every screen after it follows. **It unticks itself once the screen is generated.** Hidden while editing a screen — an edit reworks what a direction produced, and letting a chip rewrite that direction would reattribute every other screen in the project. To change the direction from a selected screen, say so in the request (see [the field](#the-field-and-its-two-buttons)). | free (arms the next generation) |
| | `Three directions` | Opens three art directions for the request, from three schools, side by side; the one you choose becomes the project's direction. Nothing is generated until you choose. Also a tile on an empty project. See [Three directions to choose from](muse/overview.md#three-directions-to-choose-from). | one model call |
| | `Diagrams` | Before the screen is generated, a window proposes drawings for the request and you choose: the worked drawings first — a playable diagram, a technical figure, a pop-up card, a neighbourhood plan — then the diagrams of the catalogue. What it offers follows where the screen goes: still drawings for a document, drawings to handle for a web page; with no type chosen, it asks `Paper` or `Web`. On every type of screen; always on for a Visual. For this composer's session; in Auto the decision model decides it. See [Visuals](visuals.md). `Choose`, on the option, opens that window now; the drawing chosen is named on the option and taken by the next generation. | free (arms the next generation) |
| | `Creative` | A **project** setting: Normal (off, the default) or Creative. In Creative, new screens are asked for less expected compositions — asymmetric grids, scale contrast, varied rhythm between sections — inside the same art direction, and Muse writes a bolder dossier. The palette, the typefaces and accessibility do not change, and neither do the corrections (repair, Polish, accessibility fix, Fit). Ignored in `Reproduce`. Hidden while editing. | free (no extra call; at most one more dossier revision with Muse) |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4c-6 0-11 4.5-12.5 11L6 20M20 4c0 6-4.5 10.5-11 11.5M20 4 9 15M5 20h6"/></svg> | `Muse` | Inspiration, art direction, real copy and pictures. **On by default**; switching it off gives back the plain generation, byte for byte. Its settings — inspiration links, your pictures, how many pictures to create, the video — are in the Muse panel. See [Muse](muse/overview.md). | free (arms the next generation) |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 18c6 0 4-12 10-12"/></svg> | `Flows` | On by default. New screens are pages of a **working prototype**: forms, a simulated sign-in, filters and a shared cart work in the demo, and the screens a flow leads to (`account`, `cart`, `confirmation`…) are **created automatically** after the screen, three at most. Off, a screen is generated on its own, as before. Hidden while editing. See [Working prototypes](flows.md). | each created screen is one generation |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h7v16H3zM13 4h8v8h-8zM13 15h8v5h-8z"/></svg> `Campaign` | On an empty project, beside the format: opens the Campaign panel, which turns one brief into several formats. See [Campaign Studio](campaign.md). | each piece is one generation |
| | `Format` | The viewport preset for the next screen. Only shown when creating, not when editing. With a document type, the same chips become **page formats** (A4, A3, US Letter, 16:9, or the social sizes). | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg> | `Screen type` | What kind of screen the next one is — dashboard, planning, kanban, landing page, pricing… — or, under `Documents to print or export` and `Social media`, what kind of document. The type's structure guides the generation; your words still win. **It stays armed**, and a project opens on the type of its latest screen; the ✕ beside it removes it. Ignored in `Reproduce`. | free (arms the next generation) |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> | `Picture` · `No picture` / `Generated` / `Free photo` | A document only: whether it carries one picture, and where it comes from. `No picture` composes with shapes and colour. Remembered by the browser. | Generated: the image model's price |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> | `Images` · `AI` / `Free` / `None` | Where a new screen's new pictures come from: generated by the image model, real free photos from Pexels and Pixabay found from each picture's subject, or nowhere. **None** makes no new picture outside Motion Ultra (it is not offered while Motion Ultra is on, whose series is the pictures); with Muse on, the project's existing pictures then take the places its dossier planned for pictures. Whatever the choice, a new screen is offered the pictures the project's other screens already show, and asked to reuse them unless your request says otherwise. Shown when Muse or Motion Ultra is on or screenshots are attached, with only the choices your account has: no **AI** on the free plan nor for an account left out of Admin → Images → AI-generated images, no **Free** without a Pexels or Pixabay key opened to you. Remembered by the browser. | AI: the image model's price · Free and None: nothing |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg> | `Muse` · `Show` / `Hide` | Folds and unfolds the Muse panel and its dossier. Shown only when Muse is on and you are creating; on a phone it is one of the `Options`. Always folded when a project opens on a touch device — a phone or a tablet — whatever was chosen last time; on a computer it stays as you left it. | free |

Above those sit the transient rows: numbered annotation thumbnails, each with a
remove button that is visible at rest rather than on hover — hover does not
exist on a phone, and a control that appears only on hover is not hard to find
there, it is unreachable. And, when screens are selected, one chip per screen
with `Remove from selection`, plus `clear`.

### The field and its two buttons

The buttons sit on a row of their own, so the field keeps the whole width:
`Improve` on the left, `Generate` (or `Update`) on the right.

| Control | What it does | Cost |
|---|---|---|
| The text field | `Describe another screen to add to this project…` when nothing is selected; `Describe a change to apply to the selected screen…` when something is. Two lines when empty, it grows with what you write up to about nine, then scrolls. **Ctrl/⌘ + Enter** submits. | — |
| `Generate` | Creates a new screen. | model |
| `Update ({count})` | The same button, when screens are selected: edits those screens instead of creating one. | model |
| `Cancel` | Appears while working — in the first composer of an empty project too — and while the film of a page already written is being made. Cancels the run **and cuts its model calls at the provider**: nothing more is spent on it ([F6](architecture/invariants.md#series-f-the-free-plan)). | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg> `Improve` | `Improve the prompt` — rewrites what you typed into a complete brief (sections, realistic content, states), for the format and type chosen. It knows what the run will do and what Mocky can draw: a document is briefed as a document (the facts as given, no app states), Muse is left the copy and the pictures, diagrams, Motion Ultra and Flows are written for when they are on, as are the pictures' source, the brand, the rules and — in Auto — the options [Auto chooses](decision-model.md#improve-in-auto), and nothing is asked that Mocky cannot make (sound, a live map, a real back-end). The text streams into the field; `Stop` keeps what you had. Unavailable with site screenshots, which are the brief. | model |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/></svg> `Back to your text` | Appears after an improvement: puts your own words back. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> | `Site or document` — `Attach an existing site or document`: see below. Screenshots also arrive by **pasting** into the field or **dropping** them anywhere on the bar. | free |

On a phone (a coarse pointer), three things differ. The first composer, on an
empty project, has a taller field, and **nothing puts the cursor in it on
arrival** — nor in the library's search: the keyboard would cover the very
thing the page was opened to show. And switching an option — a tile, the
`Images` source, a box in the Muse panel — gives
a short vibration, so a tap that changed something is felt as well as seen. It
needs no permission, and a browser without the Vibration API simply stays
silent.

That one button doing two jobs is the single most common surprise in Mocky: if
a screen is selected, you are editing it, and there is no new screen coming.
`clear` next to the chips is the way out.

**Changing the whole look while editing.** An edit keeps the art direction in
force: "make the header dark" changes the header, in the project's palette. A
request that names the whole look — "a completely different visual theme,
colours included", "une nouvelle direction artistique, noir et jaune", "change
the entire style" — is read as such, before any model call, and runs
differently: the model first writes a **new art direction** from your words
(leaving the current palette and typefaces, measured, not trusted), then
**restyles** the selected screens under it — every colour, typeface and
treatment changes, the text, the sections, the links and the interactions stay. A diagram (`<Visual>`) keeps what it says — its family and its content are put back if the model touched them — and takes the new palette, corners and display face; a restyle that would remove one is refused and the screen stays as it was.
That direction becomes the project's: the next screens follow it, the
`Design System` panel can put the old one back, and the screens still painted
in the old one are offered the new values. "Apply the project's art direction
to this screen" restyles a screen under the direction already in force, with no
new document. A request about one part ("change the style of the button
completely") stays an ordinary edit. From an assistant, `edit_design` does the
same.

### Screenshots of a site, or a document

Attach up to four screenshots of a site that already exists — from the floating
bar, or from the welcome card of an empty project — and choose what they are for. A prompt becomes optional — the screenshots are the request; a
sentence can still say which page to build or what matters.

| Choice | What the screen takes from the screenshots | What does not run |
|---|---|---|
| `Reproduce` | Everything: the same sections in the same order, the copy transcribed word for word in its own language, the colours as exact hex values, the character of the type, radii and shadows. Pop-ups and banners floating over the page are left out. | Muse, the planner, Motion Ultra and the project's direction — the screenshot is all four. When the project has no direction yet, the reproduced site **becomes** it, so the next page you ask for belongs to the same site. |
| `Redesign` | The content only: brand, navigation, headings, figures, prices, calls to action. The look is new — the project's direction, or Muse's when it is on — and a result that could be mistaken for the screenshot has failed. | The planner and Motion Ultra, whose job is to invent a structure the site already has. |

Pictures inside a screenshot (photos, illustrations, logos) cannot be lifted
out of it — they are the site's, and they are never stored. What they **show**
can be: the reading step lists up to six of them (section, subject, shape), and
each gets a replacement from the composer's `Images` choice — a free photo that
a vision model picks among thumbnails (or refuses them all), or a generated one.
Each lands where the original was. One that finds nothing, and every picture
past the sixth, stays a block of the same size and dominant colour, and a
sentence says how many. A redesign with Muse on takes its pictures from Muse's
dossier instead, so there are never two sets. Logos and icons are drawn as SVG
or text.

A full-page capture is cut, in the browser, into near-screen-shaped parts of
1 280 px wide with a slight overlap, because a 1 440 × 9 000 page shrunk whole to
a model's input size arrives 250 px wide with every line of copy unreadable. The
thumbnail says `×5` when that happened. Eight parts in all per request.

**The site itself works too**: an `.html` page (its CSS and JavaScript inside
it), or a `.zip` of the site's folder with its stylesheets, scripts, pictures
and fonts. Mocky renders it at 1 440 px wide and photographs it, and from then
on it is a screenshot like the others — same cut, same two intents. It is
someone else's code, so it never runs next to Mocky: its scripts run in a
sandboxed frame with no access to Mocky's storage or page, and allowed to
load resources but not to send anything (no fetch, no form, no frame); what
gets photographed is a copy of the result with every script and every
outside address removed. A stylesheet loaded from another site cannot be read
back, so a page that depends on one may come out partly unstyled — attach a
screenshot of it then. The file is never uploaded or kept.

**A document works too**: a PowerPoint deck (`.pptx`), a Word document
(`.docx`) or a PDF, from the same button — `Site or document`. It becomes the
pictures of its pages — up to eight: a deck's slides, the PDF's pages, the Word
document as one sheet cut into parts — and its **own text** travels with them,
exactly: where the text and a picture disagree on a word or a figure, the text
wins. The new screen is a **document in the file's format** — 16:9 slides for a
deck, A4, Letter or A5 read off the page's proportions — whatever the composer
shows; `Make it in another size` changes it afterwards. `Reproduce` rebuilds it
slide by slide, word for word; `Redesign` keeps every title, point and figure
and gives it a new template. In Auto, the file's kind, pages and format are what
Auto reads to choose the type of a redesign (a deck as a presentation or a
report, one A4 page as a flyer or a poster). A document is attached on its own.
Pictures inside it are not lifted out — the same replacements as a site's.
A deck or a Word file is read in the browser (its XML, nothing runs) and
photographed in a frame that runs nothing; a PDF is drawn by pdf.js. **A PDF is
the faithful way**: pdf.js draws it as its author saw it, while the reader of a
`.pptx` or `.docx` is Mocky's own and redraws text, pictures, tables, colours,
gradients and simple shapes — but not a chart, a SmartArt or a special shape
(a chevron, a star), which come out as blocks or rectangles. When a file holds
any, the composer says how many and suggests exporting it as a PDF from
PowerPoint or Word and attaching that instead. A 16:9 PDF — a deck exported —
is read as slides. The file
is never uploaded or kept. The old binary `.ppt` and `.doc` are not read: save
them in the current format first.

**The screenshots are never saved.** They leave the browser in the one request
that uses them and nowhere else — no upload, no library, no sync. A screen
remembers that it was built from a site and in which mode, so `Regenerate`
reuses the screenshots during the same session and, after a reload, says it
needs them again rather than inventing a page from "Reproduce this site".

On a selected screen, attached screenshots are plain references like the
annotations: the words say what to take from them. A model without vision is
refused up front, with a sentence saying so.

---

## The side panels

From `md` they are tabs of the inspector, on the right (see [the workspace](#the-project-workspace)); below it they float at the same place, on the right, under the toolbar.

### Links

Open with `Link`. Lists every link in the project, with a count.

| | Control | What it does | Cost |
|---|---|---|---|
| | `Done` | `Leave link mode`. | free |
| | `From which screen` | Which screen to read. The screen is chosen **here** and not on the canvas, because link mode makes a click inside a frame designate an element rather than the frame. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/></svg> | `Suggest links` | Reads the rendered screen and proposes links. **Despite the wand, no model is involved**: it matches the `href` the model wrote, and labels that echo another screen's words. The proposal dialog says which of the two reasons applies for every row, and nothing is written until you confirm. | free |
| | A link row | Click to centre the canvas on it. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5l14 14M19 5 5 19"/></svg> | `Delete link` | Removes that one link. | free |

### System

Open with `Style` in the inspector's rail (`System` in the toolbar below `md`).
Your DESIGN.md's colour tokens, as a palette and a rendered sample. It is the
**one** place the design shows: no card beside a frame repeats it.

When the project has no direction of its own yet — Muse switched off, no
DESIGN.md written — the panel is not empty: it shows the design the selected
screen was built from, or else the newest screen's, and says so (`The project
has no DESIGN.md yet: this is the one screen “…” was built from`). Recolouring
it there makes it the project's.

**An edit that recolours a screen recolours the panel.** Ask "passe les couleurs
du rouge au bleu" and the colours of the direction the edit moved — the red and
its darker shade, here — are rewritten in DESIGN.md to the blues that replaced
them, and a notice lists each one (`Primary #dc2626 → #2563eb`). It is read off
the code before and after, with no model call: a colour moves only where most of
the places that used it changed, so "make this one button blue" leaves the
accent alone. Only edits you ask for (the composer and `Modify`), never Polish
or an accessibility fix. Going back works the same way: restoring a screen's
version or `Revert` puts the direction's colours back to the ones that code
used. The next screens follow the new colours; the screens
already there keep theirs.

With exactly one screen selected, a `Selected screen · {name}` block sits above
the palette, with what can be done with that screen's design:

| | Control | What it does | Cost |
|---|---|---|---|
| | `View larger` | Shown when the screen **recorded** a design. Opens it full size (below). | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 6L20 5"/></svg> | `Use this design` | Shown when a design was recorded **and** it is not the project's current one. Restores the recorded copy as the project's direction, byte for byte. No re-reading, no model call. | free |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/></svg> | `Derive a DESIGN.md` | Shown when nothing was recorded. Asks a model to read the screen and write the design system it implies. | model |

`Use this design` and `Derive a DESIGN.md` are never shown together — you only
ever see the one that applies, which is why they are easy to mistake for each
other.

| Control | What it does | Cost |
|---|---|---|
| A swatch | Selects the token. The panel then offers a palette — the design's other colours, a grid of default colours, a custom colour, and `Eyedropper` to take a colour anywhere on screen (a screen, a photo; Chrome and Edge only, `Esc` cancels) — a hex field and `Apply`. A double-click on a palette colour applies it at once. The DESIGN.md editor's colour sheet offers the same palette. | free |
| `Apply` | **Rewrites that one token in DESIGN.md.** Every future generation follows the change. Screens already on the canvas move only if you say so — see below. | free |
| `Edit` | `Open the full DESIGN.md editor`. | free |

**When the direction moves, the screens can follow.** Whatever moved it — a
swatch, the DESIGN.md editor, `Use this design`, an edit that recoloured one
screen — a notice above the composer counts the screens that still paint the
old value (`2 screen(s) still use the old value: Accent #c6ff3d → #7a5cff`) and
offers `Apply to the screens`. That rewrites those screens' code with no model
call: the exact hex wherever it is written, and a heading or body font wherever
it is named as a font. A Tailwind shade or a hex merely close to it is left
alone and counted (`2 close but different colour(s) will stay as they are`): an
approximation rewritten in silence would be a decision nobody made. Each screen
gets `Revert`; a screen being worked on, or changed meanwhile, is skipped and
said. `Dismiss` leaves everything as it is.

### Audit

Open with `Audit`. One screen at a time, chosen from thumbnails — thumbnails
already captured, never taken here, because a capture needs a same-origin iframe
and running model-written code on Mocky's own origin is not something a panel
should do as a side effect of opening.

| Control | What it does | Cost |
|---|---|---|
| A thumbnail | Picks the screen, and frames it on the canvas so the report is about something you can see. | free |
| `Evaluate` / `Evaluate again` | Runs the deterministic rules over an AST, in the browser. Works with the backend down. | free |
| `Deep analysis` (checkbox) | Adds the questions a rule cannot settle — does the `alt` describe the picture, does the heading describe its section. Off by default. | model, when the evaluation runs |
| `Fix` | Corrects one finding. | model |
| `Fix all` | Corrects every enforceable finding. | model |

Two things the panel says out loud rather than in a tooltip.
**`Source-only analysis`**: the score is about markup and what classes declare,
so a 100 does not mean "conformant". And a family row can read `not applicable` or
`not measured` instead of a number — a screen with no form and a screen whose
forms are perfect produce the same empty finding list, and only one of them has
earned a score.

Findings marked `Advisory — not corrected automatically` have no `Fix` button by
design; they are judgement calls the correction pass is not allowed to spend an
iteration on.

The last block, `Exported document`, is not about the chosen screen at all. It
is computed once for the project and repeated under every screen, because a
Mocky screen is a component: it has no title, no language and no description,
and those three exist only in the HTML the export writes. Nothing there has a
`Fix` button either — the fault, when there is one, is in the project's name or
in its product name, not in any screen's markup.

---

## The Motion Ultra panel

Open with `Motion Ultra`. A film for a screen. The ordinary answer is **composed**: a
model builds each scene out of a catalogue of typed blocks over a ground that can
move, and five ready-made compositions stay reachable by name — a slideshow, a
banded screenshot, a phone-shaped cut, animated titling, a product spotlight.
**The render runs on the Remotion worker, not in this browser** — and that worker
is a separate, opt-in Docker service, so the first thing the panel does is say
whether it is there. Why it is built that way is in [Motion Ultra](video-export.md).

No film is made on its own. There are two ways to get one: Motion Ultra's
`Video background`, which gives one section of each new screen a film rendered
for it, and this panel, where you cut one by hand, revise one, or ask for
another. (The composer's animation switch, which used to make a film for every
screen when set to "forced", is gone: page animations are always on, and a
screen is held still from its own menu.)

The feature was called "Video export" and the file names still are. That is
deliberate and explained on the page above: what a user reads says Motion Ultra, what a
developer greps says `video`.

An account the feature is not enabled for gets one terse sentence and nothing
else: it learns nothing about how the instance is configured, nor about what a
valid cut looks like.

**The first control is `Composition`, and its default is `Automatic`.** Six
cards: automatic, then the five compositions, each with its name, one sentence
saying what it makes, one saying what it *requires*, and its own bounds. The
third line is the one that decides the choice — "animated titling" does not say
that it uses no picture at all, and somebody who has just spent a minute
choosing images should learn that before the click rather than after it.

Automatic is the default rather than an option further down the page, because it
is the position that serves a brief best: the model reads your sentence and takes
the composition built for it. On automatic there is nothing to render yet — the
selection is what the model is given to work from — so the render button names
that as the reason it will not fire, and a proposal is what decides the
composition. The selector then moves to whatever came back.

**Choosing one by hand changes the form under it**, which is the point of
choosing: a composition that uses no image shows no image picker and an
`Add a card` button instead; a product spotlight shows a headline, three
argument boxes and a call to action; a banded screenshot shows a band title and
where the band sits, and no camera move at all, because a pan across a
screenshot slides half the interface out of frame. Switching composition keeps
your pictures and your words — nothing is dropped, and a scene count over the new
composition's ceiling is reported so you can remove rows yourself.

There is **one form**, and two ways to fill it in — behind a switch, one visible
at a time. Stacked, the two of them filled a 900-pixel window on their own, so
the scenes, the running total and the render button all started below the fold on
a panel nobody had touched yet. They are alternatives, not steps, and two open
forms said the opposite. Which one you last used survives inside the open panel
and is not remembered afterwards: it is a fact about the cut you are making now.

| Control | What it does | Cost |
|---|---|---|
| `Composition` | Which of the five kinds of film this is, or `Automatic` — the default, where the model picks. Chosen by hand, it decides the fields of everything below. | free |
| `Describe the video` → `Propose a cut` | Sends your sentence and the images you already picked to the model. On `Automatic` it **picks one composition out of the five** and fills it in; on one you chose, it holds to it, and a proposal naming another is refused rather than loaded. Either way it does not choose the pictures and cannot add any. | model |
| `Start from an image` → `Generate a model image` | Makes one picture from a subject you describe. Nothing continues until you `Keep`, `Regenerate` or `Abandon` it. | image |
| `Or start from a picture in the media library` | The same picker the scene list uses. A library image already exists and you just looked at it to pick it, so it goes straight to the variants with no first confirmation. | free |
| `Produce {n} variants` | Two to six takes on that picture, shown small above the button so you can see what they will derive from. Then you tick the ones worth cutting; anything left unticked stays pending, for good. | image, one call per variant |
| A scene row | The chosen composition's own fields, and none of the others: always a duration and a transition, then a camera move and a caption on a slideshow or a phone cut, a band on a screenshot, a headline and an entrance on a title card, a headline with up to three arguments and a call to action on a product. Move up, move down, remove. On `Automatic` a row is the picture and its place in the running order, because the composition that would read a setting is not decided yet. | free |
| `Output` | Aspect ratio (`16:9`, `9:16`, `1:1`) and container (`mp4`, `webm`). A phone-shaped cut has no ratio to choose: `9:16` is the composition, and the panel says so instead of offering two values that would refuse the document. | free |
| `Start the render` | Queues the job. One render at a time on the instance; you can close the panel and find it again on reopening. | server (minutes of CPU) |
| `Download the video` | The finished file. | free |

**A proposal is a pre-fill, not a mode.** What comes back is written into the
same controls, all of them still live, and replacing a cut you arranged by hand
asks first. A read-only preview would have to be taken whole or thrown away
whole, and the first thing anyone wants to do with a proposed running order is
move two scenes. The switch is about which assistant is on screen; neither of
them is a state the timeline is in, and switching away loses nothing — a brief
you typed, a picture you have not confirmed and a call still in flight all
survive it.

Four things the panel states rather than implies, because each is a fact about
your instance that changes what you get:

- **Where the colours and the typefaces come from.** They come from the
  project's art direction, they are shown under the composition cards — the
  swatches and the family names — and there is no control here to change them.
  Saying nothing would invite the opposite reading, that a colour setting waits
  further down; there is none, and there cannot be, because the schema a composed
  document is validated against has no theme key at all. Only what the direction
  actually *states* travels: a project whose accent was inferred rather than
  written shows no accent, and the composition uses its own default. With no
  direction, the panel says that instead.
- **Whether the variants will really derive from your picture.** With an `Edit`
  image profile configured they come out of an image-to-image model fed with your
  own image; without one they are born of the same text — same subject, another
  photograph. The sentence appears twice: before the click, from what the server
  promises, and afterwards, from what the answer actually did.
- **`{used} s of {max} s`.** Two minutes total, twenty scenes, and the button
  names the reason it will not fire rather than sitting there greyed out.
- **`Last scene: this transition never plays.`** The field is on every scene
  because the schema is uniform. Hiding the control would give one row a
  different shape from the others for no visible reason the moment anything is
  reordered.

When a render fails, the banner is a heading and a next step, never "the export
failed". Four situations arrive as the same kind of error and send you somewhere
completely different: the volume is full (shorten nothing — ask the
administrator), the worker is unreachable (an instance setting, not your cut),
the pictures left the library (replace those scenes), the render stopped
answering (reopen the panel; it may have finished anyway). A fifth is not a
failure at all — `Some images are awaiting your confirmation` means the server
refused a picture nobody has looked at, which is the whole reason that guard is
on the server and not in this panel.

**Where the finished file goes**, and the panel says it rather than leaving a
download link that disappears with it: `Media`, under the **`Motion Ultra`** tab —
attached to the project you cut it in, or to no project at all when you cut it
from the standalone Media page. That tab carries the name of the feature, not of
the object, because it is where the panel sends you and the two have to read the
same. The object itself is a **cut**, the word this panel already uses in
`Propose a cut` and `New cut`; a scroll sequence in the `Videos` tab is a
*sequence*, and calling both of them a video is what made an export impossible to
find in the first place.

---

## Demo mode

`Demo` plays the prototype full screen: click the linked areas to follow a flow,
`Back` and `Restart` walk the history. The bar also switches screens without the
links — `Previous screen`, the `Go to a screen` list, `Next screen`, or ← → — and
each step counts as a followed link, so `Back` still works.

On a [working prototype](flows.md), the screens also share their **data** — the
signed-in user, the cart, the forms sent — while you move between them:
`Data (N)` shows it, `Restart` resets it, and the `Scenario` list starts the demo
on a recorded screen with recorded data (`+` records the current state).

:::hotspots src=assets/ui/demo-device.webp alt="Demo mode: a screen shown in a line-drawn laptop"
- 4.5,3.5 **Exit demo**: Back to the canvas. `Esc` does the same.
- 11.2,3.5 **Back**: The previous screen of the path you followed.
- 17.3,3.5 **Restart**: Back to the first screen.
- 23.9,3.5 **Device**: The line-drawn frame: a computer, a tablet or a phone by the screen’s size; a hand for a printed document, a phone feed for a post.
- 38.3,3.5 **Screen switcher**: Previous, a list of every screen, next — or ← →. Each step counts as a followed link.
- 50,47.4 **The screen**: Live and clickable: the linked elements take you to their screens.
- 50,95.3 **Caption**: The size the screen was designed at, and the device it was given.
:::

<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 18h4"/></svg> `Device` puts the screen in a line drawing of where it will be seen,
chosen from its size — a computer, a tablet or a smartphone, in the interface's
own ink. A document gets its own frame: a printed page is held in a drawn hand,
and a social post is shown on a phone, in its feed or as a full-screen story (see
[Documents](documents.md#in-demo-mode)). A presentation has none, so the button
is off there. The choice is remembered by the browser.

---

## The modals

Everything that opens over the canvas. The first is a dropdown rather than a
dialog, and it is listed here because it is where the export decision is
actually made.

| Modal | Opened by | What is worth knowing | Cost |
|---|---|---|---|
| `Runnable project (.zip)` | `Export` | Three stacks: `shadcn-ready`, `Plain Tailwind`, `daisyUI`. The zip is built in the browser and the exported HTML carries the interface language, which is what makes an exported French page readable aloud. The files are yours under any licence: Mocky is AGPL, but its [output exception](license.md#output) frees what it writes into an export. | free |
| `Link` → `which screen?` | Clicking an element in link mode | Picks the destination. `Cancel` leaves nothing behind. | free |
| `Element` | Clicking an element in modify mode | See below — it holds three different costs in one card. | mixed |
| `Code` | `Show code` | Read-only. | free |
| `Download the document` | A document's `Download` pill, or `Download…` in its menu | Three buttons — PDF, `.pptx`, PNG — and a `Save “{file}”` link once the file is ready, because a browser may block a second automatic download. What could not be exported perfectly is listed under it. See [Documents](documents.md#downloading). | free |
| `Share this screen` | `Share (QR code)` | A lifetime of `1 hour`, `24 hours` or `7 days`, a QR code, and `Revoke`. | server |
| `Media in “{name}”` | `Change the media…` | **Two sections, never one list.** `Images in the screen’s code`: per image, `Replace`, or `Everywhere ({n})` when the same file appears several times, or one slot at a time — this **rewrites the source**, and `Revert` undoes it. `Media attached to the screen (not in the code)`: a cut or a sequence to hang on the canvas card, and `Detach` — this **leaves the code alone**. `Upload a file` is free; `Generate` calls the image provider. `Cut out` removes a picture's background and puts the transparent copy in its place. | free / image |
| `Visual — {name}` | `Visual…` | `Make it in another size`: a copy beside the visual in another of its sizes. `Suggested for this content` (the family drawn and the ones the generation offered), then `Other families`; a family that cannot draw this content is greyed with the reason (`Needs exactly 4 items`, `Every item needs a figure`…). `Boxes`: `Tinted`, `Filled`, `Outline`. | free |
| `Frames — {name}` | `Frames…` | `The screen’s frames`: per frame, `Shape` opens the 73 shapes by family and the 3 × 3 `Framing` grid, `Picture` the image picker, `Shadow` a checkbox. `Pictures to put in a frame`: each `<img>` with a written address, and `Put in a frame`. A frame repeated in a list changes for every item, and its picture, which the code computes, is left to the model. | free |
| `Translate “{name}”` | `Translate…` | `Language of the copy`: eleven languages that need no new script. `Translate` closes the dialog and runs; the notice says how many texts were translated and how many stayed in the original language. | model |
| `Screen sizes — {name}` | `Compare phone, tablet, desktop…` | Three live previews, animations off, with `Synchronised scrolling`. Each column says `Nothing overflows` or `{n} overflow(s)`. | free; model for the fix |

The `Element` card, opened by clicking something in `Modify` mode, is the one
place where three costs sit in one dialog:

- **`Text` → `Update`** — free *when the text you typed is a unique verbatim
  match* in the source, in which case it is a string substitution and lands
  instantly. When it is ambiguous, it silently falls through to a model edit.
- **`Recolor` swatches** — each one is a model edit of that element. They are
  one tap, which is exactly why they are worth flagging: a swatch that costs
  tokens looks identical to a swatch that does not, and the panel next door has
  swatches that do not.
- **`Or describe any change` → `Apply change`** — a targeted model edit.
  **Ctrl/⌘ + Enter** submits.

The note at the bottom of that card says the same thing in one line: text
changes apply instantly when they are unique, other changes go through the
model, everything is revertable from the screen menu.

---

## Controls you will confuse

### This, not that

| This | Not this | The difference |
|---|---|---|
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-1.5V4a1.5 1.5 0 0 1 3 0v7m0-1.5a1.5 1.5 0 0 1 3 0V13m-9 0a1.5 1.5 0 0 0-3 0v2a7 7 0 0 0 7 7h1a7 7 0 0 0 7-7v-4"/></svg> `Interact` (toolbar) | Double-clicking one screen | The toolbar button makes **every** preview clickable at once. The double-click makes exactly one, and that one wears an `Interactive — click outside to leave` badge. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l14 8-14 8V4Z"/></svg> `Add animations` (context menu) | `Play animations` (context menu) | The first **rewrites the code** to add motion — a model call, revertable. The second only decides whether motion that is already there runs. Both are in the menu's `Animations ›` submenu, under two labels. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 6L20 5"/></svg> `Use this design` (Style panel) | <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/></svg> `Make this screen my DESIGN.md` (context menu) | The first restores a **recorded** document, exactly, for free. The second asks a model to **read the screen and write a new one**. Same intent, opposite mechanism, and only one of them costs anything. |
| `Apply` in the System panel | A `Recolor` swatch in the Element card | The System panel rewrites a token in DESIGN.md: free, and it changes **future** generations only. The Element swatch is a model edit of **this** element, right now, and leaves DESIGN.md alone. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5M8 3h8l-1 6 3 3v2H6v-2l3-3-1-6Z"/></svg> `Pin as layout reference` | `Use this design` | The pin governs **layout** for the next screens. `Use this design` governs the **art direction**. A screen can be one, the other, both or neither. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> `System` | <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6"/></svg> `Edit DESIGN.md` | Same icon, two depths: the panel shows the tokens and recolours them; the page is the document itself. `Edit` inside the panel is the bridge. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/></svg> `Regenerate a variant` | <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg> `Polish (detect and correct)` | The first throws the screen away and asks again from the same prompt: a different design. The second keeps the design and fixes named defects in it. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5l8-3Z"/></svg> `Audit` findings | <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg> `Polish (detect and correct)` findings | Two catalogues, two scores, two correction prompts. One is about markup, the other about taste. Neither one's score appears in the other's field. |
| `Generate` | `Update ({count})` | The same button. If a screen is selected you are editing, not creating. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg> `Fit to page` | <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg> `Polish (detect and correct)` | Both rewrite a document and keep the design. The first answers one measured problem — content past the page — and only tightens; the second answers a list of design findings. |
| `Tick all` | "select every project" | It ticks the **visible** projects. Under a search, that is the search result. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8 19 13M17.8 6.2 19 5M3 21l9-9M12.2 6.2 11 5"/></svg> `Suggest links` | Anything AI-shaped | Deterministic. It reads what is already in the rendered screen; it does not ask a model to imagine a flow. |
| <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg> Theme button | The current theme | The icon is where you are going, not where you are. |

:::quiz
Two screens are selected, and you press the composer's main button. What happens?
- A new screen is created from your prompt
- [x] Both selected screens are edited with your prompt
- Nothing: the button is disabled while screens are selected
> With a selection, the button reads `Update (2)` and edits those screens. `clear`, beside the chips, empties the selection so the next prompt creates a screen.
:::

### The five correction passes

Mocky can rewrite a screen for five different reasons, and the five are not
interchangeable. Merging them is the tempting refactor, and it breaks all of them.

| | Repair | `Polish (detect and correct)` | `Fix` / `Fix all` | `Fit to page` | `Fix for all three sizes` |
|---|---|---|---|---|---|
| **Where** | Nowhere — no button | Screen context menu | The `Audit` panel | A document's context menu | The `Screen sizes` dialog |
| **Trigger** | The preview iframe reports a render or compile error | You ask for it | You ask for it | You ask for it | You ask for it |
| **What it is told** | Fix *only* the error, do not restyle | Fix these named findings, change nothing else | Fix the markup; the screen must look identical afterwards | Win back these measured pixels; same design, same pages |
| **Budget** | 2 attempts | 2 iterations | 2 iterations | 1 call per click, measured before and after | 1 call per click, measured at three widths before and after |
| **Cost** | model, automatic | model | model | model | model |

Read the middle row again: each instruction is fatal to the others.

- A slop finding **is** a styling problem. Hand it to a model told not to
  restyle and it returns the screen unchanged, having obeyed.
- An accessibility fix that restyles has **failed even when every finding is
  gone**, because a semantics correction came back as a redesign.
- And a repair that felt free to restyle would answer a compile error with a new
  design, which is not what anyone asked for while looking at a broken screen.

What they do share is the transport and the write-back conventions — an abort
controller, a snapshot of the code checked again before writing, and a previous
version so `Revert to the previous version` works — and the first three share the
loop with its four stop conditions. That loop is
`runPolishLoop`, and it is generic over its report type for exactly this reason:
the stopping rules are worth having once, and the checks that feed them are not
the same check. `Fit to page` measures progress in pixels rather than in rule
ids, so it keeps its own single step, and so does `Fix for all three sizes`, in
pixels at three widths. Its instruction is the opposite of the fit's: the fit
spends vertical space on a page whose size is fixed, this one adds breakpoints to
a page whose width is the variable, and must leave the desktop as it was.

### The size comparison

:::why
A screen is designed at one width, and the canvas shows it at that width. The
phone version is seen for the first time on a client's phone.
:::

`Compare phone, tablet, desktop…` renders the same code three times, at the
widths of the composer's presets (390, 820 and 1440 px), and each preview
measures itself:

- **cut content**: a run of text, a picture or a control that crosses the edge
  of the screen, or of a box that hides what overflows. Only content cut
  **partly** counts: an item lying wholly past an edge is placed there on
  purpose (a ticker, a closed drawer).
- **sideways scroll**: the boxes that make the whole page wider than the screen
  — often a decoration that bleeds out of a section that does not hide it.

Not counted: a container meant to scroll sideways (a carousel), a text that ends
in an ellipsis, a label for screen readers. Animations are off in the three
previews, so an element sliding in from the side is not measured mid-slide.
`Synchronised scrolling` keeps the three on the same SECTION rather than at the
same pixel, since a phone page is far taller.

`Fix for all three sizes` sends the measurement to the model — per width, each
element's tag, classes, text and overshoot in pixels — and asks for one
correction with Tailwind's responsive prefixes, the desktop unchanged. The
answer appears in the three previews under a `Proposal` badge and is measured
again; it is written to the screen only if it overflows less, at no width that
was clear before. Otherwise the screen stays as it was, and the dialog says why.
`Revert to the previous version` undoes a kept correction. A locked element, and
a Motion Ultra screen's pictures and kit, are protected as in every other pass.

---

## Everything that spends tokens

Nothing in Mocky calls a model on its own. Every entry below is a click, and
this is the complete list.

| Control | Where | Note |
|---|---|---|
| `Generate` | Composer | With `Muse` on — the default — the one click also runs the inspiration pass and may call the image provider: for the page's pictures, and, when pictures are generated, once more for Muse's inspiration plate. For an account that has [Motion Ultra](motion-ultra.md), it also runs a storyboard call and makes ×3 or ×6 pictures. [Creations](creations.md) add one call, plus one review per thing made. In `Auto`, and before a diagram, one short call chooses the options or ranks the diagrams. |
| `Update ({count})` | Composer | One call per selected screen. |
| `Improve` | Composer | One call that rewrites your prompt (in `Auto`, after the short one that chooses the options); nothing is generated until you press `Generate`. |
| `Three directions` | Composer | One call; nothing is generated until you choose. |
| Repair | Automatic, after a failed render | The only unprompted model call — and it only happens after a generation you asked for produced code that will not run. Capped at two attempts. |
| `Regenerate a variant` | Screen context menu | |
| `Polish (detect and correct)` | Screen context menu | The check itself calls a model for the rules a regex cannot settle, and once more to [look at the rendered page](quality.md#the-look), then up to two corrections. |
| `Add animations` — `Subtle` / `Moderate` / `Rich` | Screen context menu | |
| `Fit to page` | A document's context menu | One call, and two off-screen renders to measure before and after. |
| `Fix for all three sizes` | `Screen sizes` dialog | One call; the measurements before and after are made by the three previews, at no cost. Counts as a generation on the free plan. |
| `Translate…` | Screen context menu | One call for a normal screen (a long page is sent in batches); counts as a generation on the free plan. |
| `Make this screen my DESIGN.md` | Screen context menu | |
| `Derive a DESIGN.md` | Style panel, `Selected screen` block | |
| `Text` → `Update` | Element card | **Only** when the text is not a unique verbatim match. Otherwise free and instant. |
| `Recolor` swatches, custom hex → `Go` | Element card | Every swatch is a model edit. |
| `Apply change` | Element card | |
| `Deep analysis` | Audit panel | Changes what `Evaluate` costs. Off by default. |
| `Fix` / `Fix all` | Audit panel | |
| `Generate` (an image) | `Change the media…`, image library | Calls the image provider, not the text model. |
| `Cut out` | `Change the media…`, the library's viewer | The background-removal model, or the image model when there is none. |
| `Propose other diagrams` | `Visual…` | One call. |
| `Picture` · `Generated` | Composer, on a document | One picture from the image provider for the next document. |
| `Propose a cut` | Motion Ultra panel | The only model call in Motion Ultra. It picks a composition and cuts the images you picked; it never picks one of the pictures. |
| `Generate a model image`, `Produce {n} variants` | Motion Ultra panel | The image provider, once per picture. Six variants is six calls. |
| `Start the render` | Motion Ultra panel | No model and no provider — but minutes of CPU on the render worker, which is the most expensive click in the product on a small box. |

And the notable absences — things that look expensive and are not:
`Evaluate` in the audit panel with `Deep analysis` off, `Suggest links`, `Use this design`, `Export`,
`Download .tsx`, a document's `Download` (the PDF, the `.pptx` and the PNGs are all built in your browser), `Duplicate`, `Arrange`, the whole `System` panel, opening the
`Motion Ultra` panel, `Apply to the screens` after a token change, the `Vision` view, a campaign's `.ics` and `.csv`, `Send to Calendy`
(pictures rendered in your browser, no model), and every format, frame and playback toggle in the product.
