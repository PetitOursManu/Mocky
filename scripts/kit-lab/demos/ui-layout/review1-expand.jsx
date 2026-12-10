export default function Screen() {
  const [show, setShow] = useState(true)
  const [open, setOpen] = useState(false)
  return (
    <main className="min-h-[1600px] bg-white px-8 py-8 font-sans text-zinc-900">
      <div className="flex gap-3">
        <button id="toggle" onClick={() => setShow((v) => !v)} className="rounded bg-zinc-200 px-3 py-1">toggle</button>
        <button id="ctl" onClick={() => setOpen(true)} className="rounded bg-zinc-200 px-3 py-1">open controlled</button>
        <span id="state">{String(open)}</span>
      </div>
      <h2 className="mt-4 text-sm font-semibold">Row of fixed-width cards</h2>
      <div className="mt-2 flex gap-4 overflow-x-auto pb-4">
        {[1, 2, 3, 4].map((n) => (
          <AnimatedExpand key={n} id={'c' + n} image={'https://picsum.photos/id/10' + n + '/600/800'} eyebrow="Story" title={'Card number ' + n} titleClassName="text-4xl font-serif font-light tracking-tight" className="w-60 h-80 shrink-0 rounded-2xl">
            <p>Body {n}</p>
          </AnimatedExpand>
        ))}
      </div>
      <div className="mt-[700px] w-80">
        {show && (
          <AnimatedExpand open={open} onOpenChange={setOpen} eyebrow="Below the fold" title="Scrolled card" summary="Opened after scrolling" className="h-56 rounded-3xl bg-emerald-600 text-white">
            {Array.from({ length: 30 }, (_, i) => <p key={i} className="mt-3">Long paragraph {i + 1} in the opened view, long enough to scroll inside it.</p>)}
          </AnimatedExpand>
        )}
      </div>
    </main>
  )
}
