// Review r3: an app shell (h-screen, inner scroller) whose content grows after mount
// (pictures loading); the pinch box was decided at mount.
export default function Screen() {
  const [more, setMore] = useState(false)
  useEffect(() => { const t = setTimeout(() => setMore(true), 1000); return () => clearTimeout(t) }, [])
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white font-sans">
      <header className="p-4 font-bold">Plan</header>
      <main id="m" className="flex-1 overflow-y-auto p-4">
        <AnimatedPinch className="h-80 rounded-xl bg-zinc-200"><div className="flex h-full w-full items-center justify-center">Plan du site</div></AnimatedPinch>
        {more ? Array.from({ length: 6 }, (_, i) => <div key={i} className="mt-4 h-48 rounded-xl bg-sky-200" />) : null}
      </main>
    </div>
  )
}
