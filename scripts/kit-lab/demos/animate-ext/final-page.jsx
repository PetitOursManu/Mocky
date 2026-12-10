export default function Screen() {
  const [yearly, setYearly] = React.useState(false)
  const [word, setWord] = React.useState('Plan your launch')
  const plans = [
    { name: 'Starter', m: 9, y: 90 },
    { name: 'Pro', m: 29, y: 290 },
    { name: 'Team', m: 99, y: 990 },
  ]
  return (
    <main className="min-h-screen bg-white text-slate-900 font-sans">
      <section className="relative overflow-hidden px-6 py-16 md:px-16 md:py-24 bg-slate-950 text-white">
        <Animated id="eyebrow" preset="motion-blur-right" trigger="load" as="p" className="text-sm uppercase tracking-widest text-lime-300">New · 2027 pricing</Animated>
        <AnimatedText id="h1" as="h1" preset="type" trigger="load" className="mt-4 text-4xl md:text-7xl font-black tracking-tight caret-lime-300">{word}</AnimatedText>
        <h2 className="mt-4 text-2xl md:text-3xl font-semibold">Built for <AnimatedWord words={['designers', 'founders', 'teams']} preset="type" className="text-lime-300" /></h2>
        <button id="swap" onClick={() => setWord(word === 'Plan your launch' ? 'Ship it today' : 'Plan your launch')} className="mt-6 rounded-full bg-lime-300 px-5 py-2 font-semibold text-slate-950 focus-visible:outline focus-visible:outline-2">Change headline</button>
        <Animated id="flare" preset="flare" trigger="load" className="mt-10 h-40 rounded-2xl bg-gradient-to-br from-indigo-900 to-slate-800 p-6">
          <p className="text-lg font-semibold">A dark card with a flare</p>
        </Animated>
      </section>

      <section className="px-6 py-14 md:px-16">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-3xl font-bold">Pricing</h2>
          <div role="group" aria-label="Billing" className="flex rounded-full bg-slate-100 p-1 text-sm">
            <button id="m" aria-pressed={!yearly} onClick={() => setYearly(false)} className={'rounded-full px-4 py-1.5 ' + (!yearly ? 'bg-white shadow' : '')}>Monthly</button>
            <button id="y" aria-pressed={yearly} onClick={() => setYearly(true)} className={'rounded-full px-4 py-1.5 ' + (yearly ? 'bg-white shadow' : '')}>Yearly</button>
          </div>
        </div>
        <Animated preset="fade-up" trigger="view" stagger={0.08} className="mt-8 grid gap-4 md:grid-cols-3">
          {plans.map((p) => (
            <div key={p.name} className="rounded-2xl border p-6">
              <p className="font-semibold">{p.name}</p>
              <p className="mt-3 text-5xl font-bold tracking-tight"><AnimatedOdometer value={yearly ? p.y : p.m} format="currency" currency="USD" locale="en-US" decimals={0} suffix={yearly ? '/yr' : '/mo'} /></p>
              <button className="mt-6 w-full rounded-lg bg-slate-900 py-2 text-white">Choose {p.name}</button>
            </div>
          ))}
        </Animated>
      </section>

      <Animated id="rack" preset="rack-focus" trigger="view" as="section" className="mx-6 md:mx-16 h-64 rounded-3xl bg-gradient-to-tr from-amber-300 via-rose-400 to-fuchsia-600" />
      <Animated id="mb" preset="motion-blur-left" trigger="view" as="h2" className="px-6 md:px-16 pt-12 text-4xl font-black">From the left, at speed</Animated>
      <Animated id="tilt" preset="tilt-shift" trigger="scroll" className="mx-6 md:mx-16 mt-8 h-72 rounded-3xl bg-[repeating-linear-gradient(45deg,#0ea5e9_0_20px,#f8fafc_20px_40px)]" />
      <Animated id="sf" preset="scroll-flare" trigger="scroll" className="mx-6 md:mx-16 my-12 h-56 rounded-3xl bg-emerald-500" />
      <div className="flex justify-center pb-20"><Animated preset="spin-blur" trigger="view" className="h-24 w-24 rounded-full bg-slate-900 text-white grid place-items-center font-black">5★</Animated></div>
    </main>
  )
}
