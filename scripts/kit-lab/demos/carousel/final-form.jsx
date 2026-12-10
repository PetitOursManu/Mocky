export default function Screen() {
  const [i, setI] = useState(0);
  const steps = ['Nom', 'Email', 'Ville'];
  return (
    <main className="min-h-screen bg-slate-950 text-white p-8 font-sans">
      <p id="out">step {i}</p>
      <AnimatedCarousel id="f" index={i} onChange={setI} label="Inscription" loop>
        {steps.map((s, k) => (
          <div key={s} className="h-full rounded-xl bg-slate-800 p-6">
            <label className="block text-sm">{s}<input id={'in' + k} className="mt-2 w-full rounded bg-slate-700 px-3 py-2" /></label>
            <button id={'next' + k} className="mt-4 rounded bg-white text-black px-4 py-2" onClick={() => setI((k + 1) % 3)}>Suivant</button>
          </div>
        ))}
      </AnimatedCarousel>
    </main>
  );
}
