export default function Screen() {
  return (
    <main className="min-h-screen bg-zinc-950 p-5 font-sans text-white">
      <AnimatedTabs indicatorClassName="bg-white" tabs={['Overview', 'Pricing', 'Reviews', 'Specs', 'Shipping', 'FAQ'].map((l) => ({ label: l, content: <p className="pt-4 text-zinc-400">{l} panel</p> }))} />
      <div className="mt-8"><AnimatedTabs indicator="underline" tabs={['Overview', 'Pricing', 'Reviews', 'Specs', 'Shipping', 'FAQ'].map((l) => ({ label: l }))} /></div>
    </main>
  )
}
