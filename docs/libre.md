---
description: In Libre mode the model writes its own styles, animations, SVG and canvas drawing instead of picking from Mocky's catalogues. The preview stays isolated the same way.
badge: New
---

# Libre mode

Mocky's animations, 3D scenes, diagrams and picture shapes are catalogues: the
model names an entry and a hand-written component draws it. That keeps pages
safe and consistent, and it also makes them look alike. In **Libre** mode the
model may write what the catalogues cannot say: its own CSS, its own keyframes,
inline SVG and drawing on a `<canvas>`. The catalogues stay available as
shortcuts.

## Who has it

**Every account, always** — since 2026-11-29. Every feature a model drives must
let it create what it wants, if it wants: there is no list in Admin and no switch
in the composer any more. The catalogues stay, as shortcuts the model uses when
they fit. A screen made before keeps the way it was made.

## What changes

- The model may write one `<style>` block per screen, with `@keyframes`, custom
  properties, gradients, masks, filters, blend modes and scroll-driven
  animations. Tailwind is still used for layout and spacing.
- It may draw illustration, patterns and decor in SVG, and animate a `<canvas>`.
  Icons still come from Mocky's icon set.
- It may import seven libraries by name: **three** (the core, without addons
  such as controls or loaders), **Motion**, **d3**, **lottie-web** (with the
  animation written in the page: a file cannot be fetched), **rough.js**,
  **OGL** and **Lenis**. Any other import is removed. Each is loaded only by a
  screen that imports it.

### Characters

When a request asks for a person, a mascot or an animal to be drawn, the model is
given a method and a drawn model to start from: proportions, limbs built on joints
rather than traced, the order of painting, a face in five marks, and what to check
before finishing. Say *character*, *mascot*, or *draw a cat*, and what the figure
is doing: an action gives a pose, an adjective does not.

## What stays the same

The preview is isolated exactly as for any other screen: a sandboxed frame with
no access to your account, no network access from the page, and scripts only
from Mocky's own server. Libre changes what a screen may look like, not what it
may reach.

## 3D and WebGL

A browser keeps only about sixteen live WebGL contexts and silently kills the
oldest past that, so a scene the model writes is rationed like the `<Scene3D>`
presets are: one live scene per screen, and only on the screens the canvas
grants it to (the ones you are looking at). Every other scene draws itself once
and stands as a still picture of itself until its turn comes back. The model is
told to render in a loop so that a scene picks up again when it is restored.

## Free film scenes

Since 2026-11-29 free scenes are no longer Libre's: every account with film
export has them (see [Video export](video-export.md#free-scenes)).

With film export too, the Motion Ultra panel opens on its **Motion Ultra** tab
(an entirely drawn film; **Motion**, beside it, is made of the screen's
pictures): the model directs one scene of a film itself — canvas, SVG, animated
CSS, and Mocky's own drawings through its kit — you see
it play in a sandboxed preview, and the render worker films it frame by frame
in a sandbox with no network. Two to twenty seconds, one scene; details in
[Video export](video-export.md#free-scenes).

## Stills, captures and reduced motion

A hand-written animation does not know about Mocky's still states, so Mocky
holds them for it. With **Sans animation**, under the reader's "reduce motion"
setting, and in every thumbnail and export, the page is held at rest: every
animation and transition jumps to its end, a canvas loop stops after a few
frames, and videos are paused. The model is told to make the end of each
animation the finished, readable state.

## Keeping the libraries up to date

The libraries are files on Mocky's own server, pinned by their fingerprint:
nothing is fetched from elsewhere when a screen renders. Once a week a job on
GitHub moves d3, lottie-web, rough.js, OGL and Lenis to their latest version,
checks every licence, runs the tests and the build, and opens a pull request. It
never merges: a person does. three and Motion are also used by Mocky's own
components and are updated by hand. For the job to open its pull request, the
repository must allow it: *Settings → Actions → General → Allow GitHub Actions
to create and approve pull requests*.

## Thumbnails and exports

A Libre screen shows a **Libre** badge on the canvas. When the instance runs the
headless browser that Mocky's assistant connection uses (an HTTPS address and a
Chromium in the image), a Libre screen's **thumbnail** is taken by that browser:
WebGL, filters, blend modes and text clipped to a gradient come out as in the
preview. It takes a few seconds in the background (about six for the first one,
four for the next, nothing for a screen that has not changed). Without that
browser, the thumbnail is drawn like any other screen's and may differ a little.
On a server with no graphics card, that browser draws 3D with its software
renderer, SwiftShader; an administrator can turn this off with
`MOCKY_RUNNER_SWIFTSHADER=0` ([Deployment](deployment.md)), and 3D scenes then
leave the native thumbnail empty where they stood.

**Exports** of a document are still drawn by Mocky's usual capture, which does
not paint everything a Libre page can use; the download dialog says so when the
page uses one of those effects.

## Corrections

On a Libre screen, Polish also **measures the rendered page**: content cut by
the edge or making the page scroll sideways, runs of text drawn over each other,
and text below its contrast on the pixels actually behind it. Each is a finding
Polish corrects, and measures again after the correction. The contrast is not
measured — and the report says so — when the page uses an effect the measuring
render cannot paint.

Polish, the accessibility fix, Fit and the size comparison's correction are told
that the page's own styles are part of its design. One of them whose answer
removed a `<style>` block or a keyframe is refused, and the screen does not
change. An edit you ask for may remove an animation — you may have asked for
exactly that — so it is kept, with a notice, and **Revert** brings the previous
version back. Polish reports, without correcting, the effects a Libre page wrote
on purpose: frosted panes, gradient headlines, glows, an easing with an
overshoot.
