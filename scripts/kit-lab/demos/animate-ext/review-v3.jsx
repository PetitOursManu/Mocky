export default function Screen() {
  const [yearly, setYearly] = React.useState(false)
  const [word, setWord] = React.useState(0)
  const [show, setShow] = React.useState(true)
  const [n, setN] = React.useState(9)
  const words = ['Design faster.', 'Ship sooner.', 'Sleep better.']
  return (
    <main className="min-h-screen bg-white text-slate-900 px-12 py-10 font-sans">
      <div className="grid grid-cols-2 gap-8">
        <div className="rounded-3xl border border-slate-200 p-8 shadow-sm">
          <p className="text-sm text-slate-500">Pro plan</p>
          <p className="mt-2 text-6xl font-bold leading-none tracking-tight" id="price">
            <AnimatedOdometer value={yearly ? 190 : 19} locale="fr-FR" format="currency" currency="EUR" suffix={yearly ? ' /an' : ' /mois'} />
          </p>
          <div className="mt-3 inline-flex rounded-full bg-slate-100 p-1 text-sm">
            <button id="m" onClick={() => setYearly(false)} className={'rounded-full px-4 py-1 ' + (!yearly ? 'bg-slate-900 text-white' : '')}>Mensuel</button>
            <button id="y" onClick={() => setYearly(true)} className={'rounded-full px-4 py-1 ' + (yearly ? 'bg-slate-900 text-white' : '')}>Annuel</button>
          </div>
          <p className="mt-6 text-2xl">Score: <AnimatedOdometer value={n} id="score" className="font-semibold text-emerald-600" /></p>
          <div className="mt-2 flex gap-2 text-sm">
            <button id="inc" onClick={() => setN(n + 1)} className="rounded bg-slate-100 px-3 py-1">+1</button>
            <button id="dec" onClick={() => setN(n - 1)} className="rounded bg-slate-100 px-3 py-1">−1</button>
            <button id="neg" onClick={() => setN(-n)} className="rounded bg-slate-100 px-3 py-1">±</button>
            <button id="huge" onClick={() => setN(n * 1000 + 7)} className="rounded bg-slate-100 px-3 py-1">×1000</button>
          </div>
        </div>
        <div className="rounded-3xl bg-slate-50 p-8 text-center">
          <AnimatedText as="h1" preset="type" trigger="load" className="text-5xl font-bold">{words[word]}</AnimatedText>
          <AnimatedText as="p" preset="explode" trigger="load" className="mt-6 text-4xl font-black text-indigo-600" id="boom">{words[word]}</AnimatedText>
          <p className="mt-6 text-2xl">Built for <AnimatedWord preset="type" words={['designers', 'founders', 'small teams']} className="font-semibold text-rose-600" /></p>
          <button id="next" onClick={() => setWord((word + 1) % 3)} className="mt-6 rounded-full bg-slate-900 px-5 py-2 text-white">Next</button>
          <button id="toggle" onClick={() => setShow(!show)} className="ml-2 mt-6 rounded-full border px-5 py-2">Toggle</button>
        </div>
      </div>
      <div className="mt-8 grid grid-cols-3 gap-6">
        {show && <Animated preset="spin-blur" trigger="load" as="h2" id="spinTitle" className="text-4xl font-bold">A wide spinning title</Animated>}
        {show && <Animated preset="motion-blur-up" trigger="load" className="rounded-2xl bg-slate-900 p-6 text-white">Card up</Animated>}
        {show && <Animated preset="rack-focus" trigger="load" className="rounded-2xl bg-amber-200 p-6">Rack focus</Animated>}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-6">
        <Animated preset="flare" trigger="hover" id="flareW" className="h-40 rounded-2xl border bg-white p-6">Flare on a white card (hover)</Animated>
        <Animated preset="tilt-shift" id="ts" className="h-40 rounded-2xl p-6" style={{ background: 'linear-gradient(120deg,#93c5fd,#fda4af)' }}><p className="text-xl font-semibold">Tilt-shift on text — readable?</p><p>Second line of copy here</p><p>Third line</p></Animated>
      </div>
    </main>
  )
}
