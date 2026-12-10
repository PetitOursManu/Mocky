// A file grid: right-click a file for its menu, with a submenu and a checkable row.
export default function Screen() {
  const [grid, setGrid] = useState(true)
  const [last, setLast] = useState('')
  const act = (l) => () => setLast(l)
  const items = [
    { heading: 'rapport-2026.pdf' },
    { label: 'Ouvrir', shortcut: '⌘O', icon: <Icon.Eye className="h-4 w-4" />, onSelect: act('Ouvrir') },
    { label: 'Partager', icon: <Icon.Share className="h-4 w-4" />, items: [
      { label: 'Copier le lien', onSelect: act('Lien copié') },
      { label: 'Envoyer par e-mail', onSelect: act('E-mail') },
      { label: 'Messages', onSelect: act('Messages') },
    ] },
    { label: 'Dupliquer', shortcut: '⌘D', icon: <Icon.Plus className="h-4 w-4" />, onSelect: act('Dupliquer') },
    { label: 'Renommer', disabled: true, icon: <Icon.Edit className="h-4 w-4" /> },
    { separator: true },
    { label: 'Afficher en grille', checked: grid, onSelect: () => setGrid((g) => !g) },
    { separator: true },
    { label: 'Supprimer', danger: true, shortcut: '⌫', icon: <Icon.Trash className="h-4 w-4" />, onSelect: act('Supprimé') },
  ]
  return (
    <main className="min-h-screen bg-stone-100 p-10 font-sans text-stone-900">
      <h1 className="text-2xl font-semibold">Documents <span id="last" className="ml-3 text-base font-normal text-stone-500">{last}</span></h1>
      <div className="mt-8 grid grid-cols-4 gap-6">
        {['rapport-2026.pdf', 'budget.xlsx', 'photo-équipe.jpg', 'notes.md'].map((f) => (
          <AnimatedContextMenu key={f} items={items} className="flex h-40 flex-col items-center justify-center gap-3 rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="h-14 w-11 rounded-md bg-stone-200" />
            <span className="text-sm">{f}</span>
          </AnimatedContextMenu>
        ))}
      </div>
    </main>
  )
}
