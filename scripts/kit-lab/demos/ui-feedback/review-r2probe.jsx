export default function Screen() {
  const [copied, setCopied] = React.useState('')
  const [n, setN] = React.useState(0)
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  return (
    <main className="min-h-screen bg-white text-zinc-900 p-10">
      <h1 className="text-2xl font-semibold">Probe: theming and misuse</h1>
      <p className="mt-1 text-sm text-zinc-500">Text-colour-only classes on menu parts, icons missing, copy focus.</p>
      <div className="mt-8 flex items-center gap-6">
        <AnimatedStatusButton id="copy" copy="hello" onCopy={(ok) => setCopied(String(ok))} className="text-sm">Copy</AnimatedStatusButton>
        <span id="copied" className="text-xs">copied: {copied}</span>
        <AnimatedStatusButton id="iconly" state="success" labels={{ success: '' }} className="bg-emerald-600 text-white">Save</AnimatedStatusButton>
        <AnimatedStatusButton id="full" className="w-64 bg-zinc-900 text-white" onClick={() => wait(800)}>Fixed width</AnimatedStatusButton>
        <AnimatedStatusButton id="dbl" className="bg-indigo-600 text-white" onClick={() => { setN((c) => c + 1); return wait(700) }}>Clicks {n}</AnimatedStatusButton>
        <button id="lb" className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-white"><AnimatedLoader variant="spinner" size={16} label={false} />Saving</button>
      </div>
      <div className="mt-40 flex items-end gap-40 pl-40">
        <AnimatedFab id="fab1" defaultOpen itemClassName="text-indigo-600" labelClassName="text-indigo-700" items={[{ label: 'Edit draft', icon: <Icon.Edit /> }, { label: 'Share', icon: <Icon.Share /> }]} />
        <AnimatedRadialMenu id="rad1" defaultOpen itemClassName="text-rose-600" direction="up" items={[{ label: 'Home', icon: <Icon.Home /> }, { label: 'Search', icon: <Icon.Search /> }, { label: 'Settings', icon: <Icon.Settings /> }]} />
        <AnimatedRadialMenu id="rad2" defaultOpen direction="up" items={[{ label: 'Home' }, { label: 'Search' }, { label: 'Settings' }]} />
        <AnimatedFab id="fab2" defaultOpen buttonClassName="text-lime-300" items={[{ label: 'No icon here' }, { label: 'Nor here' }]} />
      </div>
    </main>
  )
}
