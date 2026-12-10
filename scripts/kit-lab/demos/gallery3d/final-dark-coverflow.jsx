const HUES = [12, 28, 45, 160, 190, 210, 235, 260, 290, 330, 350, 95, 140, 175, 200, 220, 250, 275, 305, 320, 5, 60, 120, 240];
const art = (i) => {
  const h = HUES[i % HUES.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h},70%,78%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360},60%,45%)"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/><circle cx="420" cy="230" r="90" fill="hsl(${(h + 180) % 360},80%,85%)"/><path d="M0 620 L170 420 L300 560 L430 380 L600 600 L600 800 L0 800Z" fill="hsl(${h},45%,25%)"/><text x="40" y="110" font-family="Arial" font-size="96" font-weight="700" fill="white" opacity=".9">${String(i + 1).padStart(2, '0')}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
};
const NAMES = ["Fjord","Canyon","Ridge","Shoreline","Meadow","Dune","Aurora","Eagle","Pines","Portrait","Harbour","Skyline","Falls","Peaks","Forest","Glacier","Cliffs","Valley","Marsh","Delta"];
const CATS = ["nature","ville","nature","mer","nature","nature","ciel","animaux","animaux","gens","mer","ville","nature","nature","nature","nature","mer","nature","nature","nature"];
const ITEMS = NAMES.map((t, i) => ({ src: art(i), alt: t, title: t, caption: "Série " + String(i + 1).padStart(2, "0") + " — tirage argentique", cat: CATS[i] }));

export default function Screen() {
  const [open, setOpen] = React.useState(null);
  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 font-sans">
      <nav className="flex items-center justify-between px-6 md:px-12 py-5 border-b border-white/10">
        <span className="font-semibold tracking-tight">Atelier Nord</span>
        <div className="hidden md:flex gap-8 text-sm opacity-70"><a>Travaux</a><a>Studio</a><a>Contact</a></div>
      </nav>
      <section className="px-6 md:px-12 pt-12 pb-16">
        <p className="text-xs uppercase tracking-[0.3em] opacity-60">Portfolio</p>
        <h1 className="mt-3 text-4xl md:text-6xl font-semibold tracking-tight">Vingt paysages du Nord</h1>
        <AnimatedGallery id="g" layout="coverflow" items={ITEMS.slice(0, 12)} label="Galerie de photos" labels={{ prev: "Précédente", next: "Suivante", pause: "Pause", play: "Lecture" }} onOpen={(it, i) => setOpen(it.title)} className="mt-10" autoplay={4} reflect />
        <p id="opened" className="mt-6 text-sm opacity-60">{open ? "Ouvert : " + open : "Cliquez la photo du milieu pour l'ouvrir."}</p>
      </section>
      <section className="px-6 md:px-12 py-16 grid md:grid-cols-3 gap-8 text-sm opacity-80"><p>Texte un.</p><p>Texte deux.</p><p>Texte trois.</p></section>
    </main>
  );
}
