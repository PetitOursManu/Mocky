export default function Screen() {
  return (
    <main className="min-h-screen bg-white p-10 text-zinc-900 font-sans">
      <details id="d" className="rounded-xl border p-4">
        <summary className="cursor-pointer font-semibold">Share this recipe</summary>
        <div className="mt-4 flex gap-3">
          <AnimatedStatusButton id="cp" copy="https://example.com/r/42">Copy link</AnimatedStatusButton>
          <AnimatedStatusButton id="sv" className="bg-black text-white" onClick={() => new Promise(r => setTimeout(r, 800))}>Save recipe</AnimatedStatusButton>
        </div>
      </details>
    </main>
  )
}
