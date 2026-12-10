export default function Screen() {
  const [n, setN] = React.useState(0)
  return (
    <main className="grid min-h-screen place-items-center bg-neutral-950 text-white font-sans">
      <div className="flex gap-6">
        <AnimatedConfetti on="click"><button id="burst" className="rounded-xl border border-white/20 bg-white/10 px-6 py-3">Celebrate</button></AnimatedConfetti>
        <button id="cannons" className="rounded-xl border border-white/20 bg-white/10 px-6 py-3" onClick={(e) => animatedConfetti({ style: 'cannons', origin: e })}>Cannons</button>
        <button id="rain" className="rounded-xl border border-white/20 bg-white/10 px-6 py-3" onClick={() => animatedConfetti({ style: 'rain', colors: ['#d9f99d', '#fff', '#a5b4fc'] })}>Rain</button>
        <button id="trig" className="rounded-xl border border-white/20 bg-white/10 px-6 py-3" onClick={() => setN(n + 1)}>Trigger {n}</button>
      </div>
      <AnimatedConfetti trigger={n} origin="#trig" />
    </main>
  )
}
