// Final pass: a dating app screen as a model writes it — scrolled page, the deck
// inside a transformed, overflow-hidden phone card, ids on the items, undo.
export default function Screen() {
  const [people, setPeople] = useState([
    { id: 1, name: 'Léa', age: 27, city: 'Lyon', c: 'from-rose-400 to-orange-300' },
    { id: 2, name: 'Hugo', age: 31, city: 'Nantes', c: 'from-sky-400 to-indigo-400' },
    { id: 3, name: 'Inès', age: 25, city: 'Lille', c: 'from-emerald-400 to-teal-300' },
    { id: 4, name: 'Malo', age: 29, city: 'Brest', c: 'from-amber-400 to-yellow-300' },
  ])
  const [log, setLog] = useState([])
  return (
    <div className="min-h-[1600px] bg-zinc-950 font-sans text-white">
      <header className="p-6 text-2xl font-bold">Rencontres</header>
      <section className="mx-auto mt-40 max-w-sm translate-y-2 overflow-hidden rounded-[2rem] border border-white/10 bg-zinc-900 p-6">
        <AnimatedSwipeDeck items={people} controls undo look="fan" label="Profils"
          labels={{ left: 'Passer', right: 'J’aime', undo: 'Annuler' }}
          onSwipe={(p, dir) => setLog((l) => l.concat(p.name + ':' + dir))}
          renderCard={(p) => (
            <div className={'flex h-full flex-col justify-end bg-gradient-to-br p-5 ' + p.c}>
              <p className="text-3xl font-bold">{p.name}, {p.age}</p>
              <p className="text-sm opacity-80">{p.city}</p>
            </div>
          )}
          className="mx-auto h-96 w-full" />
      </section>
      <p id="log" className="p-6 text-sm text-zinc-400">{log.join(' ')}</p>
    </div>
  )
}
