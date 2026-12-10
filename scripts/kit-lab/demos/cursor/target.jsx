export default function Screen() {
  return (
    <main className="flex h-screen items-center justify-center gap-20 bg-gradient-to-br from-violet-950 to-slate-950 text-white">
      <AnimatedCursorTarget reach={180} strength={0.4} depth={0.7} className="inline-flex">
        <button className="rounded-full bg-lime-300 px-10 py-5 text-xl font-semibold text-black">Get started</button>
      </AnimatedCursorTarget>
      <AnimatedCursorTarget reach={150} tilt={10} className="inline-block">
        <div className="flex size-24 items-center justify-center rounded-3xl bg-white/10 text-4xl backdrop-blur">★</div>
      </AnimatedCursorTarget>
    </main>
  )
}
