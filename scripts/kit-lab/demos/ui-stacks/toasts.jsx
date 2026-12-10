export default function Screen() {
  const save = () => {
    const id = animatedToast.loading('Saving changes…')
    setTimeout(() => animatedToast({ id, tone: 'success', title: 'Changes saved', description: 'Your profile is up to date.' }), 1400)
  }
  return (
    <main className="min-h-screen bg-white text-zinc-900 p-16 font-sans">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-2 text-zinc-500">Each button raises a toast in the bottom-right corner.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button id="plain" onClick={() => animatedToast('Link copied to clipboard')} className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium">Copy link</button>
        <button id="undo" onClick={() => animatedToast({ title: 'Message archived', description: 'Moved to the Archive folder.', action: { label: 'Undo', onClick: () => animatedToast.info('Restored') } })} className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium">Archive</button>
        <button id="error" onClick={() => animatedToast.error('Payment failed', { description: 'Your card was declined. Try another one.' })} className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium">Pay</button>
        <button id="warn" onClick={() => animatedToast.warning('Storage almost full', { description: '92% of 15 GB used.' })} className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium">Upload</button>
        <button id="save" onClick={save} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white">Save</button>
      </div>
      <AnimatedToaster position="bottom-right" duration={6000} />
    </main>
  )
}
