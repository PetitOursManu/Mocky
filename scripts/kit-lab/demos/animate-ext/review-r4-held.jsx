export default function Screen() {
  return (
    <main className="bg-white text-slate-900 font-sans">
      <section className="p-6" style={{ height: 1000 }}>
        <h1 className="text-3xl font-bold">A phone page that fits</h1>
        <Animated id="top" preset="motion-blur-right" trigger="load" className="mt-6 text-4xl font-black">Arrives from the right</Animated>
      </section>
      <Animated id="late" preset="motion-blur-right" trigger="view" as="section" className="p-6 text-5xl font-black bg-slate-100">Waiting below the fold</Animated>
      <Animated id="slide" preset="slide-right" trigger="view" as="section" className="p-6 text-2xl">An older slide-right, untouched</Animated>
      <section style={{ height: 900 }} />
    </main>
  )
}
