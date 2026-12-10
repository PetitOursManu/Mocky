export default function Screen() {
  const [plan, setPlan] = useState('yearly')
  const long = (n) => <div className="space-y-2">{Array.from({length:n}).map((_,i)=><p key={i} className="rounded-lg bg-zinc-100 p-3">Row {i+1} of the panel</p>)}</div>
  return (
    <main className="min-h-screen bg-white p-10 font-sans text-zinc-900">
      <h1 className="text-2xl font-bold">Pricing</h1>
      <AnimatedTabs id="seg" value={plan} onChange={setPlan} tabs={[{id:'monthly',label:'Monthly'},{id:'yearly',label:'Yearly — save 20%'}]} listClassName="mt-4 bg-zinc-100" indicatorClassName="bg-zinc-900" />
      <p className="mt-2 text-sm">plan: <span id="plan">{plan}</span></p>
      <AnimatedTabs className="mt-8 max-w-xl" indicator="underline" tabs={[
        {id:'a',label:'Overview',icon:<Icon.Home className="h-4 w-4"/>,content:long(2)},
        {id:'b',label:'Reviews',icon:<Icon.Star className="h-4 w-4"/>,content:long(6)},
        {id:'c',label:'Specs',content:long(1)},
      ]} panelClassName="mt-4" />
      <p className="mt-6 rounded bg-amber-100 p-4">Content below the tabs</p>
      <AnimatedTabs className="mt-8" indicatorClassName="bg-indigo-600 shadow" tabs={[{label:'Design'},{label:'Develop'},{label:'Deploy'}]} />
    </main>
  )
}
