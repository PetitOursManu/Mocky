export default function Screen() {
  const [y, setY] = React.useState(false)
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 font-sans p-10 space-y-4">
      <p className="text-5xl font-bold" id="a"><AnimatedOdometer value={y ? 190 : 19} prefix="$" format="currency" currency="USD" locale="en-US" suffix={y ? "/yr" : "/mo"} /></p>
      <p className="text-5xl font-bold" id="b"><AnimatedOdometer value={y ? 190 : 19} suffix=" €" format="currency" currency="EUR" locale="fr-FR" /></p>
      <p className="text-5xl font-bold" id="c"><AnimatedOdometer value={y ? 0.4 : 0.25} format="percent" suffix="%" /></p>
      <button id="t" onClick={() => setY(!y)} className="rounded border px-3 py-1">toggle</button>
    </main>
  )
}
