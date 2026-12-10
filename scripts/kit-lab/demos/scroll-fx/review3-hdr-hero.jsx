export default function Screen() {
  return (
    <div className="bg-white text-neutral-900 font-sans">
      <AnimatedHeader position="fixed" className="px-8 py-5 flex items-center justify-between text-white">
        <a id="logo" href="#" className="text-xl font-bold">Nova</a>
        <nav className="flex gap-6 text-sm"><a href="#">Produit</a><a href="#">Tarifs</a><a href="#">Contact</a></nav>
      </AnimatedHeader>
      <section className="h-screen bg-gradient-to-br from-indigo-950 via-slate-900 to-black flex items-end px-8 pb-24"><h1 className="text-8xl font-bold text-white">Ship faster.</h1></section>
      {['bg-white','bg-neutral-100','bg-white'].map((c,i)=>(<section key={i} className={c+' h-[80vh] px-8 py-24 text-6xl font-bold'}>Big light section headline number {i+1}</section>))}
    </div>
  )
}
