export default function Screen() {
  return (
    <main className="min-h-[2400px] bg-white text-neutral-900 font-sans">
      <header className="sticky top-0 z-20 h-20 bg-white/95 border-b flex items-center px-8 font-semibold shadow">Sticky header z-20</header>
      <section className="px-8 pt-[300px]">
        <div className="rounded-2xl border p-6 w-80">
          <p className="mb-4">A card with an inline radial menu</p>
          <AnimatedRadialMenu id="rm" direction="right" items={[{ label: 'Share' }, { label: 'Like' }]} />
          <AnimatedStatusButton className="ml-4">Plain</AnimatedStatusButton>
        </div>
      </section>
    </main>
  )
}
