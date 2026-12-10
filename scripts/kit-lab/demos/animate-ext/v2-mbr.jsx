export default function Screen() {
  return (
    <main className="bg-zinc-950 text-white font-sans">
      <section className="min-h-screen grid place-items-center"><Animated id="top" preset="motion-blur-right" trigger="view" as="h1" className="text-5xl font-black">Fast in</Animated></section>
      <Animated id="low" preset="motion-blur-right" trigger="view" as="h2" className="px-6 py-10 text-4xl font-black text-lime-300">Below, from the right</Animated>
      <section className="h-[700px]" />
    </main>
  )
}
