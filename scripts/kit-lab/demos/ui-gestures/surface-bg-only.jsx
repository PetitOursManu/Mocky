// A light page whose panels name a ground and no ink, or a ground only under dark:.
export default function Screen() {
  return (
    <main className="min-h-screen bg-white font-sans text-zinc-900">
      <header className="flex items-center gap-10 px-10 py-5">
        <div className="text-xl font-bold">Nimbus</div>
        <AnimatedMegaMenu panelClassName="bg-zinc-900"
          items={[
            { label: 'Produits', content: (
              <div className="grid w-[480px] grid-cols-2 gap-4 p-5">
                <a href="#" className="block"><div className="font-medium">Analytics</div><div className="text-sm opacity-70">Mesurez tout</div></a>
                <a href="#" className="block"><div className="font-medium">Automatisations</div><div className="text-sm opacity-70">Des flux sans code</div></a>
              </div>) },
            { label: 'Solutions', content: (<div className="w-[300px] p-5"><p className="font-medium">Startups</p><p className="text-sm opacity-70">Démarrez vite</p></div>) },
          ]}
        />
      </header>
      <div className="mx-10 mt-40 max-w-xl">
        <AnimatedCommandPalette inline hotkey={false} className="dark:bg-zinc-900" items={[{ group: 'Nav', label: 'Tableau de bord' }, { group: 'Nav', label: 'Projets' }]} placeholder="Rechercher…" />
      </div>
    </main>
  )
}
