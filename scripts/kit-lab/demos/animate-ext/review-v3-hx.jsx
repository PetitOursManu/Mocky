export default function Screen() {
  return (
    <main className="min-h-screen bg-white text-slate-900 p-6 font-sans">
      <Animated preset="motion-blur-right" trigger="load" as="h1" className="text-6xl font-bold">A full width headline that runs edge to edge</Animated>
      <Animated preset="slide-left" trigger="load" as="p" className="mt-4 text-xl">Reference: an existing slide preset</Animated>
    </main>
  )
}
