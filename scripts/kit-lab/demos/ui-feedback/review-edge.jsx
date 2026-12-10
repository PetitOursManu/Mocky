export default function Screen() {
  const [count, setCount] = React.useState(0)
  return (
    <main className="min-h-screen bg-white text-zinc-900 px-12 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Edge cases</h1>
        <span id="cart" className="relative inline-grid h-11 w-11 place-items-center rounded-full border">🛒<b className="absolute -right-1 -top-1 text-xs">{count}</b></span>
      </div>
      <div className="mt-8 flex items-center gap-8">
        <a id="g1" href="#" className="bg-gradient-to-r from-fuchsia-500 to-orange-400 bg-clip-text text-4xl font-black text-transparent">
          <AnimatedRollingLabel>Gradient glyphs</AnimatedRollingLabel>
        </a>
        <button id="g2" className="rounded-full bg-black px-6 py-3 text-2xl text-white"><AnimatedRollingLabel>Équipe jogging</AnimatedRollingLabel></button>
        <AnimatedCartButton id="dot" target="#cart" onAdd={() => setCount((c) => c + 1)} duration={2000} />
      </div>
      <section className="relative z-10 mt-10 h-[520px] rounded-3xl bg-zinc-100 p-8">
        <p className="text-lg">A section the model raised with relative z-10, as generated pages often do.</p>
      </section>
      <AnimatedFab id="fab" className="fixed bottom-8 right-8" items={[{ label: 'New order', icon: <Icon.Plus className="w-5 h-5" /> }, { label: 'Message us', icon: <Icon.Mail className="w-5 h-5" /> }]} />
    </main>
  )
}
