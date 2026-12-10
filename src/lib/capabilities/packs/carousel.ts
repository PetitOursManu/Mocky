import type { Capability } from '../types'
import { CarouselSource, CAROUSEL_EXPORTS, CAROUSEL_COMPONENTS } from '../snippets/Carousel'

/**
 * Carousels, galleries that open full-screen, and the graduated value dial —
 * see snippets/Carousel.ts.
 *
 * No `requires`: the pack draws and moves everything itself (a spring, CSS
 * transforms, the Web Animations API for two small numbers), so it works the
 * same in a capture frame, which loads no library at all. And not 'interact':
 * its track is the wrong shape for a carousel (the reasons are at the top of
 * the snippet), and would cost every carousel screen 1,100 lines of prelude.
 *
 * Triggers are the words of the blocks themselves, in both languages. Matching
 * is a substring over the brief AND the project's DESIGN.md, and a false hit
 * costs every screen the card and ~90 KB of prelude, so a word that also names
 * something else is only taken inside a phrase: "plein écran" alone is a hero or
 * a menu, "vignettes"/"miniatures" are category tiles or a figurine shop,
 * "slider" alone is a volume or a range input (but the French web brief says
 * "slider" for a carousel, so its phrases are taken: "slider en haut",
 * "slider de produits"…), and "portfolio" or "galerie" in a
 * direction would load the pack on every screen of the project. "slide" and
 * "swipe" are never triggers (an animation brief, a dating app). "coverflow" is
 * left to the gallery3d pack, whose whole subject it is: this card points to
 * `effect="coverflow"` for a coverflow that also needs dots or a lightbox.
 * A screen that names one of the components loads the pack regardless.
 */
export const pack: Capability = {
  id: 'carousel',
  kind: 'snippet-pack',
  triggers: {
    keywords: [
      'carousel', 'carrousel', 'caroussel', 'slideshow', 'slide show', 'diaporama',
      'image slider', 'photo slider', 'picture slider', 'hero slider', 'logo slider', 'testimonials slider', 'testimonial slider', 'product slider',
      "slider d'images", 'slider photo', 'slider de photos', 'slider de témoignages', 'slider de temoignages', 'témoignages défilants', 'temoignages defilants',
      'slider de produits', 'slider produits', 'slider en haut', "slider d'accueil", 'slider de projets', 'slider de réalisations', 'slider de realisations', 'slider avec nos',
      'lightbox', 'light box', 'visionneuse',
      'galerie plein écran', 'galerie plein ecran', 'diaporama plein écran', 'photos en plein écran', 'photos en plein ecran', 'images en plein écran', 'images en plein ecran',
      'full-screen gallery', 'fullscreen gallery', 'full screen gallery',
      'photo gallery', 'image gallery', 'picture gallery', 'gallery of photos', 'gallery page', 'gallery grid', 'portfolio gallery',
      'images gallery', 'product gallery', 'gallery of projects', 'gallery of our', 'with a gallery',
      'galerie photo', 'galerie de photos', "galerie d'images", 'galerie d’images', 'galerie de projets', 'galerie de réalisations', 'galerie de realisations', 'page galerie',
      'galerie produit', 'galerie de produits', 'galerie de nos', 'avec une galerie',
      'thumbnail strip', 'thumbnail gallery', 'bande de miniatures', 'bande de vignettes', 'miniatures cliquables', 'vignettes cliquables',
      'exposure dial', 'exposure slider', 'ruler picker', 'règle graduée', 'regle graduee', 'molette de réglage', 'molette de reglage',
    ],
    intents: [],
  },
  snippets: [{ source: CarouselSource, exports: [...CAROUSEL_EXPORTS] }],
  components: CAROUSEL_COMPONENTS,
}
