export default function Screen() {
  const [count, setCount] = React.useState(0)
  const [email, setEmail] = React.useState('')
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const products = [
    { id: 1, name: 'Lampe Opaline', price: '89 €', tint: 'from-amber-200 to-orange-300' },
    { id: 2, name: 'Vase Galet', price: '45 €', tint: 'from-sky-200 to-indigo-300' },
    { id: 3, name: 'Plaid Laine', price: '120 €', tint: 'from-rose-200 to-pink-300' },
  ]
  return (
    <main className="min-h-screen bg-stone-50 text-stone-900 font-sans">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-stone-200 bg-white/90 px-5 py-4 backdrop-blur">
        <span className="font-['Playfair_Display'] text-2xl font-bold">Maison Lune</span>
        <nav className="hidden gap-6 text-sm font-medium md:flex">
          <a id="n1" href="#"><AnimatedRollingLabel>Nouveautés</AnimatedRollingLabel></a>
          <a href="#"><AnimatedRollingLabel>Salon</AnimatedRollingLabel></a>
          <a href="#"><AnimatedRollingLabel>Chambre</AnimatedRollingLabel></a>
        </nav>
        <button id="cart" className="relative rounded-full p-2 hover:bg-stone-100" aria-label="Panier">
          <Icon.ShoppingBag className="h-6 w-6" />
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-stone-900 px-1 text-xs font-bold text-white">{count}</span>
        </button>
      </header>
      <section className="mx-auto max-w-6xl px-5 py-8">
        <h1 className="font-['Playfair_Display'] text-4xl font-bold">La sélection d'hiver</h1>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <article key={p.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
              <div id={'ph' + p.id} className={'aspect-[4/3] rounded-xl bg-gradient-to-br ' + p.tint} />
              <div className="mt-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{p.name}</h3>
                  <p className="text-sm text-stone-500">{p.price}</p>
                </div>
                <AnimatedCartButton id={'add' + p.id} target="#cart" source={'#ph' + p.id} onAdd={() => setCount((c) => c + 1)} className="bg-stone-900 text-white">Ajouter</AnimatedCartButton>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-6 px-5 pb-10 md:grid-cols-2">
        <form className="rounded-2xl bg-white p-6 ring-1 ring-stone-200" onSubmit={(e) => e.preventDefault()}>
          <h2 className="text-xl font-semibold">Recevoir la lettre</h2>
          <p className="mt-1 text-sm text-stone-500">Une fois par mois, sans publicité.</p>
          <div className="mt-4 flex gap-2">
            <input id="email" size={1} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.fr" className="min-w-0 flex-1 rounded-full border border-stone-300 px-4 py-2.5" />
            <AnimatedStatusButton id="sub" type="submit" onClick={() => wait(900)} labels={{ loading: 'Envoi', success: 'Inscrit !' }} className="bg-amber-500 px-6 text-lg font-bold text-stone-950">S'inscrire</AnimatedStatusButton>
          </div>
          <div className="mt-6 relative rounded-xl bg-stone-900 p-4 font-mono text-sm text-stone-100">
            <code>npm install maison-lune</code>
            <AnimatedStatusButton id="copy" copy="npm install maison-lune" className="absolute right-2 top-2 bg-white/10 px-3 py-1 text-xs text-white" />
          </div>
        </form>
        <div className="rounded-2xl bg-white p-6 ring-1 ring-stone-200">
          <h2 className="text-xl font-semibold">Zone dangereuse</h2>
          <p className="mt-1 text-sm text-stone-500">La suppression est définitive.</p>
          <div className="mt-4">
            <AnimatedHoldButton id="hold" className="bg-rose-600 font-semibold text-white" confirmedLabel="Compte supprimé" onConfirm={() => animatedConfetti()}>Maintenir pour supprimer définitivement mon compte</AnimatedHoldButton>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <AnimatedStatusButton id="pay" onClick={() => wait(900)} labels={{ loading: 'Paiement en cours', success: 'Paiement accepté' }} className="bg-stone-900 px-8 py-3 text-lg font-semibold text-white">Payer 254 €</AnimatedStatusButton>
            <button className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-4 py-2 text-sm"><AnimatedLoader className="h-4 w-4" /> Sauvegarde</button>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-amber-600">
            <AnimatedLoader variant="dots" />
            <AnimatedLoader variant="bar" progress={40} />
            <AnimatedLoader variant="fill-text" text="Chargement" />
          </div>
          <div className="mt-6 flex h-48 items-center justify-center rounded-xl bg-stone-100">
            <AnimatedRadialMenu id="rad" direction="up" items={[{ label: 'Partager', icon: <Icon.Share /> }, { label: 'Aimer', icon: <Icon.Heart /> }, { label: 'Lien', icon: <Icon.Link /> }]} />
          </div>
        </div>
      </section>
      <AnimatedFab id="fab" className="fixed bottom-5 right-5" items={[{ label: 'Nous écrire', icon: <Icon.Mail /> }, { label: 'Appeler', icon: <Icon.Phone /> }, { label: 'FAQ', href: '#faq' }]} />
    </main>
  )
}
