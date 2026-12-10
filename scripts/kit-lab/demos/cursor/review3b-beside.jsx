export default function Screen() {
  const rows = ['Aurora', 'Basalt', 'Cinder', 'Dune', 'Ember', 'Fjord']
  return (
    <main className="h-screen overflow-hidden bg-white px-16 py-10 text-neutral-900">
      <AnimatedCursorLabel variant="bare" placement="beside" content={{ a: <div className="h-56 w-80 rounded-xl bg-gradient-to-br from-amber-300 to-rose-500 shadow-2xl" /> }} />
      <ul className="divide-y">
        {rows.map((r) => <li key={r} id={'r-' + r} data-cursor-label="a" className="flex justify-between py-6 text-4xl font-semibold"><span>{r}</span><span className="text-base text-neutral-400">2024</span></li>)}
      </ul>
    </main>
  )
}
