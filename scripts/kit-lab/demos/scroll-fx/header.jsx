export default function Screen() {
  return (
    <div className="min-h-screen overflow-hidden bg-stone-50 text-stone-900 font-sans">
      <AnimatedHeader className="px-8 py-6 flex items-center justify-between" shrink>
        <a href="#" className="text-xl font-bold tracking-tight">Atelier</a>
        <nav className="flex gap-8 text-sm font-medium">
          <a href="#a" className="hover:underline">Work</a>
          <a href="#b" className="hover:underline">Studio</a>
          <a href="#c" className="hover:underline">Journal</a>
        </nav>
        <a href="#" className="rounded-full bg-stone-900 px-5 py-2 text-sm text-white">Contact</a>
      </AnimatedHeader>
      <section className="px-8 pt-24 pb-40"><h1 className="text-7xl font-bold max-w-3xl">A header that gets out of the way.</h1></section>
      {['bg-amber-200','bg-sky-200','bg-rose-200','bg-emerald-200'].map((c,i)=>(
        <section key={i} id={['a','b','c','d'][i]} className={c+' h-[70vh] px-8 py-16 text-4xl font-semibold'}>Section {i+1}</section>
      ))}
    </div>
  )
}
