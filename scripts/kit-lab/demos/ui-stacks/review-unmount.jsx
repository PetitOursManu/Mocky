export default function Screen() {
  const [show, setShow] = useState(true)
  const [items, setItems] = useState([{ id: 1, t: 'One' }, { id: 2, t: 'Two' }, { id: 3, t: 'Three' }])
  return (
    <main className="min-h-screen bg-white p-10 font-sans">
      <button id="toggle" onClick={() => setShow((s) => !s)} className="border px-3 py-1">toggle</button>
      <button id="rm" onClick={() => setItems((x) => x.slice(1))} className="border px-3 py-1 ml-2">remove first</button>
      <button id="add" onClick={() => setItems((x) => [{ id: Date.now(), t: 'New ' + x.length }, ...x])} className="border px-3 py-1 ml-2">add</button>
      {show && (
        <div className="mt-6 w-80">
          <AnimatedNotifications items={items.map((x) => ({ id: x.id, title: x.t, body: 'b', icon: 'A' }))} expandOn="hover" />
          <AnimatedPresenceList items={items} className="mt-8">{(x) => <div className="rounded border p-3">{x.t}</div>}</AnimatedPresenceList>
          <AnimatedToaster position="top-left" />
        </div>
      )}
    </main>
  )
}
