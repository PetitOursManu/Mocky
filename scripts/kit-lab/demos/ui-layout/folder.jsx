export default function Screen() {
  const apps = [
    { label: 'Notes', icon: '📝', color: '#f59e0b' },
    { label: 'Mail', icon: <Icon.Mail className="h-8 w-8" />, color: '#2563eb' },
    { label: 'Photos', image: 'https://picsum.photos/id/1025/200/200' },
    { label: 'Music', icon: '🎵', color: '#ef4444' },
    { label: 'Maps', icon: '🗺️', color: '#10b981' },
    { label: 'Calendar', icon: <Icon.Calendar className="h-8 w-8" />, color: '#7c3aed' },
    { label: 'Weather', icon: '⛅', color: '#0ea5e9' },
    { label: 'Settings', icon: <Icon.Settings className="h-8 w-8" />, color: '#52525b' },
  ]
  return (
    <main className="flex min-h-screen items-start justify-center gap-16 bg-gradient-to-br from-sky-100 to-rose-100 pt-24 font-sans text-zinc-900">
      <AnimatedFolder name="Creator Studio" items={apps} />
      <AnimatedFolder name="Small" items={apps.slice(0, 3)} size={80} />
    </main>
  )
}
