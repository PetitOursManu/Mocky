const IDS = [1050, 1051, 1052, 1053, 1054, 1055];
const PICS = IDS.map((id, i) => ({ src: `https://picsum.photos/id/${id}/900/1100`, alt: `Look ${i + 1}`, title: `Look ${i + 1}` }));

export default function Screen() {
  return (
    <main className="min-h-screen bg-black text-white px-16 py-10 font-sans flex gap-16 items-center">
      <div className="w-72">
        <p className="text-sm uppercase tracking-widest text-white/50">Spring</p>
        <h1 className="mt-2 text-5xl font-semibold">The lookbook</h1>
      </div>
      <AnimatedCarousel items={PICS} vertical perView={1.25} gap={14} className="h-[700px] w-[460px]" label="Lookbook" />
    </main>
  );
}
