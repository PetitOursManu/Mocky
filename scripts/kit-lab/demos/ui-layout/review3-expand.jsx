const img = (h) => 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(' + h + ',80%,60%)"/><stop offset="1" stop-color="hsl(' + (h+60) + ',80%,30%)"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><circle cx="600" cy="420" r="120" fill="rgba(255,255,255,.35)"/></svg>')
export default function Screen() {
  return (
    <main className="min-h-[2000px] bg-zinc-950 font-sans text-white">
      <div className="h-[700px] p-10"><h1 className="text-4xl font-bold">Today</h1><p className="mt-2 text-white/60">Scroll down to the stories.</p></div>
      <div id="row" className="flex gap-5 overflow-x-auto px-10 pb-6">
        {[20, 140, 260, 320].map((h, i) => (
          <AnimatedExpand key={h} id={'c' + i} image={img(h)} eyebrow="Editor's choice" title={'Story number ' + (i + 1)} summary="Five apps for your next trip" className="h-80 w-72 shrink-0 rounded-3xl transition-all duration-300 hover:scale-[1.02]">
            {Array.from({ length: 14 }).map((_, k) => <p key={k} className="mb-4 text-white/80">Paragraph {k + 1}. A long body of text that should scroll inside the opened view without being cut off at the bottom.</p>)}
          </AnimatedExpand>
        ))}
      </div>
      <div className="px-10"><AnimatedExpand id="plain" title="No picture card" eyebrow="Plain" summary="Opens in its own colour" className="h-48 w-80 bg-amber-300 text-zinc-900"><p>Plain body.</p><button className="mt-4 rounded bg-black px-3 py-2 text-white">Inner action</button></AnimatedExpand></div>
    </main>
  )
}
