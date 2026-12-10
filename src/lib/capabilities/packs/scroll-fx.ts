import type { Capability } from '../types'
import { ScrollFxSource, SCROLL_FX_EXPORTS, SCROLL_FX_COMPONENTS } from '../snippets/ScrollFx'

/**
 * Scroll behaviours of a landing page. No `requires`: the pack has its own
 * rAF engine and works whether or not Motion loaded (see snippets/ScrollFx.ts).
 *
 * The triggers are phrases, not words: "scroll", "header" and "footer" are in
 * half of all briefs, and the card costs prompt on every screen that loads it.
 * A screen that NAMES a component loads the pack anyway (capabilitiesUsedBy).
 */
export const pack: Capability = {
  id: 'scroll-fx',
  kind: 'snippet-pack',
  triggers: {
    keywords: [
      // header that hides
      'hide on scroll', 'hides on scroll', 'hide when scrolling', 'hides when scrolling', 'auto-hide header', 'autohide header', 'smart header', 'headroom',
      'header qui se cache', 'header qui disparait', 'header qui disparaît', 'barre de navigation qui se cache', 'menu qui se cache au scroll', 'se masque au scroll', 'masqué au défilement', 'masque au défilement',
      // footer reveal
      'footer reveal', 'reveal the footer', 'revealed footer', 'footer revealed', 'footer uncovered', 'footer découvert', 'footer qui se révèle', 'footer se révèle', 'révélation du footer', 'révéler le footer', 'footer dévoilé',
      // velocity band
      'scroll velocity', 'velocity marquee', 'velocity-linked', 'velocity linked', 'vitesse de défilement', 'vitesse du scroll', 'bande qui accélère', 'marquee qui accélère', 'marquee that speeds up', 'speeds up when scrolling', 'accélère au scroll', 'accélère quand on scrolle',
      // horizontal pinned
      'pinned horizontal', 'horizontal pinned', 'pinned section scrolls horizontally', 'horizontal scroll section', 'pinned horizontal scroll', 'section en scroll horizontal', 'section à défilement horizontal', 'défilement horizontal épinglé', 'galerie horizontale épinglée', 'scroll horizontal épinglé', 'pinned gallery', 'sideways scroll section', 'scroll jacking horizontal',
      // highlight
      'scroll highlight', 'highlight on scroll', 'highlights as you scroll', 'highlighted as you scroll', 'surlignage au scroll', 'surligné au scroll', 'surligne au défilement', 'text lines highlight', 'line by line highlight', 'highlight line by line', 'surligne ligne par ligne', 'surlignage ligne par ligne',
    ],
    intents: [],
  },
  snippets: [{ source: ScrollFxSource, exports: [...SCROLL_FX_EXPORTS] }],
  components: SCROLL_FX_COMPONENTS,
}
