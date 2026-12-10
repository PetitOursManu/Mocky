const pic = (a, b) =>
  'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="640" height="420" fill="url(#g)"/></svg>`)

export default function Screen() {
  return (
    <main className="min-h-screen bg-neutral-900 px-14 py-14 text-white">
      <AnimatedCursorLabel />
      <h1 className="text-5xl font-semibold tracking-tight">Selected work</h1>
      <div className="mt-10 grid grid-cols-2 gap-6">
        <a href="#a" data-cursor-label="View" className="block overflow-hidden rounded-2xl">
          <img src={pic('#f97316', '#9d174d')} alt="Project A" className="h-72 w-full object-cover" />
        </a>
        <a href="#b" data-cursor-label="Play" className="block overflow-hidden rounded-2xl">
          <img src={pic('#22d3ee', '#1e3a8a')} alt="Project B" className="h-72 w-full object-cover" />
        </a>
      </div>
      <div className="mt-8 rounded-2xl bg-white p-10 text-stone-900" data-cursor-label="Read more">
        <p className="text-2xl font-medium">A light card on a dark page, labelled too.</p>
      </div>
    </main>
  )
}
