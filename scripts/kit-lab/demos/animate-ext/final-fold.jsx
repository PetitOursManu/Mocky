export default function Screen() {
  return (
    <main className="bg-white text-slate-900 font-sans">
      <section className="min-h-screen grid place-items-center bg-slate-900 text-white"><h1 className="text-5xl font-bold">Hero</h1></section>
      <Animated id="below" preset="fade-up" trigger="view" as="section" className="p-10 text-3xl font-bold bg-amber-100">Below the fold</Animated>
      <Animated id="below2" preset="motion-blur-left" trigger="view" as="h2" className="p-10 text-3xl font-bold">Also below</Animated>
      <section className="h-[600px]" />
    </main>
  )
}
