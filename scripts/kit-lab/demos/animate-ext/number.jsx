export default function Screen() {
  const [yearly, setYearly] = React.useState(false)
  const [v, setV] = React.useState(1284)
  const [cur, setCur] = React.useState(true)
  const [compact, setCompact] = React.useState(false)
  return (
    <main className="min-h-screen bg-neutral-950 text-white px-16 py-12 font-sans">
      <div className="flex flex-col items-center">
        <p className="text-7xl font-semibold tracking-tight" id="price">
          <AnimatedOdometer value={yearly ? 199 : 19} format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }} locale="en-US" suffix={yearly ? '/yr' : '/mo'} />
        </p>
        <div className="mt-4 flex gap-1 rounded-full bg-white/10 p-1 text-sm">
          <button id="monthly" onClick={() => setYearly(false)} className={'rounded-full px-4 py-1 ' + (!yearly ? 'bg-white text-black' : '')}>Monthly</button>
          <button id="yearly" onClick={() => setYearly(true)} className={'rounded-full px-4 py-1 ' + (yearly ? 'bg-white text-black' : '')}>Yearly</button>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-2 gap-8">
        <div className="rounded-2xl bg-white/5 p-8">
          <p className="text-sm text-white/60">Trend (fr-FR, 2 decimals)</p>
          <p className="mt-2 text-5xl font-semibold" id="trend"><AnimatedOdometer value={v} locale="fr-FR" decimals={2} format={{ style: 'currency', currency: 'EUR' }} /></p>
          <div className="mt-4 flex gap-2">
            <button id="up" onClick={() => setV(v + 137.45)} className="rounded bg-emerald-500/20 px-3 py-1">+137,45</button>
            <button id="down" onClick={() => setV(v - 211.2)} className="rounded bg-rose-500/20 px-3 py-1">−211,20</button>
            <button id="big" onClick={() => setV(v * 10)} className="rounded bg-white/10 px-3 py-1">×10</button>
          </div>
        </div>
        <div className="rounded-2xl bg-white/5 p-8">
          <p className="text-sm text-white/60">Formatting</p>
          <p className="mt-2 text-5xl font-semibold" id="fmt"><AnimatedOdometer value={compact ? 123490 : 123.49} locale="en-US" format={Object.assign(cur ? { style: 'currency', currency: 'USD' } : {}, compact ? { notation: 'compact' } : { minimumFractionDigits: 2 })} /></p>
          <div className="mt-4 flex gap-2">
            <button id="cur" onClick={() => setCur(!cur)} className="rounded bg-white/10 px-3 py-1">Currency</button>
            <button id="compact" onClick={() => setCompact(!compact)} className="rounded bg-white/10 px-3 py-1">Compact</button>
          </div>
        </div>
      </div>
      <p className="mt-10 text-lg text-white/70">Inline: a total of <AnimatedOdometer value={v} locale="en-US" decimals={0} className="font-semibold text-white" /> items, and the sentence holds.</p>
    </main>
  )
}
