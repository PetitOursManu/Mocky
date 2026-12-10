// Two decks: a "pile" with stamps and buttons, and a looping "fan" of photos.
const people = [
  { id: 'ana', name: 'Ana, 29', city: 'Lyon', from: 'from-rose-400', to: 'to-orange-300' },
  { id: 'ben', name: 'Ben, 31', city: 'Nantes', from: 'from-sky-400', to: 'to-indigo-500' },
  { id: 'cle', name: 'Clé, 27', city: 'Lille', from: 'from-emerald-400', to: 'to-teal-600' },
  { id: 'dan', name: 'Dan, 34', city: 'Paris', from: 'from-amber-300', to: 'to-red-500' },
  { id: 'eva', name: 'Eva, 25', city: 'Nice', from: 'from-fuchsia-400', to: 'to-purple-600' },
]
const photos = ['from-slate-700 to-slate-900', 'from-sky-300 to-blue-600', 'from-orange-200 to-rose-500', 'from-lime-200 to-emerald-600']
export default function Screen() {
  const [last, setLast] = useState('—')
  return (
    <main className="flex min-h-screen items-center justify-center gap-24 bg-zinc-950 p-10 font-sans text-white">
      <section className="flex flex-col items-center gap-4">
        <AnimatedSwipeDeck
          id="pile"
          items={people}
          labels={{ left: 'Non', right: 'Oui', undo: 'Revenir' }}
          controls
          undo
          onSwipe={(p, dir) => setLast(p.name + ' → ' + dir)}
          className="h-[440px] w-[320px]"
          empty={<div className="flex h-full items-center justify-center rounded-3xl border border-white/10 text-zinc-400">Plus personne pour aujourd’hui</div>}
          renderCard={(p) => (
            <div className={'flex h-full flex-col justify-end bg-gradient-to-br p-6 text-white ' + p.from + ' ' + p.to}>
              <div className="text-3xl font-bold">{p.name}</div>
              <div className="text-white/80">{p.city}</div>
            </div>
          )}
        />
        <p id="last" className="text-sm text-zinc-400">{last}</p>
      </section>
      <section className="flex flex-col items-center gap-6">
        <AnimatedSwipeDeck
          items={photos.map((c, i) => ({ id: i, c }))}
          look="fan"
          loop
          className="h-[360px] w-[280px]"
          cardClassName="rounded-2xl border-[6px] border-white shadow-2xl"
          renderCard={(p) => <div className={'h-full w-full bg-gradient-to-br ' + p.c} />}
        />
        <p className="text-sm text-zinc-400">Lancez la photo du dessus, elle repasse derrière.</p>
      </section>
    </main>
  )
}
