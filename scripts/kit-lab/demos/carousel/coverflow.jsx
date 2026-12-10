const IDS = [100, 101, 102, 103, 104, 106, 107, 108];
const PICS = IDS.map((id, i) => ({ src: `https://picsum.photos/id/${id}/900/900`, alt: `Album ${i + 1}`, title: `Album ${i + 1}` }));

export default function Screen() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-zinc-100 to-white text-zinc-900 py-14 font-sans">
      <h1 className="text-center text-4xl font-semibold tracking-tight">Now playing</h1>
      <div className="mx-auto mt-10 max-w-5xl">
        <AnimatedCarousel items={PICS} effect="coverflow" loop defaultIndex={3} aspect="1/1" pagination="none" label="Albums" />
      </div>
    </main>
  );
}
