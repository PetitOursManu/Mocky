// Pictures as data: SVGs, the only kind the capture's still copy may draw
// besides Mocky's own library (a picture from another site is never drawn).
const pic = (a, b, label) =>
  'data:image/svg+xml;utf8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><circle cx="560" cy="220" r="120" fill="#fff" fill-opacity=".35"/><text x="60" y="520" font-family="sans-serif" font-size="96" font-weight="700" fill="#fff">${label}</text></svg>`);
const PICS = [
  ['#f97316', '#db2777', 'One'], ['#0ea5e9', '#6366f1', 'Two'], ['#22c55e', '#0d9488', 'Three'],
  ['#eab308', '#ef4444', 'Four'], ['#a855f7', '#ec4899', 'Five'], ['#14b8a6', '#3b82f6', 'Six'],
].map(([a, b, l]) => ({ src: pic(a, b, l), alt: l, title: l }));

export default function Screen() {
  return (
    <main className="min-h-screen bg-white text-zinc-900 px-12 py-8 font-sans space-y-8">
      <div className="grid grid-cols-2 gap-10">
        <AnimatedCarousel items={PICS} effect="coverflow" loop aspect="4/3" pagination="dots-scale" label="Coverflow" />
        <AnimatedCarousel items={PICS} perView={1.3} loop parallax thumbnails pagination="count" arrows="sides" label="Parallax" />
      </div>
      <div className="grid grid-cols-2 gap-10 items-start">
        <AnimatedLightbox items={PICS} className="grid grid-cols-3 gap-3" />
        <div>
          <AnimatedCarousel items={PICS} perView={2} pagination="bar" label="Bar" />
          <div className="mt-6"><AnimatedRuler min={0} max={50} defaultValue={18} unit="°" label="Angle" /></div>
        </div>
      </div>
    </main>
  );
}
