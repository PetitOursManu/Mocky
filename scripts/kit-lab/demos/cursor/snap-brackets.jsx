export default function Screen() {
  return (
    <main className="min-h-screen bg-black px-16 py-14 text-white">
      <AnimatedCursorSnap shape="brackets" />
      <ul className="mt-20 flex w-48 flex-col gap-4 text-sm">
        {['About', 'Blog', 'Contact'].map((t) => (
          <li key={t}><a href="#" className="block border border-dashed border-white/25 px-6 py-5 text-center">{t}</a></li>
        ))}
      </ul>
    </main>
  )
}
