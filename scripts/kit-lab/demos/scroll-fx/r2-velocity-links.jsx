export default function Screen() {
  return (
    <div className="bg-neutral-950 text-white font-sans">
      <section className="h-screen flex items-center px-12"><h1 className="text-7xl font-bold">Band.</h1></section>
      <AnimatedVelocity className="py-8 border-y border-white/10 text-6xl font-semibold uppercase">
        <a id="lnk" href="#x" className="underline">Atelier</a><span>Studio</span><a href="#y" className="underline">Contact</a>
      </AnimatedVelocity>
      <section className="h-[150vh] px-12 py-24 text-3xl">More.</section>
    </div>
  )
}
