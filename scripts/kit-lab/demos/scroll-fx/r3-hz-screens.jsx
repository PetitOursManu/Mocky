export default function Screen() {
  return (
    <div className="bg-neutral-900 text-white">
      <div className="h-[60vh] p-12 text-4xl">Before</div>
      <AnimatedHorizontal inset={48} className="bg-neutral-950">
        {[1,2,3].map(i=>(<div key={i} className="w-screen shrink-0 min-h-screen flex items-center justify-center text-6xl rounded-3xl bg-indigo-700">Panel {i}</div>))}
      </AnimatedHorizontal>
      <div className="h-[60vh] p-12 text-4xl">After</div>
    </div>
  )
}
