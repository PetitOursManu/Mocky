export default function Screen() {
  return (
    <div className="bg-neutral-950 text-white font-sans min-h-[200vh]">
      <section className="h-[40vh] flex items-center px-12"><h1 id="h" className="text-6xl font-bold">Partners.</h1></section>
      <AnimatedVelocity speed={120} className="py-8 border-y border-white/10 text-5xl font-semibold uppercase">
        <a id="l1" href="#a" className="underline">Acme</a>
        <a id="l2" href="#b" className="underline">Globex</a>
        <a id="l3" href="#c" className="underline">Initech</a>
      </AnimatedVelocity>
      <section className="h-screen px-12 py-24 text-3xl">More.</section>
    </div>
  )
}
