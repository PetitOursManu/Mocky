const Photo = ({ className = '' }) => (
  <div className={'relative overflow-hidden ' + className} style={{ background: 'linear-gradient(180deg,#1e3a5f 0%,#c2557a 48%,#f6a15b 62%,#2c1f3a 63%,#14101f 100%)' }}>
    <div className="absolute rounded-full" style={{ left: '58%', top: '38%', width: 90, height: 90, background: 'radial-gradient(circle,#ffe7b8,#ffb36b 60%,transparent 70%)' }} />
    <div className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: 'linear-gradient(180deg,#2a1d38,#0d0a14)' }} />
    <div className="absolute bottom-6 left-6 text-white">
      <p className="text-xs uppercase tracking-[0.25em] opacity-70">Collection</p>
      <p className="text-2xl font-semibold">Golden hour</p>
    </div>
  </div>
)

export default function Screen() {
  return (
    <main className="min-h-screen bg-neutral-950 text-white px-16 py-12 font-sans">
      <Animated preset="motion-blur-left" trigger="load" as="h1" id="mbl" className="text-7xl font-bold tracking-tight">Speed, recorded.</Animated>
      <Animated preset="motion-blur-right" trigger="load" delay={0.25} as="p" id="mbr" className="mt-3 text-2xl text-neutral-400">A streak as long as the distance it covers.</Animated>

      <div className="mt-10 grid grid-cols-3 gap-6">
        <Animated preset="motion-blur-up" trigger="load" delay={0.4} id="mbu" className="rounded-2xl bg-indigo-500 p-8">
          <p className="text-sm opacity-80">motion-blur-up</p>
          <p className="mt-6 text-4xl font-semibold">128k</p>
        </Animated>
        <div className="flex items-center justify-center rounded-2xl bg-neutral-900 p-8">
          <Animated preset="spin-blur" trigger="load" delay={0.3} id="spin" className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-amber-400 text-amber-400">
            <span className="text-xl font-black tracking-widest">N · E · S</span>
          </Animated>
        </div>
        <Animated preset="rack-focus" trigger="load" delay={0.2} id="rack">
          <Photo className="h-44 rounded-2xl" />
        </Animated>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-6">
        <Animated preset="flare" trigger="load" delay={0.6} id="flare" className="rounded-2xl">
          <Photo className="h-56 rounded-2xl" />
        </Animated>
        <Animated preset="tilt-shift" id="tilt" className="grid grid-cols-4 gap-2 rounded-2xl bg-neutral-900 p-3">
          {['#f97316', '#22c55e', '#3b82f6', '#eab308', '#ec4899', '#14b8a6', '#a855f7', '#ef4444', '#84cc16', '#06b6d4', '#f43f5e', '#8b5cf6'].map((c, i) => (
            <div key={i} className="flex h-16 items-end rounded-lg p-2 text-xs font-semibold" style={{ background: c }}>Tile {i + 1}</div>
          ))}
        </Animated>
      </div>
    </main>
  )
}
