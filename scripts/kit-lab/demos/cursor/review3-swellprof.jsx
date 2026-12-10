window.__js=[];(function(){var o=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=function(f){return o(function(t){var s=performance.now();f(t);window.__js.push(performance.now()-s)})}})();
export default function Screen() {
  return (
    <main className="min-h-screen bg-neutral-950 text-white">
      <AnimatedCursorField variant="swell" className="flex h-screen items-center justify-center text-white">
        <h1 className="pointer-events-none rounded-3xl bg-neutral-950/70 px-10 py-6 text-6xl font-semibold tracking-tight backdrop-blur-sm">swell</h1>
      </AnimatedCursorField>
    </main>
  )
}
