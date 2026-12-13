// A technical figure as a model writes one: an espresso machine on a dark page,
// with the lever as its one control. No colour is given to the figure — it
// reads the page's own ground and ink — so this is also the "follows the page" case.

const SOLIDS = [
  // The plinth, and the machine's two masses: the column at the back, the nose over the tray.
  { k: 'box', at: [-2, -2, 0], size: [28, 42, 1], tone: 'dark', part: 'base', details: [{ face: 'top', kind: 'screws', rect: [0.04, 0.03, 0.96, 0.97] }] },
  { k: 'box', at: [0, 0, 1], size: [24, 20, 34], part: 'body', details: [{ face: 'left', kind: 'panel', rect: [0.06, 0.8, 0.94, 0.95] }, { face: 'right', kind: 'grille', rect: [0.15, 0.08, 0.85, 0.3], n: 5 }] },
  { k: 'box', at: [5, 20, 21], size: [14, 8, 5], part: 'body', slope: { to: '+y', drop: 1.5 } },
  // The cup warmer and the tank's lid, on top.
  { k: 'box', at: [1, 1, 35], size: [22, 18, 0.6], tone: 'light', details: [{ face: 'top', kind: 'grille', n: 7 }] },
  { k: 'box', at: [14, 3, 35.6], size: [7, 7, 1], tone: 'dark' },
  { k: 'cyl', at: [17.5, 6.5, 36.6], r: 1, h: 0.8, tone: 'light' },
  // The group head, and the portafilter locked under it with its handle.
  { k: 'cyl', at: [12, 24, 18.5], r: 3, h: 2.5, tone: 'light', part: 'group' },
  { k: 'cyl', at: [12, 24, 16.5], r: 3.4, h: 2, tone: 'dark', part: 'filter' },
  { k: 'cyl', at: [12, 27.4, 17.5], r: 0.8, h: 9, axis: 'y', tone: 'dark', part: 'filter' },
  { k: 'cyl', at: [11, 24, 15.5], r: 0.4, h: 1, tone: 'light', part: 'filter' },
  { k: 'cyl', at: [13, 24, 15.5], r: 0.4, h: 1, tone: 'light', part: 'filter' },
  // The drip tray and its grid, the cup on it.
  { k: 'box', at: [3, 20, 1], size: [18, 16, 3], tone: 'dark', part: 'tray' },
  { k: 'box', at: [4, 21, 4], size: [16, 14, 0.4], tone: 'light', part: 'tray', details: [{ face: 'top', kind: 'grille', n: 8, rect: [0.06, 0.06, 0.94, 0.94] }] },
  { k: 'cyl', at: [12, 27, 4.4], r: 2.4, r2: 3, h: 5, tone: 'light', part: 'cup' },
  { k: 'cyl', at: [12, 27, 9.4], r: 2.6, h: 0.2, tone: 'accent', part: 'cup' },
  { k: 'ball', at: [15.4, 27, 7], r: 0.9, tone: 'light', part: 'cup' },
  // The front panel: three buttons and the pressure gauge.
  { k: 'cyl', at: [3.5, 20, 31.5], r: 0.9, h: 0.6, axis: 'y', tone: 'accent' },
  { k: 'cyl', at: [6.5, 20, 31.5], r: 0.9, h: 0.6, axis: 'y', tone: 'light' },
  { k: 'cyl', at: [9.5, 20, 31.5], r: 0.9, h: 0.6, axis: 'y', tone: 'light' },
  { k: 'cyl', at: [19.5, 20, 31.5], r: 2, h: 0.8, axis: 'y', tone: 'light', part: 'gauge' },
  // The steam wand on the right, with its knob.
  { k: 'cyl', at: [24, 15, 27], r: 1.5, h: 2, axis: 'x', tone: 'dark' },
  { k: 'rod', from: [21, 20.4, 24], via: [[22, 25, 21]], to: [22, 26, 11], w: 0.5, tone: 'light' },
  // The lever: what the figure is about.
  { k: 'box', at: [24, 7, 29], size: [1.2, 3, 3], tone: 'dark' },
  { k: 'rod', from: [25.6, 8.5, 30.5], to: [29, 8.5, 37], w: 0.6, tone: 'light', part: 'lever' },
  { k: 'ball', at: [29, 8.5, 37], r: 1.1, tone: 'accent', part: 'lever' },
]

const PARTS = [
  { id: 'lever', label: 'Levier', detail: 'Il comprime l’eau chaude à travers la mouture.' },
  { id: 'group', label: 'Groupe', detail: 'Il répartit l’eau sur toute la surface du café.' },
  { id: 'filter', label: 'Porte-filtre', detail: 'Il se verrouille d’un quart de tour sous le groupe.' },
  { id: 'gauge', label: 'Manomètre', detail: 'Une extraction se fait autour de 9 bars.' },
  { id: 'cup', label: 'Tasse', detail: 'Vingt-cinq secondes pour trente millilitres.' },
]

export default function App() {
  return (
    <div className="min-h-screen bg-[#0b0b0c] text-zinc-200 p-10 font-sans">
      <div className="max-w-5xl mx-auto">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Comment ça marche</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">Une machine à levier</h1>
        <p className="mt-3 max-w-2xl text-zinc-400">C’est le bras qui fait la pression : pas de pompe, neuf bars au bout du levier.</p>
        <IsoFigure
          fig="1"
          title="Machine à levier"
          hint="Glissez pour abaisser le levier"
          accent="#f59e0b"
          solids={SOLIDS}
          parts={PARTS}
          control={{ kind: 'slide', part: 'lever', move: [0, 0, -6], label: 'Levier', readout: { from: 0, to: 9, unit: 'bar', decimals: 1, label: 'pression' } }}
          className="mt-8 w-full h-[640px]"
        />
      </div>
    </div>
  )
}
