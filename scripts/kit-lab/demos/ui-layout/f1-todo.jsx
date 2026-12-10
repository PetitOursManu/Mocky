export default function Screen() {
  const [tasks, setTasks] = useState([
    { title: 'Write brief', done: false },
    { title: 'Design hero', done: false },
    { title: 'Review copy', done: true },
    { title: 'Ship it', done: false },
  ])
  const toggle = (t) => setTasks((xs) => xs.map((x) => (x === t ? { ...x, done: !x.done } : x)))
  const rename = (t, v) => setTasks((xs) => xs.map((x) => (x === t ? { ...x, title: v } : x)))
  return (
    <main className="min-h-screen bg-white p-10 font-sans text-zinc-900">
      <h1 className="mb-4 text-xl font-semibold">Sprint board</h1>
      <AnimatedReorder items={tasks} onReorder={setTasks} label="Tasks" className="flex w-[28rem] flex-col gap-2" itemClassName="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3">
        {(t) => (
          <>
            <input type="checkbox" className="h-5 w-5" checked={t.done} onChange={() => toggle(t)} aria-label={'Done: ' + t.title} />
            <input className="flex-1 rounded border border-transparent px-2 py-1 focus:border-zinc-300" value={t.title} onChange={(e) => rename(t, e.target.value)} />
          </>
        )}
      </AnimatedReorder>
      <p className="mt-4 text-sm">active: <span id="act">-</span></p>
      <p id="order" className="mt-2 text-sm">{tasks.map((t) => t.title + (t.done ? ' ✓' : '')).join(' / ')}</p>
    </main>
  )
}
