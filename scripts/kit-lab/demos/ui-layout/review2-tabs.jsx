export default function Screen() {
  const [v, setV] = useState('b')
  const [show, setShow] = useState(true)
  const T = (n) => ['Alpha', 'Beta', 'Gamma', 'Delta'].slice(0, n).map((l, i) => ({ id: 'abcd'[i], label: l, content: <div className="pt-4"><div className="rounded-2xl bg-white/5 p-6 shadow-xl"><p className="text-lg">{l} panel</p>{i === 2 && <p className="mt-2 text-white/60">Taller panel line two.<br/>Line three.<br/>Line four.</p>}</div></div> }))
  return (
    <main className="min-h-screen bg-zinc-950 p-8 font-sans text-white">
      <div className="flex gap-2">
        <button id="ext" onClick={() => setV(v === 'd' ? 'a' : 'd')} className="rounded bg-zinc-800 px-3 py-1 text-sm">external</button>
        <button id="toggle" onClick={() => setShow(!show)} className="rounded bg-zinc-800 px-3 py-1 text-sm">toggle</button>
        <span id="val">{v}</span>
      </div>
      <div className="mt-6 w-[520px]">
        {show && <AnimatedTabs value={v} onChange={setV} listClassName="w-full" tabClassName="flex-1" indicatorClassName="bg-white shadow-lg" tabs={T(4)} />}
      </div>
      <div className="mt-10 w-[520px]">
        <AnimatedTabs indicator="underline" listClassName="border-b border-white/10" activeTabClassName="text-lime-300" tabs={T(3)} />
      </div>
      <div className="mt-10">
        <AnimatedTabs indicatorClassName="bg-lime-400" tabs={[{ label: 'Day', icon: <Icon.Sun className="h-4 w-4" /> }, { label: 'Night', icon: <Icon.Moon className="h-4 w-4" /> }]} />
      </div>
    </main>
  )
}
