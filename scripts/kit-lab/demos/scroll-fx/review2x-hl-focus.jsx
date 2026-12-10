const T = "We are a small studio of designers and engineers. We build calm software for people who do careful work, and we take our time doing it, one decision after another, until nothing is left to chance."
export default function Screen() {
  return (
    <div className="bg-white text-neutral-900 font-sans">
      <section className="px-12 pt-16 pb-24 max-w-5xl">
        <AnimatedScrollHighlight id="intro" mode="focus" className="text-5xl font-medium leading-tight">{T}</AnimatedScrollHighlight>
      </section>
      <section className="h-[150vh] bg-neutral-100 px-12 py-24 text-3xl">More content.</section>
    </div>
  )
}
