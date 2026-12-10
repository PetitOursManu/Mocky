const VARIANTS = ['wipe', 'clip-wipe', 'stagger-wipe', 'blinds', 'shutter', 'doors', 'iris', 'iris-click', 'pixels', 'fade']

const PAGES = [
  { kicker: 'Studio', title: 'We design calm software.', body: 'Twelve people, one floor, no account managers. You talk to the people who draw and build your product.', tone: 'bg-white' },
  { kicker: 'Work', title: 'Forty products since 2014.', body: 'Banking apps, a museum guide, two airlines and a lot of internal tools nobody will ever see but everybody uses.', tone: 'bg-amber-50' },
  { kicker: 'Contact', title: 'hello@calm.studio', body: 'Tell us what you are making. We answer every message within two working days, including the ones we have to decline.', tone: 'bg-sky-50' },
]

export default function Screen() {
  const [variant, setVariant] = useState('wipe')
  const [tab, setTab] = useState(0)
  const page = PAGES[tab]
  return (
    <main className="min-h-screen bg-stone-100 px-12 py-10 font-sans text-stone-900">
      <div className="flex flex-wrap gap-2">
        {VARIANTS.map((v) => (
          <button key={v} id={'v-' + v} onClick={() => setVariant(v)} className={'rounded-full px-3 py-1 text-xs font-medium ' + (v === variant ? 'bg-stone-900 text-white' : 'bg-white text-stone-600')}>
            {v}
          </button>
        ))}
      </div>
      <div className="mt-8 flex gap-2" role="tablist">
        {PAGES.map((p, i) => (
          <button key={p.kicker} id={'t-' + i} role="tab" aria-selected={i === tab} onClick={() => setTab(i)} className={'rounded-xl px-5 py-2.5 text-sm font-semibold ' + (i === tab ? 'bg-stone-900 text-white' : 'bg-white text-stone-700')}>
            {p.kicker}
          </button>
        ))}
      </div>
      <AnimatedCurtain on={tab} variant={variant} direction={undefined} className={'mt-6 rounded-3xl p-12 shadow-sm ' + page.tone} id="area">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-stone-500">{page.kicker}</p>
        <h1 className="mt-4 max-w-3xl text-6xl font-bold tracking-tight">{page.title}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-600">{page.body}</p>
        {tab === 1 && (
          <div className="mt-10 grid grid-cols-3 gap-4">
            {['Banking', 'Museum', 'Airline'].map((x) => (
              <div key={x} className="rounded-2xl bg-white p-6 text-lg font-semibold">{x}</div>
            ))}
          </div>
        )}
      </AnimatedCurtain>
    </main>
  )
}
