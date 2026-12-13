---
description: Flyers, reports, résumés and social media posts — fixed pages you download as a PDF, a deck or images.
badge: New
---

# Documents and social posts

Most of what Mocky makes is a **screen**: a page of an app or a site, laid out
for a viewport and meant to be clicked. A **document** is the other kind of
thing it can make — a flyer, a report, a résumé, an Instagram carousel — and it
is not a screen at a different width. It is a stack of pages of a **fixed
size**, composed one by one like a sheet in a layout program, and it leaves
Mocky as a file: a PDF, a PowerPoint deck, images, or a layered PSD or SVG.

This page covers what changes when the thing you are making is a document, and
the three things you can only do with one: download it, fit it to its page, and
see it held in a hand or posted in a feed.

:::why
A document built as a web page fails in ways nobody sees until it is printed: a
"flyer" laid out at 1 440 px wide is a landing page with the word flyer in its
title, and a report that scrolls has no page breaks to put in a PDF. Fixing the
page size first is what makes three things agree — what the canvas shows, what
the file contains, and where a fillable field lands in it.
:::

---

## Making one

:::steps id=make-document
1. **Pick a type.** In the composer, open `Screen type` and choose one from
   `Documents to print or export` or `Social media`.
2. **Check the format.** The `Mobile` / `Desktop` / `Tablet` chips are replaced
   by page formats, with the type's own format selected. Pick another if you
   need it.
3. **Choose the picture.** A document offers `Picture`: `No picture` (shapes and
   colour only), `Generated` (one picture from the image model) or `Free photo`
   (one real photo from Pexels or Pixabay, when the instance has a key).
4. **Describe it and generate.** An empty field is filled with an example for
   the type; your own words are never replaced.
:::

:::hotspots src=assets/ui/types.webp alt="The Screen type menu: documents, social media and screens"
- 50,1.5 **What a type does**: It gives the model the structure of that kind of screen. Your words still come first, and the style stays your direction’s.
- 50,7.8 **Documents to print or export**: Flyer, poster, report, documentation, résumé, invoice or quote, certificate, menu, business card — fixed pages. See [Documents](documents.md).
- 50,42.9 **Social media**: Instagram, Facebook and LinkedIn posts, in the platforms’ own sizes.
- 50,57.4 **Screens**: Dashboard, planning, kanban, table, landing page, pricing, product, checkout, sign-in, onboarding, settings, messaging, booking, article, portfolio.
:::

The type stays armed after the generation, and a project opens on the type and
format of its latest screen: the next request in a project of flyers is a flyer
too, not a web page. The ✕ beside the chip (`Remove the screen type`) goes back to
screens, and that choice is remembered the same way.

A document skips what only makes sense for a screen: the planner, Motion Ultra,
the scroll video and every animation — a page is printed at rest. Muse and the
project's direction still apply, so a flyer looks like the rest of the project.

The same announcement in several formats at once — a poster, a flyer, a post, a
story — is a **campaign**: one brief, each format composed for itself, the facts
and the pictures shared. See [Campaign Studio](campaign.md).

---

## The types

Each type gives the model the structure of that kind of piece. Your words win on
any conflict, and the look stays your direction's.

