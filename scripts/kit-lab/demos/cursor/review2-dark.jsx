export default function Screen() {
  return (
    <main className="relative h-screen bg-neutral-950 px-16 py-16 text-white">
      <AnimatedCursorTrail />
      <AnimatedCursorFollow />
      <h1 className="text-6xl font-semibold tracking-tight">A dark page, defaults only.</h1>
      <div id="card" data-cursor-label="View" className="mt-12 h-64 w-[28rem] rounded-2xl bg-neutral-800" />
      <AnimatedCursorLabel variant="bare" />
    </main>
  )
}
