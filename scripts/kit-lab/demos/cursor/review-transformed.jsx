export default function Screen() {
  return (
    <div className="translate-y-0">
      <main className="min-h-[1600px] bg-white px-16 pt-[500px] text-neutral-900">
        <button id="b" className="rounded-full bg-neutral-900 px-8 py-4 text-white">Hover me</button>
        <div data-cursor-label="View" id="card" className="mt-10 h-48 w-96 rounded-2xl bg-orange-400" />
        <AnimatedCursorSnap />
        <AnimatedCursorLabel />
      </main>
    </div>
  )
}
