export default function Screen() {
  return (
    <div className="overflow-hidden bg-white text-neutral-900 font-sans">
      <div className="bg-neutral-900 text-white text-center text-xs py-2">Free shipping this week</div>
      <AnimatedHeader className="px-8 py-6 flex items-center justify-between border-b border-black/5" shrink threshold={40}>
        <a href="#" className="text-xl font-bold">Atelier</a>
        <nav className="flex gap-8 text-sm font-medium"><a href="#a">Work</a><a href="#b">Studio</a></nav>
      </AnimatedHeader>
      <section className="px-8 pt-24 pb-40"><h1 className="text-8xl font-bold max-w-4xl">Sticky header below a promo bar.</h1></section>
      <section className="h-[90vh] bg-indigo-600 text-white px-8 py-16 text-5xl">Indigo section</section>
      <section className="h-[90vh] bg-white px-8 py-16 text-5xl">White again</section>
      <section className="h-[90vh] bg-black text-white px-8 py-16 text-5xl">Black</section>
    </div>
  )
}
