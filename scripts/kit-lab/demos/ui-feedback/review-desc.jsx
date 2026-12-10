export default function Screen() {
  return (
    <main className="min-h-screen bg-white text-zinc-900 p-10">
      <div id="w" className="inline-flex flex-col gap-6 p-6">
        <a href="#" className="text-4xl font-black"><AnimatedRollingLabel>glyphs jogging</AnimatedRollingLabel></a>
        <a href="#" className="text-4xl font-black">glyphs jogging</a>
        <a href="#" className="text-2xl underline">Read <AnimatedRollingLabel>our story</AnimatedRollingLabel> today</a>
        <button className="rounded-full bg-black px-6 py-3 text-xl text-white leading-none"><AnimatedRollingLabel>Équipe jogging</AnimatedRollingLabel></button>
        <button className="rounded-full bg-black px-6 py-3 text-xl text-white leading-none">Équipe jogging</button>
      </div>
    </main>
  )
}
