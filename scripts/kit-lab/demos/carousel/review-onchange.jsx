const PICS = [1015, 1016, 1018, 1019, 1036, 1039].map((id, i) => ({ src: `https://picsum.photos/id/${id}/1200/900`, alt: 'Pic ' + (i + 1) }));
window.__calls = [];
export default function Screen() {
  const [i, setI] = useState(0);
  const [j, setJ] = useState(0);
  return (
    <main className="min-h-screen bg-white px-10 py-6 font-sans">
      <button id="jump" onClick={() => setI(4)} className="rounded bg-black text-white px-3 py-1">Jump to 5</button>
      <button id="jumploop" onClick={() => setJ(3)} className="ml-2 rounded bg-black text-white px-3 py-1">Loop jump to 4</button>
      <p id="name" className="text-xl mt-2">{PICS[i].alt} / {PICS[j].alt}</p>
      <div className="grid grid-cols-2 gap-6 mt-4">
        <AnimatedCarousel items={PICS} index={i} onChange={(k) => { window.__calls.push('a' + k); setI(k); }} label="A" />
        <AnimatedCarousel items={PICS} index={j} loop perView={2} onChange={(k) => { window.__calls.push('b' + k); setJ(k); }} label="B" />
      </div>
    </main>
  );
}
