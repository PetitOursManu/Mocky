import type { Capability } from '../types'
import { UiFeedbackSource, UI_FEEDBACK_EXPORTS, UI_FEEDBACK_COMPONENTS } from '../snippets/UiFeedback'

/**
 * Selected on phrases, not words ("success state" and "button states" were here once and loaded the card for every design-system brief and every form with error and success states): "loading" is in half the briefs (a skeleton, a
 * "loading state" in a table), "copy" in every landing page's copywriting, "add
 * to cart" in every shop. The words below name the interaction itself — a
 * spinner, a hold-to-confirm, a button that turns into a check — and a brief
 * that only mentions the page around it keeps its prompt without this card.
 *
 * "menu flottant" and "floating menu" alone were keywords too, and they are how a
 * brief names a sticky navigation bar: they are only taken followed by what makes
 * them a menu of actions.
 *
 * Needs no motion library: the pack is CSS, a rAF loop and a canvas (see the
 * header of snippets/UiFeedback.ts), so there is no `requires`.
 */
export const pack: Capability = {
  id: 'ui-feedback',
  kind: 'snippet-pack',
  triggers: {
    keywords: [
      // buttons that report a state
      'multi-state button', 'multistate button', 'multi-state badge', 'bouton multi-états', 'bouton multi-etats', 'loading button', 'bouton de chargement',
      'button morphs', 'morphing button', 'bouton qui se transforme',
      // a button that shows a spinner and then a tick: the interaction, named in the words a brief uses
      'shows a spinner', 'spinner then a check', 'spinner then a tick', 'spinner, then a check', 'button with a spinner', 'spinner inside the button',
      'affiche un spinner', 'spinner puis une coche', 'spinner puis un check', 'bouton avec un spinner', 'bouton avec spinner', 'spinner pendant l\'envoi', 'coche animée', 'checkmark animation', 'animated checkmark',
      'copy button', 'copy to clipboard', 'bouton copier', 'copier dans le presse-papier', 'copied!', 'copié !', 'copy code button', 'copier le code', '« copier »', '"copier"', 'bouton « copier', 'bouton "copier',
      // hold to confirm
      'hold to confirm', 'hold to delete', 'press and hold', 'long press', 'appui long', 'maintenir pour confirmer', 'maintenez pour', 'maintenir appuyé', 'maintenir pour', 'bouton maintenir', 'hold button', 'bouton à maintenir',
      // rolling text
      'rolling text', 'rolling label', 'text roll', 'texte qui roule', 'texte qui défile au survol', 'letter by letter hover', 'lettre par lettre au survol',
      // add to cart
      'fly to cart', 'flies to the cart', 'fly into the cart', 'add to cart animation', 'add to basket animation', 'animation panier', 'vole vers le panier', 'vole jusqu\'au panier', 'jusqu\'au panier', 'flies to the basket', 'fly to the basket', 'into the basket', 'to the cart icon', 'ajout au panier animé', 'ajouter au panier animé',
      // menus
      'floating action button', 'fab menu', 'speed dial', 'bouton flottant qui', 'bouton flottant avec', 'bouton flottant déroulant', 'menu flottant avec des actions', "menu flottant d'actions", "menu d'actions flottant", 'actions flottantes', 'floating action menu', 'floating menu with actions', 'floating menu of actions', 'bouton d\'action flottant', 'radial menu', 'circular menu', 'menu radial', 'menu circulaire', 'menu en éventail',
      // confetti
      'confetti', 'confettis', 'celebration effect', 'effet de célébration', 'effet de celebration',
      // loaders
      'loading spinner', 'spinner de chargement', 'loading dots', 'jumping dots', 'loading animation', 'animation de chargement',
      'progress bar loader', 'loader animé', 'preloader', 'pre-loader', 'écran de chargement', 'ecran de chargement', 'loading screen', 'ripple loader', 'fill text loader',
    ],
    intents: [],
  },
  snippets: [{ source: UiFeedbackSource, exports: [...UI_FEEDBACK_EXPORTS] }],
  components: UI_FEEDBACK_COMPONENTS,
}
