export default function Screen() {
  const [page, setPage] = useState('home')
  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      <header className="flex h-48 items-end gap-3 bg-slate-100 px-10 pb-6">
        {['home', 'shop', 'about'].map((k) => (
          <button key={k} id={'p-' + k} onClick={() => setPage(k)} className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white">{k}</button>
        ))}
      </header>
      <AnimatedCurtain on={page} fullscreen variant="iris-click" color="#2563eb" className="px-10 py-16">
        <h1 className="text-7xl font-bold">{page}</h1>
        <p className="mt-6 h-[1400px] text-xl text-slate-500">Long page so it scrolls.</p>
      </AnimatedCurtain>
    </div>
  )
}
