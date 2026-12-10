// A dark to-do list whose "remove" handler forgets to remove: the row must come back.
export default function Screen() {
  const [log, setLog] = useState('')
  const tasks = ['Relire le contrat', 'Appeler le plombier', 'Réserver le train', 'Payer la cantine']
  return (
    <main className="min-h-screen bg-zinc-950 p-4 font-sans text-zinc-100">
      <h1 className="text-2xl font-bold">À faire</h1>
      <p id="log" className="mb-3 text-sm text-zinc-400">{log || ' '}</p>
      <ul className="overflow-hidden rounded-2xl bg-zinc-900">
        {tasks.map((t) => (
          <li key={t} className="border-b border-zinc-800 last:border-0">
            <AnimatedSwipeRow group="todo"
              left={[{ label: 'Fait', tone: 'success', icon: <Icon.Check className="h-5 w-5" />, onClick: () => setLog('Fait : ' + t) }]}
              right={[{ label: 'Supprimer', tone: 'danger', remove: true, onClick: () => setLog('Supprimer ? ' + t) }]}>
              <div className="bg-zinc-900 px-4 py-4">{t}</div>
            </AnimatedSwipeRow>
          </li>
        ))}
      </ul>
    </main>
  )
}
