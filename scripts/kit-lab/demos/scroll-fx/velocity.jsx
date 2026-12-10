export default function Screen() {
  return (
    <div className="bg-stone-50 text-stone-900 font-sans">
      <section className="h-screen flex items-center px-12"><h1 className="text-7xl font-bold">Scroll fast.</h1></section>
      <AnimatedVelocity className="py-8 bg-stone-900 text-stone-50 text-8xl font-semibold uppercase tracking-tight">Design · Motion · Craft · Code ·</AnimatedVelocity>
      <section className="h-screen flex items-center px-12 text-4xl">Another section</section>
      <AnimatedVelocity reverse speed={30} className="py-6 border-y border-stone-300 text-6xl italic">Made with care — Made with care —</AnimatedVelocity>
      <section className="h-screen px-12 py-24 text-4xl">The end</section>
    </div>
  )
}
