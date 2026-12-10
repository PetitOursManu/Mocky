export default function Screen() {
  return (
    <div className="bg-neutral-900 text-white">
      <div className="h-[40vh] p-6 text-3xl">Before</div>
      <AnimatedHorizontal gap="4vw" inset="8vw" indicator className="bg-neutral-950">
        {[1,2,3,4].map(i=>(<div key={i} className="w-[76vw] h-[60vh] shrink-0 rounded-2xl bg-indigo-700 p-6 text-3xl">Card {i}</div>))}
      </AnimatedHorizontal>
      <div className="h-[60vh] p-6 text-3xl">After</div>
    </div>
  )
}
