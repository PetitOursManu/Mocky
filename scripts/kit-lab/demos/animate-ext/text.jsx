export default function Screen() {
  const words = ['games', 'experiences', 'products', 'websites']
  const [i, setI] = React.useState(0)
  const [n, setN] = React.useState(5)
  return (
    <main className="min-h-screen bg-white text-slate-900 px-16 py-12 font-sans">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">We build</p>
      <AnimatedText as="h1" preset="type" trigger="load" id="typed" className="mt-2 text-6xl font-extrabold uppercase text-blue-600 caret-rose-500">{words[i]}</AnimatedText>
      <button id="next" onClick={() => setI((i + 1) % words.length)} className="mt-6 rounded-full bg-slate-900 px-5 py-2 text-white">Next word</button>

      <AnimatedText as="p" preset="type" trigger="load" delay={0.4} id="sentence" className="mt-10 max-w-2xl text-2xl text-slate-600">Hello, I'm Ada. I design calm, careful interfaces — and I type like a person, not a metronome.</AnimatedText>

      <div className="mt-10 flex items-center gap-8 rounded-2xl bg-slate-950 p-10 text-teal-300">
        <AnimatedText as="p" preset="explode" trigger="load" id="boom" className="text-7xl font-bold tracking-tight">{['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'][n]}</AnimatedText>
        <button id="count" onClick={() => setN(n === 0 ? 5 : n - 1)} className="ml-auto rounded-full border border-teal-300/40 px-5 py-2">Count down</button>
      </div>

      <h2 className="mt-10 text-4xl font-bold">Made for <AnimatedWord preset="type" words={['designers', 'founders', 'teams']} interval={2.6} className="text-rose-500" /></h2>
    </main>
  )
}
