export default function Screen() {
  return (
    <main className="min-h-screen bg-white p-5 text-zinc-900 font-sans">
      <p className="text-xs text-zinc-500">A: plain buttons in a flex row</p>
      <div className="mt-2 flex items-center gap-3">
        <button className="rounded-full bg-black px-5 py-3 font-semibold text-white">Ajouter au panier</button>
        <button className="rounded-full border px-5 py-3 font-semibold">Enregistrer pour plus tard</button>
      </div>
      <p className="mt-6 text-xs text-zinc-500">B: the same row with the pack</p>
      <div className="mt-2 flex items-center gap-3">
        <AnimatedCartButton id="cb" target="#c" className="bg-black px-5 py-3 font-semibold text-white">Ajouter au panier</AnimatedCartButton>
        <AnimatedStatusButton id="sb" className="px-5 py-3 font-semibold">Enregistrer pour plus tard</AnimatedStatusButton>
      </div>
      <p className="mt-6 text-xs text-zinc-500">C: footer of a card</p>
      <div className="mt-2 flex items-center justify-between gap-4 rounded-2xl border p-4">
        <span className="text-2xl font-bold">129 €</span>
        <AnimatedCartButton id="cb2" target="#c" className="bg-indigo-600 text-white">Ajouter au panier</AnimatedCartButton>
      </div>
      <p className="mt-6 text-xs text-zinc-500">D: hold beside cancel</p>
      <div className="mt-2 flex gap-3">
        <button className="rounded-full border px-4 py-2">Annuler</button>
        <AnimatedHoldButton id="hb" className="bg-rose-600 text-white">Maintenir pour supprimer le compte</AnimatedHoldButton>
      </div>
      <span id="c" className="mt-6 block">cart</span>
    </main>
  )
}
