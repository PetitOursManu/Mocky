// Review r3: a deck near the right edge of a phone page, thrown right.
export default function Screen() {
  return (
    <main className="flex min-h-screen flex-col items-end gap-6 bg-white p-4 font-sans text-zinc-900">
      <AnimatedSwipeDeck items={[1, 2, 3, 4].map((n) => ({ id: n, label: 'C' + n }))} controls labels={{ left: 'Non', right: 'Oui' }}
        renderCard={(p) => <div className="flex h-full items-center justify-center bg-sky-200 text-5xl font-bold">{p.label}</div>}
        className="h-72 w-60" />
      <p>Texte sous le paquet</p>
    </main>
  )
}
