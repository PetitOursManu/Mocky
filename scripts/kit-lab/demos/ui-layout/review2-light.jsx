export default function Screen() {
  return (
    <main className="min-h-screen bg-white p-8 font-sans text-zinc-900">
      <AnimatedTabs indicatorClassName="bg-zinc-900" tabs={[{ label: 'Monthly' }, { label: 'Yearly' }]} />
      <div className="mt-8 grid grid-cols-3 gap-5 w-[900px]">
        <AnimatedExpand eyebrow="Note" title="A card with no picture" summary="Amber background, light page" className="h-56 rounded-3xl bg-amber-100">
          <p className="text-zinc-700">Body on a light page.</p>
          {Array.from({ length: 6 }, (_, i) => <p key={i} className="mt-3 text-zinc-600">Paragraph {i + 1}.</p>)}
        </AnimatedExpand>
        <AnimatedExpand id="pic" image="https://picsum.photos/id/1015/900/700" eyebrow="Trip" title="Fjords in a week" className="h-56 rounded-3xl">
          <p>Body</p>
        </AnimatedExpand>
        <AnimatedDialog trigger="Subscribe" triggerClassName="rounded-full bg-indigo-600 px-5 py-3 text-white" title="Get the letter" description="One email a week.">
          <input data-autofocus className="w-full rounded-lg border px-3 py-2" placeholder="you@example.com" />
          <button data-close className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-white">Done</button>
        </AnimatedDialog>
      </div>
    </main>
  )
}
