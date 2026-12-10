// Review r3: an endless deck. Items have ids; onSwipe removes the thrown item and
// appends a fresh profile, so the list keeps its length.
let next = 6
export default function Screen() {
  const [people, setPeople] = useState([1, 2, 3, 4, 5].map((n) => ({ id: 'p' + n, label: 'P' + n })))
  const [seen, setSeen] = useState([])
  return (
    <main className="flex min-h-screen flex-col items-center gap-6 bg-zinc-100 p-10 font-sans text-zinc-900">
      <AnimatedSwipeDeck items={people} controls
        onSwipe={(p, dir) => { setSeen((s) => s.concat(p.label)); setPeople((ps) => ps.filter((x) => x.id !== p.id).concat({ id: 'p' + next, label: 'P' + next++ })) }}
        renderCard={(p) => <div className="flex h-full items-center justify-center text-6xl font-bold">{p.label}</div>}
        className="h-80 w-64" />
      <p id="log">{seen.join(' ')}</p>
      <p id="list">{people.map((p) => p.label).join(' ')}</p>
    </main>
  )
}
