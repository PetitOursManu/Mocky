// r3: items with nothing that names them (no id, no name/title/label/src), and onSwipe MARKS the item.
// The deck must still advance (history slot guard), and undo must bring the marked card back.
export default function Screen() {
  const [fruits, setFruits] = useState([{ c: '#e5484d', kcal: 52 }, { c: '#f5a524', kcal: 47 }, { c: '#30a46c', kcal: 61 }, { c: '#3e63dd', kcal: 57 }])
  return (
    <main className="flex min-h-screen flex-col items-center gap-6 bg-zinc-100 p-10 font-sans text-zinc-900">
      <AnimatedSwipeDeck items={fruits} controls undo labels={{ left: 'Non', right: 'Oui', undo: 'Annuler' }}
        onSwipe={(f, dir) => setFruits((fs) => fs.map((x) => (x.kcal === f.kcal ? { ...x, seen: dir } : x)))}
        renderCard={(f) => <div className="flex h-full items-center justify-center text-5xl font-bold text-white" style={{ background: f.c }}>{f.kcal}</div>}
        className="h-80 w-64" />
      <p id="log">{fruits.map((f) => f.kcal + (f.seen ? ':' + f.seen[0] : '')).join(' ')}</p>
    </main>
  )
}
