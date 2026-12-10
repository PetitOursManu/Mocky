export default function Screen() {
  const [n, setN] = React.useState(0)
  const items = ['Tasse en grès', 'Vase sculpté', 'Plaid en lin', 'Bougie ambrée']
  return (
    <main className="min-h-screen bg-white font-sans text-zinc-900">
      <header className="flex items-center justify-between px-4 py-3"><b>Maison</b><span id="cart" className="rounded-full bg-zinc-100 px-3 py-1 text-sm">Panier {n}</span></header>
      <div className="grid grid-cols-2 gap-3 p-4 md:grid-cols-4">
        {items.map((t, i) => (
          <article key={t} className="rounded-xl border p-3">
            <div id={'p' + i} className="aspect-square rounded-lg bg-gradient-to-br from-stone-200 to-stone-400" />
            <h3 className="mt-2 text-sm font-medium">{t}</h3>
            <p className="text-sm text-zinc-500">39 €</p>
            <AnimatedCartButton id={'b' + i} target="#cart" source={'#p' + i} onAdd={() => setN((c) => c + 1)} className="mt-3 bg-zinc-900 text-sm text-white">Ajouter au panier</AnimatedCartButton>
            <button className="mt-2 rounded-full bg-zinc-200 px-4 py-2 text-sm">Ajouter au panier</button>
          </article>
        ))}
      </div>
    </main>
  )
}
