const QUOTES = [
  { q: 'We shipped the redesign in two weeks instead of two months.', a: 'Lena, Northwind' },
  { q: 'Our onboarding completion went from 41% to 68%.', a: 'Marco, Pillar' },
  { q: 'The only tool our designers and engineers both open daily.', a: 'Aiko, Tandem' },
  { q: 'Support answers in minutes, not days.', a: 'Sam, Brightline' },
  { q: 'Paid for itself in the first month.', a: 'Jo, Fieldwork' },
];
const PLANS = ['Starter', 'Team', 'Business', 'Enterprise'];

function Counter({ name }) {
  const [n, setN] = useState(0);
  return (
    <button id={'cnt-' + name} className="mt-3 rounded-full bg-indigo-600 text-white px-3 py-1 text-sm" onClick={() => setN(n + 1)}>
      Like {name} · {n}
    </button>
  );
}

export default function Screen() {
  const [plan, setPlan] = useState(0);
  return (
    <main className="min-h-screen font-sans">
      <section className="bg-slate-950 text-white px-5 md:px-12 py-12">
        <h2 className="text-3xl font-semibold">Loved by teams</h2>
        <div className="mt-6">
          <AnimatedCarousel id="quotes" perView={{ base: 1, md: 3 }} loop autoplay={3500} label="Testimonials">
            {QUOTES.map((r) => (
              <figure key={r.a} className="h-full rounded-2xl bg-slate-800 p-6">
                <blockquote className="text-lg">“{r.q}”</blockquote>
                <figcaption className="mt-4 text-sm text-slate-400">{r.a}</figcaption>
                <Counter name={r.a.split(',')[0]} />
              </figure>
            ))}
          </AnimatedCarousel>
        </div>
      </section>
      <section className="bg-white text-slate-900 px-5 md:px-12 py-12">
        <h2 className="text-3xl font-semibold">Plans</h2>
        <p id="plan-out" className="text-sm text-slate-500">plan {plan}</p>
        <div className="mt-6">
          <AnimatedCarousel id="plans" effect="arc" loop onChange={setPlan} label="Plans">
            {PLANS.map((p, k) => (
              <div key={p} className="h-56 rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow">
                <h3 className="text-xl font-semibold">{p}</h3>
                <p className="mt-2 text-slate-600">${(k + 1) * 12}/mo</p>
                <Counter name={p} />
              </div>
            ))}
          </AnimatedCarousel>
        </div>
      </section>
      <section className="bg-amber-50 text-stone-900 px-5 md:px-12 py-12 grid md:grid-cols-2 gap-8">
        <div>
          <h2 className="text-2xl font-semibold">Fade</h2>
          <AnimatedCarousel id="fade" effect="fade" loop label="Tips" className="mt-4">
            {['Plan the week', 'Ship small', 'Measure'].map((t) => (
              <div key={t} className="h-40 rounded-2xl bg-amber-200 p-6 text-2xl font-semibold">{t}<Counter name={t} /></div>
            ))}
          </AnimatedCarousel>
        </div>
        <div>
          <h2 className="text-2xl font-semibold">Scale</h2>
          <AnimatedCarousel id="scale" effect="scale" loop label="Cards" className="mt-4">
            {['One', 'Two', 'Three', 'Four'].map((t) => (
              <div key={t} className="h-40 rounded-2xl bg-stone-800 text-white p-6 text-2xl font-semibold">{t}<Counter name={t} /></div>
            ))}
          </AnimatedCarousel>
        </div>
      </section>
    </main>
  );
}
