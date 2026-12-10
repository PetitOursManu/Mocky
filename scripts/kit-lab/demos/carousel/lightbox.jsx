const IDS = [200, 201, 202, 203, 204, 206, 208, 209];
const PICS = IDS.map((id, i) => ({ src: `https://picsum.photos/id/${id}/1400/${i % 3 === 0 ? 1800 : 1000}`, thumb: `https://picsum.photos/id/${id}/500/500`, alt: `Plate ${i + 1}`, caption: `Plate ${i + 1}` }));

export default function Screen() {
  return (
    <main className="min-h-screen bg-white text-neutral-900 px-16 py-12 font-sans">
      <h1 className="text-4xl font-semibold tracking-tight">Plates</h1>
      <p className="mt-2 text-neutral-500">Tap a picture.</p>
      <AnimatedLightbox items={PICS} className="mt-8 grid grid-cols-4 gap-4" thumbClassName="aspect-square rounded-2xl" />
    </main>
  );
}
