// A product site's header: three panels of different sizes sharing one morphing panel.
const Link = ({ t, d }) => (
  <a href="#" className="block rounded-lg p-3 hover:bg-zinc-100">
    <div className="text-sm font-medium text-zinc-900">{t}</div>
    <div className="text-xs text-zinc-500">{d}</div>
  </a>
)
export default function Screen() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-indigo-950 to-zinc-950 font-sans text-white">
      <header className="flex items-center gap-10 px-10 py-5">
        <div className="text-xl font-bold">Nimbus</div>
        <AnimatedMegaMenu defaultOpen={0}
          label="Navigation principale"
          items={[
            { label: 'Produits', content: (
              <div className="grid w-[560px] grid-cols-2 gap-1 p-3">
                <Link t="Analytics" d="Mesurez tout, en temps réel" />
                <Link t="Automatisations" d="Des flux sans code" />
                <Link t="Rapports" d="Partagez des tableaux vivants" />
                <Link t="Intégrations" d="Plus de 200 connecteurs" />
              </div>) },
            { label: 'Solutions', content: (
              <div className="w-[320px] p-3">
                <Link t="Startups" d="Démarrez en dix minutes" />
                <Link t="Entreprises" d="SSO, audit, contrats" />
                <Link t="Agences" d="Plusieurs clients, un compte" />
              </div>) },
            { label: 'Ressources', content: (
              <div className="grid w-[680px] grid-cols-3 gap-4 p-5">
                <div className="col-span-1 rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 p-4 text-white"><div className="font-semibold">Guide 2027</div><div className="mt-8 text-xs opacity-80">Lire le guide →</div></div>
                <div><Link t="Blog" d="Nouveautés produit" /><Link t="Docs" d="API et SDK" /></div>
                <div><Link t="Webinaires" d="Chaque jeudi" /><Link t="Communauté" d="12 000 membres" /></div>
              </div>) },
            { label: 'Tarifs', href: '#tarifs' },
          ]}
        />
      </header>
      <section className="px-10 pt-40"><h1 className="max-w-2xl text-6xl font-bold leading-tight">Les données de votre équipe, enfin claires.</h1></section>
    </main>
  )
}
