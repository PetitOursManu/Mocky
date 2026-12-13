// A pop-up card as a model writes one: a bakery street in four layers, opened by a click.
// Closed it is one flat picture; open, the sky stands at the back, then the houses, the shop, the street's furniture.

function Sky() {
  return (
    <svg viewBox="0 0 800 300" preserveAspectRatio="none" className="w-full h-full">
      <rect width="800" height="300" fill="#cfe3ea" />
      <circle cx="640" cy="80" r="46" fill="#f6d58a" />
      <circle cx="640" cy="80" r="64" fill="#f6d58a" opacity="0.35" />
      <path d="M0 210 Q90 150 190 190 T380 170 T570 195 T800 160 V300 H0Z" fill="#a9c7c2" />
      <path d="M0 240 Q140 200 260 232 T520 220 T800 236 V300 H0Z" fill="#8fb4ac" />
      <g fill="#ffffff" opacity="0.9">
        <ellipse cx="150" cy="70" rx="54" ry="16" /><ellipse cx="190" cy="58" rx="36" ry="14" />
        <ellipse cx="420" cy="104" rx="46" ry="13" /><ellipse cx="452" cy="94" rx="28" ry="11" />
      </g>
    </svg>
  )
}

function Houses() {
  const win = (x, y, c) => <g key={x + '-' + y}><rect x={x} y={y} width="34" height="46" rx="3" fill={c} /><path d={`M${x + 17} ${y}v46M${x} ${y + 23}h34`} stroke="#f6efe2" strokeWidth="3" /></g>
  return (
    <svg viewBox="0 0 800 360" preserveAspectRatio="xMidYMax meet" className="w-full h-full">
      <g>
        <path d="M20 360V150l90-70 90 70v210Z" fill="#d98f6b" />
        <path d="M6 156l104-82 104 82-14 12-90-70-90 70Z" fill="#8a4a3a" />
        {[[46, 180], [140, 180], [46, 262], [140, 262]].map(([x, y]) => win(x, y, '#5b7c8c'))}
        <rect x="150" y="60" width="22" height="46" fill="#8a4a3a" />
      </g>
      <g>
        <path d="M590 360V120h190v240Z" fill="#e9c46a" />
        <path d="M578 122h214l-18-34H596Z" fill="#7b5b2e" />
        {[[612, 150], [676, 150], [740, 150], [612, 226], [676, 226], [740, 226]].map(([x, y]) => win(x - 8, y, '#6a8f86'))}
        <rect x="662" y="296" width="46" height="64" rx="4" fill="#7b5b2e" />
      </g>
    </svg>
  )
}

function Shop() {
  const stripes = Array.from({ length: 9 }, (_, i) => i)
  return (
    <svg viewBox="0 0 460 400" preserveAspectRatio="xMidYMax meet" className="w-full h-full">
      <path d="M30 400V96h400v304Z" fill="#f3e3c8" />
      <path d="M30 96h400V60H30Z" fill="#2f5d62" />
      <text x="230" y="87" textAnchor="middle" fontFamily="Georgia, serif" fontSize="25" fontWeight="700" fill="#f6efe2" letterSpacing="3">BOULANGERIE</text>
      <g>
        {stripes.map((i) => <path key={i} d={`M${14 + i * 48} 116h48l-6 54h-48Z`} fill={i % 2 ? '#f6efe2' : '#c8553d'} />)}
        <path d="M8 170h438v10a12 12 0 0 1-12 12H20a12 12 0 0 1-12-12Z" fill="#a8432f" opacity="0.9" />
      </g>
      <rect x="58" y="214" width="190" height="130" rx="6" fill="#bcd6dc" stroke="#2f5d62" strokeWidth="6" />
      <g>
        <ellipse cx="104" cy="318" rx="30" ry="14" fill="#c98b4b" /><path d="M84 314q20-14 40 0" stroke="#8a5a2b" strokeWidth="3" fill="none" />
        <ellipse cx="170" cy="320" rx="26" ry="12" fill="#d9a05b" />
        <rect x="196" y="262" width="14" height="72" rx="7" fill="#c98b4b" transform="rotate(18 203 298)" />
        <rect x="214" y="258" width="14" height="76" rx="7" fill="#b9793a" transform="rotate(10 221 296)" />
        <path d="M70 344h166" stroke="#2f5d62" strokeWidth="6" />
      </g>
      <rect x="286" y="214" width="104" height="186" rx="6" fill="#2f5d62" />
      <rect x="300" y="230" width="76" height="92" rx="4" fill="#bcd6dc" />
      <circle cx="372" cy="318" r="6" fill="#f6d58a" />
      <rect x="30" y="384" width="400" height="16" fill="#cdb893" />
    </svg>
  )
}

