// A dark music app: a sheet sized to its content ("auto"), opened by a button, and a non-modal mini sheet.
export default function Screen() {
  const [open, setOpen] = useState(false)
  return (
    <main className="min-h-screen bg-black p-6 font-sans text-white">
      <h1 className="text-2xl font-bold">Ma bibliothèque</h1>
      <button id="more" onClick={() => setOpen(true)} className="mt-6 rounded-full bg-white/10 px-5 py-2.5">Options du titre</button>
      <AnimatedSheet open={open} onOpenChange={setOpen} className="bg-zinc-900 text-white" title="Nuit blanche — Aurore">
        <ul className="px-3 pb-6">
          {['Ajouter à une playlist', 'Télécharger', 'Partager', 'Voir l’artiste'].map((a) => (
            <li key={a}><button className="w-full rounded-xl px-4 py-3.5 text-left hover:bg-white/5">{a}</button></li>
          ))}
        </ul>
      </AnimatedSheet>
    </main>
  )
}
