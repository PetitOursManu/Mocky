export default function Screen() {
  return (
    <main className="min-h-screen bg-stone-50 text-stone-900 px-16 py-12 font-sans">
      <Animated preset="motion-blur-left" trigger="load" as="h1" className="text-7xl font-bold tracking-tight">Light pages too.</Animated>
      <div className="mt-10 grid grid-cols-3 gap-6">
        <Animated preset="motion-blur-up" trigger="load" delay={0.2} className="rounded-2xl bg-white p-8 shadow">
          <p className="text-sm text-stone-500">Revenue</p>
          <p className="mt-6 text-4xl font-semibold">€48,2k</p>
        </Animated>
        <Animated preset="rack-focus" trigger="load" delay={0.2} className="rounded-2xl bg-amber-200 p-8">
          <p className="text-sm">rack-focus</p>
          <p className="mt-6 text-4xl font-semibold">In focus</p>
        </Animated>
        <Animated preset="spin-blur" trigger="load" delay={0.3} className="mx-auto flex h-32 w-32 items-center justify-center rounded-full bg-stone-900 text-white text-3xl font-black">M</Animated>
      </div>
      <div className="h-[900px]" />
      <Animated preset="scroll-flare" id="sflare" className="mx-auto grid max-w-3xl grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => <div key={i} className="h-48 rounded-xl bg-stone-300 p-4 font-semibold">Lamp {i}</div>)}
      </Animated>
      <div className="h-[900px]" />
    </main>
  )
}
