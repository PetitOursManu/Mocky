// An inbox: swipe a row left to delete or flag it, right to archive.
export default function Screen() {
  const [mails, setMails] = useState([
    { id: 1, from: 'Léa Martin', subject: 'Maquettes de la page d’accueil', time: '09:41' },
    { id: 2, from: 'Studio Nord', subject: 'Facture n°2041 — décembre', time: '08:12' },
    { id: 3, from: 'Hugo', subject: 'On déjeune jeudi ?', time: 'Hier' },
    { id: 4, from: 'GitHub', subject: '[mocky] 3 nouvelles demandes de fusion', time: 'Hier' },
    { id: 5, from: 'Camille Roux', subject: 'Retours sur la présentation', time: 'Lun.' },
  ])
  const [log, setLog] = useState('')
  const remove = (id) => setMails((m) => m.filter((x) => x.id !== id))
  return (
    <main className="min-h-screen bg-white font-sans text-zinc-900">
      <header className="px-5 pb-3 pt-8"><h1 className="text-3xl font-bold">Boîte de réception</h1><p id="log" className="text-sm text-zinc-500">{log || ' '}</p></header>
      <ul className="border-t border-zinc-200">
        {mails.map((m) => (
          <li key={m.id} className="border-b border-zinc-200">
            <AnimatedSwipeRow
              left={[{ label: 'Archiver', tone: 'accent', icon: <Icon.Download className="h-5 w-5" />, remove: true, onClick: () => { remove(m.id); setLog('Archivé : ' + m.from) } }]}
              right={[
                { label: 'Supprimer', tone: 'danger', icon: <Icon.Trash className="h-5 w-5" />, remove: true, onClick: () => { remove(m.id); setLog('Supprimé : ' + m.from) } },
                { label: 'Signaler', tone: 'warning', icon: <Icon.Bookmark className="h-5 w-5" />, onClick: () => setLog('Signalé : ' + m.from) },
              ]}
            >
              <button className="flex w-full items-start gap-3 bg-white px-5 py-3.5 text-left" onClick={() => setLog('Ouvert : ' + m.from)}>
                <div className="mt-1 h-2.5 w-2.5 flex-none rounded-full bg-blue-500" />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between"><span className="font-semibold">{m.from}</span><span className="text-sm text-zinc-400">{m.time}</span></div>
                  <div className="truncate text-[15px] text-zinc-600">{m.subject}</div>
                </div>
              </button>
            </AnimatedSwipeRow>
          </li>
        ))}
      </ul>
    </main>
  )
}
