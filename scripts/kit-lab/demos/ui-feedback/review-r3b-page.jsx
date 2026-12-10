export default function Screen() {
  const [count, setCount] = React.useState(2)
  const [paid, setPaid] = React.useState(true)
  const [log, setLog] = React.useState('-')
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  return (
    <main className="min-h-screen bg-stone-50 text-stone-900 font-sans">
      <header className="flex items-center justify-between border-b border-stone-200 px-10 py-4">
        <span className="text-lg font-bold">Maison</span>
        <div className="relative">
          <Icon.ShoppingCart className="h-6 w-6" />
          <span id="badge" className="absolute -right-3 -top-2 rounded-full bg-rose-600 px-1.5 text-xs text-white translate-x-1">{count}</span>
        </div>
      </header>
      <section className="grid grid-cols-2 gap-10 px-10 py-8">
        <div>
          <img id="pic" src="http://localhost:5173/logo.png" className="h-48 w-full rounded-xl object-cover" />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <AnimatedCartButton id="add" target="#badge" source="#pic" onAdd={() => setCount((c) => c + 1)} className="bg-stone-900 text-white">Ajouter au panier</AnimatedCartButton>
            <AnimatedStatusButton id="save" onClick={() => wait(900)}>Enregistrer</AnimatedStatusButton>
            <AnimatedStatusButton id="copy" copy="PROMO10">PROMO10</AnimatedStatusButton>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <a id="roll" href="#" className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 font-semibold text-stone-900"><Icon.ArrowRight className="h-4 w-4" /><AnimatedRollingLabel>Découvrir la collection</AnimatedRollingLabel></a>
            <AnimatedHoldButton id="hold" duration={800} onConfirm={() => setLog('deleted')} hint="Maintenez pour supprimer.">Maintenir pour supprimer</AnimatedHoldButton>
            <span id="log">{log}</span>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow">
          <h2 className="text-xl font-semibold">Chargements</h2>
          <div className="mt-4 flex flex-wrap items-center gap-6">
            <AnimatedLoader />
            <AnimatedLoader variant="dots" />
            <AnimatedLoader variant="jump" className="text-indigo-600" />
            <AnimatedLoader variant="bar" />
            <AnimatedLoader variant="ripple" size={32} />
            <AnimatedLoader variant="line" />
            <AnimatedLoader variant="fill-text" text="Chargement" className="text-2xl text-emerald-700" />
            <AnimatedLoader variant="path" size={56} />
          </div>
          <p className="mt-6 text-sm text-stone-600">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante venenatis dapibus posuere velit aliquet. Sed posuere consectetur est at lobortis.</p>
          <div className="relative mt-6 h-40">
            <div className="absolute bottom-0 left-1/2"><AnimatedRadialMenu id="rad" direction="up" items={[{ label: 'Home', icon: Icon.Home }, { label: 'Search', icon: <Icon.Search /> }, { label: 'Mail' }]} /></div>
          </div>
        </div>
      </section>
      <AnimatedConfetti trigger={paid} />
      <AnimatedFab id="fab" className="fixed bottom-6 right-6" items={[{ label: 'Nouveau', icon: <Icon.Plus />, onClick: () => setLog('new') }, { label: 'Partager', icon: <Icon.Share /> }, { label: 'Aide', href: '#help' }]} />
    </main>
  )
}
