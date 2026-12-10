const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'billing', label: 'Billing' },
  { id: 'team', label: 'Team' },
]

function Overview() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {[['Projects', '24'], ['Screens', '312'], ['Exports', '1,204']].map(([k, v]) => (
        <div key={k} className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">{k}</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{v}</p>
        </div>
      ))}
    </div>
  )
}
function Billing() {
  const [annual, setAnnual] = useState(true)
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-900">Pro plan</h3>
        <button id="annual" onClick={() => setAnnual((a) => !a)} className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">{annual ? 'Annual' : 'Monthly'}</button>
      </div>
      <p className="mt-4 text-4xl font-bold text-slate-900">{annual ? '€190' : '€19'}<span className="text-base font-normal text-slate-500">{annual ? '/year' : '/month'}</span></p>
      <p className="mt-2 text-sm text-slate-500">Next invoice on 1 January.</p>
    </div>
  )
}
function Team() {
  return (
    <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
      {['Ada Lovelace', 'Grace Hopper', 'Alan Turing', 'Katherine Johnson'].map((n) => (
        <li key={n} className="flex items-center gap-3 p-4">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">{n[0]}</span>
          <span className="font-medium text-slate-800">{n}</span>
          <span className="ml-auto text-sm text-slate-400">Editor</span>
        </li>
      ))}
    </ul>
  )
}

export default function Screen() {
  const [tab, setTab] = useState('overview')
  const prev = useRef(0)
  const idx = TABS.findIndex((t) => t.id === tab)
  const back = idx < prev.current
  useEffect(() => { prev.current = idx }, [idx])
  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 px-6 py-4 backdrop-blur">
        <p className="font-semibold text-slate-900">Acme Console</p>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-10">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Workspace</h1>
        <div role="tablist" className="mt-6 flex gap-1 rounded-xl bg-slate-200/70 p-1">
          {TABS.map((t) => (
            <button key={t.id} id={'tab-' + t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={'flex-1 rounded-lg px-4 py-2 text-sm font-medium ' + (tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600')}>{t.label}</button>
          ))}
        </div>
        <AnimatedCurtain id="area" on={tab} variant="wipe" direction={back ? 'left' : 'right'} color="#4f46e5" className="mt-6 rounded-3xl bg-slate-100 p-6" role="tabpanel">
          {tab === 'overview' ? <Overview /> : tab === 'billing' ? <Billing /> : <Team />}
        </AnimatedCurtain>
      </main>
    </div>
  )
}
