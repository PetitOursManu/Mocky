const PICS = [1015, 1016, 1018, 1019, 1036].map((id, i) => ({ src: `https://picsum.photos/id/${id}/1200/900`, alt: 'Pic ' + (i + 1), caption: 'Caption ' + (i + 1) }));
export default function Screen() {
  const [show, setShow] = useState(true);
  return (
    <main className="min-h-[1600px] bg-white text-zinc-900 font-sans px-10 py-8">
      <button id="toggle" onClick={() => setShow(s => !s)}>toggle</button>
      {show && <AnimatedCarousel id="c" items={PICS} perView={2} lightbox zoom label="With lightbox" className="mt-4" />}
      <AnimatedLightbox items={PICS} className="mt-8 grid grid-cols-5 gap-3" />
    </main>
  );
}
