const PICS = [1060, 1061, 1062, 1063, 1064].map((id, i) => ({ src: `https://picsum.photos/id/${id}/1000/700`, alt: `صورة ${i + 1}`, title: `صورة ${i + 1}` }));

export default function Screen() {
  return (
    <main dir="rtl" className="min-h-screen bg-emerald-950 text-emerald-50 px-16 py-12 font-sans">
      <h1 className="text-4xl font-semibold">معرض الصور</h1>
      <div className="mt-8">
        <AnimatedCarousel items={PICS} perView={2.3} loop thumbnails pagination="bar" label="معرض" />
      </div>
    </main>
  );
}
