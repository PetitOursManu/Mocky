const PICS = [1015, 1016, 1018, 1019, 1036].map((id, i) => ({ src: `https://picsum.photos/id/${id}/1200/900`, alt: 'Pic ' + (i + 1), title: 'Title ' + (i + 1) }));

export default function Screen() {
  return (
    <main className="min-h-screen bg-white text-neutral-900 font-sans">
      <section id="s1" className="flex flex-col items-center text-center px-10 py-8 bg-amber-50">
        <h2 className="text-2xl font-semibold">Centered flex column parent</h2>
        <AnimatedCarousel items={PICS} label="Centered" className="mt-6" />
      </section>
      <section id="s2" className="grid place-items-center px-10 py-8 bg-sky-50">
        <h2 className="text-2xl font-semibold">place-items-center grid parent</h2>
        <AnimatedCarousel items={PICS} perView={3} label="Grid" />
      </section>
      <section id="s3" className="flex gap-6 items-center px-10 py-8 bg-lime-50">
        <div className="w-64 shrink-0"><h2 className="text-2xl font-semibold">Flex row parent</h2></div>
        <AnimatedCarousel items={PICS} perView={2} label="Row" />
      </section>
    </main>
  );
}
