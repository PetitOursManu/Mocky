export default function Screen() {
  return (
    <main className="min-h-screen bg-white text-neutral-900 p-12 font-sans">
      <div className="flex flex-col items-start gap-6">
        <AnimatedStatusButton id="big" className="bg-indigo-600 text-white text-2xl font-bold tracking-wide border-indigo-600" onClick={() => new Promise(r => setTimeout(r, 800))}>Réserver maintenant</AnimatedStatusButton>
        <AnimatedStatusButton id="huge" className="bg-black text-white text-4xl font-black uppercase tracking-widest" labels={{ success: 'OK' }}>Subscribe today</AnimatedStatusButton>
        <AnimatedCartButton id="cartb" target="#c" className="bg-amber-400 text-black text-xl uppercase tracking-[0.3em]">Add to bag</AnimatedCartButton>
        <AnimatedStatusButton id="cp" copy="hello" className="text-lg font-mono">copy hello world</AnimatedStatusButton>
        <span id="c">cart</span>
      </div>
    </main>
  )
}
