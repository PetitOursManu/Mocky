export default function Screen() {
  const [show, setShow] = React.useState(true)
  const [v, setV] = React.useState(-3)
  const [data, setData] = React.useState(undefined)
  const [pct, setPct] = React.useState(0.25)
  const [t, setT] = React.useState('First headline here')
  return (
    <main className="min-h-screen bg-white text-slate-900 px-12 py-8 font-sans">
      <div className="flex gap-2">
        <button id="toggle" onClick={() => setShow(!show)} className="rounded bg-slate-900 px-3 py-1 text-white">toggle</button>
        <button id="sign" onClick={() => setV(v < 0 ? 5 : -3)} className="rounded bg-slate-900 px-3 py-1 text-white">sign</button>
        <button id="load" onClick={() => setData(4821)} className="rounded bg-slate-900 px-3 py-1 text-white">load</button>
        <button id="pct" onClick={() => setPct(pct === 0.25 ? 0.875 : 0.25)} className="rounded bg-slate-900 px-3 py-1 text-white">pct</button>
        <button id="retext" onClick={() => setT(t === 'First headline here' ? 'Second' : 'First headline here')} className="rounded bg-slate-900 px-3 py-1 text-white">retext</button>
      </div>
      {show && (
        <div id="box" className="mt-6 space-y-6">
          <div className="flex items-baseline justify-end gap-4 rounded-xl bg-slate-100 p-6 text-right">
            <span className="text-sm text-slate-500">Balance</span>
            <span className="text-6xl font-bold leading-none tabular-nums" id="sgn"><AnimatedOdometer value={v} locale="en-US" decimals={1} suffix=" °C" /></span>
          </div>
          <p className="text-5xl font-semibold" id="async">Users: <AnimatedOdometer value={data} locale="en-US" /></p>
          <p className="text-5xl font-semibold" id="pc">Rate: <AnimatedOdometer value={pct} format="percent" locale="en-US" decimals={1} /></p>
          <h2 className="text-5xl font-bold text-center" id="tt"><AnimatedText preset="type" trigger="load">{t}</AnimatedText></h2>
          <Animated preset="tilt-shift" trigger="scroll" className="grid grid-cols-3 gap-2" id="ts">
            {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-24 rounded bg-gradient-to-br from-sky-400 to-emerald-500 p-2 text-white font-semibold">Pic {i}</div>)}
          </Animated>
          <Animated preset="flare" trigger="hover" className="h-40 rounded-xl bg-slate-900 p-6 text-white" id="flh">Hover for flare</Animated>
        </div>
      )}
    </main>
  )
}
