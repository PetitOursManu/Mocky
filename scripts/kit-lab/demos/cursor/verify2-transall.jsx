export default function Screen() {
  return (
    <main className="min-h-screen bg-white px-16 py-24 text-neutral-900">
      <AnimatedCursorSnap />
      <div className="flex gap-10">
        <button id="ta" className="rounded-full bg-indigo-600 px-8 py-4 font-medium text-white transition-all duration-300 hover:bg-indigo-500">Start a project</button>
        <button id="plain" className="rounded-full border px-8 py-4">Plain</button>
      </div>
    </main>
  )
}
