animatedToast({ title: 'Welcome back, Sam', description: 'You have 3 new invitations.', tone: 'info', duration: 60000 })

export default function Screen() {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-16 font-sans">
      <h1 className="text-3xl font-semibold tracking-tight">Studio</h1>
      <div className="mt-8 flex gap-3">
        <button id="ok" onClick={() => animatedToast.success('Exported 24 frames', { duration: 60000 })} className="rounded-lg bg-white/10 px-4 py-2 text-sm">Export</button>
        <button id="many" onClick={() => { for (let i = 1; i <= 4; i++) animatedToast({ title: 'Upload ' + i + ' of 4 complete', duration: 60000 }) }} className="rounded-lg bg-white/10 px-4 py-2 text-sm">Upload 4</button>
      </div>
      <AnimatedToaster position="top-center" />
    </main>
  )
}
