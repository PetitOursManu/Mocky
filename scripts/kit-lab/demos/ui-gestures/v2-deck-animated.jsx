// Verifier r2: a dating-style pile and a looping fan, each inside an entrance, on a long phone page.
const people = [
  { id: 'ana', name: 'Ana, 29', from: 'from-rose-400', to: 'to-orange-300' },
  { id: 'ben', name: 'Ben, 31', from: 'from-sky-400', to: 'to-indigo-500' },
  { id: 'cle', name: 'Clé, 27', from: 'from-emerald-400', to: 'to-teal-600' },
  { id: 'dan', name: 'Dan, 34', from: 'from-amber-300', to: 'to-red-500' },
]
const photos = ['from-slate-700 to-slate-900', 'from-sky-300 to-blue-600', 'from-orange-200 to-rose-500', 'from-lime-200 to-emerald-600']
export default function Screen() {
  return (
    <main className="min-h-screen bg-white px-5 py-8 font-sans text-zinc-900 dark:bg-zinc-950">
      <h1 className="text-2xl font-bold">Rencontres</h1>
      <div className="h-40" />
      <Animated preset="fade-up">
        <AnimatedSwipeDeck id="pile" items={people} controls undo labels={{ left: 'Non', right: 'Oui', undo: 'Revenir' }}
          className="mx-auto h-[380px] w-full"
          renderCard={(p) => <div className={'flex h-full items-end bg-gradient-to-br p-5 text-2xl font-bold text-white ' + p.from + ' ' + p.to}>{p.name}</div>} />
      </Animated>
      <div className="h-24" />
      <Animated preset="fade-up">
        <AnimatedSwipeDeck id="fan" items={photos.map((c, i) => ({ id: i, c }))} look="fan" loop label="Photos"
          className="mx-auto h-[360px] w-full"
          cardClassName="rounded-2xl border-[6px] border-white shadow-xl"
          renderCard={(p) => <div className={'h-full w-full bg-gradient-to-br ' + p.c} />} />
      </Animated>
      <div className="h-[600px]" />
    </main>
  )
}
