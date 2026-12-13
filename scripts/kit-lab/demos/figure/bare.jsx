// A figure given NO size at all, between two paragraphs: it must take a height
// of its own from its width, and not collapse to its header and footer.

export default function App() {
  return (
    <div className="min-h-screen bg-white text-zinc-900 p-8 font-sans">
      <p className="max-w-xl">Avant la figure.</p>
      <IsoFigure
        fig="2"
        title="Interrupteur"
        hint="Maintenez pour fermer le circuit"
        accent="#2563eb"
        solids={[
          { k: 'box', at: [0, 0, 0], size: [14, 9, 1], tone: 'dark', details: [{ face: 'top', kind: 'screws', rect: [0.06, 0.08, 0.94, 0.92] }] },
          { k: 'box', at: [2, 2, 1], size: [10, 5, 2.5], part: 'case', details: [{ face: 'right', kind: 'slot' }] },
          { k: 'cyl', at: [7, 4.5, 3.5], r: 1.6, h: 0.6, tone: 'light', part: 'case' },
          { k: 'cyl', at: [7, 4.5, 4.6], r: 1.3, h: 1.2, tone: 'accent', part: 'cap' },
          { k: 'cyl', at: [3, 1, 1], r: 0.5, h: 2, tone: 'light', part: 'post' },
          { k: 'cyl', at: [11, 1, 1], r: 0.5, h: 2, tone: 'light', part: 'post' },
          { k: 'rod', from: [3, 1, 3], via: [[1, -2, 2]], to: [-2, -3, 1], w: 0.3 },
          { k: 'rod', from: [11, 1, 3], via: [[13, -2, 2]], to: [16, -3, 1], w: 0.3 },
        ]}
        parts={[{ id: 'cap', label: 'Poussoir', detail: 'Il descend d’un demi-millimètre.' }, { id: 'post', label: 'Bornes', detail: 'Le courant passe de l’une à l’autre.' }]}
        control={{ kind: 'press', part: 'cap', move: [0, 0, -0.5], label: 'Appuyer', states: ['ouvert · 0 A', 'fermé · 0,3 A'] }}
      />
      <p className="mt-6 max-w-xl">Après la figure.</p>
    </div>
  )
}
