export default function Screen() {
  return (
    <main className="min-h-screen bg-stone-50 text-stone-900 px-16 py-14 font-sans">
      <Animated preset="fade-up" className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">Kit lab self-test</p>
        <h1 className="mt-3 text-6xl font-bold tracking-tight">Entrances, then a flip.</h1>
      </Animated>

      <div className="mt-12 grid grid-cols-3 gap-6">
        <Animated preset="slide-left" delay={0.2} className="rounded-2xl bg-indigo-600 p-8 text-white">
          <p className="text-sm opacity-80">slide-left · 0.2 s</p>
          <p className="mt-6 text-4xl font-semibold">128k</p>
        </Animated>
        <Animated preset="scale-in" delay={0.4} className="rounded-2xl bg-amber-400 p-8">
          <p className="text-sm opacity-80">scale-in · 0.4 s</p>
          <p className="mt-6 text-4xl font-semibold">94%</p>
        </Animated>
        <Animated preset="fade-up" delay={0.6} className="rounded-2xl bg-emerald-500 p-8 text-white">
          <p className="text-sm opacity-80">fade-up · 0.6 s</p>
          <p className="mt-6 text-4xl font-semibold">3.2×</p>
        </Animated>
      </div>

      <div className="mt-12 flex items-start gap-10">
        <div id="flip" className="w-80">
          <AnimatedFlip
            trigger="hover"
            className="h-56"
            front={
              <div className="flex h-full flex-col justify-between rounded-2xl bg-stone-900 p-8 text-white">
                <p className="text-sm uppercase tracking-widest opacity-70">Front</p>
                <p className="text-3xl font-semibold">Hover me</p>
              </div>
            }
            back={
              <div className="flex h-full flex-col justify-between rounded-2xl bg-rose-500 p-8 text-white">
                <p className="text-sm uppercase tracking-widest opacity-80">Back</p>
                <p className="text-3xl font-semibold">Turned over</p>
              </div>
            }
          />
        </div>
        <Animated preset="stagger-list" as="ul" className="space-y-3 text-lg">
          <li className="rounded-xl bg-white px-5 py-3 shadow-sm">One, first in the list</li>
          <li className="rounded-xl bg-white px-5 py-3 shadow-sm">Two, a beat later</li>
          <li className="rounded-xl bg-white px-5 py-3 shadow-sm">Three, last</li>
        </Animated>
      </div>
    </main>
  )
}
