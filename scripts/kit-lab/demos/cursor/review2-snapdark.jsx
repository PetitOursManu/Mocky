export default function Screen() {
  const [n, setN] = React.useState(0)
  return (
    <main className="min-h-screen bg-zinc-950 px-16 py-12 text-zinc-100">
      <AnimatedCursorSnap />
      <nav className="flex items-center gap-3">
        <span className="mr-auto text-xl font-bold">Night</span>
        <a href="#a" className="rounded-lg px-4 py-2 text-sm">Docs</a>
        <a href="#b" className="rounded-lg px-4 py-2 text-sm">Blog</a>
      </nav>
      <div className="mt-24 flex items-center gap-4">
        <button id="go" onClick={() => setN(n + 1)} className="rounded-full bg-white px-7 py-3.5 font-medium text-black">Clicked {n}</button>
        <button id="ghost" className="rounded-md border border-zinc-700 px-7 py-3.5">Ghost</button>
        <input id="f" className="rounded border border-zinc-700 bg-zinc-900 px-3 py-3" placeholder="Email" />
      </div>
      <p className="mt-10 max-w-md text-zinc-400">Inline <a href="#c" className="underline">link in a sentence that wraps across two lines of text</a> here.</p>
    </main>
  )
}
