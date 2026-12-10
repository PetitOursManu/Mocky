export default function Screen() {
  return (
    <main className="min-h-screen bg-white px-16 py-24 text-neutral-900">
      <AnimatedCursorSnap />
      <div className="flex gap-10">
        <Animated preset="magnetic" as="button" id="mag" className="rounded-full bg-black px-8 py-4 text-white">Magnetic + snap</Animated>
        <button id="plain" className="rounded-full border px-8 py-4">Plain</button>
        <button id="fixed" style={{ translate: '0px 10px' }} className="rounded-full border px-8 py-4">Authored translate</button>
      </div>
    </main>
  )
}
