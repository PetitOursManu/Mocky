export default function Screen() {
  const stories = [
    { id: 1, eyebrow: 'Travel', title: '5 inspiring apps for your next trip', image: 'https://picsum.photos/id/1018/1200/900', summary: 'Plan, pack and go.' },
    { id: 2, eyebrow: 'How to', title: 'Contemplate the meaning of life twice a day', image: 'https://picsum.photos/id/1043/1200/900' },
    { id: 3, eyebrow: 'Steps', title: 'Urban exploration apps for the vertically inclined', image: 'https://picsum.photos/id/1067/1200/900' },
  ]
  return (
    <main className="min-h-screen bg-white px-10 py-10 font-sans text-zinc-900">
      <h1 className="text-3xl font-bold tracking-tight">Today</h1>
      <div className="mt-6 grid grid-cols-3 gap-5">
        {stories.map((s) => (
          <AnimatedExpand key={s.id} image={s.image} eyebrow={s.eyebrow} title={s.title} summary={s.summary} className="h-72 rounded-3xl">
            <p className="text-lg text-zinc-600">Love to travel? So do the makers of these five subscription apps. For a small monthly fee, they will help you find the best deals on flights, hotels and everything in between.</p>
            <p className="mt-4 text-zinc-600">Plan your perfect itinerary with intelligent recommendations based on your interests, time and budget.</p>
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="mt-6 flex items-center gap-4 rounded-2xl bg-zinc-100 p-4"><div className="h-12 w-12 rounded-xl bg-zinc-300" /><div><p className="font-semibold">App number {n}</p><p className="text-sm text-zinc-500">Travel · Free</p></div></div>
            ))}
          </AnimatedExpand>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-3 gap-5">
        <AnimatedExpand eyebrow="No picture" title="A card in a colour of its own" summary="Opens in its colour." className="h-48 rounded-3xl bg-indigo-600 text-white">
          <p className="text-zinc-700">The body sits on the page's own surface.</p>
        </AnimatedExpand>
      </div>
    </main>
  )
}
