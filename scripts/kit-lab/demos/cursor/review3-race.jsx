export default function Screen() {
  const [on, setOn] = React.useState(true)
  const dlg = React.useRef(null)
  return (
    <main className="min-h-screen bg-zinc-950 px-16 py-12 text-zinc-100">
      {on ? <AnimatedCursorSnap /> : null}
      {on ? <AnimatedCursorLabel /> : null}
      <button id="toggle" onClick={() => setOn(!on)} className="rounded-lg bg-white px-5 py-3 text-black">Toggle</button>
      <button id="open" onClick={() => dlg.current.showModal()} className="ml-4 rounded-lg border border-zinc-600 px-5 py-3">Open dialog</button>
      <input id="range" type="range" className="ml-4 align-middle" />
      <div id="card" data-cursor-label="View" className="mt-10 h-40 w-80 rounded-2xl bg-zinc-800" />
      <dialog ref={dlg} className="rounded-xl p-8 text-black"><p>Native modal</p><form method="dialog"><button id="close" className="mt-4 rounded bg-black px-4 py-2 text-white">Close</button></form></dialog>
    </main>
  )
}
