export default function Screen() {
  const [items, setItems] = useState([1, 2, 3].map((id) => ({ id, title: 'Note ' + id, body: 'Body', icon: 'N' })))
  const push = () => setItems((xs) => [{ id: xs.length + 1, title: 'Fresh ' + (xs.length + 1), body: 'New one', icon: 'F' }, ...xs])
  return (
    <main className="min-h-screen bg-white p-10 font-sans">
      <button id="push" onClick={push} className="border px-3 py-1">push</button>
      <div className="mt-6 w-80">
        <AnimatedNotifications items={items} defaultExpanded onDismiss={(id) => setItems((xs) => xs.filter((x) => x.id !== id))} />
      </div>
      <p id="count" className="mt-4">{items.length} in state</p>
    </main>
  )
}
