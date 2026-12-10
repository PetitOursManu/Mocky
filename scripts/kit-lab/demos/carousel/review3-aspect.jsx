const P = [10, 11, 12].map((id) => ({ src: `https://picsum.photos/id/${id}/800/600`, alt: 'p' + id }));
export default function Screen() {
  return (
    <main className="min-h-screen bg-white p-8 grid grid-cols-3 gap-6 font-sans text-sm">
      <div><p>aspect="square"</p><AnimatedCarousel id="a1" items={P} aspect="square" label="a" /></div>
      <div><p>aspect="video"</p><AnimatedCarousel id="a2" items={P} aspect="video" label="b" /></div>
      <div><p>aspect="auto"</p><AnimatedCarousel id="a3" items={P} aspect="auto" label="c" /></div>
      <div><p>aspect={16/9}</p><AnimatedCarousel id="a4" items={P} aspect={16/9} label="d" /></div>
      <div><p>aspect="3 / 4"</p><AnimatedCarousel id="a5" items={P} aspect="3 / 4" label="e" /></div>
      <div><p>slideClassName="h-64"</p><AnimatedCarousel id="a6" items={P} slideClassName="h-64" label="f" /></div>
    </main>
  );
}
