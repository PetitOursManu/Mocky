export default function Screen() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  return (
    <main className="min-h-screen bg-white p-5 text-zinc-900 font-sans">
      <p className="text-xs text-zinc-500">B: squeezed row, promise-driven</p>
      <div className="mt-2 flex items-center gap-3">
        <AnimatedCartButton id="cb" target="#c" className="bg-black px-5 py-3 font-semibold text-white">Ajouter au panier</AnimatedCartButton>
        <AnimatedStatusButton id="sb" onClick={() => wait(1500)} labels={{ loading: 'Enregistrement en cours', success: 'Enregistré pour plus tard' }} className="px-5 py-3 font-semibold">Enregistrer pour plus tard</AnimatedStatusButton>
      </div>
      <p className="mt-6 text-xs text-zinc-500">E: room to grow (width must animate on one line)</p>
      <div className="mt-2 flex items-center gap-3">
        <AnimatedStatusButton id="grow" onClick={() => wait(1500)} labels={{ loading: 'Envoi en cours', success: 'Envoyé' }} className="bg-indigo-600 text-white">Envoyer</AnimatedStatusButton>
        <AnimatedStatusButton id="copy" copy="AURORA10" className="font-mono">AURORA10</AnimatedStatusButton>
      </div>
      <p className="mt-6 text-xs text-zinc-500">F: fixed width, long hidden labels</p>
      <AnimatedStatusButton id="fx" onClick={() => wait(1500)} labels={{ loading: 'Paiement en cours de traitement', success: 'Paiement accepté, merci' }} className="mt-2 w-32 bg-zinc-900 text-white">Payer</AnimatedStatusButton>
      <p className="mt-6 text-xs text-zinc-500">G: hold, unsized, long confirmation</p>
      <AnimatedHoldButton id="hold" duration={400} confirmedLabel="Compte supprimé définitivement" className="mt-2 bg-rose-600 text-white">Maintenir</AnimatedHoldButton>
      <span id="c" className="mt-6 block">cart</span>
    </main>
  )
}
