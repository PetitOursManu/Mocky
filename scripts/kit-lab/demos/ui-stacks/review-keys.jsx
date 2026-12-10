export default function Screen() {
  const many = () => { for (let i = 1; i <= 5; i++) animatedToast({ title: 'Toast ' + i, description: 'Body ' + i, duration: 60000 }) }
  return (
    <main className="min-h-screen bg-white text-zinc-900 p-16 font-sans">
      <button id="many" onClick={many} className="rounded-lg border px-4 py-2 text-sm">Five toasts</button>
      <AnimatedToaster position="bottom-right" />
    </main>
  )
}
