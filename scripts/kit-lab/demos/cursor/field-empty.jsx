export default function Screen() {
  return (
    <main className="bg-neutral-950 text-neutral-300">
      <AnimatedCursorField variant="swell" />
      <p className="p-8 text-sm">below an empty field: it must have kept a height</p>
    </main>
  )
}
