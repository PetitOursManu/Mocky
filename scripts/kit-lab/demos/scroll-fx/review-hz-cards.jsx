export default function Screen() {
  const items = ['Oak', 'Ash', 'Elm', 'Yew', 'Fir']
  return (
    <div className="overflow-hidden bg-white text-neutral-900 font-sans">
      <section className="h-screen flex items-center px-12"><h1 className="text-7xl font-bold">Cards, sideways.</h1></section>
      <AnimatedHorizontal className="bg-neutral-100 py-24" indicator>
        {items.map((t) => (
          <div key={t} className="w-[40vw] h-[60vh] shrink-0 rounded-3xl bg-white shadow-xl p-10 flex items-end">
            <h3 className="text-5xl font-semibold">{t}</h3>
          </div>
        ))}
      </AnimatedHorizontal>
      <section className="h-screen flex items-center px-12 text-4xl">After.</section>
    </div>
  )
}
