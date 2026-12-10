export default function Screen() {
  return (
    <main className="min-h-screen bg-stone-50 text-stone-800">
      <AnimatedCursorField variant="swell" mark="plus" gap={34} className="flex h-screen items-center justify-center">
        <h1 className="text-7xl font-semibold tracking-tight">Plus marks</h1>
      </AnimatedCursorField>
    </main>
  )
}
