const AnimatedStatusButton = ({ children, ...p }) => (
  <button {...p} className="rounded-xl bg-indigo-600 px-5 py-3 text-white transition hover:scale-105">{children}</button>
)
export default function Screen() {
  return (
    <main className="grid min-h-screen place-items-center bg-white">
      <AnimatedStatusButton>Get started</AnimatedStatusButton>
    </main>
  )
}
