export default function Screen() {
  const [state, setState] = React.useState('idle')
  const [count, setCount] = React.useState(0)
  const [done, setDone] = React.useState('')
  const wait = (ms, fail) => new Promise((res, rej) => setTimeout(fail ? rej : res, ms))
  return (
    <main className="min-h-screen bg-neutral-950 text-white px-14 py-10 font-sans">
      <div className="flex items-start justify-between">
        <p className="text-xs uppercase tracking-[0.25em] text-neutral-400">ui-feedback · buttons</p>
        <button id="cart" className="relative grid h-12 w-12 place-items-center rounded-xl border border-white/15 bg-white/5">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 4h2.2l2 10a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.78L19.6 8H6.1"/><circle cx="9" cy="19" r="1.3"/><circle cx="16.5" cy="19" r="1.3"/></svg>
          <span id="count" className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-lime-300 px-1 text-[11px] font-bold text-black">{count}</span>
        </button>
      </div>

      <div className="mt-10 grid grid-cols-3 gap-x-12 gap-y-12">
        <section>
          <h2 className="mb-4 text-sm text-neutral-400">Async onClick (resolves)</h2>
          <AnimatedStatusButton id="async" className="bg-white text-black border-white" onClick={() => wait(1200)} labels={{ loading: 'Saving', success: 'Saved' }}>Save changes</AnimatedStatusButton>
        </section>
        <section>
          <h2 className="mb-4 text-sm text-neutral-400">Async onClick (rejects)</h2>
          <AnimatedStatusButton id="fail" className="bg-lime-300 text-black border-lime-300" onClick={() => wait(900, true)} labels={{ loading: 'Sending', error: 'Try again' }}>Send</AnimatedStatusButton>
        </section>
        <section>
          <h2 className="mb-4 text-sm text-neutral-400">Copy</h2>
          <AnimatedStatusButton id="copy" copy="npm install mocky" className="font-mono text-sm">npm install mocky</AnimatedStatusButton>
        </section>
        <section>
          <h2 className="mb-4 text-sm text-neutral-400">Controlled state</h2>
          <div className="flex items-center gap-3">
            <AnimatedStatusButton id="ctl" state={state} className="bg-indigo-500 text-white border-indigo-400">Subscribe</AnimatedStatusButton>
            {['idle','loading','success','error'].map(s => <button key={s} id={'set-' + s} onClick={() => setState(s)} className="rounded-md border border-white/15 px-2 py-1 text-xs text-neutral-300">{s}</button>)}
          </div>
        </section>
        <section>
          <h2 className="mb-4 text-sm text-neutral-400">Hold to confirm</h2>
          <AnimatedHoldButton id="hold" duration={1000} fillClassName="bg-rose-500" confirmedLabel="Deleted" onConfirm={() => setDone('confirmed')} className="border-rose-400/60">Hold to delete</AnimatedHoldButton>
          <p id="hold-out" className="mt-2 text-xs text-neutral-500">{done || 'not confirmed'}</p>
        </section>
        <section>
          <h2 className="mb-4 text-sm text-neutral-400">Rolling label</h2>
          <a id="roll" href="#" className="inline-flex rounded-full bg-white px-6 py-3 text-sm font-semibold text-black"><AnimatedRollingLabel>Start your project</AnimatedRollingLabel></a>
        </section>
      </div>

      <section className="mt-14 flex items-center gap-10">
        <div className="grid h-40 w-40 place-items-center rounded-2xl border border-white/10 bg-gradient-to-br from-fuchsia-500 to-orange-400 text-6xl" id="photo">👟</div>
        <div>
          <p className="font-semibold">Campus 00s <span className="text-lime-300">£128</span></p>
          <div className="mt-3"><AnimatedCartButton id="add" target="#cart" source="#photo" onAdd={() => setCount(c => c + 1)} className="rounded-md bg-lime-300 text-black border-lime-300 uppercase tracking-widest text-xs">Add to basket</AnimatedCartButton></div>
        </div>
      </section>
    </main>
  )
}
