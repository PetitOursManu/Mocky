export default function Screen() {
  const apps = ['🎧', '📷', '🎬', '✏️', '📚', '🧭', '🛒', '💬', '🎮', '🏃'].map((e, i) => ({ label: ['Podcasts', 'Camera', 'Films', 'Sketch', 'Books', 'Compass', 'Shop', 'Chat', 'Games', 'Fitness'][i], icon: e }))
  return (
    <main className="flex min-h-screen items-start justify-center bg-zinc-950 pt-24 font-sans text-white">
      <AnimatedFolder name="Everyday" items={apps} size={110} />
    </main>
  )
}
