var __live = { doc: 0, raf: 0 };
(function () {
  var add = document.addEventListener.bind(document), rem = document.removeEventListener.bind(document);
  document.addEventListener = function (t, f, o) { __live.doc++; return add(t, f, o) };
  document.removeEventListener = function (t, f, o) { __live.doc--; return rem(t, f, o) };
  window.__live = __live;
})();
export default function Screen() {
  const [on, setOn] = React.useState(true)
  const [t, setT] = React.useState(0)
  const items = [{ label: 'One', icon: <Icon.Home className="w-5 h-5" /> }, { label: 'Two', icon: <Icon.Search className="w-5 h-5" /> }]
  return (
    <main className="min-h-screen bg-zinc-900 p-16 text-white">
      <button id="toggle" className="rounded border px-3 py-1" onClick={() => setOn(!on)}>toggle</button>
      <button id="t" className="ml-4 rounded border px-3 py-1" onClick={() => setT(t + 1)}>fire {t}</button>
      {on && (
        <div className="mt-40 flex items-center gap-24 pl-40">
          <AnimatedFab id="fab" items={items} defaultOpen />
          <AnimatedRadialMenu id="rad" items={items} defaultOpen />
          <AnimatedHoldButton id="hold" duration={4000}>Hold</AnimatedHoldButton>
          <AnimatedStatusButton id="ab" onClick={() => new Promise(r => setTimeout(r, 3000))}>Slow</AnimatedStatusButton>
          <AnimatedConfetti trigger={t} />
          <button id="r"><AnimatedRollingLabel>Roll me</AnimatedRollingLabel></button>
        </div>
      )}
    </main>
  )
}
