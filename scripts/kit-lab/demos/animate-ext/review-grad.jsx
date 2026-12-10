export default function Screen() {
  const g = 'text-7xl font-extrabold bg-gradient-to-r from-fuchsia-600 to-orange-500 bg-clip-text text-transparent'
  const [n, setN] = React.useState(0)
  const words = ['Gradient boom', 'Second line', 'Third one']
  return (
    <main className="min-h-screen bg-white p-10 font-sans">
      <button id="next" onClick={() => setN(n + 1)} className="rounded bg-slate-900 px-3 py-1 text-white">next</button>
      <AnimatedText as="h1" preset="explode" trigger="load" className={g}>{words[n % 3]}</AnimatedText>
      <AnimatedText as="h1" preset="type" trigger="load" className={g + ' mt-4'}>{n % 2 ? 'Gradient retyped' : 'Gradient typed'}</AnimatedText>
      <AnimatedText as="h1" preset="up" trigger="load" className={g + ' mt-4'}>Gradient words rise</AnimatedText>
      <AnimatedText as="h1" preset="blur" by="letter" trigger="load" className={g + ' mt-4'}>Letters focus</AnimatedText>
      <p className={g + ' mt-4'}><AnimatedOdometer value={n % 2 ? 199 : 19} prefix="$" suffix={n % 2 ? '/yr' : '/mo'} locale="en-US" /></p>
    </main>
  )
}
