const PROJECTS = [
  { title: 'Fern study', category: 'Nature', color: '#3f7d4e' },
  { title: 'Bridge at dusk', category: 'City', color: '#334155' },
  { title: 'Lake mist', category: 'Nature', color: '#4b8aa6' },
  { title: 'Tower lights', category: 'City', color: '#7c3aed' },
  { title: 'Moss carpet', category: 'Nature', color: '#65a30d' },
  { title: 'Night market', category: 'City', color: '#be123c' },
]
export default function Screen() {
  const [cat, setCat] = useState('All')
  const shown = PROJECTS.map((p) => ({ ...p })).filter((p) => cat === 'All' || p.category === cat)
  return (
    <main className="min-h-screen bg-stone-50 px-6 py-8 font-sans text-stone-900 md:px-12">
      <h1 className="mb-4 text-3xl font-semibold">Portfolio</h1>
      <div className="mb-6 flex gap-2">
        {['All', 'Nature', 'City'].map((c) => (
          <button key={c} id={'f-' + c} onClick={() => setCat(c)} className={'rounded-full px-4 py-1.5 text-sm ' + (cat === c ? 'bg-stone-900 text-white' : 'bg-stone-200')}>{c}</button>
        ))}
      </div>
      <AnimatedLayoutGrid items={shown} className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {(p) => (
          <div className="flex h-40 flex-col justify-end rounded-2xl p-4 text-white" style={{ background: p.color }}>
            <span className="text-xs uppercase tracking-wide opacity-80">{p.category}</span>
            <span className="text-lg font-medium">{p.title}</span>
          </div>
        )}
      </AnimatedLayoutGrid>
    </main>
  )
}
