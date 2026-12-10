export default function Screen() {
  const [log, setLog] = React.useState('none')
  const I = (d) => <svg viewBox="0 0 24 24" className="mockyuf-ic" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
  const items = [
    { label: 'Home', icon: I('M3 11l9-8 9 8M5 10v10h14V10'), onClick: () => setLog('home') },
    { label: 'Favourites', icon: I('M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.6A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z'), onClick: () => setLog('fav') },
    { label: 'Search', icon: I('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3'), onClick: () => setLog('search') },
    { label: 'Settings', icon: I('M4 6h16M4 12h16M4 18h16'), onClick: () => setLog('settings') },
  ]
  return (
    <main className="relative min-h-screen bg-neutral-950 text-white font-sans">
      <p className="absolute left-14 top-10 text-xs uppercase tracking-[0.25em] text-neutral-400">ui-feedback · menus</p>
      <p id="log" className="absolute left-14 top-20 text-sm text-neutral-300">picked: {log}</p>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: '30%' }}>
        <AnimatedRadialMenu id="radial" direction="up" radius={110} items={items} buttonClassName="bg-white text-black border-white" itemClassName="bg-sky-500 text-white border-sky-400" />
      </div>
      <div className="absolute" style={{ left: '62%', top: '55%' }}>
        <AnimatedRadialMenu id="around" direction="around" items={items} radius={90} buttonClassName="bg-fuchsia-500 text-white border-fuchsia-400" itemClassName="bg-white/10" />
      </div>
      <AnimatedFab id="fab" className="absolute bottom-8 right-8" label="Create"
        buttonClassName="bg-lime-300 text-black border-lime-300" itemClassName="bg-white/10" labelClassName="bg-black/60 text-white"
        items={[
          { label: 'New post', icon: I('M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'), onClick: () => setLog('post') },
          { label: 'Upload file', icon: I('M12 16V4m0 0l-4 4m4-4l4 4M4 20h16'), onClick: () => setLog('upload') },
          { label: 'Invite', icon: I('M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'), onClick: () => setLog('invite') },
        ]} />
    </main>
  )
}
