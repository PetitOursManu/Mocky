// Final: a (non-looping) photo deck, centred, on a phone page (a portfolio "flip through").
const photos = ['from-slate-700 to-slate-900', 'from-sky-300 to-blue-600', 'from-orange-200 to-rose-500', 'from-lime-200 to-emerald-600']
export default function Screen() {
  return (
    <main className="min-h-screen bg-stone-100 px-6 py-10 font-sans text-stone-900">
      <h1 className="mb-6 text-2xl font-bold">Carnet de voyage</h1>
      <AnimatedSwipeDeck items={photos.map((c, i) => ({ id: i, c }))} look="fan" label="Photos"
        className="mx-auto h-[420px] w-full"
        cardClassName="rounded-2xl border-[6px] border-white shadow-xl"
        renderCard={(p) => <div className={'h-full w-full bg-gradient-to-br ' + p.c} />} />
      <p className="mt-6 text-sm text-stone-500">Glissez la photo du dessus, elle repasse derrière.</p>
    </main>
  )
}
