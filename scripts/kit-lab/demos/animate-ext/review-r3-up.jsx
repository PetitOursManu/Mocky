export default function Screen() {
  return (
    <main className="bg-white text-slate-900 font-sans p-6">
      <h1 className="text-4xl font-bold">A short page</h1>
      <Animated preset="motion-blur-up" trigger="load" className="mt-6 rounded-xl bg-indigo-500 p-6 text-white">Last block, rising</Animated>
    </main>
  )
}
