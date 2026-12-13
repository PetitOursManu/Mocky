/**
 * The composer's option tile and row, LOOKED at with the button an option may
 * carry beside its switch ("Choisir" on Schémas, src/components/ComposerOptions.tsx).
 * Mounted alone in the two layouts the composer has — the first composer's
 * grid of tiles, two columns on a phone, and the project composer's rows — so
 * the button can be photographed and TAPPED at a phone's width:
 *
 *   node scripts/kit-lab/shoot.mjs --url "http://localhost:5173/scripts/kit-lab/options.html" \
 *     --out "$OUT" --w 360 --h 760 --settle 1500 --times 0
 *
 * Every press is counted in `window.__presses` ({ toggle, action }), so a
 * script can tell which of the two buttons a point of the tile belongs to.
 */
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../src/index.css'
import { OptionGroup, OptionTile, OptionToggle } from '../../src/components/ComposerOptions'

declare global {
  interface Window {
    __presses: { toggle: number; action: number }
  }
}
window.__presses = { toggle: 0, action: 0 }
const narrow = new URLSearchParams(location.search).get('w')

function Lab() {
  const [on, setOn] = useState(false)
  const [chosen, setChosen] = useState(false)
  const action = {
    label: chosen ? 'Changer' : 'Choisir',
    title: 'Choisir le dessin maintenant',
    onClick: () => {
      window.__presses.action++
      setChosen(true)
      setOn(true)
    },
  }
  const toggle = () => {
    window.__presses.toggle++
    setOn((v) => !v)
  }
  const hint = chosen ? 'Choisi : Schéma jouable' : 'Un schéma ou un dessin, que vous choisissez'
  return (
    <div className="min-h-screen bg-surface p-4 text-ink" style={narrow ? { width: Number(narrow) } : undefined}>
      <p className="kicker mb-2">Tuiles — premier composeur</p>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3" data-lab="tiles">
        <OptionTile icon="muse" label="Muse" hint="Inspiration, direction, visuels" on={false} onClick={() => {}} />
        <div data-lab="tile">
          <OptionTile icon="grid" label="Schémas" hint={hint} on={on} onClick={toggle} action={action} />
        </div>
        <OptionTile icon="grid" label="Schémas" hint="Toujours proposé pour ce type d’écran" on disabled onClick={() => {}} action={{ ...action, label: 'Choisir' }} />
        <OptionTile icon="cable" label="Parcours" hint="Formulaires, connexion, panier" on={false} onClick={() => {}} />
      </div>
      <p className="kicker mb-2 mt-6">Lignes — composeur du projet</p>
      <div className="max-w-sm" data-lab="rows">
        <OptionGroup label="Aides à la génération">
          <div data-lab="row">
            <OptionToggle icon="grid" label="Schémas" hint={hint} on={on} onClick={toggle} action={action} />
          </div>
          <OptionToggle icon="cable" label="Parcours" hint="Formulaires, connexion, panier" on={false} onClick={() => {}} />
        </OptionGroup>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Lab />)
