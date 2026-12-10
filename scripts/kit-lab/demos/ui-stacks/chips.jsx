export default function Screen() {
  const [tags, setTags] = useState(['Design', 'Typography', 'Motion', 'Branding', 'Illustration', 'UX research', 'Webflow'].map((t, i) => ({ id: i + 1, t })))
  const n = useRef(8)
  return (
    <main className="min-h-screen bg-white p-16 font-sans text-zinc-900">
      <h2 className="text-lg font-semibold">Skills</h2>
      <AnimatedPresenceList as="div" items={tags} effect="pop" appear className="mt-4 flex max-w-md flex-wrap gap-2">
        {(x) => (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 py-1.5 pl-3 pr-2 text-sm">
            {x.t}
            <button data-x={x.id} aria-label={'Remove ' + x.t} onClick={() => setTags((ts) => ts.filter((y) => y.id !== x.id))} className="rounded-full p-0.5 text-zinc-500 hover:bg-zinc-200"><Icon.X className="h-3.5 w-3.5" /></button>
          </span>
        )}
      </AnimatedPresenceList>
      <button id="add" onClick={() => setTags((ts) => [...ts, { id: n.current++, t: ['Figma', 'Framer', '3D', 'Copywriting'][n.current % 4] }])} className="mt-6 rounded-lg border px-3 py-1.5 text-sm">Add a skill</button>
    </main>
  )
}
