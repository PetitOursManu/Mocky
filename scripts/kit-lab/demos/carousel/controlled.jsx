const ROOMS = [
  { src: 'https://picsum.photos/id/1040/1200/800', alt: 'Hall', name: 'The hall' },
  { src: 'https://picsum.photos/id/1041/1200/800', alt: 'Kitchen', name: 'The kitchen' },
  { src: 'https://picsum.photos/id/1042/1200/800', alt: 'Garden', name: 'The garden' },
  { src: 'https://picsum.photos/id/1043/1200/800', alt: 'Library', name: 'The library' },
];

export default function Screen() {
  const [i, setI] = useState(0);
  return (
    <main className="min-h-screen bg-white px-16 py-10 font-sans grid grid-cols-[1fr_2fr] gap-12 items-center">
      <div>
        <p id="name" className="text-4xl font-semibold">{ROOMS[i].name}</p>
        <div className="mt-6 flex gap-2">
          {ROOMS.map((r, k) => (
            <button key={k} id={'pick' + k} onClick={() => setI(k)} className={'rounded-full px-4 py-2 text-sm ' + (k === i ? 'bg-black text-white' : 'bg-zinc-100')}>{r.alt}</button>
          ))}
        </div>
      </div>
      <AnimatedCarousel items={ROOMS} index={i} onChange={setI} loop pagination="none" arrows="sides" label="Rooms" />
    </main>
  );
}
