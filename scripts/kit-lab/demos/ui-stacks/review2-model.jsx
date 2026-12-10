export default function Screen() {
  const [cart, setCart] = useState([
    { name: 'Linen shirt', price: 59 },
    { name: 'Wool scarf', price: 35 },
    { name: 'Canvas tote', price: 24 },
  ])
  const [tags, setTags] = useState(['Design', 'React', 'Motion', 'Tailwind', 'Figma'])
  const [notes, setNotes] = useState([
    { id: 1, icon: '💬', title: 'Léa', body: 'Dinner at 8?', time: 'now' },
    { id: 2, icon: '📦', title: 'Delivery', body: 'Your parcel has shipped and is on its way to you today.', time: '5m' },
    { id: 3, icon: '📅', title: 'Calendar', body: 'Standup in 10 minutes', time: '1h' },
  ])
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-10 font-sans">
      <div className="grid grid-cols-3 gap-8">
        <section className="rounded-2xl bg-white p-5 shadow">
          <h2 className="font-semibold">Cart</h2>
          <AnimatedPresenceList items={cart} className="mt-3 divide-y divide-slate-200">
            {(it) => (
              <div className="flex items-center justify-between py-3">
                <span>{it.name}</span>
                <button className="rm text-sm text-rose-600" onClick={() => setCart((c) => c.filter((x) => x !== it))}>Remove</button>
              </div>
            )}
          </AnimatedPresenceList>
          <button id="addcart" className="mt-3 text-sm underline" onClick={() => setCart((c) => [...c, { name: 'Item ' + c.length, price: 10 }])}>add</button>
        </section>
        <section className="rounded-2xl bg-white p-5 shadow">
          <h2 className="font-semibold">Tags</h2>
          <AnimatedPresenceList items={tags} effect="pop" as="div" className="mt-3 flex flex-wrap gap-2">
            {(t) => (
              <button className="tag rounded-full bg-indigo-100 px-3 py-1 text-sm text-indigo-700" onClick={() => setTags((x) => x.filter((y) => y !== t))}>{t} ×</button>
            )}
          </AnimatedPresenceList>
          <button id="addtag" className="mt-3 text-sm underline" onClick={() => setTags((x) => [...x, 'Tag' + x.length])}>add tag</button>
        </section>
        <section className="rounded-2xl bg-zinc-900 p-5 text-white flex flex-col items-center">
          <h2 className="font-semibold">Lock screen</h2>
          <div className="mt-4">
            <AnimatedNotifications items={notes} onDismiss={(id) => setNotes((n) => n.filter((x) => x.id !== id))} />
          </div>
        </section>
      </div>
      <div className="mt-10 rotate-0 scale-100 transform rounded-2xl border p-6">
        <p>Inside a transformed card</p>
        <button id="t" className="rounded bg-slate-900 px-3 py-2 text-white" onClick={() => animatedToast.success('Saved', { description: 'Toast from a transformed parent' })}>toast</button>
        <AnimatedToaster position="bottom-right" />
      </div>
    </main>
  )
}
