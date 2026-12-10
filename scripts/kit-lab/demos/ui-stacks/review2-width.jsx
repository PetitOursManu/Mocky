const N = [
  { id: 1, icon: '💬', color: '#22c55e', title: 'Léa Martin', body: 'On se retrouve à 19 h devant le cinéma ? J’ai pris les places.', time: '2 min' },
  { id: 2, icon: '📅', color: '#ef4444', title: 'Calendar', body: 'Design review in 15 minutes — Room 4B', time: '12 min' },
  { id: 3, icon: '📦', color: '#f59e0b', title: 'Delivery', body: 'Your parcel is out for delivery.', time: '1 h' },
]
export default function Screen() {
  return (
    <main className="min-h-screen bg-neutral-200 p-10 font-sans flex gap-10">
      <div className="relative h-[640px] w-[320px] rounded-[44px] bg-gradient-to-b from-indigo-500 to-fuchsia-500 text-white overflow-hidden">
        <p className="mt-16 text-center text-5xl font-light">9:41</p>
        <div className="absolute top-44 left-1/2 -translate-x-1/2">
          <AnimatedNotifications items={N} />
        </div>
      </div>
      <div className="flex flex-col items-center w-[400px] bg-white rounded-xl p-6">
        <h2>In a centred column</h2>
        <AnimatedNotifications title="Inbox" items={N} />
      </div>
    </main>
  )
}
