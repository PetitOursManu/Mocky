export default function Screen() {
  const [mins, setMins] = useState(0)
  const notes = [
    { id: 'a', icon: '💬', color: '#22c55e', title: 'Léa', body: 'On se voit ?', time: (2 + mins) + ' min' },
    { id: 'b', icon: '📅', color: '#ef4444', title: 'Calendar', body: 'Review at 3', time: (12 + mins) + ' min' },
    { id: 'c', icon: 'M', color: '#6366f1', title: 'Mail', body: 'Invoice', time: (30 + mins) + ' min' },
  ]
  return (
    <main className="min-h-screen bg-zinc-900 text-white p-12 font-sans">
      <button id="tick" onClick={() => setMins((m) => m + 1)} className="mb-6 rounded bg-white/10 px-3 py-1">a minute passes</button>
      <div className="w-96"><AnimatedNotifications title="Notifications" items={notes} defaultExpanded /></div>
    </main>
  )
}
