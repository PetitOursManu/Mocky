export default function Screen() {
  const [todos, setTodos] = useState([
    { id: 1, text: 'Review project proposal', done: false },
    { id: 2, text: 'Schedule team meeting', done: false },
    { id: 3, text: 'Test new features', done: true },
    { id: 4, text: 'Update documentation', done: false },
  ])
  const [draft, setDraft] = useState('')
  const next = useRef(5)
  const add = (e) => {
    e.preventDefault()
    const text = draft.trim() || ['Write release notes', 'Call the printer', 'Book the venue', 'Send invoices'][next.current % 4]
    setTodos((t) => [{ id: next.current++, text, done: false }, ...t])
    setDraft('')
  }
  const remove = (id) => setTodos((t) => t.filter((x) => x.id !== id))
  const toggle = (id) => setTodos((t) => t.map((x) => (x.id === id ? { ...x, done: !x.done } : x)))
  return (
    <main className="min-h-screen bg-stone-100 text-stone-900 flex items-start justify-center pt-20 font-sans">
      <section className="w-[420px] rounded-3xl bg-white p-6 shadow-xl shadow-stone-300/50">
        <h1 className="text-xl font-semibold tracking-tight">Today</h1>
        <form onSubmit={add} className="mt-4 flex gap-2">
          <input id="draft" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a task…" className="flex-1 rounded-xl border border-stone-200 px-3 py-2 text-sm outline-none focus:border-stone-400" />
          <button id="add" className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white">Add</button>
        </form>
        <AnimatedPresenceList items={todos} effect="slide" gap={8} className="mt-5" empty={<p className="py-8 text-center text-sm text-stone-400">All done. Nice.</p>}>
          {(t) => (
            <div className="group flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 px-3 py-3">
              <button aria-label={t.done ? 'Mark as not done' : 'Mark as done'} onClick={() => toggle(t.id)} className={'grid h-5 w-5 place-items-center rounded-md border-2 ' + (t.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-stone-300')}>
                {t.done && <Icon.Check className="h-3 w-3" strokeWidth={3} />}
              </button>
              <span className={'flex-1 text-sm ' + (t.done ? 'text-stone-400 line-through' : '')}>{t.text}</span>
              <button data-del={t.id} aria-label="Delete" onClick={() => remove(t.id)} className="rounded-lg p-1 text-stone-400 hover:bg-stone-200 hover:text-stone-700"><Icon.X className="h-4 w-4" /></button>
            </div>
          )}
        </AnimatedPresenceList>
        <button id="shuffle" onClick={() => setTodos((t) => [...t].reverse())} className="mt-5 text-xs font-medium text-stone-500 underline">Reverse order</button>
      </section>
    </main>
  )
}
