export default function Screen() {
  return (
    <main className="relative h-screen bg-stone-100 text-stone-900">
      <AnimatedCursorTrail shape="dot" velocity color="#e11d48" size={16} count={22} life={700} />
      <div className="flex h-full items-center justify-center">
        <h1 className="text-8xl font-semibold tracking-tight">Streaks.</h1>
      </div>
    </main>
  )
}