function Tree() {
  return (
    <svg viewBox="0 0 160 330" preserveAspectRatio="xMidYMax meet" className="w-full h-full">
      <rect x="70" y="190" width="20" height="140" rx="6" fill="#7a5230" />
      <circle cx="80" cy="120" r="74" fill="#5f8f5b" /><circle cx="46" cy="150" r="46" fill="#4f7d4f" /><circle cx="118" cy="146" r="50" fill="#6fa068" />
      <circle cx="96" cy="88" r="30" fill="#84b47c" opacity="0.8" />
    </svg>
  )
}

function Bike() {
  return (
    <svg viewBox="0 0 220 330" preserveAspectRatio="xMidYMax meet" className="w-full h-full">
      <rect x="150" y="40" width="10" height="290" fill="#2f3b42" /><path d="M128 40h54l-8-26h-38Z" fill="#2f3b42" /><circle cx="155" cy="34" r="12" fill="#f6d58a" />
      <g fill="none" stroke="#c8553d" strokeWidth="6" strokeLinecap="round">
        <circle cx="42" cy="288" r="36" /><circle cx="120" cy="288" r="36" />
        <path d="M42 288l30-58h44l4 58M72 230l-10-22h-16M116 230l-6-26h18" />
      </g>
      <rect x="20" y="238" width="44" height="26" rx="4" fill="#c98b4b" />
    </svg>
  )
}

export default function Screen() {
  return (
    <main className="min-h-screen bg-[#e9dfcf] flex flex-col items-center justify-center gap-6 p-10">
      <p className="text-sm tracking-[0.2em] uppercase text-[#5b4a3a]">Cliquez la carte</p>
      <PopUp3D
        id="card"
        open="click"
        aria-label="La boulangerie du coin, en relief"
        className="w-[760px] h-[520px]"
        cardClassName="rounded-[22px] shadow-[0_30px_60px_-20px_rgba(60,40,20,0.45)]"
        base={
          <div className="w-full h-full bg-[#f6efe2] flex flex-col justify-end">
            <div className="h-[44%] bg-[repeating-linear-gradient(90deg,#d9c7a6_0_2px,transparent_2px_64px),repeating-linear-gradient(0deg,#d9c7a6_0_2px,transparent_2px_40px)] bg-[#e6d6b8]" />
            <div className="px-8 py-4 bg-[#2f5d62] text-[#f6efe2] flex items-baseline justify-between">
              <span className="font-serif text-2xl">Boulangerie Martin</span>
              <span className="text-sm opacity-80">Pain au levain, dès 6 h</span>
            </div>
          </div>
        }
      >
        <PopLayer at={0.5} shadow={0}><Sky /></PopLayer>
        <PopLayer at={0.38} h={0.5} shadow={0.22}><Houses /></PopLayer>
        <PopLayer at={0.24} h={0.6} x={22} w={56}><Shop /></PopLayer>
        <PopLayer at={0.15} h={0.46} x={3} w={20}><Tree /></PopLayer>
        <PopLayer at={0.15} h={0.44} x={76} w={22}><Bike /></PopLayer>
      </PopUp3D>
    </main>
  )
}
