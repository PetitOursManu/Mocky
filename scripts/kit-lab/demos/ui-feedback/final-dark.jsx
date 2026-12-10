export default function Screen() {
  const [count, setCount] = React.useState(0)
  const [saved, setSaved] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [state, setState] = React.useState('idle')
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-zinc-950/80 px-5 py-4 backdrop-blur">
        <span className="text-lg font-bold tracking-tight">Nocturne</span>
        <button id="cart" className="relative rounded-full p-2 hover:bg-white/10" aria-label="Panier">
          <Icon.ShoppingBag className="h-6 w-6" />
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-lime-400 px-1 text-xs font-bold text-black">{count}</span>
        </button>
      </header>
      <section className="mx-auto grid max-w-5xl gap-8 px-5 py-8 md:grid-cols-2">
        <div className="rounded-3xl bg-zinc-900 p-5 ring-1 ring-white/10">
          <div id="photo" className="grid aspect-square place-items-center rounded-2xl bg-gradient-to-br from-fuchsia-500 to-indigo-600 text-7xl">🎧</div>
          <h1 className="mt-5 text-2xl font-semibold">Casque Aurora</h1>
          <p className="mt-1 text-zinc-400">Réduction de bruit active, 40 h d'autonomie.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <AnimatedCartButton id="add" target="#cart" source="#photo" onAdd={() => setCount((c) => c + 1)} addedLabel="Ajouté" className="bg-lime-400 text-black font-semibold">Ajouter au panier</AnimatedCartButton>
            <AnimatedStatusButton id="save" onClick={() => wait(900).then(() => setSaved(true))} labels={{ loading: 'Enregistrement', success: 'Enregistré' }} className="border-white/20 text-zinc-100">Enregistrer</AnimatedStatusButton>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <AnimatedStatusButton id="ctl" state={state} onClick={() => { setState('loading'); setTimeout(() => setState('error'), 700) }} labels={{ error: 'Réessayer' }} className="bg-white text-black data-[state=error]:bg-rose-500 data-[state=error]:text-white">Payer 249 €</AnimatedStatusButton>
            <AnimatedStatusButton id="copy" copy="AURORA10" className="font-mono">AURORA10</AnimatedStatusButton>
          </div>
        </div>
        <div className="space-y-6">
          <div className="rounded-3xl bg-zinc-900 p-5 ring-1 ring-white/10">
            <h2 className="font-semibold">Zone dangereuse</h2>
            <p className="mt-1 text-sm text-zinc-400">Supprimer définitivement votre compte.</p>
            <AnimatedHoldButton id="hold" className="mt-4 w-full bg-rose-600 text-white" fillClassName="bg-rose-900" confirmedLabel="Compte supprimé" hint="Maintenez pour supprimer">Maintenir pour supprimer</AnimatedHoldButton>
          </div>
          <div className="rounded-3xl bg-zinc-900 p-5 ring-1 ring-white/10">
            <div className="flex flex-wrap items-center gap-6 text-lime-400">
              <AnimatedLoader />
              <AnimatedLoader variant="dots" />
              <AnimatedLoader variant="jump" />
              <AnimatedLoader variant="ripple" size={32} />
              <AnimatedLoader variant="bar" progress={62} />
              <AnimatedLoader variant="line" />
              <AnimatedLoader variant="fill-text" text="Chargement" className="text-xl" />
              <AnimatedLoader variant="path" size={48} />
            </div>
          </div>
          <a id="roll" href="#" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-medium"><AnimatedRollingLabel>Voir toute la collection</AnimatedRollingLabel><Icon.ArrowRight className="h-4 w-4" /></a>
          <div className="flex h-56 items-center justify-center rounded-3xl bg-zinc-900 ring-1 ring-white/10">
            <AnimatedRadialMenu id="rad" direction="around" items={[{ label: 'Accueil', icon: <Icon.Home /> }, { label: 'Recherche', icon: <Icon.Search /> }, { label: 'Messages', icon: <Icon.Mail /> }, { label: 'Profil', icon: <Icon.User /> }, { label: 'Réglages', icon: <Icon.Settings /> }]} buttonClassName="bg-lime-400 text-black" />
          </div>
          <AnimatedConfetti on="click"><button id="party" className="rounded-full bg-fuchsia-500 px-5 py-2.5 font-semibold">Célébrer</button></AnimatedConfetti>
        </div>
      </section>
      <AnimatedFab id="fab" className="fixed bottom-5 right-5" buttonClassName="bg-lime-400 text-black" items={[{ label: 'Nouvelle playlist', icon: <Icon.Plus /> }, { label: 'Partager', icon: <Icon.Share /> }, { label: 'Aide', href: '#aide' }]} />
    </main>
  )
}
