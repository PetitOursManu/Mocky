---
description: Ask for the plan of a real neighbourhood and get it drawn in relief from OpenStreetMap — buildings, streets, water and trees — on a tile the visitor turns and takes from day to night.
badge: New
---

# Neighbourhood plans

A page that says where something is — a shop, a venue, a school, a holiday let —
can show the place itself: the real streets round the address, drawn in relief,
with the buildings at their height, the water, the parks and the trees. The
visitor turns the plan by quarter turns and switches it from day to night.

Nothing is invented. The plan is read off [OpenStreetMap](https://www.openstreetmap.org)
for the address you give, and the page carries a reference to it, never a copy a
model could redraw wrongly.

## Asking for one

:::why
An address typed in a description is sent to a geocoding service. Mocky does
that only when the description says, in so many words, that it wants the plan of
a neighbourhood — never because a street happens to be mentioned.
:::

Write the phrase, then the place, in the description of a new screen:

| You write | The place that is read |
|---|---|
| `plan de quartier : 12 rue des Lilas, 69003 Lyon` | 12 rue des Lilas, 69003 Lyon |
| `un plan du quartier autour de la Place du Tertre, Paris` | la Place du Tertre, Paris |
| `a neighbourhood map of Gion, Kyoto` | Gion, Kyoto |
| `a relief map around 48.8566, 2.3522` | that point |

"Plan de quartier", "carte du quartier", "quartier en relief", "plan en relief",
"neighbourhood map", "neighbourhood plan" and "relief map" are understood; the
place runs to the end of its sentence. An address, a place name or coordinates
all work.

If the place cannot be drawn — the plans are off on this instance, the address
was not found, the map is busy — the page is generated without it and a notice
says why.

## What comes from the map, and what is illustration

:::why
A plan in relief shows a height for every building, and the map does not always
give one. A page that draws a guess as a fact is the thing a plan must not be,
so what is measured and what is drawn for the look are listed apart.
:::

| From the map | Illustration |
|---|---|
| The outline of every building, and where it stands | The windows on the walls |
| Its height, when the map gives it (a height, or a count of storeys) | The usual height for its kind, when the map gives none — a notice counts them |
| Streets, paths, railways, with their names and widths | The pitch of a small house's roof, a church's tower |
| Water, parks, woods, sand | The trees planted inside a wood or a park |
| The trees the map lists one by one | Shadows, and the lit windows at night |

The plot is a square, 300 m across by default. What crosses its edge is cut
there, except a building: it is drawn whole when its centre is inside, and left
out when it is not.

## On the page

- **Turn it** with the round arrow: four sides, each a quarter turn.
- **Day and night** with the second button: at night the windows are lit.
- **Pins** mark what the page talks about. The first one stands at the address
  you gave; the others stand at a street or a building the map names.
- **Street names** are set flat on their street, never tilted.
- **The credit** "© OpenStreetMap contributors" is drawn on every plan and
  cannot be removed: it is the map's condition of use.

The plan takes the page's colours as a tint — the town is painted in a warm
stone, never in the palette itself. With animations on, the buildings rise from
the back when the plan scrolls into view.

A plan is at home **in print and on the web**
([Print, web, or both](visuals.md)). On a document — a flyer, a poster — and in
a capture it is drawn still, in the whole box and without its two buttons: the
side it shows and the time of day are the ones the page gave it.

## Switching it on

:::why
Reading a map means asking two services Mocky does not run, with the address
somebody typed. That is a decision for whoever runs the instance, not a default.
:::

**Admin → Images → Neighbourhood plans (OpenStreetMap)**. Off until you tick it.

| Setting | What it is |
|---|---|
| Allow neighbourhood plans | The switch. Off, nothing leaves the server and a request for a plan gets a notice |
| Geocoding (Nominatim) | Turns an address into a point. One question a second at most; an answer is kept a day |
| Map (Overpass) | Gives what stands round the point. Several addresses may be listed, separated by a space: the next is tried when one is busy. A neighbourhood already read is not asked for again within thirty days |

Both default to OpenStreetMap's public servers, which are run by volunteers and
ask for moderate use. For heavy use, give the addresses of servers of your own.
Neither address is exempt from the server's network guard, and no redirect is
followed.

## What it costs

Nothing: no key, no model call, no picture generated. It is available on the
free plan. A plan weighs 30 to 60 KB, loaded once per page.

## Limits

- A plan is read when a **new screen** is generated. Asking for one in an edit of
  an existing screen, or from an assistant, does not read the map yet.
- An **exported project** carries its plans: the neighbourhoods its screens
  draw are written into the component's file, with OpenStreetMap's notice.
- The plot is between 150 and 600 m across, and holds at most 700 buildings; in
  a very dense centre the smallest are left out.
- The map is as good as its contributors made it: a village with no mapped
  buildings gives streets and no houses.
- Courtyards are filled in, and tunnels are not drawn.
