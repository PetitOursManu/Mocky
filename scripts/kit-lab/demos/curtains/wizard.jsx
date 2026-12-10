const STEPS = [
  { title: 'Your trip', fields: ['From', 'To'] },
  { title: 'Travellers', fields: ['Adults', 'Children'] },
  { title: 'Payment', fields: ['Card number', 'Name on card'] },
]

export default function Screen() {
  const [step, setStep] = useState(0)
  const [back, setBack] = useState(false)
  const go = (n) => { setBack(n < step); setStep(n) }
  const s = STEPS[step]
  return (
    <main className="min-h-screen bg-zinc-950 px-16 py-14 font-sans text-zinc-100">
      <p className="text-sm uppercase tracking-[0.25em] text-lime-300">Step {step + 1} of 3</p>
      <AnimatedCurtain on={step} variant="stagger-wipe" direction={back ? 'down' : 'up'} color="#bef264" id="area" className="mt-6 max-w-2xl rounded-3xl border border-zinc-800 bg-zinc-900 p-10">
        <h1 className="text-5xl font-semibold tracking-tight">{s.title}</h1>
        <div className="mt-8 space-y-4">
          {s.fields.map((f) => (
            <label key={f} className="block">
              <span className="text-sm text-zinc-400">{f}</span>
              <input className="mt-1 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-zinc-100" />
            </label>
          ))}
        </div>
        <div className="mt-10 flex justify-between">
          <button id="prev" disabled={step === 0} onClick={() => go(step - 1)} className="rounded-xl px-5 py-3 text-zinc-300 disabled:opacity-30">Back</button>
          <button id="next" onClick={() => go(Math.min(2, step + 1))} className="rounded-xl bg-lime-300 px-6 py-3 font-semibold text-zinc-950">{step === 2 ? 'Pay 420 €' : 'Continue'}</button>
        </div>
      </AnimatedCurtain>
    </main>
  )
}
