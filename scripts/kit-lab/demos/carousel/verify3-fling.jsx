const CARDS = Array.from({ length: 12 }, (_, i) => ({ t: 'Project ' + (i + 1) }));
export default function Screen() {
  return (
    <main className="min-h-screen bg-white p-8 font-sans">
      <h2 className="text-2xl font-semibold">Work</h2>
      <div className="mt-6">
        <AnimatedCarousel id="work" perView={{ base: 1, md: 3 }} label="Work">
          {CARDS.map((c, i) => (
            <a key={c.t} id={'lnk-' + i} href={'#p' + i} className="block h-48 rounded-2xl bg-slate-200 p-6 text-xl font-semibold">{c.t}</a>
          ))}
        </AnimatedCarousel>
      </div>
      <div className="mt-10">
        <AnimatedCarousel id="divs" perView={{ base: 1, md: 3 }} label="Divs">
          {CARDS.map((c, i) => (
            <div key={c.t} id={"div-" + i} className="block h-48 rounded-2xl bg-amber-200 p-6 text-xl font-semibold">{c.t}</div>
          ))}
        </AnimatedCarousel>
      </div>
      <div className="mt-10">
        <AnimatedCarousel id="items" perView={{ base: 1, md: 3 }} items={CARDS.map((c, i) => ({ src: 'https://picsum.photos/seed/c' + i + '/600/400', alt: c.t, title: c.t, href: '#x' + i }))} label="Items" />
      </div>
    </main>
  );
}
