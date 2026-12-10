export default function Screen() {
  const colors = ['#22d3ee', '#4f6bff', '#e879f9', '#fb7185', '#facc15']
  return (
    <main className="relative h-screen bg-black text-white">
      <AnimatedCursorFollow chain stiffness={300} falloff={0.86} bounce={0.25}>
        {colors.map((c) => (
          <div key={c} className="size-9 rounded-full" style={{ background: c }} />
        ))}
      </AnimatedCursorFollow>
      <div className="flex h-full items-center justify-center">
        <p className="text-sm uppercase tracking-[0.4em] text-white/50">a snake of five</p>
      </div>
    </main>
  )
}
