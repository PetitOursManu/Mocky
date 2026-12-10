const pic = (a, b) =>
  'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="420"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="320" height="420" fill="url(#g)"/></svg>`)
const PREVIEW = {
  tokyo: <img src={pic('#ef4444', '#450a0a')} alt="" className="h-56 w-44 rounded-lg object-cover shadow-2xl" />,
  amsterdam: <img src={pic('#38bdf8', '#0c4a6e')} alt="" className="h-56 w-44 rounded-lg object-cover shadow-2xl" />,
  london: <img src={pic('#a3e635', '#14532d')} alt="" className="h-56 w-44 rounded-lg object-cover shadow-2xl" />,
}
export default function Screen() {
  return (
    <main className="min-h-screen bg-black px-24 py-24 text-white">
      <AnimatedCursorLabel variant="bare" content={PREVIEW} placement="beside" />
      <ul className="text-6xl font-medium tracking-tight">
        {['Tokyo', 'Amsterdam', 'London'].map((c) => (
          <li key={c} data-cursor-label={c.toLowerCase()} className="border-b border-white/15 py-5">{c}</li>
        ))}
      </ul>
    </main>
  )
}
