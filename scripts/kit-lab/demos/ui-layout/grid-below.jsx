const SWATCHES = [
  { id: 1, name: 'Muted', hex: '#9ca3a0', kind: 'neutral' }, { id: 2, name: 'Rind', hex: '#45c486', kind: 'fruit' },
  { id: 3, name: 'Ink', hex: '#0a0a0a', kind: 'neutral' }, { id: 4, name: 'Blackcurrant', hex: '#a877f0', kind: 'fruit' },
  { id: 5, name: 'Watermelon', hex: '#ff5a45', kind: 'fruit' }, { id: 6, name: 'Paper', hex: '#fbfbf6', kind: 'neutral' },
  { id: 7, name: 'Dragon fruit', hex: '#ff7bca', kind: 'fruit' }, { id: 8, name: 'Blueberry', hex: '#3197fa', kind: 'fruit' },
  { id: 9, name: 'Lemon', hex: '#fed800', kind: 'fruit' },
]
export default function Screen() {
  const [filter, setFilter] = useState('all')
  const [list, setList] = useState(SWATCHES)
  const shown = list.filter((s) => filter === 'all' || s.kind === filter)
  const shuffle = () => setList((l) => [...l].sort(() => Math.random() - 0.5))
  const big = (s) => s.id === 5
  return (
    <main className="min-h-screen bg-black px-10 py-8 font-sans text-white">
      <div className="mb-5 flex gap-2">
        {['all', 'fruit', 'neutral'].map((f) => (
          <button key={f} id={'f-' + f} onClick={() => setFilter(f)} className={'rounded-full px-4 py-1.5 text-sm ' + (filter === f ? 'bg-white text-black' : 'bg-white/10')}>{f}</button>
        ))}
        <button id="shuffle" onClick={shuffle} className="rounded-full bg-white/10 px-4 py-1.5 text-sm">Shuffle</button>
        <button id="reverse" onClick={() => setList((l) => [...l].reverse())} className="rounded-full bg-white/10 px-4 py-1.5 text-sm">Reverse</button>
      </div>
      <AnimatedLayoutGrid className="grid w-[600px] grid-cols-3 gap-2" itemClassName={undefined}>
        {shown.map((s) => (
          <div key={s.id} className="flex h-[150px] flex-col justify-between rounded-md p-3" style={{ background: s.hex, color: ['Paper', 'Lemon', 'Muted', 'Dragon fruit'].includes(s.name) ? '#111' : '#fff' }}>
            <span className="font-mono text-xs opacity-70">{String(s.id).padStart(2, '0')}</span>
            <span className="text-lg">{s.name}</span>
          </div>
        ))}
      </AnimatedLayoutGrid>
      <section id="below" className="mt-6 w-[600px] rounded-2xl bg-zinc-900 p-6 text-zinc-300">Content below the grid: it follows the grid as it grows and shrinks.</section>
    </main>
  )
}
