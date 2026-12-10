const PICS = [1015, 1016, 1018, 1019, 1036].map((id, i) => ({ src: `https://picsum.photos/id/${id}/1200/900`, alt: 'Pic ' + (i + 1) }));
export default function Screen() {
  return (
    <main className="min-h-[2400px] bg-white text-zinc-900 font-sans px-10 py-8">
      <h1 className="text-3xl">A long page</h1>
      <div className="h-[200px]" />
      <AnimatedCarousel id="v" items={PICS} vertical loop className="h-[420px]" label="Vertical" />
      <div className="h-[1200px]" />
    </main>
  );
}
