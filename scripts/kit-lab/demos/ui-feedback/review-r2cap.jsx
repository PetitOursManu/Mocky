export default function Screen() {
  return (
    <main className="min-h-screen bg-neutral-950 text-white p-10 space-y-6">
      <div><button id="e1" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-black">control plain text <Icon.ArrowRight className="h-4 w-4" /></button></div>
      <div><button id="e2" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-black"><AnimatedRollingLabel>rolling inline-flex</AnimatedRollingLabel><Icon.ArrowRight className="h-4 w-4" /></button></div>
      <div><button id="e3" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-black"><span>wrapped</span> <AnimatedRollingLabel>rolling</AnimatedRollingLabel></button></div>
    </main>
  )
}
