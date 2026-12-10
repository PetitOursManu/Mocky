const PICS = [1015, 1016, 1018, 1019, 1036, 1039].map((id, i) => ({ image: `https://picsum.photos/id/${id}/1200/900`, name: 'Pic ' + (i + 1) }));
const OK = PICS.map(p => ({ src: p.image, alt: p.name }));

export default function Screen() {
  return (
    <main className="min-h-screen bg-zinc-900 text-white font-sans px-10 py-8">
      <section className="flex flex-col items-center text-center">
        <h2 className="text-xl font-semibold">Lightbox grid in a centred column</h2>
        <AnimatedLightbox items={OK} className="mt-4 grid grid-cols-3 gap-3" />
      </section>
      <section className="mt-8">
        <h2 className="text-xl font-semibold">items with image/name keys (wrong keys)</h2>
        <div id="wrong" className="mt-4 border border-dashed border-white/30 min-h-[40px]">
          <AnimatedCarousel items={PICS} label="Wrong keys" />
        </div>
      </section>
      <section className="mt-8 flex flex-col items-center">
        <h2 className="text-xl font-semibold">Ruler with a width class</h2>
        <AnimatedRuler className="w-80 mt-4" min={0} max={50} defaultValue={20} unit="°" label="Angle" accent="#f97316" />
      </section>
    </main>
  );
}
