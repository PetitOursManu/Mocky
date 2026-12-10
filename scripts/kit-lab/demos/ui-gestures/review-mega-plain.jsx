// Review: content with NO explicit colours, as a model often writes it, on a dark header.
export default function Screen() {
  return (
    <main className="min-h-screen bg-zinc-950 font-sans text-white">
      <header className="flex items-center gap-10 px-10 py-5">
        <div className="text-xl font-bold">Nimbus</div>
        <AnimatedMegaMenu defaultOpen={0}
          items={[
            { label: 'Produits', content: (
              <div className="grid w-[480px] grid-cols-2 gap-4 p-5">
                <a href="#" className="block"><div className="font-medium">Analytics</div><div className="text-sm opacity-70">Mesurez tout</div></a>
                <a href="#" className="block"><div className="font-medium">Automatisations</div><div className="text-sm opacity-70">Des flux sans code</div></a>
              </div>) },
            { label: 'Solutions', content: (<div className="w-[300px] p-5"><p className="font-medium">Startups</p><p className="text-sm opacity-70">Démarrez vite</p></div>) },
            { label: 'Tarifs', href: '#tarifs' },
          ]}
        />
      </header>
    </main>
  )
}
