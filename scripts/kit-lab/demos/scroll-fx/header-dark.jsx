export default function Screen() {
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans">
      <AnimatedHeader position="fixed" className="px-8 py-5 flex items-center justify-between">
        <span className="text-xl font-bold">Nocturne</span>
        <button className="rounded-full border border-white/30 px-4 py-1.5 text-sm">Menu</button>
      </AnimatedHeader>
      <section className="px-8 pt-40 pb-40"><h1 className="text-7xl font-bold">Dark page, fixed header.</h1></section>
      {[1,2,3,4].map(i=>(<section key={i} className="h-[70vh] border-t border-white/10 px-8 py-16 text-4xl">Section {i}</section>))}
    </div>
  )
}
