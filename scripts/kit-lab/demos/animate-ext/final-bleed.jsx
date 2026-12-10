export default function Screen() {
  return (
    <main className="bg-white text-slate-900 font-sans">
      <section className="h-[500px] p-6"><h1 className="text-4xl font-bold">Bands</h1></section>
      <Animated id="sf" preset="scroll-flare" trigger="scroll" as="section" className="h-72 bg-emerald-500 grid place-items-center text-3xl font-bold text-white">Full-bleed flare</Animated>
      <section className="h-[400px]" />
      <Animated id="zi" preset="scroll-zoom-in" trigger="scroll" as="section" className="h-72 bg-sky-500 grid place-items-center text-3xl font-bold text-white">Full-bleed zoom-in</Animated>
      <section className="h-[900px]" />
    </main>
  )
}
