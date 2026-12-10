// A share sheet on a phone-sized page: snap points, flick, rubber band.
export default function Screen() {
  const [open, setOpen] = useState(true)
  const people = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']
  const actions = ['Copier le lien', 'Ajouter à la liste de lecture', 'Envoyer un message', 'Enregistrer dans Fichiers', 'Imprimer', 'Signaler']
  return (
    <main className="min-h-screen bg-zinc-100 p-6 font-sans text-zinc-900">
      <h1 className="text-2xl font-semibold">Photos du week-end</h1>
      <p className="mt-2 text-zinc-500">Une feuille de partage qui se tire, se lance et se referme.</p>
      <div className="mt-6 grid grid-cols-3 gap-2">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="aspect-square rounded-lg bg-gradient-to-br from-sky-300 to-indigo-400" />
        ))}
      </div>
      <button id="open" onClick={() => setOpen(true)} className="mt-6 rounded-full bg-zinc-900 px-5 py-2.5 text-white">Partager</button>
      <AnimatedSheet open={open} onOpenChange={setOpen} snapPoints={['45%', '88%']} title="Partager" className="mx-auto max-w-lg">
        <div className="flex gap-4 overflow-x-auto px-5 pb-4">
          {people.map((p) => (
            <div key={p} className="flex w-16 flex-none flex-col items-center gap-1.5">
              <div className="h-14 w-14 rounded-full bg-gradient-to-br from-pink-400 to-orange-300" />
              <span className="text-xs text-zinc-500">{p}</span>
            </div>
          ))}
        </div>
        <ul className="mx-4 mb-6 divide-y divide-zinc-200 rounded-2xl bg-zinc-100">
          {actions.map((a) => (
            <li key={a}><button className="w-full px-4 py-3.5 text-left">{a}</button></li>
          ))}
        </ul>
        <div className="px-5 pb-8 text-sm text-zinc-500">
          {Array.from({ length: 8 }).map((_, i) => <p key={i} className="mt-3">Paragraphe {i + 1} — du contenu en plus pour faire défiler la feuille quand elle est à sa hauteur maximale.</p>)}
        </div>
      </AnimatedSheet>
    </main>
  )
}
