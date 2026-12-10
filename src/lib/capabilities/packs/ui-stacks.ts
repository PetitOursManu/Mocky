import type { Capability } from '../types'
import { UiStacksSource, UI_STACKS_EXPORTS, UI_STACKS_COMPONENTS } from '../snippets/UiStacks'

/**
 * Lists and piles whose items arrive and leave — snippets/UiStacks.ts.
 *
 * The triggers are PHRASES. "toast" alone is on every brunch menu ("avocado
 * toast"), "notification" on every dashboard that draws a bell, "panier" on
 * every shop: each would print a five-thousand-character card into a prompt
 * that only wanted a header icon. A page that asks for the behaviour says so
 * in more than one word, and a page whose code names a component loads the
 * pack anyway (`capabilitiesUsedBy`).
 */
export const pack: Capability = {
  id: 'ui-stacks',
  kind: 'snippet-pack',
  triggers: {
    keywords: [
      // toasts. No bare "toasts", "toaster", "snackbar" or "sonner": select() matches
      // substrings, and those are "Toasts à l'avocat" on a menu, a toaster
      // oven, a Dutch snack bar and the French verb "to ring".
      // Nor "toast stack" (a French toast stack is brunch) or "toast message"
      // (a wedding site's toasts).
      'toast notification', 'notification toast', 'notifications toast', 'toast de confirmation', 'stacked toasts',
      'toaster component', 'sonner toast', 'toast sonner', 'snackbar notification', 'snackbar message', 'show a toast', 'afficher un toast',
      // the pile
      'notification stack', 'notifications stack', 'stacked notifications', 'notification center', 'notification centre',
      'centre de notifications', 'pile de notifications', 'notifications empilées', 'notifications empilees', 'lock screen', 'écran de verrouillage',
      // lists that change
      'todo list', 'to-do list', 'todo app', 'liste de tâches', 'liste de taches', 'interactive checklist', 'checklist app', 'checklist interactive',
      'animated list', 'liste animée', 'liste animee', 'add and remove', 'ajouter et supprimer', 'remove from cart', 'retirer du panier',
      // No "live feed" either: a camera dashboard says it, and a feed that
      // never changes is a plain map.
      'exit animation', 'animation de sortie', 'animatepresence', 'animate presence', 'animated feed', 'fil animé', 'fil anime',
    ],
    intents: [],
  },
  snippets: [{ source: UiStacksSource, exports: [...UI_STACKS_EXPORTS] }],
  components: UI_STACKS_COMPONENTS,
}
