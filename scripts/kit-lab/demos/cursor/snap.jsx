export default function Screen() {
  return (
    <main className="min-h-screen bg-stone-50 px-16 py-12 text-stone-900">
      <AnimatedCursorSnap />
      <nav className="flex items-center gap-3">
        <span className="mr-auto text-xl font-bold">Atelier</span>
        <a href="#work" className="rounded-xl px-4 py-2 text-sm font-medium">Work</a>
        <a href="#about" className="rounded-xl px-4 py-2 text-sm font-medium">About</a>
        <a href="#contact" className="rounded-xl bg-stone-900 px-5 py-2 text-sm font-medium text-white">Contact</a>
      </nav>
      <h1 className="mt-24 max-w-3xl text-7xl font-semibold tracking-tight">Small studio, careful pointers.</h1>
      <div className="mt-16 flex gap-4">
        <button className="rounded-full bg-indigo-600 px-7 py-3.5 text-base font-medium text-white">Start a project</button>
        <button className="rounded-full border border-stone-300 px-7 py-3.5 text-base font-medium">See pricing</button>
        <div data-cursor-snap className="rounded-2xl border border-stone-200 bg-white px-6 py-3.5 text-base">A tagged card</div>
      </div>
      <p className="mt-10 max-w-md text-stone-500">Hover the buttons: the dot grows into their shape and the button leans toward you.</p>
    </main>
  )
}
