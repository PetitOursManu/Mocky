const QUOTES = [
  { q: 'They shipped our new site in three weeks and the conversion rate went up by a third. I have never worked with a team this calm under pressure.', who: 'Ana Ruiz', role: 'CMO, Fieldwork' },
  { q: 'Short and sweet.', who: 'Tom Lee', role: 'Founder, Hatch' },
  { q: 'The carousel finally works on phones. Our product pages feel like an app now, and the support tickets about images vanished.', who: 'Mina Sato', role: 'Head of product, Kumo' },
  { q: 'A dependable partner.', who: 'Léa Martin', role: 'CEO, Atelier' },
];

export default function Screen() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 font-sans py-12">
      <section className="flex flex-col items-center px-10">
        <h2 className="text-3xl font-semibold">What clients say</h2>
        <AnimatedCarousel id="t1" loop autoplay={2500} perView={{ base: 1, lg: 2 }} label="Testimonials" className="mt-8 max-w-5xl">
          {QUOTES.map((t) => (
            <figure key={t.who} className="h-full rounded-2xl border border-white/10 bg-white/5 p-8 flex flex-col justify-between">
              <blockquote className="text-lg leading-relaxed">“{t.q}”</blockquote>
              <figcaption className="mt-6 text-sm text-slate-400"><span className="font-semibold text-slate-100">{t.who}</span> — {t.role} <a href="#x" className="underline">read</a></figcaption>
            </figure>
          ))}
        </AnimatedCarousel>
      </section>
      <section className="mt-12 px-10">
        <p className="text-sm text-slate-400">fade + bar, 3 items, perView 4 on a slide</p>
        <div className="grid grid-cols-2 gap-8 mt-4">
          <AnimatedCarousel id="t2" items={['https://picsum.photos/id/10/800/600','https://picsum.photos/id/11/800/600','https://picsum.photos/id/12/800/600']} effect="fade" pagination="bar" arrows="sides" label="Fade bar" />
          <AnimatedCarousel id="t3" items={['https://picsum.photos/id/13/800/600','https://picsum.photos/id/14/800/600','https://picsum.photos/id/15/800/600']} perView={4} label="Too many per view" />
        </div>
      </section>
      <section className="mt-12 px-10">
        <p className="text-sm text-slate-400">AnimatedLightbox with a flex-wrap class</p>
        <AnimatedLightbox items={[16,17,18,19].map(id => ({ src: `https://picsum.photos/id/${id}/800/600`, alt: 'p'+id }))} className="flex flex-wrap gap-4 mt-4" />
      </section>
    </main>
  );
}
