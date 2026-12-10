export default function Screen() {
  return (
    <main className="min-h-screen bg-zinc-100 p-10 font-sans text-zinc-900">
      <AnimatedTabs listClassName="bg-zinc-200" indicatorClassName="bg-white shadow-md" tabs={[{ label: 'Preview' }, { label: 'Code' }, { label: 'Settings' }]} />
      <div className="mt-8 flex justify-center">
        <AnimatedTabs indicator="underline" tabs={[{ label: 'Featured', content: <p className="pt-3">A</p> }, { label: 'New', content: <p className="pt-3">B</p> }]} />
      </div>
    </main>
  )
}
