// A dark app header with a ⌘K palette, and the same palette drawn inline on a light card.
const items = [
  { group: 'Navigation', label: 'Tableau de bord', icon: <Icon.Home className="h-4 w-4" />, shortcut: 'G D', keywords: ['accueil'] },
  { group: 'Navigation', label: 'Projets', icon: <Icon.BookOpen className="h-4 w-4" />, shortcut: 'G P' },
  { group: 'Navigation', label: 'Paramètres du compte', icon: <Icon.Settings className="h-4 w-4" />, keywords: ['réglages', 'profil'] },
  { group: 'Actions', label: 'Nouveau projet', icon: <Icon.Plus className="h-4 w-4" />, shortcut: '⌘ N' },
  { group: 'Actions', label: 'Inviter un membre', icon: <Icon.Users className="h-4 w-4" />, hint: 'Équipe' },
  { group: 'Actions', label: 'Exporter en PDF', icon: <Icon.Download className="h-4 w-4" />, disabled: true },
  { group: 'Aide', label: 'Raccourcis clavier', icon: <Icon.Info className="h-4 w-4" />, shortcut: '?' },
  { group: 'Aide', label: 'Contacter le support', icon: <Icon.MessageCircle className="h-4 w-4" /> },
]
export default function Screen() {
  const [ran, setRan] = useState('')
  const withLog = items.map((it) => ({ ...it, onSelect: () => setRan(it.label) }))
  return (
    <main className="min-h-screen bg-zinc-950 font-sans text-zinc-100">
      <header className="flex items-center justify-between border-b border-white/10 px-8 py-4">
        <div className="text-lg font-semibold">Atelier</div>
        <AnimatedCommandPalette items={withLog} placeholder="Rechercher une commande…" emptyText="Aucune commande" footer={['naviguer', 'ouvrir', 'fermer']} className="bg-zinc-900 text-zinc-100" />
        <div id="ran" className="w-40 text-right text-sm text-zinc-400">{ran}</div>
      </header>
      <section className="mx-auto mt-16 max-w-xl rounded-3xl bg-zinc-100 p-8 text-zinc-900">
        <h2 className="mb-4 text-xl font-semibold">Tout au clavier</h2>
        <AnimatedCommandPalette inline hotkey={false} items={withLog.slice(0, 5)} placeholder="Tapez une commande…" />
      </section>
    </main>
  )
}
