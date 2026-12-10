export default function Screen() {
  return (
    <main className="relative min-h-screen bg-white text-black">
      <p className="p-4 text-sm">A: fixed default · B: absolute default · C: static default · D: buttonClassName flex · E: Icon.Edit · F: radial default</p>
      <AnimatedFab id="A" className="fixed bottom-6 right-6" items={[{ label: 'a' }]} />
      <div className="absolute left-20 top-20"><AnimatedFab id="B" items={[{ label: 'a' }]} /></div>
      <div className="absolute left-60 top-20"><AnimatedFab id="C" className="" items={[{ label: 'a' }]} /></div>
      <div className="absolute left-96 top-20"><AnimatedFab id="D" buttonClassName="relative" items={[{ label: 'a' }]} /></div>
      <div className="absolute left-[30rem] top-20"><AnimatedFab id="E" icon={<Icon.Edit />} items={[{ label: 'a' }]} /></div>
      <div className="absolute left-[40rem] top-20"><AnimatedRadialMenu id="F" items={[{ label: 'a' }]} /></div>
      <div className="absolute left-[50rem] top-20"><AnimatedRadialMenu id="G" className="fixed" items={[{ label: 'a' }]} /></div>
    </main>
  )
}