| Type | Starts on | What it asks for |
|---|---|---|
| `Flyer` | A4 (A6 to A3, DL, square) | Flat or [folded](#flyers-sizes-and-folds). One striking page: a huge headline, the key facts (date, place, price) as their own block, highlights, a call to action printed as words beside a QR-code placeholder, colourful shapes bleeding off the edges. A tear-off coupon of fields only when the request is a sign-up. |
| `Poster` | A3 | One page read from three metres away: one dominant element, the essential facts in one block, no body text. |
| `Report` | A4 | A cover, a contents block, an executive summary of key figures, body pages with numbered sections, charts and a table, running headers and page numbers. Figures consistent from page to page. |
| `Visual` | 16:9 slide (square, portrait or landscape post, A4) | One page that IS a diagram of the text: steps, a cycle, a timeline, a comparison, key figures, a chart… drawn by Mocky's layout from the content the model writes. See [Visuals](visuals.md). |
| `Documentation` | A4 | A title page with a version, a table of contents, numbered sections, procedures as numbered steps, note / tip / warning callouts, a reference table. |
| `Résumé / CV` | A4 | One page in two columns: profile, experience with achievements, education, skills, languages. Sober and legible. |
| `Invoice / quote` | A4 | The issuer, the client, a line-item table with VAT, totals that add up exactly, payment terms. A quote gets an acceptance block made of fillable fields. |
| `Certificate` | A4 landscape | A decorative border, the recipient's name as the most prominent text, signatures and a seal. Name and date become fields when you ask for a blank template. |
| `Business card` | 85 × 55 mm landscape (portrait, US landscape or portrait) | Front and back: the name set largest, the role and the company on the front; the contact details one per line on the back — or the back as a brand side. Few lines, one graphic idea carried across both sides. |
| `Menu` | A4 (A5 to A3, DL) | Flat or [folded](#flyers-sizes-and-folds). Starters, mains, desserts and drinks, prices aligned, dietary markers with a legend, one framed special. |
| `Magazine` | A4 (A5, Letter) | A [publication](#magazines-and-books): front cover, two inside pages, back cover — then pages added one by one. Editorial hierarchy, columns, pull quotes, folios and running heads. |
| `Book` | A5 (A6, A4, Letter) | A [publication](#magazines-and-books): front cover, two inside pages, back cover — then pages added one by one. Book setting, running heads, even folios on the left. |
| `Instagram post` | 4:5 | One big idea per image; a carousel when there is more to say (the first image is the hook, the last the call to action). |
| `Facebook post` | 1.91:1 | The visual of an announcement or an event, little text — the post's own text carries the detail. |
| `LinkedIn post` | 1:1 | A professional insight or result; a carousel exported as a PDF is LinkedIn's document post. |
| `App Store screenshots` | iPhone 6.9" (iPad 13", Google Play) | The row of screenshots on an app's store page: five by default, each a caption of a few words over the app drawn in a phone frame. See [App Store screenshots](#app-store-screenshots). |

---

## Page formats

The format chips show only the formats of the type's family: paper and slides
for a document, social sizes for a post — and a type with sizes of its own shows
those: a flyer is offered A6, A5, A4, A3, DL, a 21 cm square and US Letter; a
poster A4 to A2. A post laid out for a phone is not the
same piece at A4, so the composer never offers the jump — and a format picked for
a report does not follow you to the Instagram post typed next.

| Family | Format | Page size |
|---|---|---|
| Paper | `A4` · `A4 landscape` | 794 × 1 123 px (210 × 297 mm), and turned |
| Paper | `A3` · `A3 landscape` | 1 123 × 1 587 px (297 × 420 mm), and turned |
| Paper | `A2` | 1 587 × 2 245 px (420 × 594 mm), a shop-window poster |
| Paper | `A5` · `A5 landscape` | 559 × 794 px (148 × 210 mm), and turned |
| Paper | `A6` | 397 × 559 px (105 × 148 mm), postcard size |
| Paper | `DL` | 374 × 794 px (99 × 210 mm), the third of an A4 that fits a rack |
| Paper | `Square 21` | 794 × 794 px (210 × 210 mm) |
| Paper | `Landscape` · `Portrait` (business card) | 321 × 208 px (85 × 55 mm), and turned |
| Paper | `US landscape` · `US portrait` (business card) | 336 × 192 px (3.5 × 2 in), and turned |
| Paper | `US Letter` · `US landscape` | 816 × 1 056 px (8.5 × 11 in), and turned |
| Paper | `Presentation 16:9` | 1 280 × 720 px — PowerPoint's and Google Slides' "Widescreen" |
| Social | `Square 1:1` | 1 080 × 1 080 px |
| Social | `Portrait 4:5` | 1 080 × 1 350 px, the tallest a feed shows whole |
| Social | `Story 9:16` | 1 080 × 1 920 px |
| Social | `Landscape 1.91:1` | 1 200 × 628 px, a shared link, Facebook, LinkedIn |
| Store | `iPhone` | 1 320 × 2 868 px, App Store, iPhone 6.9" — Apple scales it down for the other iPhones |
| Store | `iPad` | 2 064 × 2 752 px, App Store, iPad 13" |
| Store | `Google Play` | 1 080 × 1 920 px, a phone in 9:16 |

Paper sizes are in CSS pixels at 96 per inch, which map exactly to PDF points,
so a page exports at its real paper size. Social sizes are the platforms' own
pixels, so the exported image is the file they ask for, as it is.

The model is told the margins that must stay clear: 40 px on paper, past what an
office printer cannot reach; 16 px on a business card (4 mm, the print shop's
safe zone — 40 px would be a fifth of the card), with type down to 9 px; 64 px
on a post; and on a story, the top and bottom
bands where the app draws its own bars.

On the canvas, a small format is drawn larger than it prints: a page whose long
side is under 640 px — a business card, an A6 — is magnified to 640 px so its
smallest type can be read beside the other screens. Only the drawing changes:
the page is laid out and exported at its real size. Between two pages, the
canvas writes which side comes next: **Back** on a two-sided piece (a business
card, a flyer, a menu), **Inside** on a folded leaflet, otherwise the page
number. That label is never part of an export.

---

## Flyers: sizes and folds

A flyer (or a menu) is chosen by two things in the composer: its **size** — the
chips — and its **fold**, the `Fold` menu beside them. `Flat sheet` is a single
page, as before. The folds:

| Fold | Panels | Offered on |
|---|---|---|
| `Bi-fold` | 2 per face, folded in half like a card | A5, A4, A3, Letter |
| `Tri-fold (roll)` | 3 per face; the panel that tucks in is 3 mm narrower | A4, A3, Letter |
| `Z-fold` | 3 per face, an accordion | A4, A3, Letter |
| `Gate fold` | 2 flaps closing like doors on a double centre panel | A4, A3, Letter |
| `4-panel accordion` | 4 per face | A4, A3 |

The size is the **flat sheet**: an A4 folded in three is an A4 landscape sheet
of three DL panels, printed on both sides. So a folded leaflet is always two
pages — the outside face and the inside face — and each page is a row of
panels, drawn by the page kit at their exact widths, with the fold lines dashed
on the canvas (never in an export).

:::why
Which panel ends up as the front cover is geometry, not reading order. On a
roll fold the front cover is the RIGHT-hand panel of the outside face; on a
gate fold the cover is split across both ends, its right half printed on the
left. A model asked for "a tri-fold" lays the outside face out as a reading
order — cover first, on the left — and the sheet that comes back from the
printer folds with its back cover in front. So Mocky computes the order once
(`lib/folds.ts`) and tells the model which slot is which, with its width.
:::

Words that run across a fold are reported like words past the page edge, and
**Fit to page** wins them back the same way. The PDF has the two faces at the
sheet's size: the file a print shop asks for.

---

## Several pages in a row: Parcours

The composer's `Flows` switch (Parcours) is about screens that open one another
in a prototype — and, on a document, about the **pages that follow one
another**:

- a **flyer or a menu** gets a **recto and a verso**: the front stops someone,
  the back carries the detail, the practical information and the coupon;
- a **post** becomes a **carousel** — five images unless your request names
  another number: the hook, one idea per image, the call to action, with a page
  counter and the same wordmark on each;
- a **story** becomes a sequence of stories.

A folded leaflet already has its two faces, a poster has no back, a report
runs to several pages by its own brief: on those the switch changes nothing.
Off, nothing is added to the prompt (invariant V7).

---

## Magazines and books

`Magazine` and `Book` are not one screen but a **publication**: sheets that
share **one art direction of their own**. It starts small — **four pages**:

1. Mocky plans what they say (one model call): the **front cover**, **two
   inside pages** (an editorial and the opening of a feature for a magazine, a
   title page and the first page of a chapter for a book), the **back cover**.
2. The **front cover** runs Muse on the publication's request; its dossier
   becomes the publication's direction.
3. **The three others** are generated under that direction, with Muse off —
   the same type, palette, grid, folio and running head.

Then you grow it **one page at a time**: generate again with the same type
(`Magazine` or `Book`) in the same project, describing the page you want — it
is added as an inside page **before the back cover**, under the same direction,
told its page number and the whole table of contents.

:::why
One component of forty designed pages is a call that runs out of tokens at page
eleven and leaves the whole issue to be regenerated for one bad spread. A page
is a part a model writes well in one go, and redoes alone — and four of them
are enough to judge a look before spending on the rest. And the direction is
the publication's, not the project's: an issue of a magazine and a flyer for its
launch party can live in the same project without one restyling the other.
:::

The progress line says which sheet is being made. Each sheet is an ordinary
document on the canvas — edit it, fit it, download it — and its pages print in
order with the others.

---

## Fields

A blank someone fills in — a name, a date, a box to tick, a choice — is a
**field**, not a drawn line. On the canvas it looks like the rest of the design;
in the exported PDF it becomes a real form field, fillable in any PDF reader. Two
fields with the same name on a recto-verso are renamed so both keep their own
value.

The social types ask for none: nobody fills in an Instagram post.

---

## Downloading

A document's frame carries a `Download` pill, and the screen context menu a
`Download…` item. Both open `Download the document`, with six buttons:

:::hotspots src=assets/ui/download.webp alt="Download the document: PDF, PowerPoint / Google Slides / Canva, PNG images, PSD, SVG"
- 50,11.4 **The format**: The page format the document was laid out in. The file downloads directly — no print dialog.
- 52.9,34.3 **PDF**: To print or send. Text stays selectable; every field becomes a real form field.
- 50,42.8 **PowerPoint / Google Slides / Canva**: To keep editing: every text an editable box, every picture in a shape a frame. Import it into Canva, or open it in Google Slides from Drive.
- 52.9,63.6 **PNG images**: To post: one image per page, in a `.zip` when there are several. A social post comes out at its exact pixels.
- 29.6,77.1 **PSD**: For Photoshop or Photopea: the page as one layer, every picture in a shape as a layer of its own.
- 76.3,77.1 **SVG**: For Figma, Illustrator or Inkscape: every picture in a shape is a named mask holding it.
:::

| Button | What you get | For |
|---|---|---|
| `PDF` / `Fillable PDF` | The pages as drawn — at 500 dpi for paper, three times for a slide and four times its pixels for a post, so it stays sharp zoomed in as well as printed (on an iPhone or an iPad, as high as Safari allows, about 350 dpi on A4) — with the text still selectable and every field fillable. | Printing, sending. |
| `PowerPoint · Google Slides · Canva (.pptx)` → `Editable text` | One slide per page: the design as one picture under everything — the slide's background when the page has pictures in a shape, otherwise a picture you can select (Canva refused that background on a page without any) — and every run of text as an editable text box over it — a heading set on several lines is one box, each line keeping its own size and colour. Each picture in a shape is a shape of its own, filled with its picture: Canva imports it as a frame to drop another photo into, PowerPoint and Google Slides as a picture you can change. Import it into Canva, or upload it to Google Drive and choose "Open with Google Slides". | Keeping on editing. |
| `PowerPoint · Google Slides · Canva (.pptx)` → `Everything as separate elements` | The same slide, taken apart: every coloured box, outline and simple gradient is a shape you can recolour, move or delete; every photograph, icon and effect a shape cannot draw (a blur, an inner shadow, a radial gradient) is a small picture of that element alone; the text and the pictures in a shape are as in the file above. See [Taking the page apart](#taking-the-page-apart). | Reworking the design piece by piece. |
| `PNG images` | One image per page, in a `.zip` when there are several. A social post comes out at exactly its format's pixels. | Posting. |
| `Design tools` → `PSD` | One layer for the page, then one per picture in a shape, with its outline, tape and shadow as layers of their own. The text is part of the page. | Finishing in Photoshop. |
| `Design tools` → `SVG` | The page, and each picture in a shape as a named mask group holding it, with its outline and tape over it. The text is part of the page. | Finishing in Figma or Illustrator. |

The file is built in your browser, page by page, and downloads by itself. A
`Save “{file}”` link stays in the dialog, because a browser may block a second
automatic download from the same page.

When something could not be exported perfectly, the dialog says so under the
link rather than hiding it: content cut at the page edge, rotated text left in
the picture of a slide, a page drawn by the fallback renderer, a picture or font
that could not be embedded — and, named apart with its site, a picture the page
loads from another site. Those never travel: an export carries only Mocky's own
pictures, so add them to the library and put them in the document. A picture in
a shape that could not be read back is said too: it stays in the page's picture,
right but not a frame of its own.

### Sending to an application

`Send to an application…` — in this dialog, in a screen's Export submenu and in the
toolbar's Export menu — hands the file to another tool instead of downloading it. You
connect an application once, in that dialog:

| Application | What arrives | What it asks |
|---|---|---|
| **Calendy** | A post with its title, its date and one picture per page, as an **idea to validate**. Nothing is published. | Your Calendy's address and a token — the same link as [the campaign calendar](campaign.md#editorial-calendar). |
| **Online folder** (Nextcloud, ownCloud, kDrive, Synology…) | The file you choose. A file of the same name is never replaced: the new one is called `flyer (2).pdf`. | The folder's WebDAV address, a username and an app password. |
| **Automation** (n8n, Make, Zapier, any webhook) | The file, in the form field `file`, with `filename`, `type`, `title`, `project` and `sentAt`. | The webhook's address, and a token if it wants one. |

Passwords and tokens stay on the server and are never shown again. The address must
be reachable on the Internet: Mocky does not send to a private one.

### Checking before you export

:::why
The audit reads the code and the export's notices arrive with the file. Neither
says that a photo will print at 90 dpi, that a phone number sits 1 mm from the
cut, or that a badge will reach Canva as a picture: those are facts of the
rendered page, and the time to hear them is before the file exists.
:::

At the top of the dialog, `Pre-export check` → `Check` opens the document the
way the export does and measures it, without making a file and without a model
call. One line per question:

| Check | What it measures |
|---|---|
| `Photos` | Each photo's real resolution where it is drawn — a photo covering a box is judged by the axis it is stretched most on. On paper in dpi: under 150 it will be blurred, 150 to 220 sharp only from a distance. On a post or a slide, as a share of the pixels the file needs. A picture loaded from another site is named too: it is missing from every file. |
| `Margins` | On paper, text less than 3 mm from the edge, which the guillotine may take. On a story, text under the bands Instagram covers at the top and bottom (250 px each). Other formats have no such zone. |
| `Bleed` | Paper only: a background or a picture that runs to the edge. The PDF stops at the exact format, with no bleed, so a print shop will ask for 3 mm more — or a thin white line may show after cutting. Said as information: a design that runs to the edge is not a mistake. |
| `Cut text` | Text past the page's edge (with `Fit to page` right there), and text hidden by its own box: past an `overflow-hidden`, behind an ellipsis or a line limit. |
| `QR codes` | A box labelled "QR" with no picture in it — the placeholder a generation leaves — and a real code's printed size: under 2 cm, a phone struggles. Mocky does not decode the code itself, so scan it once. |
| `Movement and interaction` | What the document carries that only a screen plays, and what the file shows instead: a diagram's animation (shown finished), a playable diagram (without its buttons), a pop-up card (closed, lying flat), a neighbourhood plan (still), a technical figure (at rest, without its control). Information, never a fault: a file is a still. See [Print, web, or both](visuals.md). |
| `File for Canva` | How many elements the `Everything as separate elements` file will carry as pictures because no shape draws them (shadows, blurs, effects), and the tilted or scaled words that stay in the page's picture in both .pptx files. |

The report remembers the version it was made from: after a fit or an edit, it
asks to be run again rather than describing a page that has changed.

### Taking the page apart

:::why
The first `.pptx` keeps the design exactly as drawn, as one picture under the
words: right for changing a date, useless for recolouring a card or deleting a
sticker. The second one gives every piece of the design back as a piece, at the
cost of a little fidelity where a slide cannot say what CSS drew.
:::

`Everything as separate elements` (under the .pptx heading) walks the page
element by element, in the order the page paints them:

| On the page | In the slide |
|---|---|
| A plain background colour | The slide's own background colour. |
| A coloured box, a card, a badge, a button's shape, a circle | A shape: its fill, its rounded corners, its outline (solid, dashed or dotted) and its shadow. |
| A border on one side only (a rule under a heading) | A thin bar. |
| A simple linear gradient | A shape with a gradient fill. |
| A photograph, an icon, a blur, a mask, a radial gradient, a picture laid as a background, something rotated | A picture of that element alone, cut to what it draws. |
| A picture in a shape | A frame, as in the other `.pptx`. |
| Text | Editable text boxes, on top. |

What nothing above describes (a list's bullets, an outline) is kept as small
pictures at the bottom rather than lost. When a page cannot be taken apart, it
comes out as in the other `.pptx`, and the dialog says which page.

Things to know: a shape that runs past the page's edge is whole in the slide
(an editor shows it past the edge, where the page cut it); a group drawn
see-through is replaced by each of its pieces at that transparency; and a
picture in a shape is still a frame only when its photograph could be read.

### Pictures in a shape, in the files

:::why
A post made in Mocky is often finished elsewhere, with the real photographs. So
every picture in a shape leaves as a thing of its own, in its shape: another
photo takes its place without anyone redrawing the frame.
:::

When the document has pictures in a shape (see [Pictures in a shape](#pictures-in-a-shape)),
each one is named after its place and its shape ("Frame 2 — Polaroid") and
travels on its own:

| File | The picture in a shape is… | To replace it |
|---|---|---|
| PowerPoint / Google Slides / Canva (both files) | a shape filled with its picture, over the page | In Canva, drop a photo on it: it is a frame. In PowerPoint or Google Slides, change the picture. |
| PSD | a layer of the picture, in its shape | Place a photo above that layer, then Alt + click between the two: a clipping mask. |
| SVG | a named mask group holding the picture | Replace the picture inside the group. |

A frame still waiting for its picture comes out holding a grey placeholder,
ready to be replaced. A document of several pages gives one PSD or SVG per
page, in a `.zip`. Like the PDF and the PowerPoint, they are drawn at twice a
post's pixels, so they stay sharp when an editor shows them larger. In the PSD
and the SVG the text is part of the page's picture; to edit the words, take the
PowerPoint download.

---

## When content runs past the page

A page has one size, and the model writes it without seeing it rendered: it can
guess a height and guess it long. When text or a field ends up past a page's
edge, Mocky says so — a notice names the document and the page — because on
paper that content is simply cut.

:::hotspots src=assets/ui/docmenu.webp alt="A document’s context menu"
- 50,3.5 **Edit with a message**: Selects the document and puts the cursor in the composer.
- 50,8.5 **Polish**: Checks the design against named rules and corrects what it finds.
- 50,13.4 **Regenerate a variant**: The same prompt again, for a different design.
- 50,43 **Fit to page**: A document only: when content runs past a page, measures it and asks the model to win the space back. Kept only if it fits better.
- 50,49.3 **Export ›**: `Download…` — PDF with fillable fields, PowerPoint / Google Slides / Canva, PNG images, PSD or SVG — and the `.tsx`.
- 50,54.2 **Share**: A temporary public link and a QR code.
- 50,70.4 **Notes**: Private notes on this screen, never sent to a model.
- 50,96.5 **Delete screen**: One confirmation, and it is gone.
:::

**Right-click the document → `Fit to page`** asks the model to win the space
back. It is not an edit and not a polish:

1. The document is rendered off screen and measured the way the export reads
   it: how many pixels past which edge, and which words are outside.
2. The model gets those numbers and a strict instruction — tighten spacing,
   then pictures, then oversized type; keep every section, the copy, the palette
   and the number of pages.
3. The answer is rendered and measured again **before** anything is written.

| Result | What happens |
|---|---|
| Everything fits | The new version replaces the old one. `Revert to the previous version` undoes it. |
| Closer, still over | The new version is kept, and the notice gives what is left, in pixels. You can fit it again. |
| No better, worse, or a different number of pages | Nothing changes, and the notice says so. |

One model call per click, never retried on its own. Adding a page is a different
document, so it is left to you: ask for it in the composer.

:::quiz
You run `Fit to page`, and the model's answer only fits by adding a second page. What does Mocky do?
- It keeps the two-page version, since everything now fits
- [x] It keeps the original, and says the fit did not work
- It asks you which one to keep
> A different number of pages is a different document, so the answer is rejected however well it fits. Ask for a second page in the composer if that is what you want.
:::

---

## Social posts

A post is one image or a **carousel** of several: each `<Page>` is one image,
swiped one at a time, and each must work on its own. The `PNG images` download
gives them numbered, at the platform's size; for LinkedIn, the PDF download is a
ready-made document post.

A story is sized 9:16, and the model keeps text out of the bands the app covers
at the top (progress, name) and at the bottom (reply field).

## App Store screenshots

:::why
A store checks the pixels of every screenshot and refuses any other size, and
the row of screenshots is what decides an install. So the sizes are the stores'
own, kept apart from the posts', and each screenshot is asked to sell one thing.
:::

The `App Store screenshots` type makes an app's row of store screenshots: five
pages by default (ten at most), each one benefit — a caption of three to six
words set very large, over the app's own screen drawn in a phone frame, the same
frame on every page, one background running through the row. The first is the
hero; nothing invented (no price, no rating the request did not give, no store
badge).

It starts on the **iPhone 6.9"** size, the one App Store Connect asks for and
scales down for every smaller iPhone; the chips offer the **iPad 13"** and the
**Google Play** phone size instead. A set for another store is a new generation
with that chip: an iPad page is not an iPhone page made larger, its frame and its
proportions are its own. The `PNG images` download gives the pages numbered,
at exactly the store's size. These sizes are never offered for a post, nor post
sizes for a set of screenshots.

### Pictures in a shape

:::why
A post is mostly one picture, and a picture cut into a blob, an arch or a
polaroid is half the look of a post. The model draws none of these shapes
itself: a long SVG path written by a model gets cut off and breaks the render.
:::

A picture can sit in a **frame**, a shape that cuts it the way a clipping mask
does in an image editor. Ask for it in the brief ("the photo in a blob", "a
polaroid", "a collage of three photos in arches"). The social formats always
offer it to the model; on other pages, those words do.

There are 73 frames in four families:

| Family | Frames |
|---|---|
| Geometric | circle, rounded, squircle, triangle, diamond, pentagon, hexagon, octagon, star, burst, heart, arch, dome, pill, drop, shield, cross, parallelogram, flower, leaf, quarter circle, trapezoid, chevron, arrow, six-pointed star, sparkle, clover, crescent moon, cut corner, slant, egg, cloud, folder, pixel, notched corners, scooped corners, arcade, puzzle piece |
| Organic | eight blobs, splash, pebble, puddle |
| Waves and edges | wavy bottom, wavy top, wavy both, scalloped, zigzag, torn, curved bottom, curved top, zigzag bottom, brush stroke, flag, scalloped sticker |
| Photo frames | polaroid, stamp, film strip, ticket, speech bubble, taped photo, torn-edged print, oval mount, browser window, phone, 35 mm slide, gilt frame |

A frame keeps the picture's important part in view (a face at the top, for
instance), and can take an outline, a soft shadow that follows the shape and a
slight tilt. Without a picture, the shape is drawn in grey as a placeholder.

To change a frame afterwards, right-click the screen, then `Frames…`: a
frame's shape, picture, framing and shadow, and `Put in a frame` for the
screen's plain pictures. It edits the screen's code directly, with no call to
the model, and `Revert` undoes it.

---

## Decorative shapes

Every document is offered `<Ornament>`, about 300 shapes in five kinds:

- **Solid shapes** (145): blobs, bursts and the other shapes of the frames, and
  the abstract vocabulary of a Bauhaus, Swiss or Memphis poster — an arch band,
  a rainbow, a quarter ring, a target, two half circles, a lens, an eye, a pie,
  a seal, a cog, flowers, stars, a sun, a bold asterisk and cross, an hourglass,
  a bow tie, stairs, ribbons — and modular pieces: double arches, a portal,
  drips, a bolt, a triskelion, a fan, a crown, a row of arches, rings that are
  square, octagonal, triangular or pill-shaped, a 3 × 3 grid, a cube, a maze.
- **Fluid shapes** (25), in two colours: an organic blob with a ribbon, a ring
  or bubbles in the page's second colour (`accent`) — a liquid ribbon, a
  planet, a draped blob, a rosette, a flying banner.
- **Strokes** (88): drawn as if by hand — a squiggle or a double underline under
  a word, a circle scribbled round a price, arrows, a spiral, a ladder, an
  infinity sign, a dotted route, a signal — and decorative frames to lay over a
  picture or a block: corner marks, rounded or petal corners, a crosshair, a
  ticket stub, a double window, a wavy or a draped frame — and compositions
  of many shapes drawn as contours only: a cluster of blobs, stacked pebbles, a
  ring of pebbles, bubbles, a Memphis or a Bauhaus set, scattered geometry.
- **Textures** (46): dots, grids, stripes, diagonals, checkerboards, halftone,
  waves, confetti, fish scales, bricks, honeycomb, isometric cubes, herringbone,
  a sunburst, tartan, pinwheels, harlequin, art-deco fans, a barcode, a
  circuit, a Greek key, concentric rings, graph paper, pixel waves.
- **Moving signs** (17): loaders and beats — dots on an orbit, bars, a cut
  ring, pulses, a turning fan. They hold still in a document, with reduced
  motion, with `Sans animation` and in every export.

Every solid or fluid shape can also be drawn as its contour only (`outline`):
a stroke that keeps its thickness at any size, for a line-drawn, airy page.

Ask for "formes décoratives", "gribouillis", "confettis", "un fond à motif" on
an ordinary screen and it is offered there too.

The model picks a name and a colour from the page's palette; the shape is drawn
by Mocky, the same way in the preview, the PDF and the image exports. A stroke
keeps its thickness whatever its size, and a texture is cut to its box rather
than stretched, so its dots stay round. Shapes are decoration only: hidden from
screen readers, never carrying text.

---

## In demo mode

With `Device` on, the demo shows a document the way it will be seen:

- **A printed document** is held in a hand, drawn in the same line as the
  device frames, one page at a time with a pager under it.
- **A social post** is shown on a phone, in its feed: an author row, the picture
  at the full width of the screen, the actions and the caption — under the
  picture on Instagram, above it on Facebook and LinkedIn — and the next post
  starting. A carousel shows its counter and its dots; the arrows under the
  phone turn the pages.
- **A story** fills the phone's screen, with its progress segments and the reply
  field.
- **A presentation** has no frame: it is projected, not held.

A flyer, held:

:::hotspots src=assets/ui/demo-hand.webp alt="Demo mode: a flyer held in a hand"
- 23.9,3.5 **Device**: On for a printed document: it is held in a hand, drawn in the same line as the devices.
- 44,46.5 **The page**: The real document, one page at a time; a pager appears under it when there are several.
- 58.8,63.6 **The hand**: Only the thumb lies on the sheet, along its edge; the rest of the page stays clickable.
- 50,95.3 **Caption**: The page format.
:::

A carousel, in its feed:

:::hotspots src=assets/ui/demo-phone.webp alt="Demo mode: an Instagram carousel on a phone, in its feed"
- 40.7,23.1 **Author row**: The feed drawn around the post: generic, in the phone’s ink — no logo, no copied interface.
- 50,43.2 **The post**: At the full width of the screen, where the platform puts it.
- 59,27.7 **Carousel counter**: The page shown and the carousel’s length.
- 40.4,62.9 **Actions and caption**: Under the picture on Instagram; above it on Facebook and LinkedIn.
- 50,94.7 **Pages**: Turns the carousel’s pages. A story fills the screen instead.
:::

The drawn app is deliberately generic — no logo, no copied interface. It says
where the picture will live and leaves the eye on the picture.
