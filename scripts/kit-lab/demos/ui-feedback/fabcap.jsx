export default function Screen() {
  return (
    <main className="relative min-h-screen bg-neutral-950 text-white">
      <div className="absolute left-20 top-20"><AnimatedFab items={[]} buttonClassName="bg-lime-300 text-black border-lime-300" /></div>
      <div className="absolute left-60 top-20"><AnimatedFab items={[{label:'a'}]} buttonClassName="bg-lime-300 text-black border-lime-300" /></div>
      <div className="absolute left-96 top-20"><AnimatedFab items={[{label:'a'}]} /></div>
      <div className="absolute left-[30rem] top-20"><AnimatedFab items={[{label:'a'}]} buttonClassName="bg-lime-300 text-black border-lime-300" itemClassName="bg-white/10" labelClassName="bg-black/60 text-white" /></div>
    </main>
  )
}
