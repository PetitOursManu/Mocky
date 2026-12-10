export default function Screen() {
  const rows = [
    ['en-CA', { prefix: '$', currency: 'USD' }],
    ['fr-FR', { prefix: '$', currency: 'USD' }],
    ['en-AU', { prefix: '$', currency: 'USD' }],
    ['es-MX', { prefix: '$', currency: 'USD' }],
    ['en-US', { prefix: '$', currency: 'USD', suffix: '/mo' }],
    ['fr-FR', { currency: 'EUR', suffix: ' HT' }],
    ['fr-FR', { currency: 'EUR', suffix: ' € HT' }],
    ['en-US', { prefix: '+', value: 12, suffix: '%' }],
    ['en-US', { value: 0.12, format: 'percent', suffix: '%' }],
  ]
  return (
    <main className="min-h-screen bg-white text-slate-900 font-sans p-6 space-y-1">
      {rows.map(([loc, o], i) => (
        <p key={i} className="text-2xl font-semibold"><span className="text-sm text-slate-400 w-48 inline-block">{loc} {JSON.stringify(o)}</span> <AnimatedOdometer value={o.value || 19} locale={loc} {...o} /></p>
      ))}
    </main>
  )
}
