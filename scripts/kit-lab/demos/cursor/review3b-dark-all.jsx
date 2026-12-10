export default function Screen() {
  return (
    <main className="min-h-screen bg-zinc-950 px-16 py-16 text-zinc-100">
      <AnimatedCursorSnap />
      <AnimatedCursorLabel />
      <nav className="flex gap-3"><a id="l1" href="#" className="rounded-lg px-4 py-2">Work</a><button id="b1" className="rounded-full bg-white px-6 py-3 text-black">Start</button></nav>
      <div id="card" data-cursor-label="Open" className="mt-12 h-64 w-[28rem] rounded-2xl bg-zinc-800" />
      <AnimatedCursorField id="fld" variant="push" className="mt-10 h-64 w-full text-zinc-500" />
      <AnimatedCursorTarget className="mt-10 inline-flex"><button id="cta" className="rounded-full bg-lime-400 px-6 py-3 text-black">Get started</button></AnimatedCursorTarget>
    </main>
  )
}
