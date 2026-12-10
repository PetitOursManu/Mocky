export default function Screen() {
  const [on, setOn] = React.useState(true)
  return (
    <div id="pg" className="min-h-screen overflow-hidden bg-white text-neutral-900 font-sans">
      {on && <AnimatedHeader shrink className="px-6 py-6 flex gap-4"><a href="#a">A</a><a href="#b" id="hb">B</a></AnimatedHeader>}
      <button id="t" className="m-6 border px-3 py-1" onClick={() => setOn(!on)}>toggle</button>
      {on && <AnimatedVelocity className="text-5xl py-4">Velocity band ·</AnimatedVelocity>}
      {on && <AnimatedScrollHighlight className="text-3xl p-6">Some highlight text that spans words.</AnimatedScrollHighlight>}
      {on && <AnimatedHorizontal>{[1,2,3].map(i => <div key={i} className="w-screen h-screen shrink-0 p-10 text-5xl">Panel {i}</div>)}</AnimatedHorizontal>}
      <section className="h-[150vh] p-10">tail</section>
      {on && <AnimatedFooterReveal className="bg-black text-white p-16">Footer</AnimatedFooterReveal>}
    </div>
  )
}
