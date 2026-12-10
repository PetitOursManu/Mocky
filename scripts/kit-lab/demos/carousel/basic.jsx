const PICS = [
  { src: 'https://picsum.photos/id/1015/1200/900', alt: 'A river between cliffs', title: 'Fjord', caption: 'Norway, 2024' },
  { src: 'https://picsum.photos/id/1016/1200/900', alt: 'Canyon at dusk', title: 'Canyon', caption: 'Utah, 2023' },
  { src: 'https://picsum.photos/id/1018/1200/900', alt: 'Mountains above a valley', title: 'Valley', caption: 'Alps, 2022' },
  { src: 'https://picsum.photos/id/1019/1200/900', alt: 'Sea and rocks', title: 'Coast', caption: 'Brittany, 2024' },
  { src: 'https://picsum.photos/id/1036/1200/900', alt: 'Snowy forest', title: 'Winter', caption: 'Finland, 2021' },
  { src: 'https://picsum.photos/id/1039/1200/900', alt: 'Waterfall in a forest', title: 'Falls', caption: 'Iceland, 2023' },
];

export default function Screen() {
  return (
    <main className="min-h-screen bg-neutral-950 text-white px-16 py-14 font-sans">
      <p className="text-sm uppercase tracking-[0.2em] text-neutral-400">Selected work</p>
      <h1 className="mt-2 text-5xl font-semibold tracking-tight">Places, in order.</h1>
      <div className="mt-10">
        <AnimatedCarousel id="c1" items={PICS} perView={{ base: 1, md: 2 }} label="Selected work" />
      </div>
    </main>
  );
}
