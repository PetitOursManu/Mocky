export default function Screen() {
  return (
    <main className="bg-white text-black p-6 font-sans">
      <p id="a" className="text-8xl font-bold">890 <AnimatedOdometer value={890} /></p>
      <p id="b" className="text-8xl font-bold font-serif">890 <AnimatedOdometer value={890} /></p>
      <p id="c" className="text-8xl font-bold leading-tight">890 <AnimatedOdometer value={890} /></p>
      <p id="d" className="text-8xl font-bold leading-[0.85]">890 <AnimatedOdometer value={890} /></p>
    </main>
  )
}
