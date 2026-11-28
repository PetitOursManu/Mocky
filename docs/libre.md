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

An administrator decides, in **Admin → Accounts → Libre mode**. The list starts
empty, and an administrator does not have the mode by their role alone: add
yourself to use it. Choosing **Every account** opens it to everyone.

For an account on the list, Libre is **on by default** in every project. The
**Libre** switch in the composer, under the generation aids, turns it off for one
project. It applies to new screens; a screen keeps the way it was made.

## What changes

- The model may write one `<style>` block per screen, with `@keyframes`, custom
  properties, gradients, masks, filters, blend modes and scroll-driven
  animations. Tailwind is still used for layout and spacing.
- It may draw illustration, patterns and decor in SVG, and animate a `<canvas>`.
  Icons still come from Mocky's icon set.
- It may import two libraries by name: **three** (`import * as THREE from
  "three"`, the core, without addons such as controls or loaders) and
  **Motion** (`import { motion, useScroll } from "motion/react"`). Any other
  import is removed. More libraries come in a later phase.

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

## Stills, captures and reduced motion

A hand-written animation does not know about Mocky's still states, so Mocky
holds them for it. With **Sans animation**, under the reader's "reduce motion"
setting, and in every thumbnail and export, the page is held at rest: every
animation and transition jumps to its end, a canvas loop stops after a few
frames, and videos are paused. The model is told to make the end of each
animation the finished, readable state.

## Thumbnails and exports

A Libre screen shows a **Libre** badge on the canvas. Thumbnails and exports are
drawn by the same capture as other screens, which does not yet draw everything a
Libre page can use: WebGL, CSS filters, backdrop filters and blend modes may come
out slightly different from the preview. The download dialog of a document says
so when the page uses one of them. A capture taken by a real browser is planned.

## Corrections

Polish, the accessibility fix, Fit and the size comparison's correction are told
that the page's own styles are part of its design. One of them whose answer
removed a `<style>` block or a keyframe is refused, and the screen does not
change. An edit you ask for may remove an animation — you may have asked for
exactly that — so it is kept, with a notice, and **Revert** brings the previous
version back. Polish reports, without correcting, the effects a Libre page wrote
on purpose: frosted panes, gradient headlines, glows, an easing with an
overshoot.
