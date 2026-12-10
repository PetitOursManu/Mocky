export default function Screen() {
  const [mail, setMail] = useState([
    { id: 2, from: 'Ben', subject: 'Lunch?' },
    { id: 3, from: 'Cleo', subject: 'Design review' },
  ])
  const [n, setN] = useState(10)
  const [show, setShow] = useState({ a: true, b: true, c: true })
  return (
    <main className="min-h-screen bg-slate-50 p-10 font-sans text-slate-900 grid grid-cols-2 gap-10">
      <section className="rounded-2xl bg-white p-5 shadow">
        <div className="flex gap-2">
          <button id="top" className="rounded bg-slate-900 px-3 py-1 text-sm text-white" onClick={() => { setMail((ms) => [{ id: n, from: 'New ' + n, subject: 'Fresh mail' }, ...ms]); setN(n + 1) }}>Add on top</button>
          <button id="end" className="rounded bg-slate-200 px-3 py-1 text-sm" onClick={() => { setMail((ms) => [...ms, { id: n, from: 'Late ' + n, subject: 'At the end' }]); setN(n + 1) }}>Add at end</button>
        </div>
        <AnimatedPresenceList items={mail} className="mt-3 divide-y divide-slate-200 border-y border-slate-200">
          {(m) => (
            <div className="flex items-center justify-between py-3">
              <div><div className="font-medium">{m.from}</div><div className="text-sm text-slate-500">{m.subject}</div></div>
              <button id={'arch' + m.id} className="text-sm text-slate-500" onClick={() => setMail((ms) => ms.filter((x) => x.id !== m.id))}>Archive</button>
            </div>
          )}
        </AnimatedPresenceList>
        <div className="mt-2 text-sm">Below the list</div>
      </section>
      <section className="rounded-2xl bg-white p-5 shadow">
        <h2 className="font-semibold">AnimatePresence-style children</h2>
        <button id="tb" className="mt-2 rounded bg-slate-200 px-3 py-1 text-sm" onClick={() => setShow((s) => ({ ...s, b: !s.b }))}>Toggle B</button>
        <AnimatedPresenceList className="mt-3 space-y-2" effect="slide">
          {show.a && <div key="a" className="rounded-lg bg-indigo-50 px-3 py-2">Alpha</div>}
          {show.b && <div key="b" className="rounded-lg bg-indigo-50 px-3 py-2">Bravo</div>}
          {show.c && <div key="c" className="rounded-lg bg-indigo-50 px-3 py-2">Charlie</div>}
        </AnimatedPresenceList>
      </section>
    </main>
  )
}
