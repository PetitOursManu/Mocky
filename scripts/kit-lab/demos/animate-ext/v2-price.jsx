export default function Screen() {
  const [y, setY] = React.useState(false)
  return (
    <main className="min-h-screen bg-slate-950 text-white font-sans p-5 space-y-6">
      <div className="flex items-center justify-between">
        <span className="font-bold">Nimbus</span>
        <button id="t" onClick={() => setY(!y)} className="rounded-full bg-white/10 px-4 py-1.5 text-sm">{y ? 'Yearly' : 'Monthly'}</button>
      </div>
      <div id="r1" className="flex items-baseline gap-1">
        <span className="text-8xl leading-none font-black tracking-tight"><AnimatedOdometer value={y ? 190 : 19} prefix="$" /></span>
        <span className="text-slate-400">/mo</span>
      </div>
      <p id="r2" className="text-6xl font-bold text-sky-400" style={{ textShadow: '0 0 18px rgba(56,189,248,.9)' }}><AnimatedOdometer value={y ? 490 : 49} format="currency" currency="EUR" locale="fr-FR" decimals={0} /></p>
      <p id="r3" className="text-6xl font-black italic bg-gradient-to-r from-lime-300 to-fuchsia-500 bg-clip-text text-transparent"><AnimatedOdometer value={y ? 870 : 87} prefix="$" /></p>
      <p id="r4" className="text-5xl font-serif leading-[0.85]"><AnimatedOdometer value={y ? 1999 : 899} suffix=" € HT" currency="EUR" locale="fr-FR" decimals={2} /></p>
      <div className="rounded-2xl bg-white text-slate-900 p-5">
        <p className="text-sm text-slate-500">Revenue</p>
        <p id="r5" className="text-4xl font-semibold tabular-nums"><AnimatedOdometer value={y ? 1284503 : 98234} format="compact" locale="en-US" /></p>
        <p id="r6" className="mt-2 text-lg">Growth <AnimatedOdometer value={y ? -4.2 : 12.5} decimals={1} suffix="%" prefix={y ? '' : '+'} /></p>
      </div>
    </main>
  )
}
