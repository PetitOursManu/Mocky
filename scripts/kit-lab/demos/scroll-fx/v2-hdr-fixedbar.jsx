export default function Screen() {
  return (
    <div className="bg-black text-white font-sans">
      <div className="fixed inset-x-0 top-0 z-40">
        <AnimatedHeader className="mx-auto max-w-6xl px-6 py-5 flex items-center justify-between">
          <a href="#" className="text-xl font-bold">Orbit</a>
          <nav className="flex gap-6 text-sm"><a href="#">Missions</a><a href="#">Crew</a><a href="#">Join</a></nav>
        </AnimatedHeader>
      </div>
      <section className="h-screen bg-gradient-to-b from-indigo-900 to-black flex items-center justify-center text-7xl font-bold">Beyond.</section>
      {[1,2,3].map(i=>(<section key={i} className="h-[80vh] border-t border-white/10 px-6 py-24 text-4xl">Chapter {i}</section>))}
    </div>
  )
}
