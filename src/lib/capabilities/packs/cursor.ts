import type { Capability } from '../types'
import { CursorSource, CURSOR_EXPORTS, CURSOR_COMPONENTS } from '../snippets/Cursor'

/**
 * Offered on the words of a page whose POINTER is part of the design — never on
 * "hover" or "cursor" alone, which sit in half the briefs (a pointer cursor on a
 * button, a hover state). Phrases, in both languages, and the page that already
 * names one of the components loads the pack by `capabilitiesUsedBy` anyway.
 *
 * "custom cursor" is also an `interact` trigger on purpose: that pack's
 * PointerRing and this pack's Snap/Label are the two answers to it, and the
 * cards say which to choose.
 */
export const pack: Capability = {
  id: 'cursor',
  kind: 'snippet-pack',
  triggers: {
    keywords: [
      'cursor trail', 'mouse trail', 'pointer trail', 'trail of images', 'trailing cursor', 'traînée de souris', 'traînée du curseur', 'trainee de souris', 'trainée du curseur',
      'follows the cursor', 'follow the cursor', 'follows the mouse', 'follow the mouse', 'follows the pointer', 'follow the pointer', 'cursor follow', 'cursor-following',
      'suit le curseur', 'suit la souris', 'suivre le curseur', 'suivre la souris', 'suit le pointeur',
      'custom cursor', 'curseur personnalisé', 'curseur personnalise', 'curseur sur mesure', 'magnetic cursor', 'curseur magnétique', 'curseur magnetique',
      'ipad cursor', 'ipad pointer', 'ios pointer', 'ios cursor', 'pointeur ipad', 'cursor label', 'cursor that says', 'cursor pill', 'étiquette au curseur',
      'magnetic filings', 'iron filings', 'limaille', 'hover grid', 'grid that reacts to the cursor', 'grid that reacts to the mouse', 'grille qui réagit au curseur', 'grille qui réagit à la souris', 'bobble hover',
      'attracted to the cursor', 'attracted to the mouse', 'attiré par le curseur', 'attirés par la souris', 'bouton flottant magnétique',
    ],
    intents: [],
  },
  snippets: [{ source: CursorSource, exports: [...CURSOR_EXPORTS] }],
  components: CURSOR_COMPONENTS,
}
