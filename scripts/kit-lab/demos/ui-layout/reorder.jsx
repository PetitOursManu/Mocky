export default function Screen() {
  const [tasks, setTasks] = useState([
    { id: 'a', title: 'Write the brief', tall: false }, { id: 'b', title: 'Sketch three directions', tall: true },
    { id: 'c', title: 'Review with the client' }, { id: 'd', title: 'Polish the chosen one' }, { id: 'e', title: 'Ship it' },
  ])
  return (
    <main className="min-h-screen bg-zinc-100 px-10 py-8 font-sans text-zinc-900">
      <div className="flex gap-12">
        <div className="w-80">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-500">Priorities</h2>
          <AnimatedReorder items={tasks} onReorder={setTasks} label="Priorities" className="flex flex-col gap-2" itemClassName="rounded-xl bg-white px-4 py-3 shadow-sm">
            {(t) => <div className={t.tall ? 'py-4' : ''}><p className="font-medium">{t.title}</p>{t.tall && <p className="text-sm text-zinc-500">A taller card, to prove the list re-stacks.</p>}</div>}
          </AnimatedReorder>
          <p id="order" className="mt-4 text-xs text-zinc-500">{tasks.map((t) => t.id).join(' ')}</p>
        </div>
        <div className="w-[340px]">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-500">Tiles</h2>
          <AnimatedReorder layout="grid" items={['🍎', '🍋', '🍇', '🥝', '🍑', '🍒']} className="grid grid-cols-3 gap-3" itemClassName="grid h-24 place-items-center rounded-2xl bg-white text-4xl shadow-sm" />
        </div>
        <div className="w-60">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-500">Default look + handle</h2>
          <AnimatedReorder items={['Tomato', 'Cucumber', 'Mustard', 'Chicken']}>
            {(x) => <div className="flex items-center justify-between"><span>{x}</span><span data-reorder-handle className="px-1 text-zinc-400">⋮⋮</span></div>}
          </AnimatedReorder>
        </div>
      </div>
    </main>
  )
}
