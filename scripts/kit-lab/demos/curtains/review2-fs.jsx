const PAGES = ['home', 'work', 'about']
export default function Screen() {
  const [page, setPage] = useState('home')
  const [mode, setMode] = useState('z10')
  const wrap = mode === 'z10' ? 'relative z-10' : mode === 'blur' ? 'backdrop-blur-sm' : ''
  return (
    <div className="min-h-screen bg-white font-sans text-neutral-900">
      <header className="sticky top-0 z-50 flex items-center gap-3 border-b bg-white/90 px-8 py-4">
        <strong>Atelier</strong>
        {PAGES.map((p) => (
          <button key={p} id={'p-' + p} onClick={() => setPage(p)} className={'rounded px-3 py-1 text-sm ' + (p === page ? 'bg-neutral-900 text-white' : 'bg-neutral-100')}>{p}</button>
        ))}
        <span className="ml-auto text-xs">mode:</span>
        {['z10', 'blur', 'none'].map((m) => (
          <button key={m} id={'m-' + m} onClick={() => setMode(m)} className="rounded bg-neutral-100 px-2 py-1 text-xs">{m}</button>
        ))}
      </header>
      <main key={mode} className={wrap}>
        <AnimatedCurtain on={page} fullscreen variant="wipe" color="#e11d48" className="px-8 py-10">
          <h1 className="text-6xl font-bold capitalize">{page}</h1>
          {Array.from({ length: 12 }).map((_, i) => (
            <p key={i} className="mt-6 max-w-2xl text-lg text-neutral-600">{page} paragraph {i + 1}. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.</p>
          ))}
        </AnimatedCurtain>
      </main>
    </div>
  )
}
