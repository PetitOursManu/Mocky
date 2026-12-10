const PH = [1060, 1062, 1063, 1064, 1069, 1070, 1071].map((id, i) => ({ src: `https://picsum.photos/id/${id}/1400/1050`, alt: `Vue ${i + 1}` }));
export default function Screen() {
  return (
    <main className="min-h-screen bg-white font-sans p-6 flex flex-col items-center gap-6"><style>{".mocky-ca-strip{contain:inline-size}"}</style>
      <section id="a" className="flex flex-col items-center"><AnimatedCarousel items={PH} thumbnails label="a" /></section><section id="c" className="flex flex-col items-center"><AnimatedCarousel items={PH} label="c" /></section>
      <section id="b" className="grid place-items-center"><AnimatedCarousel items={PH} thumbnails label="b" /></section>
    </main>
  );
}
