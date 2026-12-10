const PRODUCTS = [
  { id: 'a', name: 'Linen shirt', price: 69, tint: 'bg-amber-100' },
  { id: 'b', name: 'Wool scarf', price: 45, tint: 'bg-rose-100' },
  { id: 'c', name: 'Canvas tote', price: 29, tint: 'bg-sky-100' },
  { id: 'd', name: 'Leather belt', price: 55, tint: 'bg-lime-100' },
  { id: 'e', name: 'Cotton socks', price: 12, tint: 'bg-violet-100' },
  { id: 'f', name: 'Rain jacket', price: 129, tint: 'bg-teal-100' },
]
export default function Screen() {
  const [cart, setCart] = useState(PRODUCTS)
  const total = cart.reduce((n, p) => n + p.price, 0)
  return (
    <main className="min-h-screen bg-zinc-50 p-12 font-sans text-zinc-900">
      <div className="flex items-baseline justify-between max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight">Your cart</h1>
        <p id="total" className="text-sm text-zinc-500">{cart.length} items · €{total}</p>
      </div>
      <AnimatedPresenceList as="div" items={cart} effect="pop" className="mt-6 grid max-w-3xl grid-cols-3 gap-4" empty={<p className="col-span-3 py-16 text-center text-zinc-400">Your cart is empty.</p>}>
        {(p) => (
          <div className="rounded-2xl border border-zinc-200 bg-white p-4">
            <div className={'h-24 rounded-xl ' + p.tint} />
            <div className="mt-3 flex items-center justify-between">
              <div><p className="text-sm font-medium">{p.name}</p><p className="text-sm text-zinc-500">€{p.price}</p></div>
              <button data-rm={p.id} aria-label={'Remove ' + p.name} onClick={() => setCart((c) => c.filter((x) => x.id !== p.id))} className="rounded-full border border-zinc-200 px-3 py-1 text-xs">Remove</button>
            </div>
          </div>
        )}
      </AnimatedPresenceList>
      <button id="restore" onClick={() => setCart(PRODUCTS)} className="mt-6 text-sm underline">Restore</button>
    </main>
  )
}
