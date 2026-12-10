// A toast raised by the page's own effect at load, and a toaster inside a
// transformed wrapper: the two cases the portal could have broken.
export default function Screen() {
  useEffect(() => { animatedToast.info('Welcome back', { description: 'Raised by an effect at load', duration: 60000 }) }, [])
  return (
    <main className="min-h-[1400px] bg-white text-slate-900 p-16 font-sans">
      <div className="scale-100 transform will-change-transform">
        <button id="go" onClick={() => animatedToast.success('Saved', { duration: 60000 })} className="rounded-lg border px-4 py-2 text-sm">Toast</button>
        <AnimatedToaster position="top-right" />
      </div>
    </main>
  )
}
