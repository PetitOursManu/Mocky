const pic = (a, b, label) =>
  'data:image/svg+xml;utf8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="${a}"/><circle cx="560" cy="220" r="120" fill="${b}"/><text x="60" y="520" font-family="sans-serif" font-size="120" font-weight="700" fill="#fff">${label}</text></svg>`);
const COL = ['#f97316','#0ea5e9','#22c55e','#eab308','#a855f7','#14b8a6','#ef4444','#6366f1','#84cc16','#ec4899','#06b6d4','#f59e0b'];
const PICS = COL.map((c, i) => ({ src: pic(c, '#ffffff55', String(i + 1)), alt: 'Card ' + (i + 1) }));

export default function Screen() {
  return (
    <main className="min-h-screen bg-white text-zinc-900 font-sans p-10 grid grid-cols-2 gap-10">
      <AnimatedCarousel id="a" items={PICS} perView={1.4} pagination="dots-scale" label="Scaled dots" />
      <AnimatedCarousel id="b" items={PICS} perView={2} loop pagination="bar" label="Bar loop" />
      <AnimatedCarousel id="c" items={PICS} effect="coverflow" loop pagination="count" label="Count" />
      <AnimatedCarousel id="d" items={PICS} perView={3} snap={false} pagination="bar" arrows="sides" label="Free" />
    </main>
  );
}
