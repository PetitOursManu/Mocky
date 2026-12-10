export default function Screen() {
  const V = ['spinner','dots','jump','bar','ripple','line','fill-text','path']
  return (
    <main className="min-h-screen bg-neutral-950 text-white px-14 py-10 font-sans">
      <p className="text-xs uppercase tracking-[0.25em] text-neutral-400">ui-feedback · loaders</p>
      <div className="mt-10 grid grid-cols-4 gap-6">
        {V.map((v, i) => (
          <div key={v} className="grid h-52 place-items-center rounded-2xl border border-white/10 bg-white/[0.03]">
            <div className="flex flex-col items-center gap-6">
              <AnimatedLoader variant={v} size={48} text="Loading" className={['text-lime-300','text-sky-300','text-fuchsia-300','text-amber-300','text-emerald-300','text-white','text-rose-400','text-indigo-300'][i] + (v === 'fill-text' ? ' text-3xl' : '')} />
              <span className="text-xs text-neutral-500">{v}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-8 flex items-center gap-8 rounded-2xl border border-white/10 p-6">
        <AnimatedLoader variant="bar" progress={64} size={40} className="text-lime-300" />
        <span className="text-sm text-neutral-400">determinate bar, 64 %</span>
      </div>
      <div className="mt-8 rounded-2xl bg-white p-6 text-neutral-900">
        <p className="mb-4 text-xs uppercase tracking-widest text-neutral-500">on a light page</p>
        <div className="flex items-center gap-10"><AnimatedLoader variant="spinner" /><AnimatedLoader variant="dots" /><AnimatedLoader variant="jump" /><AnimatedLoader variant="bar" /><AnimatedLoader variant="ripple" /><AnimatedLoader variant="line" /><AnimatedLoader variant="fill-text" className="text-2xl" /><AnimatedLoader variant="path" /></div>
      </div>
    </main>
  )
}
