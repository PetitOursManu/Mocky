export default function Screen() {
  const [items, setItems] = useState([1,2,3,4,5,6].map((n) => ({ id: n, name: 'Item number ' + n, feat: false })))
  const [show, setShow] = useState(true)
  const feat = () => setItems((l) => l.map((x) => x.id === 2 ? { ...x, feat: !x.feat } : x))
  const add = () => setItems((l) => [{ id: Date.now() % 100000, name: 'New one', feat: false }, ...l])
  const rm = () => setItems((l) => l.slice(1))
  return (
    <main className="min-h-screen bg-zinc-50 p-8 font-sans text-zinc-900">
      <div className="mb-4 flex gap-2">
        <button id="feat" onClick={feat} className="rounded bg-zinc-200 px-3 py-1">feature 2</button>
        <button id="add" onClick={add} className="rounded bg-zinc-200 px-3 py-1">add</button>
        <button id="rm" onClick={rm} className="rounded bg-zinc-200 px-3 py-1">remove first</button>
        <button id="toggle" onClick={() => setShow(!show)} className="rounded bg-zinc-200 px-3 py-1">toggle</button>
      </div>
      {show && <AnimatedLayoutGrid className="grid w-[720px] grid-cols-3 gap-4" itemClassName={(it) => it && it.feat ? 'col-span-2' : ''} items={items} itemKey="id">
        {(it) => <div className="h-28 rounded-2xl bg-white p-4 shadow"><p className="text-lg font-semibold">{it.name}</p><p className="text-sm text-zinc-500">Some caption text here</p></div>}
      </AnimatedLayoutGrid>}
      <p className="mt-6 rounded bg-zinc-200 p-4">Content below the grid</p>
    </main>
  )
}
