const STEPS = ['Account', 'Workspace', 'Invite']
export default function Screen() {
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState('right')
  const [email, setEmail] = useState('')
  const [ws, setWs] = useState('')
  const [count, setCount] = useState(0)
  const go = (n) => { setDir(n < step ? 'left' : 'right'); setStep(n) }
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-950 p-6 font-sans text-neutral-100">
      <div className="w-full max-w-lg">
        <ol className="mb-6 flex gap-2 text-xs uppercase tracking-widest text-neutral-500">
          {STEPS.map((s, i) => <li key={s} className={i === step ? 'text-emerald-400' : ''}>{i + 1}. {s}</li>)}
        </ol>
        <AnimatedCurtain id="area" on={step} variant="iris-click" direction={dir} color="#34d399" className="rounded-3xl border border-neutral-800 bg-neutral-900 p-8">
          {step === 0 && (
            <form onSubmit={(e) => { e.preventDefault(); go(1) }}>
              <h1 className="text-3xl font-semibold">Create your account</h1>
              <label className="mt-6 block text-sm text-neutral-400">Email
                <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-neutral-100" />
              </label>
              <button id="next0" type="submit" className="mt-6 w-full rounded-xl bg-emerald-400 py-3 font-semibold text-neutral-950">Continue</button>
            </form>
          )}
          {step === 1 && (
            <div>
              <h1 className="text-3xl font-semibold">Name your workspace</h1>
              <input id="ws" value={ws} onChange={(e) => setWs(e.target.value)} placeholder="acme" className="mt-6 w-full rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-3 text-neutral-100" />
              <p className="mt-3 text-sm text-neutral-500">Clicks in this step: <span id="count">{count}</span></p>
              <div className="mt-6 flex gap-3">
                <button id="back1" onClick={() => go(0)} className="flex-1 rounded-xl border border-neutral-700 py-3">Back</button>
                <button id="bump" onClick={() => setCount((c) => c + 1)} className="rounded-xl border border-neutral-700 px-4 py-3">+1</button>
                <button id="next1" onClick={() => go(2)} className="flex-1 rounded-xl bg-emerald-400 py-3 font-semibold text-neutral-950">Continue</button>
              </div>
            </div>
          )}
          {step === 2 && (
            <div>
              <h1 className="text-3xl font-semibold">Invite your team</h1>
              <p className="mt-4 text-neutral-400">{email || 'you'} · {ws || 'workspace'}</p>
              <button id="back2" onClick={() => go(1)} className="mt-6 w-full rounded-xl border border-neutral-700 py-3">Back</button>
            </div>
          )}
        </AnimatedCurtain>
      </div>
    </div>
  )
}
