export default function Screen() {
  const [cart, setCart] = useState([
    { id: 'a', name: 'Merino crew', size: 'M', price: 89, qty: 1, img: 'https://picsum.photos/seed/a/120' },
    { id: 'b', name: 'Canvas tote', size: 'One size', price: 35, qty: 2, img: 'https://picsum.photos/seed/b/120' },
    { id: 'c', name: 'Wool scarf', size: 'One size', price: 49, qty: 1, img: 'https://picsum.photos/seed/c/120' },
  ])
  const total = cart.reduce((s, x) => s + x.price * x.qty, 0)
  const remove = (it) => {
    setCart((c) => c.filter((x) => x.id !== it.id))
    animatedToast({ title: it.name + ' removed', action: { label: 'Undo', onClick: () => setCart((c) => [...c, it]) } })
  }
  return (
    <main className="min-h-screen bg-neutral-950 px-5 py-8 font-sans text-neutral-100">
      <h1 className="text-2xl font-semibold">Your bag</h1>
      <AnimatedPresenceList items={cart} effect="slide" className="mt-6 flex flex-col gap-3" empty={<p className="py-10 text-center text-neutral-500">Your bag is empty.</p>}>
        {(it) => (
          <div className="flex items-center gap-4 rounded-2xl bg-neutral-900 p-3 ring-1 ring-white/10">
            <div className="h-16 w-16 rounded-xl bg-neutral-800" />
            <div className="flex-1">
              <p className="font-medium">{it.name}</p>
              <p className="text-sm text-neutral-400">{it.size} · {it.price} €</p>
              <div className="mt-1 flex items-center gap-2 text-sm">
                <button aria-label="Less" onClick={() => setCart((c) => c.map((x) => x.id === it.id ? { ...x, qty: Math.max(1, x.qty - 1) } : x))} className="h-6 w-6 rounded bg-neutral-800">−</button>
                <span className="tabular-nums">{it.qty}</span>
                <button aria-label="More" onClick={() => setCart((c) => c.map((x) => x.id === it.id ? { ...x, qty: x.qty + 1 } : x))} className="h-6 w-6 rounded bg-neutral-800">+</button>
              </div>
            </div>
            <button data-rm={it.id} onClick={() => remove(it)} className="text-sm text-neutral-400 underline">Remove</button>
          </div>
        )}
      </AnimatedPresenceList>
      <div id="total" className="mt-6 flex justify-between border-t border-white/10 pt-4 text-lg"><span>Total</span><span className="tabular-nums">{total} €</span></div>
      <button className="mt-6 w-full rounded-full bg-white py-3 font-semibold text-black">Checkout</button>
      <AnimatedToaster position="bottom-center" />
    </main>
  )
}
