import { isOfferedFamily, type VisualFamily } from '../lib/visuals/families'
import type { DrawingKind } from '../lib/visuals/drawings'

/**
 * What the picker DRAWS for a worked drawing: a small screen of each, written
 * as a model would write it, rendered in the real preview document like the
 * catalogue's families are. The request's own content does not exist yet, so
 * these are examples — an order that is paid and shipped, a push button, a
 * shop front — in the window's two colours.
 *
 * A neighbourhood plan has none: it is drawn from a map the server has read,
 * and no map has been read when the window opens. It is shown by its sign.
 */

const INK = '#141416'
const GROUND = '#ffffff'

/** The families a frame can travel along, best first: the playable sample takes the first one still offered. */
const PATHS: readonly string[] = ['winding-road', 'bus-line', 'conveyor', 'train', 'switchback', 'pipeline']

const WORDS = {
  fr: {
    order: 'La vie d’une commande',
    states: ['Reçue', 'Payée', 'Expédiée', 'Livrée'],
    events: ['Payer', 'Expédier', 'Livrer'],
    hint: 'Appuyez sur Payer.',
    refuse: 'Pas encore.',
    figure: 'Bouton-poussoir',
    shop: 'La boutique',
  },
  en: {
    order: 'The life of an order',
    states: ['Received', 'Paid', 'Shipped', 'Delivered'],
    events: ['Pay', 'Ship', 'Deliver'],
    hint: 'Press Pay.',
    refuse: 'Not yet.',
    figure: 'Push button',
    shop: 'The shop',
  },
} as const

const page = (inner: string) => `export default function App() {
  return (
    <div className="w-screen h-screen bg-white p-5 flex">
      ${inner}
    </div>
  )
}`

/** The capability each sample needs, and its screen. Null for a drawing that has no sample. */
export function drawingSample(kind: DrawingKind, lang: 'fr' | 'en', colors: readonly string[]): { code: string; caps: string[] } | null {
  const w = WORDS[lang]
  if (kind === 'play') {
    const family = (PATHS.find(isOfferedFamily) ?? 'winding-road') as VisualFamily
    const doc = {
      title: w.order,
      items: w.states.map((label) => ({ label })),
      play: {
        start: 0,
        hint: w.hint,
        events: w.events.map((label, i) => ({ label, moves: [{ from: i, to: i + 1 }], refuse: w.refuse })),
      },
    }
    return {
      caps: ['visuals'],
      code: page(`<Visual family="${family}" doc={${JSON.stringify(doc)}} colors={${JSON.stringify(colors)}} ink="${INK}" ground="${GROUND}" iconStyle="duotone" className="w-full h-full" />`),
    }
  }
  if (kind === 'figure') {
    const solids = [
      { k: 'box', at: [0, 0, 0], size: [14, 9, 1], tone: 'dark', details: [{ face: 'top', kind: 'screws', rect: [0.06, 0.08, 0.94, 0.92] }] },
      { k: 'box', at: [2, 2, 1], size: [10, 5, 2.5], details: [{ face: 'right', kind: 'slot' }, { face: 'left', kind: 'grille', n: 3, rect: [0.1, 0.25, 0.45, 0.75] }] },
      { k: 'cyl', at: [7, 4.5, 3.5], r: 1.7, h: 0.6, tone: 'light' },
      { k: 'cyl', at: [7, 4.5, 4.1], r: 1.3, h: 1.4, tone: 'accent' },
      { k: 'cyl', at: [3, 1, 1], r: 0.5, h: 2, tone: 'light' },
      { k: 'cyl', at: [11, 1, 1], r: 0.5, h: 2, tone: 'light' },
      { k: 'rod', from: [3, 1, 3], via: [[1, -2, 2]], to: [-2, -3, 1], w: 0.3 },
      { k: 'rod', from: [11, 1, 3], via: [[13, -2, 2]], to: [16, -3, 1], w: 0.3 },
    ]
    return {
      caps: ['figure'],
      code: page(`<IsoFigure fig="1" title="${w.figure}" ground="${GROUND}" ink="${INK}" accent="${colors[1] ?? colors[0]}" solids={${JSON.stringify(solids)}} className="w-full h-full" />`),
    }
  }
  if (kind === 'popup') {
    const [a, b, c] = [colors[0], colors[1] ?? colors[0], colors[2] ?? colors[0]]
    return {
      caps: ['interact'],
      code: page(`<PopUp3D open={true} sway={0} tilt={56} aria-label="${w.shop}" className="w-full h-full" cardClassName="rounded-xl shadow-xl" base={<div className="w-full h-full bg-[#f3ede2]" />}>
        <PopLayer at={0.55} shadow={0}><svg viewBox="0 0 400 200" preserveAspectRatio="none" className="w-full h-full"><rect width="400" height="200" fill="#d9e7ee" /><circle cx="320" cy="60" r="28" fill="${c}" opacity="0.7" /></svg></PopLayer>
        <PopLayer at={0.32} x={6} w={88}><svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMax meet" className="w-full h-full"><path d="M20 220V90l70-50 70 50v130Z" fill="${a}" opacity="0.55" /><path d="M200 220V60h160v160Z" fill="${a}" opacity="0.8" /></svg></PopLayer>
        <PopLayer at={0.1} x={24} w={52}><svg viewBox="0 0 200 180" preserveAspectRatio="xMidYMax meet" className="w-full h-full"><rect x="20" y="50" width="160" height="130" rx="6" fill="#ffffff" stroke="${INK}" strokeWidth="3" /><path d="M10 50h180l-16-34H26Z" fill="${b}" /><rect x="84" y="110" width="34" height="70" fill="${INK}" /></svg></PopLayer>
      </PopUp3D>`),
    }
  }
  return null
}
