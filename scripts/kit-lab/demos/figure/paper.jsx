// The same kind of figure on PAPER: an A4 page with a light ground. Inside a
// <Doc> it is drawn at rest — no control, no hint — with ink lines on the
// page's own paper, and its legend is the explanation.

const SOLIDS = [
  // A bench vice: the base bolted down, the fixed jaw, the screw, the sliding jaw, the handle.
  { k: 'box', at: [0, 0, 0], size: [22, 12, 1.2], tone: 'dark', part: 'base', details: [{ face: 'top', kind: 'screws', rect: [0.06, 0.1, 0.94, 0.9] }] },
  { k: 'box', at: [2, 2, 1.2], size: [18, 8, 2.4], part: 'base' },
  { k: 'box', at: [2, 3, 3.6], size: [4, 6, 6], part: 'fixed', slope: { to: '-x', drop: 1.5 } },
  { k: 'box', at: [6, 3.4, 7.2], size: [0.6, 5.2, 2.4], tone: 'dark', part: 'fixed', details: [{ face: 'right', kind: 'grille', n: 5, rect: [0.05, 0.1, 0.95, 0.9] }] },
  { k: 'box', at: [6, 4.5, 3.6], size: [12, 3, 1.4], tone: 'light', part: 'slide' },
  { k: 'box', at: [11, 3, 5], size: [4, 6, 4.6], part: 'jaw', slope: { to: '+x', drop: 1.5 } },
  { k: 'box', at: [10.4, 3.4, 7.2], size: [0.6, 5.2, 2.4], tone: 'dark', part: 'jaw' },
  { k: 'cyl', at: [15, 6, 6.6], r: 0.9, h: 7, axis: 'x', tone: 'light', part: 'screw' },
  { k: 'cyl', at: [22, 6, 6.6], r: 1.5, h: 1.2, axis: 'x', tone: 'dark', part: 'screw' },
  { k: 'rod', from: [22.6, 6, 3], to: [22.6, 6, 10.4], w: 0.5, tone: 'light', part: 'handle' },
  { k: 'ball', at: [22.6, 6, 10.4], r: 0.7, tone: 'accent', part: 'handle' },
  { k: 'ball', at: [22.6, 6, 3], r: 0.7, tone: 'accent', part: 'handle' },
  { k: 'box', at: [7.2, 4.2, 6], size: [2.6, 3.6, 3], tone: 'accent', part: 'piece' },
  { k: 'cyl', at: [3, 10.5, 1.2], r: 0.7, h: 0.6, tone: 'light' },
  { k: 'cyl', at: [19, 10.5, 1.2], r: 0.7, h: 0.6, tone: 'light' },
]

const PARTS = [
  { id: 'fixed', label: 'Mors fixe', detail: 'Il fait corps avec la semelle.' },
  { id: 'jaw', label: 'Mors mobile', detail: 'Il coulisse sur la glissière.' },
  { id: 'screw', label: 'Vis', detail: 'Un tour de vis avance le mors de 4 mm.' },
  { id: 'handle', label: 'Poignée', detail: 'Le bras de levier qui serre.' },
  { id: 'piece', label: 'Pièce', detail: 'Tenue entre les deux mordaches.' },
]

export default function App() {
  return (
    <Doc format="a4">
      <Page className="bg-[#f6efe2] text-[#2b2118] p-14 flex flex-col">
        <p className="text-[11px] uppercase tracking-[0.2em] opacity-60">Atelier — fiche 3</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">L’étau d’établi</h1>
        <p className="mt-3 text-[15px] leading-relaxed max-w-[60ch]">Deux mors, une vis : l’outil qui tient la pièce pendant que les deux mains travaillent.</p>
        <IsoFigure
          fig="3"
          title="Étau d’établi"
          hint="Glissez pour serrer"
          accent="#b4532a"
          solids={SOLIDS}
          parts={PARTS}
          control={{ kind: 'slide', part: 'jaw', move: [-1.2, 0, 0], label: 'Mors', rest: 1, readout: { from: 80, to: 40, unit: 'mm', decimals: 0, label: 'ouverture' } }}
          className="mt-8 flex-1 min-h-0 w-full"
        />
      </Page>
    </Doc>
  )
}
