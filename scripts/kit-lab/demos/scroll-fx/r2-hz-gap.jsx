export default function Screen() {
  const items = [['Oak','bg-amber-200'],['Ash','bg-stone-300'],['Elm','bg-lime-200'],['Yew','bg-emerald-200'],['Fir','bg-teal-200']]
  return (
    <div className="bg-white text-neutral-900 font-sans">
      <section className="h-screen flex items-center px-12"><h1 className="text-7xl font-bold">Spaced cards.</h1></section>
      <AnimatedHorizontal className="bg-neutral-100 py-24" gap={40} inset={80} align="center" indicator>
        {items.map(([t,c]) => (
          <div key={t} className={`w-[34vw] h-[56vh] shrink-0 rounded-3xl ${c} p-10 flex items-end`}>
            <h3 className="text-5xl font-semibold">{t}</h3>
          </div>
        ))}
      </AnimatedHorizontal>
      <section className="h-screen flex items-center px-12 text-4xl">After.</section>
    </div>
  )
}
