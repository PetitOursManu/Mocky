const QUOTES = [
  ['“It simply works. We shipped in a week.”', 'Ana, Lumen'],
  ['“Our checkout conversion went up by a fifth.”', 'Marc, Oaken'],
  ['“The best onboarding I have seen this year.”', 'Jo, Field'],
  ['“Support answered before I finished typing.”', 'Sam, Kite'],
  ['“We replaced three tools with this one.”', 'Lea, North'],
  ['“Clean, fast, and nothing to configure.”', 'Tom, Brick'],
  ['“The team actually enjoys using it.”', 'Iris, Moss'],
];

export default function Screen() {
  return (
    <main className="min-h-screen bg-amber-50 text-stone-900 px-16 py-14 font-sans">
      <h1 className="text-4xl font-semibold tracking-tight">What teams say</h1>
      <div className="mt-8">
        <AnimatedCarousel perView={{ base: 1, md: 3 }} gap={24} pagination="bar" arrows="below" snap={false} label="Testimonials">
          {QUOTES.map(([q, who]) => (
            <figure key={who} className="h-full rounded-2xl bg-white p-8 ring-1 ring-stone-200">
              <blockquote className="text-xl leading-snug">{q}</blockquote>
              <figcaption className="mt-6 text-sm text-stone-500">{who}</figcaption>
            </figure>
          ))}
        </AnimatedCarousel>
      </div>
    </main>
  );
}
