const FRUIT = [{ name: 'Apple', price: 2 }, { name: 'Banana', price: 1 }, { name: 'Cherry', price: 5 }]
const VEG = [{ name: 'Carrot', price: 1 }, { name: 'Leek', price: 3 }, { name: 'Potato', price: 2 }]
export default function Screen() {
  const [options, setOptions] = useState(['Pizza', 'Sushi', 'Tacos'])
  const [tab, setTab] = useState('fruit')
  const list = tab === 'fruit' ? FRUIT : VEG
  return (
    <main className="min-h-screen bg-white p-8 font-sans text-zinc-900 grid gap-8 md:grid-cols-2">
      <section className="rounded-2xl border p-5">
        <h2 className="font-semibold">Poll options</h2>
        <AnimatedPresenceList items={options} className="mt-3 space-y-2">
          {(o, i) => (
            <div className="flex gap-2">
              <input id={'opt' + i} value={o} onChange={(e) => { const v = e.target.value; setOptions((xs) => xs.map((x, j) => (j === i ? v : x))) }} className="flex-1 rounded border px-2 py-1" />
              <button aria-label="Remove option" onClick={() => setOptions((xs) => xs.filter((_, j) => j !== i))}>✕</button>
            </div>
          )}
        </AnimatedPresenceList>
        <button id="addopt" onClick={() => setOptions((xs) => [...xs, 'Option ' + (xs.length + 1)])} className="mt-3 rounded bg-zinc-900 px-3 py-1 text-sm text-white">Add option</button>
      </section>
      <section className="rounded-2xl border p-5">
        <div className="flex gap-2">
          <button id="tf" onClick={() => setTab('fruit')} className="rounded bg-zinc-100 px-3 py-1 text-sm">Fruit</button>
          <button id="tv" onClick={() => setTab('veg')} className="rounded bg-zinc-100 px-3 py-1 text-sm">Vegetables</button>
        </div>
        <AnimatedPresenceList items={list} effect="slide" className="mt-3">
          {(x) => (
            <div className="flex justify-between rounded-lg bg-zinc-50 px-3 py-2"><span>{x.name}</span><span>{x.price} €</span></div>
          )}
        </AnimatedPresenceList>
      </section>
    </main>
  )
}
