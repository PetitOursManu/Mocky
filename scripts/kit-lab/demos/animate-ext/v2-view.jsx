export default function Screen() {
  return (
    <main className="bg-white text-slate-900 font-sans">
      <section className="min-h-[70vh] px-6 pt-16 bg-slate-50">
        <Animated id="hero" preset="fade-up" trigger="view" as="h1" className="text-5xl font-black">Hero entrance</Animated>
        <Animated id="sub" preset="blur-in" trigger="view" delay={0.2} as="p" className="mt-4 text-lg text-slate-600">A sub line, delayed.</Animated>
      </section>
      <Animated id="list" preset="fade-up" trigger="view" stagger={0.1} as="ul" className="grid gap-3 p-6">
        {['One', 'Two', 'Three', 'Four'].map((t) => <li key={t} className="rounded-xl border p-6 text-xl font-semibold">{t}</li>)}
      </Animated>
      <section className="h-[900px]" />
      <Animated id="rep" preset="slide-right" trigger="view" repeat as="h2" className="p-6 text-4xl font-bold">Repeats</Animated>
      <section className="h-[600px]" />
    </main>
  )
}
