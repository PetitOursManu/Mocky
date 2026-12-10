const P = ["The last paragraph of a page is where a spotlight gets tested, because the page runs out before its lines can climb to the middle of the window.", "Each of these lines should still be lit one after another, and never all at once, nor left grey at the bottom."]
export default function Screen() {
  return (
    <div className="bg-neutral-950 text-white font-sans">
      <section className="h-[150vh] px-12 py-24 text-6xl font-bold">Intro.</section>
      <section className="px-12 py-16 max-w-4xl"><AnimatedScrollHighlight mode="focus" paragraphs={P} className="text-4xl font-medium leading-snug space-y-6" /></section>
      <footer className="px-12 py-8 text-sm text-white/50">© 2026</footer>
    </div>
  )
}
