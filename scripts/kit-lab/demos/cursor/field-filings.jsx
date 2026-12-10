export default function Screen() {
  return (
    <main className="min-h-screen bg-neutral-950 text-white">
      <AnimatedCursorField variant="filings" className="flex h-screen items-center justify-center text-white">
        <h1 className="pointer-events-none rounded-3xl bg-neutral-950/70 px-10 py-6 text-6xl font-semibold tracking-tight backdrop-blur-sm">filings</h1>
      </AnimatedCursorField>
    </main>
  )
}
