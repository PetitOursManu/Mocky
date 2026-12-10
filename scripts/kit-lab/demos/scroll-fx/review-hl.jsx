const TEXT = "Nous construisons des interfaces calmes. Chaque ligne est une décision, prise à voix haute, avec le lecteur, une phrase après l'autre, jusqu'à ce que rien ne soit laissé au hasard."
export default function Screen() {
  return (
    <div className="bg-neutral-950 text-white font-sans">
      <section className="h-screen flex items-center px-12"><h1 className="text-7xl font-bold">Lire.</h1></section>
      <section className="px-12 py-24 max-w-4xl"><AnimatedScrollHighlight id="manifesto" aria-label="Manifeste" look="marker" color="#a3e635" className="text-5xl font-medium leading-tight">{TEXT}</AnimatedScrollHighlight></section>
      <section className="px-12 pt-12 pb-16 max-w-4xl"><AnimatedScrollHighlight className="text-4xl font-medium leading-snug">{TEXT}</AnimatedScrollHighlight></section>
      <footer className="px-12 py-8 text-sm text-white/50">© 2026</footer>
    </div>
  )
}
