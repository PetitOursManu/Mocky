export default function Screen() {
  return (
    <div className="bg-stone-100 text-stone-900 font-sans">
      <main className="relative z-10 bg-stone-100">
        <section className="h-screen flex items-center px-12"><h1 className="text-7xl font-bold max-w-3xl">The footer was here all along.</h1></section>
        <section className="h-[80vh] bg-amber-200 flex items-center px-12 text-4xl font-semibold">Keep scrolling.</section>
      </main>
      <AnimatedFooterReveal className="bg-neutral-950 text-white px-12 py-20">
        <div className="grid grid-cols-3 gap-8">
          <div><p className="text-3xl font-bold">Atelier</p><p className="mt-3 text-white/60">Made slowly, in Lyon.</p></div>
          <div className="space-y-2 text-white/80"><p>Work</p><p>Studio</p><p>Journal</p></div>
          <div className="space-y-2 text-white/80"><p><a href="#x">hello@atelier.fr</a></p><p>Instagram</p></div>
        </div>
      </AnimatedFooterReveal>
    </div>
  )
}
