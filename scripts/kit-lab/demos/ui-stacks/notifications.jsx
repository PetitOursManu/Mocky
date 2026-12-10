const START = [
  { id: 1, icon: '💬', color: '#22c55e', title: 'Léa Martin', body: 'On se retrouve à 19 h devant le cinéma ? J’ai pris les places.', time: '2 min' },
  { id: 2, icon: '📅', color: '#ef4444', title: 'Calendar', body: 'Design review in 15 minutes — Room 4B', time: '12 min' },
  { id: 3, icon: '📦', color: '#f59e0b', title: 'Delivery', body: 'Your parcel is out for delivery and should arrive before noon.', time: '1 h' },
  { id: 4, icon: 'M', color: '#6366f1', title: 'Mail', body: 'Invoice #2207 from Studio Nord', time: '3 h' },
]
const MORE = [
  { icon: '🎧', color: '#0ea5e9', title: 'Podcast', body: 'A new episode of Design Notes is out.', time: 'now' },
  { icon: '❤️', color: '#ec4899', title: 'Photos', body: 'You have a new memory: “Summer in Lisbon”.', time: 'now' },
]
export default function Screen() {
  const [items, setItems] = useState(START)
  const n = useRef(0)
  const push = () => { const m = MORE[n.current % MORE.length]; setItems((xs) => [{ ...m, id: 100 + n.current++ }, ...xs]) }
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_30%_20%,#3b2a6b,#0b0b12_60%)] text-white flex flex-col items-center pt-16 font-sans">
      <p className="text-6xl font-light tracking-tight tabular-nums">9:41</p>
      <p className="mt-1 text-sm text-white/60">Tuesday 9 December</p>
      <div id="pile" className="mt-10 w-[380px]">
        <AnimatedNotifications
          title="Notifications"
          items={items}
          onDismiss={(id) => setItems((xs) => xs.filter((x) => x.id !== id))}
          labels={{ expand: 'Show all', collapse: 'Show less', dismiss: 'Dismiss' }}
        />
      </div>
      <button id="push" onClick={push} className="mt-auto mb-10 rounded-full bg-white/10 px-4 py-2 text-sm">Push a notification</button>
    </main>
  )
}
