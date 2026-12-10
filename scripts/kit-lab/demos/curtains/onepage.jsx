const PAGES = {
  home: { bg: 'bg-rose-50', ink: 'text-rose-950', title: 'Bloom & Co.', sub: 'Flowers delivered the same morning, anywhere in Lyon.' },
  shop: { bg: 'bg-emerald-950', ink: 'text-emerald-50', title: 'The shop', sub: 'Forty bouquets, re-made every week from what the market had.' },
  about: { bg: 'bg-amber-100', ink: 'text-amber-950', title: 'About us', sub: 'Two florists, one van, and a cold room behind the station.' },
}

export default function Screen() {
  const [page, setPage] = useState('home')
  const p = PAGES[page]
  return (
    <AnimatedCurtain on={page} fullscreen variant="pixels" color="#e11d48" className={'min-h-screen font-sans ' + p.bg + ' ' + p.ink}>
      <nav className="flex gap-6 px-12 py-8 text-sm font-semibold">
        {Object.keys(PAGES).map((k) => (
          <button key={k} id={'p-' + k} onClick={() => setPage(k)} className={k === page ? 'underline underline-offset-8' : 'opacity-70'}>{k}</button>
        ))}
      </nav>
      <section className="px-12 pt-24">
        <h1 className="text-8xl font-bold tracking-tight">{p.title}</h1>
        <p className="mt-6 max-w-xl text-2xl opacity-80">{p.sub}</p>
      </section>
    </AnimatedCurtain>
  )
}
