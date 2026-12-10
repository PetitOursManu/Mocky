export default function Screen() {
  const [on, setOn] = React.useState(true)
  return (
    <main className="min-h-screen bg-white px-16 py-12 text-neutral-900">
      <button id="toggle" onClick={() => setOn((v) => !v)} className="rounded-lg bg-neutral-900 px-5 py-3 text-white">Toggle ({on ? 'on' : 'off'})</button>
      <div id="card" data-cursor-label="View" className="mt-10 h-48 w-96 rounded-2xl bg-neutral-200" />
      <div className="relative mt-10 h-48 w-96 rounded-2xl bg-neutral-100" id="pbox">{on && <AnimatedCursorTrail scope="parent" />}</div>
      {on && <AnimatedCursorLabel />}
      {on && <AnimatedCursorSnap />}
    </main>
  )
}
