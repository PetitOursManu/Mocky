// Counts every window/document listener, to see what an unmount leaves behind.
(function () {
  if (window.__lc) return;
  const live = (window.__lc = new Map());
  const wrap = (target, name) => {
    const add = target.addEventListener.bind(target), rem = target.removeEventListener.bind(target);
    target.addEventListener = function (t, fn, o) { const k = name + ':' + t; live.set(k, (live.get(k) || 0) + 1); return add(t, fn, o); };
    target.removeEventListener = function (t, fn, o) { const k = name + ':' + t; live.set(k, (live.get(k) || 0) - 1); return rem(t, fn, o); };
  };
  wrap(window, 'win'); wrap(document, 'doc');
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
  window.__rafPending = 0;
  window.requestAnimationFrame = function (fn) { window.__rafPending++; return raf(function (t) { window.__rafPending--; fn(t); }); };
})();
const PICS = [1015, 1016, 1018, 1019, 1036].map((id, i) => ({ src: `https://picsum.photos/id/${id}/1200/900`, alt: 'Pic ' + (i + 1) }));
export default function Screen() {
  const [show, setShow] = useState(true);
  return (
    <main className="min-h-screen bg-white text-zinc-900 font-sans p-10">
      <button id="toggle" onClick={() => setShow((s) => !s)}>toggle</button>
      {show && (
        <div>
          <AnimatedCarousel id="c" items={PICS} perView={2} loop autoplay={1500} pagination="bar" label="A" className="mt-4" />
          <AnimatedRuler min={0} max={100} defaultValue={40} label="R" className="mt-6" />
        </div>
      )}
    </main>
  );
}
