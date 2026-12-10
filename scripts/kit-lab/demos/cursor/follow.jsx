export default function Screen() {
  return (
    <main className="relative h-screen bg-slate-950 text-white">
      <AnimatedCursorFollow count={6} size={26} color="#a3e635" stiffness={460} falloff={0.6} />
      <div className="flex h-full items-center justify-center">
        <h1 className="text-7xl font-semibold tracking-tight">Chase it.</h1>
      </div>
    </main>
  )
}
