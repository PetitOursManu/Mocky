/**
 * Worked figures, in the film's own grammar — what a model is asked to write,
 * written by hand first, so the drawing and the prompt are checked against an
 * object somebody actually built (the user's rule: Mocky can only explain what
 * it can do itself).
 *
 * `ESPRESSO` is the page kit's lever machine (`scripts/kit-lab/demos/figure/
 * espresso.jsx`) at twice its scale, in whole units: what a page draws with
 * halves, a film draws on a finer grid. Read by `iso.test.js` and the demo
 * films; nothing in a render imports it.
 */

export const ESPRESSO = {
  kind: 'isoFigure',
  solids: [
    // The plinth, and the machine's two masses: the column at the back, the nose over the tray.
    { k: 'box', x: -4, y: -4, z: 0, w: 56, d: 84, h: 2, tone: 'dark', details: [{ face: 'top', kind: 'screws', rect: [4, 3, 96, 97] }] },
    {
      k: 'box', x: 0, y: 0, z: 2, w: 48, d: 40, h: 68,
      details: [{ face: 'left', kind: 'panel', rect: [6, 80, 94, 95] }, { face: 'right', kind: 'grille', rect: [15, 8, 85, 30], n: 5 }],
    },
    { k: 'box', x: 10, y: 40, z: 42, w: 28, d: 16, h: 10, slope: { to: '+y', drop: 3 } },
    // The cup warmer and the tank's lid, on top.
    { k: 'box', x: 2, y: 2, z: 70, w: 44, d: 36, h: 1, tone: 'light', part: 'warmer', details: [{ face: 'top', kind: 'grille', n: 7 }] },
    { k: 'box', x: 28, y: 6, z: 71, w: 14, d: 14, h: 2, tone: 'dark', part: 'warmer' },
    { k: 'cyl', x: 35, y: 13, z: 73, w: 4, h: 2, tone: 'light', part: 'warmer' },
    // The group head, and the portafilter locked under it with its handle.
    { k: 'cyl', x: 24, y: 48, z: 37, w: 12, h: 5, tone: 'light' },
    { k: 'cyl', x: 24, y: 48, z: 33, w: 14, h: 4, tone: 'dark', part: 'filter' },
    { k: 'cyl', x: 24, y: 55, z: 35, w: 3, h: 18, axis: 'y', tone: 'dark', part: 'filter' },
    { k: 'cyl', x: 22, y: 48, z: 31, w: 2, h: 2, tone: 'light', part: 'filter' },
    { k: 'cyl', x: 26, y: 48, z: 31, w: 2, h: 2, tone: 'light', part: 'filter' },
    // The drip tray and its grid, the cup on it.
    { k: 'box', x: 6, y: 40, z: 2, w: 36, d: 32, h: 6, tone: 'dark', part: 'tray' },
    { k: 'box', x: 8, y: 42, z: 8, w: 32, d: 28, h: 1, tone: 'light', part: 'tray', details: [{ face: 'top', kind: 'grille', n: 8, rect: [6, 6, 94, 94] }] },
    { k: 'cyl', x: 24, y: 54, z: 9, w: 10, cap: 12, h: 10, tone: 'light', part: 'cup' },
    { k: 'cyl', x: 24, y: 54, z: 19, w: 10, h: 1, tone: 'accent', part: 'cup' },
    { k: 'ball', x: 31, y: 54, z: 14, w: 4, tone: 'light', part: 'cup' },
    // The front panel: three buttons and the pressure gauge.
    { k: 'cyl', x: 7, y: 40, z: 63, w: 4, h: 1, axis: 'y', tone: 'accent' },
    { k: 'cyl', x: 13, y: 40, z: 63, w: 4, h: 1, axis: 'y', tone: 'light' },
    { k: 'cyl', x: 19, y: 40, z: 63, w: 4, h: 1, axis: 'y', tone: 'light' },
    { k: 'cyl', x: 39, y: 40, z: 63, w: 8, h: 2, axis: 'y', tone: 'light' },
    // The steam wand on the right, with its knob.
    { k: 'cyl', x: 48, y: 30, z: 54, w: 6, h: 4, axis: 'x', tone: 'dark' },
    { k: 'rod', x: 42, y: 41, z: 48, via: [{ x: 44, y: 50, z: 42 }], to: { x: 44, y: 52, z: 22 }, w: 1, tone: 'light' },
    // The lever: what the figure is about.
    { k: 'box', x: 48, y: 14, z: 58, w: 2, d: 6, h: 6, tone: 'dark' },
    { k: 'rod', x: 51, y: 17, z: 61, to: { x: 58, y: 17, z: 74 }, w: 1, tone: 'light', part: 'lever' },
    { k: 'ball', x: 58, y: 17, z: 74, w: 4, tone: 'accent', part: 'lever' },
  ],
  parts: [
    { id: 'lever', label: 'Levier', away: '+z' },
    { id: 'warmer', label: 'Chauffe-tasses', away: '+z' },
    { id: 'filter', label: 'Porte-filtre', away: '+y' },
    { id: 'cup', label: 'Tasse', away: '+y' },
    { id: 'tray', label: 'Égouttoir', away: '+y' },
  ],
  look: 'plate',
  motion: 'explode',
  size: 'large',
}
