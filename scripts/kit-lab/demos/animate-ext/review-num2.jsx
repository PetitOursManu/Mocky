export default function Screen() {
  const [y, setY] = React.useState(false)
  return (
    <main className="min-h-screen bg-white text-slate-900 p-10 font-sans">
      <button id="t" onClick={() => setY(!y)} className="rounded bg-slate-900 px-3 py-1 text-white">toggle</button>
      <div className="mt-6 flex items-end gap-16">
        <p className="text-9xl font-black leading-none tracking-tight"><AnimatedOdometer value={y ? 2480 : 1990} locale="en-US" /></p>
        <p className="text-9xl font-black leading-none tracking-tight">1990</p>
      </div>
      <p className="mt-10 text-8xl font-extrabold bg-gradient-to-r from-fuchsia-600 to-orange-500 bg-clip-text text-transparent"><AnimatedOdometer value={y ? 199 : 19} prefix="$" locale="en-US" /></p>
      <p className="mt-6 text-8xl font-extrabold bg-gradient-to-r from-fuchsia-600 to-orange-500 bg-clip-text text-transparent">$19 plain</p>
    </main>
  )
}
