export default function Screen() {
  return (
    <main className="bg-white text-slate-900 font-sans">
      <section className="h-[1400px] p-6"><h1 className="text-5xl font-bold">Scroll down</h1></section>
      <Animated id="late" preset="motion-blur-right" trigger="view" as="h2" className="text-6xl font-bold px-6">A full-width title waiting below the fold</Animated>
      <section className="h-[900px]" />
    </main>
  )
}
