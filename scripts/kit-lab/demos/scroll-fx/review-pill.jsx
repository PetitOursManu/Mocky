export default function Screen() {
  return (
    <div className="min-h-[300vh] bg-stone-100 text-stone-900 font-sans">
      <AnimatedHeader position="fixed" style={{ top: 16 }} className="top-4 inset-x-0 mx-auto max-w-3xl rounded-full bg-white/80 shadow-lg px-6 py-3 flex justify-between">
        <span className="font-bold">Pill</span><a href="#">Contact</a>
      </AnimatedHeader>
      <section className="pt-40 px-12"><h1 className="text-7xl font-bold">Floating pill nav.</h1></section>
    </div>
  )
}
