export default function Screen() {
  const [v, setV] = React.useState(19)
  return (
    <main className="bg-white text-slate-900 p-6 font-sans">
      <div id="card" className="h-40 overflow-auto rounded-xl border p-4">
        <p className="text-6xl font-bold">Total <AnimatedOdometer value={v} /></p>
      </div>
      <p className="mt-4 text-4xl" id="plain">Short page. <AnimatedOdometer value={v * 3} /></p>
      <button id="b" onClick={() => setV(v + 7)} className="mt-2 rounded border px-3">+7</button>
    </main>
  )
}
