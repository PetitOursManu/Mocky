import type { Capability } from '../types'
import { UiLayoutSource, UI_LAYOUT_EXPORTS, UI_LAYOUT_COMPONENTS } from '../snippets/UiLayout'

/**
 * Shared-layout motion (motion.dev's smooth tabs, App Store card, shared-layout
 * modal, reorder list and grid, layout shuffle, iOS folder) — see
 * snippets/UiLayout.ts.
 *
 * No `requires`: the pack is written on the Web Animations API and never reads
 * `window.Motion`, so it costs no 130 KB bundle and behaves the same in the
 * capture shell, which loads none.
 *
 * Triggers are PHRASES where the single word is in half of all briefs: "tabs"
 * alone would print this card into every settings page that merely has a
 * section title, "modal" into every brief that mentions a cookie banner, "grid"
 * into every landing page; "shuffle" alone is a music player's button, "reorder"
 * a shop's, "mélanger" a recipe's, "tab bar" a phone's bottom navigation and
 * "drag & drop" an upload zone's. They are matched as substrings of the brief
 * AND of the project's DESIGN.md, so a phrase must be safe in both: "animated
 * grid" is the decorative grid-pattern background, "springboard" a careers
 * page's copy, "shared layout" a design system's sentence about page templates,
 * "réordonner" and "changer l'ordre" an edit instruction about the page's own
 * sections, "ouvre en plein écran" a video's — each printed a 6 KB card on
 * screens that use none of this, and from a DESIGN.md on every screen of the
 * project. A screen that names a component still loads the pack from its code
 * (`capabilitiesUsedBy`), so a missed trigger costs the model the card, never
 * the screen its components.
 */
export const pack: Capability = {
  id: 'ui-layout',
  kind: 'snippet-pack',
  triggers: {
    keywords: [
      // tabs
      'animated tabs', 'smooth tabs', 'sliding tabs', 'tab indicator', 'segmented control', 'sliding pill', 'pill indicator',
      'onglets animés', 'onglets anime', "barre d'onglets animée", 'indicateur glissant', 'contrôle segmenté', 'controle segmente', 'sélecteur segmenté',
      // a card that opens into a view
      'app store card', 'expanding card', 'expandable card', 'card that opens', 'card expands', 'shared layout animation', 'shared element transition', 'shared-element transition', 'layoutid',
      "carte qui s'ouvre", 'carte extensible', "carte qui s'agrandit", "s'ouvre en grand", 'style app store',
      'modal that grows', 'dialog grows', 'grows from the button', 'morphing modal', 'modale animée', 'modale qui grandit', 'fenêtre qui grandit',
      // reorder
      'drag to reorder', 'reorder by dragging', 'reorderable', 'sortable list', 'drag and drop list', 'drag-and-drop list',
      'réordonner par glisser', 'réordonnable', 'reordonnable', 'liste triable', 'liste glisser-déposer', 'liste à réordonner', "glisser pour changer l'ordre",
      // re-flow
      'layout animation', 'layout shuffle', 'grid shuffle', 'shuffle animation', 'filter animation', 'animated filter', 'filterable grid', 'filterable gallery',
      'grille filtrable', 'galerie filtrable', 'filtres animés', 'grille qui se réorganise',
      // folder
      'app folder', 'ios folder', 'folder of apps', "dossier d'apps", "dossier d'applications", 'dossier ios',
    ],
    intents: [],
  },
  snippets: [{ source: UiLayoutSource, exports: [...UI_LAYOUT_EXPORTS] }],
  components: UI_LAYOUT_COMPONENTS,
}
