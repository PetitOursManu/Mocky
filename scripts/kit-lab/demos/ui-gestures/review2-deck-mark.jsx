// Review r2: items without id, and onSwipe MARKS the item (a status) instead of removing it.
export default function Screen() {
  const [people, setPeople] = useState([{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }])
  return (
    <main className="flex min-h-screen flex-col items-center gap-6 bg-zinc-100 p-10 font-sans text-zinc-900">
      <AnimatedSwipeDeck items={people} controls
        onSwipe={(p, dir) => setPeople((ps) => ps.map((x) => (x.name === p.name ? { ...x, verdict: dir } : x)))}
        renderCard={(p) => <div className="flex h-full items-center justify-center text-6xl font-bold">{p.name}</div>}
        className="h-80 w-64" />
      <p id="log">{people.map((p) => p.name + (p.verdict ? ':' + p.verdict[0] : '')).join(' ')}</p>
    </main>
  )
}
