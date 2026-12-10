export default function Screen() {
  return (
    <main className="bg-white text-slate-900 font-sans p-6">
      <div className="w-[640px] h-10 bg-rose-200">too wide for a phone</div>
      <Animated id="top" preset="motion-blur-right" trigger="load" className="mt-6 text-4xl font-black">Arrives from the right</Animated>
    </main>
  )
}
