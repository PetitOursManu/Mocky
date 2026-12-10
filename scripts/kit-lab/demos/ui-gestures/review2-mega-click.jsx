// Review r2: open by CLICK, then click plain text inside the panel; and a light header with no classes.
export default function Screen() {
  const [log, setLog] = useState('none')
  return (
    <main className="min-h-screen bg-white font-sans text-zinc-900">
      <header className="flex items-center gap-10 border-b px-10 py-4">
        <div className="text-xl font-bold">Lumen</div>
        <AnimatedMegaMenu
          items={[
            { label: 'Produits', content: (
              <div className="w-[480px] p-5">
                <p id="plain" className="text-sm">Un texte de présentation, pas un lien. Cliquer ici ne devrait pas fermer le panneau.</p>
                <a id="lnk" href="#" onClick={(e) => { e.preventDefault(); setLog('link') }} className="mt-3 block rounded-lg p-2 font-medium hover:bg-zinc-100">Analytics</a>
                <input id="inp" placeholder="Rechercher un produit" className="mt-2 w-full rounded border px-2 py-1" />
              </div>) },
            { label: 'Solutions', content: (<div className="w-[260px] p-4"><a href="#" className="block p-2">Startups</a><a href="#" className="block p-2">Entreprises</a></div>) },
            { label: 'Tarifs', href: '#tarifs' },
          ]}
        />
      </header>
      <p id="log" className="p-10">log: {log}</p>
    </main>
  )
}
