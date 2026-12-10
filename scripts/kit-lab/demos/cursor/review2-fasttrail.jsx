const pic = (a, b) =>
  'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="320" height="400" fill="url(#g)"/></svg>`)
const PICS = [pic('#ff7a59', '#7a1f5c'), pic('#38bdf8', '#1e3a8a'), pic('#fde047', '#b45309'), pic('#34d399', '#065f46')]
export default function Screen() {
  return (
    <main className="relative h-screen bg-white text-neutral-900">
      <AnimatedCursorTrail shape="image" images={PICS} />
      <section id="dots" className="absolute inset-x-0 bottom-0 h-1/2" />
      <h1 className="p-16 text-6xl font-semibold">Fast sweep</h1>
    </main>
  )
}
