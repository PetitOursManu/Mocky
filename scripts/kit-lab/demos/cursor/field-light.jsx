export default function Screen() {
  return (
    <main className="min-h-screen bg-stone-50 px-14 py-14 text-stone-900">
      <section className="mx-auto max-w-5xl">
        <AnimatedCursorField variant="filings" mark="line" gap={26} rest={20} className="h-[520px] rounded-3xl border border-stone-200 bg-white text-stone-700" />
      </section>
    </main>
  )
}
