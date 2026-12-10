const PH = [1060, 1062, 1063, 1064, 1069, 1070, 1071].map((id, i) => ({ src: `https://picsum.photos/id/${id}/1400/1050`, alt: `Vue ${i + 1}` }));
export default function Screen() {
  return (
    <main className="min-h-screen bg-white text-stone-900 font-sans px-5 py-6 space-y-6"><style>{".mocky-ca-strip{contain:inline-size}"}</style>
      <section id="a" className="grid md:grid-cols-2 gap-6"><div><p>no thumbs</p><AnimatedCarousel items={PH} label="a" /></div><p>side</p></section>
      <section id="b" className="grid md:grid-cols-2 gap-6"><div><p>thumbnails</p><AnimatedCarousel items={PH} thumbnails label="b" /></div><p>side</p></section>
      <section id="c" className="flex flex-col md:flex-row gap-6"><div className="md:w-1/2"><p>flex col + thumbnails</p><AnimatedCarousel items={PH} thumbnails label="c" /></div><p>side</p></section>
      <section id="d" className="grid md:grid-cols-2 gap-6"><div><p>pagination bar</p><AnimatedCarousel items={PH} pagination="bar" label="d" /></div><p>side</p></section>
      <section id="e" className="grid md:grid-cols-2 gap-6"><div><p>ruler</p><AnimatedRuler min={0} max={100} label="e" /></div><p>side</p></section>
    </main>
  );
}
