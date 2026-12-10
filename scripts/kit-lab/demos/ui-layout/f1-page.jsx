const PRODUCTS = [
  { name: 'Linen shirt', category: 'tops', price: 79 },
  { name: 'Wool coat', category: 'outer', price: 249 },
  { name: 'Cotton tee', category: 'tops', price: 29 },
  { name: 'Rain jacket', category: 'outer', price: 159 },
  { name: 'Silk scarf', category: 'accessories', price: 59 },
  { name: 'Leather belt', category: 'accessories', price: 49 },
]
const pic = (h) => 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="hsl(' + h + ',45%,62%)"/><circle cx="420" cy="260" r="110" fill="rgba(255,255,255,.3)"/></svg>')
export default function Screen() {
  const [cat, setCat] = useState('all')
  const [steps, setSteps] = useState(['Pick a size', 'Add to bag', 'Check out'])
  const shown = PRODUCTS.filter((p) => cat === 'all' || p.category === cat)
  return (
    <main className="min-h-screen bg-stone-50 font-sans text-stone-900">
      <header className="flex items-center justify-between border-b border-stone-200 px-6 py-4 md:px-12">
        <span className="text-lg font-semibold tracking-tight">Atelier</span>
        <AnimatedDialog trigger="Newsletter" triggerClassName="rounded-full bg-emerald-600 px-4 py-2 text-sm font-medium text-white" title="Join the list" description="One letter a month, no more.">
          <input className="w-full rounded-lg border border-stone-300 px-3 py-2" placeholder="you@example.com" />
          <button className="mt-3 w-full rounded-lg bg-emerald-600 py-2 font-medium text-white">Subscribe</button>
        </AnimatedDialog>
      </header>
      <section className="px-6 py-8 md:px-12">
        <h1 className="text-3xl font-bold md:text-5xl">Autumn collection</h1>
        <AnimatedTabs className="mt-6" value={cat} onChange={setCat} listClassName="bg-stone-200/70" indicatorClassName="bg-white shadow"
          tabs={[{ id: 'all', label: 'All' }, { id: 'tops', label: 'Tops' }, { id: 'outer', label: 'Outerwear' }, { id: 'accessories', label: 'Accessories' }]} />
        <AnimatedLayoutGrid items={shown} className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
          {(p) => (
            <article className="overflow-hidden rounded-2xl bg-white shadow-sm">
              <img src={pic(p.price)} alt="" className="aspect-[3/2] w-full object-cover" />
              <div className="p-3"><h3 className="font-medium">{p.name}</h3><p className="text-sm text-stone-500">€{p.price}</p></div>
            </article>
          )}
        </AnimatedLayoutGrid>
      </section>
      <section className="grid gap-6 px-6 pb-12 md:grid-cols-2 md:px-12">
        <AnimatedExpand image={pic(30)} eyebrow="Journal" title="How we dye our linen" summary="A visit to the workshop" className="h-64 rounded-3xl">
          <p className="mb-3">Every batch is dyed by hand in small vats.</p><p>We use plant-based pigments only.</p>
        </AnimatedExpand>
        <div>
          <h2 className="mb-3 font-semibold">Your checklist</h2>
          <AnimatedReorder items={steps} onReorder={setSteps} label="Checklist" className="flex flex-col gap-2" itemClassName="rounded-xl bg-white px-4 py-3 shadow-sm" />
        </div>
      </section>
    </main>
  )
}
