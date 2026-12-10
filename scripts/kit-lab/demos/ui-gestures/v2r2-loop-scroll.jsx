// Verifier: a looping deck on a long page; the reader throws, then scrolls on.
const photos = ['from-slate-700 to-slate-900', 'from-sky-300 to-blue-600', 'from-orange-200 to-rose-500', 'from-lime-200 to-emerald-600']
export default function Screen() {
  return (
    <main className="bg-stone-100 px-6 py-10 font-sans text-stone-900">
      <h1 className="mb-6 text-2xl font-bold">Carnet de voyage</h1>
      <AnimatedSwipeDeck items={photos.map((c, i) => ({ id: i, c }))} look="pile" loop label="Photos"
        className="mx-auto h-[360px] w-full max-w-sm"
        cardClassName="rounded-2xl border-[6px] border-white shadow-xl"
        renderCard={(p) => <div className={'h-full w-full bg-gradient-to-br ' + p.c} />} />
      <div className="mt-10 space-y-4">{Array.from({ length: 12 }, (_, i) => <p key={i} className="h-24 rounded-xl bg-white p-4">Étape {i + 1}</p>)}</div>
    </main>
  )
}
