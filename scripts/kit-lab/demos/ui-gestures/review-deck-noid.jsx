// Review: items without id, and a model that removes the swiped item from state anyway.
export default function Screen() {
  const [cards, setCards] = useState([{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }, { name: 'E' }])
  const [log, setLog] = useState([])
  return (
    <main className="flex min-h-screen flex-col items-center gap-6 bg-white p-10 font-sans text-zinc-900">
      <AnimatedSwipeDeck items={cards} controls className="h-[300px] w-[240px]"
        onSwipe={(c, dir) => { setLog((l) => [...l, c.name + dir[0]]); setCards((cs) => cs.filter((x) => x !== c)) }}
        renderCard={(c) => <div className="flex h-full items-center justify-center text-6xl font-bold">{c.name}</div>} />
      <p id="log">{log.join(' ')}</p>
    </main>
  )
}
