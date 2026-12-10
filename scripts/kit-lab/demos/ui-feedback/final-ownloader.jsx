const AnimatedLoader = () => <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-300 border-t-zinc-900" />
export default function Screen() {
  return <main className="p-10"><AnimatedLoader /><p>Chargement…</p></main>
}
