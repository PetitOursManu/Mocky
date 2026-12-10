export default function Screen() {
  return (
    <main className="min-h-screen bg-white p-10 text-zinc-900 font-sans">
      <div className="flex items-center gap-6">
        <button className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-white"><AnimatedLoader id="l1" className="h-4 w-4" />Saving</button>
        <AnimatedLoader id="l2" variant="spinner" className="h-8 w-8 text-indigo-600" />
        <AnimatedLoader id="l3" variant="dots" className="h-4 w-12" />
        <AnimatedStatusButton id="b1" loading={true}>Submit</AnimatedStatusButton>
        <AnimatedStatusButton id="b2" copy>Copy me</AnimatedStatusButton>
      </div>
    </main>
  )
}
