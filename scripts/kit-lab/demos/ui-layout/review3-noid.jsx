export default function Screen() {
  const [tasks, setTasks] = useState([{ title: 'Write brief' }, { title: 'Design hero' }, { title: 'Review copy' }, { title: 'Ship it' }])
  return (
    <main className="min-h-screen bg-zinc-50 p-10 font-sans text-zinc-900">
      <h1 className="mb-4 text-xl font-semibold">Priorities</h1>
      <AnimatedReorder items={tasks} onReorder={setTasks} label="Priorities" className="flex w-96 flex-col gap-2" itemClassName="rounded-xl bg-white p-4 shadow-sm">
        {(t) => <span>{t.title}</span>}
      </AnimatedReorder>
      <p id="order" className="mt-4 text-sm">{tasks.map((t) => t.title).join(' / ')}</p>
    </main>
  )
}
