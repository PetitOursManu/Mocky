export default function Screen() {
  const [y, setY] = React.useState(false)
  const [show, setShow] = React.useState(true)
  return (
    <main className="bg-white text-slate-900 font-sans">
      <section className="p-6" style={{ height: 900 }}>
        <h1 className="text-3xl font-bold">Phone page</h1>
        <div id="wide" className="w-[640px] h-10 bg-rose-200">too wide for a phone</div>
        <p className="mt-6 text-6xl font-black italic" id="ital"><AnimatedOdometer value={y ? 87 : 49} prefix="$" /></p>
        <p className="mt-2 text-6xl font-black text-sky-400" style={{ textShadow: '0 0 18px rgba(56,189,248,0.9)' }} id="glow"><AnimatedOdometer value={y ? 87 : 49} /></p>
        <button id="t" onClick={() => setY(!y)} className="mt-4 rounded border px-3 py-1 focus-visible:ring-2">toggle</button>
        <button id="u" onClick={() => setShow(!show)} className="mt-4 ml-2 rounded border px-3 py-1">mount</button>
        {show && <Animated id="tog" preset="motion-blur-right" trigger="load" className="mt-4 text-3xl font-bold">I come from the right</Animated>}
      </section>
      <Animated id="late" preset="slide-right" trigger="view" as="section" className="p-6 text-2xl">A section below the fold that slides in</Animated>
      <section style={{ height: 900 }} />
    </main>
  )
}
