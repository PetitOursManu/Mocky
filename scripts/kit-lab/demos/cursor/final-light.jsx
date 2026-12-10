const pics = ['https://images.pexels.com/photos/1103970/pexels-photo-1103970.jpeg?w=400','https://images.pexels.com/photos/417074/pexels-photo-417074.jpeg?w=400']
export default function Screen() {
  const [q, setQ] = React.useState('')
  return (
    <main className="min-h-screen bg-white text-neutral-900">
      <AnimatedCursorTrail shape="dot" size={10} />
      <AnimatedCursorSnap />
      <AnimatedCursorLabel />
      <AnimatedCursorField variant="filings" color="currentColor" className="relative h-[460px] w-full text-neutral-300">
        <nav className="relative z-10 flex items-center gap-2 px-6 py-5 md:px-12">
          <span className="mr-auto text-lg font-bold">Studio</span>
          <a id="nav-work" href="#" className="rounded-lg px-3 py-2 text-sm text-neutral-900">Work</a>
          <a id="nav-about" href="#" className="rounded-lg px-3 py-2 text-sm text-neutral-900">About</a>
          <button id="nav-cta" className="rounded-full px-5 py-2 text-sm bg-black text-white">Contact</button>
        </nav>
        <div className="relative z-10 px-6 pt-16 md:px-12 text-neutral-900">
          <h1 id="h1" className="max-w-3xl text-4xl font-semibold tracking-tight md:text-7xl">We design calm software.</h1>
          <AnimatedCursorTarget className="mt-8 inline-flex"><button id="cta" className="rounded-full bg-lime-400 px-7 py-3 font-medium text-black">Start a project</button></AnimatedCursorTarget>
        </div>
      </AnimatedCursorField>
      <section className="grid gap-6 px-6 py-12 md:grid-cols-2 md:px-12">
        <figure id="card" data-cursor-label="View" className="h-56 rounded-2xl bg-neutral-100 p-6"><figcaption>Case study</figcaption></figure>
        <div className="rounded-2xl bg-neutral-100 p-6">
          <label className="block text-sm">Search<input id="inp" value={q} onChange={(e) => setQ(e.target.value)} className="mt-2 block w-full rounded-lg border px-3 py-2 text-black" /></label>
          <p id="echo" className="mt-2 text-sm">{q}</p>
        </div>
      </section>
    </main>
  )
}
