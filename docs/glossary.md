# Glossary

## Muse {#muse}

The design-intelligence switch, on by default. It turns a prompt into a distinctive art direction, with real copy, a coherent palette and real pictures for the page, grounded in award-winning references looked up live through local MCP servers. Switched off, a generation is exactly what it was before Muse existed.

## Design direction {#direction}

The one style a project keeps, so its screens look like one product rather than five sketches. The first screen sets it; **New direction** rewrites it for the screens that follow.

## DESIGN.md {#design-md}

A portable design system in plain Markdown: colour tokens, typography, spacing, component patterns. Mocky puts it at the head of every generation, and a project falls back on it until it has a direction of its own.

## Composer {#composer}

The column on the left of the canvas — a floating bar at the bottom on a small screen — where a screen is described. It is the only control in the product that changes verb depending on what is selected.

## Motion Ultra {#motion-ultra}

On every new screen, for the accounts given it: it storyboards the screen, generates a series of ×3 or ×6 pictures in one style for it, and writes it as a page carried by motion. The same name covers the `.mp4` films composed for a screen.

## Quality pass {#quality-pass}

On request, Mocky checks a screen against 59 deterministic rules and a judged pass, scrolls it to look for visible defects, scores it out of 20, and can fix what it found. It never runs by itself.

## Capability {#capability}

Code Mocky injects into the preview so that a generated component can use what it did not write itself: icons, charts, animations, 3D scenes.

## Invariant {#invariant}

A rule the code refuses to break, each one written after a specific bug. Fourteen series, from I (core) and M (Muse) to L (Libre mode): see [Invariants](architecture/invariants.md).

## Screen type {#screen-type}

What kind of screen the next generation is — a dashboard, a planning, a pricing page — or what kind of document. Chosen in the composer, it gives the model the structure that kind of screen expects; your words still win. It stays armed for the project's next screens.

## Document {#document}

A screen made of pages of a fixed size — a flyer, a report, a résumé, a social media post — rather than a page laid out for a viewport. It downloads as a PDF with fillable fields, a `.pptx` with editable text, or PNG images. See [Documents and social posts](documents.md).

## Visual {#visual}

A text drawn as one diagram — steps, a cycle, a timeline, a comparison, key figures, a chart… The model writes the content and names a family; Mocky's own layout draws it, so the family can be switched with no model call. See [Visuals](visuals.md).

## Campaign {#campaign}

One brief made into several documents at once — a poster, a flyer, a post, a story — each composed for its own format, sharing the key facts, the art direction and the pictures. A project is a campaign; change a fact and you choose which pieces to update. See [Campaign Studio](campaign.md).

## Page format {#page-format}

The size of a document's pages: A4, A3 or US Letter in portrait or landscape, a 16:9 slide, or a social media size (1:1, 4:5, 9:16, 1.91:1). It replaces the Mobile / Desktop / Tablet presets for a document.

## Cable {#cable}

A link between two screens as the canvas draws it: a line from the element it was placed on to the screen it opens, like a mind map. Faint behind the frames outside link mode; a control you can remove or reconnect inside it.

## Version {#version}

A state of a project, or of one screen, saved on purpose or automatically before it is replaced. Versions are kept on the server, compared side by side, restored, or kept beside the current screen. See [Versions and branches](versions.md).

## Branch {#branch}

Another line of versions of the same project, to try a different art direction without risking the one you had. The main branch always exists. See [Versions and branches](versions.md).

## Approval round {#review}

One sending of a project for approval: a frozen version, an account-free link, the comments pinned on it and the client's decision. The project's status — Draft, In review, Changes requested, Approved — is read from its rounds. See [Sending a project for approval](review.md).

## Flow {#flow}

A path through a working prototype: a form that signs in and leads to an account page, a cart shared between screens. A demo **scenario** starts the demo in a given state, such as a signed-in customer with two items in the cart. See [Working prototypes](flows.md).

## MCP {#mcp}

The Model Context Protocol, which lets a model call tools. Mocky meets it twice, in opposite directions: Muse **uses** local MCP servers to read reference sites, and Mocky **is** one when an administrator lets assistants connect — Claude or ChatGPT then designs in Mocky for an account. See [Connecting an assistant](mcp.md).
