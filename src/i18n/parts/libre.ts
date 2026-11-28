/**
 * Libre mode (docs/adr/002-liberte-creative.md): the admin's access list, the
 * project switch in the composer, and what the product says about a Libre
 * screen — its approximate thumbnails and the passes that refused to undo it.
 */
export const libre = {
  fr: {
    'libre.admin.heading': 'Mode Libre',
    'libre.admin.blurb':
      'Le modèle peut écrire ses propres styles, animations, SVG et dessins sur canvas au lieu de choisir dans les catalogues de Mocky. L’aperçu reste isolé de la même façon ; ce qui change, ce sont des pages plus variées, et des vignettes et exports parfois approximatifs.',
    'libre.admin.access.title': 'Qui a le mode Libre',
    'libre.admin.access.help': 'Un administrateur ne l’a pas par son seul rôle : ajoutez-vous à la liste pour l’utiliser.',
    'libre.admin.access.listTitle': 'Comptes autorisés',
    'libre.admin.access.empty': 'Aucun compte pour l’instant : personne n’a le mode Libre.',
    'libre.admin.access.allNote': 'Tous les comptes ont le mode Libre.',

    'libre.toggle': 'Libre',
    'libre.hint': 'Styles et animations écrits par le modèle',
    'libre.onTitle':
      'Mode Libre : les nouveaux écrans de ce projet peuvent avoir leurs propres styles, animations, SVG et canvas. Cliquer pour revenir aux catalogues de Mocky.',
    'libre.offTitle':
      'Catalogues de Mocky. Cliquer pour passer ce projet en Libre : le modèle écrit ses propres styles et animations (vignettes parfois approximatives).',
    'libre.badge': 'Libre',
    'libre.badgeTitle': 'Écran fait en mode Libre : il a ses propres styles et animations. Sa vignette et ses exports peuvent différer un peu de l’aperçu.',
    'libre.approximate':
      'Écran Libre : il utilise des effets (WebGL, filtres, modes de fusion) que la capture ne sait pas encore dessiner. Le fichier peut différer un peu de l’aperçu.',
    'libre.editLoss': '« {name} » a perdu une partie de ses styles Libre avec cette modification ({what}). « Revenir à la version précédente » les remet.',
    'libre.passRefused':
      'Retouche refusée : elle retirait des styles ou des animations de cet écran Libre ({what}). L’écran n’a pas changé.',
  } as Record<string, string>,

  en: {
    'libre.admin.heading': 'Libre mode',
    'libre.admin.blurb':
      'The model may write its own styles, animations, SVG and canvas drawing instead of picking from Mocky’s catalogues. The preview stays isolated the same way; what changes is more varied pages, and thumbnails and exports that are sometimes approximate.',
    'libre.admin.access.title': 'Who has Libre mode',
    'libre.admin.access.help': 'An administrator does not have it by their role alone: add yourself to the list to use it.',
    'libre.admin.access.listTitle': 'Allowed accounts',
    'libre.admin.access.empty': 'No account yet: nobody has Libre mode.',
    'libre.admin.access.allNote': 'Every account has Libre mode.',

    'libre.toggle': 'Libre',
    'libre.hint': 'Styles and animations written by the model',
    'libre.onTitle':
      'Libre mode: new screens in this project may have their own styles, animations, SVG and canvas. Click to go back to Mocky’s catalogues.',
    'libre.offTitle':
      'Mocky’s catalogues. Click to switch this project to Libre: the model writes its own styles and animations (thumbnails sometimes approximate).',
    'libre.badge': 'Libre',
    'libre.badgeTitle': 'Made in Libre mode: this screen has its own styles and animations. Its thumbnail and exports may differ slightly from the preview.',
    'libre.approximate':
      'Libre screen: it uses effects (WebGL, filters, blend modes) the capture cannot draw yet. The file may differ slightly from the preview.',
    'libre.editLoss': '“{name}” lost part of its Libre styles with this edit ({what}). “Revert” brings it back.',
    'libre.passRefused':
      'Change refused: it removed styles or animations from this Libre screen ({what}). The screen did not change.',
  } as Record<string, string>,
}
