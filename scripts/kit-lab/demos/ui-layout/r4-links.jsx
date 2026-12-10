export default function Screen() {
  const [hit, setHit] = useState('none')
  const [rows, setRows] = useState([{ name: 'Ada Lovelace', role: 'Engineer' }, { name: 'Grace Hopper', role: 'Admiral' }, { name: 'Alan Turing', role: 'Mathematician' }])
  return (
    <main className="min-h-screen bg-white p-10 font-sans text-zinc-900">
      <h1 className="mb-4 text-xl font-semibold">Team</h1>
      <AnimatedReorder items={rows} onReorder={setRows} className="flex w-96 flex-col gap-2" itemClassName="flex items-center gap-3 rounded-xl bg-zinc-100 p-3">
        {(r) => (
          <>
            <img alt="" className="h-10 w-10 rounded-full" src={'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#a78bfa"/></svg>')} />
            <span className="flex-1"><b>{r.name}</b><br /><span className="text-sm text-zinc-500">{r.role}</span></span>
            <button id={'x-' + r.name.split(' ')[0]} className="rounded-full px-2 text-zinc-500" onClick={() => setHit('remove ' + r.name)}>✕</button>
          </>
        )}
      </AnimatedReorder>
      <AnimatedReorder items={['Alpha', 'Beta', 'Gamma']} className="mt-8 flex w-80 flex-col gap-2">
        {(t) => <a href={'#' + t} onClick={(e) => { e.preventDefault(); setHit('link ' + t) }} className="block rounded-lg bg-zinc-100 px-4 py-3">{t}</a>}
      </AnimatedReorder>
      <p className="mt-6 text-sm">hit: <span id="hit">{hit}</span> — order: <span id="order">{rows.map((r) => r.name.split(' ')[0]).join(',')}</span></p>
    </main>
  )
}
