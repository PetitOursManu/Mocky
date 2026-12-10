// Review: the card's own signature style, panelClassName with bg + text, on a light header.
export default function Screen() {
  return (
    <main className="min-h-screen bg-white font-sans text-zinc-900">
      <header className="flex items-center gap-10 px-10 py-5">
        <div className="text-xl font-bold">Nimbus</div>
        <AnimatedMegaMenu defaultOpen={0} panelClassName="bg-zinc-900 text-white"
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
    </main>
  )
}
