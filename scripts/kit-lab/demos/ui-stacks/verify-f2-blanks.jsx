export default function Screen() {
  const [options, setOptions] = useState(['Yes'])
  return (
    <main className="min-h-screen bg-white p-8 font-sans text-zinc-900">
      <section className="max-w-md rounded-2xl border p-5">
        <h2 className="font-semibold">Poll options</h2>
        <AnimatedPresenceList items={options} className="mt-3 space-y-2">
          {(o, i) => (
            <div className="flex gap-2">
              <input id={'opt' + i} value={o} placeholder="New option" onChange={(e) => { const v = e.target.value; setOptions((xs) => xs.map((x, j) => (j === i ? v : x))) }} className="flex-1 rounded border px-2 py-1" />
              <button aria-label="Remove option" onClick={() => setOptions((xs) => xs.filter((_, j) => j !== i))}>✕</button>
            </div>
          )}
        </AnimatedPresenceList>
        <button id="addopt" onClick={() => setOptions((xs) => [...xs, ''])} className="mt-3 rounded bg-zinc-900 px-3 py-1 text-sm text-white">Add option</button>
      </section>
    </main>
  )
}
