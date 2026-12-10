export default function Screen() {
  return (
    <main className="relative h-screen bg-amber-50 text-stone-900">
      <AnimatedCursorTrail shape="ring" color="#7c3aed" size={34} count={14} life={900} />
      <div className="flex h-full items-center justify-center">
        <h1 className="text-8xl font-semibold tracking-tight">Ripples.</h1>
      </div>
    </main>
  )
}
