const PHOTOS = [1060, 1062, 1063, 1064, 1069].map((id, i) => ({
  src: `https://picsum.photos/id/${id}/1400/1050`,
  thumb: `https://picsum.photos/id/${id}/300/225`,
  alt: `Lampe Arca, vue ${i + 1}`,
}));
const PROJECTS = [
  { src: 'https://picsum.photos/id/1031/1200/900', alt: 'Loft à Lyon', title: 'Loft, Lyon', caption: '2024' },
  { src: 'https://picsum.photos/id/1033/1200/900', alt: 'Maison à Nantes', title: 'Maison, Nantes', caption: '2023' },
  { src: 'https://picsum.photos/id/1035/1200/900', alt: 'Atelier à Lille', title: 'Atelier, Lille', caption: '2023' },
  { src: 'https://picsum.photos/id/1037/1200/900', alt: 'Chalet', title: 'Chalet, Annecy', caption: '2022' },
  { src: 'https://picsum.photos/id/1038/1200/900', alt: 'Bureau', title: 'Bureau, Paris', caption: '2021' },
];
const REVIEWS = [
  { q: 'La lumière est parfaite le soir, chaude sans être jaune.', a: 'Camille R.' },
  { q: 'Montée en cinq minutes, et le variateur est très doux.', a: 'Hugo B.' },
  { q: 'Elle change toute la pièce. Je l’ai recommandée trois fois.', a: 'Inès M.' },
  { q: 'Le laiton vieillit bien, aucun regret.', a: 'Paul T.' },
];

export default function Screen() {
  const [warmth, setWarmth] = useState(2700);
  const [slide, setSlide] = useState(0);
  return (
    <main className="min-h-screen bg-stone-50 text-stone-900 font-sans">
      <section className="mx-auto max-w-6xl px-5 md:px-10 py-10 grid md:grid-cols-2 gap-10 items-start">
        <div>
          <AnimatedCarousel id="prod" items={PHOTOS} thumbnails lightbox aspect="4/3" label="Photos du produit" lang="fr" onChange={setSlide} />
          <p id="slide-out" className="mt-2 text-xs text-stone-500">Photo {slide + 1}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-stone-500">Luminaire</p>
          <h1 className="mt-2 text-4xl font-semibold">Lampe Arca</h1>
          <p className="mt-3 text-stone-600">Laiton brossé, abat-jour en lin. Réglez la température de la lumière.</p>
          <div className="mt-8">
            <AnimatedRuler min={2200} max={4000} step={100} majorEvery={5} defaultValue={2700} unit="K" label="Température" onChange={setWarmth} />
            <p id="warm-out" className="mt-2 text-sm text-stone-500">{warmth} K</p>
          </div>
          <button className="mt-8 w-full rounded-full bg-stone-900 text-white py-3">Ajouter au panier — 249 €</button>
        </div>
      </section>
      <section className="bg-stone-900 text-white py-14">
        <div className="mx-auto max-w-6xl px-5 md:px-10">
          <h2 className="text-2xl font-semibold">Nos réalisations</h2>
          <div className="mt-6">
            <AnimatedCarousel id="proj" items={PROJECTS} perView={{ base: 1.2, md: 3 }} effect="scale" loop autoplay={4000} pagination="dots-scale" arrows="sides" label="Nos réalisations" lang="fr" />
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 md:px-10 py-14">
        <h2 className="text-2xl font-semibold">Avis</h2>
        <div className="mt-6">
          <AnimatedCarousel id="rev" perView={{ base: 1, md: 2 }} pagination="count" label="Avis clients" lang="fr">
            {REVIEWS.map((r) => (
              <figure key={r.a} className="h-full rounded-2xl bg-white p-6 shadow-sm border border-stone-200">
                <blockquote className="text-lg">“{r.q}”</blockquote>
                <figcaption className="mt-4 text-sm text-stone-500">{r.a}</figcaption>
              </figure>
            ))}
          </AnimatedCarousel>
        </div>
        <h2 className="mt-14 text-2xl font-semibold">Galerie</h2>
        <AnimatedLightbox items={PROJECTS} lang="fr" className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3" />
      </section>
    </main>
  );
}
