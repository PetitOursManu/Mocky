const HUES = [12, 28, 45, 160, 190, 210, 235, 260, 290, 330, 350, 95, 140, 175, 200, 220, 250, 275, 305, 320, 5, 60, 120, 240];
const art = (i) => {
  const h = HUES[i % HUES.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h},70%,78%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360},60%,45%)"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/><circle cx="420" cy="230" r="90" fill="hsl(${(h + 180) % 360},80%,85%)"/><path d="M0 620 L170 420 L300 560 L430 380 L600 600 L600 800 L0 800Z" fill="hsl(${h},45%,25%)"/><text x="40" y="110" font-family="Arial" font-size="96" font-weight="700" fill="white" opacity=".9">${String(i + 1).padStart(2, '0')}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
};
const NAMES = ["Fjord","Canyon","Ridge","Shoreline","Meadow","Dune","Aurora","Eagle","Pines","Portrait","Harbour","Skyline","Falls","Peaks","Forest","Glacier","Cliffs","Valley","Marsh","Delta"];
const CATS = ["nature","ville","nature","mer","nature","nature","ciel","animaux","animaux","gens","mer","ville","nature","nature","nature","nature","mer","nature","nature","nature"];
const ITEMS = NAMES.map((t, i) => ({ src: art(i), alt: t, title: t, caption: "Série " + String(i + 1).padStart(2, "0") + " — tirage argentique", cat: CATS[i] }));

const TABS = ["tout", "nature", "mer", "ville"];
export default function Screen() {
  const [tab, setTab] = React.useState("tout");
  const [i, setI] = React.useState(2);
  const [layout, setLayout] = React.useState("coverflow");
  const list = tab === "tout" ? ITEMS.slice(0, 14) : ITEMS.slice(0, 14).filter((it) => it.cat === tab);
  return (
    <main className="min-h-screen bg-white text-zinc-900 px-6 py-6 font-sans">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => <button key={t} id={"tab-" + t} onClick={() => setTab(t)} className={"px-3 py-1 rounded-full border " + (tab === t ? "bg-zinc-900 text-white" : "")}>{t}</button>)}
        {["coverflow","cards","stack","sphere","ring"].map((l) => <button key={l} id={"l-" + l} onClick={() => setLayout(l)} className="px-3 py-1 rounded border text-xs">{l}</button>)}
      </div>
      <p id="state" className="mt-2 text-sm">index={i} · {list.length} photos</p>
      <AnimatedGallery id="g" layout={layout} items={list} index={Math.min(i, list.length - 1)} onChange={setI} className="mt-4 h-[440px]" />
      <div className="mt-4 flex gap-2 overflow-x-auto">
        {list.map((it, k) => <button key={it.title} id={"th-" + k} onClick={() => setI(k)} className={"shrink-0 w-12 h-16 rounded overflow-hidden border-2 " + (k === i ? "border-zinc-900" : "border-transparent")}><img src={it.src} alt="" className="w-full h-full object-cover" /></button>)}
      </div>
    </main>
  );
}
