const AnimatedLoader = () => <div id="mine" className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-zinc-900" />
export default function Screen() {
  return (
    <main className="min-h-screen p-10">
      <AnimatedLoader />
      <p className="mt-2">Chargement…</p>
      <AnimatedStatusButton id="copy" copy="CODE10" className="mt-4">CODE10</AnimatedStatusButton>
      <AnimatedFab id="fab" className="fixed bottom-5 right-5" items={[{ label: 'Partager' }, { label: 'Aide' }]} />
    </main>
  )
}
