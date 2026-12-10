// Review r2: the default sheet (one "auto" stop, short content), as a model writes it most often.
export default function Screen() {
  const [open, setOpen] = useState(true)
  return (
    <main className="min-h-screen bg-zinc-100 p-6 font-sans text-zinc-900">
      <button id="open" onClick={() => setOpen(true)} className="rounded-full bg-zinc-900 px-5 py-2.5 text-white">Options</button>
      <p id="state" className="mt-4">open: {String(open)}</p>
      <AnimatedSheet open={open} onOpenChange={setOpen} title="Options">
        <div className="space-y-2 px-5 pb-8">
          <button className="w-full rounded-xl bg-zinc-100 px-4 py-3 text-left">Modifier</button>
          <button className="w-full rounded-xl bg-zinc-100 px-4 py-3 text-left">Dupliquer</button>
          <button className="w-full rounded-xl bg-zinc-100 px-4 py-3 text-left">Supprimer</button>
        </div>
      </AnimatedSheet>
    </main>
  )
}
