export default function Screen() {
  const [show, setShow] = React.useState(true)
  const [n, setN] = React.useState(0)
  const [conf, setConf] = React.useState('no')
  return (
    <main className="min-h-screen bg-neutral-100 text-neutral-900 p-10 font-sans">
      
      <div className="flex gap-6 items-center">
        <button id="toggle" className="rounded border px-3 py-1" onClick={() => setShow(s => !s)}>toggle</button>
        <div className="relative">
          <span id="badge" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black px-2 text-white text-xs">{n}</span>
        </div>
      </div>
      {show && (
        <div id="zone" className="mt-16 flex flex-col items-start gap-8">
          <AnimatedHoldButton id="hold" duration={700} onConfirm={() => setConf('yes')} className="bg-rose-600 text-white">Hold to delete</AnimatedHoldButton>
          <p id="conf">{conf}</p>
          <AnimatedCartButton id="cartb" target="#badge" onAdd={() => setN(c => c + 1)} className="bg-black text-white">Add</AnimatedCartButton>
          <div className="mt-48"><AnimatedFab id="fab" align="start" items={[{ label: 'One' }, { label: 'Two' }]} /></div>
          <button className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2 text-white"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 5l7 7-7 7"/></svg><AnimatedRollingLabel>Get started</AnimatedRollingLabel></button>
        </div>
      )}
    </main>
  )
}
