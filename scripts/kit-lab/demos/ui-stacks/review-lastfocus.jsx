export default function Screen() {
  return (
    <main className="min-h-screen bg-white p-16 font-sans">
      <button id="one" onClick={() => animatedToast('First toast')} className="border px-3 py-1">one</button>
      <button id="later" onClick={() => animatedToast({ title: 'Second toast', duration: 1000 })} className="border px-3 py-1 ml-2">later</button>
      <AnimatedToaster />
    </main>
  )
}
