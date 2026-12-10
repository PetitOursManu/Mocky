// Stops written highest first, the snap held by the parent, on a dark page with only a bg class.
export default function Screen() {
  const [open, setOpen] = useState(true)
  const [snap, setSnap] = useState(1)
  return (
    <main className="min-h-screen bg-zinc-950 p-6 font-sans text-zinc-100">
      <h1 className="text-2xl font-semibold">Itinéraire</h1>
      <p className="mt-2 text-zinc-400">La feuille suit le parent, dans l’ordre où il a écrit ses hauteurs.</p>
      <div className="mt-4 flex gap-2">
        <button id="hi" onClick={() => setSnap(0)} className="rounded-full bg-zinc-800 px-4 py-2">Haut</button>
        <button id="lo" onClick={() => setSnap(1)} className="rounded-full bg-zinc-800 px-4 py-2">Bas</button>
        <button id="open" onClick={() => setOpen(true)} className="rounded-full bg-zinc-800 px-4 py-2">Ouvrir</button>
      </div>
      <AnimatedSheet open={open} onOpenChange={setOpen} snapPoints={['85%', '40%']} snap={snap} onSnapChange={setSnap} title="Trajet" className="mx-auto max-w-lg bg-zinc-900">
        <div className="px-5 pb-8">
          {['Départ — Gare de Lyon', 'Ligne 1 — 6 arrêts', 'Correspondance — Châtelet', 'Ligne 4 — 3 arrêts', 'Arrivée — Saint-Michel'].map((s) => (
            <div key={s} className="border-b border-white/10 py-3">{s}</div>
          ))}
        </div>
      </AnimatedSheet>
    </main>
  )
}
