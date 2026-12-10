const AnimatedButton = ({ children }) => (
  <button className="rounded-full bg-indigo-600 px-6 py-3 text-white transition hover:scale-105">{children}</button>
)

export default function Screen() {
  return (
    <main className="min-h-screen bg-white p-10">
      <h1 className="text-3xl font-bold">Landing</h1>
      <AnimatedButton>Get started</AnimatedButton>
    </main>
  )
}
