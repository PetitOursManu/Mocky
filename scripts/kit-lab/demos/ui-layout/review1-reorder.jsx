export default function Screen() {
  const [show, setShow] = useState(true)
  const [items, setItems] = useState(['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'])
  const [n, setN] = useState(0)
  useEffect(() => { const t = setInterval(() => setN((x) => x + 1), 150); return () => clearInterval(t) }, [])
  return (
    <main className="min-h-screen bg-zinc-900 p-8 font-sans text-zinc-100">
      <button id="toggle" onClick={() => setShow((v) => !v)} className="mb-4 rounded bg-zinc-700 px-3 py-1">toggle</button>
      <span id="tick" className="ml-3 text-xs">{n}</span>
      <div className="flex gap-10">
        <div id="scroller" className="h-64 w-72 overflow-y-auto rounded-xl border border-zinc-700 p-2">
          {show && <AnimatedReorder items={items} onReorder={setItems} label="Inner" />}
        </div>
        <div className="w-72">
          <AnimatedReorder items={['Alpha', 'Beta', 'Gamma', 'Delta']} label="Literal" itemClassName={(x, i) => 'rounded-lg bg-zinc-800 px-4 py-3 ' + (i === 0 ? 'ring-2 ring-lime-400' : '')} />
        </div>
        <AnimatedReorder layout="row" items={['A', 'B', 'C', 'D']} className="flex gap-2" itemClassName="grid h-14 w-14 place-items-center rounded-xl bg-zinc-700" />
      </div>
      <p id="order" className="mt-4 text-xs">{items.join(' ')}</p>
    </main>
  )
}
