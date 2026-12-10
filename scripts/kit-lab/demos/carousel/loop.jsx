const IDS = [1011, 1012, 1013, 1014, 1015, 1016, 1018, 1019, 1020, 1021, 1022, 1024];
const PICS = IDS.map((id, i) => ({ src: `https://picsum.photos/id/${id}/1200/800`, alt: `Picture ${i + 1}` }));

export default function Screen() {
  return (
    <main className="min-h-screen bg-white text-zinc-900 py-14 font-sans overflow-hidden">
      <div className="px-16">
        <p className="text-sm font-medium text-zinc-500">Journal</p>
        <h1 className="mt-1 text-4xl font-semibold tracking-tight">Twelve frames, on repeat.</h1>
      </div>
      <div className="mt-8">
        <AnimatedCarousel items={PICS} perView={1.6} gap={20} loop autoplay={2600} pagination="dots-scale" arrows="sides" aspect="3/2" label="Journal" />
      </div>
    </main>
  );
}
