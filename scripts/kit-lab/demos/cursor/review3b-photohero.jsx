const pic = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e293b"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs><rect width="1280" height="640" fill="url(#g)"/><circle cx="900" cy="300" r="180" fill="#334155"/></svg>')
export default function Screen() {
  return (
    <main className="min-h-screen bg-white text-neutral-900">
      <AnimatedCursorSnap />
      <section className="relative h-[560px] overflow-hidden">
        <img src={pic} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/40" />
        <div id="copy" className="relative px-16 pt-40 text-white">
          <h1 id="h" className="max-w-3xl text-7xl font-semibold tracking-tight">Mountains, after dark.</h1>
          <p id="p" className="mt-6 max-w-xl text-xl text-white/80">A photo hero on a light page, the most common shape there is.</p>
          <button className="mt-8 rounded-full bg-white px-7 py-3 text-black">Book a trip</button>
        </div>
      </section>
      <section className="px-16 py-16"><h2 className="text-3xl font-semibold">Below the hero</h2></section>
    </main>
  )
}
