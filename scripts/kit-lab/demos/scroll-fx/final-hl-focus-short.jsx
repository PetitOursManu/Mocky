const P = ["We started as two people and a borrowed desk. Ten years later we are forty, and the desk is still borrowed.", "We still answer every email ourselves, we still ship on Fridays, and we still believe a good tool should disappear."]
export default function Screen() {
  return (
    <div className="bg-white text-neutral-900 font-sans">
      <section className="px-12 pt-24 pb-8"><p className="text-sm uppercase tracking-widest text-neutral-500">About</p></section>
      <section className="px-12 pb-24 max-w-4xl"><AnimatedScrollHighlight mode="focus" paragraphs={P} className="text-5xl font-medium leading-tight space-y-8" /></section>
      <footer className="px-12 py-8 text-sm text-neutral-500 border-t">© 2026 Borrowed Desk</footer>
    </div>
  )
}
