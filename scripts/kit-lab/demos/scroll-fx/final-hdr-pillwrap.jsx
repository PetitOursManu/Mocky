export default function Screen() {
  return (
    <div className="min-h-screen bg-neutral-950 text-white font-sans">
      <div className="fixed top-4 inset-x-0 z-50 flex justify-center px-4">
        <AnimatedHeader className="rounded-full border border-white/10 bg-neutral-900/70 px-6 py-3 flex items-center gap-8 text-sm" shrink>
          <a href="#" className="font-bold">Lumen</a>
          <a href="#f">Features</a><a href="#p">Pricing</a><a href="#c" className="rounded-full bg-white text-neutral-900 px-4 py-1.5">Start</a>
        </AnimatedHeader>
      </div>
      <section className="h-screen flex items-center justify-center text-7xl font-bold">Build faster.</section>
      <section id="f" className="h-screen bg-neutral-900 px-12 py-24 text-4xl">Features</section>
      <section id="p" className="h-screen px-12 py-24 text-4xl">Pricing</section>
    </div>
  )
}
