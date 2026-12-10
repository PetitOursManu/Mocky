export default function Screen() {
  return (
    <main className="min-h-screen bg-zinc-950 text-white p-16 font-sans">
      <button id="go" onClick={() => animatedToast.success('Saved without a toaster')} className="rounded-lg border border-white/20 px-4 py-2 text-sm">Toast with no toaster</button>
    </main>
  )
}
