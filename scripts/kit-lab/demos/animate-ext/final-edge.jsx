export default function Screen() {
  const [y, setY] = React.useState(false)
  return (
    <main className="min-h-screen bg-white text-slate-900 font-sans">
      <header className="flex items-center justify-between px-4 py-3 border-b">
        <span className="font-bold">Acme</span>
        <button id="t" onClick={() => setY(!y)} className="rounded-full border px-3 py-1 text-sm">{y ? 'Yearly' : 'Monthly'}</button>
      </header>
      <section className="px-4 py-6">
        <p className="text-sm text-slate-500">Total balance</p>
        <p id="bal" className="text-right text-7xl font-bold tracking-tight"><AnimatedOdometer value={y ? 1290 : 129} prefix="$" /></p>
      </section>
      <div id="scroller" className="mx-4 overflow-x-auto rounded-xl border">
        <table className="w-full text-left">
          <tbody>
            <tr><td className="p-2">Pro</td><td id="cell" className="p-2 text-right text-3xl font-semibold"><AnimatedOdometer value={y ? 190 : 19} prefix="$" /></td></tr>
          </tbody>
        </table>
      </div>
    </main>
  )
}
