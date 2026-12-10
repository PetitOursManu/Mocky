export default function Screen() {
  return (
    <div className="min-h-screen overflow-hidden bg-zinc-950 text-zinc-100 font-sans">
      <AnimatedHeader position="fixed" shrink className="top-4 left-1/2 -translate-x-1/2 w-[min(92%,760px)] rounded-full shadow-2xl px-6 py-4 flex items-center justify-between">
        <span id="logo" className="font-bold text-lg">Nocturne</span>
        <nav className="flex gap-6 text-sm"><a id="l1" href="#a">Work</a><a href="#b">Studio</a><a href="#c">Journal</a></nav>
        <a href="#" className="rounded-full bg-lime-400 text-zinc-950 px-4 py-1.5 text-sm font-semibold">Contact</a>
      </AnimatedHeader>
      <section className="px-12 pt-40 pb-20"><h1 className="text-[9rem] leading-none font-black">BIG TYPE UNDER THE NAV</h1></section>
      {[1,2,3,4].map(i=>(<section key={i} id={['a','b','c','d'][i-1]} className="h-[80vh] border-t border-white/10 px-12 py-16 text-5xl">Section {i}</section>))}
    </div>
  )
}
