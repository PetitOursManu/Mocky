export default function Screen() {
  const [ev, setEv] = useState(0);
  return (
    <main className="min-h-screen bg-black text-white font-sans flex flex-col items-center justify-center gap-10">
      <img src="https://picsum.photos/id/1067/900/600" alt="City at night" className="w-[560px] rounded-xl" style={{ filter: `brightness(${1 + ev / 100})` }} />
      <div className="w-[420px]">
        <AnimatedRuler min={-100} max={100} defaultValue={0} accent="#facc15" label="Exposure" onChange={setEv} />
      </div>
      <p id="ev" className="text-sm text-white/50">EV {ev}</p>
    </main>
  );
}
