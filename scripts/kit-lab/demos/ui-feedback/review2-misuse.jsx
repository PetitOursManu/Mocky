export default function Screen() {
  const [n, setN] = React.useState(0)
  const [paid, setPaid] = React.useState(true)
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-12">
      <h1 className="text-2xl font-semibold">Order confirmed</h1>
      <p className="mt-2 text-zinc-400">Confetti mounted with trigger already true; icons passed as components; target written without a hash.</p>
      <AnimatedConfetti trigger={paid} count={120} />
      <div className="mt-8 flex items-center gap-6">
        <span id="basket" className="grid h-11 w-11 place-items-center rounded-full border border-zinc-600">🛒<b className="ml-1 text-xs">{n}</b></span>
        <AnimatedCartButton target="basket" onAdd={() => setN((c) => c + 1)} className="bg-lime-300 text-zinc-900" />
        <AnimatedHoldButton id="hold" onConfirm={() => {}} hint="Maintenez pour confirmer" fillClassName="bg-red-500" className="text-zinc-100">Hold to delete</AnimatedHoldButton>
        <AnimatedStatusButton id="sm" className="sm:px-10 font-sans">Save</AnimatedStatusButton>
      </div>
      <AnimatedFab className="fixed bottom-8 right-8" defaultOpen items={[{ label: 'Edit', icon: Icon.Edit }, { label: 'Upload', icon: Icon.Upload }]} icon={Icon.Plus} />
      <div className="fixed bottom-24 left-[40%]"><AnimatedRadialMenu defaultOpen direction="up" items={[{ label: 'a', icon: Icon.Home }, { label: 'b', icon: Icon.Search }, { label: 'c', icon: Icon.Settings }]} /></div>
    </main>
  )
}
