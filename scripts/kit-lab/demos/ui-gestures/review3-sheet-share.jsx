// Review r3: a share sheet with a horizontal row of contacts, as on a phone.
export default function Screen() {
  const [open, setOpen] = useState(true)
  return (
    <main className="min-h-screen bg-zinc-200 p-6 font-sans text-zinc-900">
      <button onClick={() => setOpen(true)} className="rounded bg-black px-4 py-2 text-white">Partager</button>
      <p id="state">{String(open)}</p>
      <AnimatedSheet open={open} onOpenChange={setOpen} snapPoints={['45%', '90%']} title="Partager">
        <div id="row" className="flex gap-4 overflow-x-auto px-5 py-3">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="flex w-16 flex-none flex-col items-center gap-1"><div className="h-14 w-14 rounded-full bg-indigo-300" /><span className="text-xs">Ami {i + 1}</span></div>
          ))}
        </div>
        <ul className="px-5">
          {['Copier', 'Ajouter aux favoris', 'Imprimer', 'Enregistrer'].map((t) => <li key={t} className="border-b py-3">{t}</li>)}
        </ul>
      </AnimatedSheet>
    </main>
  )
}
