const T = "Nous construisons des interfaces calmes. Chaque ligne est une décision, prise à voix haute, avec le lecteur."
export default function Screen() {
  return (
    <div className="bg-neutral-950 text-white font-sans">
      <section className="h-screen flex items-center px-12"><h1 className="text-7xl font-bold">Lire.</h1></section>
      <section className="px-12 py-24 max-w-4xl"><AnimatedScrollHighlight look="marker" color="#facc15" className="text-5xl font-medium leading-tight">{T}</AnimatedScrollHighlight></section>
      <section className="h-screen px-12">After</section>
    </div>
  )
}
