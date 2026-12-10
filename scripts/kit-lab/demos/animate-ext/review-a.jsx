export default function Screen() {
  const [show, setShow] = React.useState(true)
  const [v, setV] = React.useState(9)
  const [t, setT] = React.useState('Design that ships, quietly and carefully, every single week of the year.')
  return (
    <main className="min-h-screen bg-stone-50 text-stone-900 px-12 py-8 font-sans">
      <button id="toggle" onClick={() => setShow(!show)} className="rounded bg-stone-900 px-3 py-1 text-white">toggle</button>
      <button id="inc" onClick={() => setV(v + 1)} className="ml-2 rounded bg-stone-900 px-3 py-1 text-white">inc</button>
      <button id="retext" onClick={() => setT(t.startsWith('Design') ? 'Designs that land.' : 'Design that ships, quietly and carefully, every single week of the year.')} className="ml-2 rounded bg-stone-900 px-3 py-1 text-white">retext</button>
      {show && (
        <div id="box">
          <h1 className="mt-6 text-center text-5xl font-bold leading-tight max-w-3xl mx-auto"><AnimatedText preset="type" trigger="load">{t}</AnimatedText></h1>
          <div className="mt-6 overflow-hidden rounded-xl bg-stone-900 p-6 text-amber-200">
            <AnimatedText as="p" preset="explode" trigger="load" className="text-4xl font-bold">{t}</AnimatedText>
          </div>
          <p className="mt-6 text-3xl">Children misuse: <AnimatedOdometer>{1234}</AnimatedOdometer> · string: <AnimatedOdometer value="1 284" /> · format string: <AnimatedOdometer value={42} format="currency" currency="EUR" /> · count <AnimatedOdometer value={v} className="font-bold" /></p>
          <h2 className="mt-4 text-center text-4xl font-bold">Made for <AnimatedWord preset="type" words={['you', 'everyone else']} interval={1} /> today.</h2>
          <div className="mt-6 grid grid-cols-3 gap-4">
            <Animated preset="flare" trigger="load" className="rounded-xl bg-white p-8 shadow" id="flw"><p className="text-2xl">Flare on white</p></Animated>
            <Animated preset="motion-blur-up" trigger="load" stagger={0.08} as="ul" className="space-y-2" id="mbs">
              <li className="rounded bg-stone-200 p-3">One</li><li className="rounded bg-stone-200 p-3">Two</li><li className="rounded bg-stone-200 p-3">Three</li>
            </Animated>
            <Animated preset="spin-blur" trigger="click" className="rounded-xl bg-emerald-600 p-8 text-white" id="spinc"><button>Spin me</button></Animated>
          </div>
        </div>
      )}
    </main>
  )
}
