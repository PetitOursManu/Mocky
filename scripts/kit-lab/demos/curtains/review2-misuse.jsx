const STEPS = ['Your details', 'Delivery', 'Payment']
export default function Screen() {
  const [s, setS] = useState(0)
  const [t, setT] = useState(0)
  const [log, setLog] = useState([])
  const [name, setName] = useState('')
  return (
    <main className="min-h-screen bg-slate-900 p-8 font-sans text-slate-100">
      <div className="flex gap-2">
        {['One', 'Two', 'Three'].map((x, i) => (
          <button key={x} id={'t' + i} onClick={() => setT(i)} className={'rounded-md px-3 py-1.5 text-sm ' + (i === t ? 'bg-amber-400 text-slate-900' : 'bg-slate-800')}>{x}</button>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-6">
        <AnimatedCurtain id="ms" on={t} variant="pixels" duration={800} color="#f59e0b" className="rounded-2xl bg-slate-800 p-6">
          <p className="text-xs uppercase tracking-widest text-slate-400">duration=800 (ms by mistake)</p>
          <h2 className="mt-2 text-3xl font-bold">Panel {t + 1}</h2>
        </AnimatedCurtain>
        <AnimatedCurtain id="bd" on={t} variant="doors" color="#38bdf8" className="rounded-3xl border-8 border-sky-200 bg-slate-800 p-6">
          <p className="text-xs uppercase tracking-widest text-slate-400">border-8 rounded-3xl, doors</p>
          <h2 className="mt-2 text-3xl font-bold">Panel {t + 1}</h2>
        </AnimatedCurtain>
      </div>
      <AnimatedCurtain id="wiz" on={s} variant="stagger-wipe" color="#a78bfa" className="mt-6 rounded-2xl bg-slate-800 p-6">
        <form onSubmit={(e) => { e.preventDefault(); setLog((l) => l.concat('submit ' + s)); setS((v) => Math.min(2, v + 1)) }}>
          <p className="text-xs uppercase tracking-widest text-slate-400">Step {s + 1} of 3</p>
          <h2 className="mt-2 text-2xl font-bold">{STEPS[s]}</h2>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="mt-4 w-full rounded-md bg-slate-900 px-3 py-2 text-slate-100" />
          <div className="mt-4 flex gap-2">
            <button type="button" id="prev" onClick={() => setS((v) => Math.max(0, v - 1))} className="rounded-md bg-slate-700 px-4 py-2">Back</button>
            <button type="submit" id="next" className="rounded-md bg-violet-400 px-4 py-2 text-slate-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-white">Next</button>
          </div>
        </form>
      </AnimatedCurtain>
      <p id="log" className="mt-4 text-sm text-slate-400">{log.join(' | ')} | name={name}</p>
    </main>
  )
}
