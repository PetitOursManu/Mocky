// Verifier r2: a two-photo looping fan ("avant / après") on a long phone page.
const photos = ['from-slate-700 to-slate-900', 'from-orange-200 to-rose-500']
export default function Screen() {
  return (
    <main className="min-h-screen bg-stone-100 px-6 py-10 font-sans text-stone-900">
      <h1 className="mb-6 text-2xl font-bold">Avant / après</h1>
      <AnimatedSwipeDeck id="fan" items={photos.map((c, i) => ({ id: i, c }))} look="fan" loop label="Photos"
        className="mx-auto h-[360px] w-full"
        cardClassName="rounded-2xl border-[6px] border-white shadow-xl"
        renderCard={(p) => <div className={'h-full w-full bg-gradient-to-br ' + p.c} />} />
      <p className="mt-6 text-sm text-stone-500">Glissez pour comparer.</p>
      <div className="mt-10 h-[1200px] rounded-2xl bg-stone-200" />
    </main>
  )
}
