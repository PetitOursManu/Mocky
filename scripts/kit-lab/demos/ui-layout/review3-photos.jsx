export default function Screen() {
  const [photos, setPhotos] = useState([1,2,3,4,5,6].map((n) => ({ id: n, src: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="hsl(' + n*50 + ',70%,55%)"/><text x="100" y="115" font-size="60" text-anchor="middle" fill="white">' + n + '</text></svg>'), title: 'Photo ' + n })))
  const [log, setLog] = useState('')
  return (
    <main className="min-h-screen bg-zinc-950 p-10 font-sans text-white">
      <h1 className="mb-6 text-2xl font-semibold">Drag to reorder your photos</h1>
      <AnimatedReorder items={photos} onReorder={(n) => { setPhotos(n); setLog(n.map((p) => p.id).join(',')) }} layout="grid" className="grid grid-cols-3 gap-4 w-[640px]" itemClassName="overflow-hidden rounded-2xl bg-zinc-800">
        {(p) => <img src={p.src} alt={p.title} className="aspect-square w-full object-cover" />}
      </AnimatedReorder>
      <p id="log" className="mt-6 text-white/60">order: {log}</p>
      <h2 className="mt-8 mb-3 text-lg">Links list</h2>
      <AnimatedReorder items={['Alpha','Beta','Gamma']} className="flex flex-col gap-2 w-80">
        {(t) => <a href="#" className="block rounded-lg bg-white/10 px-4 py-3">{t}</a>}
      </AnimatedReorder>
    </main>
  )
}
