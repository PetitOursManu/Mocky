---
description: Ask for the technical figure of a real object and get it drawn in isometric relief from small solids — in the page's own tones, with its parts named and one control that moves the part it is about.
badge: New
---

# Technical figures

Some things are explained best by showing the object itself: a lever machine, a
bench vice, a push button, a dial gauge. A technical figure is that object drawn
in isometric relief, built of many small solids, in a framed card with a figure
number, a title and a legend. On a screen the visitor moves the part the figure
is about and reads what it does; on paper the same figure stands at rest.

## Asking for one

:::why
A drawing that is only reached by a word nobody was told about is a drawing
nobody gets. So the words are few, they are listed here, and a request that
used one and got no figure is told so.
:::

Say it in the description of a new screen, on a web page or on a document:

| You write | You get |
|---|---|
| "a technical figure of the espresso machine" | The object, on its base plate, with its parts named |
| "a blueprint of the lock" | The same — *blueprint* is understood on its own |
| "an exploded view of…", "a cutaway drawing of…", "an isometric drawing of…" | The same |

In French: *figure technique*, *blueprint*, *vue éclatée*, *dessin isométrique*,
*dessin en coupe*, *écorché*. A "service blueprint" is not one: that is a diagram
of a service.

An edit works too — "add a technical figure of the pump". If the words were there
and the page comes back without a figure, a notice says so, with what to ask.

## What is drawn, and by whom

:::why
An isometric object drawn freehand by a model goes wrong in the same three
places every time: each part gets a perspective of its own, the light changes
from one part to the next, and what should be hidden is drawn on top. Those
three are arithmetic, so Mocky does them; the model is left with what it is
good at, knowing what the object is made of.
:::

The model writes a list of **solids** from a closed vocabulary and says where
each one stands:

| Solid | For |
|---|---|
| Box | Casings, plates, feet, buttons. Its top may slope (a console, a wedge) |
| Cylinder | Standing — posts, knobs, cups, cones — or lying: shafts, rollers, gauges |
| Ball | Knobs, bulbs, joints |
| Rod | Cables, levers, legs, pipes — a thin round line through points |

On a face of a box it may draw a recessed plate, a grille, a field of dots, a
slot, or the four screws that hold a plate.

Mocky does the rest: the projection, the light, the order the solids are painted
in, the fit of the whole object in its box, and the card round it. No picture is
generated and none is loaded: the figure is vector, and it stays sharp at any
size.

## In the page's own tones

:::why
A figure that is always grey on black is a black rectangle on a flyer, and a
printer's cartridge. A figure should look like it was drawn for the page it is
on.
:::

A figure has no colours of its own. Its four tones — the top, the two sides, the
recesses — are mixed from the page's background and its text colour, so it is
dark on a dark page and **ink lines on paper** on a light one. One accent, the
project's, marks the part the figure is about.

## The card

| On the card | What it is |
|---|---|
| `fig. 1`, top left | The figure's number |
| A title, top right | What the object is |
| A hint, bottom left | What to do — on a screen only |
| A control, bottom centre | A slider, or a button to hold — on a screen only |
| A readout, bottom right | The real quantity the control stands for: millimetres, bars, amperes |
| Numbers on the object | One per named part, set flat above it |
| A legend, under the card | Each numbered part, with one sentence |

Every word is set straight. Nothing is written on a tilted face.

## On a screen

A figure has **one control**, for the part it is about:

| Control | What it does |
|---|---|
| Slide | A slider carries the part along its travel; the readout follows |
| Press | A button to hold: the part goes down while it is held, and the readout says which of two states it is in |
| Turn | A slider turns the index mark of a dial |

Pointing at a line of the legend lights its part and lets the rest step back.
The slider and the button work from the keyboard. With animations off, or on a
device asking for reduced motion, the part jumps to its place instead of
gliding.

## On paper

A technical figure is at home **in print and on the web**
([Print, web, or both](visuals.md)). On a document — a flyer, a poster, a report
— and in a capture or an export, it is drawn at rest: no control, no hint, the
readout at its resting value, and the numbered legend, which is then the whole
explanation. The [pre-export check](documents.md) says so before the file does.

## In a film

The same drawing exists as a Motion Ultra film: an **exploded view**, whose
numbered parts come apart along their own way and back. Choose **Exploded view**
in the Motion Ultra panel, or ask for "an exploded view of the grinder" in a
film's brief. Two looks, and they do not belong in the same place: a **plate**
(numbers and legend) wants the whole frame, a **mark** (the object alone) sits
beside a title or in a corner — the model is told so before it places the
drawing. The film draws the page's whole vocabulary and adds a finish of its
own — shadows, shaded walls, catch-lights, screws on bare plates — and with a
`key` the same machine can fill the frame while it comes apart, then step aside
for the words. Played under a page and scrubbed by the scroll, `breathe` shows the
object whole at both ends. How it is built: [Video export](video-export.md),
"A real object, taken apart".

## Limits

- The model does not see what it draws. An object may come out with a part too
  short or out of place: say so in an edit ("the handle is twice as long", "the
  cup stands on the tray").
- Two solids that run through each other cannot be ordered, and one is drawn
  over the other. Solids are meant to stand on each other or against each other.
- The vocabulary is closed: no free curve, no text on a face, no picture.
- One control per figure, and it moves a part in a straight line or turns a
  mark. A figure is not a simulation.
- No fire, water or light effects: the figure costs no 3D slot and is the same
  drawing in an export.

## Where the idea comes from

The idea — explain a thing by drawing the object itself, in isometric relief,
out of many small solids the reader can move — is that of
[anatomy](https://github.com/wheresryan22/anatomy), a skill by Ryan published
under the MIT licence. Mocky's figures are written for Mocky: none of that
project's code is used.
