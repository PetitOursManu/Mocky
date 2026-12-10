// r3: the same plan on a page that scrolls: one finger on the plan at rest must still scroll the page.
export default function Screen() {
  const [z, setZ] = useState(1)
  return (
    <main className="min-h-screen bg-neutral-900 p-8 font-sans text-neutral-100">
      <h1 className="mb-1 text-2xl font-semibold">Appartement — 3e étage</h1>
      <p id="z" className="mb-4 text-sm text-neutral-400">Zoom ×{z}</p>
      <AnimatedPinch id="plan" rotate controls onZoomChange={setZ} label="Plan de l’appartement" className="h-[440px] w-[640px] rounded-2xl bg-neutral-100">
        <svg viewBox="0 0 640 440" className="h-full w-full" role="img" aria-label="Plan">
          <defs><pattern id="g" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#ddd" /></pattern></defs>
          <rect width="640" height="440" fill="url(#g)" />
          <g fill="none" stroke="#222" strokeWidth="6">
            <rect x="60" y="50" width="520" height="340" />
            <path d="M300 50V230M60 230H220M380 230H580M440 230V390" />
          </g>
          <g fontFamily="sans-serif" fontSize="16" fill="#333">
            <text x="120" y="140">Séjour 28 m²</text><text x="390" y="140">Cuisine 12 m²</text>
            <text x="110" y="320">Chambre 14 m²</text><text x="470" y="320">Bain</text>
          </g>
        </svg>
      </AnimatedPinch>
      <div className="h-[1400px]" />
    </main>
  )
}
