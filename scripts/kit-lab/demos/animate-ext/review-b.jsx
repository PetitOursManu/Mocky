export default function Screen() {
  const [n, setN] = React.useState(0)
  const texts = ['Une phrase assez longue pour passer sur deux lignes au centre', 'Court']
  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 px-12 py-10 font-sans">
      <button id="go" onClick={() => setN(n + 1)} className="rounded bg-slate-900 px-3 py-1 text-white">go</button>
      <div className="mx-auto mt-6 max-w-xl text-center">
        <AnimatedText as="h2" preset="explode" trigger="load" id="ex" className="text-4xl font-bold">{texts[n % 2]}</AnimatedText>
      </div>
      <div className="mt-16 flex gap-10">
        <Animated preset="motion-blur-right" trigger="click" id="sh" className="w-80 rounded-2xl bg-white p-8 shadow-2xl">
          <p className="text-xl font-semibold">Card with shadow-2xl</p><p className="text-slate-500">click to replay</p>
        </Animated>
        <Animated preset="rack-focus" trigger="click" id="rf" className="w-80 rounded-2xl bg-white p-8 shadow-2xl">
          <p className="text-xl font-semibold">Rack focus</p>
        </Animated>
      </div>
    </main>
  )
}
