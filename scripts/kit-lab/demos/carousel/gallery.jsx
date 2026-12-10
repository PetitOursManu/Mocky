const IDS = [1040, 1041, 1042, 1043, 1044, 1045, 1047, 1048, 1049];
const PICS = IDS.map((id, i) => ({ src: `https://picsum.photos/id/${id}/1600/1000`, thumb: `https://picsum.photos/id/${id}/240/150`, alt: `Room ${i + 1}`, caption: `Room ${i + 1} — the north wing` }));

export default function Screen() {
  return (
    <main className="min-h-screen bg-stone-900 text-stone-100 px-24 py-12 font-sans">
      <h1 className="text-3xl font-semibold">The house</h1>
      <div className="mt-6 max-w-4xl">
        <AnimatedCarousel items={PICS} aspect="16/10" thumbnails lightbox zoom parallax pagination="count" label="The house" />
      </div>
    </main>
  );
}
