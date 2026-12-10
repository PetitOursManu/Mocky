// The runner's own check: every step kind must reach the sandboxed frame.
// No kit here on purpose — a failure is the lab's, not a pack's.
export default function Screen() {
  const [pos, setPos] = useState({ x: 80, y: 120 })
  const [log, setLog] = useState({ down: 0, up: 0, click: 0, dbl: 0, wheel: 0, keys: '', moves: 0 })
  const drag = useRef(null)
  const bump = (k, v) => setLog((l) => ({ ...l, [k]: v === undefined ? l[k] + 1 : v }))

  useEffect(() => {
    const onKey = (e) => setLog((l) => ({ ...l, keys: (l.keys + ' ' + e.key).trim().slice(-60) }))
    const onWheel = (e) => setLog((l) => ({ ...l, wheel: l.wheel + Math.round(e.deltaY) }))
    window.addEventListener('keydown', onKey)
    window.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('wheel', onWheel)
    }
  }, [])

  return (
    <main className="min-h-[200vh] bg-slate-900 text-slate-100 font-mono">
      <div
        id="box"
        onPointerDown={(e) => {
          drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y }
          e.currentTarget.setPointerCapture(e.pointerId)
          bump('down')
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          setPos({ x: e.clientX - drag.current.dx, y: e.clientY - drag.current.dy })
          bump('moves')
        }}
        onPointerUp={() => {
          drag.current = null
          bump('up')
        }}
        onClick={() => bump('click')}
        onDoubleClick={() => bump('dbl')}
        className="fixed flex h-32 w-32 cursor-grab select-none items-center justify-center rounded-2xl bg-cyan-400 text-slate-900 font-bold shadow-xl"
        style={{ left: pos.x, top: pos.y }}
      >
        drag me
      </div>
      <pre id="log" className="fixed right-8 top-8 rounded-xl bg-slate-800 p-6 text-sm leading-6">
        {JSON.stringify({ ...log, x: Math.round(pos.x), y: Math.round(pos.y), scrollY: typeof window !== 'undefined' ? window.scrollY : 0 }, null, 2)}
      </pre>
      <section id="far" className="absolute top-[150vh] left-8 rounded-xl bg-fuchsia-500 px-6 py-4 text-white">Far section</section>
    </main>
  )
}
