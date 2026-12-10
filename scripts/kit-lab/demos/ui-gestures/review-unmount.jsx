// Review: open overlays unmounted by their parent while open; the page must scroll again.
export default function Screen() {
  const [show, setShow] = useState(true)
  const [open, setOpen] = useState(true)
  const [popen, setPopen] = useState(false)
  return (
    <main className="min-h-[2000px] bg-white p-8 font-sans text-zinc-900">
      <button id="toggle" onClick={() => setShow((s) => !s)} className="relative z-[2147483647] rounded bg-black px-3 py-2 text-white">toggle</button>
      <button id="flip" onClick={() => { setOpen(false); setTimeout(() => setOpen(true), 50); setTimeout(() => setOpen(false), 120) }} className="relative z-[2147483647] ml-2 rounded bg-black px-3 py-2 text-white">flip</button>
      {show ? (
        <div>
          <AnimatedSheet open={open} onOpenChange={setOpen} snapPoints={['40%']}><div className="p-6">Feuille</div></AnimatedSheet>
          <AnimatedCommandPalette open={popen} onOpenChange={setPopen} trigger={false} items={[{ label: 'A' }]} />
          <AnimatedSwipeDeck items={[{ id: 1, label: 'x' }, { id: 2, label: 'y' }]} className="h-40 w-32" />
          <AnimatedContextMenu items={[{ label: 'Copier' }]}><div id="area" className="h-20 w-40 bg-zinc-100">zone</div></AnimatedContextMenu>
        </div>
      ) : <p>démonté</p>}
    </main>
  )
}
