export default function Screen() {
  const [tasks, setTasks] = useState([
    { text: 'Buy milk', done: false },
    { text: 'Call mom', done: true },
    { text: 'Fix the bike', done: false },
  ])
  const [mail, setMail] = useState([
    { id: 1, from: 'Anna', subject: 'Quarterly numbers' },
    { id: 2, from: 'Ben', subject: 'Lunch?' },
    { id: 3, from: 'Cleo', subject: 'Design review' },
    { id: 4, from: 'Dan', subject: 'Invoice' },
  ])
  return (
    <main className="min-h-screen bg-slate-50 p-10 font-sans text-slate-900 grid grid-cols-2 gap-10">
      <section className="rounded-2xl bg-white p-5 shadow">
        <h2 className="font-semibold">Editable tasks (no id)</h2>
        <AnimatedPresenceList items={tasks} className="mt-3">
          {(t, i) => (
            <div className="flex items-center gap-2 rounded-lg border px-2 py-2">
              <input type="checkbox" checked={t.done} onChange={() => setTasks(ts => ts.map((x, j) => j === i ? { ...x, done: !x.done } : x))} />
              <input id={'edit' + i} className="flex-1 border-b px-1" value={t.text} onChange={(e) => { const v = e.target.value; setTasks(ts => ts.map((x, j) => j === i ? { ...x, text: v } : x)) }} />
              <button aria-label="Delete" onClick={() => setTasks(ts => ts.filter((_, j) => j !== i))}>✕</button>
            </div>
          )}
        </AnimatedPresenceList>
      </section>
      <section className="rounded-2xl bg-white p-5 shadow">
        <h2 className="font-semibold">Inbox (divide-y)</h2>
        <AnimatedPresenceList items={mail} className="mt-3 divide-y divide-slate-200 border-y border-slate-200">
          {(m) => (
            <div className="flex items-center justify-between py-3">
              <div><div className="font-medium">{m.from}</div><div className="text-sm text-slate-500">{m.subject}</div></div>
              <button id={'arch' + m.id} className="text-sm text-slate-500" onClick={() => setMail(ms => ms.filter(x => x.id !== m.id))}>Archive</button>
            </div>
          )}
        </AnimatedPresenceList>
        <div id="below" className="mt-2 text-sm">Below the list</div>
      </section>
    </main>
  )
}
