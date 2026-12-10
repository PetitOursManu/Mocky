export default function Screen() {
  return (
    <main className="min-h-screen bg-zinc-950 px-5 py-8 font-sans text-white">
      <h1 className="text-2xl font-bold">Projects</h1>
      <div className="mt-5 space-y-4">
        <AnimatedExpand layout="full" image="https://picsum.photos/id/1036/900/700" eyebrow="Case study" title="A brand for a mountain hut" className="h-56 rounded-3xl">
          <p className="text-zinc-300">Twelve weeks, three people, one hut at 2,400 metres.</p>
          {[1, 2, 3, 4, 5, 6].map((n) => <p key={n} className="mt-4 text-zinc-400">Paragraph {n} of the story, long enough to make the view scroll on a phone.</p>)}
        </AnimatedExpand>
        <AnimatedExpand image="https://picsum.photos/id/1039/900/700" eyebrow="Case study" title="Signage for a lake" className="h-56 rounded-3xl"><p>Body</p></AnimatedExpand>
      </div>
    </main>
  )
}
