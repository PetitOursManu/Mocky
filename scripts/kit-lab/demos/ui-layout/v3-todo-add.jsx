export default function Screen() {
  const [tasks, setTasks] = useState([
    { title: 'Write brief', done: false },
    { title: 'Ship it', done: false },
  ])
  const add = () => setTasks((xs) => [...xs, { title: '', done: false }])
  const remove = (t) => setTasks((xs) => xs.filter((x) => x !== t))
  const rename = (t, v) => setTasks((xs) => xs.map((x) => (x === t ? { ...x, title: v } : x)))
  return (
    <main className="min-h-screen bg-white p-10 font-sans text-zinc-900">
      <h1 className="mb-4 text-xl font-semibold">Groceries</h1>
      <AnimatedReorder items={tasks} onReorder={setTasks} label="Tasks" className="flex w-[28rem] flex-col gap-2" itemClassName="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3">
        {(t) => (
          <>
            <input className="flex-1 rounded border border-zinc-200 px-2 py-1" placeholder="New item" value={t.title} onChange={(e) => rename(t, e.target.value)} />
            <button type="button" className="rounded px-2 text-sm text-red-600" onClick={() => remove(t)}>Delete</button>
          </>
        )}
      </AnimatedReorder>
      <button id="add" type="button" onClick={add} className="mt-4 rounded-lg bg-zinc-900 px-4 py-2 text-white">Add item</button>
    </main>
  )
}
