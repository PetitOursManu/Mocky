const pics = (ids, w, h) => ids.map((id, i) => ({ src: `https://picsum.photos/id/${id}/${w}/${h}`, alt: `Card ${i + 1}` }));

export default function Screen() {
  return (
    <main className="min-h-screen bg-zinc-100 text-zinc-900 py-10 font-sans space-y-12 overflow-hidden">
      <section>
        <p className="px-16 text-sm font-medium text-zinc-500">effect="arc"</p>
        <AnimatedCarousel items={pics([110, 111, 112, 113, 114, 115, 116], 600, 800)} effect="arc" perView={4} loop aspect="3/4" pagination="none" arrows="none" bleed label="Arc" className="mt-4 mx-auto max-w-4xl" />
      </section>
      <section className="grid grid-cols-2 gap-12 px-16">
        <div>
          <p className="text-sm font-medium text-zinc-500">effect="scale"</p>
          <AnimatedCarousel items={pics([120, 121, 122, 123, 124], 900, 600)} effect="scale" aspect="3/2" pagination="dots" label="Scale" className="mt-4" />
        </div>
        <div>
          <p className="text-sm font-medium text-zinc-500">effect="fade"</p>
          <AnimatedCarousel items={pics([130, 131, 132, 133], 900, 600)} effect="fade" loop aspect="3/2" arrows="sides" label="Fade" className="mt-4" />
        </div>
      </section>
    </main>
  );
}
