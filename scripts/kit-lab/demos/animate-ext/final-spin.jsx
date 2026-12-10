export default function Screen() {
  return (
    <main className="bg-white text-slate-900 font-sans">
      <section className="h-[1400px] p-6"><h1 className="text-4xl font-bold">Scroll down</h1></section>
      <div className="flex justify-center gap-10 pb-20">
        <Animated id="spin" preset="spin-blur" trigger="view" className="h-24 w-24 rounded-full bg-slate-900 text-white grid place-items-center font-black">5★</Animated>
        <Animated id="fu" preset="fade-up" trigger="view" className="h-24 w-24 rounded-xl bg-rose-500" />
      </div>
      <section className="h-[300px]" />
    </main>
  )
}
