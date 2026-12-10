export default function Screen() {
  return (
    <div className="bg-black text-white font-sans">
      <section className="h-screen flex items-center px-12"><h1 className="text-7xl font-bold">Short panels.</h1></section>
      <AnimatedHorizontal>
        <div className="w-[45vw] h-screen shrink-0 bg-red-700 p-8">A</div>
        <div className="w-[45vw] h-screen shrink-0 bg-green-700 p-8">B</div>
        <div className="w-[45vw] h-screen shrink-0 bg-blue-700 p-8">C</div>
        <div className="w-[45vw] h-screen shrink-0 bg-yellow-700 p-8">D</div>
      </AnimatedHorizontal>
      <section className="h-screen flex items-center px-12 text-4xl">After.</section>
    </div>
  )
}
