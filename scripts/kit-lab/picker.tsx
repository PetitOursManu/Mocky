/**
 * The diagram picker, LOOKED at — the window a person chooses a drawing in
 * (src/components/DiagramPicker.tsx), mounted alone with a ranking written
 * here, so its three states can be photographed without an account, a model
 * or a composer:
 *
 *   picker.html?support=print|web|ask [&places=1] [&ranked=play,figure] [&text=…] [&empty=1]
 *
 *   node scripts/kit-lab/shoot.mjs --url "http://localhost:5173/scripts/kit-lab/picker.html?support=web&places=1" \
 *     --out "$OUT" --w 1280 --h 1100 --settle 4000 --times 0
 *
 * `support=ask` is the case where nothing says where the screen goes: the
 * window asks, and a `--steps` click on "Papier" or "Web" shows the rest.
 * Its thumbnails are real previews, so the page needs the dev server's
 * /vendor files like every demo here.
 */
import { createRoot } from 'react-dom/client'
import '../../src/index.css'
import DiagramPicker from '../../src/components/DiagramPicker'
import { VISUAL_OFFERED } from '../../src/lib/visuals/families'
import { isDrawingKind, type Support } from '../../src/lib/visuals/drawings'
import type { DiagramRanking } from '../../src/lib/visuals/choose'

const q = new URLSearchParams(location.search)
const support = q.get('support')
const wanted = ['winding-road', 'conveyor', 'bus-line', 'mountain', 'iceberg', 'gears']
const families = wanted.filter((id) => (VISUAL_OFFERED as readonly string[]).includes(id)).concat(VISUAL_OFFERED.filter((id) => !wanted.includes(id))).slice(0, 6)
const ranking: DiagramRanking | null = q.get('ranking') === 'pending'
  ? null
  : {
      families: q.get('empty') ? [] : families.map((id, i) => ({ id: id as DiagramRanking['families'][number]['id'], p: 0.5 / (i + 1) })),
      drawings: (q.get('ranked') ?? '').split(',').filter(isDrawingKind).map((id, i) => ({ id, p: 0.7 / (i + 1) })),
    }

createRoot(document.getElementById('root')!).render(
  <DiagramPicker
    ranking={ranking}
    support={support === 'print' || support === 'web' ? (support as Support) : null}
    text={q.get('text') ?? 'Le programme du festival'}
    places={q.get('places') === '1'}
    onPick={(pick) => {
      document.title = `picked ${JSON.stringify(pick)}`
      const out = document.createElement('pre')
      out.id = 'picked'
      out.textContent = JSON.stringify(pick)
      document.body.appendChild(out)
    }}
    onCancel={() => {
      document.title = 'cancelled'
    }}
  />,
)
