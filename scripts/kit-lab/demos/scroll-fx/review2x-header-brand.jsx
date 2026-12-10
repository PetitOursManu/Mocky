export default function Screen() {
  const [on, setOn] = React.useState(true)
  return (
    <div className="bg-white text-neutral-900 font-sans">
      {on && <AnimatedHeader className="bg-indigo-600 text-white px-8 py-5 flex items-center justify-between shadow-md">
        <span className="text-xl font-bold">Brandco</span>
        <nav className="flex gap-6 text-sm"><a href="#a">Pricing</a><a href="#b">Docs</a></nav>
        <button id="tog" onClick={() => setOn(false)} className="rounded-md bg-white text-indigo-700 px-3 py-1.5 text-sm font-semibold">Hide header</button>
      </AnimatedHeader>}
      <section className="px-8 pt-24 pb-40"><h1 className="text-7xl font-bold max-w-3xl">Branded header with its own colour.</h1></section>
      {[1,2,3,4].map(i=>(<section key={i} className="h-[70vh] border-t px-8 py-16 text-4xl">Section {i}</section>))}
      <button id="tog2" onClick={() => setOn(v=>!v)} className="fixed bottom-4 right-4 rounded bg-black text-white px-3 py-2">toggle</button>
    </div>
  )
}
