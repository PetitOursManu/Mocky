import type { Capability } from '../types'
import { CurtainsSource, CURTAINS_EXPORTS, CURTAINS_COMPONENTS } from '../snippets/Curtains'

/**
 * View transitions as curtains — see snippets/Curtains.ts. No `requires`: the
 * curtain is drawn with the Web Animations API, so it needs no Motion and
 * behaves the same in the capture shell, which never loads Motion.
 *
 * The triggers are PHRASES. "curtain", "doors", "blinds", "shutter" and "iris"
 * alone are a curtain maker, a joinery, a window-blind shop, a photographer and
 * a florist; "transition" alone is already the animation pack's, and in half the
 * briefs that say it nothing changes view. "Fondu enchaîné" and "dissolve
 * transition" are NOT here: they mean a cross-fade between two pictures, which
 * is a slideshow's, and this pack's "fade" goes THROUGH a flat colour — read as a
 * cue, they would load this card on a carousel brief and invite a curtain there.
 */
export const pack: Capability = {
  id: 'curtains',
  kind: 'snippet-pack',
  triggers: {
    keywords: [
      'curtain transition', 'curtains transition', 'transition curtain', 'page curtain', 'rideau de transition', 'transition en rideau', 'transition rideau',
      'page transition', 'transition de page', 'transition entre les pages', 'transitions entre les pages', 'transition between pages', 'transitions between pages',
      'view transition', 'screen transition', "transition d'écran", "transition d'ecran", 'transition entre les écrans', 'transition between screens',
      'tab transition', 'transition entre les onglets', 'transition between tabs', 'step transition', 'transition entre les étapes', 'transition entre les etapes',
      'page wipe', 'screen wipe', 'wipe transition', 'transition en balayage', 'iris transition', 'iris wipe', 'transition en iris', 'ouverture en iris',
      'blinds transition', 'transition en volets', 'shutter transition', 'door transition', 'doors transition', 'transition en portes',
      'pixel transition', 'pixel dissolve', 'transition en pixels',
    ],
    intents: [],
  },
  snippets: [{ source: CurtainsSource, exports: [...CURTAINS_EXPORTS] }],
  components: CURTAINS_COMPONENTS,
}
