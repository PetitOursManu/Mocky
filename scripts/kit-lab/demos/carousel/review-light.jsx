const QUOTES = [
  { q: 'They rebuilt our site in two weeks.', who: 'Ana, Lumen' },
  { q: 'Clear, fast, and kind.', who: 'Marc, Orbe' },
  { q: 'The best agency we have worked with.', who: 'Sofia, Kite' },
  { q: 'Every deadline met.', who: 'Jon, Fern' },
  { q: 'Our conversion doubled.', who: 'Lea, Nord' },
  { q: 'Would hire again.', who: 'Tom, Pike' },
  { q: 'Thoughtful people.', who: 'Ines, Mira' },
  { q: 'Superb craft.', who: 'Raf, Dune' },
  { q: 'On time, on budget.', who: 'Eva, Sol' },
  { q: 'A real partner.', who: 'Kai, Opal' },
];

export default function Screen() {
  const [show, setShow] = useState(true);
  return (
    <main className="min-h-screen bg-stone-100 text-stone-900 px-12 py-10 font-sans">
      <button id="toggle" onClick={() => setShow(s => !s)} className="rounded bg-stone-900 text-white px-3 py-1 text-sm">toggle</button>
      <h2 className="mt-4 text-3xl font-semibold">What clients say</h2>
      {show && (
        <AnimatedCarousel id="tq" label="Testimonials" perView={{ base: 1, md: 2, lg: 3 }} loop autoplay={2500} pagination="dots-scale" gap={20} className="mt-6">
          {QUOTES.map((t, i) => (
            <figure key={i} className="h-full rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
              <blockquote className="text-lg leading-snug">“{t.q}”</blockquote>
              <figcaption className="mt-4 text-sm text-stone-500">{t.who}</figcaption>
              <a href="#" className="mt-3 inline-block text-sm underline">Read case</a>
            </figure>
          ))}
        </AnimatedCarousel>
      )}
      <div className="mt-8">
        <AnimatedCarousel id="fd" items={QUOTES.slice(0,4).map((q,i)=>({src:`https://picsum.photos/id/${1050+i}/1200/700`, alt:q.who, title:q.q}))} effect="fade" arrows="sides" pagination="count" aspect="16/7" label="Fade" />
      </div>
    </main>
  );
}
