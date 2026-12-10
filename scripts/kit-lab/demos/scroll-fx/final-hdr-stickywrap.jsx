export default function Screen() {
  return (
    <div className="min-h-screen overflow-hidden bg-white text-slate-900 font-sans">
      <div className="sticky top-0 z-50 border-b border-slate-200 bg-white/90">
        <AnimatedHeader className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between" hide={false}>
          <a href="#" className="text-lg font-bold">Northwind</a>
          <nav className="hidden sm:flex gap-6 text-sm"><a href="#">Product</a><a href="#">Customers</a><a href="#">Pricing</a></nav>
          <a href="#" className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white">Sign up</a>
        </AnimatedHeader>
      </div>
      <section className="mx-auto max-w-6xl px-6 py-24 text-6xl font-bold">Analytics for teams.</section>
      {['bg-slate-50','bg-white','bg-slate-50'].map((c,i)=>(<section key={i} className={c+' h-[80vh] px-6 py-24 text-3xl'}>Block {i+1}</section>))}
    </div>
  )
}
