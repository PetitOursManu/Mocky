const AnimatedNumber = ({ end }) => {
  const [n, setN] = React.useState(0)
  React.useEffect(() => { let i = 0; const id = setInterval(() => { i += Math.ceil(end / 30); setN(Math.min(end, i)); if (i >= end) clearInterval(id) }, 30); return () => clearInterval(id) }, [end])
  return <span>{n.toLocaleString()}</span>
}
export default function Screen() {
  return <main className="p-10 text-4xl">Users: <AnimatedNumber end={12000} /></main>
}
