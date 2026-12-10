export default function Screen() {
  const panels = [
    ['bg-amber-200','01','Research'],['bg-sky-200','02','Sketch'],['bg-rose-200','03','Prototype'],['bg-emerald-200','04','Ship'],['bg-violet-200','05','Learn'],
  ]
  return (
    <div className="overflow-hidden bg-stone-50 text-stone-900 font-sans">
      <section className="h-screen flex items-center px-12"><h1 className="text-7xl font-bold">Our process, sideways.</h1></section>
      <AnimatedHorizontal className="bg-stone-900 text-stone-900" indicator>
        {panels.map(([c,n,t]) => (
          <div key={n} className={c+' min-h-screen w-screen shrink-0 flex flex-col justify-between p-16'}>
            <span className="text-2xl font-mono">{n}</span>
            <h2 className="text-8xl font-bold">{t}</h2>
            <a href="#" className="underline text-xl">Learn more</a>
          </div>
        ))}
      </AnimatedHorizontal>
      <section className="h-screen flex items-center px-12 text-4xl">After the track.</section>
    </div>
  )
}
