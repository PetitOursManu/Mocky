export default function Screen() {
  const [open, setOpen] = React.useState(true)
  return (
    <main className="min-h-[2400px] bg-white text-neutral-900">
      <AnimatedCursorField variant="filings" className="w-full text-neutral-300">
        <header id="nav" className="sticky top-0 z-20 flex items-center gap-4 bg-white/90 px-10 py-4 shadow">
          <span className="mr-auto font-bold">Brand</span>
          <div className="relative">
            <button id="menu" onClick={() => setOpen((v) => !v)} className="rounded-lg border px-4 py-2">Products</button>
            {open && <div id="drop" className="absolute right-0 top-12 w-56 rounded-xl border bg-white p-4 shadow-xl">
              <p className="py-2">Item one</p><p className="py-2">Item two</p><p className="py-2">Item three</p><p className="py-2">Item four</p><p className="py-2">Item five</p><p className="py-2">Item six</p><p className="py-2">Item seven</p><p className="py-2">Item eight</p>
            </div>}
          </div>
        </header>
        <section className="px-10 py-16"><h1 className="text-6xl font-semibold">Hero over a field.</h1><p className="mt-4">Short hero.</p></section>
      </AnimatedCursorField>
      <section className="h-[1600px] bg-neutral-100 px-10 py-10">Rest of page</section>
    </main>
  )
}
