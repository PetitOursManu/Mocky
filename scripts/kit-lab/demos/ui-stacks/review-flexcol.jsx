export default function Screen() {
  const [a, setA] = useState([1, 2, 3, 4].map((id) => ({ id, t: 'Row ' + id })))
  const [b, setB] = useState([1, 2, 3, 4].map((id) => ({ id, t: 'Row ' + id })))
  const row = (x, rm) => <div className="flex items-center justify-between rounded-lg border bg-zinc-50 px-3 py-2 text-sm">{x.t}<button data-k={rm + x.id} onClick={() => (rm === 'a' ? setA : setB)((xs) => xs.filter((y) => y.id !== x.id))}>x</button></div>
  return (
    <main className="min-h-screen bg-white p-10 font-sans flex gap-10">
      <div className="w-64"><p className="text-xs mb-2">flex flex-col gap-3</p>
        <AnimatedPresenceList items={a} className="flex flex-col gap-3">{(x) => row(x, 'a')}</AnimatedPresenceList><p id="below-a" className="mt-2 text-xs">below</p></div>
      <div className="w-64"><p className="text-xs mb-2">space-y-3</p>
        <AnimatedPresenceList items={b} className="space-y-3">{(x) => row(x, 'b')}</AnimatedPresenceList><p id="below-b" className="mt-2 text-xs">below</p></div>
    </main>
  )
}
