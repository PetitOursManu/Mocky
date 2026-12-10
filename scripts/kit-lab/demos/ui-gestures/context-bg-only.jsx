// A right-click menu whose model named a dark ground and no ink, on a light page.
export default function Screen() {
  return (
    <main className="min-h-screen bg-white p-10 font-sans text-zinc-900">
      <AnimatedContextMenu menuClassName="bg-zinc-900" className="flex h-64 w-96 items-center justify-center rounded-xl border border-dashed border-zinc-300"
        items={[{ label: 'Copier', shortcut: '⌘C' }, { label: 'Renommer' }, { separator: true }, { label: 'Organiser', items: [{ label: 'Premier plan' }, { label: 'Arrière-plan' }] }, { label: 'Supprimer', danger: true }]}>
        <span id="area">Clic droit ici</span>
      </AnimatedContextMenu>
    </main>
  )
}
