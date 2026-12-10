export default function Screen() {
  const [tab, setTab] = useState(0)
  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      <header className="sticky top-0 z-30 flex gap-2 border-b bg-white/95 px-8 py-4">
        {['One', 'Two'].map((x, i) => (
          <button key={x} id={'t-' + i} onClick={() => setTab(i)} className={'rounded-md px-4 py-2 text-sm font-semibold ' + (i === tab ? 'bg-slate-900 text-white' : 'bg-slate-100')}>{x}</button>
        ))}
        <span className="ml-auto self-center text-sm text-slate-500">Sticky header z-30</span>
      </header>
      <div className="h-40" />
      <AnimatedCurtain on={tab} variant="doors" color="#f97316" className="mx-8 rounded-2xl bg-slate-50 p-10" id="area">
        <h1 className="text-6xl font-bold">Panel {tab + 1}</h1>
        <p className="mt-4 h-[900px] text-slate-500">Tall content.</p>
      </AnimatedCurtain>
    </div>
  )
}
