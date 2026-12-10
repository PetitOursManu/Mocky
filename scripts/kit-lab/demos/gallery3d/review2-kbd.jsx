const HUES = [12, 28, 45, 160, 190, 210, 235, 260, 290, 330, 350, 95, 140, 175, 200, 220, 250, 275, 305, 320, 5, 60, 120, 240];
const art = (i) => {
  const h = HUES[i % HUES.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h},70%,78%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360},60%,45%)"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/><circle cx="420" cy="230" r="90" fill="hsl(${(h + 180) % 360},80%,85%)"/><path d="M0 620 L170 420 L300 560 L430 380 L600 600 L600 800 L0 800Z" fill="hsl(${h},45%,25%)"/><text x="40" y="110" font-family="Arial" font-size="96" font-weight="700" fill="white" opacity=".9">${String(i + 1).padStart(2, '0')}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
};
const NAMES = ["Fjord","Canyon","Ridge","Shoreline","Meadow","Dune","Aurora","Eagle","Pines","Portrait","Harbour","Skyline","Falls","Peaks","Forest","Glacier","Cliffs","Valley","Marsh","Delta","Lakeside","Summit","Cityscape","Old town"];
const ITEMS = NAMES.map((t, i) => ({ src: art(i), alt: t, title: t, caption: 'Plate ' + String(i + 1).padStart(2, '0') + ' — field notes' }));

export default function Screen() {
  const [opened, setOpened] = React.useState('none');
  return (
    <main className="min-h-screen bg-neutral-950 text-white px-6 py-6 font-sans">
      <button id="before" className="px-3 py-1 border rounded">before</button>
      <span id="opened" className="ml-4">{opened}</span>
      <AnimatedGallery layout="runway" items={ITEMS.slice(0, 4)} onOpen={(it, i) => setOpened(it.title + ':' + i)} className="mt-4 h-[420px]" />
      <div className="w-full aspect-video mt-6 bg-neutral-900"><AnimatedGallery id="g2" layout="coverflow" items={ITEMS.slice(0, 8)} className="w-full h-full" /></div>
      <AnimatedGallery id="g3" layout="coverflow" items={ITEMS.slice(0, 8)} className="w-full aspect-video mt-6" />
    </main>
  );
}
