import type { Capability } from '../types'
import { Gallery3DSource, GALLERY3D_EXPORTS, GALLERY3D_COMPONENTS } from '../snippets/Gallery3D'

/**
 * Spatial galleries in CSS 3D (`<AnimatedGallery>`), motion.dev's coverflow,
 * helix, sphere, barrel, ring, stack, runway and fanned cards in one component
 * with a closed `layout` list.
 *
 * No `requires`: the spring, the inertia and the drift are the pack's own, so
 * nothing changes when Motion is absent — and the capture shell never loads it.
 *
 * "coverflow" is also a trigger of the carousel pack (its `coverflow` effect):
 * which of the two owns the word is a decision across packs, recorded in this
 * pack's report rather than settled by deleting a line from another file.
 */
export const pack: Capability = {
  id: 'gallery3d',
  kind: 'snippet-pack',
  triggers: {
    // Phrases, never "gallery" or "galerie" alone: those are in every
    // portfolio brief, and this card costs prompt on every screen it loads on.
    // "card stack" and "pile de cartes" are left to ui-gestures: they name a
    // deck to swipe away (Tinder), not a gallery in depth — both cards printed
    // on one brief was prompt spent on a choice the model then had to make.
    keywords: [
      'coverflow', 'cover flow', '3d gallery', 'gallery in 3d', '3d carousel', 'carousel 3d', 'spatial gallery', 'immersive gallery',
      'photo sphere', 'image sphere', 'sphere of images', 'sphere of photos', 'helix gallery', 'spiral gallery', 'gallery helix', 'barrel gallery', 'drum carousel', 'ring of images', 'ring of photos',
      'deck of photos', 'photo deck', 'fanned cards', 'fan of cards', 'depth deck', 'runway gallery', 'depth of field gallery',
      'galerie 3d', 'galerie en 3d', 'carrousel 3d', 'carrousel en 3d', 'galerie immersive', 'galerie en profondeur', 'sphère de photos', 'sphere de photos', "sphère d'images", "sphere d'images",
      'galerie en spirale', 'spirale de photos', 'hélice de photos', 'helice de photos', 'roue de photos', 'anneau de photos', 'tambour de photos',
      'paquet de photos', 'cartes en éventail', 'cartes en eventail', 'éventail de cartes', 'eventail de cartes', 'éventail de photos', 'eventail de photos',
    ],
    intents: [],
  },
  snippets: [{ source: Gallery3DSource, exports: [...GALLERY3D_EXPORTS] }],
  components: GALLERY3D_COMPONENTS,
}
