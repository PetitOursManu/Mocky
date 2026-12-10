const PAGES = [
  { k: 'Overview', t: 'Revenue is up 12%.', b: 'Three regions grew, one stalled. Details per region below.' },
  { k: 'Billing', t: 'Next invoice: 2 Jan.', b: 'Card ending 4242. You can change it at any time.' },
  { k: 'Team', t: 'Seven seats used.', b: 'Invite more people or remove inactive ones.' },
]
export default function Screen() {
  const [tab, setTab] = useState(0)
  const [show, setShow] = useState(true)
  const [n, setN] = useState(0)
  const p = PAGES[tab]
  return (
    <main className="min-h-screen bg-zinc-950 px-10 py-8 font-sans text-zinc-100">
      <div className="flex gap-2" role="tablist">
        {PAGES.map((x, i) => (
          <button key={x.k} id={'t-' + i} role="tab" aria-selected={i === tab} onClick={() => setTab(i)} className={'rounded-lg px-4 py-2 text-sm font-semibold ' + (i === tab ? 'bg-lime-400 text-zinc-950' : 'bg-zinc-800 text-zinc-300')}>{x.k}</button>
        ))}
        <button id="toggle" onClick={() => setShow((s) => !s)} className="ml-auto rounded-lg bg-zinc-800 px-4 py-2 text-sm">toggle</button>
        <button id="tick" onClick={() => setN((v) => v + 1)} className="rounded-lg bg-zinc-800 px-4 py-2 text-sm">tick {n}</button>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-6">
        {show ? (
          <AnimatedCurtain on={tab} variant="blinds" className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8 shadow-xl" id="a1">
            <p className="text-xs uppercase tracking-widest text-zinc-400">{p.k} · default colour</p>
            <h2 className="mt-3 text-3xl font-bold">{p.t}</h2>
            <p className="mt-3 text-zinc-400">{p.b}</p>
            <button className="mt-5 rounded-md bg-zinc-100 px-3 py-1.5 text-sm text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-lime-400">Inner action</button>
          </AnimatedCurtain>
        ) : <div id="gone" className="p-8">unmounted</div>}
        <AnimatedCurtain on={tab} variant="wipe" color="indigo-600" className="rounded-2xl bg-zinc-900 p-8" id="a2">
          <p className="text-xs uppercase tracking-widest text-zinc-400">{p.k} · color="indigo-600"</p>
          <h2 className="mt-3 text-3xl font-bold">{p.t}</h2>
          <p className="mt-3 text-zinc-400">{p.b}</p>
        </AnimatedCurtain>
        <AnimatedCurtain on={[tab]} variant="fade" color="#a3e635" className="rounded-2xl bg-zinc-900 p-8" id="a3">
          <p className="text-xs uppercase tracking-widest text-zinc-400">on=[tab] (new array every render)</p>
          <h2 className="mt-3 text-3xl font-bold">{p.t}</h2>
        </AnimatedCurtain>
      </div>
    </main>
  )
}
