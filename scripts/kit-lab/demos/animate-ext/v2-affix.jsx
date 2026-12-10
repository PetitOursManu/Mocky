export default function Screen() {
  const rows = [
    ['fr-FR', { currency: 'EUR', suffix: ' € HT' }],
    ['fr-FR', { currency: 'EUR', suffix: ' € TTC' }],
    ['fr-FR', { currency: 'EUR', suffix: '€/mois' }],
    ['fr-FR', { currency: 'EUR', suffix: ' €' }],
    ['en-US', { currency: 'EUR', suffix: ' € HT' }],
    ['en-US', { currency: 'EUR', prefix: '€' }],
    ['fr-CA', { currency: 'CAD', suffix: ' $ CAD' }],
    ['de-CH', { currency: 'CHF', prefix: 'CHF ' }],
    ['en-GB', { currency: 'GBP', prefix: '£', suffix: ' inc. VAT' }],
    ['en-US', { prefix: '$', suffix: ' USD' }],
    ['en-US', { currency: 'USD', suffix: ' HT' }],
    ['fr-FR', { suffix: ' €' }],
  ]
  return (
    <main className="min-h-screen bg-white text-slate-900 font-sans p-4 space-y-1">
      {rows.map(([loc, o], i) => (
        <p key={i} className="text-xl font-semibold"><span className="text-xs text-slate-400 w-40 inline-block">{loc} {JSON.stringify(o)}</span> <span data-row={i}><AnimatedOdometer value={19} locale={loc} {...o} /></span></p>
      ))}
    </main>
  )
}
