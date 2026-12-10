/**
 * The REAL demo player (components/DemoPlayer.tsx) around three prototype
 * screens whose links name curtains — the one place `<FlowLink transition>`
 * can be seen, since a single preview has no holder to play it.
 *
 * http://localhost:5173/scripts/kit-lab/demos/curtains/demo-player.html[?framed=0]
 * Shoot it with `shoot.mjs --url … --steps '[{"click":"#buy","frame":"iframe"}]'`.
 */
import '../../../../src/index.css'
import { createRoot } from 'react-dom/client'
import DemoPlayer from '../../../../src/components/DemoPlayer'
import { normalizeScreen } from '../../../../src/lib/project'

const HOME = `export default function Home() {
  return (
    <main className="min-h-screen bg-rose-50 px-10 py-12 font-sans text-rose-950">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-rose-500">Bloom & Co.</p>
      <h1 className="mt-4 text-5xl font-bold tracking-tight">Peonies, this morning.</h1>
      <p className="mt-4 max-w-md text-lg opacity-80">Cut at six, on your table by ten, anywhere in Lyon.</p>
      <FlowLink id="buy" to="checkout" transition="iris-click" className="mt-10 inline-block rounded-full bg-rose-600 px-8 py-4 font-semibold text-white">Order the bouquet</FlowLink>
    </main>
  )
}`

const CHECKOUT = `export default function Checkout() {
  return (
    <main className="min-h-screen bg-zinc-950 px-10 py-12 font-sans text-zinc-50">
      <FlowLink id="home" to="home" className="text-sm text-zinc-400">Back to the shop</FlowLink>
      <h1 className="mt-6 text-5xl font-bold tracking-tight">Checkout</h1>
      <div className="mt-8 max-w-md space-y-3">
        <div className="rounded-xl bg-zinc-900 p-4">Peonies, large · 48 €</div>
        <div className="rounded-xl bg-zinc-900 p-4">Delivery · 6 €</div>
      </div>
      <button id="pay" onClick={() => MockyFlow.go('confirmation', { transition: 'stagger-wipe' })} className="mt-10 rounded-xl bg-lime-300 px-8 py-4 font-semibold text-zinc-950">Pay 54 €</button>
    </main>
  )
}`

const CONFIRMATION = `export default function Confirmation() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-lime-300 px-10 font-sans text-zinc-950">
      <h1 className="text-6xl font-bold tracking-tight">Thank you.</h1>
      <p className="mt-4 text-xl">Your peonies leave the shop at nine.</p>
      <FlowLink id="again" to="home" transition="pixels" className="mt-10 rounded-full bg-zinc-950 px-8 py-4 font-semibold text-lime-300">Back to the shop</FlowLink>
    </main>
  )
}`

// ?device=iphone: every screen a phone in its chrome (the curtain's rounded
// corners). ?mixed=1: the checkout alone a phone, so home → checkout changes
// where the curtain is drawn and must fall back to the plain slide.
const params = new URLSearchParams(location.search)
const phone = (id: string) => params.get('device') === 'iphone' || (params.get('mixed') === '1' && id === 'checkout')
const sized = (s: { id: string; w: number; h: number }) => (phone(s.id) ? { ...s, device: 'iphone', w: 390, h: 844 } : s)
const screens = [
  normalizeScreen(sized({ id: 'home', name: 'Home', route: 'home', code: HOME, componentName: 'Home', caps: ['flow'], w: 1280, h: 800 }), 0),
  normalizeScreen(sized({ id: 'checkout', name: 'Checkout', route: 'checkout', code: CHECKOUT, componentName: 'Checkout', caps: ['flow'], w: 1280, h: 800 }), 1),
  normalizeScreen(sized({ id: 'confirmation', name: 'Confirmation', route: 'confirmation', code: CONFIRMATION, componentName: 'Confirmation', caps: ['flow'], w: 1280, h: 800 }), 2),
]

if (new URLSearchParams(location.search).get('framed') === '0') localStorage.setItem('mocky.demo.deviceFrame', '0')
createRoot(document.getElementById('root')!).render(<DemoPlayer screens={screens} startId="home" onExit={() => {}} />)
