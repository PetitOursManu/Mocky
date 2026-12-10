import type { Capability } from '../types'
import { UiGesturesSource, UI_GESTURES_EXPORTS, UI_GESTURES_COMPONENTS } from '../snippets/UiGestures'

/**
 * Gestures and panels — see snippets/UiGestures.ts. No `requires`: nothing in
 * it reads `window.Motion`, so the pack works in the capture shell, which
 * never loads it.
 *
 * Triggers are PHRASES: "zoom", "swipe", "menu" or "drawer" alone sit in half
 * of all briefs (a zoom on a product, a recipe's pinch of salt, any nav menu),
 * and each fired word prints this whole card into the prompt. "double-tap"
 * alone is Instagram's like: only "double tap to zoom" is ours. And matching
 * is by substring: "ctrl k" fired on "ctrl key", "swipe right" on every
 * carousel ("swipe right to see the next photo"), so neither is here — nor
 * "balayer pour" ("balayer pour voir les photos suivantes"). "long press" and
 * "appui long" alone are ui-feedback's hold-to-confirm button: a brief like
 * "appui long pour supprimer" printed both cards; only a long press that opens
 * a MENU is ours.
 */
export const pack: Capability = {
  id: 'ui-gestures',
  kind: 'snippet-pack',
  triggers: {
    keywords: [
      'bottom sheet', 'bottom-sheet', 'bottom drawer', 'share sheet', 'action sheet', 'feuille modale', 'feuille du bas', 'feuille de partage', "feuille d'actions",'panneau du bas', 'panneau coulissant', 'tiroir du bas', 'sheet modal',
      'swipe to delete', 'swipe to archive', 'swipe actions', 'swipe action', 'glisser pour supprimer', 'glisser pour archiver', 'balayer pour supprimer', 'balayer pour archiver', 'balayer pour effacer',
      'tinder', 'swipe cards', 'swipe deck', 'card swipe', 'cartes à swiper', 'cartes à glisser', 'pile de cartes', 'card stack',
      'pinch to zoom', 'pinch-to-zoom', 'pinch zoom', 'pinch and zoom', 'pincer pour zoomer', 'zoom à deux doigts', 'zoomer à deux doigts', 'double tap to zoom', 'double-tap to zoom',
      'command palette', 'palette de commandes', 'palette de commande', 'cmdk', '⌘k', '⌘ k', '⌘+k', 'cmd+k', 'cmd + k', 'ctrl+k', 'ctrl + k',
      'context menu', 'menu contextuel', 'clic droit', 'right-click', 'right click', 'long-press menu', 'long press menu', 'long press opens', 'menu en appui long', "menu à l'appui long", 'appui long ouvre', 'appui prolongé ouvre',
      'mega menu', 'mega-menu', 'megamenu', 'méga-menu', 'méga menu', 'mégamenu',
    ],
    intents: [],
  },
  snippets: [{ source: UiGesturesSource, exports: [...UI_GESTURES_EXPORTS] }],
  components: UI_GESTURES_COMPONENTS,
}
