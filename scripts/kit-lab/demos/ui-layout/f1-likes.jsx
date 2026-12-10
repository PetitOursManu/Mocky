export default function Screen() {
  const [cards, setCards] = useState([{ name: 'Fern', liked: false }, { name: 'Moss', liked: false }, { name: 'Ivy', liked: false }])
  const like = (c) => setCards((xs) => xs.map((x) => (x === c ? { ...x, liked: !x.liked } : x)))
  return (
    <main className="min-h-screen bg-white p-10 font-sans">
      <AnimatedLayoutGrid items={cards} className="grid w-[36rem] grid-cols-3 gap-4">
        {(c) => (
          <div className="rounded-2xl bg-emerald-50 p-4">
            <p className="font-medium">{c.name}</p>
            <button id={'like-' + c.name} className="mt-2 rounded-full bg-white px-3 py-1 text-sm" onClick={() => like(c)}>{c.liked ? '♥ Liked' : '♡ Like'}</button>
          </div>
        )}
      </AnimatedLayoutGrid>
    </main>
  )
}
