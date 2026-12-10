export default function Screen() {
  return (
    <main className="min-h-screen bg-zinc-950 p-10 font-sans text-white">
      <div className="grid grid-cols-3 gap-6">
        <AnimatedExpand eyebrow="Hover me" title="Card with transition-all" summary="A model's usual hover polish" className="h-64 rounded-3xl bg-indigo-600 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl">
          <p>Body text in the dark page.</p>
          <button className="mt-4 rounded bg-white px-3 py-1 text-black">Inside button</button>
        </AnimatedExpand>
        <AnimatedExpand image="https://picsum.photos/id/1018/800/600" title="Picture card" className="h-64 rounded-3xl">
          <p>Body on a dark page with a picture.</p>
        </AnimatedExpand>
      </div>
    </main>
  )
}
