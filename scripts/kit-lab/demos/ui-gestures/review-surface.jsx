// Review: a dark page whose model writes only a bg class on the panels (ink inherited from the page).
export default function Screen() {
  const [open, setOpen] = useState(true)
  return (
    <main className="min-h-screen bg-zinc-950 p-8 font-sans text-zinc-100">
      <AnimatedCommandPalette inline hotkey={false} className="bg-zinc-900" items={[{ group: 'Nav', label: 'Tableau de bord' }, { group: 'Nav', label: 'Projets' }]} placeholder="Rechercher…" />
      <AnimatedSheet open={open} onOpenChange={setOpen} className="bg-zinc-900" title="Options">
        <div className="p-6">Contenu de la feuille</div>
      </AnimatedSheet>
    </main>
  )
}
