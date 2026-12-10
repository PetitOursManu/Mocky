const TEXT = "We design interfaces that feel inevitable. Every line of a page is a decision about attention, and we make those decisions out loud, with the reader, one sentence at a time until nothing is left to chance."
export default function Screen() {
  return (
    <div className="bg-stone-50 text-stone-900 font-sans">
      <section className="h-screen flex items-center px-12"><h1 className="text-7xl font-bold">Read along.</h1></section>
      <section className="px-12 py-24 max-w-4xl"><AnimatedScrollHighlight className="text-5xl font-medium leading-tight">{TEXT}</AnimatedScrollHighlight></section>
      <section className="px-12 py-24 max-w-4xl"><AnimatedScrollHighlight look="marker" className="text-4xl font-medium leading-snug">{TEXT}</AnimatedScrollHighlight></section>
      <section className="px-12 py-24 max-w-4xl"><AnimatedScrollHighlight mode="focus" paragraphs={[TEXT, TEXT]} className="text-3xl leading-snug space-y-8" /></section>
      <section className="h-screen" />
    </div>
  )
}
