const ITEMS = [
  { src: "https://picsum.photos/id/1015/600/800", alt: "Fjord", title: "Fjord", caption: "Plate 01 — field notes" },
  { src: "https://picsum.photos/id/1016/600/800", alt: "Canyon", title: "Canyon", caption: "Plate 02 — field notes" },
  { src: "https://picsum.photos/id/1018/600/800", alt: "Ridge", title: "Ridge", caption: "Plate 03 — field notes" },
  { src: "https://picsum.photos/id/1019/600/800", alt: "Shoreline", title: "Shoreline", caption: "Plate 04 — field notes" },
  { src: "https://picsum.photos/id/1020/600/800", alt: "Meadow", title: "Meadow", caption: "Plate 05 — field notes" },
  { src: "https://picsum.photos/id/1021/600/800", alt: "Dune", title: "Dune", caption: "Plate 06 — field notes" },
  { src: "https://picsum.photos/id/1022/600/800", alt: "Aurora", title: "Aurora", caption: "Plate 07 — field notes" },
  { src: "https://picsum.photos/id/1024/600/800", alt: "Eagle", title: "Eagle", caption: "Plate 08 — field notes" },
  { src: "https://picsum.photos/id/1025/600/800", alt: "Pug", title: "Pug", caption: "Plate 09 — field notes" },
  { src: "https://picsum.photos/id/1027/600/800", alt: "Portrait", title: "Portrait", caption: "Plate 10 — field notes" },
  { src: "https://picsum.photos/id/1029/600/800", alt: "Harbour", title: "Harbour", caption: "Plate 11 — field notes" },
  { src: "https://picsum.photos/id/1031/600/800", alt: "Skyline", title: "Skyline", caption: "Plate 12 — field notes" },
  { src: "https://picsum.photos/id/1035/600/800", alt: "Falls", title: "Falls", caption: "Plate 13 — field notes" },
  { src: "https://picsum.photos/id/1036/600/800", alt: "Peaks", title: "Peaks", caption: "Plate 14 — field notes" },
  { src: "https://picsum.photos/id/1037/600/800", alt: "Forest", title: "Forest", caption: "Plate 15 — field notes" },
  { src: "https://picsum.photos/id/1038/600/800", alt: "Glacier", title: "Glacier", caption: "Plate 16 — field notes" },
  { src: "https://picsum.photos/id/1039/600/800", alt: "Cliffs", title: "Cliffs", caption: "Plate 17 — field notes" },
  { src: "https://picsum.photos/id/1040/600/800", alt: "Valley", title: "Valley", caption: "Plate 18 — field notes" },
  { src: "https://picsum.photos/id/1041/600/800", alt: "Marsh", title: "Marsh", caption: "Plate 19 — field notes" },
  { src: "https://picsum.photos/id/1042/600/800", alt: "Pines", title: "Pines", caption: "Plate 20 — field notes" },
  { src: "https://picsum.photos/id/1043/600/800", alt: "Lakeside", title: "Lakeside", caption: "Plate 21 — field notes" },
  { src: "https://picsum.photos/id/1044/600/800", alt: "Summit", title: "Summit", caption: "Plate 22 — field notes" },
  { src: "https://picsum.photos/id/1047/600/800", alt: "Cityscape", title: "Cityscape", caption: "Plate 23 — field notes" },
  { src: "https://picsum.photos/id/1049/600/800", alt: "Old town", title: "Old town", caption: "Plate 24 — field notes" }
];

export default function Screen() {
  return (
    <main className="min-h-screen bg-neutral-950 text-white px-10 py-10 font-sans">
      <h1 className="text-sm uppercase tracking-[0.25em] opacity-60">AnimatedGallery · sphere</h1>
      <AnimatedGallery layout="sphere" items={ITEMS.slice(0, 24)} className="mt-6 h-[680px]" autoplay={5} />
    </main>
  );
}
