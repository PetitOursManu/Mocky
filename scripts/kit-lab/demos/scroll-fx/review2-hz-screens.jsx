export default function Screen() {
  const panels = [['bg-amber-300','Research'],['bg-sky-300','Sketch'],['bg-rose-300','Prototype'],['bg-emerald-300','Ship']]
  return (
    <div className="overflow-hidden bg-neutral-950 text-white font-sans">
      <section className="h-screen flex items-center px-12"><h1 className="text-7xl font-bold">Full slides with inset.</h1></section>
      <AnimatedHorizontal className="py-16" gap={24} inset={48} indicator>
        {panels.map(([c,t]) => (
          <div key={t} className={c+' h-[80vh] w-screen shrink-0 rounded-3xl text-neutral-900 p-12 flex flex-col justify-between'}>
            <h2 className="text-8xl font-bold">{t}</h2>
            <a href="#" className="underline text-xl">Learn more about {t}</a>
          </div>
        ))}
      </AnimatedHorizontal>
      <section className="h-screen flex items-center px-12 text-4xl">After.</section>
    </div>
  )
}
