export default function Screen() {
  return (
    <div className="min-h-[200vh] bg-neutral-950 text-white font-sans px-12 py-24">
      <AnimatedScrollHighlight look="marker" color="#a3e635" className="text-4xl font-semibold leading-snug max-w-3xl">
        A lime highlighter sweeps behind this statement and the words must stay readable over it, in a dark ink, all the way to the last one.
      </AnimatedScrollHighlight>
    </div>
  )
}
