export default function Screen() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const [busy, setBusy] = React.useState(false)
  const [n, setN] = React.useState(0)
  return (
    <main className="min-h-screen bg-stone-50 font-sans text-stone-900">
      <header className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4">
        <span className="font-bold">Atelier</span>
        <button id="cart" className="relative rounded-full p-2" aria-label="Panier"><Icon.ShoppingCart className="h-6 w-6" /><span className="absolute -right-1 -top-1 rounded-full bg-amber-400 px-1.5 text-xs font-bold">{n}</span></button>
      </header>
      <section className="mx-auto max-w-5xl space-y-6 p-5">
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Newsletter</h2>
          <p className="text-sm text-stone-500">Block parent, long label (a plain button would wrap).</p>
          <div className="mt-3">
            <AnimatedStatusButton id="long" onClick={() => wait(900)} labels={{ loading: 'Inscription en cours…', success: 'Inscrit, à très bientôt dans votre boîte' }} className="bg-stone-900 text-white">Je m'inscris pour recevoir les nouveautés de la semaine</AnimatedStatusButton>
          </div>
          <div className="mt-3"><button className="rounded-full bg-stone-200 px-5 py-2.5">Je m'inscris pour recevoir les nouveautés de la semaine</button></div>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <div id="photo" className="h-40 rounded-xl bg-gradient-to-br from-amber-200 to-rose-300" />
          <div className="mt-4 flex items-center gap-3">
            <AnimatedCartButton id="add" target="#cart" source="#photo" onAdd={() => setN((c) => c + 1)} className="bg-amber-400 font-semibold">Ajouter</AnimatedCartButton>
            <AnimatedStatusButton id="ctl" loading={busy} onClick={() => { setBusy(true); setTimeout(() => setBusy(false), 800) }} labels={{ loading: 'Patientez' }}>Réserver</AnimatedStatusButton>
            <AnimatedHoldButton id="hold" duration={500} resetAfter={1200} confirmedLabel="Supprimé" className="bg-rose-600 text-white">Supprimer</AnimatedHoldButton>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <AnimatedStatusButton id="wfull" onClick={() => wait(700)} className="w-full bg-sky-600 text-white" labels={{ success: 'Payé' }}>Payer</AnimatedStatusButton>
            <AnimatedHoldButton id="hfull" duration={400} className="w-full bg-stone-800 text-white">Maintenir</AnimatedHoldButton>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-stone-700">
            <span className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2 text-sm text-white"><AnimatedLoader className="h-4 w-4" /> Sauvegarde…</span>
            <AnimatedLoader variant="dots" size={20} />
            <AnimatedLoader variant="bar" progress={40} />
          </div>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <a id="roll" href="#" className="inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm"><AnimatedRollingLabel>Découvrir la collection</AnimatedRollingLabel></a>
          <div className="mt-4 flex justify-end gap-2">
            <button id="under1" className="rounded-lg border px-3 py-2 text-sm" onClick={(e) => { e.currentTarget.textContent = 'hit1' }}>Annuler</button>
            <button id="under2" className="rounded-lg bg-stone-900 px-3 py-2 text-sm text-white" onClick={(e) => { e.currentTarget.textContent = 'hit2' }}>Valider</button>
          </div>
          <div className="mt-4"><AnimatedConfetti on="click"><button id="party" className="rounded-full bg-fuchsia-500 px-5 py-2.5 text-white">Fêter</button></AnimatedConfetti></div>
        </div>
      </section>
      <AnimatedFab id="fab" className="fixed bottom-5 right-5" items={[{ label: 'Nouvelle commande', icon: <Icon.Plus />, onClick: () => { document.title = 'fab-item' } }, { label: 'Partager le panier', icon: <Icon.Share /> }, { label: 'Aide', href: '#aide' }]} />
    </main>
  )
}
