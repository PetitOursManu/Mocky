/**
 * Translations for the "muse" area.
 *
 * One file per area so several people (or agents) can add strings at once
 * without ever touching the same file. `parts/index.ts` merges them all.
 *
 * Rules:
 *  - the key set of `fr` and `en` must match exactly — a test enforces it;
 *  - keys are `muse.something`, so an area can never collide with another;
 *  - placeholders are `{name}`.
 */
export const muse = {
  fr: {
    'muse.unpinImage': 'Retirer {label}',

    // the panel, since 2026-10: rows that say what each thing does
    'muse.subtitle': 'Direction artistique, inspiration trouvée en direct sur le web, et images.',
    'muse.visionTitle': 'Le modèle de texte voit les images : il peut s’inspirer de vos références.',
    'muse.inspirationLabel': 'Inspiration',
    'muse.inspirationHint':
      'Muse cherche toujours des références en direct. Ajoutez vos liens si vous en avez : une page, ou une image dont s’inspirer.',
    'muse.ownImages': 'Vos images',
    'muse.ownImagesHint': 'Choisies dans la bibliothèque. Cochez à quoi chacune sert.',
    'muse.ownImagesPick': 'Choisir dans la bibliothèque',
    'muse.ownImagesMore': 'Ajouter des images',
    'muse.ownImageUntitled': 'Image sans titre',
    'muse.useInsert': 'Dans le projet',
    'muse.useInspire': 'Inspiration',
    'muse.useInspireHint': 'Muse et le modèle s’en inspirent (couleurs, lumière, ambiance) sans l’insérer',
    'muse.contentImages': 'Images dans l’écran',
    'muse.contentImagesHint': 'Combien d’images Muse ajoute à l’écran, en plus des vôtres : générées par l’IA ou photos libres, selon le choix « Images ».',
    'muse.contentImagesHintPlate':
      'Combien d’images Muse ajoute à l’écran, en plus des vôtres : générées par l’IA ou photos libres, selon le choix « Images ». Avec l’IA, il crée aussi une planche d’inspiration, jamais insérée.',
    'muse.contentImagesAuto': 'Auto',
    'muse.contentImagesAutoHint': 'Avec l’IA : une image générée. Avec les photos libres : jusqu’à trois. Aucune si vous avez choisi les vôtres.',
    'muse.noVisionPlate': 'Ce modèle ne voit pas les images : pas de planche d’inspiration ni de référence.',
    'muse.plateLabel': 'inspiration',
    'muse.videoSourceHint': 'Une séquence qui avance au défilement ou à la souris.',

    // failures & availability
    'muse.imageFailed': 'Image non générée — {error}',
    'muse.imageFailedHelp': 'L’écran a quand même été généré. Vérifiez le fournisseur d’images dans Admin.',
    'muse.stockMissed': 'Photo libre non trouvée — {error}',
    'muse.stockMissedHelp': 'Rien n’est en panne : aucune photo des banques libres ne montrait ce sujet, l’écran a été fait sans. Choisissez-en une dans la bibliothèque, ou passez les images en IA.',
    'muse.needsBackendPre': 'Muse a besoin du backend Mocky (lancez',
    'muse.needsBackendPost': 'ou l’app Docker). Indisponible en mode navigateur seul.',

    // inspiration

    // image modes

    // vidéo au défilement
    'muse.video': 'Vidéo au défilement',
    'muse.videoHint':
      'Muse génère un plan vidéo pour le héro et l’écran le fait défiler image par image, à la vitesse de la molette',
    'muse.videoCost': 'Une seule séquence, sur le héro. Compter 30 s à 3 min de plus, et un coût par clip.',
    'muse.videoNoProvider':
      'Aucun fournisseur vidéo configuré — Admin → Vidéos.',
    'muse.videoNoFfmpeg':
      'ffmpeg est absent de ce conteneur : impossible de découper le clip en images.',
    'muse.videoNoProviderButImport':
      'Aucun fournisseur vidéo configuré — mais vous pouvez importer votre propre clip dans Média et le choisir ici.',
    'muse.videoPickFromLibrary': 'ou choisir une séquence dans Média',
    'muse.videoSource': 'Vidéo',
    'muse.videoSourceOff': 'Aucune',
    'muse.videoSourceGenerated': 'Générée par IA',
    'muse.videoSourceGeneratedHint': 'Une vidéo créée pour cet écran par le fournisseur configuré — payante, 30 s à 3 min',
    'muse.videoSourceFree': 'Gratuite',
    'muse.videoSourceFreeHint': 'Une vidéo libre de droits (Pexels, Pixabay) ou l’une des vôtres, choisie dans Média — gratuit',
    'muse.videoSourceMotion': 'Motion',
    'muse.videoSourceMotionHint': 'Un film fait des images de l’écran, animées par un modèle : mouvements, dessins par-dessus, passages d’une image à l’autre. Rendu par votre machine, joué au défilement — gratuit',
    'muse.videoSourceCreative': 'Motion Ultra',
    'muse.videoSourceCreativeHint': 'Un film entièrement dessiné, sans photo. Muse choisit ce qu’il dessine selon la page : un objet en relief avec sa vue éclatée, ou la maquette d’une ville ou d’un paysage, posée sur son bloc de terrain, autour de laquelle la caméra tourne — elle se couche en plan, se relève, s’ouvre en couches, et les étapes de la page deviennent les arrêts d’un trajet qui s’y trace. Un modèle le réalise, votre machine le rend — joué au défilement',
    'muse.videoCreativeCost': 'Muse écrit le film, sa durée et son format ; un modèle le dessine en code — aucune photo — et votre machine le rend : aucune vidéo facturée, deux à cinq minutes de plus.',
    'muse.videoMotionCost': 'Muse écrit le film à partir des images de l’écran, un modèle l’anime en code et votre machine le rend : aucune vidéo facturée, deux à cinq minutes de plus.',
    'muse.videoSourceMine': 'Mes vidéos',
    'muse.videoSourceMineHint': 'Une vidéo que vous avez importée dans Média — gratuit',
    'muse.videoFreePick': 'Cherchez une vidéo gratuite (Pexels, Pixabay) dans Média, importez-la, puis cliquez sur « Utiliser ». Vous pouvez aussi prendre l’une des vôtres.',
    'muse.videoMinePick': 'Importez votre clip dans Média, puis cliquez sur « Utiliser » sous la vidéo.',
    'muse.videoFreeButton': 'Choisir une vidéo',
    'muse.videoGenerateOff': 'La génération vidéo n’est pas disponible sur cette instance.',
    'muse.videoChosenTitle': 'Séquence choisie',
    'muse.videoChosenDetail': '{count} images — elle servira au défilement, aucune génération.',
    'muse.videoChosenDetailPointer': '{count} images — elle suivra la souris, là où le prompt la place. Aucune génération.',
    'muse.videoDrive': 'Ce qui fait avancer la séquence',
    'muse.videoDriveScroll': 'Défilement',
    'muse.videoDriveScrollHint': "La séquence ouvre la page et avance quand on fait défiler",
    'muse.videoDrivePointer': 'Souris',
    'muse.videoDrivePointerHint':
      'La séquence suit le curseur et se place où le prompt le demande (pied de page, section, carte…)',
    'muse.videoChosenDrop': 'Retirer',
    'muse.videoChosenDropHint': 'Ne plus utiliser cette séquence',

    // Motion — un film rendu, décidé par le dossier Muse lui-même (voir
    // server/muse/inspire/film.js). La case ne fait qu'IMPOSER ce que le mode
    // automatique ne propose qu'avec prudence.
    'muse.motionKind.hero': 'Héro',
    'muse.motionKindHelp.hero': 'L’ouverture de la page : une seule idée, avant tout défilement.',
    'muse.motionKind.background': 'Fond de section',
    'muse.motionKind.opening': 'Ouverture au défilement',
    'muse.motionKindHelp.background':
      'Une surface en mouvement, sous du texte que la page compose elle-même. Aucun mot dans le film.',
    'muse.motionKindHelp.opening': 'L’ouverture d’une page, que le visiteur fait défiler : plusieurs scènes de profondeur et de mouvement, à partir des images de la page, sans aucun mot — le titre de la page passe par-dessus.',
    'muse.motionKind.banner': 'Bandeau',
    'muse.motionKindHelp.banner': 'Une bande large qui annonce une chose : un lancement, une date, un nom.',
    'muse.motionKind.showcase': 'Produit',
    'muse.motionKindHelp.showcase': 'Un objet, son nom, la raison de le vouloir. Il faut au moins une image.',
    'muse.motionKind.figure': 'Chiffre',
    'muse.motionKindHelp.figure': 'Le chiffre qui porte l’argument, qui arrive plutôt que d’être posé.',
    'muse.motionKind.globe': 'Globe',
    'muse.motionKindHelp.globe': 'Le monde en volume, qui tourne. Demande la 3D, accordée par un administrateur.',
    'muse.motionKind.exploded': 'Vue éclatée',
    'muse.motionKindHelp.exploded':
      'Un objet réel démonté puis remonté : ses pièces numérotées s’écartent chacune dans leur sens. Au défilement, l’objet est entier au début et à la fin.',
    'muse.motionKind.mark': 'Logotype',
    'muse.motionKindHelp.mark': 'Un nom ou une marque qui se compose. Rien d’autre dans le cadre.',
    'muse.motionKind.story': 'Vertical',
    'muse.motionKindHelp.story': 'Un montage 9:16 pour un fil : plein cadre, temps courts.',

    // vision
    'muse.vision': 'vision',
    'muse.modeNeedsVision': 'Indisponible : ce modèle n’accepte pas les images',

    // dossier
    'muse.offlinePatterns': 'patterns (hors-ligne)',
    'muse.readState.reading': 'lecture en cours…',
    'muse.readState.read': 'lu',
    'muse.readState.seen': 'lu par capture d’écran',
    'muse.readState.cached': 'lu cette semaine',
    'muse.readFailure.refused': 'adresse refusée',
    'muse.readFailure.robots': 'le site interdit la lecture automatique',
    'muse.readFailure.blocked': 'le site bloque les visites automatiques',
    'muse.readFailure.empty': 'page vide',
    'muse.readFailure.unreachable': 'site injoignable',
    'muse.readFailure.picture': 'image illisible',
    'muse.readFailure.no-reader': 'aucun navigateur sur le serveur',
    'muse.readFailure.no-vision': 'le modèle ne voit pas les images',
    'muse.readFailure.not-understood': 'page lue, mais le modèle n’a pas su l’analyser',
    'muse.readFailure.model-cut': 'page lue, mais la réponse du modèle a été coupée',
    'muse.readFailure.model-slow': 'page lue, mais le modèle n’a pas répondu à temps',
    'muse.readFailure.model-refused': 'page lue, mais le fournisseur du modèle a refusé la demande',
    'muse.downloadImage': 'Télécharger l’image {slot}',

    // format presets
    'muse.presetMobile': 'Mobile',
    'muse.presetMobileFull': 'Mobile (iPhone)',
    'muse.presetDesktop': 'Ordinateur',
    'muse.presetDesktopFull': 'Ordinateur',
    'muse.presetTablet': 'Tablette',
    'muse.presetTabletFull': 'Tablette',
  } as Record<string, string>,
  en: {
    'muse.unpinImage': 'Remove {label}',

    // the panel, since 2026-10: rows that say what each thing does
    'muse.subtitle': 'Art direction, inspiration found live on the web, and pictures.',
    'muse.visionTitle': 'The text model can see images: it can draw on your references.',
    'muse.inspirationLabel': 'Inspiration',
    'muse.inspirationHint':
      'Muse always looks for references live. Add your own links if you have some: a page, or a picture to be inspired by.',
    'muse.ownImages': 'Your pictures',
    'muse.ownImagesHint': 'Chosen from the library. Tick what each one is for.',
    'muse.ownImagesPick': 'Choose from the library',
    'muse.ownImagesMore': 'Add pictures',
    'muse.ownImageUntitled': 'Untitled picture',
    'muse.useInsert': 'In the project',
    'muse.useInspire': 'Inspiration',
    'muse.useInspireHint': 'Muse and the model take their cue from it (colours, light, mood) without placing it',
    'muse.contentImages': 'Pictures in the screen',
    'muse.contentImagesHint': 'How many pictures Muse adds to the screen, on top of yours: AI-generated or free photos, as the “Images” choice says.',
    'muse.contentImagesHintPlate':
      'How many pictures Muse adds to the screen, on top of yours: AI-generated or free photos, as the “Images” choice says. With AI it also makes an inspiration plate, never placed.',
    'muse.contentImagesAuto': 'Auto',
    'muse.contentImagesAutoHint': 'With AI: one generated picture. With free photos: up to three. None if you chose your own.',
    'muse.noVisionPlate': 'This model cannot see images: no inspiration plate and no reference.',
    'muse.plateLabel': 'inspiration',
    'muse.videoSourceHint': 'A sequence that moves with the scroll or the mouse.',

    // failures & availability
    'muse.imageFailed': 'Image not generated — {error}',
    'muse.imageFailedHelp': 'The screen was generated anyway. Check the image provider in Admin.',
    'muse.stockMissed': 'No free photo found — {error}',
    'muse.stockMissedHelp': 'Nothing is broken: no photo in the free libraries showed this subject, so the screen was made without it. Pick one from the library, or switch pictures to AI.',
    'muse.needsBackendPre': 'Muse needs the Mocky backend (run',
    'muse.needsBackendPost': 'or the Docker app). Unavailable in browser-only mode.',

    // inspiration

    // image modes

    // scroll video
    'muse.video': 'Scroll-driven video',
    'muse.videoHint':
      'Muse generates a clip for the hero and the screen scrubs through it frame by frame, at the speed of the scroll wheel',
    'muse.videoCost': 'One sequence, on the hero. Expect 30 s to 3 min more, and a cost per clip.',
    'muse.videoNoProvider': 'No video provider configured — Admin → Videos.',
    'muse.videoNoFfmpeg': 'ffmpeg is missing from this container: the clip cannot be cut into frames.',
    'muse.videoNoProviderButImport':
      'No video provider configured — but you can import your own clip in Media and choose it here.',
    'muse.videoPickFromLibrary': 'or choose a sequence from Media',
    'muse.videoSource': 'Video',
    'muse.videoSourceOff': 'None',
    'muse.videoSourceGenerated': 'AI-generated',
    'muse.videoSourceGeneratedHint': 'A video made for this screen by the configured provider — paid, 30 s to 3 min',
    'muse.videoSourceFree': 'Free',
    'muse.videoSourceFreeHint': 'A free stock video (Pexels, Pixabay) or one of your own, chosen in Media — no cost',
    'muse.videoSourceMotion': 'Motion',
    'muse.videoSourceMotionHint': 'A film made of the screen’s pictures, animated by a model: camera moves, drawings over them, one picture turning into the next. Rendered by your machine, played as you scroll — no cost',
    'muse.videoSourceCreative': 'Motion Ultra',
    'muse.videoSourceCreativeHint': 'An entirely drawn film, with no photograph. Muse picks what it draws from the page: an object in relief with its exploded view, or the model of a town or a landscape on its block of land, with the camera turning round it — it lies down into its map, stands up again, comes apart in layers, and the page’s steps become the stops of a way traced across it. A model directs it, your machine renders it — played as you scroll',
    'muse.videoCreativeCost': 'Muse writes the film, its length and its format; a model draws it in code — no photograph — and your machine renders it: no video is billed, two to five minutes more.',
    'muse.videoMotionCost': 'Muse writes the film from the screen’s pictures, a model animates it in code and your machine renders it: no video is billed, two to five minutes more.',
    'muse.videoSourceMine': 'My videos',
    'muse.videoSourceMineHint': 'A video you imported into Media — no cost',
    'muse.videoFreePick': 'Search for a free video (Pexels, Pixabay) in Media, import it, then click “Use”. You can also take one of your own.',
    'muse.videoMinePick': 'Import your clip into Media, then click “Use” under the video.',
    'muse.videoFreeButton': 'Choose a video',
    'muse.videoGenerateOff': 'Video generation is not available on this instance.',
    'muse.videoChosenTitle': 'Chosen sequence',
    'muse.videoChosenDetail': '{count} frames — it will drive the scroll, nothing is generated.',
    'muse.videoChosenDetailPointer': '{count} frames — it will follow the mouse, wherever the prompt puts it. Nothing is generated.',
    'muse.videoDrive': 'What moves the sequence',
    'muse.videoDriveScroll': 'Scroll',
    'muse.videoDriveScrollHint': 'The sequence opens the page and advances as the visitor scrolls',
    'muse.videoDrivePointer': 'Mouse',
    'muse.videoDrivePointerHint':
      'The sequence follows the cursor and goes wherever the prompt asks (footer, section, card…)',
    'muse.videoChosenDrop': 'Remove',
    'muse.videoChosenDropHint': 'Stop using this sequence',

    // Motion — a rendered film, decided by the Muse dossier itself (see
    // server/muse/inspire/film.js). The box only IMPOSES what the automatic
    // mode proposes prudently.
    'muse.motionKind.hero': 'Hero',
    'muse.motionKindHelp.hero': 'The opening of the page: one idea, before anything is scrolled.',
    'muse.motionKind.background': 'Section background',
    'muse.motionKind.opening': 'Scroll opening',
    'muse.motionKindHelp.background':
      'A moving surface, under type the page sets itself. No words inside the film.',
    'muse.motionKindHelp.opening': 'The opening of a page that the visitor scrubs with the scroll: several scenes of depth and movement, from the page’s pictures, with no words at all — the page’s headline sits over it.',
    'muse.motionKind.banner': 'Banner',
    'muse.motionKindHelp.banner': 'A wide strip announcing one thing: a launch, a date, a name.',
    'muse.motionKind.showcase': 'Product',
    'muse.motionKindHelp.showcase': 'One object, its name, the reason to want it. Needs at least one image.',
    'muse.motionKind.figure': 'Figure',
    'muse.motionKindHelp.figure': 'The number the page is about, arriving rather than sitting there.',
    'muse.motionKind.globe': 'Globe',
    'muse.motionKindHelp.globe': 'The world in volume, turning. Needs 3D, which an administrator grants.',
    'muse.motionKind.exploded': 'Exploded view',
    'muse.motionKindHelp.exploded':
      'A real object taken apart and put back: its numbered parts move away, each along its own way. Scrubbed by the scroll, the object is whole at both ends.',
    'muse.motionKind.mark': 'Logotype',
    'muse.motionKindHelp.mark': 'A name or a mark assembling itself. Nothing else in the frame.',
    'muse.motionKind.story': 'Vertical',
    'muse.motionKindHelp.story': 'A 9:16 cut for a feed: full bleed, short beats.',

    // vision
    'muse.vision': 'vision',
    'muse.modeNeedsVision': 'Unavailable: this model does not accept images',

    // dossier
    'muse.offlinePatterns': 'patterns (offline)',
    'muse.readState.reading': 'reading…',
    'muse.readState.read': 'read',
    'muse.readState.seen': 'read by screenshot',
    'muse.readState.cached': 'read this week',
    'muse.readFailure.refused': 'address refused',
    'muse.readFailure.robots': 'the site forbids automated reading',
    'muse.readFailure.blocked': 'the site blocks automated visits',
    'muse.readFailure.empty': 'empty page',
    'muse.readFailure.unreachable': 'site unreachable',
    'muse.readFailure.picture': 'unreadable picture',
    'muse.readFailure.no-reader': 'no browser on the server',
    'muse.readFailure.no-vision': 'the model cannot see pictures',
    'muse.readFailure.not-understood': 'page read, but the model could not analyse it',
    'muse.readFailure.model-cut': 'page read, but the model’s answer was cut',
    'muse.readFailure.model-slow': 'page read, but the model did not answer in time',
    'muse.readFailure.model-refused': 'page read, but the model’s provider refused the request',
    'muse.downloadImage': 'Download the {slot} image',

    // format presets
    'muse.presetMobile': 'Mobile',
    'muse.presetMobileFull': 'Mobile (iPhone)',
    'muse.presetDesktop': 'Desktop',
    'muse.presetDesktopFull': 'Desktop',
    'muse.presetTablet': 'Tablet',
    'muse.presetTabletFull': 'Tablet',
  } as Record<string, string>,
}
