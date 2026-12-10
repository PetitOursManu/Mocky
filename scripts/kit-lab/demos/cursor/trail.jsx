const pic = (a, b, k) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="320" height="400" fill="url(#g)"/><circle cx="${80 + k * 40}" cy="${120 + k * 20}" r="${50 + k * 8}" fill="rgba(255,255,255,.28)"/><rect x="40" y="${240 - k * 10}" width="240" height="14" fill="rgba(0,0,0,.25)"/></svg>`,
  )
const PICS = [pic('#ff7a59', '#7a1f5c', 0), pic('#38bdf8', '#1e3a8a', 1), pic('#fde047', '#b45309', 2), pic('#34d399', '#065f46', 3), pic('#f472b6', '#581c87', 4)]

export default function Screen() {
  return (
    <main className="relative flex h-screen items-center justify-center overflow-hidden bg-neutral-950 text-white">
      <AnimatedCursorTrail shape="image" images={PICS} velocity scope="parent" size={150} life={1100} layer="under" />
      <h1 className="relative z-10 text-[11rem] font-black tracking-tighter">TOKYO</h1>
      <p className="absolute bottom-10 z-10 text-sm uppercase tracking-[0.3em] text-white/60">Move your mouse</p>
    </main>
  )
}
