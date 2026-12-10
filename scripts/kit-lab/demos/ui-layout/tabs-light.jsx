export default function Screen() {
  return (
    <main className="min-h-screen bg-stone-50 px-10 py-12 font-sans text-stone-900">
      <AnimatedTabs tabs={[{ label: 'All' }, { label: 'Design' }, { label: 'Engineering' }, { label: 'Marketing' }]} />
      <div className="mt-10 max-w-lg">
        <AnimatedTabs indicator="underline" tabs={[
          { label: 'Description', content: <p className="pt-4 text-stone-600">A soft linen shirt, cut loose, washed twice so it arrives already broken in.</p> },
          { label: 'Materials', content: <div className="pt-4 text-stone-600"><p>100% European linen.</p><p className="mt-2">Mother-of-pearl buttons.</p><p className="mt-2">Garment dyed in Portugal.</p><p className="mt-2">Machine wash cold.</p></div> },
          { label: 'Shipping', content: <p className="pt-4 text-stone-600">Free over 80 €.</p> },
        ]} />
      </div>
    </main>
  )
}
