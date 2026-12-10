export default function Screen() {
  const [photos, setPhotos] = useState([
    { id: 'p1', src: '/vendor/../favicon.svg', title: 'One' },
    { id: 'p2', src: '/vendor/../favicon.svg', title: 'Two' },
    { id: 'p3', src: '/vendor/../favicon.svg', title: 'Three' },
    { id: 'p4', src: '/vendor/../favicon.svg', title: 'Four' },
  ])
  const [show, setShow] = useState(true)
  return (
    <main className="min-h-screen bg-white p-8 font-sans text-zinc-900">
      <button id="toggle" onClick={() => setShow((v) => !v)} className="mb-4 rounded bg-zinc-200 px-3 py-1">toggle</button>
      {show && (
        <AnimatedReorder layout="grid" items={photos} onReorder={setPhotos} className="grid w-[460px] grid-cols-2 gap-3" itemClassName="overflow-hidden rounded-2xl bg-zinc-100">
          {(p) => (
            <div>
              <img src={'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="200" height="120" fill="#94a3b8"/></svg>')} alt={p.title} className="h-28 w-full object-cover" />
              <p className="p-2 text-sm font-medium">{p.title}</p>
            </div>
          )}
        </AnimatedReorder>
      )}
      <p id="order" className="mt-4 text-xs">{photos.map((p) => p.id).join(' ')}</p>
      <div id="scroller" className="mt-6 h-40 w-72 overflow-y-auto rounded border border-zinc-300 p-2">
        <AnimatedReorder items={['a1','a2','a3','a4','a5','a6','a7','a8','a9','a10']} />
      </div>
    </main>
  )
}
