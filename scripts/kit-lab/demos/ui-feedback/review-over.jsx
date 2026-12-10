export default function Screen() {
  const lorem = 'Our studio designs calm, durable furniture from reclaimed oak. Every piece is finished by hand in the workshop, and we ship across Europe within ten days. '
  return (
    <main className="min-h-screen bg-white text-stone-800 p-10">
      {Array.from({ length: 14 }).map((_, i) => <p key={i} className="mb-3 text-lg">{lorem}{lorem}</p>)}
      <AnimatedFab className="fixed bottom-8 right-8" defaultOpen items={[{ label: 'New order', icon: <Icon.Plus className="w-5 h-5" /> }, { label: 'Message us', icon: <Icon.Mail className="w-5 h-5" /> }, { label: 'Call the shop', icon: <Icon.Phone className="w-5 h-5" /> }]} />
      <div className="fixed bottom-24 left-[45%]"><AnimatedRadialMenu defaultOpen direction="up" items={[{ label: 'a', icon: <Icon.Home className="w-5 h-5" /> }, { label: 'b', icon: <Icon.Search className="w-5 h-5" /> }, { label: 'c', icon: <Icon.Settings className="w-5 h-5" /> }]} /></div>
    </main>
  )
}
