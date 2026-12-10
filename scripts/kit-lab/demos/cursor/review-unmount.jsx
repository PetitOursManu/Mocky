export default function Screen() {
  const [on, setOn] = React.useState(true)
  return (
    <main className="min-h-screen bg-white px-16 py-12 text-neutral-900">
      <button id="toggle" onClick={() => setOn((v) => !v)} className="rounded-lg bg-neutral-900 px-5 py-3 text-white">Toggle ({on ? 'on' : 'off'})</button>
      <button id="target" className="ml-6 rounded-lg border px-5 py-3">Hover me</button>
      <input id="field" className="ml-6 border px-3 py-2" placeholder="type here" />
      {on && <AnimatedCursorSnap />}
      {on && <AnimatedCursorFollow replaceCursor count={3} />}
      {on && <AnimatedCursorTrail />}
      {on && <AnimatedCursorTarget className="mt-10 inline-flex"><button id="cta" className="rounded-full bg-black px-6 py-3 text-white">CTA</button></AnimatedCursorTarget>}
      {on && <AnimatedCursorField className="mt-10 h-[300px] w-full" variant="swell" />}
    </main>
  )
}
