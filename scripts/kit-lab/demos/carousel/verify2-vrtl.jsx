export default function Screen() {
  const news = ['Version 4.2 is out', 'New pricing for teams', 'We are hiring in Lyon'];
  return (
    <main className="min-h-screen bg-zinc-900 text-white p-6 grid md:grid-cols-2 gap-8 font-sans">
      <div>
        <h2 className="text-xl font-semibold mb-3">News</h2>
        <AnimatedCarousel id="vert" vertical loop autoplay={2500} label="News" className="h-64">
          {news.map((t) => (
            <article key={t} className="h-full rounded-xl bg-zinc-800 p-5"><h3 className="text-lg">{t}</h3><a href="#" className="underline text-sm">Read</a></article>
          ))}
        </AnimatedCarousel>
      </div>
      <div dir="rtl">
        <h2 className="text-xl font-semibold mb-3">آراء</h2>
        <AnimatedCarousel id="rtl" loop perView={1.2} label="آراء">
          {['ممتاز', 'رائع', 'جيد جدا'].map((t) => (
            <div key={t} className="h-40 rounded-xl bg-emerald-700 p-5 text-2xl">{t}</div>
          ))}
        </AnimatedCarousel>
      </div>
    </main>
  );
}
