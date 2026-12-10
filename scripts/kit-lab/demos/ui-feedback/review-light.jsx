export default function Screen() {
  const [count, setCount] = React.useState(0)
  const wait = (ms) => new Promise((res) => setTimeout(res, ms))
  return (
    <main className="min-h-screen bg-stone-50 text-stone-900 px-14 py-10 font-sans">
      <div className="flex items-start justify-between">
        <h1 className="text-2xl font-semibold">Light page, defaults only</h1>
        <span id="cart" className="relative inline-grid h-11 w-11 place-items-center rounded-full bg-stone-200">🛒<b className="absolute -right-1 -top-1 text-xs">{count}</b></span>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-6">
        <AnimatedStatusButton id="a1" onClick={() => wait(900)}>Save</AnimatedStatusButton>
        <AnimatedStatusButton id="a2" copy="hello">Copy link</AnimatedStatusButton>
        <AnimatedStatusButton id="a3" state="error">Pay now</AnimatedStatusButton>
        <AnimatedStatusButton id="a4" state="success" className="bg-black text-white">Subscribe</AnimatedStatusButton>
        <AnimatedHoldButton id="h1">Hold to delete</AnimatedHoldButton>
        <AnimatedCartButton id="c1" target="#cart" onAdd={() => setCount((c) => c + 1)} />
      </div>
      <div className="mt-8 flex items-center gap-6">
        <button id="r1" className="rounded-lg bg-stone-900 px-5 py-2 text-lg leading-none text-white"><AnimatedRollingLabel>Get going quickly</AnimatedRollingLabel></button>
        <button id="r2" className="rounded-lg border px-5 py-2 text-3xl font-black"><AnimatedRollingLabel by="word">Jump high</AnimatedRollingLabel></button>
        <a id="r3" href="#" className="underline text-xl">A link with <AnimatedRollingLabel>rolling</AnimatedRollingLabel> inside</a>
      </div>
      <div className="mt-10 flex items-center gap-10">
        {['spinner','dots','jump','bar','ripple','line','fill-text','path'].map(v => <AnimatedLoader key={v} variant={v} />)}
      </div>
      <div className="mt-24 flex items-end gap-40 pl-40">
        <AnimatedRadialMenu id="rad" items={[{label:'A', icon:<Icon.Home className="w-5 h-5"/>},{label:'B', icon:<Icon.Search className="w-5 h-5"/>},{label:'C', icon:<Icon.Settings className="w-5 h-5"/>}]} />
        <AnimatedFab id="fab" items={[{label:'New post', icon:<Icon.Edit className="w-5 h-5"/>},{label:'Upload', icon:<Icon.Upload className="w-5 h-5"/>}]} />
      </div>
    </main>
  )
}
