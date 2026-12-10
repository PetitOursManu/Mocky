// Review: a map with clickable pins inside AnimatedPinch, as a model writes "a floor plan with hotspots".
export default function Screen() {
  const [log, setLog] = useState('none')
  return (
    <main className="min-h-screen bg-white p-8 font-sans text-zinc-900">
      <p id="log">{log}</p>
      <AnimatedPinch controls className="h-[400px] w-[600px] rounded-2xl bg-zinc-100">
        <div className="relative h-full w-full">
          <button id="pin" onClick={() => setLog('pin clicked')} className="absolute left-[200px] top-[150px] rounded-full bg-red-500 px-3 py-1 text-white">Salon</button>
          <a id="lnk" href="#x" onClick={(e) => { e.preventDefault(); setLog('link clicked') }} className="absolute left-[350px] top-[250px] underline">Cuisine</a>
        </div>
      </AnimatedPinch>
    </main>
  )
}
