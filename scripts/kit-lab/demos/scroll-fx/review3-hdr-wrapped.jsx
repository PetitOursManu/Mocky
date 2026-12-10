export default function Screen() {
  return (
    <div className="min-h-screen overflow-hidden bg-white text-neutral-900 font-sans">
      <div className="max-w-6xl mx-auto px-6">
        <AnimatedHeader className="py-5 flex items-center justify-between" shrink>
          <a href="#" className="text-xl font-bold">Nova</a>
          <nav className="flex gap-6 text-sm"><a href="#">Produit</a><a href="#">Tarifs</a><a href="#">Contact</a></nav>
        </AnimatedHeader>
      </div>
      <main>
        {['bg-sky-100','bg-amber-100','bg-rose-100','bg-emerald-100'].map((c,i)=>(<section key={i} className={c+' h-[80vh] px-6 py-24 text-5xl font-bold'}>Section {i+1}</section>))}
      </main>
    </div>
  )
}
