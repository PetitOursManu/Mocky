export default function Screen() {
  return (
    <div className="min-h-screen overflow-hidden bg-stone-50 text-stone-900 font-sans">
      <div>
        <div className="bg-stone-900 text-stone-50 text-center text-xs py-2">Free shipping on orders over 50 €</div>
        <AnimatedHeader className="bg-white border-b border-stone-200 px-6 py-4 flex items-center justify-between" shrink>
          <a href="#" className="text-xl font-bold">Atelier</a>
          <nav className="flex gap-5 text-sm"><a href="#">Shop</a><a href="#">Journal</a><a href="#">Cart</a></nav>
        </AnimatedHeader>
      </div>
      {['bg-amber-50','bg-stone-100','bg-amber-50','bg-stone-100'].map((c,i)=>(<section key={i} className={c+' h-[80vh] px-6 py-24 text-5xl font-bold'}>Collection {i+1}</section>))}
    </div>
  )
}
